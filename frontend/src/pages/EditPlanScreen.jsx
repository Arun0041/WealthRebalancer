import { useState, useEffect } from 'react';
import api from '../api';

const ASSET_CHIP = { EQUITY: 'chip-equity', DEBT: 'chip-debt', GOLD: 'chip-gold' };
const ASSET_COLOR = { EQUITY: 'var(--violet)', DEBT: 'var(--cyan)', GOLD: 'var(--gold)' };

export default function EditPlanScreen() {
  const [funds, setFunds]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState(null);
  const [toast, setToast]         = useState(null);
  const [localPcts, setLocalPcts] = useState({});

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500); };

  const loadFunds = () => {
    api.get('/model-funds')
      .then(res => {
        setFunds(res.data);
        const init = {};
        res.data.forEach(f => { init[f.fund_id] = f.allocation_pct; });
        setLocalPcts(init);
      })
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { loadFunds(); }, []);

  const total    = Object.values(localPcts).reduce((s, v) => s + (parseFloat(v) || 0), 0);
  const isValid  = Math.round(total * 10) / 10 === 100;
  const remaining = parseFloat((100 - total).toFixed(1));

  const handleChange = (id, val) => setLocalPcts(prev => ({ ...prev, [id]: val === '' ? '' : parseFloat(val) }));
  const handleReset  = () => { const init = {}; funds.forEach(f => { init[f.fund_id] = f.allocation_pct; }); setLocalPcts(init); };

  const handleSave = async () => {
    if (!isValid) return; setSaving(true);
    try {
      await api.put('/model-funds', funds.map(f => ({ fund_id: f.fund_id, allocation_pct: parseFloat(localPcts[f.fund_id]) || 0 })));
      showToast('Plan updated — run Rebalance to see new recommendations', 'success');
      loadFunds();
    } catch (err) { showToast(err.response?.data?.error || err.message, 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner-ring" /><span className="loading-text">Loading plan</span></div>;
  if (error)   return <div className="page"><div className="error-card">⚠ {error}</div></div>;

  const totalColor  = isValid ? 'var(--emerald)' : total > 100 ? 'var(--rose)' : 'var(--gold)';
  const totalBorder = isValid ? 'var(--emerald-border)' : total > 100 ? 'var(--rose-border)' : 'var(--gold-border)';
  const totalBg     = isValid ? 'var(--emerald-dim)' : total > 100 ? 'var(--rose-dim)' : 'var(--gold-dim)';

  const byClass = (cls) => funds.reduce((s, f) => s + (parseFloat(localPcts[f.fund_id]) || 0) * (f.asset_class === cls ? 1 : 0), 0);
  const equity = byClass('EQUITY'), debt = byClass('DEBT'), gold = byClass('GOLD');

  return (
    <div className="page">
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      <div className="page-header anim-up">
        <div>
          <div className="page-eyebrow">Model Configuration</div>
          <h1 className="page-title">Edit Plan</h1>
          <p className="page-subtitle">Wealth Builder 2025 — target allocations must sum to exactly 100%</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 18, alignItems: 'start' }}>
        <div className="card card-pad anim-up-1">
          <div className="section-label">Target allocations</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {funds.map((f) => {
              const val = localPcts[f.fund_id] ?? '';
              const changed = parseFloat(val) !== f.allocation_pct;
              const pct = parseFloat(val) || 0;
              return (
                <div key={f.fund_id} style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  padding: '14px 18px', borderRadius: 'var(--r-md)',
                  background: changed ? 'rgba(6,239,212,0.03)' : 'var(--surface)',
                  border: `1px solid ${changed ? 'var(--cyan-border)' : 'var(--border-faint)'}`,
                  transition: 'all 0.2s',
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--txt-bright)', fontFamily: 'var(--font-body)' }}>{f.fund_name}</span>
                      {changed && <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--cyan)', background: 'var(--cyan-glow)', padding: '1px 6px', borderRadius: 99 }}>was {f.allocation_pct}%</span>}
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className={`chip ${ASSET_CHIP[f.asset_class]}`}>{f.asset_class}</span>
                      <code style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--txt-ghost)' }}>{f.fund_id}</code>
                    </div>
                    <div style={{ marginTop: 8, height: 2, borderRadius: 99, background: 'var(--rim)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: ASSET_COLOR[f.asset_class], borderRadius: 99, transition: 'width 0.4s ease' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="number" min="0" max="100" step="0.5" className="input-field" value={val} onChange={(e) => handleChange(f.fund_id, e.target.value)} />
                    <span style={{ color: 'var(--txt-dim)', fontSize: 14, fontWeight: 600 }}>%</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 18, padding: '16px 18px', borderRadius: 'var(--r-md)', background: totalBg, border: `1px solid ${totalBorder}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--txt-ghost)' }}>Total</span>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 900, color: totalColor, textShadow: isValid ? '0 0 20px rgba(16,240,138,0.3)' : 'none' }}>
                {total.toFixed(1)}%
              </span>
              {!isValid && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: totalColor, marginTop: 2 }}>
                  {total > 100 ? `${(total-100).toFixed(1)}% over limit` : `${remaining}% still to allocate`}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn btn-ghost" onClick={handleReset}>Reset</button>
            <button className="btn btn-success" disabled={!isValid || saving} onClick={handleSave}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
              {saving ? 'Saving…' : 'Save & Recalculate'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card card-pad anim-up-2">
            <div className="section-label">Asset class preview</div>
            {[
              { label: 'Equity', value: equity, color: 'var(--violet)', bg: 'var(--violet-dim)' },
              { label: 'Debt',   value: debt,   color: 'var(--cyan)',   bg: 'var(--cyan-glow)' },
              { label: 'Gold',   value: gold,   color: 'var(--gold)',   bg: 'var(--gold-dim)' },
            ].map(({ label, value, color, bg }) => (
              <div key={label} style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--txt-ghost)' }}>{label}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 900, color, textShadow: `0 0 12px ${color}55` }}>{value.toFixed(1)}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 99, background: 'var(--rim)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(value, 100)}%`, height: '100%', background: color, borderRadius: 99, transition: 'width 0.5s cubic-bezier(0.34,1.56,0.64,1)', boxShadow: `0 0 8px ${color}88` }} />
                </div>
              </div>
            ))}

            <div style={{ marginTop: 8, height: 8, borderRadius: 99, overflow: 'hidden', display: 'flex', gap: 1 }}>
              <div style={{ flex: equity, background: 'var(--violet)', transition: 'flex 0.5s ease', minWidth: equity > 0 ? 2 : 0 }} />
              <div style={{ flex: debt,   background: 'var(--cyan)',   transition: 'flex 0.5s ease', minWidth: debt   > 0 ? 2 : 0 }} />
              <div style={{ flex: gold,   background: 'var(--gold)',   transition: 'flex 0.5s ease', minWidth: gold   > 0 ? 2 : 0 }} />
            </div>
          </div>

          <div className="card card-pad anim-up-3" style={{ borderColor: 'var(--cyan-border)', background: 'rgba(6,239,212,0.025)' }}>
            <div className="section-label" style={{ color: 'var(--cyan)' }}>Guidelines</div>
            <ul style={{ fontSize: 12.5, color: 'var(--txt-dim)', lineHeight: 1.8, paddingLeft: 16, fontFamily: 'var(--font-body)' }}>
              <li>Total must equal exactly 100%</li>
              <li>Changes take effect on next rebalance</li>
              <li>Save previous plan before editing</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}