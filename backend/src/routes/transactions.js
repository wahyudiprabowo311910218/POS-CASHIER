import { Router } from 'express';
import { pool } from '../db.js';

const r = Router();
const today = () => new Date().toISOString().slice(0, 10);

export const mapTx = (t) => ({
  id: t.id, date: t.transaction_date, time: t.transaction_time,
  subtotal: t.subtotal, discount: t.discount, total: t.total, paid: t.paid,
  change: t.change_amount, payMethod: t.payment_method,
  items: JSON.parse(t.items_json || '[]'),
});

r.get('/', async (req, res, next) => {
  try {
    const from = req.query.date_from || today();
    const to = req.query.date_to || from;
    const [rows] = await pool.query(
      'SELECT * FROM transactions WHERE transaction_date BETWEEN ? AND ? ORDER BY transaction_date DESC, transaction_time DESC',
      [from, to]);
    res.json({ success: true, data: rows.map(mapTx) });
  } catch (e) { next(e); }
});

r.post('/', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const b = req.body || {};
    const items = Array.isArray(b.items) ? b.items : [];
    if (!b.id || items.length === 0)
      return res.status(400).json({ success: false, message: 'Data transaksi tidak lengkap' });
    await conn.beginTransaction();
    for (const it of items) {
      const [u] = await conn.query('UPDATE menu SET stock = stock - ? WHERE id=? AND stock >= ?', [it.qty, it.id, it.qty]);
      if (u.affectedRows === 0) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: `Stok "${it.name}" tidak cukup` });
      }
      await conn.query('INSERT INTO stock_history (menu_id,item_name,type,quantity,notes) VALUES (?,?,?,?,?)',
        [it.id, it.name, 'sale', -it.qty, `Transaksi ${b.id}`]);
    }
    await conn.query(
      `INSERT INTO transactions (id,transaction_date,transaction_time,subtotal,discount,total,paid,change_amount,payment_method,items_json)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [b.id, b.date, b.time, b.subtotal, b.discount, b.total, b.paid, Math.max(0, b.change || 0),
       b.payment_method || 'Cash', JSON.stringify(items)]);
    await conn.commit();
    res.json({ success: true });
  } catch (e) { await conn.rollback(); next(e); } finally { conn.release(); }
});

r.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM transactions WHERE id=?', [req.params.id]);
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default r;
