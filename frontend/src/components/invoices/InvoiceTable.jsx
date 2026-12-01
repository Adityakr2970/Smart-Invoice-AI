import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge.jsx';
import { inr, fmtDate, invoiceLink } from '../../lib/format.js';

export default function InvoiceTable({ rows, onDelete }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead className="bg-brand-50/70">
          <tr><th className="th">Invoice</th><th className="th">Vendor</th><th className="th">Amount</th><th className="th">Date</th><th className="th">Status</th>{onDelete && <th className="th" />}</tr>
        </thead>
        <tbody className="divide-y divide-brand-100/70">
          {rows.map((r) => (
            <tr key={r.id} className="transition hover:bg-brand-50/50">
              <td className="td font-semibold"><Link to={invoiceLink(r)} className="text-brand-700 hover:underline">{r.invoiceNumber}</Link></td>
              <td className="td">{r.vendor}</td>
              <td className="td font-medium">{inr(r.amount)}</td>
              <td className="td text-slate-500">{fmtDate(r.date)}</td>
              <td className="td"><StatusBadge status={r.status} /></td>
              {onDelete && <td className="td text-right"><button onClick={() => onDelete(r)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500" aria-label={`Delete ${r.invoiceNumber}`}><Trash2 size={17} /></button></td>}
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="6" className="td py-10 text-center text-slate-500">No invoices found.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
