-- Development seed: the sample question set (same content as data/sample-question-set.json).
-- Safe to re-run: existing rows are kept. Apply with `supabase db reset` locally, or paste into
-- the SQL editor for a hosted project (db push does not run this file).

insert into public.question_sets (slug, title, is_active)
values ('sample-question-set', 'Sample quiz (placeholder content)', true)
on conflict (slug) do nothing;

insert into public.questions (
  set_id, external_id, position, type, text, options, correct_answer,
  numeric_tolerance, time_limit_seconds, base_points
)
select s.id, v.external_id, v.position, v.type, v.text, v.options, v.correct_answer,
  v.tolerance, v.time_limit, v.base_points
from public.question_sets s
cross join (values
  ('q01', 1, 'true_false', 'The Eiffel Tower is in Paris.', null::jsonb, 'True', 0::numeric, null::int, null::int),
  ('q02', 2, 'true_false', 'Water boils at 100 degrees Celsius at sea level.', null::jsonb, 'True', 0::numeric, null::int, null::int),
  ('q03', 3, 'true_false', 'The Great Wall of China is visible to the naked eye from the Moon.', null::jsonb, 'False', 0::numeric, null::int, null::int),
  ('q04', 4, 'true_false', 'Octopuses have three hearts.', null::jsonb, 'True', 0::numeric, null::int, null::int),
  ('q05', 5, 'multiple_choice', 'Which planet is closest to the Sun?', '["Venus","Mercury","Mars","Earth"]'::jsonb, 'Mercury', 0::numeric, null::int, null::int),
  ('q06', 6, 'multiple_choice', 'What is the chemical symbol for gold?', '["Au","Ag","Gd","Go"]'::jsonb, 'Au', 0::numeric, null::int, null::int),
  ('q07', 7, 'multiple_choice', 'Which language has the most native speakers worldwide?', '["Mandarin Chinese","English","Spanish","Hindi"]'::jsonb, 'Mandarin Chinese', 0::numeric, null::int, null::int),
  ('q08', 8, 'multiple_choice', 'In which year did the first iPhone go on sale?', '["2005","2007","2009","2010"]'::jsonb, '2007', 0::numeric, 25, null::int),
  ('q09', 9, 'multiple_choice', 'Which organ produces insulin?', '["Liver","Pancreas","Kidney","Stomach"]'::jsonb, 'Pancreas', 0::numeric, null::int, null::int),
  ('q10', 10, 'multiple_choice', 'What is the capital of Australia?', '["Sydney","Melbourne","Canberra","Perth"]'::jsonb, 'Canberra', 0::numeric, null::int, null::int),
  ('q11', 11, 'numeric', 'How many bones are in the adult human body?', null::jsonb, '206', 0::numeric, null::int, null::int),
  ('q12', 12, 'numeric', 'How many minutes are in a day?', null::jsonb, '1440', 0::numeric, null::int, null::int),
  ('q13', 13, 'numeric', 'What is the boiling point of water in degrees Fahrenheit at sea level?', null::jsonb, '212', 0::numeric, null::int, 150)
) as v(external_id, position, type, text, options, correct_answer, tolerance, time_limit, base_points)
where s.slug = 'sample-question-set'
on conflict (set_id, external_id) do nothing;
