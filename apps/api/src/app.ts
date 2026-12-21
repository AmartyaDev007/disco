import express from 'express';
export const app = express();
import { db } from './db/index.js';
import { messages } from './db/schema.js';

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
  });
});

app.get('/api/data', async (_req, res) => {
  const data = await db.select().from(messages);
  const msg = data.map((item) => item.message);
  res.json(msg);
});
