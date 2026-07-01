import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/claims': 'Claims Queue',
  '/customers': 'Customers',
  '/fraud': 'Fraud Analytics',
  '/compliance': 'Compliance',
  '/decisions': 'Decision Log',
};

export function Layout() {
  const { pathname } = useLocation();
  const base = '/' + pathname.split('/')[1];
  const title = PAGE_TITLES[base] || 'InsClaimsSphere';

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <div className="flex-1 ml-60 flex flex-col min-h-screen">
        <Header title={title} />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
