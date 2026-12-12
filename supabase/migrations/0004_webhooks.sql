-- Intentionally empty for now.
-- The AI triage (triage-incident) and push notifications (send-push) are called from the api layer
-- in packages/shared right after the insert, which is simpler and easier to debug during the hackathon.
-- If time allows, database webhooks (pg_net) can replace those calls here.
select 1;
