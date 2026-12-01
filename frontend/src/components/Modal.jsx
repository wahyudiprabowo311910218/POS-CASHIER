export default function Modal({ title, onClose, children, width = 'max-w-md' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`card max-h-[90vh] w-full ${width} overflow-y-auto p-6 shadow-2xl`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="cursor-pointer text-xl text-roast/50 hover:text-roast">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function DateRange({ from, to, setFrom, setTo, children }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label className="label">Dari</label>
        <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>
      <div>
        <label className="label">Sampai</label>
        <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {children}
    </div>
  );
}

export function Stat({ icon, label, value, tone = 'text-espresso' }) {
  return (
    <div className="card p-5">
      <div className="text-2xl">{icon}</div>
      <div className={`mt-2 text-xl font-bold ${tone}`}>{value}</div>
      <div className="text-xs text-roast/60">{label}</div>
    </div>
  );
}
