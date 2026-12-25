import { db } from '../db/index.js';
import { messages } from '../db/schema.js';
import type { Request, Response } from 'express';

export async function getMessages(_req: Request, res: Response) {
  const data = await db.select().from(messages);
  const msg = data.map((item) => item.message);
  res.json(msg);
}
