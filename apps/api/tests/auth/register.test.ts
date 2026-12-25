import assert from 'node:assert/strict';
import argon2 from 'argon2';
import { describe, expect, test } from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db } from '#/db/index';
import { sessions, users } from '#/db/schema';
import {
  credentials,
  expectNewSession,
  sessionCookie,
  setupAuthTests,
} from '../helpers/auth.js';

setupAuthTests();

describe('POST /api/auth/register', () => {
  test('creates a user and a valid session', async () => {
    const startedAt = Date.now();
    const response = await request(app)
      .post('/api/auth/register')
      .send(credentials)
      .expect(201)
      .expect('Content-Type', /json/);

    const savedUsers = await db.select().from(users);
    expect(savedUsers).toHaveLength(1);
    const [user] = savedUsers;
    assert(user);

    expect(user.username).toBe(credentials.username);
    expect(user.passwordHash).not.toBe(credentials.password);
    expect(await argon2.verify(user.passwordHash, credentials.password)).toBe(
      true,
    );
    expect(await argon2.verify(user.passwordHash, 'wrong-password')).toBe(
      false,
    );
    expect(response.body).toEqual({ id: user.id, username: user.username });

    const token = await expectNewSession(response, user.id, startedAt);
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', sessionCookie(token))
      .expect(200, { id: user.id, username: user.username });
  });

  test.each([
    { username: 'abc', password: 'abc' },
    { username: 'a'.repeat(12), password: 'a'.repeat(32) },
  ])('accepts credentials at the length limits ($username)', async (body) => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(body);
    expect(registerRes.status).toBe(201);

    const loginRes = await request(app).post('/api/auth/login').send(body);
    expect(loginRes.status).toBe(200);
  });

  test('rejects a duplicate username', async () => {
    await request(app).post('/api/auth/register').send(credentials).expect(201);
    const originalUsers = await db.select().from(users);
    const originalSessions = await db.select().from(sessions);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...credentials, password: 'other-password' })
      .expect(409, { error: 'username already exists' });

    expect(response.headers['set-cookie']).toBeUndefined();
    expect(await db.select().from(users)).toEqual(originalUsers);
    expect(await db.select().from(sessions)).toEqual(originalSessions);
  });
});
