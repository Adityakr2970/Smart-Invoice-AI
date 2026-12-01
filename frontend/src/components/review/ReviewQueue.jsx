import { Link } from 'react-router-dom';
import { ClipboardCheck, ArrowRight } from 'lucide-react';
import { api } from '../../api/client.js';
import useAsync from '../../hooks/useAsync.js';
import { Loading, ErrorBox } from '../ui/Loading.jsx';
import EmptyState from '../ui/EmptyState.jsx';
import StatusBadge from '../ui/StatusBadge.jsx';
import { inr, fmtDate } from '../../lib/format.js';

export default function ReviewQueue() {
  const { data, loading, error, reload } = useAsync(() => api.invoices({ status: 'Review', limit: 50 }), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data.items.length) return <EmptyState icon={ClipboardCheck} title="All caught up!" text="No invoices are waiting for review right now." />;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {data.items.map((i) => (
        <Link key={i.id} to={`/review/${i.id}`} className="card group p-5 transition hover:-translate-y-1 hover:shadow-lg">
          <div className="mb-3 flex items-center justify-between"><b className="text-brand-700">{i.invoiceNumber}</b><StatusBadge status={i.status} /></div>
          <p className="font-medium">{i.vendor}</p>
          <p className="text-2xl font-extrabold">{inr(i.amount)}</p>
          <div className="mt-3 flex items-center justify-between text-sm text-slate-500">
            <span>{fmtDate(i.date)}</span>
            <span className="flex items-center gap-1 font-semibold text-brand-600">Review <ArrowRight size={15} className="transition group-hover:translate-x-1" /></span>
          </div>
        </Link>
      ))}
    </div>
  );
}
