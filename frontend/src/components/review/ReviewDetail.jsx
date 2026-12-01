import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileWarning,
  ArrowLeft,
} from "lucide-react";
import { api, errMsg } from "../../api/client.js";
import { Loading, ErrorBox } from "../ui/Loading.jsx";
import StatusBadge from "../ui/StatusBadge.jsx";
import { inr, fmtDate } from "../../lib/format.js";

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4 border-b border-brand-100/70 py-2.5 text-sm last:border-0">
    <dt className="text-slate-500">{k}</dt>
    <dd className="text-right font-semibold">{v ?? "—"}</dd>
  </div>
);

export default function ReviewDetail({ id }) {
  const [inv, setInv] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState("");
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    let active = true;

    setInv(null);
    setError("");
    setDone("");
    setShowSummary(false);

    api
      .invoice(id)
      .then((d) => {
        if (!active) return;

        console.log("LOADED INVOICE:", d.id);
        console.log("LOADED AI SUMMARY:", d.aiSummary);

        setInv(d);
        setNote(d.decision?.note || "");
      })
      .catch((e) => {
        if (active) setError(errMsg(e));
      });

    return () => {
      active = false;
    };
  }, [id]);

  const decide = async (decision) => {
    setSaving(true);
    setError("");
    try {
      const d = await api.decide(id, decision, note);
      setInv(d);
      setDone(`Invoice ${decision.toLowerCase()} successfully.`);
    } catch (e) {
      setError(errMsg(e));
    }
    setSaving(false);
  };

  if (error && !inv) return <ErrorBox message={error} />;
  if (!inv) return <Loading />;
  const ex = inv.extracted || {},
    cmp = inv.comparison,
    po = inv.po;
  const isPdf = inv.mimeType === "application/pdf";
  const diffClass = !cmp
    ? ""
    : cmp.difference === 0
      ? "text-emerald-600"
      : "text-red-600";

  return (
    <div>
      <Link
        to="/review"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
      >
        <ArrowLeft size={16} />
        Back to review queue
      </Link>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {ex.invoiceNumber || inv.fileName}
        </h1>
        <StatusBadge status={inv.status} />
        {inv.confidence != null && (
          <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-700">
            AI confidence {inv.confidence}%
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Invoice Preview</h2>
          {inv.hasFile ? (
            isPdf ? (
              <iframe
                title="Invoice"
                src={api.fileUrl(id)}
                className="h-[620px] w-full rounded-xl border border-brand-100"
              />
            ) : (
              <img
                alt="Invoice"
                src={api.fileUrl(id)}
                className="max-h-[620px] w-full rounded-xl border border-brand-100 object-contain"
              />
            )
          ) : (
            <div className="grid h-72 place-items-center rounded-xl bg-brand-50 text-center text-sm text-slate-500">
              <p>
                Demo invoice — no file stored.
                <br />
                Upload a real invoice to see the preview.
              </p>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-1 text-lg font-bold">Extracted Information</h2>
            <dl>
              <Row k="Invoice Number" v={ex.invoiceNumber} />
              <Row k="Vendor" v={ex.vendor} />
              <Row k="Invoice Date" v={fmtDate(ex.date)} />
              <Row k="PO Number" v={ex.poNumber} />
              <Row
                k="Subtotal"
                v={ex.subtotal != null ? inr(ex.subtotal) : null}
              />
              <Row k="Tax" v={ex.tax != null ? inr(ex.tax) : null} />
              <Row k="Total Amount" v={inr(ex.total)} />
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="mb-1 text-lg font-bold">
              Purchase Order Comparison
            </h2>
            {po?.found && cmp ? (
              <dl>
                <Row k="PO Number" v={`${po.number} (${po.vendor})`} />
                <Row k="Invoice Amount" v={inr(cmp.invoiceAmount)} />
                <Row k="PO Amount" v={inr(cmp.poAmount)} />
                <div className="mt-2 flex items-center justify-between rounded-xl bg-brand-50 px-4 py-3">
                  <dt className="text-sm font-semibold">Difference</dt>
                  <dd className={`font-extrabold ${diffClass}`}>
                    {cmp.difference > 0 ? "+" : ""}
                    {inr(cmp.difference)}{" "}
                    <span className="text-xs font-medium">
                      ({cmp.percent}%)
                    </span>
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="py-3 text-sm text-slate-500">
                No matching purchase order was found for this invoice.
              </p>
            )}
          </section>

          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Issues &amp; Errors</h2>
            {inv.issues?.length ? (
              <ul className="space-y-2">
                {inv.issues.map((i, n) => (
                  <li
                    key={n}
                    className={`flex gap-3 rounded-xl p-3 text-sm ${i.severity === "error" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}
                  >
                    {i.severity === "error" ? (
                      <FileWarning size={18} className="mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                    )}
                    {i.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-emerald-700">
                <CheckCircle2 size={18} />
                No issues found. Everything matches.
              </p>
            )}
          </section>

          <button
            onClick={() => setShowSummary(true)}
            className="btn-primary w-full justify-center"
          >
            ✨ View AI Summary
          </button>

          <section className="card p-5">
            <h2 className="mb-3 text-lg font-bold">Your Decision</h2>
            <textarea
              className="input mb-4 h-20 resize-none"
              placeholder="Add a note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
            {done && (
              <p className="mb-3 text-sm font-medium text-emerald-700">
                {done}
              </p>
            )}
            <div className="flex gap-3">
              <button
                className="btn-primary flex-1"
                disabled={saving}
                onClick={() => decide("Approved")}
              >
                <CheckCircle2 size={18} />
                Approve
              </button>
              <button
                className="btn-danger flex-1"
                disabled={saving}
                onClick={() => decide("Rejected")}
              >
                <XCircle size={18} />
                Reject
              </button>
            </div>
          </section>
        </div>
        {/* AI Summary Popup */}
        {showSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              {/* Popup Header */}
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    ✨ AI Invoice Summary
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    AI-powered invoice analysis
                  </p>
                </div>

                <button
                  onClick={() => setShowSummary(false)}
                  className="rounded-lg px-3 py-1 text-2xl text-slate-400 hover:bg-slate-100"
                >
                  ×
                </button>
              </div>

              {/* Generated Summary */}
              <div className="rounded-xl border border-violet-100 bg-violet-50 p-5 text-sm leading-7 text-slate-700 whitespace-pre-wrap">
                {inv.aiSummary?.trim()
                  ? inv.aiSummary
                  : "Click Approve or Reject to generate the AI invoice summary."}
              </div>

              {/* Close Button */}
              <button
                onClick={() => setShowSummary(false)}
                className="btn-primary mt-5 w-full justify-center"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
