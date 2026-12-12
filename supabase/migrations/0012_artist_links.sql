-- Official Spotify / YouTube links on artists. Null = the app falls back to a search link.
alter table public.artists
  add column spotify_url text,
  add column youtube_url text;
