'use client';
import { useMemo, useState, type ChangeEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, FileUp, KeyRound, Upload, UserPlus, Users } from 'lucide-react';
import { accountInputSchema, ROLES, type AccountInput, type AccountResult, type Role } from '@redirect/shared';
import { api } from '@/lib/api';
import { ROLE_NAME } from '@/lib/alerts';
import { downloadText, membersToCsv, parseAccounts, resultsToCsv, TEMPLATE_CSV } from '@/lib/accounts-csv';
import { fieldErrors } from '@/lib/crud';
import { useEvent } from '@/lib/event-context';
import { errorMessage, type Tone } from '@/lib/format';
import { keys } from '@/lib/keys';
import { byId, useMembers, useTeams } from '@/lib/queries';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState } from '@/components/ui/States';

const ROLE_TONE: Record<Role, Tone> = { organizer: 'bad', lead: 'accent', staff: 'info', volunteer: 'ok', seller: 'warn' };
const STATUS: Record<AccountResult['status'], { label: string; tone: Tone }> = {
  created: { label: 'Created', tone: 'ok' },
  added: { label: 'Joined', tone: 'info' },
  updated: { label: 'Role updated', tone: 'accent' },
  failed: { label: 'Failed', tone: 'bad' },
};

export default function AccountsPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const teams = useTeams().data ?? [];
  const teamsById = byId(teams);
  const members = useMembers().data ?? [];

  const [role, setRole] = useState<Role>('volunteer');
  const [teamId, setTeamId] = useState('');
  const [mode, setMode] = useState<'one' | 'list'>('one');
  const [results, setResults] = useState<AccountResult[]>([]);

  const create = useMutation({
    mutationFn: (accounts: AccountInput[]) => api.admin.createAccounts(event.id, accounts),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: keys.members(event.id) });
      qc.invalidateQueries({ queryKey: keys.overview(event.id) });
      setResults((prev) => [...res, ...prev]);
      const ok = res.filter((r) => r.status !== 'failed').length;
      const failed = res.length - ok;
      if (ok) toast.success(`${ok} account${ok === 1 ? '' : 's'} ready${failed ? `, ${failed} failed` : ''}`);
      else toast.error(res[0]?.error ?? 'No account was created');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const defaults = { role, team_id: role === 'organizer' ? null : teamId || null };
  const countByRole = (r: Role) => members.filter((m) => m.membership.role === r).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Set up"
        title="Accounts"
        subtitle="Create sign-in accounts for every role. People log in with email and password on the dashboard or the crew app, no invite code needed."
        actions={
          <Button disabled={!members.length} onClick={() => downloadText(`crew-${event.slug}.csv`, membersToCsv(members, teams))}>
            <Download className="size-4" /> Download all ({members.length})
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={`poster-panel rounded-2xl px-4 py-3 text-left transition ${role === r ? 'ring-2 ring-neon' : 'opacity-80 hover:opacity-100'}`}
          >
            <p className="font-display text-3xl text-ink tabular-nums">{countByRole(r)}</p>
            <Badge tone={ROLE_TONE[r]}>{ROLE_NAME[r]}</Badge>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Add accounts"
          subtitle="Pick the role and team, then add one person or upload a whole list."
          icon={<UserPlus className="size-5" />}
          action={
            <Segmented
              value={mode}
              onChange={setMode}
              label="How to add"
              options={[
                { value: 'one', label: 'One person' },
                { value: 'list', label: 'Upload a list' },
              ]}
            />
          }
        />
        <div className="space-y-5 px-6 pb-6">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Role" group>
              <Segmented value={role} onChange={setRole} options={ROLES.map((r) => ({ value: r, label: ROLE_NAME[r] }))} />
            </Field>
            {role !== 'organizer' && (
              <Field label="Team" className="min-w-48">
                <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  <option value="">No team</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
          {mode === 'one' ? (
            <SingleForm saving={create.isPending} defaults={defaults} onCreate={(a) => create.mutateAsync([a])} />
          ) : (
            <ListUpload saving={create.isPending} defaults={defaults} teams={teams} onCreate={(list) => create.mutateAsync(list)} />
          )}
        </div>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader
            title="Created this session"
            subtitle="Passwords are shown only here and only once. Download them before leaving the page."
            icon={<KeyRound className="size-5" />}
            action={
              <div className="flex gap-2">
                <Button size="sm" onClick={() => downloadText(`accounts-${event.slug}.csv`, resultsToCsv(results, teams))}>
                  <Download className="size-3.5" /> Download CSV
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setResults([])}>
                  Clear
                </Button>
              </div>
            }
          />
          <div className="overflow-x-auto px-6 pb-6">
            <table className="w-full text-sm">
              <thead className="text-left text-xs tracking-wider text-dim uppercase">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Team</th>
                  <th className="py-2 pr-4">Password</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => {
                  const team = r.team_id ? teamsById.get(r.team_id) : undefined;
                  return (
                    <tr key={`${r.email}-${i}`} className="border-t border-line/50">
                      <td className="py-2 pr-4 text-ink">{r.display_name}</td>
                      <td className="py-2 pr-4 text-muted">{r.email}</td>
                      <td className="py-2 pr-4">
                        <Badge tone={ROLE_TONE[r.role]}>{ROLE_NAME[r.role]}</Badge>
                      </td>
                      <td className="py-2 pr-4 text-muted">
                        {team ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Dot color={team.color} /> {team.name}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 pr-4 font-mono text-ink">{r.password ?? <span className="text-dim">unchanged</span>}</td>
                      <td className="py-2">
                        <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
                        {r.error && <p className="mt-1 text-xs text-bad">{r.error}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title={`${ROLE_NAME[role]} accounts`} subtitle="Everyone in this event with the selected role." icon={<Users className="size-5" />} />
        <div className="px-6 pb-6">
          {(() => {
            const list = members.filter((m) => m.membership.role === role);
            if (!list.length) return <EmptyState title={`No ${ROLE_NAME[role].toLowerCase()} accounts yet`}>Add one above.</EmptyState>;
            return (
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((m) => {
                  const team = m.membership.team_id ? teamsById.get(m.membership.team_id) : undefined;
                  return (
                    <li key={m.profile.id} className="flex items-center justify-between gap-2 rounded-xl bg-night/60 px-3 py-2">
                      <span className="truncate text-ink">{m.profile.display_name}</span>
                      {team && (
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted">
                          <Dot color={team.color} /> {team.name}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            );
          })()}
        </div>
      </Card>
    </div>
  );
}

type Defaults = { role: Role; team_id: string | null };

function SingleForm({ saving, defaults, onCreate }: { saving: boolean; defaults: Defaults; onCreate: (a: AccountInput) => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit() {
    const account: AccountInput = {
      display_name: name,
      email,
      phone: phone.trim() || null,
      ...defaults,
      ...(password ? { password } : {}),
    };
    const parsed = accountInputSchema.safeParse(account);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    setErrors({});
    const res = (await onCreate(account).catch(() => null)) as AccountResult[] | null;
    if (res?.[0] && res[0].status !== 'failed') {
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
    }
  }

  return (
    <form
      className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Field label="Name" error={errors.display_name ? 'Add a name' : null}>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ana Popescu" />
      </Field>
      <Field label="Email" error={errors.email ? 'Use a valid email' : null}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ana@example.com" />
      </Field>
      <Field label="Phone" hint="Optional.">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+40…" />
      </Field>
      <Field label="Password" hint="Empty = we generate one." error={errors.password ? 'At least 8 characters' : null}>
        <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Generate for me" className="font-mono" />
      </Field>
      <div className="md:col-span-2 xl:col-span-4">
        <Button type="submit" variant="primary" loading={saving}>
          <UserPlus className="size-4" /> Create {ROLE_NAME[defaults.role].toLowerCase()} account
        </Button>
      </div>
    </form>
  );
}

function ListUpload({
  saving,
  defaults,
  teams,
  onCreate,
}: {
  saving: boolean;
  defaults: Defaults;
  teams: Parameters<typeof parseAccounts>[2];
  onCreate: (list: AccountInput[]) => Promise<unknown>;
}) {
  const [text, setText] = useState('');
  const drafts = useMemo(() => parseAccounts(text, defaults, teams), [text, defaults.role, defaults.team_id, teams]); // eslint-disable-line react-hooks/exhaustive-deps
  const valid = drafts.filter((d) => !d.errors.length);
  const invalid = drafts.length - valid.length;

  async function readFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setText(await file.text());
  }

  async function submit() {
    const res = await onCreate(valid.map((d) => d.account)).catch(() => null);
    if (res) setText('');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-ink transition hover:border-neon">
          <FileUp className="size-4" /> Choose CSV file
          <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={readFile} />
        </label>
        <Button size="sm" variant="ghost" onClick={() => downloadText('accounts-template.csv', TEMPLATE_CSV)}>
          <Download className="size-3.5" /> Template
        </Button>
      </div>
      <Field
        label="Or paste the list"
        hint={
          <>
            One person per line: <code className="text-muted">name, email, phone</code>. Or a header row with any of{' '}
            <code className="text-muted">name, email, phone, role, team, password</code>; role and team columns override the picks above.
          </>
        }
      >
        <Textarea
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'Ana Popescu, ana@example.com, +40700000000\nMihai Ionescu, mihai@example.com'}
          className="font-mono"
        />
      </Field>

      {drafts.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line/60">
          <table className="w-full text-sm">
            <thead className="bg-night/60 text-left text-xs tracking-wider text-dim uppercase">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Team</th>
                <th className="px-3 py-2">Check</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.line} className={`border-t border-line/50 ${d.errors.length ? 'bg-bad/5' : ''}`}>
                  <td className="px-3 py-1.5 text-dim tabular-nums">{d.line}</td>
                  <td className="px-3 py-1.5 text-ink">{d.account.display_name}</td>
                  <td className="px-3 py-1.5 text-muted">{d.account.email}</td>
                  <td className="px-3 py-1.5">
                    <Badge tone={ROLE_TONE[d.account.role]}>{ROLE_NAME[d.account.role]}</Badge>
                  </td>
                  <td className="px-3 py-1.5 text-muted">{teams.find((t) => t.id === d.account.team_id)?.name ?? '—'}</td>
                  <td className="px-3 py-1.5">
                    {d.errors.length ? <span className="text-xs text-bad">{d.errors.join(' · ')}</span> : <span className="text-xs text-ok">OK</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" loading={saving} disabled={!valid.length || valid.length > 200} onClick={() => void submit()}>
          <Upload className="size-4" /> Create {valid.length} account{valid.length === 1 ? '' : 's'}
        </Button>
        {invalid > 0 && <span className="text-sm text-warn">{invalid} line{invalid === 1 ? '' : 's'} with problems will be skipped.</span>}
        {valid.length > 200 && <span className="text-sm text-bad">At most 200 per upload, split the list.</span>}
      </div>
    </div>
  );
}
