import 'dotenv/config';
import express from 'express';
import authRoutes from './routes/auth.js';
import listingsRoutes from './routes/listings.js';

const app = express();

const PORT = process.env.PORT ?? 4000;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'roomshare-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
