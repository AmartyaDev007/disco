import assert from 'node:assert/strict';
import { afterEach, describe, expect, test, vi } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { eq } from 'drizzle-orm';
import { db } from '#/db/index';
import { sessions, users } from '#/db/schema';
import { validateSession } from '#/middleware/session';
import { generateRandomToken, hashToken } from '#/utils/authHelpers';
import { sessionCookie, setupAuthTests } from './helpers/auth.js';

// A test-only route exposes the value attached by the middleware.
const app = express();
app.use(cookieParser());
app.use(validateSession);
app.get('/session', (req, res) => {
  res.json({ session: req.session ?? null });
});

async function createSession({
  username = 'alice',
  expiresAt = new Date(Date.now() + 60_000),
} = {}) {
  const [user] = await db
    .insert(users)
    .values({ username, passwordHash: 'unused-test-hash' })
    .returning();
  assert(user);

  const token = generateRandomToken();
  const [session] = await db
    .insert(sessions)
    .values({ userId: user.id, tokenHash: hashToken(token), expiresAt })
    .returning();
  assert(session);

  return { token, session };
}

function requestWithToken(token: string) {
  return request(app).get('/session').set('Cookie', sessionCookie(token));
}

setupAuthTests();
afterEach(() => {
  vi.useRealTimers();
});

describe('validateSession', () => {
  test('attaches the matching database session to req.session', async () => {
    await createSession({ username: 'bob' });
    const { token, session } = await createSession();

    const response = await requestWithToken(token).expect(200);

    expect(response.body).toEqual({
      session: {
        ...session,
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
      },
    });
  });

  test.each([
    ['missing cookie', ''],
    ['empty cookie', 'session_token='],
    ['unrecognized token', 'session_token=unknown-token'],
    ['unrelated cookie', 'other_cookie=value'],
    [
      'non-string cookie',
      `session_token=${encodeURIComponent('j:{"token":"value"}')}`,
    ],
  ])('continues without a session: %s', async (_label, cookie) => {
    await createSession();

    const response = await request(app)
      .get('/session')
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual({ session: null });
  });

  test('does not authenticate a stored token hash as a raw token', async () => {
    const { session } = await createSession();

    const response = await requestWithToken(session.tokenHash).expect(200);

    expect(response.body).toEqual({ session: null });
  });

  test('does not attach a deleted session', async () => {
    const { token, session } = await createSession();
    await db.delete(sessions).where(eq(sessions.id, session.id));

    const response = await requestWithToken(token).expect(200);

    expect(response.body).toEqual({ session: null });
  });

  test('does not attach a session whose expiry timestamp is in the past', async () => {
    const { token } = await createSession({
      expiresAt: new Date(Date.now() - 60_000),
    });

    const response = await requestWithToken(token).expect(200);

    expect(response.body).toEqual({ session: null });
  });

  test('accepts a session before expiry and rejects it at and after expiry', async () => {
    // Freeze only Date so HTTP requests and the database can still use real timers.
    vi.useFakeTimers({ toFake: ['Date'] });
    const expiresAt = new Date(Date.now() + 60_000);
    const { token } = await createSession({ expiresAt });

    vi.setSystemTime(expiresAt.getTime() - 1);
    const beforeExpiry = await requestWithToken(token).expect(200);
    expect(beforeExpiry.body).toHaveProperty(
      'session.tokenHash',
      hashToken(token),
    );

    vi.setSystemTime(expiresAt);
    const atExpiry = await requestWithToken(token).expect(200);
    expect(atExpiry.body).toEqual({ session: null });

    vi.setSystemTime(expiresAt.getTime() + 1);
    const afterExpiry = await requestWithToken(token).expect(200);
    expect(afterExpiry.body).toEqual({ session: null });
  });

  test('does not leak an authenticated session into another request', async () => {
    const { token } = await createSession();
    const authenticated = await requestWithToken(token).expect(200);
    expect(authenticated.body).toHaveProperty(
      'session.tokenHash',
      hashToken(token),
    );

    const anonymous = await request(app).get('/session').expect(200);
    expect(anonymous.body).toEqual({ session: null });
  });
});
