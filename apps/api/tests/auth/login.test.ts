import { describe, expect, test } from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db } from '#/db/index';
import { sessions, users } from '#/db/schema';
import { hashToken } from '#/utils/authHelpers';
import {
  createUser,
  credentials,
  expectNewSession,
  getSessionToken,
  sessionCookie,
  setupAuthTests,
} from '../helpers/auth.js';

setupAuthTests();

describe('POST /api/auth/login', () => {
  test('logs in with valid credentials', async () => {
    const user = await createUser();
    const startedAt = Date.now();
    const response = await request(app)
      .post('/api/auth/login')
      .send(credentials)
      .expect(200, { id: user.id, username: user.username })
      .expect('Content-Type', /json/);

    const token = await expectNewSession(response, user.id, startedAt);
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(token))
      .expect(200, { id: user.id, username: user.username });
    expect(await db.select().from(users)).toEqual([user]);
  });

  test.each([
    ['wrong password', { ...credentials, password: 'incorrect' }],
    ['unknown username', { ...credentials, username: 'unknown' }],
  ])('rejects %s', async (_label, body) => {
    const user = await createUser();
    const response = await request(app)
      .post('/api/auth/login')
      .send(body)
      .expect(401);

    expect(response.headers['set-cookie']).toBeUndefined();
    expect(await db.select().from(sessions)).toHaveLength(0);
    expect(await db.select().from(users)).toEqual([user]);
  });

  test('creates a different session on each login', async () => {
    await createUser();
    const first = await request(app)
      .post('/api/auth/login')
      .send(credentials)
      .expect(200);
    const second = await request(app)
      .post('/api/auth/login')
      .send(credentials)
      .expect(200);

    const firstToken = getSessionToken(first);
    const secondToken = getSessionToken(second);
    expect(firstToken).not.toBe(secondToken);

    const savedSessions = await db.select().from(sessions);
    expect(savedSessions).toHaveLength(2);
    expect(savedSessions.map((session) => session.tokenHash)).toEqual(
      expect.arrayContaining([hashToken(firstToken), hashToken(secondToken)]),
    );
  });
});
