import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { cleanupTestData, createUser, uniqueEmail } from './helpers.js';

afterAll(cleanupTestData);

describe('POST /api/auth/signup', () => {
  it('creates a user and returns a token, without leaking the password hash', async () => {
    const email = uniqueEmail();
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Alice', email, password: 'password123' });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.email).toBe(email);
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email with 409', async () => {
    const email = uniqueEmail();
    await request(app).post('/api/auth/signup').send({ name: 'A', email, password: 'password123' });
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'B', email, password: 'password123' });

    expect(res.status).toBe(409);
  });

  it('rejects missing fields with 400', async () => {
    const res = await request(app).post('/api/auth/signup').send({ email: uniqueEmail() });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    const { email } = await createUser();
    const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
  });

  it('rejects a wrong password with 401', async () => {
    const { email } = await createUser();
    const res = await request(app).post('/api/auth/login').send({ email, password: 'wrongpass' });

    expect(res.status).toBe(401);
  });

  it('returns the same 401 for an unknown email (no user enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: uniqueEmail(), password: 'password123' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user with a valid token', async () => {
    const { token, user } = await createUser('Bob');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('rejects a request without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
