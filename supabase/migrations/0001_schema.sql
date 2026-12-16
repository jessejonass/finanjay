create domain public.month_key as text
  check (value ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

create domain public.hex_color as text
  check (value ~ '^#[0-9a-fA-F]{6}$');

-- Registries shared by every month

create table public.bill_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  name text not null check (length(trim(name)) between 1 and 60),
  kind text not null check (kind in ('card', 'fixed', 'no_bill')),
  color public.hex_color not null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index bill_sources_active_name on public.bill_sources (user_id, lower(name)) where not is_archived;

create table public.banks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  name text not null check (length(trim(name)) between 1 and 60),
  color public.hex_color not null,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index banks_active_name on public.banks (user_id, lower(name)) where not is_archived;

create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  name text not null check (length(trim(name)) between 1 and 60),
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index people_active_name on public.people (user_id, lower(name)) where not is_archived;

-- Months and bills

create table public.months (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  month public.month_key not null,
  is_closed boolean not null default false,
  unique (user_id, month)
);

create table public.monthly_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  month public.month_key not null,
  source_id uuid not null references public.bill_sources on delete restrict,
  amount_cents integer check (amount_cents >= 0),
  unique (user_id, month, source_id)
);

-- What people bought

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  person_id uuid not null references public.people on delete restrict,
  source_id uuid not null references public.bill_sources on delete restrict,
  description text not null check (length(trim(description)) between 1 and 120),
  kind text not null check (kind in ('single', 'installment', 'recurring')),
  amount_cents integer not null check (amount_cents >= 0),
  start_month public.month_key not null,
  end_month public.month_key,
  installment_total integer check (installment_total between 1 and 120),
  created_at timestamptz not null default now(),
  check ((kind = 'installment') = (installment_total is not null)),
  check (end_month is null or kind = 'recurring')
);

create table public.purchase_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  purchase_id uuid not null references public.purchases on delete cascade,
  person_id uuid not null references public.people on delete restrict,
  source_id uuid not null references public.bill_sources on delete restrict,
  description text not null check (length(trim(description)) between 1 and 120),
  month public.month_key not null,
  amount_cents integer not null check (amount_cents >= 0),
  installment_number integer check (installment_number >= 1),
  created_at timestamptz not null default now(),
  unique (purchase_id, month)
);
create index purchase_entries_month on public.purchase_entries (user_id, month);

create table public.person_invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  person_id uuid not null references public.people on delete restrict,
  month public.month_key not null,
  status text not null check (status in ('open', 'paid', 'unpaid', 'partial')),
  paid_cents integer,
  unique (user_id, person_id, month),
  check (case when status = 'partial' then paid_cents is not null and paid_cents > 0 else paid_cents is null end)
);

-- Where my money goes

create table public.paychecks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  month public.month_key not null,
  name text not null check (length(trim(name)) between 1 and 60),
  amount_cents integer not null check (amount_cents >= 0),
  position integer not null,
  repeats_monthly boolean not null default true,
  unique (id, month)
);

create table public.paycheck_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  paycheck_id uuid not null,
  month public.month_key not null,
  kind text not null default 'regular' check (kind in ('regular', 'my_invoice')),
  description text not null check (length(trim(description)) between 1 and 120),
  bank_id uuid references public.banks on delete restrict,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  offset_cents integer not null default 0,
  is_paid boolean not null default false,
  position integer not null,
  foreign key (paycheck_id, month) references public.paychecks (id, month) on delete cascade,
  check (offset_cents between 0 and amount_cents),
  check (kind = 'regular' or amount_cents = 0)
);
create unique index paycheck_items_single_invoice on public.paycheck_items (user_id, month) where kind = 'my_invoice';

create table public.standalone_offsets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  month public.month_key not null,
  description text not null check (length(trim(description)) between 1 and 120),
  amount_cents integer not null check (amount_cents >= 0),
  created_at timestamptz not null default now()
);

-- Free notes, never used in calculations

create table public.note_tables (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  title text not null check (length(trim(title)) between 1 and 60),
  created_at timestamptz not null default now()
);

create table public.note_rows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users,
  note_table_id uuid not null references public.note_tables on delete cascade,
  description text not null check (length(trim(description)) between 1 and 120),
  amount_cents integer not null check (amount_cents >= 0),
  created_at timestamptz not null default now()
);

-- Closed months are read-only no matter where the write comes from

create function public.reject_closed_month() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.months m
    where m.is_closed
      and ((tg_op <> 'INSERT' and m.user_id = old.user_id and m.month = old.month)
        or (tg_op <> 'DELETE' and m.user_id = new.user_id and m.month = new.month))
  ) then
    raise exception 'month_closed';
  end if;
  return coalesce(new, old);
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'monthly_bills', 'purchase_entries', 'person_invoices', 'paychecks', 'paycheck_items', 'standalone_offsets'
  ] loop
    execute format(
      'create trigger reject_closed_month before insert or update or delete on public.%I
       for each row execute function public.reject_closed_month()', table_name);
  end loop;

  foreach table_name in array array[
    'bill_sources', 'banks', 'people', 'months', 'monthly_bills', 'purchases', 'purchase_entries',
    'person_invoices', 'paychecks', 'paycheck_items', 'standalone_offsets', 'note_tables', 'note_rows'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy owner_only on public.%I for all to authenticated
       using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', table_name);
    execute format('revoke all on public.%I from anon', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
  end loop;
end;
$$;
