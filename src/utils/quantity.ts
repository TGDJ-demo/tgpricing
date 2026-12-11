export function parseQuantity(value: number | string | undefined | null): number | 'Unlimited' | string {
  const raw = String(value ?? '').trim();
  if (/^unlimited$/i.test(raw)) return 'Unlimited';
  if (!raw) return 0;
  const clean = raw.replace(/,/g, '');
  const compact = clean.match(/^(\d+(?:\.\d+)?)\s*([kmb])$/i);
  if (compact) {
    const multiplier = { k: 1_000, m: 1_000_000, b: 1_000_000_000 }[compact[2].toLowerCase() as 'k' | 'm' | 'b'];
    return Math.round(Number(compact[1]) * multiplier);
  }
  if (/^\d+$/.test(clean)) return Number(clean);
  return raw;
}

export function quantityNumber(value: number | string | undefined | null): number {
  const parsed = parseQuantity(value);
  return typeof parsed === 'number' ? parsed : Number(parsed) || 0;
}

export function formatQuantity(value: number | string | undefined | null, compact = false): string {
  const parsed = parseQuantity(value);
  if (parsed === 'Unlimited') return 'Unlimited';
  if (typeof parsed !== 'number') return parsed;
  if (!compact || parsed < 1_000) return parsed.toLocaleString('en-US');
  const [unit, divisor] = parsed >= 1_000_000_000
    ? ['B', 1_000_000_000]
    : parsed >= 1_000_000
      ? ['M', 1_000_000]
      : ['K', 1_000];
  return `${Number((parsed / divisor).toFixed(1))}${unit}`;
}
