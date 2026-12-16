// Money is stored as integer tiyin (1 UZS = 100 tiyin). Format for display.
export function formatUZS(tiyin) {
  const uzs = Number(tiyin) / 100;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(uzs) + ' UZS';
}

// UZS amount (what the user types) -> tiyin (what the API expects).
export function uzsToTiyin(uzs) {
  return Math.round(Number(uzs) * 100);
}

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
