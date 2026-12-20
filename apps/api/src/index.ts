import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { initialData } from './db.js';

const PORT = 3000;

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

wss.on('error', console.error);

wss.on('connection', (socket) => {
  socket.on('message', (data) => {
    const msg = data.toString();

    console.log('received: %s', msg);
    initialData.push(msg);
    for (const client of wss.clients) {
      client.send(msg);
    }
  });
});

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
  });
});

app.get('/api/data', (_req, res) => {
  res.json(initialData);
});

server.listen(PORT, () => {
  console.log(`success: server running on PORT: ${PORT}`);
});
