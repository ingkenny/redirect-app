// Join an event with an invite code (crew onboarding). Called by auth.joinEvent: POST { code }.
// Any signed-in user, anonymous guests included. Returns the Membership { event_id, user_id, role, team_id }.
// Invalid, unknown or used-up code -> 400 { code: 'invalid_invite_code' }.
// Already a member of that event -> the existing membership, unchanged (the code is not used up).
import { admin, callerId } from '../_shared/admin-client.ts';
import { json, preflight } from '../_shared/cors.ts';

const MEMBERSHIP_COLUMNS = 'event_id, user_id, role, team_id';
const invalid = () => json({ error: 'This invite code is not valid.', code: 'invalid_invite_code' }, 400);

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  try {
    const userId = await callerId(req);
    if (!userId) return json({ error: 'Please sign in first.' }, 401);
    const body = await req.json().catch(() => ({}));
    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!code || code.length > 64) return invalid();

    // Optimistic lock on used_count, so two people racing for the last use can't both get it.
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: invite, error } = await admin
        .from('invite_codes')
        .select('code, event_id, role, team_id, max_uses, used_count')
        .eq('code', code)
        .maybeSingle();
      if (error) throw error;
      if (!invite) return invalid();

      const { data: existing } = await admin
        .from('event_members')
        .select(MEMBERSHIP_COLUMNS)
        .eq('event_id', invite.event_id)
        .eq('user_id', userId)
        .maybeSingle();
      if (existing) return json(existing);

      if (invite.max_uses !== null && invite.used_count >= invite.max_uses) return invalid();
      const { data: claimed, error: claimError } = await admin
        .from('invite_codes')
        .update({ used_count: invite.used_count + 1 })
        .eq('code', code)
        .eq('used_count', invite.used_count)
        .select('code');
      if (claimError) throw claimError;
      if (!claimed?.length) continue; // someone else used it at the same moment: read again

      const { data: membership, error: insertError } = await admin
        .from('event_members')
        .upsert(
          { event_id: invite.event_id, user_id: userId, role: invite.role, team_id: invite.team_id },
          { onConflict: 'event_id,user_id', ignoreDuplicates: true },
        )
        .select(MEMBERSHIP_COLUMNS);
      if (insertError) throw insertError;
      if (membership?.length) return json(membership[0]);
      // A parallel join of the same user won: give the use back and return that membership.
      await admin.from('invite_codes').update({ used_count: invite.used_count }).eq('code', code).eq('used_count', invite.used_count + 1);
      const { data: other } = await admin
        .from('event_members')
        .select(MEMBERSHIP_COLUMNS)
        .eq('event_id', invite.event_id)
        .eq('user_id', userId)
        .single();
      return json(other);
    }
    return json({ error: 'Too many people are joining right now, please try again.' }, 409);
  } catch (e) {
    console.error('join-event', e);
    return json({ error: e instanceof Error ? e.message : 'Could not join the event' }, 500);
  }
});
