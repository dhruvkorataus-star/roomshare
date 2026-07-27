import { Router, type Request, type Response } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { notifyNewMessage } from '../lib/realtime.js';

const router = Router();

const participantSelect = { select: { id: true, name: true } };

// Loads a conversation only if the caller is one of its two participants.
// Sends the response and returns null otherwise.
async function loadConversation(id: string, userId: string, res: Response) {
  const conversation = await prisma.conversation.findUnique({ where: { id } });

  if (!conversation) {
    res.status(404).json({ error: 'Conversation not found' });
    return null;
  }

  if (conversation.seekerId !== userId && conversation.ownerId !== userId) {
    res.status(403).json({ error: 'This conversation is not yours' });
    return null;
  }

  return conversation;
}

router.post('/', requireAuth, async (req, res) => {
  try {
    const { listingId } = req.body;
    const userId = req.userId!;

    if (typeof listingId !== 'string' || !listingId) {
      res.status(400).json({ error: 'listingId is required' });
      return;
    }

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }

    if (listing.userId === userId) {
      res.status(400).json({ error: 'You cannot message yourself about your own listing' });
      return;
    }

    // One thread per (listing, seeker), so messaging the same room twice
    // continues the existing conversation instead of starting a new one.
    const conversation = await prisma.conversation.upsert({
      where: { listingId_seekerId: { listingId, seekerId: userId } },
      create: { listingId, seekerId: userId, ownerId: listing.userId },
      update: {},
    });

    res.status(201).json({ conversation });
  } catch (err) {
    console.error('start conversation error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.userId!;

    const conversations = await prisma.conversation.findMany({
      where: { OR: [{ seekerId: userId }, { ownerId: userId }] },
      orderBy: { updatedAt: 'desc' },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            photos: { select: { url: true }, orderBy: { createdAt: 'asc' }, take: 1 },
          },
        },
        seeker: participantSelect,
        owner: participantSelect,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { body: true, createdAt: true, senderId: true },
        },
      },
    });

    res.json({
      conversations: conversations.map((conversation) => {
        const lastMessage = conversation.messages[0] ?? null;
        const myLastReadAt =
          conversation.seekerId === userId
            ? conversation.seekerLastReadAt
            : conversation.ownerLastReadAt;
        // Unread means the newest message is from the other person and arrived
        // after the last time I opened this thread.
        const unread =
          !!lastMessage &&
          lastMessage.senderId !== userId &&
          (!myLastReadAt || lastMessage.createdAt > myLastReadAt);

        return {
          id: conversation.id,
          listing: {
            id: conversation.listing.id,
            title: conversation.listing.title,
            photoUrl: conversation.listing.photos[0]?.url ?? null,
          },
          otherUser: conversation.seekerId === userId ? conversation.owner : conversation.seeker,
          lastMessage,
          unread,
          updatedAt: conversation.updatedAt,
        };
      }),
    });
  } catch (err) {
    console.error('list conversations error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.get('/:id', requireAuth, async (req: Request<{ id: string }>, res) => {
  try {
    const userId = req.userId!;
    const found = await loadConversation(req.params.id, userId, res);
    if (!found) return;

    const conversation = await prisma.conversation.findUnique({
      where: { id: found.id },
      include: {
        listing: { select: { id: true, title: true } },
        seeker: participantSelect,
        owner: participantSelect,
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, body: true, createdAt: true, senderId: true },
        },
      },
    });

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    res.json({
      conversation: {
        id: conversation.id,
        listing: conversation.listing,
        otherUser: conversation.seekerId === userId ? conversation.owner : conversation.seeker,
        messages: conversation.messages,
      },
    });
  } catch (err) {
    console.error('get conversation error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.post('/:id/read', requireAuth, async (req: Request<{ id: string }>, res) => {
  try {
    const userId = req.userId!;
    const conversation = await loadConversation(req.params.id, userId, res);
    if (!conversation) return;

    await prisma.conversation.update({
      where: { id: conversation.id },
      data:
        conversation.seekerId === userId
          ? { seekerLastReadAt: new Date() }
          : { ownerLastReadAt: new Date() },
    });

    res.status(204).end();
  } catch (err) {
    console.error('mark read error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.post('/:id/messages', requireAuth, async (req: Request<{ id: string }>, res) => {
  try {
    const userId = req.userId!;
    const conversation = await loadConversation(req.params.id, userId, res);
    if (!conversation) return;

    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (!body) {
      res.status(400).json({ error: 'A message body is required' });
      return;
    }
    if (body.length > 2000) {
      res.status(400).json({ error: 'Messages are limited to 2000 characters' });
      return;
    }

    const message = await prisma.message.create({
      data: { body, conversationId: conversation.id, senderId: userId },
      select: { id: true, body: true, createdAt: true, senderId: true },
    });

    // Creating a message doesn't touch the conversation row, so bump it here to
    // keep the inbox ordered by most recent activity.
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    const recipientId =
      conversation.seekerId === userId ? conversation.ownerId : conversation.seekerId;
    notifyNewMessage(recipientId, conversation.id, message);

    res.status(201).json({ message });
  } catch (err) {
    console.error('send message error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

export default router;
