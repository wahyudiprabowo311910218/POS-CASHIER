import { useEffect, useMemo, useState } from 'react';
import { api, errMsg } from '../api';
import Modal from '../components/Modal';
import { fmt, ymd, printReceipt, MENU_CATEGORIES, PAY_METHODS, PAY_ICONS } from '../utils';

export default function Pos({ menu, reloadMenu }) {
  const [cat, setCat] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [payMethod, setPayMethod] = useState('Cash');
  const [paidInput, setPaidInput] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const list = useMemo(
    () => menu.filter((m) => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(search.toLowerCase())),
    [menu, cat, search]
  );

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discAmt = Math.min(discount, subtotal);
  const total = subtotal - discAmt;
  const paid = Number(paidInput) || 0;
  const change = paid - total;
  const canPay = total > 0 && (payMethod !== 'Cash' || change >= 0);

  const add = (item) => {
    if (item.stock <= 0) return;
    setCart((p) => {
      const ex = p.find((c) => c.id === item.id);
      if (ex) return p.map((c) => (c.id === item.id ? { ...c, qty: Math.min(c.qty + 1, item.stock) } : c));
      return [...p, { ...item, qty: 1 }];
    });
  };
  const changeQty = (id, d) =>
    setCart((p) => p.map((c) => (c.id === id ? { ...c, qty: Math.max(1, Math.min(c.qty + d, c.stock)) } : c)));
  const remove = (id) => setCart((p) => p.filter((c) => c.id !== id));
  const clear = () => { setCart([]); setDiscount(0); setPaidInput(''); };

  // Data stok bisa berubah di tab lain: sinkronkan harga/stok keranjang saat menu dimuat ulang
  useEffect(() => {
    setCart((p) => p.map((c) => menu.find((m) => m.id === c.id) ? { ...c, ...menu.find((m) => m.id === c.id), qty: c.qty } : c));
  }, [menu]);

  const confirmPay = async () => {
    if (!canPay || busy) return;
    const d = new Date();
    const id = 'TRX' + String(d.getFullYear()).slice(2) + [d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join('');
    const finalPaid = payMethod === 'Cash' ? paid : total;
    const finalChange = payMethod === 'Cash' ? change : 0;
    const items = cart.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, icon: i.icon, category: i.category }));
    const tx = { id, date: ymd(d), time: d.toTimeString().slice(0, 8), subtotal, discount: discAmt, total, paid: finalPaid, change: finalChange, payment_method: payMethod, items };
    setBusy(true);
    try {
      await api.post('/transactions', tx);
      printReceipt({ ...tx, payMethod, cashier: 'Admin' });
      clear();
      setPayOpen(false);
      reloadMenu();
    } catch (err) {
      alert('❌ ' + errMsg(err));
      reloadMenu();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Kasir</h1>
            <p className="text-sm text-roast/60">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <input className="input !w-64" placeholder="🔍 Cari menu…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {MENU_CATEGORIES.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`chip ${cat === c ? 'border-roast bg-roast text-white' : 'border-sand bg-white text-roast hover:bg-latte'}`}>{c}</button>
          ))}
        </div>
        <div className="grid flex-1 content-start gap-3 overflow-y-auto pr-1" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))' }}>
          {list.length === 0 && <div className="col-span-full mt-10 text-center text-roast/50">Menu tidak ditemukan. Tambahkan menu di halaman Menu & Stok.</div>}
          {list.map((m) => (
            <button
              key={m.id}
              disabled={m.stock <= 0}
              onClick={() => add(m)}
              className="card cursor-pointer p-4 text-center transition hover:-translate-y-0.5 hover:border-copper hover:shadow-md active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <div className="text-3xl">{m.icon}</div>
              <div className="mt-2 text-sm font-semibold leading-tight">{m.name}</div>
              <div className="mt-1 text-sm font-bold text-copper">{fmt(m.price)}</div>
              <div className={`mt-1 text-[11px] ${m.stock <= 5 ? 'font-semibold text-red-500' : 'text-roast/50'}`}>Stok {m.stock}</div>
            </button>
          ))}
        </div>
      </div>

      <aside className="flex w-[360px] shrink-0 flex-col border-l border-sand bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">Pesanan</h2>
          {cart.length > 0 && <button onClick={clear} className="cursor-pointer text-xs font-semibold text-copper">Hapus semua</button>}
        </div>
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="mt-16 text-center text-sm text-roast/40">Belum ada pesanan</div>
          ) : cart.map((i) => (
            <div key={i.id} className="flex items-center gap-2 border-b border-latte py-2.5">
              <span className="text-xl">{i.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{i.name}</div>
                <div className="text-xs text-copper">{fmt(i.price)}</div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => changeQty(i.id, -1)} className="h-7 w-7 cursor-pointer rounded-lg bg-latte font-bold text-roast">−</button>
                <span className="w-6 text-center text-sm font-bold">{i.qty}</span>
                <button onClick={() => changeQty(i.id, 1)} className="h-7 w-7 cursor-pointer rounded-lg bg-latte font-bold text-roast">+</button>
              </div>
              <div className="w-20 text-right text-sm font-bold">{fmt(i.price * i.qty)}</div>
              <button onClick={() => remove(i.id)} className="cursor-pointer text-copper">✕</button>
            </div>
          ))}
        </div>
        <div className="mt-3 border-t border-sand pt-3">
          <div className="flex justify-between text-sm text-roast/70"><span>Subtotal</span><span className="font-semibold">{fmt(subtotal)}</span></div>
          <div className="mt-2 flex items-center justify-between text-sm text-roast/70">
            <span>Diskon (Rp)</span>
            <input type="number" min="0" className="input !w-28 !py-1.5 text-right" value={discount || ''} placeholder="0" onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className="mt-3 flex justify-between border-t border-dashed border-sand pt-3 text-lg font-bold text-copper"><span>Total</span><span>{fmt(total)}</span></div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {PAY_METHODS.map((m) => (
              <button key={m} onClick={() => setPayMethod(m)} className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition ${payMethod === m ? 'border-roast bg-roast text-white' : 'border-sand bg-white text-roast hover:bg-latte'}`}>
                {PAY_ICONS[m]}<br />{m}
              </button>
            ))}
          </div>
          <button className="btn-primary mt-3 w-full !py-3.5 text-base" disabled={cart.length === 0} onClick={() => setPayOpen(true)}>
            Bayar {cart.length > 0 && fmt(total)}
          </button>
        </div>
      </aside>

      {payOpen && (
        <Modal title="Konfirmasi Pembayaran" onClose={() => setPayOpen(false)}>
          <div className="mb-3 rounded-xl bg-latte p-2.5 text-center text-sm font-semibold text-roast">{PAY_ICONS[payMethod]} Pembayaran {payMethod}</div>
          {cart.map((i) => (
            <div key={i.id} className="flex justify-between border-b border-latte py-1.5 text-sm"><span>{i.name} × {i.qty}</span><span className="font-semibold">{fmt(i.price * i.qty)}</span></div>
          ))}
          {discAmt > 0 && <div className="mt-2 flex justify-between text-sm text-roast/70"><span>Diskon</span><span>-{fmt(discAmt)}</span></div>}
          <div className="mt-2 flex justify-between border-t-2 border-sand pt-2 text-xl font-bold text-copper"><span>Total</span><span>{fmt(total)}</span></div>
          {payMethod === 'Cash' ? (
            <>
              <label className="label mt-4">Uang diterima</label>
              <input type="number" autoFocus className="input" value={paidInput} onChange={(e) => setPaidInput(e.target.value)} placeholder="Masukkan nominal…" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setPaidInput(String(total))}>Uang pas</button>
                {[20000, 50000, 100000, 150000, 200000].map((a) => (
                  <button key={a} className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setPaidInput(String(a))}>{fmt(a)}</button>
                ))}
              </div>
              {paid > 0 && (
                <div className={`mt-3 rounded-xl p-3 text-lg font-bold ${change >= 0 ? 'bg-green-50 text-leaf' : 'bg-red-50 text-red-600'}`}>
                  {change >= 0 ? `Kembalian: ${fmt(change)}` : `Kurang: ${fmt(-change)}`}
                </div>
              )}
            </>
          ) : (
            <div className="mt-4 rounded-xl bg-latte p-5 text-center">
              <div className="text-5xl">{PAY_ICONS[payMethod]}</div>
              <div className="mt-1 font-bold">{payMethod === 'QRIS' ? 'Scan QRIS' : payMethod}</div>
              <div className="text-sm text-roast/70">Total: <b>{fmt(total)}</b></div>
            </div>
          )}
          <button className="btn-primary mt-5 w-full !py-3.5" disabled={!canPay || busy} onClick={confirmPay}>
            {busy ? 'Menyimpan…' : '✓ Konfirmasi & Cetak Struk'}
          </button>
        </Modal>
      )}
    </div>
  );
}
