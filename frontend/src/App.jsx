import { useCallback, useEffect, useState } from 'react';
import { api, setToken, setUnauthorizedHandler, errMsg } from './api';
import Modal from './components/Modal';
import Login from './pages/Login';
import Pos from './pages/Pos';
import History from './pages/History';
import Inventory from './pages/Inventory';
import Expenses from './pages/Expenses';
import Report from './pages/Report';

const TABS = [
  { id: 'pos', icon: '🧾', label: 'Kasir' },
  { id: 'history', icon: '📋', label: 'Riwayat' },
  { id: 'report', icon: '📊', label: 'Laporan' },
  { id: 'expenses', icon: '💸', label: 'Pengeluaran' },
  { id: 'inventory', icon: '📦', label: 'Menu & Stok' },
];

function ChangePassword({ onClose }) {
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password', { oldPassword, newPassword });
      alert('✅ Password berhasil diganti');
      onClose();
    } catch (err) { alert('❌ ' + errMsg(err)); }
  };
  return (
    <Modal title="Ganti password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label">Password lama</label><input type="password" className="input" value={oldPassword} onChange={(e) => setOld(e.target.value)} required /></div>
        <div><label className="label">Password baru (min. 6 karakter)</label><input type="password" className="input" value={newPassword} onChange={(e) => setNew(e.target.value)} required minLength={6} /></div>
        <button className="btn-primary w-full">Simpan</button>
      </form>
    </Modal>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('pos');
  const [menu, setMenu] = useState([]);
  const [pwOpen, setPwOpen] = useState(false);

  const logout = useCallback(() => { setToken(null); setUser(null); setMenu([]); setTab('pos'); }, []);
  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);

  const reloadMenu = useCallback(() => {
    api.get('/menu').then((r) => setMenu(r.data.data)).catch((e) => console.error(errMsg(e)));
  }, []);

  useEffect(() => { if (user) reloadMenu(); }, [user, reloadMenu]);

  if (!user) return <Login onLogin={(token, u) => { setToken(token); setUser(u); }} />;

  return (
    <div className="flex h-screen overflow-hidden">
      <nav className="flex w-[88px] shrink-0 flex-col items-center gap-1 bg-roast py-5">
        <div className="mb-4 text-3xl">☕</div>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex w-[72px] cursor-pointer flex-col items-center gap-0.5 rounded-xl py-2.5 text-[11px] font-medium text-white transition ${tab === t.id ? 'bg-white/20' : 'opacity-70 hover:bg-white/10 hover:opacity-100'}`}
          >
            <span className="text-xl">{t.icon}</span>{t.label}
          </button>
        ))}
        <div className="mt-auto flex flex-col items-center gap-1 text-[11px] text-white/80">
          <span className="max-w-[72px] truncate">{user.username}</span>
          <button className="cursor-pointer rounded-lg px-2 py-1 hover:bg-white/10" onClick={() => setPwOpen(true)}>🔑 Sandi</button>
          <button className="cursor-pointer rounded-lg px-2 py-1 hover:bg-white/10" onClick={logout}>⏻ Keluar</button>
        </div>
      </nav>
      <main className="min-w-0 flex-1">
        {tab === 'pos' && <Pos menu={menu} reloadMenu={reloadMenu} />}
        {tab === 'history' && <History />}
        {tab === 'report' && <Report />}
        {tab === 'expenses' && <Expenses />}
        {tab === 'inventory' && <Inventory menu={menu} reloadMenu={reloadMenu} />}
      </main>
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} />}
    </div>
  );
}
