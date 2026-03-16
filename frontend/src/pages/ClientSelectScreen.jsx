import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { fmt } from '../utils';
import { useClient } from '../ClientContext';

const AVATARS = { C001: 'AS', C002: 'PN', C003: 'RM' };
const COLORS  = { C001: 'var(--cyan)', C002: 'var(--violet)', C003: 'var(--emerald)' };

export default function ClientSelectScreen() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const { setClient }         = useClient();
  const navigate              = useNavigate();

  useEffect(() => {
    api.get('/clients')
      .then(res => setClients(res.data))
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (c) => {
    setClient(c);
    navigate('/rebalance');
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner-ring" />
      <span className="loading-text">Loading clients</span>
    </div>
  );

  if (error) return (
    <div className="page"><div className="error-card">⚠ {error}</div></div>
  );

  return (
    <div className="page" style={{ maxWidth: 760, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 48, marginTop: 24 }} className="anim-up">
        <div className="page-eyebrow" style={{ justifyContent: 'center' }}>Wealth Builder 2025</div>
        <h1 className="page-title" style={{ fontSize: 36 }}>Select a Client</h1>
        <p className="page-subtitle" style={{ marginTop: 8 }}>
          Choose whose portfolio to analyse and rebalance
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        {clients.map((c, i) => {
          const initials = AVATARS[c.client_id] || c.client_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
          const color    = COLORS[c.client_id] || 'var(--cyan)';
          return (
            <button
              key={c.client_id}
              onClick={() => handleSelect(c)}
              className={`anim-up-${i + 1}`}
              style={{
                background: 'var(--raised)',
                border: '1px solid var(--border-faint)',
                borderRadius: 'var(--r-xl)',
                padding: '32px 24px',
                cursor: 'pointer',
                transition: 'all 0.22s',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = color;
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = `0 12px 40px ${color}22`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border-faint)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: `${color}18`,
                border: `2px solid ${color}44`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px',
                fontFamily: 'var(--font-display)',
                fontSize: 20, fontWeight: 900,
                color,
              }}>
                {initials}
              </div>

              <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 800, color: 'var(--txt-bright)', marginBottom: 4 }}>
                {c.client_name}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--txt-ghost)', letterSpacing: '1px', marginBottom: 14 }}>
                {c.client_id}
              </div>

              <div style={{
                background: 'var(--surface)',
                border: '1px solid var(--border-faint)',
                borderRadius: 'var(--r-md)',
                padding: '10px 14px',
              }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--txt-ghost)', letterSpacing: '1.2px', textTransform: 'uppercase', marginBottom: 4 }}>Invested</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 900, color }}>
                  {fmt(c.total_invested)}
                </div>
              </div>

              <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0, height: 2,
                background: `linear-gradient(90deg, ${color}, transparent)`,
                opacity: 0,
                transition: 'opacity 0.2s',
              }} className="card-bottom-line" />
            </button>
          );
        })}
      </div>
    </div>
  );
}