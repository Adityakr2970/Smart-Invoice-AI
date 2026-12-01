const TONES = {
  purple: 'bg-brand-100 text-brand-600',
  green: 'bg-emerald-100 text-emerald-600',
  amber: 'bg-amber-100 text-amber-600',
  red: 'bg-red-100 text-red-500',
};

export default function StatCard({ label, value, icon: Icon, tone = 'purple' }) {
  return (
    <div className="card flex items-center gap-4 p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full ${TONES[tone]}`}><Icon size={26} /></span>
      <div>
        <p className="text-3xl font-extrabold leading-none text-slate-900">{value}</p>
        <p className="mt-1.5 text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}
