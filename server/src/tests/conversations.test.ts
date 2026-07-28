import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { cleanupTestData, createListing, createUser, type TestUser } from './helpers.js';

afterAll(cleanupTestData);

// Sets up an owner with a listing and a seeker who has opened a conversation.
async function setupConversation() {
  const owner: TestUser = await createUser('Owner');
  const seeker: TestUser = await createUser('Seeker');
  const listing = await createListing(owner.token);

  const res = await request(app)
    .post('/api/conversations')
    .set('Authorization', `Bearer ${seeker.token}`)
    .send({ listingId: listing.id });

  return { owner, seeker, listing, conversationId: res.body.conversation.id as string };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/conversations', () => {
  it('stops you messaging yourself about your own listing (400)', async () => {
    const owner = await createUser();
    const listing = await createListing(owner.token);

    const res = await request(app)
      .post('/api/conversations')
      .set(auth(owner.token))
      .send({ listingId: listing.id });

    expect(res.status).toBe(400);
  });

  it('is idempotent: messaging the same room twice reuses the thread', async () => {
    const { seeker, listing, conversationId } = await setupConversation();
    const again = await request(app)
      .post('/api/conversations')
      .set(auth(seeker.token))
      .send({ listingId: listing.id });

    expect(again.status).toBe(201);
    expect(again.body.conversation.id).toBe(conversationId);
  });
});

describe('conversation privacy', () => {
  it('lets a participant read the thread', async () => {
    const { owner, conversationId } = await setupConversation();
    const res = await request(app).get(`/api/conversations/${conversationId}`).set(auth(owner.token));
    expect(res.status).toBe(200);
  });

  it('forbids a non-participant from reading (403)', async () => {
    const { conversationId } = await setupConversation();
    const stranger = await createUser('Stranger');
    const res = await request(app)
      .get(`/api/conversations/${conversationId}`)
      .set(auth(stranger.token));
    expect(res.status).toBe(403);
  });

  it('forbids a non-participant from sending a message (403)', async () => {
    const { conversationId } = await setupConversation();
    const stranger = await createUser('Stranger');
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(stranger.token))
      .send({ body: 'let me in' });
    expect(res.status).toBe(403);
  });

  it('rejects an empty message with 400', async () => {
    const { seeker, conversationId } = await setupConversation();
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(seeker.token))
      .send({ body: '   ' });
    expect(res.status).toBe(400);
  });
});

describe('unread tracking', () => {
  it('marks a conversation unread for the recipient but not the sender', async () => {
    const { owner, seeker, conversationId } = await setupConversation();

    await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(seeker.token))
      .send({ body: 'is it available?' });

    const ownerInbox = await request(app).get('/api/conversations').set(auth(owner.token));
    const seekerInbox = await request(app).get('/api/conversations').set(auth(seeker.token));

    const ownerConvo = ownerInbox.body.conversations.find((c: { id: string }) => c.id === conversationId);
    const seekerConvo = seekerInbox.body.conversations.find((c: { id: string }) => c.id === conversationId);

    expect(ownerConvo.unread).toBe(true);
    expect(seekerConvo.unread).toBe(false);
  });

  it('clears unread after the recipient marks it read', async () => {
    const { owner, seeker, conversationId } = await setupConversation();
    await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set(auth(seeker.token))
      .send({ body: 'hello' });

    const read = await request(app)
      .post(`/api/conversations/${conversationId}/read`)
      .set(auth(owner.token));
    expect(read.status).toBe(204);

    const inbox = await request(app).get('/api/conversations').set(auth(owner.token));
    const convo = inbox.body.conversations.find((c: { id: string }) => c.id === conversationId);
    expect(convo.unread).toBe(false);
  });

  it('forbids a non-participant from marking it read (403)', async () => {
    const { conversationId } = await setupConversation();
    const stranger = await createUser('Stranger');
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/read`)
      .set(auth(stranger.token));
    expect(res.status).toBe(403);
  });
});
