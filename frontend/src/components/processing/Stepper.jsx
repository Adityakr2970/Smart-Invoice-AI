import { CheckCircle2, Loader2, Circle, XCircle } from 'lucide-react';

const ICON = {
  done: <CheckCircle2 size={26} className="text-brand-600" />,
  active: <Loader2 size={26} className="animate-spin text-brand-500" />,
  failed: <XCircle size={26} className="text-red-500" />,
  pending: <Circle size={26} className="text-slate-300" />,
};

export default function Stepper({ steps }) {
  return (
    <ol className="grid gap-4 md:grid-cols-6">
      {steps.map((s, i) => (
        <li key={s.key} className="flex items-center gap-3 md:flex-col md:text-center">
          <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 transition-all duration-500 ${s.status === 'done' ? 'border-brand-600 bg-brand-50' : s.status === 'active' ? 'border-brand-400 bg-white shadow-lg shadow-brand-500/20' : s.status === 'failed' ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
            {ICON[s.status]}
          </span>
          <div>
            <p className="text-xs text-slate-400">Step {i + 1}</p>
            <p className={`text-sm font-semibold ${s.status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>{s.label}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
