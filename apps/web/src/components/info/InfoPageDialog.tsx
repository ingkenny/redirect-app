'use client';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { INFO_AUDIENCES, infoPageInputSchema, type InfoAudience, type InfoPage, type InfoPageInput } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';

export const AUDIENCE_LABEL: Record<InfoAudience, string> = { crew: 'Crew only', public: 'Public' };

/** Create or edit an info page (rules, FAQ, transport...). The body is markdown, shown as text in the apps. */
export function InfoPageDialog({
  open,
  eventId,
  page,
  audience,
  nextSort,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  eventId: string;
  page: InfoPage | null;
  audience: InfoAudience;
  nextSort: number;
  saving: boolean;
  onSave: (input: InfoPageInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [aud, setAud] = useState<InfoAudience>(audience);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setTitle(page?.title ?? '');
    setBody(page?.body_md ?? '');
    setAud(page?.audience ?? audience);
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, page?.id]);

  function submit() {
    const input: InfoPageInput = { ...(page ? { id: page.id } : {}), event_id: eventId, audience: aud, title, body_md: body, sort: page?.sort ?? nextSort };
    const parsed = infoPageInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      variant="side"
      width="w-full max-w-2xl"
      title={page ? 'Edit page' : 'New info page'}
      footer={
        <>
          {onDelete && (
            <Button variant="danger" size="sm" className="mr-auto" onClick={onDelete}>
              <Trash2 className="size-3.5" /> Delete
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={saving} onClick={submit}>
            {page ? 'Save page' : 'Create page'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Who sees it" group>
          <Segmented value={aud} onChange={setAud} options={INFO_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))} />
        </Field>
        <Field label="Title" error={errors.title ? 'Give the page a title' : null}>
          <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Radio channels" maxLength={80} />
        </Field>
        <Field label="Text" hint="Markdown works: **bold**, - lists, # headings. The assistant also answers from this text." error={errors.body_md}>
          <Textarea rows={14} value={body} onChange={(e) => setBody(e.target.value)} maxLength={10000} className="font-mono text-[13px] leading-relaxed" />
        </Field>
        <p className="text-right text-xs text-dim tabular-nums">{body.length} / 10000</p>
      </div>
    </Dialog>
  );
}
