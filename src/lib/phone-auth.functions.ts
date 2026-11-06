import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { normalizeIndianMobile, OTP_LIMITS, phoneEmail } from './phone';

const mobileSchema = z.object({ mobile: z.string().min(10).max(16) });
const fail = (message: string) => ({ ok: false as const, message });

async function comnexa(path: 'send' | 'check', body: Record<string, string>) {
  const key = process.env['COMNEXA_API_KEY'];
  if (!key) throw new Error('missing key');
  const res = await fetch(`https://comnexaapi.com/api/v1/otp/${path}`, {
    method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  let json: unknown = null; try { json = await res.json(); } catch { /* non-JSON */ }
  return { ok: res.ok, status: res.status, json };
}
const clientIp = () => (getRequestHeader('cf-connecting-ip') ?? getRequestHeader('x-forwarded-for')?.split(',')[0] ?? 'unknown').trim().slice(0, 64);

async function count(admin: any, column: 'phone' | 'ip', value: string, kind: 'send' | 'check', seconds: number) {
  const since = new Date(Date.now() - seconds * 1000).toISOString();
  const r = await admin.from('phone_otp_events').select('id', { count: 'exact', head: true }).eq(column, value).eq('kind', kind).gte('created_at', since);
  if (r.error) throw new Error('limit check failed');
  return r.count ?? 0;
}

export const sendPhoneCode = createServerFn({ method: 'POST' }).inputValidator(i => mobileSchema.parse(i)).handler(async ({ data }) => {
  const mobile = normalizeIndianMobile(data.mobile);
  if (!mobile) return fail('Sahi 10-digit Indian mobile number daaliye.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const ip = clientIp();
  try {
    if (await count(supabaseAdmin, 'phone', mobile, 'send', OTP_LIMITS.sendGapSeconds)) return fail('Code abhi bheja gaya hai. 1 minute baad dobara try karein.');
    if (await count(supabaseAdmin, 'phone', mobile, 'send', 3600) >= OTP_LIMITS.sendsPerPhonePerHour) return fail('Is number par bahut code bhej diye. 1 ghante baad try karein.');
    if (await count(supabaseAdmin, 'ip', ip, 'send', 3600) >= OTP_LIMITS.sendsPerIpPerHour) return fail('Bahut zyada koshish. Thodi der baad try karein.');
    await supabaseAdmin.from('phone_otp_events').insert({ phone: mobile, ip, kind: 'send' });
    const r = await comnexa('send', { mobile });
    if (!r.ok) { console.error('Comnexa send failed', r.status, r.json); return fail('Code nahi bhej paaye. Thodi der baad try karein.'); }
    return { ok: true as const, message: 'Code bhej diya. 10 minute tak valid hai.' };
  } catch (e) { console.error('sendPhoneCode', e); return fail('Code nahi bhej paaye. Thodi der baad try karein.'); }
});

export const verifyPhoneCode = createServerFn({ method: 'POST' }).inputValidator(i => mobileSchema.extend({ otp: z.string().regex(/^\d{4,8}$/) }).parse(i)).handler(async ({ data }) => {
  const mobile = normalizeIndianMobile(data.mobile);
  if (!mobile) return fail('Sahi 10-digit Indian mobile number daaliye.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  try {
    if (await count(supabaseAdmin, 'phone', mobile, 'check', 600) >= OTP_LIMITS.checksPerPhonePer10Min) return fail('Bahut galat koshish. Naya code mangaiye 10 minute baad.');
    await supabaseAdmin.from('phone_otp_events').insert({ phone: mobile, ip: clientIp(), kind: 'check' });
    const r = await comnexa('check', { mobile, otp: data.otp });
    const body = (r.json ?? {}) as Record<string, unknown>;
    const valid = r.ok && body['success'] !== false && body['valid'] !== false && body['verified'] !== false && body['status'] !== 'invalid' && body['status'] !== 'failed';
    if (!valid) return fail('Code galat hai ya expire ho gaya.');
    const email = phoneEmail(mobile);
    const created = await supabaseAdmin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { phone: `+91${mobile}`, sign_in: 'phone' } });
    if (created.error && !/already|registered|exists/i.test(created.error.message)) throw created.error;
    const link = await supabaseAdmin.auth.admin.generateLink({ type: 'magiclink', email });
    if (link.error || !link.data.properties?.hashed_token) throw link.error ?? new Error('no token');
    return { ok: true as const, tokenHash: link.data.properties.hashed_token };
  } catch (e) { console.error('verifyPhoneCode', e); return fail('Login nahi ho paaya. Dobara try karein.'); }
});
