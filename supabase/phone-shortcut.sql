-- Fluus phone shortcut: lets an iPhone Shortcut add spendings, income and
-- transfers from Apple Pay taps and bank SMS (CIB, BDC/Telda).
--
-- Run this once in the Supabase SQL editor. It is safe to run again.
--
-- How it fits together:
--   1. The app asks for a personal key (fluus_key) while you are signed in.
--   2. The Shortcut sends the SMS text, or the Apple Pay amount and merchant,
--      to fluus_parse with that key. It reads the message, creates a pending
--      inbox row and returns what to ask you: amount, a list of choices
--      (your categories, transfer, skip) and a note.
--   3. The Shortcut sends your answers to fluus_add, which marks the row ready.
--      Money coming in can also pay back a spending already in your log
--      (a friend sending their share of a bill): pick it from the list and
--      the app takes the amount off that spending.
--   4. Next time Fluus opens, it pulls ready rows into your data and marks them
--      applied. The Shortcut never writes the app's data directly, so the
--      app's own sync can't overwrite what came from the phone.

create extension if not exists pgcrypto with schema extensions;

-- One secret key per user, used by the Shortcut instead of a login.
create table if not exists public.shortcut_keys (
  user_id uuid primary key references auth.users on delete cascade,
  key text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now()
);
alter table public.shortcut_keys enable row level security;
-- No policies on purpose: the key is only reachable through the functions below.

create table if not exists public.inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  status text not null default 'pending',   -- pending | ready | skipped | applied
  dir text,                                  -- out | in (what the message said)
  kind text,                                 -- spend | income | transfer | refund (what you chose)
  amount numeric,
  category text,
  note text,
  acct text,                                 -- Fluus account id the message is about
  to_acct text,                              -- the other account, for transfers
  ref text,                                  -- bank reference, used to skip repeats
  raw text,
  created_at timestamptz not null default now(),
  applied_at timestamptz
);
-- Added later; kept separate so running this file again upgrades the table.
alter table public.inbox add column if not exists cands jsonb;   -- spendings offered for a pay-back
alter table public.inbox add column if not exists ref_tx text;   -- the spending that was paid back

create unique index if not exists inbox_user_ref on public.inbox (user_id, ref) where ref is not null;
create index if not exists inbox_user_status on public.inbox (user_id, status);

alter table public.inbox enable row level security;
drop policy if exists "inbox: read own" on public.inbox;
drop policy if exists "inbox: update own" on public.inbox;
drop policy if exists "inbox: delete own" on public.inbox;
create policy "inbox: read own" on public.inbox for select using (auth.uid() = user_id);
create policy "inbox: update own" on public.inbox for update using (auth.uid() = user_id);
create policy "inbox: delete own" on public.inbox for delete using (auth.uid() = user_id);

-- Choice labels shown in the Shortcut. fluus_add recognises them by prefix.
create or replace function public.fluus_label(which text) returns text
language sql immutable as $$
  select case which
    when 'to'   then '↗ 7awel le '
    when 'from' then '↙ 7awel mn '
    when 'in'   then '＋ Da5l'
    when 'skip' then '✕ Mesh 3ayez'
    when 'back' then '↩ '
  end
$$;

-- Signed in from the app: get your key, or a fresh one with renew = true.
create or replace function public.fluus_key(renew boolean default false)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  k text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if renew then
    delete from shortcut_keys where user_id = auth.uid();
  end if;
  insert into shortcut_keys (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select key into k from shortcut_keys where user_id = auth.uid();
  return k;
end
$$;
revoke all on function public.fluus_key(boolean) from public, anon;
grant execute on function public.fluus_key(boolean) to authenticated;

-- Find the Fluus account for a bank: by name (CIB / Telda, Latin or Arabic),
-- falling back to the default account.
create or replace function public.fluus_find_acct(d jsonb, bank text)
returns jsonb
language sql stable as $$
  select coalesce(
    (select a from jsonb_array_elements(coalesce(d->'accounts', '[]')) a
      where case bank
        when 'cib'   then a->>'name' ~* '(cib|سي ?اي ?بي|التجاري)'
        when 'telda' then a->>'name' ~* '(telda|tilda|تيلدا|bdc)'
      end
      limit 1),
    (select a from jsonb_array_elements(coalesce(d->'accounts', '[]')) a
      where a->>'id' = d->>'defaultAccount' limit 1)
  )
$$;

-- Step 1 of the Shortcut. p_text is either the SMS body, or
-- 'applepay|<amount>|<merchant>' from the Apple Pay (Telda) automation.
create or replace function public.fluus_parse(p_key text, p_text text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid;
  d jsonb;
  t text;
  bank text;
  v_dir text;
  amt numeric;
  who text;
  v_ref text;
  v_acct jsonb;
  v_other jsonb;
  opts jsonb;
  v_cands jsonb := '[]'::jsonb;
  row_id uuid;
  is_atm boolean := false;
begin
  select user_id into uid from shortcut_keys where key = p_key;
  if uid is null then
    return jsonb_build_object('kind', 'ignore', 'message', 'Fluus: el key mesh sa7', 'options', '[]'::jsonb);
  end if;
  select data into d from app_state where user_id = uid;
  d := coalesce(d, '{}'::jsonb);

  -- The Shortcut is off unless it's switched on in Fluus settings.
  if coalesce((d->'phone'->>'on')::boolean, false) is not true then
    return jsonb_build_object('kind', 'ignore', 'message', 'Fluus: el Shortcut ma2fool fel e3dadat', 'options', '[]'::jsonb);
  end if;

  -- Arabic-Indic digits and separators to plain ones.
  t := translate(coalesce(p_text, ''), '٠١٢٣٤٥٦٧٨٩٫٬', '0123456789.,');

  if t like 'applepay|%' then
    bank := 'telda';
    v_dir := 'out';
    amt := replace(substring(split_part(t, '|', 2) from '[0-9][0-9,]*(?:\.[0-9]+)?'), ',', '')::numeric;
    who := nullif(btrim(split_part(t, '|', 3)), '');
    v_ref := null;
  else
    bank := case when t ~ '16990' then 'telda' else 'cib' end;
    -- Money in: InstaPay into your account, BDC "استقبال", or a card
    -- reversal ("تم اضافة المعاملة ... إلى بطاقتك").
    v_dir := case when t ~ '(إلى|الى) (حساب|بطاقت)' or t ~ '(استقبال|إستقبال)' or t ~ 'تم (ا|إ)ضافة' then 'in' else 'out' end;
    -- Cash from an ATM: "تم سحب مبلغ".
    is_atm := t ~ 'تم سحب';
    -- Apple Pay card payments put it straight after the verb: "تم خصم EGP 302.00".
    amt := replace(substring(t from '(?:مبلغ|بقيمة|خصم|سحب)\s+(?:EGP\s*)?([0-9][0-9,]*(?:\.[0-9]+)?)'), ',', '')::numeric;
    -- Card payments name the merchant after "عند"; transfers, InstaPay
    -- purchases, ATMs and reversals name it after "من".
    who := coalesce(
      substring(t from 'عند (.*?) في '),
      substring(t from 'من ([A-Za-z][A-Za-z0-9 .&-]*?) (?:برقم|في|بقيمة) ')
    );
    who := coalesce(nullif(btrim(who), ''), 'InstaPay');
    if is_atm then
      who := 'ATM ' || who;
    end if;
    v_ref := coalesce(substring(t from '(?:مرجعي|المعاملة) ([0-9A-Za-z]+)'), md5(t));
  end if;

  if amt is null or amt <= 0 then
    return jsonb_build_object('kind', 'ignore', 'options', '[]'::jsonb);
  end if;

  -- Each bank has its own switch.
  if coalesce((d->'phone'->>bank)::boolean, false) is not true then
    return jsonb_build_object('kind', 'ignore', 'options', '[]'::jsonb);
  end if;

  -- Same bank message seen before: nothing to ask.
  if v_ref is not null then
    if exists (select 1 from inbox where user_id = uid and ref = v_ref and status <> 'pending') then
      return jsonb_build_object('kind', 'ignore', 'options', '[]'::jsonb);
    end if;
    delete from inbox where user_id = uid and ref = v_ref and status = 'pending';
  end if;

  v_acct := fluus_find_acct(d, bank);
  v_other := (select a from jsonb_array_elements(coalesce(d->'accounts', '[]')) a
             where a->>'id' is distinct from v_acct->>'id'
             order by (a->>'id' = (fluus_find_acct(d, case bank when 'cib' then 'telda' else 'cib' end))->>'id') desc nulls last
             limit 1);
  -- Cash out of an ATM is usually moved into a cash account, if you keep one.
  if is_atm then
    v_other := coalesce(
      (select a from jsonb_array_elements(coalesce(d->'accounts', '[]')) a
        where a->>'id' is distinct from v_acct->>'id' and a->>'name' ~* '(cash|kash|كاش|نقد|فلوس)'
        limit 1),
      v_other);
  end if;

  -- One transfer between your own accounts sends two messages (out of one,
  -- into the other). If you already recorded it as a transfer, skip the twin.
  if exists (
    select 1 from inbox
    where user_id = uid and kind = 'transfer' and status in ('ready', 'applied')
      and amount = amt and created_at > now() - interval '30 minutes'
      and ((v_dir = 'in' and to_acct = v_acct->>'id') or (v_dir = 'out' and acct = v_acct->>'id'))
  ) then
    return jsonb_build_object('kind', 'ignore', 'options', '[]'::jsonb);
  end if;

  if v_dir = 'out' then
    opts := coalesce((select jsonb_agg(c->>'name') from jsonb_array_elements(coalesce(d->'categories', '[]')) c), '[]'::jsonb);
    if v_other is not null then
      opts := opts || to_jsonb(fluus_label('to') || (v_other->>'name'));
    end if;
  else
    -- Spendings this money could be paying back: the last 60 days, at least
    -- as big as what came in, newest first.
    v_cands := coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'label', x.label) order by x.same desc, x.ts desc)
      from (
        select e->>'id' as id,
               (e->>'ts')::bigint as ts,
               coalesce(e->>'note', '') ilike '%' || who || '%' as same,
               fluus_label('back') || (e->>'name') || ' ' ||
                 rtrim(to_char((e->>'amt')::numeric, 'FM999,999,990.99'), '.') || ' · ' ||
                 to_char(to_timestamp((e->>'ts')::bigint / 1000) at time zone 'Africa/Cairo', 'DD/MM') ||
                 coalesce(' · ' || left(nullif(e->>'note', ''), 20), '') as label
        from jsonb_each(coalesce(d->'months', '{}'::jsonb)) m,
             jsonb_array_elements(coalesce(m.value->'tx', '[]'::jsonb)) e
        where (e->>'amt')::numeric >= amt
          and (e->>'ts')::bigint > extract(epoch from now() - interval '60 days') * 1000
        order by coalesce(e->>'note', '') ilike '%' || who || '%' desc, (e->>'ts')::bigint desc
        limit 8
      ) x), '[]'::jsonb);
    opts := jsonb_build_array(fluus_label('in'))
         || coalesce((select jsonb_agg(c->'label') from jsonb_array_elements(v_cands) c), '[]'::jsonb);
    if v_other is not null then
      opts := opts || to_jsonb(fluus_label('from') || (v_other->>'name'));
    end if;
  end if;
  opts := opts || to_jsonb(fluus_label('skip'));

  insert into inbox (user_id, dir, amount, note, acct, to_acct, ref, raw, cands)
  values (uid, v_dir, amt, who, v_acct->>'id', v_other->>'id', v_ref, left(p_text, 500), v_cands)
  returning id into row_id;

  return jsonb_build_object(
    'kind', 'ask',
    'id', row_id,
    'amount', amt,
    'note', who,
    'prompt', coalesce(v_acct->>'name', upper(bank)) || case v_dir when 'in' then ' ← ' else ' → ' end || who,
    'options', opts
  );
end
$$;
revoke all on function public.fluus_parse(text, text) from public;
grant execute on function public.fluus_parse(text, text) to anon, authenticated;

-- Step 2 of the Shortcut: your answers.
create or replace function public.fluus_add(p_key text, p_id uuid, p_amount text, p_choice text, p_note text)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid;
  r inbox;
  amt numeric;
  back_id text;
  choice text := btrim(coalesce(p_choice, ''));
begin
  select user_id into uid from shortcut_keys where key = p_key;
  if uid is null then
    return jsonb_build_object('message', 'Fluus: el key mesh sa7');
  end if;
  select * into r from inbox where id = p_id and user_id = uid and status = 'pending';
  if r.id is null then
    return jsonb_build_object('message', 'Fluus: mafeesh 7aga mestaneya');
  end if;

  amt := replace(substring(translate(coalesce(p_amount, ''), '٠١٢٣٤٥٦٧٨٩٫٬', '0123456789.,') from '[0-9][0-9,]*(?:\.[0-9]+)?'), ',', '')::numeric;
  amt := coalesce(nullif(amt, 0), r.amount);

  if choice = '' or choice = fluus_label('skip') then
    update inbox set status = 'skipped' where id = r.id;
    return jsonb_build_object('message', 'Tamam, mesh hatet7eseb');
  elsif choice like fluus_label('to') || '%' then
    update inbox set status = 'ready', kind = 'transfer', amount = amt, note = coalesce(nullif(btrim(p_note), ''), r.note)
      where id = r.id;
  elsif choice like fluus_label('from') || '%' then
    -- Money arrived here from the other account: swap the sides.
    update inbox set status = 'ready', kind = 'transfer', amount = amt, acct = r.to_acct, to_acct = r.acct,
      note = coalesce(nullif(btrim(p_note), ''), r.note)
      where id = r.id;
  elsif choice like fluus_label('back') || '%'
        and (select c->>'id' from jsonb_array_elements(coalesce(r.cands, '[]'::jsonb)) c where c->>'label' = choice limit 1) is not null then
    back_id := (select c->>'id' from jsonb_array_elements(r.cands) c where c->>'label' = choice limit 1);
    update inbox set status = 'ready', kind = 'refund', amount = amt, ref_tx = back_id,
      note = coalesce(nullif(btrim(p_note), ''), r.note)
      where id = r.id;
  elsif choice = fluus_label('in') then
    update inbox set status = 'ready', kind = 'income', amount = amt, note = coalesce(nullif(btrim(p_note), ''), r.note)
      where id = r.id;
  else
    update inbox set status = 'ready', kind = 'spend', amount = amt, category = choice,
      note = coalesce(nullif(btrim(p_note), ''), r.note)
      where id = r.id;
  end if;

  return jsonb_build_object('message', 'Etsagel fe Fluus: ' || amt::text || ' · ' || choice);
end
$$;
revoke all on function public.fluus_add(text, uuid, text, text, text) from public;
grant execute on function public.fluus_add(text, uuid, text, text, text) to anon, authenticated;
