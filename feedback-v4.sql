-- Apply before publishing the V4 form. The V3.7 payload still works.
begin;

alter table public.feedback
  add column if not exists topic text,
  add column if not exists follow_up boolean;

do $migration$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.feedback'::regclass and conname = 'feedback_message_length'
  ) then
    alter table public.feedback add constraint feedback_message_length
      check (char_length(message) <= 1000 and char_length(btrim(message)) > 0) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.feedback'::regclass and conname = 'feedback_topic_values'
  ) then
    alter table public.feedback add constraint feedback_topic_values
      check (topic in ('homepage', 'geyser-jelly', 'dino-pro', 'octopus-jelly',
                       'jelly-villa', 'pelican-bicycle', 'digital-twin')) not valid;
  end if;
end
$migration$;

commit;
