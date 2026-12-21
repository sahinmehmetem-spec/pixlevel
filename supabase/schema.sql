-- Pixlevel veritabanı şeması. Supabase panelinde SQL Editor'e yapıştırıp bir kez çalıştır.

-- 1) Raporlar: her kullanıcı yalnızca kendi satırlarını görür ve ekler.
create table if not exists public.reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  score      int  not null check (score between 0 and 100),
  report     jsonb not null,
  thumb      text check (thumb is null or char_length(thumb) < 200000)
);

create index if not exists reports_user_created on public.reports (user_id, created_at desc);

alter table public.reports enable row level security;

-- Yeni Supabase projelerinde tablo izinleri otomatik verilmez: giriş yapmış kullanıcıya ver.
grant usage on schema public to authenticated;
grant select, insert, delete on public.reports to authenticated;

create policy "kendi raporlarini oku" on public.reports
  for select using (auth.uid() = user_id);
create policy "kendi raporunu ekle" on public.reports
  for insert with check (auth.uid() = user_id);
create policy "kendi raporunu sil" on public.reports
  for delete using (auth.uid() = user_id);

-- 2) Günlük kullanım sayacı: yalnızca sunucu (service_role) erişir, hiçbir politika yok.
create table if not exists public.usage (
  k   text not null,
  day date not null default current_date,
  n   int  not null default 0,
  primary key (k, day)
);
alter table public.usage enable row level security;

create or replace function public.bump_usage(p_key text, p_limit int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare c int;
begin
  insert into public.usage (k, day, n) values (p_key, current_date, 1)
  on conflict (k, day) do update set n = public.usage.n + 1
  returning n into c;
  return c <= p_limit;
end;
$$;

revoke all on function public.bump_usage(text, int) from public, anon, authenticated;
grant execute on function public.bump_usage(text, int) to service_role;
