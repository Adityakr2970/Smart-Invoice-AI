import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export default function WeeklyChart({ data }) {
  return (
    <div className="card p-5 lg:col-span-2">
      <h2 className="mb-4 text-lg font-bold">Invoice Overview <span className="text-sm font-medium text-slate-400">· Last 7 days</span></h2>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} barGap={6}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece8fd" />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 13 }} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 13 }} />
          <Tooltip cursor={{ fill: '#f6f4ff' }} contentStyle={{ borderRadius: 12, border: '1px solid #ece8fd' }} />
          <Legend iconType="circle" />
          <Bar dataKey="approved" name="Approved" fill="#6544e0" radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="pending" name="Pending" fill="#cbbff7" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
