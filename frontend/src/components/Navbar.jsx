import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useClient } from '../ClientContext';
import './Navbar.css';

export default function Navbar() {
  const { client, setClient } = useClient();
  const navigate  = useNavigate();
  const location  = useLocation();
  const isHome    = location.pathname === '/';

  const handleSwitch = () => {
    setClient(null);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => !isHome && handleSwitch()} style={{ cursor: isHome ? 'default' : 'pointer' }}>
        <div className="brand-logo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M3 3v18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M7 16l4-5 4 3 4-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <div className="brand-name">WealthRebalancer</div>
          <div className="brand-sub">WEALTH BUILDER 2025</div>
        </div>
      </div>

      {!isHome && client && (
        <div className="navbar-links">
          {[
            { to: '/rebalance', label: 'Rebalance', icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 21H3V3"/><path d="m7 14 4-4 4 4 4-4"/></svg> },
            { to: '/holdings',  label: 'Holdings',  icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
            { to: '/history',   label: 'History',   icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg> },
            { to: '/edit-plan', label: 'Edit Plan',  icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> },
          ].map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              {icon}{label}
            </NavLink>
          ))}
        </div>
      )}

      <div className="navbar-right">
        {client ? (
          <>
            <div className="nav-status">
              <div className="status-dot" />
              LIVE
            </div>
            <div className="client-chip">
              <div className="client-avatar">{client.client_name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()}</div>
              <div>
                <div className="client-name">{client.client_name}</div>
                <div className="client-id">{client.client_id}</div>
              </div>
            </div>
            <button className="switch-btn" onClick={handleSwitch} title="Switch client">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                <path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
              </svg>
              Switch
            </button>
          </>
        ) : (
          <div className="nav-status">
            <div className="status-dot" />
            SELECT CLIENT
          </div>
        )}
      </div>
    </nav>
  );
}