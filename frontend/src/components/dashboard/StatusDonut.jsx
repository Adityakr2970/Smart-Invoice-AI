import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export default function StatusDonut({ stats }) {
  const data = [
    { name: 'Approved', value: stats.approved, color: '#6544e0' },
    { name: 'Pending', value: stats.pending, color: '#f5b83d' },
    { name: 'Rejected', value: stats.rejected, color: '#ef6b6b' },
  ];
  return (
    <div className="card p-5">
      <h2 className="mb-2 text-lg font-bold">Status Split</h2>
      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={62} outerRadius={88} paddingAngle={3} stroke="none">
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #ece8fd' }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div><p className="text-2xl font-extrabold">{stats.total}</p><p className="text-xs text-slate-500">Invoices</p></div>
        </div>
      </div>
      <ul className="mt-2 space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between">
            <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />{d.name}</span>
            <b>{d.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
