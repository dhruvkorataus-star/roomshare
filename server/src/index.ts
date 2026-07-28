import 'dotenv/config';
import { createServer } from 'node:http';
import app, { allowedOrigins } from './app.js';
import { initRealtime } from './lib/realtime.js';

const PORT = process.env.PORT ?? 4000;

// Socket.io needs the underlying HTTP server so it can handle the websocket
// upgrade, so we create it explicitly instead of using app.listen().
const httpServer = createServer(app);
initRealtime(httpServer, allowedOrigins);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
