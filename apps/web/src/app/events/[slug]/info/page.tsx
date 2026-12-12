'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, BookOpen, Pencil, Phone, Plus } from 'lucide-react';
import { INFO_AUDIENCES, type Contact, type InfoAudience, type InfoPage } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useContacts, useInfoPages } from '@/lib/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';
import { ContactDialog } from '@/components/info/ContactDialog';
import { AUDIENCE_LABEL, InfoPageDialog } from '@/components/info/InfoPageDialog';

/** First words of a markdown body, without the markup. */
function preview(md: string): string {
  return md.replace(/[#*_>`~-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
}

export default function InfoPageAdmin() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const pagesQ = useInfoPages();
  const contactsQ = useContacts();
  const [audience, setAudience] = useState<InfoAudience>('crew');
  const [editingPage, setEditingPage] = useState<InfoPage | 'new' | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | 'new' | null>(null);
  const [deleting, setDeleting] = useState<{ kind: 'page'; item: InfoPage } | { kind: 'contact'; item: Contact } | null>(null);

  const pageCrud = useCrud(api.admin.infoPages, keys.infoPages(event.id), {
    saved: (p, input) => (input.id ? `Saved “${p.title}”` : `“${p.title}” published to ${p.audience === 'crew' ? 'the crew' : 'everyone'}`),
    removed: 'Page deleted',
    onSaved: () => setEditingPage(null),
    onRemoved: () => {
      setDeleting(null);
      setEditingPage(null);
    },
  });
  const contactCrud = useCrud(api.admin.contacts, keys.contacts(event.id), {
    saved: (c, input) => (input.id ? `Saved ${c.name}` : `${c.name} added`),
    removed: 'Contact deleted',
    onSaved: () => setEditingContact(null),
    onRemoved: () => {
      setDeleting(null);
      setEditingContact(null);
    },
  });

  const pages = (pagesQ.data ?? []).filter((p) => p.audience === audience).sort((a, b) => a.sort - b.sort || a.title.localeCompare(b.title));
  const contacts = [...(contactsQ.data ?? [])].sort((a, b) => a.audience.localeCompare(b.audience) || a.name.localeCompare(b.name));

  // Swap two neighbours; renumber the list 10, 20, 30... so equal sorts never block a move.
  const move = useMutation({
    mutationFn: async ({ index, dir }: { index: number; dir: -1 | 1 }) => {
      const order = [...pages];
      [order[index], order[index + dir]] = [order[index + dir]!, order[index]!];
      const changed = order.map((p, i) => ({ p, sort: (i + 1) * 10 })).filter(({ p, sort }) => p.sort !== sort);
      for (const { p, sort } of changed) {
        await api.admin.infoPages.upsert({ id: p.id, event_id: p.event_id, audience: p.audience, title: p.title, body_md: p.body_md, sort });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.infoPages(event.id) }),
    onError: (e) => {
      toast.error(errorMessage(e));
      qc.invalidateQueries({ queryKey: keys.infoPages(event.id) });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fans & crew"
        title="Info"
        subtitle="Rules, FAQ, radio channels and who to call. The apps keep a copy offline, and the AI assistant answers from it."
      />

      <div className="grid items-start gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Pages"
            subtitle={`${pages.length} for ${audience === 'crew' ? 'the crew' : 'everyone'} · in this order in the app`}
            icon={<BookOpen className="size-4" />}
            action={
              <div className="flex items-center gap-2">
                <Segmented size="sm" value={audience} onChange={setAudience} options={INFO_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))} />
                <Button size="sm" variant="primary" onClick={() => setEditingPage('new')}>
                  <Plus className="size-3.5" /> Page
                </Button>
              </div>
            }
          />
          <QueryState query={pagesQ} loadingLabel="Loading pages…">
            {() =>
              pages.length ? (
                <ol className="space-y-2 px-4 pb-5">
                  {pages.map((p, i) => (
                    <li key={p.id} className="flex items-start gap-3 rounded-2xl border border-line/50 bg-night/50 px-4 py-3">
                      <span className="font-display mt-0.5 w-6 text-2xl text-neon tabular-nums">{i + 1}</span>
                      <button type="button" onClick={() => setEditingPage(p)} className="min-w-0 flex-1 text-left">
                        <p className="font-semibold text-ink hover:text-neon">{p.title}</p>
                        <p className="line-clamp-2 text-xs text-dim">{preview(p.body_md) || 'Empty page'}</p>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0 || move.isPending} onClick={() => move.mutate({ index: i, dir: -1 })}>
                          <ArrowUp className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Move down"
                          disabled={i === pages.length - 1 || move.isPending}
                          onClick={() => move.mutate({ index: i, dir: 1 })}
                        >
                          <ArrowDown className="size-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" aria-label={`Edit ${p.title}`} onClick={() => setEditingPage(p)}>
                          <Pencil className="size-3.5" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState title="No pages yet" icon={<BookOpen className="size-7" />}>
                  {audience === 'crew' ? 'Add rules, radio channels or a briefing for the crew.' : 'Add FAQ, transport or house rules for festival-goers.'}
                </EmptyState>
              )
            }
          </QueryState>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Contacts"
            subtitle="Tap to call in the apps"
            icon={<Phone className="size-4" />}
            action={
              <Button size="sm" variant="primary" onClick={() => setEditingContact('new')}>
                <Plus className="size-3.5" /> Contact
              </Button>
            }
          />
          <QueryState query={contactsQ} loadingLabel="Loading contacts…">
            {() =>
              contacts.length ? (
                <ul className="px-3 pb-4">
                  {contacts.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => setEditingContact(c)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-raised/70">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-neon/15 text-neon">
                          <Phone className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{c.name}</span>
                          <span className="block truncate text-xs text-dim">
                            {c.role_label} · <span className="font-mono">{c.phone}</span>
                          </span>
                        </span>
                        <Badge tone={c.audience === 'public' ? 'info' : 'accent'}>{AUDIENCE_LABEL[c.audience]}</Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No contacts yet" icon={<Phone className="size-7" />}>
                  Add the medical tent, security and the info point.
                </EmptyState>
              )
            }
          </QueryState>
        </Card>
      </div>

      <InfoPageDialog
        open={editingPage !== null}
        eventId={event.id}
        page={editingPage === 'new' ? null : editingPage}
        audience={audience}
        nextSort={(pages.at(-1)?.sort ?? 0) + 10}
        saving={pageCrud.save.isPending}
        onSave={(input) => pageCrud.save.mutate(input)}
        onDelete={editingPage && editingPage !== 'new' ? () => setDeleting({ kind: 'page', item: editingPage }) : undefined}
        onClose={() => setEditingPage(null)}
      />
      <ContactDialog
        open={editingContact !== null}
        eventId={event.id}
        contact={editingContact === 'new' ? null : editingContact}
        saving={contactCrud.save.isPending}
        onSave={(input) => contactCrud.save.mutate(input)}
        onDelete={editingContact && editingContact !== 'new' ? () => setDeleting({ kind: 'contact', item: editingContact }) : undefined}
        onClose={() => setEditingContact(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={deleting?.kind === 'contact' ? 'Delete contact?' : 'Delete page?'}
        description={deleting ? `${deleting.kind === 'contact' ? deleting.item.name : `“${deleting.item.title}”`} disappears from the apps.` : undefined}
        loading={pageCrud.remove.isPending || contactCrud.remove.isPending}
        onConfirm={() => deleting && (deleting.kind === 'page' ? pageCrud.remove.mutate(deleting.item.id) : contactCrud.remove.mutate(deleting.item.id))}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
