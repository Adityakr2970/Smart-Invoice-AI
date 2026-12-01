import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu } from 'lucide-react';

export default function Navbar({ onMenu }) {
  const nav = useNavigate();
  const ref = useRef(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e) => { e.preventDefault(); nav(`/invoices?q=${encodeURIComponent(q.trim())}`); };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-brand-100 bg-white/80 px-4 py-3 backdrop-blur sm:px-8">
      <button className="rounded-xl p-2 hover:bg-brand-50 lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={22} /></button>
      <form onSubmit={submit} className="relative max-w-md flex-1">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-600" />
        <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search invoices..." className="input rounded-full pl-11 pr-20" aria-label="Search invoices" />
        <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md bg-brand-100 px-2 py-0.5 text-xs text-slate-500 sm:block">Ctrl + K</kbd>
      </form>
      <div className="ml-auto flex items-center gap-3">
        <button className="relative grid h-10 w-10 place-items-center rounded-full border border-brand-100 bg-white hover:bg-brand-50" aria-label="Notifications">
          <Bell size={19} /><span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500" />
        </button>
        <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">AK</div>
      </div>
    </header>
  );
}
