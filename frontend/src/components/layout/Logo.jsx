import { FileText, Sparkles } from 'lucide-react';

export default function Logo({ size = 'md' }) {
  const s = size === 'sm' ? 'h-7 w-7' : 'h-10 w-10';
  return (
    <span className="flex items-center gap-2.5 font-extrabold tracking-tight text-slate-900">
      <span className={`relative grid ${s} place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white`}>
        <FileText size={size === 'sm' ? 15 : 20} />
        <Sparkles size={size === 'sm' ? 9 : 12} className="absolute -right-1 -top-1 fill-white" />
      </span>
      <span className={size === 'sm' ? 'text-base' : 'text-xl'}>Invoice AI</span>
    </span>
  );
}
