import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { requireAuth } from './auth.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import txRoutes from './routes/transactions.js';
import expenseRoutes from './routes/expenses.js';
import reportRoutes from './routes/reports.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi di backend/.env');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: (process.env.CORS_ORIGIN || '').split(',').filter(Boolean) }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api', requireAuth);
app.use('/api/menu', menuRoutes);
app.use('/api/transactions', txRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/reports', reportRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Kesalahan server' });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`API berjalan di http://localhost:${port}`));
