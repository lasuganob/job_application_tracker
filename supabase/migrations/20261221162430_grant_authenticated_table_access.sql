-- The project does not auto-expose new public tables to the Data API roles, and the initial
-- migrations created no GRANTs, so every request from signed-in users failed with 42501.
-- Grant signed-in users exactly the privileges the RLS policies are written for.
-- No DELETE (deletion is unresolved; there are no delete policies) and nothing for anon.

grant select, update on table public.profiles to authenticated;

grant select, insert, update on table public.applications to authenticated;
grant select, insert, update on table public.application_activities to authenticated;
grant select, insert, update on table public.interviews to authenticated;
grant select, insert, update on table public.offers to authenticated;
