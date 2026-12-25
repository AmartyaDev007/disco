import { beforeEach, describe, expect, test } from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db } from '#/db/index';
import { sessions } from '#/db/schema';
import {
  credentials,
  expireSession,
  getSessionToken,
  registerToken,
  sessionCookie,
  setupAuthTests,
} from '../helpers/auth.js';

setupAuthTests();

describe('GET /api/auth/me', () => {
  test('returns the authenticated user', async () => {
    const registered = await request(app)
      .post('/api/auth/register')
      .send(credentials)
      .expect(201);
    const token = getSessionToken(registered);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(token))
      .expect(200);
    expect(response.body).toEqual(registered.body);
  });

  describe('invalid sessions', () => {
    let token: string;
    beforeEach(async () => {
      token = await registerToken();
    });

    test.each([
      ['missing cookie', ''],
      ['unknown token', sessionCookie('a'.repeat(64))],
    ])('rejects %s', async (_label, cookie) => {
      const originalSessions = await db.select().from(sessions);
      await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
      expect(await db.select().from(sessions)).toEqual(originalSessions);
    });

    test('rejects an expired session', async () => {
      await expireSession(token);
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', sessionCookie(token));
      expect(res.status).toBe(401);
    });
  });
});
