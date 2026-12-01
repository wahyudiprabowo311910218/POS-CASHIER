import { useCallback, useEffect, useState } from 'react';
import { api, errMsg, downloadExcel } from '../api';
import { DateRange, Stat } from '../components/Modal';
import { fmt, ymd, monthRange, EXPENSE_CATEGORIES } from '../utils';

export default function Expenses() {
  const [from, setFrom] = useState(ymd());
  const [to, setTo] = useState(ymd());
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({ date: ymd(), category: EXPENSE_CATEGORIES[0], description: '', amount: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get('/expenses', { params: { date_from: from, date_to: to } })
      .then((r) => setRows(r.data.data))
      .catch((e) => alert('❌ ' + errMsg(e)));
  }, [from, to]);
  useEffect(load, [load]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/expenses', form);
      setForm((f) => ({ ...f, description: '', amount: '' }));
      load();
    } catch (err) { alert('❌ ' + errMsg(err)); } finally { setBusy(false); }
  };

  const del = async (id) => {
    if (!window.confirm('Hapus pengeluaran ini?')) return;
    try { await api.delete(`/expenses/${id}`); load(); } catch (e) { alert('❌ ' + errMsg(e)); }
  };

  const exportXlsx = () => downloadExcel(from, to).catch((e) => alert('❌ ' + errMsg(e)));

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold">Pengeluaran</h1>
      <p className="mb-5 text-sm text-roast/60">Catat uang keluar (belanja bahan, operasional, dll.) lalu unduh sebagai Excel</p>

      <form onSubmit={submit} className="card mb-6 grid gap-3 p-5 md:grid-cols-[150px_180px_1fr_160px_auto] md:items-end">
        <div><label className="label">Tanggal</label><input type="date" className="input" value={form.date} onChange={set('date')} required /></div>
        <div>
          <label className="label">Kategori</label>
          <select className="input" value={form.category} onChange={set('category')}>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <div><label className="label">Keterangan</label><input className="input" placeholder="mis. Beli susu & gula" value={form.description} onChange={set('description')} required /></div>
        <div><label className="label">Jumlah (Rp)</label><input type="number" min="1" className="input" value={form.amount} onChange={set('amount')} required /></div>
        <button className="btn-primary" disabled={busy}>Submit</button>
      </form>

      <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo}>
        <button className="btn-ghost" onClick={() => { setFrom(ymd()); setTo(ymd()); }}>Hari ini</button>
        <button className="btn-ghost" onClick={() => { const [a, b] = monthRange(); setFrom(a); setTo(b); }}>Bulan ini</button>
        <button className="btn-green" onClick={exportXlsx}>⬇ Unduh Excel</button>
      </DateRange>

      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <Stat icon="💸" label="Total pengeluaran (periode)" value={fmt(rows.reduce((s, r) => s + r.amount, 0))} tone="text-copper" />
        <Stat icon="🧾" label="Jumlah catatan" value={`${rows.length} item`} />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-latte"><tr><th className="th">Tanggal</th><th className="th">Kategori</th><th className="th">Keterangan</th><th className="th text-right">Jumlah</th><th className="th"></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="td py-10 text-center text-roast/40">Belum ada pengeluaran pada periode ini</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-latte">
                <td className="td">{r.date}</td>
                <td className="td"><span className="rounded-full bg-latte px-3 py-0.5 text-xs font-semibold text-roast">{r.category}</span></td>
                <td className="td">{r.description}</td>
                <td className="td text-right font-bold text-copper">{fmt(r.amount)}</td>
                <td className="td text-right"><button className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => del(r.id)}>🗑</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
