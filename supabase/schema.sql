-- ============================================================================
-- Expense / Budget Tracker API — Supabase (PostgreSQL) Schema
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid() (enabled by default in Supabase)
create extension if not exists pgcrypto;

-- 1. Create the primary `expenses` table
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  amount numeric(12, 2) not null,
  category text not null,
  expense_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now(),

  -- Domain integrity constraints
  constraint expenses_title_not_empty check (char_length(trim(title)) > 0),
  constraint expenses_amount_positive check (amount > 0),
  constraint expenses_category_valid check (
    category in ('food', 'transport', 'utilities', 'entertainment', 'other')
  )
);

-- 2. Performance indexes for common query patterns
-- Speeds up optional `?category=` filtering on GET /api/v1/expenses
create index if not exists idx_expenses_category
  on public.expenses (category);

-- Speeds up chronological listing on GET /api/v1/expenses
create index if not exists idx_expenses_date_created
  on public.expenses (expense_date desc, created_at desc);

-- 3. Row Level Security (RLS)
-- Always enable RLS on tables in the exposed `public` schema in Supabase.
-- When the Express backend connects with the server-side `service_role` / secret key,
-- Supabase bypasses RLS for the trusted backend while blocking direct browser access.
alter table public.expenses enable row level security;

-- OPTIONAL: Uncomment the statements below ONLY if you configure `SUPABASE_KEY`
-- with a public `anon` / publishable key instead of a server-side `service_role` key
-- (for example, during local academic rubric testing without a secret key):
--
-- grant usage on schema public to anon, authenticated;
-- grant select, insert, update, delete on table public.expenses to anon, authenticated;
--
-- create policy "Allow public read access for demo"
--   on public.expenses for select to anon, authenticated using (true);
-- create policy "Allow public insert access for demo"
--   on public.expenses for insert to anon, authenticated with check (true);
-- create policy "Allow public update access for demo"
--   on public.expenses for update to anon, authenticated using (true) with check (true);
-- create policy "Allow public delete access for demo"
--   on public.expenses for delete to anon, authenticated using (true);
