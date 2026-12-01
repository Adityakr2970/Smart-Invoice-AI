import { useRef, useState } from 'react';
import { UploadCloud, FileText, FileImage, X } from 'lucide-react';

const OK = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX = 10 * 1024 * 1024;

export default function DropZone({ file, onFile, onError, disabled }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  const pick = (f) => {
    if (!f) return;
    if (!OK.includes(f.type)) return onError('Only PDF, JPG or PNG files are supported.');
    if (f.size > MAX) return onError('File is larger than 10MB.');
    onError('');
    onFile(f);
  };

  if (file) {
    const Icon = file.type === 'application/pdf' ? FileText : FileImage;
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <span className="grid h-14 w-14 place-items-center rounded-xl bg-white text-brand-600"><Icon size={28} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{file.name}</p>
          <p className="text-sm text-slate-500">{(file.size / 1024).toFixed(0)} KB</p>
        </div>
        {!disabled && <button onClick={() => onFile(null)} className="rounded-lg p-2 hover:bg-white" aria-label="Remove file"><X size={20} /></button>}
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
      onClick={() => input.current.click()}
      className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition ${over ? 'border-brand-500 bg-brand-100' : 'border-brand-200 bg-gradient-to-b from-white to-brand-50 hover:border-brand-400'}`}
    >
      <UploadCloud size={56} className="mb-3 text-brand-600" strokeWidth={1.5} />
      <h3 className="text-xl font-bold">Drag &amp; drop your invoice here</h3>
      <p className="my-2 text-sm text-slate-500">or</p>
      <button type="button" className="btn-primary" onClick={(e) => { e.stopPropagation(); input.current.click(); }}>Choose File</button>
      <p className="mt-4 text-sm text-slate-500">Supports PDF, JPG, PNG (max 10MB)</p>
      <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" hidden onChange={(e) => pick(e.target.files[0])} />
    </div>
  );
}
