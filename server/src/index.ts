import 'dotenv/config';
import express from 'express';
import prisma from './lib/prisma.js';

const app = express();

const PORT = process.env.PORT ?? 4000;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'roomshare-api' });
});

app.listen(PORT, async () => {
  const userCount = await prisma.user.count();
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Connected to database (${userCount} users)`);
});
