import { Router } from 'express';
import ExcelJS from 'exceljs';
import { pool } from '../db.js';
import { mapTx } from './transactions.js';

const r = Router();
const today = () => new Date().toISOString().slice(0, 10);

async function build(from, to) {
  const [txRows] = await pool.query(
    'SELECT * FROM transactions WHERE transaction_date BETWEEN ? AND ? ORDER BY transaction_date, transaction_time', [from, to]);
  const [exp] = await pool.query(
    'SELECT id, expense_date AS date, category, description, amount FROM expenses WHERE expense_date BETWEEN ? AND ? ORDER BY expense_date, id', [from, to]);
  const txs = txRows.map(mapTx);
  const sales = txs.reduce((s, t) => s + t.total, 0);
  const expenses = exp.reduce((s, e) => s + e.amount, 0);
  const byMethod = {}, items = {}, daily = {};
  for (const t of txs) {
    byMethod[t.payMethod] ??= { count: 0, total: 0 };
    byMethod[t.payMethod].count++;
    byMethod[t.payMethod].total += t.total;
    daily[t.date] ??= { sales: 0, expenses: 0 };
    daily[t.date].sales += t.total;
    for (const i of t.items) {
      items[i.name] ??= { name: i.name, qty: 0, sales: 0 };
      items[i.name].qty += i.qty;
      items[i.name].sales += i.qty * i.price;
    }
  }
  for (const e of exp) {
    daily[e.date] ??= { sales: 0, expenses: 0 };
    daily[e.date].expenses += e.amount;
  }
  return {
    txs, expenseList: exp,
    summary: {
      from, to, sales, count: txs.length,
      average: txs.length ? Math.round(sales / txs.length) : 0,
      expenses, profit: sales - expenses,
      byMethod: Object.entries(byMethod).map(([method, v]) => ({ method, ...v })),
      topItems: Object.values(items).sort((a, b) => b.qty - a.qty).slice(0, 10),
      daily: Object.entries(daily).sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v })),
    },
  };
}

r.get('/summary', async (req, res, next) => {
  try {
    const from = req.query.date_from || today();
    const to = req.query.date_to || from;
    res.json({ success: true, data: (await build(from, to)).summary });
  } catch (e) { next(e); }
});

// Dipanggil frontend dengan fetch + header Authorization, lalu hasilnya diunduh sebagai blob
r.get('/export', async (req, res, next) => {
  try {
    const from = req.query.date_from || today();
    const to = req.query.date_to || from;
    const { txs, expenseList, summary: s } = await build(from, to);
    const wb = new ExcelJS.Workbook();
    const rp = '"Rp" #,##0';
    const head = (ws) => {
      ws.getRow(1).font = { bold: true };
      ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5E6D0' } };
    };

    const ws1 = wb.addWorksheet('Ringkasan');
    ws1.columns = [{ width: 28 }, { width: 22 }];
    ws1.addRows([
      ['NONGKY CAFFE - Laporan'], ['Periode', `${from} s/d ${to}`], [],
      ['Total Penjualan', s.sales], ['Jumlah Transaksi', s.count], ['Rata-rata/Transaksi', s.average],
      ['Total Pengeluaran', s.expenses], ['Laba Kotor', s.profit], [],
      ['Metode Bayar', 'Total'],
      ...s.byMethod.map((m) => [`${m.method} (${m.count} trx)`, m.total]),
    ]);
    ws1.getRow(1).font = { bold: true, size: 14 };
    [4, 6, 7, 8].forEach((n) => (ws1.getCell(`B${n}`).numFmt = rp));
    ws1.getRow(10).font = { bold: true };
    for (let n = 11; n < 11 + s.byMethod.length; n++) ws1.getCell(`B${n}`).numFmt = rp;

    const ws2 = wb.addWorksheet('Penjualan');
    ws2.columns = [
      { header: 'No. Transaksi', key: 'id', width: 18 }, { header: 'Tanggal', key: 'date', width: 12 },
      { header: 'Jam', key: 'time', width: 10 }, { header: 'Item', key: 'items', width: 50 },
      { header: 'Subtotal', key: 'subtotal', width: 14 }, { header: 'Diskon', key: 'discount', width: 12 },
      { header: 'Total', key: 'total', width: 14 }, { header: 'Metode', key: 'payMethod', width: 12 },
    ];
    txs.forEach((t) => ws2.addRow({ ...t, items: t.items.map((i) => `${i.name} x${i.qty}`).join(', ') }));
    ['subtotal', 'discount', 'total'].forEach((k) => (ws2.getColumn(k).numFmt = rp));
    head(ws2);

    const ws3 = wb.addWorksheet('Pengeluaran');
    ws3.columns = [
      { header: 'Tanggal', key: 'date', width: 12 }, { header: 'Kategori', key: 'category', width: 18 },
      { header: 'Keterangan', key: 'description', width: 45 }, { header: 'Jumlah', key: 'amount', width: 14 },
    ];
    expenseList.forEach((e) => ws3.addRow(e));
    ws3.getColumn('amount').numFmt = rp;
    head(ws3);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="laporan-${from}_${to}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) { next(e); }
});

export default r;
