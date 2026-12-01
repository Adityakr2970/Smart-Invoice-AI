import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Cpu } from 'lucide-react';
import { api, errMsg } from '../api/client.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { Loading, ErrorBox } from '../components/ui/Loading.jsx';
import StatusBadge from '../components/ui/StatusBadge.jsx';
import Stepper from '../components/processing/Stepper.jsx';
import { inr } from '../lib/format.js';

// /processing without an id -> jump to the most recent invoice
function Latest() {
  const [state, setState] = useState({ loading: true, id: null });
  useEffect(() => { api.invoices({ limit: 1 }).then((d) => setState({ loading: false, id: d.items[0]?.id })).catch(() => setState({ loading: false, id: null })); }, []);
  if (state.loading) return <Loading />;
  if (state.id) return <Navigate to={`/processing/${state.id}`} replace />;
  return <EmptyState icon={Cpu} title="Nothing is processing" text="Upload an invoice to watch the AI work through each step."><Link to="/upload" className="btn-primary">Upload Invoice</Link></EmptyState>;
}

function View({ id }) {
  const [inv, setInv] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stop = false, timer;
    setInv(null);
    const tick = async () => {
      try {
        const d = await api.invoice(id);
        if (stop) return;
        setInv(d);
        if (d.status === 'Processing') timer = setTimeout(tick, 1000);
      } catch (e) { if (!stop) setError(errMsg(e)); }
    };
    tick();
    return () => { stop = true; clearTimeout(timer); };
  }, [id]);

  if (error) return <ErrorBox message={error} />;
  if (!inv) return <Loading />;
  const running = inv.status === 'Processing';
  const ex = inv.extracted || {};

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={running ? 'Processing Your Invoice...' : 'Processing Complete'}
        subtitle={running ? 'Our AI is extracting data and validating the invoice. This will only take a few seconds.' : 'Your invoice has been analysed.'} />
      <div className="card p-6 sm:p-8">
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-sm"><span className="font-medium text-slate-600">{inv.fileName}</span><b className="text-brand-700">{inv.progress}%</b></div>
          <div className="h-3 overflow-hidden rounded-full bg-brand-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-400 to-brand-600 transition-all duration-700" style={{ width: `${inv.progress}%` }} />
          </div>
        </div>
        <Stepper steps={inv.steps} />
      </div>

      {!running && (
        <div className="card mt-6 animate-fade-in p-6">
          <div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="text-lg font-bold">Result</h2><StatusBadge status={inv.status} />
            {inv.confidence != null && <span className="text-sm text-slate-500">AI confidence {inv.confidence}%</span>}</div>
          <div className="grid gap-4 text-sm sm:grid-cols-3">
            <div><p className="text-slate-500">Invoice</p><p className="font-bold">{ex.invoiceNumber || '—'}</p></div>
            <div><p className="text-slate-500">Vendor</p><p className="font-bold">{ex.vendor || '—'}</p></div>
            <div><p className="text-slate-500">Amount</p><p className="font-bold">{inr(ex.total)}</p></div>
          </div>
          {inv.issues?.length > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">{inv.issues.length} issue(s) found — a quick review is needed.</p>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/review/${inv.id}`} className="btn-primary">Open Review</Link>
            <Link to="/upload" className="btn-ghost">Upload Another</Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AIProcessing() {
  const { id } = useParams();
  return id ? <View id={id} /> : <Latest />;
}
