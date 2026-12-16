-- A paid invoice remembers how much was paid, so later entries on it are noticed.
alter table public.person_invoices drop constraint person_invoices_check;
alter table public.person_invoices add constraint person_invoices_paid_cents check (
  case status
    when 'partial' then paid_cents is not null and paid_cents > 0
    when 'paid' then paid_cents is null or paid_cents >= 0
    else paid_cents is null
  end
);

create or replace function public.create_purchase(
  p_person_id uuid, p_source_id uuid, p_description text, p_kind text, p_amount_cents integer,
  p_month text, p_installment_number integer, p_installment_total integer
) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_id uuid;
  v_closed text;
begin
  if p_kind = 'installment' then
    if p_installment_number is null or p_installment_total is null
      or p_installment_number not between 1 and p_installment_total then
      raise exception 'invalid_installment';
    end if;

    -- Skipping the closed month would lose an installment, so name it instead.
    select min(m.month::text) into v_closed from public.months m
    where m.is_closed and m.month > p_month
      and m.month <= public.add_months(p_month, p_installment_total - p_installment_number);
    if v_closed is not null then
      raise exception 'installment_month_closed' using detail = v_closed;
    end if;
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

-- Undoes a month created too early. Installments stay: they belong to the purchase, not to the month.
create function public.delete_last_month(p_month text) returns void
language plpgsql set search_path = '' as $$
declare
  v_is_closed boolean;
begin
  if p_month is distinct from (select max(m.month::text) from public.months m) then
    raise exception 'not_last_month';
  end if;
  select is_closed into v_is_closed from public.months where month = p_month;
  if v_is_closed then
    raise exception 'month_closed';
  end if;

  delete from public.monthly_bills where month = p_month;
  delete from public.paychecks where month = p_month;
  delete from public.standalone_offsets where month = p_month;
  delete from public.person_invoices where month = p_month;
  delete from public.purchases where kind <> 'installment' and start_month >= p_month;
  delete from public.purchase_entries e using public.purchases p
    where p.id = e.purchase_id and p.kind <> 'installment' and e.month = p_month;
  delete from public.months where month = p_month;
end;
$$;

revoke execute on function public.delete_last_month(text) from public, anon;
grant execute on function public.delete_last_month(text) to authenticated;
