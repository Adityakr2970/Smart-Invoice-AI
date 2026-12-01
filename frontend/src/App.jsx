import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import UploadInvoice from './pages/UploadInvoice.jsx';
import AIProcessing from './pages/AIProcessing.jsx';
import AllInvoices from './pages/AllInvoices.jsx';
import ReviewInvoices from './pages/ReviewInvoices.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="upload" element={<UploadInvoice />} />
        <Route path="invoices" element={<AllInvoices />} />
        <Route path="processing/:id?" element={<AIProcessing />} />
        <Route path="review/:id?" element={<ReviewInvoices />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}
