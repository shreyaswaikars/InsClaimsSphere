import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Claims } from './pages/Claims';
import { ClaimDetail } from './pages/ClaimDetail';
import { Customers } from './pages/Customers';
import { CustomerProfile } from './pages/CustomerProfile';
import { Fraud } from './pages/Fraud';
import { Compliance } from './pages/Compliance';
import { Decisions } from './pages/Decisions';
import { useLiveStore } from './store/liveStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 10_000 },
  },
});

function LiveInit() {
  const init = useLiveStore(s => s.init);
  useEffect(() => { init(); }, [init]);
  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LiveInit />
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/claims" element={<Claims />} />
            <Route path="/claims/:id" element={<ClaimDetail />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:id" element={<CustomerProfile />} />
            <Route path="/fraud" element={<Fraud />} />
            <Route path="/compliance" element={<Compliance />} />
            <Route path="/decisions" element={<Decisions />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
