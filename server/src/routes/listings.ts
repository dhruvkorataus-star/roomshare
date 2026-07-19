import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { Prisma } from '../generated/prisma/client.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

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

export default router;
