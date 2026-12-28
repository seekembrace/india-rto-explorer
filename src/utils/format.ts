export function formatCompactIN(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_00_00_000) {
    const cr = num / 1_00_00_000;
    return `${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2)} Cr`;
  }
  if (num >= 1_00_000) {
    const l = num / 1_00_000;
    return `${l >= 10 ? l.toFixed(1) : l.toFixed(2)} L`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  }
  return num.toLocaleString('en-IN');
}

export function formatExactIN(num: number): string {
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-IN');
}

export function formatDateTimeIST(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(d) + ' IST'
  );
}

export function formatPlateDisplay(code: string): { state: string; num: string } {
  const [state, num] = code.split('-');
  return { state: state || '', num: num || '' };
}
