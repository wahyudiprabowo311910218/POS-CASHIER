import { Router } from 'express';
import { pool } from '../db.js';

const r = Router();
const today = () => new Date().toISOString().slice(0, 10);

r.get('/', async (req, res, next) => {
  try {
    const from = req.query.date_from || today();
    const to = req.query.date_to || from;
    const [rows] = await pool.query(
      'SELECT id, expense_date AS date, category, description, amount FROM expenses WHERE expense_date BETWEEN ? AND ? ORDER BY expense_date DESC, id DESC',
      [from, to]);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
});

r.post('/', async (req, res, next) => {
  try {
    const { date, category, description, amount } = req.body || {};
    const amt = parseInt(amount) || 0;
    if (!description || !String(description).trim() || amt <= 0)
      return res.status(400).json({ success: false, message: 'Keterangan dan jumlah (>0) wajib diisi' });
    const [rs] = await pool.query(
      'INSERT INTO expenses (expense_date,category,description,amount) VALUES (?,?,?,?)',
      [date || today(), category || 'Lainnya', String(description).trim(), amt]);
    res.json({ success: true, id: rs.insertId });
  } catch (e) { next(e); }
});

r.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id=?', [Number(req.params.id)]);
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default r;
