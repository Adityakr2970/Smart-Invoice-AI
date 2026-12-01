import { createContext, useContext, useEffect, useState } from 'react';
import { X, Sparkles } from 'lucide-react';

const CONTENT = {
  learn: {
    title: 'About Invoice AI',
    body: [
      'Invoice AI automates invoice processing from upload to approval.',
      'Every document goes through 6 steps: upload, text extraction (OCR), AI data extraction, purchase order matching, invoice validation and a final decision.',
      'Clean invoices are approved automatically. Anything with a mismatch or missing data is sent to the Review queue for a quick human check.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Your invoices are stored only on your own server and are never shared with third parties.',
      'If an AI key is configured, only the extracted invoice text is sent to the AI provider to read the fields.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      'Invoice AI assists with invoice processing. Please verify important invoices before approving payments.',
      'You are responsible for the documents you upload and the decisions you approve.',
    ],
  },
};

const Ctx = createContext(() => {});
export const useInfo = () => useContext(Ctx);

export function InfoProvider({ children }) {
  const [key, setKey] = useState(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setKey(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const c = key && CONTENT[key];
  return (
    <Ctx.Provider value={setKey}>
      {children}
      {c && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => setKey(null)}>
          <div className="card w-full max-w-md animate-fade-in p-6" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-lg font-bold"><Sparkles size={20} className="text-brand-600" />{c.title}</h3>
              <button onClick={() => setKey(null)} aria-label="Close" className="rounded-lg p-1 hover:bg-brand-50"><X size={20} /></button>
            </div>
            <div className="space-y-3 text-sm leading-relaxed text-slate-600">{c.body.map((p) => <p key={p}>{p}</p>)}</div>
            <button className="btn-primary mt-5 w-full" onClick={() => setKey(null)}>Got it</button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
