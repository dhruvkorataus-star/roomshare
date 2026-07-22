import 'dotenv/config';
import { createServer } from 'node:http';
import cors from 'cors';
import express from 'express';
import { initRealtime } from './lib/realtime.js';
import authRoutes from './routes/auth.js';
import conversationsRoutes from './routes/conversations.js';
import listingsRoutes from './routes/listings.js';
import uploadsRoutes from './routes/uploads.js';

const app = express();

const PORT = process.env.PORT ?? 4000;

// CLIENT_URL may list several origins so that Vercel preview deployments keep
// working alongside the production site.
const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'roomshare-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/conversations', conversationsRoutes);

// Socket.io needs the underlying HTTP server so it can handle the websocket
// upgrade, so we create it explicitly instead of using app.listen().
const httpServer = createServer(app);
initRealtime(httpServer, allowedOrigins);

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
