-- Drop the dead signup trigger (audit 2026-12-12, S6; owner's go-ahead).
-- It has failed silently on every signup since 2026-04-04: its body catches
-- every error and only logs it. The client's seedOnboardingBoard
-- (src/lib/seedOnboardingBoard.js) creates the starter "Welcome" board.
drop trigger if exists on_auth_user_created_getting_started on auth.users;
drop function if exists public.create_getting_started_board();
