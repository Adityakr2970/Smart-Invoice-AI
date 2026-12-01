import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useInfo } from '../../context/InfoModal.jsx';

export default function BannerCard() {
  const info = useInfo();
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-brand-400 p-7 text-white shadow-soft">
      <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
      <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/10" />
      <div className="relative max-w-xl">
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold"><Sparkles size={14} />AI-powered</span>
        <h2 className="text-2xl font-extrabold">Smarter invoice management, zero manual typing.</h2>
        <p className="mt-2 text-sm text-white/85">Upload an invoice and let AI read it, match it with your purchase order and flag any differences in seconds.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/upload" className="btn bg-white text-brand-700 hover:bg-brand-50">Upload Invoice <ArrowRight size={16} /></Link>
          <button onClick={() => info('learn')} className="btn border border-white/40 text-white hover:bg-white/10">Learn More</button>
        </div>
      </div>
    </div>
  );
}
