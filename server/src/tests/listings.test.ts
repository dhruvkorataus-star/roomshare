import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { cleanupTestData, createListing, createUser } from './helpers.js';

afterAll(cleanupTestData);

describe('POST /api/listings', () => {
  it('rejects an unauthenticated request with 401', async () => {
    const res = await request(app).post('/api/listings').send({ title: 'x' });
    expect(res.status).toBe(401);
  });

  it('rejects a non-numeric rent with 400', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x', description: 'y', rent: '250', suburb: 's', roomType: 'private' });

    expect(res.status).toBe(400);
  });

  it('creates a listing for the logged-in user', async () => {
    const { token, user } = await createUser();
    const res = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Nice room', description: 'd', rent: 300, suburb: 'Kew', roomType: 'shared' });

    expect(res.status).toBe(201);
    expect(res.body.listing.userId).toBe(user.id);
  });
});

describe('GET /api/listings (browse)', () => {
  it('never exposes the poster email or password hash', async () => {
    const { token } = await createUser();
    await createListing(token);

    const res = await request(app).get('/api/listings');
    expect(res.status).toBe(200);
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain('@vitest.local');
  });
});

describe('GET /api/listings/mine', () => {
  it('returns only the caller’s own listings, and is not shadowed by /:id', async () => {
    const owner = await createUser();
    const other = await createUser();
    await createListing(owner.token, { title: 'Mine 1' });
    await createListing(other.token, { title: 'Someone else' });

    const res = await request(app)
      .get('/api/listings/mine')
      .set('Authorization', `Bearer ${owner.token}`);

    expect(res.status).toBe(200);
    expect(res.body.listings.every((l: { userId: string }) => l.userId === owner.user.id)).toBe(true);
  });
});

describe('ownership on PUT/DELETE /api/listings/:id', () => {
  it('lets the owner edit their listing', async () => {
    const { token } = await createUser();
    const listing = await createListing(token, { title: 'Before' });

    const res = await request(app)
      .put(`/api/listings/${listing.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'After', description: 'd', rent: 400, suburb: 's', roomType: 'private' });

    expect(res.status).toBe(200);
    expect(res.body.listing.title).toBe('After');
  });

  it('forbids a different user from editing (403)', async () => {
    const owner = await createUser();
    const attacker = await createUser();
    const listing = await createListing(owner.token);

    const res = await request(app)
      .put(`/api/listings/${listing.id}`)
      .set('Authorization', `Bearer ${attacker.token}`)
      .send({ title: 'Hacked', description: 'd', rent: 1, suburb: 's', roomType: 'private' });

    expect(res.status).toBe(403);
  });

  it('forbids a different user from deleting (403)', async () => {
    const owner = await createUser();
    const attacker = await createUser();
    const listing = await createListing(owner.token);

    const res = await request(app)
      .delete(`/api/listings/${listing.id}`)
      .set('Authorization', `Bearer ${attacker.token}`);

    expect(res.status).toBe(403);
  });

  it('returns 404 for a listing that does not exist', async () => {
    const { token } = await createUser();
    const res = await request(app)
      .delete('/api/listings/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });

  it('lets the owner delete their listing', async () => {
    const { token } = await createUser();
    const listing = await createListing(token);

    const del = await request(app)
      .delete(`/api/listings/${listing.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const gone = await request(app).get(`/api/listings/${listing.id}`);
    expect(gone.status).toBe(404);
  });
});
