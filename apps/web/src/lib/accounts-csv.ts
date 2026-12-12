import { accountInputSchema, ROLES, type AccountInput, type AccountResult, type CrewMember, type Role, type Team } from '@redirect/shared';
import { ROLE_NAME } from './alerts';

/** One line of an uploaded list, ready to send (when `errors` is empty). */
export interface AccountDraft {
  line: number;
  account: AccountInput;
  errors: string[];
}

export const TEMPLATE_CSV = 'name,email,phone,role,team,password\nAna Popescu,ana@example.com,+40700000000,volunteer,Entrance,\n';

/** Minimal CSV: commas or semicolons (Excel in Romanian locale), "quoted, fields" and "" escapes. */
export function parseCsv(text: string): string[][] {
  // Files saved by Excel (and our own downloads) start with a byte order mark.
  text = text.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  row.push(cell.trim());
  rows.push(row);
  return rows.filter((r) => r.some((c) => c !== ''));
}

const COLUMN_ALIASES: Record<string, keyof AccountInput> = {
  name: 'display_name',
  'full name': 'display_name',
  display_name: 'display_name',
  nume: 'display_name',
  email: 'email',
  'e-mail': 'email',
  mail: 'email',
  phone: 'phone',
  telefon: 'phone',
  role: 'role',
  rol: 'role',
  team: 'team_id',
  team_id: 'team_id',
  echipa: 'team_id',
  echipă: 'team_id',
  password: 'password',
  parola: 'password',
  parolă: 'password',
};

const ROLE_ALIASES: Record<string, Role> = {
  organizator: 'organizer',
  lider: 'lead',
  'team lead': 'lead',
  'sef echipa': 'lead',
  'șef echipă': 'lead',
  voluntar: 'volunteer',
  vanzator: 'seller',
  vânzător: 'seller',
};

function toRole(value: string): Role | null {
  const v = value.trim().toLowerCase();
  if (!v) return null;
  const direct = ROLES.find((r) => r === v || ROLE_NAME[r].toLowerCase() === v);
  return direct ?? ROLE_ALIASES[v] ?? null;
}

/**
 * Turns pasted / uploaded text into drafts. With a header row (any column called email) columns
 * go by name; without one the order is name, email, phone. Role and team columns override the
 * defaults picked on screen.
 */
export function parseAccounts(text: string, defaults: { role: Role; team_id: string | null }, teams: Team[]): AccountDraft[] {
  const rows = parseCsv(text);
  if (!rows.length) return [];
  const header = rows[0].map((c) => COLUMN_ALIASES[c.toLowerCase()]);
  const hasHeader = header.includes('email');
  const columns: (keyof AccountInput | undefined)[] = hasHeader ? header : ['display_name', 'email', 'phone'];
  const seen = new Set<string>();

  return rows.slice(hasHeader ? 1 : 0).map((cells, i) => {
    const line = i + (hasHeader ? 2 : 1);
    const get = (key: keyof AccountInput) => {
      const idx = columns.indexOf(key);
      // ="+40…" is how our exports keep phone numbers as text in Excel.
      return idx >= 0 ? (cells[idx] ?? '').trim().replace(/^="(.*)"$/, '$1') : '';
    };
    const errors: string[] = [];

    const roleText = get('role');
    const role = roleText ? toRole(roleText) : defaults.role;
    if (!role) errors.push(`Unknown role "${roleText}"`);

    const teamText = get('team_id');
    let team_id = defaults.team_id;
    if (teamText) {
      const team = teams.find((t) => t.id === teamText || t.name.toLowerCase() === teamText.toLowerCase());
      if (team) team_id = team.id;
      else errors.push(`Unknown team "${teamText}"`);
    }

    const email = get('email').toLowerCase();
    const account: AccountInput = {
      email,
      display_name: get('display_name') || email.split('@')[0] || '',
      role: role ?? defaults.role,
      team_id: role === 'organizer' ? null : team_id,
      phone: get('phone') || null,
      ...(get('password') ? { password: get('password') } : {}),
    };
    const parsed = accountInputSchema.safeParse(account);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? '');
        errors.push(field === 'email' ? 'Invalid email' : field === 'password' ? 'Password needs 8+ characters' : field === 'display_name' ? 'Missing name' : issue.message);
      }
    }
    if (email && seen.has(email)) errors.push('Duplicate email in the list');
    seen.add(email);
    return { line, account, errors };
  });
}

/** Excel would turn +40700000001 into 4.07E+10; ="…" makes it keep the text as is. */
const excelText = (v: string | null) => (v ? `="${v}"` : '');

const csvCell = (v: string) => (/[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** The results as CSV, to hand out the passwords (they are not shown again). */
export function resultsToCsv(results: AccountResult[], teams: Team[]): string {
  const teamName = (id: string | null) => teams.find((t) => t.id === id)?.name ?? '';
  const lines = results.map((r) =>
    [r.display_name, r.email, ROLE_NAME[r.role], teamName(r.team_id), r.password ?? '', r.status, r.error ?? ''].map(csvCell).join(','),
  );
  return ['name,email,role,team,password,status,note', ...lines].join('\n') + '\n';
}

/** Everyone in the event with their role and team, sorted by role then name. */
export function membersToCsv(members: CrewMember[], teams: Team[]): string {
  const teamName = (id: string | null) => teams.find((t) => t.id === id)?.name ?? '';
  const lines = [...members]
    .sort((a, b) => ROLES.indexOf(a.membership.role) - ROLES.indexOf(b.membership.role) || a.profile.display_name.localeCompare(b.profile.display_name))
    .map((m) => [m.profile.display_name, ROLE_NAME[m.membership.role], teamName(m.membership.team_id), excelText(m.profile.phone)].map(csvCell).join(','));
  return ['name,role,team,phone', ...lines].join('\n') + '\n';
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
