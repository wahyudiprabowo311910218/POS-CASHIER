import { useCallback, useEffect, useState } from 'react';
import { api, errMsg } from '../api';
import Modal, { DateRange, Stat } from '../components/Modal';
import { fmt, ymd, monthRange, printReceipt } from '../utils';

export default function History() {
  const [from, setFrom] = useState(ymd());
  const [to, setTo] = useState(ymd());
  const [txs, setTxs] = useState([]);
  const [sel, setSel] = useState(null);

  const load = useCallback(() => {
    api.get('/transactions', { params: { date_from: from, date_to: to } })
      .then((r) => setTxs(r.data.data))
      .catch((e) => alert('❌ ' + errMsg(e)));
  }, [from, to]);
  useEffect(load, [load]);

  const del = async (id) => {
    if (!window.confirm(`Hapus transaksi ${id}?\nData tidak bisa dikembalikan dan stok tidak otomatis dikembalikan.`)) return;
    try { await api.delete(`/transactions/${id}`); setSel(null); load(); } catch (e) { alert('❌ ' + errMsg(e)); }
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold">Riwayat Transaksi</h1>
      <p className="mb-5 text-sm text-roast/60">Klik baris untuk melihat detail</p>
      <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo}>
        <button className="btn-ghost" onClick={() => { setFrom(ymd()); setTo(ymd()); }}>Hari ini</button>
        <button className="btn-ghost" onClick={() => { const [a, b] = monthRange(); setFrom(a); setTo(b); }}>Bulan ini</button>
      </DateRange>
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <Stat icon="💰" label="Total penjualan" value={fmt(txs.reduce((s, t) => s + t.total, 0))} tone="text-leaf" />
        <Stat icon="🧾" label="Jumlah transaksi" value={`${txs.length} trx`} />
      </div>
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-latte"><tr><th className="th">No. Transaksi</th><th className="th">Waktu</th><th className="th">Item</th><th className="th">Total</th><th className="th">Bayar</th><th className="th">Aksi</th></tr></thead>
          <tbody>
            {txs.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-roast/40">Belum ada transaksi</td></tr>}
            {txs.map((t) => (
              <tr key={t.id} onClick={() => setSel(t)} className="cursor-pointer border-t border-latte hover:bg-cream">
                <td className="td font-semibold">{t.id}</td>
                <td className="td text-xs text-roast/60">{t.date} {t.time}</td>
                <td className="td">{t.items.map((i) => `${i.name}(${i.qty})`).join(', ')}</td>
                <td className="td font-bold text-copper">{fmt(t.total)}</td>
                <td className="td">{t.payMethod}</td>
                <td className="td" onClick={(e) => e.stopPropagation()}>
                  <div className="flex gap-1.5">
                    <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => printReceipt(t)}>🖨 Cetak</button>
                    <button className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => del(t.id)}>🗑 Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sel && (
        <Modal title={sel.id} onClose={() => setSel(null)}>
          <div className="mb-3 text-xs text-roast/60">{sel.date} {sel.time} · {sel.payMethod}</div>
          {sel.items.map((i) => (
            <div key={i.id} className="flex justify-between border-b border-latte py-1.5 text-sm"><span>{i.icon} {i.name} × {i.qty}</span><span className="font-semibold">{fmt(i.price * i.qty)}</span></div>
          ))}
          {sel.discount > 0 && <div className="mt-2 flex justify-between text-sm"><span>Diskon</span><span>-{fmt(sel.discount)}</span></div>}
          <div className="mt-2 flex justify-between text-lg font-bold text-copper"><span>Total</span><span>{fmt(sel.total)}</span></div>
          <div className="mt-4 flex gap-2">
            <button className="btn-green flex-1" onClick={() => printReceipt(sel)}>🖨 Cetak ulang</button>
            <button className="btn-ghost flex-1" onClick={() => setSel(null)}>Tutup</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
