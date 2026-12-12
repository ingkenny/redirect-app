// Organizer creates sign-in accounts for the crew. Called by admin.createAccounts:
// POST { event_id, accounts: [{ email, display_name, role, team_id?, phone?, password? }] } (max 200).
// Organizer of that event only (403 otherwise). Returns { results: AccountResult[] }, one per row, in order.
// New email -> auth user with a confirmed email + membership; `password` is returned once (generated if left out).
// Email that already has an account -> its password stays; it joins the event, or its role and team change.
// A bad row fails alone ({ status: 'failed', error }), the others go through.
import { z } from 'npm:zod@4';
import { admin, callerId, roleIn } from '../_shared/admin-client.ts';
import { json, preflight } from '../_shared/cors.ts';

const ROLES = ['organizer', 'lead', 'staff', 'volunteer', 'seller'] as const;

const bodySchema = z.object({
  event_id: z.string().uuid(),
  accounts: z
    .array(
      z.object({
        email: z.string().trim().toLowerCase().pipe(z.email()),
        display_name: z.string().trim().min(1).max(80),
        role: z.enum(ROLES),
        team_id: z.string().uuid().nullable().optional(),
        phone: z.string().trim().max(30).nullable().optional(),
        password: z.string().min(8).max(72).optional(),
      }),
    )
    .min(1)
    .max(200),
});

type Status = 'created' | 'added' | 'updated' | 'failed';

/** 12 characters without look-alikes (0/O, 1/l/I), easy to read out at a briefing. */
function generatePassword(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

/** email -> user id of every existing auth user, loaded only when a row hits an existing email. */
let usersByEmail: Map<string, string> | null = null;
async function existingUserId(email: string): Promise<string | null> {
  if (!usersByEmail) {
    usersByEmail = new Map();
    for (let page = 1; ; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      for (const u of data.users) if (u.email) usersByEmail.set(u.email.toLowerCase(), u.id);
      if (data.users.length < 1000) break;
    }
  }
  return usersByEmail.get(email) ?? null;
}

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  usersByEmail = null;
  try {
    const userId = await callerId(req);
    if (!userId) return json({ error: 'Please sign in first.' }, 401);
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return json({ error: `${issue?.path.join('.') ?? ''}: ${issue?.message ?? 'Invalid input'}`, code: 'invalid_input' }, 400);
    }
    const { event_id, accounts } = parsed.data;
    if ((await roleIn(event_id, userId)) !== 'organizer') return json({ error: 'Only organizers can create accounts.' }, 403);

    const { data: teams, error: teamsError } = await admin.from('teams').select('id').eq('event_id', event_id);
    if (teamsError) throw teamsError;
    const teamIds = new Set((teams ?? []).map((t) => t.id as string));

    const results = [];
    for (const row of accounts) {
      const team_id = row.role === 'organizer' ? null : (row.team_id ?? null);
      const base = { email: row.email, display_name: row.display_name, role: row.role, team_id };
      const fail = (error: string, user_id: string | null = null) => ({ ...base, status: 'failed' as Status, user_id, password: null, error });
      try {
        if (team_id && !teamIds.has(team_id)) {
          results.push(fail('Unknown team.'));
          continue;
        }

        let id: string | null = null;
        let password: string | null = null;
        const wanted = row.password ?? generatePassword();
        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email: row.email,
          password: wanted,
          email_confirm: true,
          user_metadata: { display_name: row.display_name, ...(row.phone ? { phone: row.phone } : {}) },
        });
        if (created?.user) {
          id = created.user.id;
          password = wanted;
        } else if (createError && (createError.code === 'email_exists' || /already/i.test(createError.message))) {
          id = await existingUserId(row.email);
        } else {
          results.push(fail(createError?.message ?? 'Could not create the account.'));
          continue;
        }
        if (!id) {
          results.push(fail('Could not find the existing account.'));
          continue;
        }
        if (id === userId) {
          results.push(fail("You can't change your own role here.", id));
          continue;
        }

        const { data: before } = await admin.from('event_members').select('user_id').eq('event_id', event_id).eq('user_id', id).maybeSingle();
        const { error: memberError } = await admin
          .from('event_members')
          .upsert({ event_id, user_id: id, role: row.role, team_id }, { onConflict: 'event_id,user_id' });
        if (memberError) {
          results.push(fail(memberError.message, id));
          continue;
        }
        const status: Status = password ? 'created' : before ? 'updated' : 'added';
        results.push({ ...base, status, user_id: id, password, error: null });
      } catch (e) {
        results.push(fail(e instanceof Error ? e.message : 'Could not create the account.'));
      }
    }
    return json({ results });
  } catch (e) {
    console.error('create-accounts', e);
    return json({ error: e instanceof Error ? e.message : 'Could not create the accounts.' }, 500);
  }
});
