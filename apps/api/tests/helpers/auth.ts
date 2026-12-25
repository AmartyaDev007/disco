import assert from 'node:assert/strict';
import argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import { afterAll, afterEach, beforeEach, expect } from 'vitest';
import request, { type Response } from 'supertest';
import { app } from '#/app';
import { db, pool } from '#/db/index';
import { sessions, users } from '#/db/schema';
import { hashToken } from '#/utils/authHelpers';

export const credentials = { username: 'alice', password: 'password123' };

export function setupAuthTests() {
  async function clearAuthData() {
    await db.delete(sessions);
    await db.delete(users);
  }

  beforeEach(clearAuthData);
  afterEach(clearAuthData);
  afterAll(() => pool.end());
}

export async function createUser() {
  const [user] = await db
    .insert(users)
    .values({
      username: credentials.username,
      passwordHash: await argon2.hash(credentials.password),
    })
    .returning();
  assert(user);
  return user;
}

export function sessionCookie(token: string) {
  return `session_token=${token}`;
}

export function getSessionToken(response: Response) {
  const cookies = response.headers['set-cookie'] as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith('session_token='));
  const token = cookie?.split(';')[0]?.slice('session_token='.length);
  assert(token, 'Expected a session_token cookie');
  return token;
}

export async function registerToken() {
  const response = await request(app)
    .post('/api/auth/register')
    .send(credentials)
    .expect(201);
  return getSessionToken(response);
}

export async function expireSession(token: string) {
  await db
    .update(sessions)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(eq(sessions.tokenHash, hashToken(token)));
}

export async function expectNewSession(
  response: Response,
  userId: number,
  startedAt: number,
) {
  const token = getSessionToken(response);
  const cookies = response.headers['set-cookie'] as string[] | undefined;
  const cookie = cookies?.find((value) => value.startsWith('session_token='));
  assert(cookie);

  expect(token).toMatch(/^[a-f0-9]{64}$/);
  expect(cookie.split('; ')).toEqual(
    expect.arrayContaining(['HttpOnly', 'SameSite=Lax']),
  );

  const savedSessions = await db.select().from(sessions);
  expect(savedSessions).toHaveLength(1);
  const [session] = savedSessions;
  assert(session);

  expect(session.userId).toBe(userId);
  expect(session.tokenHash).toBe(hashToken(token));
  expect(session.tokenHash).not.toBe(token);

  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  expect(session.expiresAt.getTime()).toBeGreaterThanOrEqual(
    startedAt + sevenDays,
  );
  expect(session.expiresAt.getTime()).toBeLessThanOrEqual(
    Date.now() + sevenDays,
  );

  return token;
}
