import { Loader2 } from 'lucide-react';

export function Loading({ label = 'Loading...' }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-slate-500"><Loader2 className="animate-spin" size={20} />{label}</div>;
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="card flex items-center justify-between gap-4 border-red-200 bg-red-50 p-4 text-sm text-red-700">
      <span>{message}</span>
      {onRetry && <button className="btn-ghost !py-1.5" onClick={onRetry}>Retry</button>}
    </div>
  );
}
