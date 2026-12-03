-- Per-question timing and points are no longer set in the editor or the CSV import. The game
-- settings decide them (plan 007). Clear the stored values so every question uses the game
-- defaults. The columns stay, nullable, so the schema does not change.
update public.questions
set time_limit_seconds = null,
    base_points = null
where time_limit_seconds is not null
   or base_points is not null;
