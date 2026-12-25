import { beforeEach, describe, expect, test } from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db } from '#/db/index';
import { sessions, users } from '#/db/schema';
import { createUser, credentials, setupAuthTests } from '../helpers/auth.js';

setupAuthTests();

// Register and login use the same credentials contract.
describe.each(['register', 'login'] as const)(
  'POST /api/auth/%s validation',
  (route) => {
    const path = `/api/auth/${route}`;

    beforeEach(async () => {
      if (route === 'login') await createUser();
    });

    async function expectInvalidBody(req: request.Test) {
      const response = await req.expect(400).expect('Content-Type', /json/);
      expect(response.body).toHaveProperty('error');
      expect(response.headers['set-cookie']).toBeUndefined();
      expect(await db.select().from(sessions)).toHaveLength(0);
      expect(await db.select().from(users)).toHaveLength(
        route === 'login' ? 1 : 0,
      );
      return response;
    }

    test.each([
      ['empty object', {}],
      ['missing username', { password: credentials.password }],
      ['missing password', { username: credentials.username }],
      ['extra field', { ...credentials, role: 'admin' }],
      ['numeric username', { ...credentials, username: 123 }],
      ['numeric password', { ...credentials, password: 123 }],
      ['null password', { ...credentials, password: null }],
      ['short username', { ...credentials, username: 'ab' }],
      ['long username', { ...credentials, username: 'a'.repeat(13) }],
      ['short password', { ...credentials, password: 'ab' }],
      ['long password', { ...credentials, password: 'a'.repeat(33) }],
      ['array', [credentials]],
      ['null', null],
    ])('rejects %s', async (_label, body) => {
      await expectInvalidBody(
        request(app).post(path).type('json').send(JSON.stringify(body)),
      );
    });

    test.each([
      ['text/plain', JSON.stringify(credentials)],
      [
        'application/x-www-form-urlencoded',
        new URLSearchParams(credentials).toString(),
      ],
    ])('rejects %s bodies', async (contentType, body) => {
      await expectInvalidBody(
        request(app).post(path).type(contentType).send(body),
      );
    });

    test('rejects multipart/form-data', async () => {
      await expectInvalidBody(
        request(app)
          .post(path)
          .field('username', credentials.username)
          .field('password', credentials.password),
      );
    });

    test('rejects malformed JSON', async () => {
      const response = await expectInvalidBody(
        request(app).post(path).type('json').send('{"username":'),
      );
      expect(response.body).toEqual({ error: 'Invalid Body' });
    });

    test('rejects a missing body', async () => {
      await expectInvalidBody(request(app).post(path));
    });
  },
);
