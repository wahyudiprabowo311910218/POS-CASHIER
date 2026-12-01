import { useState } from 'react';
import { api, errMsg } from '../api';
import Modal from '../components/Modal';
import { fmt, MENU_CATEGORIES } from '../utils';

const EMPTY = { name: '', price: '', category: 'Coffee', icon: '☕', stock: '999' };

export default function Inventory({ menu, reloadMenu }) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [form, setForm] = useState(null); // null | {id?, ...fields}

  const list = menu.filter((m) => (cat === 'All' || m.category === cat) && m.name.toLowerCase().includes(search.toLowerCase()));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    if (!form.name.trim() || form.price === '') return alert('❌ Nama dan harga wajib diisi');
    try {
      if (form.id) await api.put(`/menu/${form.id}`, form);
      else await api.post('/menu', form);
      setForm(null);
      reloadMenu();
    } catch (e) { alert('❌ ' + errMsg(e)); }
  };

  const del = async (m) => {
    if (!window.confirm(`Hapus "${m.name}"?`)) return;
    try { await api.delete(`/menu/${m.id}`); reloadMenu(); } catch (e) { alert('❌ ' + errMsg(e)); }
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu & Stok</h1>
          <p className="text-sm text-roast/60">Kelola menu, harga, dan stok</p>
        </div>
        <button className="btn-green" onClick={() => setForm({ ...EMPTY })}>+ Tambah menu</button>
      </div>
      <div className="my-4 flex flex-wrap items-center gap-2">
        <input className="input !w-56" placeholder="🔍 Cari menu…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {MENU_CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`chip ${cat === c ? 'border-roast bg-roast text-white' : 'border-sand bg-white text-roast hover:bg-latte'}`}>{c}</button>
        ))}
      </div>
      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-latte"><tr><th className="th">Ikon</th><th className="th">Nama</th><th className="th">Kategori</th><th className="th text-right">Harga</th><th className="th text-center">Stok</th><th className="th text-center">Aksi</th></tr></thead>
          <tbody>
            {list.length === 0 && <tr><td colSpan={6} className="td py-10 text-center text-roast/40">Belum ada menu</td></tr>}
            {list.map((m) => (
              <tr key={m.id} className="border-t border-latte">
                <td className="td text-2xl">{m.icon}</td>
                <td className="td font-semibold">{m.name}</td>
                <td className="td text-roast/60">{m.category}</td>
                <td className="td text-right font-bold text-copper">{fmt(m.price)}</td>
                <td className="td text-center">
                  <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${m.stock <= 5 ? 'bg-red-100 text-red-700' : m.stock <= 15 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-leaf'}`}>{m.stock}</span>
                </td>
                <td className="td">
                  <div className="flex justify-center gap-1.5">
                    <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setForm({ ...m })}>✏️ Edit</button>
                    <button className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => del(m)}>🗑 Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {form && (
        <Modal title={form.id ? 'Edit menu' : 'Tambah menu'} onClose={() => setForm(null)}>
          <div className="space-y-3">
            <div><label className="label">Nama *</label><input className="input" value={form.name} onChange={set('name')} autoFocus /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Harga (Rp) *</label><input type="number" className="input" value={form.price} onChange={set('price')} /></div>
              <div><label className="label">Stok</label><input type="number" className="input" value={form.stock} onChange={set('stock')} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Kategori</label>
                <select className="input" value={form.category} onChange={set('category')}>
                  {MENU_CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="label">Ikon (emoji)</label><input className="input" value={form.icon} onChange={set('icon')} /></div>
            </div>
          </div>
          <div className="mt-5 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setForm(null)}>Batal</button>
            <button className="btn-primary flex-[2]" onClick={save}>💾 Simpan</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
