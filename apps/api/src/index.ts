import './utils/config.js';
import './db/index.js';
import { app } from './app.js';
import { createServer } from 'node:http';
import { setupSockets } from './sockets/index.js';

const PORT = 3000;
export const server = createServer(app);

setupSockets(server);

server.listen(PORT, () => {
  console.log(`success: server running on PORT: ${PORT}`);
});
