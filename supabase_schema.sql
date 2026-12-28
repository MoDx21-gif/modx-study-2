-- ==========================================================
-- Modx Academy (modx-study-2 v2) — Optional Cloud Sync Schema
-- Run inside Supabase SQL Editor if you want cloud sync later.
-- The app works 100% locally (IndexedDB + localStorage) even
-- without Supabase configured.
-- ==========================================================

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'طالب',
  track text not null default 'نظم ومعلومات (MIS)',
  age integer,
  student_gender text not null default 'male' check (student_gender in ('male', 'female')),
  preferred_voice text not null default 'male' check (preferred_voice in ('male', 'female')),
  streak_days integer not null default 0,
  focus_minutes integer not null default 0,
  last_study_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.lectures (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null default '',
  summary text not null default '',
  source_type text not null default 'ai',
  pages jsonb not null default '[]'::jsonb,
  questions jsonb not null default '[]'::jsonb,
  completed_pages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lecture_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lecture_id text not null references public.lectures(id) on delete cascade,
  page_index integer not null,
  note_text text not null default '',
  highlights jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (user_id, lecture_id, page_index)
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lecture_id text not null references public.lectures(id) on delete cascade,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  score integer not null,
  total integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  minutes integer not null check (minutes > 0 and minutes <= 240),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.lectures enable row level security;
alter table public.lecture_notes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.focus_sessions enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own lectures" on public.lectures
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own notes" on public.lecture_notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own quiz attempts" on public.quiz_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own focus sessions" on public.focus_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
