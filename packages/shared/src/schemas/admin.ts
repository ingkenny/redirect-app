// Inputs for the organizer CRUD screens that have no dedicated schema file.
import { z } from 'zod';
import { INFO_AUDIENCES, PERFORMANCE_STATUSES, QUEUE_LEVELS, ROLES } from '../types/enums';

const iso = z.iso.datetime({ offset: true });

export const teamInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  name: z.string().trim().min(1).max(60),
  color: z.string().default('#6A2BD9'),
  lead_id: z.string().nullable().optional(),
});
export type TeamInput = z.input<typeof teamInputSchema>;

export const inviteCodeInputSchema = z.object({
  /** Leave empty to generate one like ECHO-7K2Q. */
  code: z.string().trim().toUpperCase().min(4).max(20).optional(),
  event_id: z.string(),
  role: z.enum(ROLES),
  team_id: z.string().nullable().optional(),
  max_uses: z.number().int().positive().nullable().optional(),
});
export type InviteCodeInput = z.input<typeof inviteCodeInputSchema>;

export const artistInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  name: z.string().trim().min(1).max(80),
  genre: z.string().max(60).nullable().optional(),
  image_url: z.string().nullable().optional(),
  bio: z.string().max(1000).nullable().optional(),
  spotify_url: z.string().url().nullable().optional(),
  youtube_url: z.string().url().nullable().optional(),
});
export type ArtistInput = z.input<typeof artistInputSchema>;

export const performanceInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  artist_id: z.string(),
  stage_poi_id: z.string(),
  starts_at: iso,
  ends_at: iso,
  status: z.enum(PERFORMANCE_STATUSES).default('scheduled'),
  delay_min: z.number().int().min(0).default(0),
});
export type PerformanceInput = z.input<typeof performanceInputSchema>;

export const performanceStatusInputSchema = z.object({
  status: z.enum(PERFORMANCE_STATUSES),
  delay_min: z.number().int().min(0).max(240).optional(),
});
export type PerformanceStatusInput = z.input<typeof performanceStatusInputSchema>;

export const activationInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  brand: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(80),
  description: z.string().max(1000).nullable().optional(),
  poi_id: z.string().nullable().optional(),
  starts_at: iso,
  ends_at: iso,
  queue_level: z.enum(QUEUE_LEVELS).default('low'),
  image_url: z.string().nullable().optional(),
  /** A member with the 'seller' role who runs the stand. */
  seller_id: z.string().nullable().optional(),
});
export type ActivationInput = z.input<typeof activationInputSchema>;

export const infoPageInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  audience: z.enum(INFO_AUDIENCES),
  title: z.string().trim().min(1).max(80),
  body_md: z.string().max(10000),
  sort: z.number().int().default(0),
});
export type InfoPageInput = z.input<typeof infoPageInputSchema>;

export const contactInputSchema = z.object({
  id: z.string().optional(),
  event_id: z.string(),
  name: z.string().trim().min(1).max(80),
  role_label: z.string().trim().min(1).max(60),
  phone: z.string().trim().min(3).max(30),
  audience: z.enum(INFO_AUDIENCES),
});
export type ContactInput = z.input<typeof contactInputSchema>;

/** One sign-in account the organizer creates for the crew (admin.createAccounts). */
export const accountInputSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  display_name: z.string().trim().min(1).max(80),
  role: z.enum(ROLES),
  /** Organizers belong to no team; it is ignored for them. */
  team_id: z.string().nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  /** Leave empty to generate one. Ignored for people who already have an account. */
  password: z.string().min(8).max(72).optional(),
});
export type AccountInput = z.input<typeof accountInputSchema>;

export const ACCOUNTS_PER_BATCH = 200;
export const createAccountsInputSchema = z.object({
  event_id: z.string(),
  accounts: z.array(accountInputSchema).min(1).max(ACCOUNTS_PER_BATCH),
});
