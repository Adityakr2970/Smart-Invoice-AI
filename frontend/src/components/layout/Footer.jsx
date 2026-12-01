import { Sparkles } from 'lucide-react';
import Logo from './Logo.jsx';
import { useInfo } from '../../context/InfoModal.jsx';

export default function Footer() {
  const info = useInfo();
  const link = 'transition hover:text-brand-700';
  return (
    <footer className="border-t border-brand-100 bg-white px-4 py-5 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-slate-500 lg:flex-row">
        <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-4">
          <Logo size="sm" />
          <span>© 2026 Invoice AI. All rights reserved.</span>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <button className={link} onClick={() => info('privacy')}>Privacy Policy</button>
          <button className={link} onClick={() => info('terms')}>Terms of Service</button>
          <button className={`font-semibold text-brand-600 ${link}`} onClick={() => info('learn')}>Learn More</button>
        </nav>
        <span className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700"><Sparkles size={14} />Powered by Advanced AI</span>
      </div>
    </footer>
  );
}
