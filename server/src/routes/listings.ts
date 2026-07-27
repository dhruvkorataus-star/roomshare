import { Router, type Request, type Response } from 'express';
import prisma from '../lib/prisma.js';
import { Prisma } from '../generated/prisma/client.js';
import { deleteImages } from '../lib/cloudinary.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Loads a listing and confirms the caller owns it. If not, it sends the right
// error response (404 or 403) and returns null so the route stops there.
async function loadOwnedListing(id: string, userId: string, res: Response) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { photos: true },
  });

  if (!listing) {
    res.status(404).json({ error: 'Listing not found' });
    return null;
  }

  if (listing.userId !== userId) {
    res.status(403).json({ error: 'You can only change your own listings' });
    return null;
  }

  return listing;
}

router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, description, rent, suburb, roomType, community, photos } = req.body;

    if (!title || !description || !suburb || !roomType || typeof rent !== 'number') {
      res.status(400).json({
        error: 'title, description, suburb, roomType and rent are required',
      });
      return;
    }

    const validPhotos: { url: string; publicId: string }[] = Array.isArray(photos)
      ? photos
          .filter((photo) => typeof photo?.url === 'string' && typeof photo?.publicId === 'string')
          .slice(0, 8)
          .map((photo) => ({ url: photo.url, publicId: photo.publicId }))
      : [];

    const listing = await prisma.listing.create({
      data: {
        title,
        description,
        rent,
        suburb,
        roomType,
        community: community ?? null,
        userId: req.userId!,
        photos: { create: validPhotos },
      },
      include: { photos: true },
    });

    res.status(201).json({ listing });
  } catch (err) {
    console.error('create listing error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.get('/', async (req, res) => {
  try {
    const { suburb, community, roomType, minRent, maxRent } = req.query;

    const where: Prisma.ListingWhereInput = {};

    if (typeof suburb === 'string' && suburb.trim()) {
      where.suburb = { equals: suburb, mode: 'insensitive' };
    }
    if (typeof community === 'string' && community.trim()) {
      where.community = { equals: community, mode: 'insensitive' };
    }
    if (typeof roomType === 'string' && roomType.trim()) {
      where.roomType = { equals: roomType, mode: 'insensitive' };
    }

    const rent: { gte?: number; lte?: number } = {};
    if (typeof minRent === 'string' && minRent !== '' && !Number.isNaN(Number(minRent))) {
      rent.gte = Number(minRent);
    }
    if (typeof maxRent === 'string' && maxRent !== '' && !Number.isNaN(Number(maxRent))) {
      rent.lte = Number(maxRent);
    }
    if (rent.gte !== undefined || rent.lte !== undefined) {
      where.rent = rent;
    }

    const listings = await prisma.listing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
        photos: { select: { id: true, url: true }, orderBy: { createdAt: 'asc' } },
      },
    });

    res.json({ listings });
  } catch (err) {
    console.error('list listings error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// Must be registered before GET '/:id', otherwise "mine" would be matched as an
// id and this route would never run.
router.get('/mine', requireAuth, async (req, res) => {
  try {
    const listings = await prisma.listing.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
        photos: { select: { id: true, url: true }, orderBy: { createdAt: 'asc' } },
      },
    });

    res.json({ listings });
  } catch (err) {
    console.error('my listings error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, name: true } },
        photos: { select: { id: true, url: true }, orderBy: { createdAt: 'asc' } },
      },
    });

    if (!listing) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }

    res.json({ listing });
  } catch (err) {
    console.error('get listing error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.put('/:id', requireAuth, async (req: Request<{ id: string }>, res) => {
  try {
    const existing = await loadOwnedListing(req.params.id, req.userId!, res);
    if (!existing) return;

    const { title, description, rent, suburb, roomType, community } = req.body;

    if (!title || !description || !suburb || !roomType || typeof rent !== 'number') {
      res.status(400).json({
        error: 'title, description, suburb, roomType and rent are required',
      });
      return;
    }

    const listing = await prisma.listing.update({
      where: { id: existing.id },
      data: { title, description, rent, suburb, roomType, community: community ?? null },
      include: {
        user: { select: { id: true, name: true } },
        photos: { select: { id: true, url: true }, orderBy: { createdAt: 'asc' } },
      },
    });

    res.json({ listing });
  } catch (err) {
    console.error('update listing error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

router.delete('/:id', requireAuth, async (req: Request<{ id: string }>, res) => {
  try {
    const existing = await loadOwnedListing(req.params.id, req.userId!, res);
    if (!existing) return;

    await prisma.listing.delete({ where: { id: existing.id } });

    // The listing row (and its photo rows, via cascade) are gone; now remove the
    // actual image files. A failure here shouldn't fail the request — the
    // listing is already deleted — so we only log it.
    const publicIds = existing.photos.map((photo) => photo.publicId);
    if (publicIds.length > 0) {
      await deleteImages(publicIds).catch((err) =>
        console.error('cloudinary cleanup failed:', err),
      );
    }

    res.status(204).end();
  } catch (err) {
    console.error('delete listing error:', err);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

export default router;
