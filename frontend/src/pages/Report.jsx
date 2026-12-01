import { useCallback, useEffect, useState } from 'react';
import { api, errMsg, downloadExcel } from '../api';
import { DateRange, Stat } from '../components/Modal';
import { fmt, ymd, monthRange, printReport, PAY_ICONS } from '../utils';

export default function Report() {
  const [from, setFrom] = useState(ymd());
  const [to, setTo] = useState(ymd());
  const [s, setS] = useState(null);

  const load = useCallback(() => {
    api.get('/reports/summary', { params: { date_from: from, date_to: to } })
      .then((r) => setS(r.data.data))
      .catch((e) => alert('❌ ' + errMsg(e)));
  }, [from, to]);
  useEffect(load, [load]);

  const printIt = async () => {
    try {
      const [t, e] = await Promise.all([
        api.get('/transactions', { params: { date_from: from, date_to: to } }),
        api.get('/expenses', { params: { date_from: from, date_to: to } }),
      ]);
      printReport(s, t.data.data, e.data.data);
    } catch (err) { alert('❌ ' + errMsg(err)); }
  };

  const maxDaily = s ? Math.max(...s.daily.map((d) => Math.max(d.sales, d.expenses)), 1) : 1;
  const maxQty = s?.topItems[0]?.qty || 1;

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold">Laporan Penjualan</h1>
      <p className="mb-5 text-sm text-roast/60">Ringkasan penjualan, pengeluaran, dan laba kotor</p>
      <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo}>
        <button className="btn-ghost" onClick={() => { setFrom(ymd()); setTo(ymd()); }}>Hari ini</button>
        <button className="btn-ghost" onClick={() => { const [a, b] = monthRange(); setFrom(a); setTo(b); }}>Bulan ini</button>
        <button className="btn-green" onClick={() => downloadExcel(from, to).catch((e) => alert('❌ ' + errMsg(e)))}>⬇ Unduh Excel</button>
        <button className="btn-ghost" onClick={printIt} disabled={!s}>🖨 Cetak</button>
      </DateRange>

      {s && (
        <>
          <div className="my-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Stat icon="💰" label="Total penjualan" value={fmt(s.sales)} tone="text-leaf" />
            <Stat icon="🧾" label="Jumlah transaksi" value={`${s.count} trx`} />
            <Stat icon="📈" label="Rata-rata / transaksi" value={fmt(s.average)} />
            <Stat icon="💸" label="Total pengeluaran" value={fmt(s.expenses)} tone="text-copper" />
            <Stat icon="🏦" label="Laba kotor" value={fmt(s.profit)} tone={s.profit >= 0 ? 'text-leaf' : 'text-red-600'} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-4 font-bold">Metode pembayaran</h3>
              {s.byMethod.length === 0 && <p className="text-sm text-roast/40">Belum ada data</p>}
              {s.byMethod.map((m) => (
                <div key={m.method} className="flex items-center justify-between border-b border-latte py-2 text-sm last:border-0">
                  <span>{PAY_ICONS[m.method] || '•'} {m.method} <span className="text-roast/50">({m.count} trx)</span></span>
                  <span className="font-bold">{fmt(m.total)}</span>
                </div>
              ))}
            </div>
            <div className="card p-5">
              <h3 className="mb-4 font-bold">Menu terlaris</h3>
              {s.topItems.length === 0 && <p className="text-sm text-roast/40">Belum ada data</p>}
              {s.topItems.slice(0, 5).map((it, i) => (
                <div key={it.name} className="mb-3">
                  <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">#{i + 1} {it.name}</span><span className="font-bold text-copper">{it.qty}× · {fmt(it.sales)}</span></div>
                  <div className="h-1.5 rounded bg-latte"><div className="h-full rounded bg-copper" style={{ width: `${(it.qty / maxQty) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          {s.daily.length > 0 && (
            <div className="card mt-5 p-5">
              <h3 className="mb-4 font-bold">Per hari <span className="ml-2 text-xs font-normal text-roast/50"><span className="text-leaf">■</span> penjualan <span className="text-copper">■</span> pengeluaran</span></h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr><th className="th">Tanggal</th><th className="th text-right">Penjualan</th><th className="th text-right">Pengeluaran</th><th className="th text-right">Laba kotor</th><th className="th w-1/3"></th></tr></thead>
                  <tbody>
                    {s.daily.map((d) => (
                      <tr key={d.date} className="border-t border-latte">
                        <td className="td">{d.date}</td>
                        <td className="td text-right">{fmt(d.sales)}</td>
                        <td className="td text-right">{fmt(d.expenses)}</td>
                        <td className={`td text-right font-bold ${d.sales - d.expenses >= 0 ? 'text-leaf' : 'text-red-600'}`}>{fmt(d.sales - d.expenses)}</td>
                        <td className="td">
                          <div className="h-2 rounded bg-latte"><div className="h-full rounded bg-leaf" style={{ width: `${(d.sales / maxDaily) * 100}%` }} /></div>
                          <div className="mt-1 h-2 rounded bg-latte"><div className="h-full rounded bg-copper" style={{ width: `${(d.expenses / maxDaily) * 100}%` }} /></div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
