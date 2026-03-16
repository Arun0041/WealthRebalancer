import { useState, useEffect } from 'react';
import api from '../api';
import { fmt, fmtDate, ACTION_META, STATUS_META } from '../utils';
import { useClient } from '../ClientContext';



export default function HistoryScreen() {
  const { client } = useClient();
  const CLIENT_ID = client?.client_id;
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [toast, setToast]       = useState(null);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3200); };

  const fetchHistory = () => {
    setLoading(true);
    api.get(`/clients/${CLIENT_ID}/history`)
      .then(res => setSessions(res.data))
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { fetchHistory(); }, []);

  const updateStatus = async (sessionId, status) => {
    setUpdating(sessionId);
    try {
      await api.patch(`/clients/${CLIENT_ID}/history/${sessionId}/status`, { status });
      showToast(`Marked as ${status}`, 'success');
      fetchHistory();
    } catch (err) { showToast('Update failed: ' + err.message, 'error'); }
    finally { setUpdating(null); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner-ring" /><span className="loading-text">Loading history</span></div>;
  if (error)   return <div className="page"><div className="error-card">⚠ {error}</div></div>;

  const pendingCount = sessions.filter(s => s.status === 'PENDING').length;

  return (
    <div className="page">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      <div className="page-header anim-up">
        <div>
          <div className="page-eyebrow">Audit Trail</div>
          <h1 className="page-title">Rebalancing History</h1>
          <p className="page-subtitle">Past recommendations — mark as applied or dismissed</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {pendingCount > 0 && (
            <span className="badge badge-pending" style={{ fontSize: 11 }}>
              ● {pendingCount} pending
            </span>
          )}
          <button className="btn btn-ghost" onClick={fetchHistory}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Refresh
          </button>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="card card-pad anim-up-1">
          <div className="empty-state">
            <div className="empty-icon">◈</div>
            <div className="empty-title">No history yet</div>
            <div className="empty-sub">Go to the Rebalance tab and click "Save Recommendation" to create your first entry.</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sessions.map((session, idx) => {
            const sm     = STATUS_META[session.status] || STATUS_META.PENDING;
            const isOpen = expanded === session._id;
            const isPending = session.status === 'PENDING';

            return (
              <div key={session._id} className="card" style={{ padding: 0, overflow: 'hidden', animation: `fadeUp 0.4s ${idx * 0.05}s cubic-bezier(0.22,1,0.36,1) both` }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px', cursor: 'pointer', transition: 'background 0.15s', background: isOpen ? 'rgba(6,239,212,0.025)' : 'transparent' }}
                  onClick={() => setExpanded(isOpen ? null : session._id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 28, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: 'var(--txt-bright)', marginBottom: 3 }}>
                        {fmtDate(session.createdAt || session.created_at)}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--txt-ghost)', letterSpacing: '0.5px' }}>
                        {fmt(session.portfolio_value)} portfolio · {session.items?.length || 0} funds
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {[
                        { label: 'BUY', value: session.total_to_buy, color: 'var(--emerald)' },
                        { label: 'SELL', value: session.total_to_sell, color: 'var(--rose)' },
                        { label: 'NET', value: session.net_cash_needed, color: 'var(--gold)' },
                      ].map(({ label, value, color }) => (
                        <div key={label} style={{ background: 'var(--surface)', border: '1px solid var(--border-faint)', borderRadius: 8, padding: '6px 12px', textAlign: 'center' }}>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--txt-ghost)', letterSpacing: '1px', marginBottom: 3 }}>{label}</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color }}>{fmt(value)}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`badge badge-${session.status.toLowerCase()}`}>{sm.icon} {sm.label}</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--txt-ghost)" strokeWidth="2.5" strokeLinecap="round"
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }}>
                      <path d="m6 9 6 6 6-6"/>
                    </svg>
                  </div>
                </div>

                {isOpen && (
                  <div style={{ borderTop: '1px solid var(--border-faint)', animation: 'fadeIn 0.2s ease both' }}>
                    <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                      <table>
                        <thead><tr><th>Fund</th><th>Action</th><th style={{ textAlign:'right' }}>Today %</th><th style={{ textAlign:'right' }}>Target %</th><th style={{ textAlign:'right' }}>Amount</th></tr></thead>
                        <tbody>
                          {session.items.map(item => {
                            const am = ACTION_META[item.action] || ACTION_META.HOLD;
                            return (
                              <tr key={item._id}>
                                <td><div className="fund-name">{item.fund_name}</div><div className="fund-id">{item.fund_id}</div></td>
                                <td><span className={`badge badge-${item.action.toLowerCase()}`}>{am.icon} {am.label}</span></td>
                                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{item.current_pct?.toFixed(1)}%</td>
                                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--cyan)' }}>{item.target_pct != null ? `${item.target_pct}%` : '—'}</td>
                                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600 }}>
                                  {item.action !== 'HOLD' ? fmt(item.amount) : <span style={{ color: 'var(--txt-ghost)' }}>—</span>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {isPending && (
                      <div style={{ display: 'flex', gap: 10, padding: '14px 22px', justifyContent: 'flex-end', borderTop: '1px solid var(--border-faint)' }}>
                        <button className="btn btn-success" disabled={updating === session._id} onClick={() => updateStatus(session._id, 'APPLIED')}>✓ Mark Applied</button>
                        <button className="btn btn-danger"  disabled={updating === session._id} onClick={() => updateStatus(session._id, 'DISMISSED')}>✕ Dismiss</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}