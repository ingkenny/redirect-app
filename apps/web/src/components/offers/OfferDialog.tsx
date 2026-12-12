'use client';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { offerInputSchema, type Activation, type Offer, type OfferInput } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input, Select, Textarea, Toggle } from '@/components/ui/Field';
import { CouponCard } from './CouponCard';

const HOUR = 3_600_000;
const VALUE_IDEAS = ['-20%', '2 for 1', 'FREE', '-5 lei'];

/** Create or edit a coupon for one of the seller's stands, with a live preview of the card fans see. */
export function OfferDialog({
  open,
  eventId,
  stands,
  offer,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  eventId: string;
  stands: Activation[];
  offer: Offer | null;
  saving: boolean;
  onSave: (input: OfferInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [standId, setStandId] = useState('');
  const [title, setTitle] = useState('');
  const [value, setValue] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [starts, setStarts] = useState('');
  const [ends, setEnds] = useState('');
  const [max, setMax] = useState('');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const stand = stands.find((s) => s.id === offer?.activation_id) ?? stands[0];
    const now = Date.now();
    setStandId(stand?.id ?? '');
    setTitle(offer?.title ?? '');
    setValue(offer?.value_label ?? '');
    setDescription(offer?.description ?? '');
    setImage(offer?.image_path ?? '');
    // New offers default to "from now until the stand closes" (or 4 hours).
    setStarts(toLocalInput(offer?.starts_at ?? new Date(now).toISOString()));
    setEnds(toLocalInput(offer?.ends_at ?? stand?.ends_at ?? new Date(now + 4 * HOUR).toISOString()));
    setMax(offer?.max_claims ? String(offer.max_claims) : '');
    setActive(offer?.is_active ?? true);
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, offer?.id]);

  function submit() {
    if (!starts || !ends) return setErrors({ ends_at: 'Pick when the offer starts and ends' });
    const input: OfferInput = {
      ...(offer ? { id: offer.id } : {}),
      event_id: eventId,
      activation_id: standId,
      title,
      value_label: value,
      description: description.trim() || null,
      image_path: image.trim() || null,
      starts_at: fromLocalInput(starts),
      ends_at: fromLocalInput(ends),
      max_claims: max ? Number(max) : null,
      is_active: active,
    };
    const parsed = offerInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  const standName = stands.find((s) => s.id === standId)?.brand ?? 'Your stand';
  const preview = {
    title,
    value_label: value,
    description: description || null,
    image_path: /^https?:\/\//.test(image) ? image : null,
    starts_at: starts ? fromLocalInput(starts) : new Date().toISOString(),
    ends_at: ends ? fromLocalInput(ends) : new Date().toISOString(),
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="w-full max-w-2xl"
      title={offer ? 'Edit offer' : 'New offer'}
      description="Fans see it as a coupon in the Activations tab and activate it on their phone."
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
            {offer ? 'Save offer' : 'Publish offer'}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <CouponCard offer={preview} stand={standName} />
        {stands.length > 1 && (
          <Field label="Stand" error={errors.activation_id}>
            <Select value={standId} onChange={(e) => setStandId(e.target.value)}>
              {stands.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.brand} · {s.title}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <Field label="Title" error={errors.title}>
            <Input value={title} maxLength={80} placeholder="e.g. 20% off any cocktail" onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Big text" error={errors.value_label} hint={VALUE_IDEAS.join(' · ')}>
            <Input value={value} maxLength={20} placeholder="-20%" onChange={(e) => setValue(e.target.value)} />
          </Field>
        </div>
        <Field label="Details" error={errors.description}>
          <Textarea rows={2} value={description} maxLength={500} placeholder="What it covers, one per person…" onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <Field label="Image link" hint="Optional. A full https:// link." error={errors.image_path}>
          <Input value={image} placeholder="https://…" onChange={(e) => setImage(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Starts" error={errors.starts_at}>
            <Input type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} />
          </Field>
          <Field label="Ends" error={errors.ends_at}>
            <Input type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} />
          </Field>
          <Field label="Coupons" hint="Empty = unlimited" error={errors.max_claims}>
            <Input type="number" min={1} value={max} placeholder="∞" onChange={(e) => setMax(e.target.value)} />
          </Field>
        </div>
        <Toggle checked={active} onChange={setActive} label={<span className="text-sm text-muted">Visible to fans</span>} />
      </form>
    </Dialog>
  );
}
