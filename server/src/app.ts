import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.js';
import conversationsRoutes from './routes/conversations.js';
import listingsRoutes from './routes/listings.js';
import uploadsRoutes from './routes/uploads.js';

// CLIENT_URL may list several origins so that Vercel preview deployments keep
// working alongside the production site.
export const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'roomshare-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/uploads', uploadsRoutes);
app.use('/api/conversations', conversationsRoutes);

export default app;
