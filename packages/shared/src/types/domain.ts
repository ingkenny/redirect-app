// Domain types. Field names are snake_case and match the database columns,
// so rows from Supabase can be returned as-is.
// Timestamps are ISO 8601 strings; `day` fields are 'YYYY-MM-DD'.
// Map coordinates (x, y) are relative to the venue map image: 0..1, origin top-left.

import type {
  AlertPriority,
  CleanupKind,
  CleanupStatus,
  DepartureStatus,
  EventPhase,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  InfoAudience,
  PerformanceStatus,
  PoiKind,
  QueueLevel,
  RecapStatus,
  Role,
  TaskPriority,
  TaskStatus,
  ZoneKind,
} from './enums';

export type Unsubscribe = () => void;

export interface Point {
  x: number;
  y: number;
}

// ---------- Auth, event, people ----------

export interface AuthUser {
  id: string;
  email: string | null;
  /** true for festival-goers signed in with signInAnonymously */
  is_anonymous: boolean;
}

export interface Event {
  id: string;
  slug: string;
  name: string;
  starts_at: string;
  ends_at: string;
  /** Path inside the `venue-maps` storage bucket; use events.getVenueMapUrl for a URL. */
  venue_map_path: string | null;
  timezone: string;
  phase: EventPhase;
}

export interface Profile {
  id: string;
  display_name: string;
  phone: string | null;
  push_token: string | null;
}

/** A crew member's role in one event. Festival-goers have no membership. */
export interface Membership {
  event_id: string;
  user_id: string;
  role: Role;
  team_id: string | null;
}

export interface InviteCode {
  code: string;
  event_id: string;
  role: Role;
  team_id: string | null;
  max_uses: number | null;
  used_count: number;
}

/**
 * What admin.createAccounts did with one row.
 * created: new account, `password` is set (shown once). added: the email already had an account,
 * it now joins this event. updated: already in this event, role and team changed. failed: see `error`.
 */
export interface AccountResult {
  email: string;
  display_name: string;
  role: Role;
  team_id: string | null;
  status: 'created' | 'added' | 'updated' | 'failed';
  user_id: string | null;
  password: string | null;
  error: string | null;
}

export interface Team {
  id: string;
  event_id: string;
  name: string;
  color: string;
  lead_id: string | null;
}

// ---------- Map ----------

export interface Zone {
  id: string;
  event_id: string;
  name: string;
  kind: ZoneKind;
  polygon: Point[];
  color: string;
  /** Relative size, used by the AI cleanup plan. */
  area_weight: number;
}

/** A shuttle bus line between the festival and a town. `stops` in driving order, festival first. */
export interface ShuttleLine {
  id: string;
  event_id: string;
  name: string;
  color: string;
  stops: string[];
}

/** One bus leaving `stop_name` at `scheduled_at` (+ delay_min). */
export interface ShuttleDeparture {
  id: string;
  line_id: string;
  stop_name: string;
  scheduled_at: string;
  delay_min: number;
  status: DepartureStatus;
}

/** How crowded a zone is right now. One per zone. */
export interface ZoneCrowd {
  zone_id: string;
  level: QueueLevel;
  updated_at: string;
}

export interface Poi {
  id: string;
  event_id: string;
  name: string;
  kind: PoiKind;
  description: string | null;
  x: number;
  y: number;
  zone_id: string | null;
  /** false for crew-only points such as posts */
  is_public: boolean;
}

// ---------- Exits ----------

export interface GateStatus {
  /** The exit poi (kind 'exit'). */
  poi_id: string;
  is_open: boolean;
  queue_level: QueueLevel;
  wait_min: number;
  updated_by: string | null;
  updated_at: string;
}

export interface ExitWithStatus {
  poi: Poi;
  gate: GateStatus;
}

// ---------- Crew ----------

export interface Shift {
  id: string;
  event_id: string;
  team_id: string;
  post_poi_id: string | null;
  title: string;
  starts_at: string;
  ends_at: string;
}

export interface ShiftAssignment {
  shift_id: string;
  user_id: string;
  checked_in_at: string | null;
  checked_out_at: string | null;
}

export interface Task {
  id: string;
  event_id: string;
  shift_id: string | null;
  team_id: string | null;
  assignee_id: string | null;
  title: string;
  description: string | null;
  poi_id: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_at: string | null;
}

export type PersonContact = Pick<Profile, 'id' | 'display_name' | 'phone'>;

/** Everything the crew "Now" screen needs in one call. */
export interface CurrentShift {
  shift: Shift;
  assignment: ShiftAssignment;
  post: Poi | null;
  team: Team;
  lead: PersonContact | null;
}

export interface TeamMemberStatus {
  profile: PersonContact;
  role: Role;
  current_shift: Shift | null;
  checked_in: boolean;
  open_tasks: number;
}

export interface TeamStatus {
  team: Team;
  members: TeamMemberStatus[];
}

export interface ShiftRecap {
  hours_worked: number;
  tasks_closed: number;
  incidents_reported: number;
  /** Name of the cleanup zone the person finished, if any. */
  zone_cleaned: string | null;
  thank_you_note: string;
}

// ---------- Incidents and alerts ----------

export interface AiSuggestion {
  severity: IncidentSeverity;
  category: IncidentCategory;
  team_id: string | null;
  reasoning: string;
}

export interface Incident {
  id: string;
  event_id: string;
  reporter_id: string;
  category: IncidentCategory;
  description: string;
  photo_path: string | null;
  /** Computed by the api (signed URL), not a column. */
  photo_url: string | null;
  x: number | null;
  y: number | null;
  /** null until someone (or the AI triage, once accepted) sets it */
  severity: IncidentSeverity | null;
  status: IncidentStatus;
  assigned_team_id: string | null;
  ai_suggestion: AiSuggestion | null;
  created_at: string;
}

/** Empty audience fields mean "no restriction on that dimension". */
export interface AlertAudience {
  roles?: Role[];
  team_ids?: string[];
  zone_ids?: string[];
  is_public?: boolean;
}

export interface Alert {
  id: string;
  event_id: string;
  author_id: string | null;
  title: string;
  body: string;
  priority: AlertPriority;
  audience: AlertAudience;
  created_at: string;
}

// ---------- Line-up and activations ----------

export interface Artist {
  id: string;
  event_id: string;
  name: string;
  genre: string | null;
  image_url: string | null;
  bio: string | null;
  /** Official Spotify artist page; null = fall back to a search link. */
  spotify_url: string | null;
  /** Official YouTube channel; null = fall back to a search link. */
  youtube_url: string | null;
}

export interface Performance {
  id: string;
  event_id: string;
  artist_id: string;
  stage_poi_id: string;
  starts_at: string;
  ends_at: string;
  status: PerformanceStatus;
  delay_min: number;
}

export interface Activation {
  id: string;
  event_id: string;
  brand: string;
  title: string;
  description: string | null;
  poi_id: string | null;
  starts_at: string;
  ends_at: string;
  queue_level: QueueLevel;
  image_url: string | null;
  /** The seller who runs this stand (role 'seller'), or null. */
  seller_id: string | null;
}

// ---------- Offers (merchant coupons) ----------

export interface Offer {
  id: string;
  event_id: string;
  activation_id: string;
  title: string;
  description: string | null;
  /** The big text on the coupon, e.g. "-20%", "2 for 1", "FREE". */
  value_label: string;
  /** A full URL (demo placeholders) or null. */
  image_path: string | null;
  starts_at: string;
  ends_at: string;
  /** null = unlimited */
  max_claims: number | null;
  /** Fans only see active offers. */
  is_active: boolean;
}

/** A fan's activated coupon. `code` is 6 characters (A-Z, 2-9), unique in the event. */
export interface OfferClaim {
  id: string;
  offer_id: string;
  user_id: string;
  code: string;
  activated_at: string;
  /** null = activated, not used yet */
  redeemed_at: string | null;
}

/** The stand an offer belongs to, for the coupon card. */
export type OfferStand = Pick<Activation, 'id' | 'brand' | 'title' | 'poi_id'>;

/** offers.listOffers: an active offer, its stand and the signed-in user's claim (if any). */
export interface OfferWithClaim extends Offer {
  activation: OfferStand;
  my_claim: OfferClaim | null;
}

/** offers.listMyClaims: "My coupons". */
export interface MyOfferClaim extends OfferClaim {
  offer: Offer;
  activation: OfferStand;
}

/** offers.listOfferStats: one row per offer of the seller's stands (all offers for organizers). */
export interface OfferStats {
  offer: Offer;
  claimed: number;
  redeemed: number;
}

/** offers.redeemByCode: the redeemed coupon and its offer. */
export interface RedeemedOffer {
  claim: OfferClaim;
  offer: Offer;
}

/** Emitted by offers.subscribeToOffers; refetch what you show. */
export interface OfferChange {
  table: 'offers' | 'offer_claims';
  id: string;
}

export interface Favorite {
  user_id: string;
  performance_id: string;
}

// ---------- Info ----------

export interface InfoPage {
  id: string;
  event_id: string;
  audience: InfoAudience;
  title: string;
  body_md: string;
  sort: number;
}

export interface Contact {
  id: string;
  event_id: string;
  name: string;
  role_label: string;
  phone: string;
  audience: InfoAudience;
}

// ---------- Cleanup ----------

export interface ChecklistItem {
  id: string;
  label: string;
}

export interface CleanupZonePlan {
  volunteers: number;
  reasoning: string;
}

export interface CleanupZone {
  id: string;
  event_id: string;
  zone_id: string;
  /** 'setup' zones are prepared before the festival, 'cleanup' zones cleaned after it. */
  kind: CleanupKind;
  required_volunteers: number;
  checklist: ChecklistItem[];
  status: CleanupStatus;
  verified_by: string | null;
  ai_plan: CleanupZonePlan | null;
}

export interface CleanupAssignment {
  id: string;
  cleanup_zone_id: string;
  user_id: string;
  /** checklist item id -> checked */
  checklist_state: Record<string, boolean>;
  before_photo_path: string | null;
  after_photo_path: string | null;
  /** Computed by the api (signed URLs), not columns. */
  before_photo_url: string | null;
  after_photo_url: string | null;
  status: CleanupStatus;
  done_at: string | null;
}

/** What a volunteer sees on the cleanup screen. */
export interface MyCleanupAssignment {
  assignment: CleanupAssignment;
  cleanup_zone: CleanupZone;
  zone: Zone;
}

export interface CleanupZoneProgress {
  cleanup_zone: CleanupZone;
  zone: Zone;
  assignments: CleanupAssignment[];
}

export interface CleanupProgress {
  event_id: string;
  /** 0..100, share of zones that are done or verified */
  percent_done: number;
  zones: CleanupZoneProgress[];
}

/** Output of the AI cleanup planner. Volunteers add up to the available crew. */
export interface CleanupPlan {
  zones: { cleanup_zone_id: string; volunteers: number; reasoning: string }[];
}

// ---------- About Last Night ----------

export interface Moment {
  id: string;
  event_id: string;
  performance_id: string | null;
  photo_path: string;
  /** Computed by the api, not a column. */
  photo_url: string;
  caption: string | null;
  taken_at: string;
  is_highlight: boolean;
  sort: number;
  uploaded_by: string | null;
}

export interface RecapSlide {
  moment_id: string;
  ai_caption: string;
}

export interface Recap {
  id: string;
  event_id: string;
  day: string;
  title: string;
  slides: RecapSlide[];
  status: RecapStatus;
  published_at: string | null;
}

export interface RecapStats {
  favorites_seen: number;
  favorites_total: number;
  hours_at_festival: number;
  most_visited_stage: string | null;
}

// ---------- Dashboard and AI ----------

export interface LiveOverview {
  posts_total: number;
  posts_covered: number;
  crew_checked_in: number;
  crew_on_shift: number;
  open_incidents: number;
  critical_incidents: number;
  alerts_last_hour: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// ---------- Api-level helper types (not tables) ----------

/**
 * A file to upload. React Native: `{ uri, mimeType }` from expo-image-picker.
 * Web: a File / Blob from an <input type="file">.
 */
export type UploadFile = Blob | { uri: string; mimeType?: string | null };

/** An exit ranked for a festival-goer at a given spot. */
export interface RankedExit extends ExitWithStatus {
  walk_min: number;
  /** wait_min + walk_min; null when the gate is closed */
  total_min: number | null;
}

export interface ShiftBriefing {
  shift_id: string;
  text: string;
  generated_at: string;
}

/** A crew member with their profile, for pickers and team views. */
export interface CrewMember {
  membership: Membership;
  profile: PersonContact;
}

/** One slide of a published recap, with everything needed to render it. */
export interface RecapSlideDetail {
  slide: RecapSlide;
  moment: Moment;
  performance: Performance | null;
  artist: Artist | null;
  stage: Poi | null;
}

export interface PublishedRecap {
  recap: Recap;
  slides: RecapSlideDetail[];
}

/** Emitted by cleanup.subscribeToCleanup; refetch what you show. */
export interface CleanupChange {
  table: 'cleanup_zones' | 'cleanup_assignments';
  id: string;
}
