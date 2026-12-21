import { WebSocketServer, type RawData } from 'ws';
import type { Server } from 'node:http';
import { z } from 'zod';
import { messages } from '../db/schema.js';
import { db } from '../db/index.js';

const messageSchema = z.string().min(1);
const textDecoder = new TextDecoder();
export function setupSockets(server: Server) {
  const wss = new WebSocketServer({ server });

  wss.on('error', console.error);

  async function handleMessage(data: RawData) {
    if (!Buffer.isBuffer(data)) return;
    const str = textDecoder.decode(data);

    const result = messageSchema.safeParse(str);
    if (!result.success) {
      return;
    }
    const msg = result.data;

    try {
      await db.insert(messages).values({ message: msg });
    } catch (err) {
      console.error('Failed to save message:', err);
    }
    for (const client of wss.clients) {
      client.send(msg);
    }
  }

  wss.on('connection', (socket) => {
    socket.on('message', (data) => {
      void handleMessage(data);
    });
  });
}
