// Indian mobile numbers only: accepts 10 digits, +91, 91 or a leading 0.
export function normalizeIndianMobile(input: string): string | null {
  let d = input.replace(/[\s\-()]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
export const phoneEmail = (mobile: string) => `p91${mobile}@phone.bhootchor.app`;
export const OTP_LIMITS = { sendGapSeconds: 60, sendsPerPhonePerHour: 5, sendsPerIpPerHour: 15, checksPerPhonePer10Min: 5 };
