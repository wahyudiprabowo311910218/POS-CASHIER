import 'dotenv/config';
import readline from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const username = (await rl.question('Username admin [admin]: ')).trim() || 'admin';
const password = await rl.question('Password (min 6 karakter): ');
rl.close();
if (password.length < 6) {
  console.error('Password terlalu pendek');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 10);
await pool.query(
  'INSERT INTO users (username,password_hash) VALUES (?,?) ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash)',
  [username, hash]);
console.log(`Admin "${username}" siap dipakai.`);
await pool.end();
