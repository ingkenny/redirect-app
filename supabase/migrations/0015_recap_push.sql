-- send-push also announces a published recap ("Your About Last Night is ready").
-- recaps.pushed_at is set once by send-push, so publishing again never notifies twice.
alter table public.recaps add column pushed_at timestamptz;
