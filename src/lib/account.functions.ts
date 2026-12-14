import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

// Permanently removes the signed-in player's own account and everything stored for it.
export const deleteMyAccount = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const userId = context.userId;
  try {
    const found = await supabaseAdmin.auth.admin.getUserById(userId);
    if (found.error || !found.data.user) throw found.error ?? new Error('no user');
    const mobile = /^p91(\d{10})@phone\.bhootchor\.app$/.exec(found.data.user.email ?? '')?.[1];
    const saves = await supabaseAdmin.from('game_saves').delete().eq('user_id', userId);
    if (saves.error) throw saves.error;
    const roles = await supabaseAdmin.from('user_roles').delete().eq('user_id', userId);
    if (roles.error) throw roles.error;
    if (mobile) { const otp = await supabaseAdmin.from('phone_otp_events').delete().eq('phone', mobile); if (otp.error) throw otp.error; }
    const removed = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (removed.error) throw removed.error;
    return { ok: true as const };
  } catch (e) { console.error('deleteMyAccount', e); return { ok: false as const }; }
});
