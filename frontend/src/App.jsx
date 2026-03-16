import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ClientProvider, useClient } from './ClientContext';
import Navbar from './components/Navbar';
import ClientSelectScreen from './pages/ClientSelectScreen';
import RebalanceScreen    from './pages/RebalanceScreen';
import HoldingsScreen     from './pages/HoldingsScreen';
import HistoryScreen      from './pages/HistoryScreen';
import EditPlanScreen     from './pages/EditPlanScreen';

function RequireClient({ children }) {
  const { client } = useClient();
  if (!client) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<ClientSelectScreen />} />
          <Route path="/rebalance" element={<RequireClient><RebalanceScreen /></RequireClient>} />
          <Route path="/holdings"  element={<RequireClient><HoldingsScreen /></RequireClient>} />
          <Route path="/history"   element={<RequireClient><HistoryScreen /></RequireClient>} />
          <Route path="/edit-plan" element={<RequireClient><EditPlanScreen /></RequireClient>} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ClientProvider>
        <AppRoutes />
      </ClientProvider>
    </Router>
  );
}