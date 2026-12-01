import { useEffect, useState } from 'react';
import { Trash2, Plus, CheckCircle2 } from 'lucide-react';
import { api, errMsg } from '../api/client.js';
import useAsync from '../hooks/useAsync.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Loading, ErrorBox } from '../components/ui/Loading.jsx';
import { inr } from '../lib/format.js';

export default function Settings() {
  const health = useAsync(api.health, []);
  const settings = useAsync(api.settings, []);
  const pos = useAsync(api.purchaseOrders, []);
  const [form, setForm] = useState({ tolerancePercent: 1, autoApprove: true });
  const [saved, setSaved] = useState(false);
  const [po, setPo] = useState({ number: '', vendor: '', amount: '' });
  const [err, setErr] = useState('');

  useEffect(() => { if (settings.data) setForm(settings.data); }, [settings.data]);

  const save = async () => {
    try { await api.saveSettings(form); setSaved(true); setTimeout(() => setSaved(false), 2000); } catch (e) { setErr(errMsg(e)); }
  };
  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { await api.addPO(po); setPo({ number: '', vendor: '', amount: '' }); pos.reload(); } catch (x) { setErr(errMsg(x)); }
  };
  const del = async (n) => { await api.deletePO(n); pos.reload(); };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Settings" subtitle="Matching rules, purchase orders and system status." />
      {err && <ErrorBox message={err} />}

      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold">System Status</h2>
        {health.loading ? <Loading /> : health.error ? <ErrorBox message={health.error} onRetry={health.reload} /> : (
          <div className="grid gap-4 text-sm sm:grid-cols-3">
            <div><p className="text-slate-500">Backend</p><p className="flex items-center gap-1.5 font-bold text-emerald-600"><CheckCircle2 size={16} />Online</p></div>
            <div><p className="text-slate-500">AI Extraction</p><p className="font-bold">{health.data.ai}</p></div>
            <div><p className="text-slate-500">OCR</p><p className="font-bold">{health.data.ocr}</p></div>
          </div>
        )}
      </section>

      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold">Matching Rules</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="text-sm font-medium">Amount tolerance (%)
            <input type="number" min="0" max="100" step="0.1" className="input mt-1.5" value={form.tolerancePercent} onChange={(e) => setForm({ ...form, tolerancePercent: e.target.value })} />
            <span className="mt-1 block text-xs font-normal text-slate-500">Invoices within this % of the PO amount are treated as matching.</span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 text-sm font-medium">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-brand-600" checked={form.autoApprove} onChange={(e) => setForm({ ...form, autoApprove: e.target.checked })} />
            <span>Auto-approve clean invoices<span className="block text-xs font-normal text-slate-500">When there are no issues, skip the review queue.</span></span>
          </label>
        </div>
        <button className="btn-primary mt-5" onClick={save}>{saved ? 'Saved ✓' : 'Save Changes'}</button>
      </section>

      <section className="card overflow-hidden">
        <h2 className="p-6 pb-3 text-lg font-bold">Purchase Orders</h2>
        <form onSubmit={add} className="grid gap-3 px-6 pb-4 sm:grid-cols-[1fr_1.4fr_1fr_auto]">
          <input className="input" placeholder="PO-1234" value={po.number} onChange={(e) => setPo({ ...po, number: e.target.value })} required />
          <input className="input" placeholder="Vendor name" value={po.vendor} onChange={(e) => setPo({ ...po, vendor: e.target.value })} required />
          <input className="input" type="number" min="1" placeholder="Amount" value={po.amount} onChange={(e) => setPo({ ...po, amount: e.target.value })} required />
          <button className="btn-primary" type="submit"><Plus size={16} />Add</button>
        </form>
        {pos.loading ? <Loading /> : (
          <table className="w-full">
            <thead className="bg-brand-50/70"><tr><th className="th">PO Number</th><th className="th">Vendor</th><th className="th">Amount</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-brand-100/70">
              {pos.data?.map((p) => (
                <tr key={p.number}><td className="td font-semibold">{p.number}</td><td className="td">{p.vendor}</td><td className="td">{inr(p.amount)}</td>
                  <td className="td text-right"><button onClick={() => del(p.number)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label={`Delete ${p.number}`}><Trash2 size={17} /></button></td></tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
