import { useState, useEffect, useRef } from 'react';
import api from '../api';
import { fmt } from '../utils';
import { useClient } from '../ClientContext';


const MODEL_IDS = new Set(['F001','F002','F003','F004','F005']);

function useCountUp(target, duration = 900) {
  const [val, setVal] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    if (!target) { setVal(0); return; }
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) ref.current = requestAnimationFrame(tick);
    };
    ref.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(ref.current);
  }, [target, duration]);
  return val;
}

export default function HoldingsScreen() {
  const { client } = useClient();
  const CLIENT_ID = client?.client_id;
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);
  const [sort, setSort]     = useState('value');

  useEffect(() => {
    api.get(`/clients/${CLIENT_ID}/holdings`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  }, []);

  const totalAnim = useCountUp(data?.totalValue || 0);

  if (loading) return <div className="loading-screen"><div className="spinner-ring" /><span className="loading-text">Loading holdings</span></div>;
  if (error)   return <div className="page"><div className="error-card">⚠ {error}</div></div>;
  if (!data)   return null;

  const { holdings, totalValue } = data;
  const sorted = [...holdings].sort((a, b) =>
    sort === 'value' ? b.current_value - a.current_value : a.fund_id.localeCompare(b.fund_id)
  );

  const inPlanValue = holdings.filter(h => MODEL_IDS.has(h.fund_id)).reduce((s, h) => s + h.current_value, 0);
  const offPlanValue = totalValue - inPlanValue;

  return (
    <div className="page">
      <div className="page-header anim-up">
        <div>
          <div className="page-eyebrow">Portfolio View</div>
          <h1 className="page-title">Current Holdings</h1>
          <p className="page-subtitle">All mutual funds held by {client?.client_name} · {client?.client_id}</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['value', 'id'].map(s => (
            <button key={s} className={`btn ${sort === s ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '7px 14px', fontSize: 12 }} onClick={() => setSort(s)}>
              Sort by {s === 'value' ? 'Value' : 'Fund ID'}
            </button>
          ))}
        </div>
      </div>

      <div className="stat-grid anim-up-1">
        {[
          { label: 'Total Portfolio', value: fmt(totalAnim), color: 'cyan', sub: `${holdings.length} funds` },
          { label: 'In-Plan Value',   value: fmt(inPlanValue), color: 'green', sub: `${holdings.filter(h => MODEL_IDS.has(h.fund_id)).length} model funds` },
          { label: 'Off-Plan Value',  value: fmt(offPlanValue), color: offPlanValue > 0 ? 'amber' : 'green', sub: `${holdings.filter(h => !MODEL_IDS.has(h.fund_id)).length} outside plan` },
        ].map(({ label, value, color, sub }) => (
          <div key={label} className={`stat-card ${color}`}>
            <div className="stat-label">{label}</div>
            <div className={`stat-value ${color}`}>{value}</div>
            <div className="stat-sub">{sub}</div>
          </div>
        ))}

        <div className="stat-card" style={{ gridColumn: 'span 1' }}>
          <div className="stat-label">Allocation Split</div>
          <div style={{ marginTop: 8 }}>
            {totalValue > 0 && (
              <div style={{ height: 6, borderRadius: 99, background: 'var(--rim)', overflow: 'hidden', marginBottom: 8 }}>
                <div style={{ width: `${(inPlanValue / totalValue) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--emerald), var(--cyan))', borderRadius: 99, transition: 'width 1s cubic-bezier(0.34,1.56,0.64,1)' }} />
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--txt-ghost)' }}>
              <span style={{ color: 'var(--emerald)' }}>IN-PLAN {totalValue > 0 ? ((inPlanValue/totalValue)*100).toFixed(1) : 0}%</span>
              <span style={{ color: 'var(--gold)' }}>OFF {totalValue > 0 ? ((offPlanValue/totalValue)*100).toFixed(1) : 0}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card anim-up-2" style={{ padding: 0 }}>
        <div className="table-wrap" style={{ border: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>#</th><th>Fund</th><th>Fund ID</th>
                <th style={{ textAlign: 'right' }}>Current Value</th>
                <th style={{ textAlign: 'right' }}>Weight</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((h, i) => {
                const pct = totalValue > 0 ? (h.current_value / totalValue) * 100 : 0;
                const inPlan = MODEL_IDS.has(h.fund_id);
                return (
                  <tr key={h._id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--txt-ghost)', width: 40 }}>{String(i + 1).padStart(2, '0')}</td>
                    <td><div className="fund-name">{h.fund_name}</div></td>
                    <td>
                      <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11, background: 'var(--surface)', padding: '2px 7px', borderRadius: 'var(--r-sm)', color: 'var(--txt-dim)', border: '1px solid var(--border-faint)' }}>
                        {h.fund_id}
                      </code>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600 }}>
                      {h.current_value === 0
                        ? <span style={{ color: 'var(--txt-ghost)', fontWeight: 400, fontSize: 11 }}>Not invested</span>
                        : <span style={{ color: 'var(--txt-bright)' }}>{fmt(h.current_value)}</span>}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                        <div className="alloc-bar" style={{ width: 80 }}>
                          <div className="alloc-fill" style={{ width: `${Math.min(pct, 100)}%`, background: inPlan ? 'var(--cyan)' : 'var(--gold)' }} />
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, minWidth: 40, textAlign: 'right', color: pct > 25 ? 'var(--txt-bright)' : 'var(--txt-dim)' }}>
                          {pct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td>
                      {inPlan
                        ? <span className="badge badge-buy">✓ In Plan</span>
                        : <span className="badge badge-review">⚠ Off-Plan</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}