// Query keys shared by the session layer (used by both crew and fan sides).
// Crew feature keys live next to their hooks and start with 'crew'.
export const sessionKeys = {
  event: (slug: string) => ['session', 'event', slug] as const,
  membership: (eventId: string, userId: string) => ['session', 'membership', eventId, userId] as const,
};
