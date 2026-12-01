import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, errMsg } from '../api/client.js';
import useAsync from '../hooks/useAsync.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Loading, ErrorBox } from '../components/ui/Loading.jsx';
import InvoiceTable from '../components/invoices/InvoiceTable.jsx';

const STATUSES = ['All', 'Approved', 'Review', 'Rejected', 'Processing'];

export default function AllInvoices() {
  const [sp] = useSearchParams();
  const [text, setText] = useState(sp.get('q') || '');
  const [q, setQ] = useState(sp.get('q') || '');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState('');

  useEffect(() => { setText(sp.get('q') || ''); }, [sp]);
  useEffect(() => { const t = setTimeout(() => { setQ(text); setPage(1); }, 300); return () => clearTimeout(t); }, [text]);

  const { data, loading, error, reload } = useAsync(() => api.invoices({ q, status, page, limit: 8 }), [q, status, page]);

  const remove = async (row) => {
    if (!window.confirm(`Delete ${row.invoiceNumber}?`)) return;
    try { await api.remove(row.id); reload(); } catch (e) { setMsg(errMsg(e)); }
  };

  const exportCsv = async () => {
    const all = await api.invoices({ q, status, limit: 1000 });
    const lines = [['Invoice', 'Vendor', 'Amount', 'Date', 'Status'], ...all.items.map((r) => [r.invoiceNumber, r.vendor, r.amount ?? '', r.date, r.status])];
    const csv = lines.map((l) => l.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'invoices.csv';
    a.click();
  };

  return (
    <div>
      <PageHeader title="Manage All Your Invoices" subtitle="View, search and manage your processed invoices in one place.">
        <button className="btn-primary" onClick={exportCsv}><Download size={17} />Export CSV</button>
      </PageHeader>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-600" />
            <input className="input pl-11" placeholder="Search by invoice number, vendor or amount..." value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <select className="input sm:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            {STATUSES.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Status' : s}</option>)}
          </select>
        </div>
        {msg && <p className="px-5 pb-3 text-sm text-red-600">{msg}</p>}
        {loading && !data && <Loading />}
        {error && <div className="p-4"><ErrorBox message={error} onRetry={reload} /></div>}
        {data && (
          <>
            <InvoiceTable rows={data.items} onDelete={remove} />
            <div className="flex items-center justify-between border-t border-brand-100 px-5 py-4 text-sm text-slate-500">
              <span>{data.total} invoice{data.total === 1 ? '' : 's'} · Page {data.page} of {data.pages}</span>
              <div className="flex gap-2">
                <button className="btn-ghost !px-3 !py-2" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
                <button className="btn-ghost !px-3 !py-2" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
