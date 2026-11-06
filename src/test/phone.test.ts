import { describe, expect, it } from 'vitest';
import { normalizeIndianMobile } from '@/lib/phone';

describe('Indian mobile numbers', () => {
  it('accepts 10 digits and +91 forms', () => {
    expect(normalizeIndianMobile('9876543210')).toBe('9876543210');
    expect(normalizeIndianMobile('+91 98765 43210')).toBe('9876543210');
    expect(normalizeIndianMobile('919876543210')).toBe('9876543210');
  });
  it('rejects non-Indian or short numbers', () => {
    expect(normalizeIndianMobile('12345')).toBeNull();
    expect(normalizeIndianMobile('5876543210')).toBeNull();
  });
});
