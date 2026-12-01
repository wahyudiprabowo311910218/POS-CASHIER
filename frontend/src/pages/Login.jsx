import { useState } from 'react';
import { api, errMsg } from '../api';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { username, password });
      onLogin(data.token, data.user);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-latte via-cream to-sand p-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="text-5xl">☕</div>
          <h1 className="mt-2 text-2xl font-bold">NONGKY CAFFE</h1>
          <p className="text-sm text-roast/60">Masuk untuk membuka kasir</p>
        </div>
        <label className="label">Username</label>
        <input className="input mb-4" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus required />
        <label className="label">Password</label>
        <input type="password" className="input mb-4" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </div>
  );
}
