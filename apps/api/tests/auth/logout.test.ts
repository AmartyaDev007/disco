import assert from 'node:assert/strict';
import { beforeEach, describe, expect, test } from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db } from '#/db/index';
import { sessions, users } from '#/db/schema';
import { hashToken } from '#/utils/authHelpers';
import {
  credentials,
  expireSession,
  getSessionToken,
  registerToken,
  sessionCookie,
  setupAuthTests,
} from '../helpers/auth.js';

setupAuthTests();

describe('POST /api/auth/logout', () => {
  let token: string;

  beforeEach(async () => {
    token = await registerToken();
  });

  test('deletes only the current session', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send(credentials)
      .expect(200);
    const otherToken = getSessionToken(login);

    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie(token))
      .expect(204, '');

    const remainingSessions = await db.select().from(sessions);
    expect(remainingSessions.map((session) => session.tokenHash)).toEqual([
      hashToken(otherToken),
    ]);
    expect(await db.select().from(users)).toHaveLength(1);

    await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(token))
      .expect(401);
    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie(token))
      .expect(401);
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(otherToken))
      .expect(200);
  });

  test('clears the session_token cookie', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie(token))
      .expect(204);

    const cookies = response.headers['set-cookie'] as string[] | undefined;
    const cookie = cookies?.find((value) =>
      value.startsWith('session_token=;'),
    );
    assert(cookie, 'Expected session_token to be cleared');
    const expires = cookie.match(/(?:^|;\s*)Expires=([^;]+)/i)?.[1];
    assert(expires, 'Expected the cookie to expire');
    expect(new Date(expires).getTime()).toBeLessThanOrEqual(Date.now());
  });

  test.each([
    ['missing cookie', ''],
    ['unknown token', sessionCookie('a'.repeat(64))],
  ])('rejects logout with %s', async (_label, cookie) => {
    const originalSessions = await db.select().from(sessions);
    await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .expect(401);
    expect(await db.select().from(sessions)).toEqual(originalSessions);
  });

  test('rejects an expired session', async () => {
    await expireSession(token);
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie(token));
    expect(res.status).toBe(401);
  });

  test('rejects malformed JSON and keeps the session', async () => {
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', sessionCookie(token))
      .type('json')
      .send('{');
    expect(logoutRes.status).toBe(400);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(token));
    expect(meRes.status).toBe(200);
  });
});
