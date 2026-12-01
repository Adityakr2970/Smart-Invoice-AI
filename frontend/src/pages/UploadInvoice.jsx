import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { api, errMsg } from '../api/client.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import DropZone from '../components/upload/DropZone.jsx';

const STEPS = ['Document uploaded', 'Text extraction (OCR)', 'AI data extraction', 'Purchase order matching', 'Invoice validation', 'Final decision'];

export default function UploadInvoice() {
  const nav = useNavigate();
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);

  const process = async () => {
    setBusy(true); setError('');
    try {
      const { id } = await api.upload(file, setPct);
      nav(`/processing/${id}`);
    } catch (e) { setError(errMsg(e)); setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Upload Your Invoice" subtitle="Drag and drop your invoice file or choose a file to get started." />
      <div className="card space-y-5 p-6">
        <DropZone file={file} onFile={setFile} onError={setError} disabled={busy} />
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full py-3.5 text-base" disabled={!file || busy} onClick={process}>
          {busy ? <><Loader2 className="animate-spin" size={18} />Uploading {pct}%</> : 'Process Invoice'}
        </button>
        <p className="flex items-center justify-center gap-2 text-sm text-slate-500"><ShieldCheck size={16} className="text-brand-600" />Your data is secure and confidential</p>
      </div>
      <div className="card mt-6 p-6">
        <h2 className="mb-4 font-bold">What happens next?</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-3 text-sm text-slate-600">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{i + 1}</span>{s}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
