import { Router } from 'express';
import { pool } from '../db.js';

const r = Router();

r.get('/', async (_req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM menu ORDER BY category, name');
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
});

const clean = (b) => ({
  name: String(b.name || '').trim(),
  price: Math.max(0, parseInt(b.price) || 0),
  category: String(b.category || 'Coffee'),
  icon: String(b.icon || '☕').slice(0, 10),
  stock: Math.max(0, parseInt(b.stock) || 0),
});

r.post('/', async (req, res, next) => {
  try {
    const m = clean(req.body);
    if (!m.name) return res.status(400).json({ success: false, message: 'Nama wajib diisi' });
    const [rs] = await pool.query('INSERT INTO menu (name,price,category,icon,stock) VALUES (?,?,?,?,?)',
      [m.name, m.price, m.category, m.icon, m.stock]);
    if (m.stock > 0)
      await pool.query('INSERT INTO stock_history (menu_id,item_name,type,quantity,notes) VALUES (?,?,?,?,?)',
        [rs.insertId, m.name, 'initial', m.stock, 'Stok awal']);
    res.json({ success: true, id: rs.insertId });
  } catch (e) { next(e); }
});

r.put('/:id', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    const m = clean(req.body);
    if (!m.name) return res.status(400).json({ success: false, message: 'Nama wajib diisi' });
    await conn.beginTransaction();
    const [old] = await conn.query('SELECT stock FROM menu WHERE id=? FOR UPDATE', [id]);
    if (!old[0]) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Menu tidak ada' });
    }
    await conn.query('UPDATE menu SET name=?,price=?,category=?,icon=?,stock=? WHERE id=?',
      [m.name, m.price, m.category, m.icon, m.stock, id]);
    const diff = m.stock - old[0].stock;
    if (diff !== 0)
      await conn.query('INSERT INTO stock_history (menu_id,item_name,type,quantity,notes) VALUES (?,?,?,?,?)',
        [id, m.name, 'adjust', diff, 'Penyesuaian manual']);
    await conn.commit();
    res.json({ success: true });
  } catch (e) { await conn.rollback(); next(e); } finally { conn.release(); }
});

r.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM menu WHERE id=?', [Number(req.params.id)]);
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default r;
