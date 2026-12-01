import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, Clock, XCircle, ArrowRight } from 'lucide-react';
import { api } from '../api/client.js';
import useAsync from '../hooks/useAsync.js';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Loading, ErrorBox } from '../components/ui/Loading.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import WeeklyChart from '../components/dashboard/WeeklyChart.jsx';
import StatusDonut from '../components/dashboard/StatusDonut.jsx';
import BannerCard from '../components/dashboard/BannerCard.jsx';
import InvoiceTable from '../components/invoices/InvoiceTable.jsx';

export default function Dashboard() {
  const { data: s, loading, error, reload } = useAsync(api.stats, []);
  return (
    <div className="space-y-6">
      <PageHeader title="Welcome back, Aditya 👋" subtitle="Here’s what’s happening with your invoices today.">
        <Link to="/upload" className="btn-primary">Upload Invoice</Link>
      </PageHeader>
      {loading && <Loading />}
      {error && <ErrorBox message={`${error}. Is the backend running on port 5000?`} onRetry={reload} />}
      {s && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Invoices" value={s.total} icon={FileText} tone="purple" />
            <StatCard label="Approved" value={s.approved} icon={CheckCircle2} tone="green" />
            <StatCard label="Pending Review" value={s.pending} icon={Clock} tone="amber" />
            <StatCard label="Rejected" value={s.rejected} icon={XCircle} tone="red" />
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            <WeeklyChart data={s.weekly} />
            <StatusDonut stats={s} />
          </div>
          <BannerCard />
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between p-5 pb-3">
              <h2 className="text-lg font-bold">Recent Invoices</h2>
              <Link to="/invoices" className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">View All <ArrowRight size={15} /></Link>
            </div>
            <InvoiceTable rows={s.recent} />
          </section>
        </>
      )}
    </div>
  );
}
