-- Writes that span several rows or tables. Each call is a single transaction,
-- and runs with the caller's permissions so row level security still applies.

create function public.add_months(p_month text, p_count integer) returns text
language sql immutable set search_path = '' as $$
  select to_char(to_date(p_month || '-01', 'YYYY-MM-DD') + make_interval(months => p_count), 'YYYY-MM');
$$;

create function public.create_first_month(p_month text) returns void
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.months) then
    raise exception 'month_exists';
  end if;

  insert into public.months (month) values (p_month);
  insert into public.monthly_bills (month, source_id)
    select p_month, s.id from public.bill_sources s where not s.is_archived and s.kind <> 'no_bill';
end;
$$;

-- The caller names the month it expects, so a repeated click cannot create a second one.
create function public.create_next_month(p_expected text) returns void
language plpgsql set search_path = '' as $$
declare
  v_last text;
  v_paycheck public.paychecks;
  v_paycheck_id uuid;
begin
  if exists (select 1 from public.months m where m.month = p_expected) then
    raise exception 'month_exists';
  end if;

  select max(m.month::text) into v_last from public.months m;
  if v_last is null or p_expected <> public.add_months(v_last, 1) then
    raise exception 'invalid_month';
  end if;

  insert into public.months (month) values (p_expected);

  insert into public.monthly_bills (month, source_id, amount_cents)
    select p_expected, s.id, case when s.kind = 'fixed' then b.amount_cents end
    from public.bill_sources s
    left join public.monthly_bills b on b.source_id = s.id and b.month = v_last
    where not s.is_archived and s.kind <> 'no_bill';

  for v_paycheck in
    select * from public.paychecks p where p.month = v_last and p.repeats_monthly order by p.position
  loop
    insert into public.paychecks (month, name, amount_cents, position)
      values (p_expected, v_paycheck.name, v_paycheck.amount_cents, v_paycheck.position)
      returning id into v_paycheck_id;

    insert into public.paycheck_items
      (paycheck_id, month, kind, description, bank_id, amount_cents, offset_cents, position)
      select v_paycheck_id, p_expected, i.kind, i.description, i.bank_id, i.amount_cents, i.offset_cents, i.position
      from public.paycheck_items i where i.paycheck_id = v_paycheck.id;
  end loop;

  insert into public.purchase_entries (purchase_id, person_id, source_id, description, month, amount_cents)
    select p.id, p.person_id, p.source_id, p.description, p_expected, p.amount_cents
    from public.purchases p
    where p.kind = 'recurring' and p.start_month <= p_expected
      and (p.end_month is null or p.end_month >= p_expected);
end;
$$;

create function public.set_month_closed(p_month text, p_closed boolean) returns void
language sql set search_path = '' as $$
  update public.months set is_closed = p_closed where month = p_month;
$$;

create function public.create_purchase(
  p_person_id uuid, p_source_id uuid, p_description text, p_kind text, p_amount_cents integer,
  p_month text, p_installment_number integer, p_installment_total integer
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  if p_kind = 'installment'
    and (p_installment_number is null or p_installment_total is null
      or p_installment_number not between 1 and p_installment_total) then
    raise exception 'invalid_installment';
  end if;

  insert into public.purchases
    (person_id, source_id, description, kind, amount_cents, start_month, installment_total)
    values (p_person_id, p_source_id, p_description, p_kind, p_amount_cents, p_month, p_installment_total)
    returning id into v_id;

  if p_kind = 'installment' then
    insert into public.purchase_entries
      (purchase_id, person_id, source_id, description, month, amount_cents, installment_number)
      select v_id, p_person_id, p_source_id, p_description,
        public.add_months(p_month, n - p_installment_number), p_amount_cents, n
      from generate_series(p_installment_number, p_installment_total) n;
  elsif p_kind = 'recurring' then
    insert into public.purchase_entries (purchase_id, person_id, source_id, description, month, amount_cents)
      select v_id, p_person_id, p_source_id, p_description, m.month, p_amount_cents
      from public.months m where m.month >= p_month and not m.is_closed;
  else
    insert into public.purchase_entries (purchase_id, person_id, source_id, description, month, amount_cents)
      values (v_id, p_person_id, p_source_id, p_description, p_month, p_amount_cents);
  end if;

  return v_id;
end;
$$;

create function public.update_entry(
  p_entry_id uuid, p_scope text, p_source_id uuid, p_description text, p_amount_cents integer
) returns void
language plpgsql set search_path = '' as $$
declare
  v_entry public.purchase_entries;
begin
  -- Updating the chosen entry first makes a closed month fail before anything else changes.
  update public.purchase_entries
    set source_id = p_source_id, description = p_description, amount_cents = p_amount_cents
    where id = p_entry_id
    returning * into v_entry;
  if v_entry.id is null then
    raise exception 'not_found';
  end if;

  if p_scope = 'this_and_next' then
    update public.purchase_entries e
      set source_id = p_source_id, description = p_description, amount_cents = p_amount_cents
      where e.purchase_id = v_entry.purchase_id and e.month > v_entry.month
        and not exists (select 1 from public.months m where m.month = e.month and m.is_closed);

    update public.purchases
      set source_id = p_source_id, description = p_description, amount_cents = p_amount_cents
      where id = v_entry.purchase_id and kind = 'recurring';
  end if;
end;
$$;

create function public.delete_entry(p_entry_id uuid, p_scope text) returns void
language plpgsql set search_path = '' as $$
declare
  v_entry public.purchase_entries;
begin
  delete from public.purchase_entries where id = p_entry_id returning * into v_entry;
  if v_entry.id is null then
    raise exception 'not_found';
  end if;

  if p_scope = 'this_and_next' then
    delete from public.purchase_entries e
      where e.purchase_id = v_entry.purchase_id and e.month > v_entry.month
        and not exists (select 1 from public.months m where m.month = e.month and m.is_closed);

    update public.purchases set end_month = public.add_months(v_entry.month, -1)
      where id = v_entry.purchase_id and kind = 'recurring';
  end if;

  delete from public.purchases p
    where p.id = v_entry.purchase_id
      and (p.kind <> 'recurring' or p.end_month is not null)
      and not exists (select 1 from public.purchase_entries e where e.purchase_id = p.id);
end;
$$;

create function public.create_bill_source(p_name text, p_kind text, p_color text) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.bill_sources (name, kind, color) values (p_name, p_kind, p_color) returning id into v_id;

  if p_kind <> 'no_bill' then
    insert into public.monthly_bills (month, source_id)
      select m.month, v_id from public.months m
      where not m.is_closed and m.month = (select max(x.month::text) from public.months x);
  end if;

  return v_id;
end;
$$;

create function public.reorder_items(p_paycheck_id uuid, p_item_ids uuid[]) returns void
language sql set search_path = '' as $$
  update public.paycheck_items i set position = o.position - 1
  from unnest(p_item_ids) with ordinality as o (id, position)
  where i.id = o.id and i.paycheck_id = p_paycheck_id;
$$;

do $$
declare
  signature text;
begin
  foreach signature in array array[
    'add_months(text, integer)',
    'create_first_month(text)',
    'create_next_month(text)',
    'set_month_closed(text, boolean)',
    'create_purchase(uuid, uuid, text, text, integer, text, integer, integer)',
    'update_entry(uuid, text, uuid, text, integer)',
    'delete_entry(uuid, text)',
    'create_bill_source(text, text, text)',
    'reorder_items(uuid, uuid[])'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', signature);
    execute format('grant execute on function public.%s to authenticated', signature);
  end loop;
end;
$$;
