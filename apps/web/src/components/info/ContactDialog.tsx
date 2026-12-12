'use client';
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { contactInputSchema, INFO_AUDIENCES, type Contact, type ContactInput, type InfoAudience } from '@redirect/shared';
import { fieldErrors } from '@/lib/crud';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Input } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { AUDIENCE_LABEL } from './InfoPageDialog';

/** Create or edit an emergency / useful contact. */
export function ContactDialog({
  open,
  eventId,
  contact,
  saving,
  onSave,
  onDelete,
  onClose,
}: {
  open: boolean;
  eventId: string;
  contact: Contact | null;
  saving: boolean;
  onSave: (input: ContactInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [aud, setAud] = useState<InfoAudience>('crew');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setName(contact?.name ?? '');
    setRole(contact?.role_label ?? '');
    setPhone(contact?.phone ?? '');
    setAud(contact?.audience ?? 'crew');
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, contact?.id]);

  function submit() {
    const input: ContactInput = { ...(contact ? { id: contact.id } : {}), event_id: eventId, name, role_label: role, phone, audience: aud };
    const parsed = contactInputSchema.safeParse(input);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error.issues));
    onSave(input);
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={contact ? 'Edit contact' : 'New contact'}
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
            {contact ? 'Save contact' : 'Add contact'}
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
        <Field label="Who sees it" group>
          <Segmented value={aud} onChange={setAud} options={INFO_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }))} />
        </Field>
        <Field label="Name" error={errors.name ? 'Add a name' : null}>
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Medical tent" maxLength={80} />
        </Field>
        <Field label="Role" error={errors.role_label ? 'Say what they do' : null}>
          <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. First aid, 24/7" maxLength={60} />
        </Field>
        <Field label="Phone" error={errors.phone ? 'Add a phone number' : null}>
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+40 7xx xxx xxx" maxLength={30} />
        </Field>
      </form>
    </Dialog>
  );
}
