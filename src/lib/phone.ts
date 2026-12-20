/** Cameroon phone numbers. Stored as 2376XXXXXXXX, shown as 6XX XX XX XX. */
export function normalisePhone(input: string): string | null {
  let d = input.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('237')) d = d.slice(3);
  if (d.length === 8 && /^[2-9]/.test(d)) d = '6' + d;      // old 8-digit mobile numbers
  if (!/^[26]\d{8}$/.test(d)) return null;                    // 6xx mobile, 2xx fixed
  return '237' + d;
}

export function formatPhone(stored: string): string {
  const d = stored.startsWith('237') ? stored.slice(3) : stored;
  return `${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 7)} ${d.slice(7, 9)}`;
}

/** wa.me wants the number in international form without + */
export function waLink(stored: string, text: string): string {
  return `https://wa.me/${stored}?text=${encodeURIComponent(text)}`;
}
