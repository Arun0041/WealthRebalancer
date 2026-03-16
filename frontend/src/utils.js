export const fmt = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n ?? 0);

export const fmtDate = (d) =>
  new Date(d).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

export const ACTION_META = {
  BUY:    { label: 'BUY',    icon: '↑', cls: 'badge-buy' },
  SELL:   { label: 'SELL',   icon: '↓', cls: 'badge-sell' },
  HOLD:   { label: 'HOLD',   icon: '–', cls: 'badge-hold' },
  REVIEW: { label: 'REVIEW', icon: '⚠', cls: 'badge-review' },
};

export const STATUS_META = {
  PENDING:   { label: 'PENDING',   icon: '●', cls: 'badge-pending' },
  APPLIED:   { label: 'APPLIED',   icon: '✓', cls: 'badge-applied' },
  DISMISSED: { label: 'DISMISSED', icon: '✕', cls: 'badge-dismissed' },
};