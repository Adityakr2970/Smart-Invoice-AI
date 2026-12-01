import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="min-h-screen lg:pl-64">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="flex min-h-screen flex-col">
        <Navbar onMenu={() => setOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 animate-fade-in px-4 py-6 sm:px-8"><Outlet /></main>
        <Footer />
      </div>
    </div>
  );
}
