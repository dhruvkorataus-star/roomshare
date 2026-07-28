import request from 'supertest';
import app from '../app.js';
import prisma from '../lib/prisma.js';

// Every account created by the tests uses this domain so cleanup can find them.
export const TEST_DOMAIN = 'vitest.local';

let counter = 0;
export function uniqueEmail() {
  counter += 1;
  return `test_${Date.now()}_${counter}@${TEST_DOMAIN}`;
}

export type TestUser = {
  token: string;
  user: { id: string; email: string; name: string };
  email: string;
  password: string;
};

export async function createUser(name = 'Test User'): Promise<TestUser> {
  const email = uniqueEmail();
  const password = 'password123';
  const res = await request(app).post('/api/auth/signup').send({ name, email, password });
  return { token: res.body.token, user: res.body.user, email, password };
}

export async function createListing(token: string, overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/listings')
    .set('Authorization', `Bearer ${token}`)
    .send({
      title: 'Test room',
      description: 'A test room description.',
      rent: 250,
      suburb: 'Testburb',
      roomType: 'private',
      ...overrides,
    });
  return res.body.listing;
}

// Deletes everything the tests created, in foreign-key-safe order.
export async function cleanupTestData() {
  const users = await prisma.user.findMany({
    where: { email: { endsWith: `@${TEST_DOMAIN}` } },
    select: { id: true },
  });
  const ids = users.map((u) => u.id);
  if (ids.length === 0) return;

  await prisma.message.deleteMany({ where: { senderId: { in: ids } } });
  await prisma.conversation.deleteMany({
    where: { OR: [{ seekerId: { in: ids } }, { ownerId: { in: ids } }] },
  });
  await prisma.listing.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}
