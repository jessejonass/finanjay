-- Deletes a source that was never used. One with history only leaves the options.
create function public.remove_bill_source(p_id uuid) returns text
language plpgsql set search_path = '' as $$
begin
  begin
    delete from public.monthly_bills where source_id = p_id and amount_cents is null;
    delete from public.bill_sources where id = p_id;
    return 'deleted';
  exception
    -- Postgres 18 reports "on delete restrict" as restrict_violation. raise_exception is month_closed.
    when foreign_key_violation or restrict_violation or raise_exception then null;
  end;

  update public.bill_sources set is_archived = true where id = p_id;

  -- A blank bill nobody needs would leave the month incomplete forever.
  delete from public.monthly_bills b
  where b.source_id = p_id and b.amount_cents is null
    and not exists (select 1 from public.months m where m.month = b.month and m.is_closed)
    and not exists (select 1 from public.purchase_entries e where e.source_id = p_id and e.month = b.month);
  return 'archived';
end;
$$;

revoke execute on function public.remove_bill_source(uuid) from public, anon;
grant execute on function public.remove_bill_source(uuid) to authenticated;
