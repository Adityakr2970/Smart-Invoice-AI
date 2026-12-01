export default function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-brand-600"><Icon size={28} /></span>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mb-5 mt-1 max-w-sm text-sm text-slate-500">{text}</p>
      {children}
    </div>
  );
}
