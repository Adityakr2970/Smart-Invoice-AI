import { useParams } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader.jsx';
import ReviewQueue from '../components/review/ReviewQueue.jsx';
import ReviewDetail from '../components/review/ReviewDetail.jsx';

export default function ReviewInvoices() {
  const { id } = useParams();
  if (id) return <ReviewDetail id={id} />;
  return (
    <>
      <PageHeader title="Invoice Review" subtitle="Invoices that need a human check before approval." />
      <ReviewQueue />
    </>
  );
}
