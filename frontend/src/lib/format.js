export const inr = (n) => (n == null ? '—' : '₹' + Number(n).toLocaleString('en-IN'));
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const invoiceLink = (i) => (i.status === 'Processing' ? `/processing/${i.id}` : `/review/${i.id}`);
