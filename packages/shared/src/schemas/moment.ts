import { z } from 'zod';

/** Metadata of an uploaded recap photo. The file is passed separately. */
export const momentInputSchema = z.object({
  performance_id: z.string().nullable().optional(),
  caption: z.string().max(200).nullable().optional(),
  taken_at: z.iso.datetime({ offset: true }),
  is_highlight: z.boolean().default(false),
  sort: z.number().int().default(0),
});
export type MomentInput = z.input<typeof momentInputSchema>;

/** Only the fields sent change (no defaults here, so a caption edit keeps is_highlight and sort). */
export const momentUpdateSchema = z.object({
  performance_id: z.string().nullable().optional(),
  caption: z.string().max(200).nullable().optional(),
  taken_at: z.iso.datetime({ offset: true }).optional(),
  is_highlight: z.boolean().optional(),
  sort: z.number().int().optional(),
});
export type MomentUpdate = z.input<typeof momentUpdateSchema>;

/** Shape the AI recap writer must return. */
export const recapDraftSchema = z.object({
  title: z.string().min(1).max(80),
  slides: z.array(z.object({ moment_id: z.string(), caption: z.string().max(160) })),
});

/** Recap day, `YYYY-MM-DD` (same as `dayKey`). */
export const recapDaySchema = z.iso.date();

export const recapUpdateSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  slides: z.array(z.object({ moment_id: z.string(), ai_caption: z.string().max(160) })).optional(),
});
export type RecapUpdate = z.input<typeof recapUpdateSchema>;
