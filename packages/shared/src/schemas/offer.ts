import { z } from 'zod';

const iso = z.iso.datetime({ offset: true });

/** offers.upsertOffer: without an id it creates, with one it updates. */
export const offerInputSchema = z
  .object({
    id: z.string().optional(),
    event_id: z.string(),
    activation_id: z.string(),
    title: z.string().trim().min(1).max(80),
    description: z.string().max(500).nullable().optional(),
    value_label: z.string().trim().min(1).max(20),
    image_path: z.string().nullable().optional(),
    starts_at: iso,
    ends_at: iso,
    max_claims: z.number().int().positive().nullable().optional(),
    is_active: z.boolean().default(true),
  })
  .refine((o) => Date.parse(o.ends_at) > Date.parse(o.starts_at), { message: 'Ends before it starts', path: ['ends_at'] });
export type OfferInput = z.input<typeof offerInputSchema>;

/** A coupon code typed by the seller: trimmed and upper-cased, 6 characters. */
export const offerCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/, 'The code has 6 letters or digits');
