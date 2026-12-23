export function formatMQDs(value: number): string {
  return `$${value.toLocaleString()}`;
}

export function formatMiles(value: number): string {
  return value.toLocaleString();
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
}

export function formatPercent(value: number): string {
  // Never round a shortfall up to 100%: 99.7% of target is still short.
  const pct = value < 1 ? Math.min(99, Math.round(value * 100)) : Math.round(value * 100);
  return `${pct}%`;
}

export function getMonthName(monthNum: number): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[monthNum - 1] || '';
}
