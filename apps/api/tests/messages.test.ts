import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
} from 'vitest';
import request from 'supertest';
import { app } from '#/app';
import { db, pool } from '#/db/index';
import { messages } from '#/db/schema';

beforeEach(async () => {
  await db.delete(messages);
});

afterEach(async () => {
  await db.delete(messages);
});

afterAll(async () => {
  await pool.end();
});

describe('GET /api/messages', () => {
  test('returns all message strings', async () => {
    await db
      .insert(messages)
      .values([{ message: 'Hello' }, { message: 'Goodbye' }]);

    const response = await request(app)
      .get('/api/messages')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(response.body).toHaveLength(2);
    expect(response.body).toEqual(expect.arrayContaining(['Hello', 'Goodbye']));
  });

  test('returns an empty array when there are no messages', async () => {
    const response = await request(app)
      .get('/api/messages')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(response.body).toEqual([]);
  });
});

describe('GET api/messages', () => {
  test('returns all messages', async () => {
    await db
      .insert(messages)
      .values([{ message: 'hello' }, { message: 'Goodbye' }]);

    const res = await request(app)
      .get('/api/messages')
      .expect(200)
      .expect('Content-Type', /json/);

    expect(res.body).toHaveLength(2);
    expect(res.body).toEqual(expect.arrayContaining(['hello', 'Goodbye']));
  });
});
