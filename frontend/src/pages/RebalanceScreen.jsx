import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { fmt, ACTION_META } from '../utils';
import { useClient } from '../ClientContext';



function useCountUp(target, duration = 900) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    if (target === 0) { setVal(0); return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * ease));
      if (p < 1) ref.current = requestAnimationFrame(tick);
    };
    ref.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(ref.current);
  }, [target, duration]);
  return val;
}

function AnimatedAmount({ value, color }) {
  const animated = useCountUp(value);
  return <span className={`stat-value ${color}`}>{fmt(animated)}</span>;
}

function ActionBadge({ action }) {
  const m = ACTION_META[action] || ACTION_META.HOLD;
  return <span className={`badge badge-${action.toLowerCase()}`}>{m.icon} {m.label}</span>;
}

function AssetChip({ cls }) {
  if (!cls) return <span className="chip chip-off">Off-plan</span>;
  return <span className={`chip chip-${cls.toLowerCase()}`}>{cls}</span>;
}

function AmountBar({ action, amount, max }) {
  const pct = max > 0 ? Math.min((amount / max) * 100, 100) : 0;
  const color = action === 'BUY' ? 'var(--emerald)' : action === 'SELL' ? 'var(--rose)' : 'var(--rim)';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ width: 72, height: 3, background: 'var(--rim)', borderRadius: 99, overflow: 'hidden', flexShrink: 0 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 99, transition: 'width 0.8s cubic-bezier(0.34,1.56,0.64,1)' }} />
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--txt-base)', minWidth: 88, textAlign: 'right' }}>
        {action !== 'HOLD' ? fmt(amount) : <span style={{ color: 'var(--txt-ghost)' }}>—</span>}
      </span>
    </div>
  );
}

export default function RebalanceScreen() {
  const { client } = useClient();
  const CLIENT_ID = client?.client_id;
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast]   = useState(null);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500); };

  const fetchRebalance = useCallback(async () => {
    try { setLoading(true); setError(null);
      const res = await api.get(`/clients/${CLIENT_ID}/rebalance`);
      setData(res.data);
    } catch (err) { setError(err.response?.data?.error || err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRebalance(); }, [fetchRebalance]);

  const handleSave = async () => {
    if (!data) return; setSaving(true);
    try { await api.post(`/clients/${CLIENT_ID}/rebalance/save`, data); showToast('Recommendation saved to history', 'success'); }
    catch (err) { showToast('Failed to save: ' + (err.response?.data?.error || err.message), 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="spinner-ring" />
      <span className="loading-text">Computing analysis</span>
    </div>
  );
  if (error) return <div className="page"><div className="error-card">⚠ {error}</div></div>;
  if (!data) return null;

  const modelFunds = data.funds.filter(f => f.is_model_fund);
  const offPlan    = data.funds.filter(f => !f.is_model_fund);
  const maxAmount  = Math.max(...data.funds.map(f => f.amount || 0));
  const actionCounts = data.funds.reduce((a, f) => { a[f.action] = (a[f.action]||0)+1; return a; }, {});

  return (
    <div className="page">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      <div className="page-header anim-up">
        <div>
          <div className="page-eyebrow">Portfolio Analysis</div>
          <h1 className="page-title">Rebalancing Report</h1>
          <p className="page-subtitle">Wealth Builder 2025 · {client?.client_id} · {client?.client_name}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {Object.entries(actionCounts).map(([action, count]) => (
            <span key={action} className={`badge badge-${action.toLowerCase()}`} style={{ fontSize: 11 }}>
              {count} {action}
            </span>
          ))}
          <button className="btn btn-ghost" onClick={fetchRebalance}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Refresh
          </button>
          <button className="btn btn-success" onClick={handleSave} disabled={saving}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
            {saving ? 'Saving…' : 'Save Recommendation'}
          </button>
        </div>
      </div>

      <div className="stat-grid anim-up-1">
        {[
          { label: 'Portfolio Value',    value: data.total_portfolio_value, color: 'cyan',  sub: 'Total AUM' },
          { label: 'To Buy',             value: data.total_to_buy,          color: 'green', sub: `${actionCounts.BUY || 0} funds` },
          { label: 'To Sell',            value: data.total_to_sell,         color: 'red',   sub: `${actionCounts.SELL || 0} funds` },
          { label: 'Fresh Cash Needed',  value: data.net_cash_needed,       color: data.net_cash_needed > 0 ? 'amber' : 'green', sub: 'Net inflow required' },
        ].map(({ label, value, color, sub }) => (
          <div key={label} className={`stat-card ${color}`}>
            <div className="stat-label">{label}</div>
            <AnimatedAmount value={value} color={color} />
            <div className="stat-sub">{sub}</div>
          </div>
        ))}
      </div>

      <div className="card anim-up-2" style={{ padding: 0, marginBottom: 16 }}>
        <div style={{ padding: '16px 22px', borderBottom: '1px solid var(--border-faint)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 3, height: 14, background: 'var(--cyan)', borderRadius: 2 }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: 'var(--txt-ghost)' }}>
              Model Portfolio · {modelFunds.length} funds
            </span>
          </div>
        </div>
        <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Fund</th><th>Class</th>
                <th style={{ textAlign: 'right' }}>Current Value</th>
                <th style={{ textAlign: 'right' }}>Today %</th>
                <th style={{ textAlign: 'right' }}>Target %</th>
                <th style={{ textAlign: 'right' }}>Drift</th>
                <th>Action</th>
                <th style={{ textAlign: 'right', paddingRight: 22 }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {modelFunds.map((f) => (
                <tr key={f.fund_id}>
                  <td><div className="fund-name">{f.fund_name}</div><div className="fund-id">{f.fund_id}</div></td>
                  <td><AssetChip cls={f.asset_class} /></td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    {f.current_value === 0 ? <span style={{ color: 'var(--txt-ghost)' }}>—</span> : fmt(f.current_value)}
                  </td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{f.current_pct?.toFixed(1)}%</td>
                  <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--cyan)' }}>{f.target_pct != null ? `${f.target_pct}%` : '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    {f.drift != null ? (
                      <span className={f.drift >= 0 ? 'drift-up' : 'drift-down'}>
                        {f.drift > 0 ? '+' : ''}{f.drift?.toFixed(1)}%
                      </span>
                    ) : '—'}
                  </td>
                  <td><ActionBadge action={f.action} /></td>
                  <td style={{ paddingRight: 22 }}><AmountBar action={f.action} amount={f.amount} max={maxAmount} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {offPlan.length > 0 && (
        <div className="card anim-up-3" style={{ padding: 0 }}>
          <div style={{ padding: '14px 22px', borderBottom: '1px solid var(--border-faint)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 3, height: 14, background: 'var(--gold)', borderRadius: 2 }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: '1.2px', textTransform: 'uppercase', color: 'var(--txt-ghost)' }}>Off-Plan Holdings · Requires Review</span>
            <span className="badge badge-review" style={{ fontSize: 10 }}>⚠ {offPlan.length}</span>
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead><tr><th>Fund</th><th style={{ textAlign: 'right' }}>Current Value</th><th style={{ textAlign: 'right' }}>Portfolio %</th><th>Action</th></tr></thead>
              <tbody>
                {offPlan.map((f) => (
                  <tr key={f.fund_id} className="review-row">
                    <td><div className="fund-name">{f.fund_name}</div><div className="fund-id">{f.fund_id}</div></td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{fmt(f.current_value)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{f.current_pct?.toFixed(1)}%</td>
                    <td><ActionBadge action="REVIEW" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}