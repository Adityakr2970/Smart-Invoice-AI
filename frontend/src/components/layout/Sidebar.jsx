import { NavLink } from 'react-router-dom';
import { LayoutDashboard, UploadCloud, FileText, Cpu, ClipboardCheck, Settings, Bot, X } from 'lucide-react';
import Logo from './Logo.jsx';
import { useInfo } from '../../context/InfoModal.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload Invoice', icon: UploadCloud },
  { to: '/invoices', label: 'All Invoices', icon: FileText },
  { to: '/processing', label: 'AI Processing', icon: Cpu },
  { to: '/review', label: 'Review Invoices', icon: ClipboardCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const info = useInfo();
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-brand-100 bg-white p-4 transition-transform duration-300 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-8 mt-2 flex items-center justify-between px-2">
          <Logo />
          <button className="rounded-lg p-1 hover:bg-brand-50 lg:hidden" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-brand-100 text-brand-700' : 'text-slate-600 hover:bg-brand-50 hover:text-slate-900'}`}>
              <Icon size={20} />{label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 p-4 text-white">
          <span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-white/20"><Bot size={22} /></span>
          <p className="text-sm font-bold">Smarter Invoices.</p>
          <p className="mb-3 text-xs text-white/80">Greater efficiency with AI.</p>
          <button onClick={() => info('learn')} className="w-full rounded-lg bg-white py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50">Learn More</button>
        </div>
      </aside>
    </>
  );
}
