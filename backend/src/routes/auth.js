import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { signToken, requireAuth } from '../auth.js';

const r = Router();

r.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    const [rows] = await pool.query('SELECT * FROM users WHERE username=?', [username || '']);
    const u = rows[0];
    if (!u || !(await bcrypt.compare(password || '', u.password_hash)))
      return res.status(401).json({ success: false, message: 'Username atau password salah' });
    res.json({ success: true, token: signToken(u), user: { id: u.id, username: u.username } });
  } catch (e) { next(e); }
});

r.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body || {};
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter' });
    const [rows] = await pool.query('SELECT * FROM users WHERE id=?', [req.user.id]);
    if (!rows[0] || !(await bcrypt.compare(oldPassword || '', rows[0].password_hash)))
      return res.status(400).json({ success: false, message: 'Password lama salah' });
    await pool.query('UPDATE users SET password_hash=? WHERE id=?', [await bcrypt.hash(newPassword, 10), req.user.id]);
    res.json({ success: true });
  } catch (e) { next(e); }
});

export default r;
