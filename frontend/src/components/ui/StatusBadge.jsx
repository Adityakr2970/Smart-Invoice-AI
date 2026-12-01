const STYLES = {
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Review: 'bg-amber-50 text-amber-700 ring-amber-200',
  Rejected: 'bg-red-50 text-red-600 ring-red-200',
  Processing: 'bg-brand-50 text-brand-700 ring-brand-200',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${STYLES[status] || STYLES.Processing}`}>
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === 'Processing' ? 'animate-pulse' : ''}`} />
      {status}
    </span>
  );
}
