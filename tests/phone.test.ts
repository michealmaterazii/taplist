import { describe, expect, it } from 'vitest';
import { formatPhone, normalisePhone, waLink } from '@/lib/phone';
import { slugify } from '@/lib/ids';

describe('phone numbers', () => {
  it('accepts the ways people write Cameroon numbers', () => {
    for (const s of ['670123456', '6 70 12 34 56', '+237 670 12 34 56', '00237670123456', '237-670-123-456'])
      expect(normalisePhone(s)).toBe('237670123456');
  });
  it('rejects things that are not numbers here', () => {
    for (const s of ['', '12345', '+44 7700 900123', '770123456', 'abc']) expect(normalisePhone(s)).toBeNull();
  });
  it('formats for people and for wa.me', () => {
    expect(formatPhone('237670123456')).toBe('670 12 34 56');
    expect(waLink('237670123456', 'Hi & bye')).toBe('https://wa.me/237670123456?text=Hi%20%26%20bye');
  });
  it('makes clean shop links', () => {
    expect(slugify('Toghu & Thread')).toBe('toghu-and-thread');
    expect(slugify('Café Ndolé!')).toBe('cafe-ndole');
  });
});
