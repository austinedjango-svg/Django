create extension if not exists pgcrypto;

create table public.private_birth_dates (
  id uuid primary key references auth.users (id) on delete cascade,
  birth_date date not null check (birth_date <= (current_date - interval '18 years')::date)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  age_years smallint not null,
  gender text not null default '',
  relationship_goal text not null default 'long_term'
    check (relationship_goal in ('long_term', 'life_partner', 'open_to_see')),
  city text not null default '' check (char_length(city) <= 80),
  bio text not null default '' check (char_length(bio) <= 400),
  interests text[] not null default '{}',
  photo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create function public.set_profile_age()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  saved_birth_date date;
begin
  select birth_date into saved_birth_date
  from public.private_birth_dates
  where id = new.id;

  if saved_birth_date is null then
    raise exception 'An adult date of birth is required.';
  end if;

  new.age_years := extract(year from age(current_date, saved_birth_date))::smallint;
  return new;
end;
$$;

create trigger profiles_set_age
before insert or update on public.profiles
for each row execute function public.set_profile_age();

create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reported_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

create table public.likes (
  liker_id uuid not null references auth.users (id) on delete cascade,
  liked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (liker_id, liked_id),
  check (liker_id <> liked_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  emoji text not null default '💬',
  created_at timestamptz not null default now()
);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index messages_match_created_idx on public.messages (match_id, created_at);
create index likes_liked_idx on public.likes (liked_id);
create index matches_user_a_idx on public.matches (user_a);
create index matches_user_b_idx on public.matches (user_b);

create function public.is_blocked_between(first_id uuid, second_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = first_id and b.blocked_id = second_id)
       or (b.blocker_id = second_id and b.blocked_id = first_id)
  );
$$;

revoke all on function public.is_blocked_between(uuid, uuid) from public;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;

create function public.is_community_member(candidate_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_members m
    where m.community_id = candidate_community_id
      and m.user_id = auth.uid()
  );
$$;

revoke all on function public.is_community_member(uuid) from public;
grant execute on function public.is_community_member(uuid) to authenticated;

create function public.can_view_profile(candidate_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select candidate_id <> auth.uid()
    and exists (
      select 1 from public.profiles p
      where p.id = candidate_id and p.is_active
    )
    and not public.is_blocked_between(auth.uid(), candidate_id);
$$;

revoke all on function public.can_view_profile(uuid) from public;
grant execute on function public.can_view_profile(uuid) to authenticated;

create function public.create_mutual_match()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  first_user uuid;
  second_user uuid;
begin
  if exists (
    select 1 from public.likes l
    where l.liker_id = new.liked_id and l.liked_id = new.liker_id
  ) and not exists (
    select 1 from public.blocks b
    where (b.blocker_id = new.liker_id and b.blocked_id = new.liked_id)
       or (b.blocker_id = new.liked_id and b.blocked_id = new.liker_id)
  ) then
    first_user := least(new.liker_id, new.liked_id);
    second_user := greatest(new.liker_id, new.liked_id);
    insert into public.matches (user_a, user_b)
    values (first_user, second_user)
    on conflict (user_a, user_b) do nothing;
  end if;
  return new;
end;
$$;

create trigger likes_create_match
after insert on public.likes
for each row execute function public.create_mutual_match();

alter table public.profiles enable row level security;
alter table public.private_birth_dates enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.likes enable row level security;
alter table public.matches enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.messages enable row level security;

create policy "Users can view their profile and discover eligible profiles"
on public.profiles for select to authenticated
using (id = auth.uid() or public.can_view_profile(id));

create policy "Users can create their own adult profile"
on public.profiles for insert to authenticated
with check (id = auth.uid());

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Users can view their own private birth date"
on public.private_birth_dates for select to authenticated
using (id = auth.uid());

create policy "Users can save their own adult birth date"
on public.private_birth_dates for insert to authenticated
with check (id = auth.uid());

create policy "Users can update their own adult birth date"
on public.private_birth_dates for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Users can see blocks they created"
on public.blocks for select to authenticated
using (blocker_id = auth.uid());

create policy "Users can block other accounts"
on public.blocks for insert to authenticated
with check (blocker_id = auth.uid());

create policy "Users can remove their own blocks"
on public.blocks for delete to authenticated
using (blocker_id = auth.uid());

create policy "Users can submit reports"
on public.reports for insert to authenticated
with check (reporter_id = auth.uid());

create policy "Users can see their own reports"
on public.reports for select to authenticated
using (reporter_id = auth.uid());

create policy "Users can see likes they sent"
on public.likes for select to authenticated
using (liker_id = auth.uid());

create policy "Users can like another account once"
on public.likes for insert to authenticated
with check (liker_id = auth.uid() and not public.is_blocked_between(auth.uid(), liked_id));

create policy "Users can view their own matches"
on public.matches for select to authenticated
using (
  (user_a = auth.uid() or user_b = auth.uid())
  and not public.is_blocked_between(user_a, user_b)
);

create policy "Authenticated users can view communities"
on public.communities for select to authenticated
using (true);

create policy "Users can view community memberships"
on public.community_members for select to authenticated
using (user_id = auth.uid() or public.is_community_member(community_id));

create policy "Users can join communities for themselves"
on public.community_members for insert to authenticated
with check (user_id = auth.uid());

create policy "Users can leave communities"
on public.community_members for delete to authenticated
using (user_id = auth.uid());

create policy "Match participants can read messages"
on public.messages for select to authenticated
using (exists (
  select 1 from public.matches m
  where m.id = match_id
    and (m.user_a = auth.uid() or m.user_b = auth.uid())
    and not public.is_blocked_between(m.user_a, m.user_b)
));

create policy "Match participants can send messages"
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.matches m
    where m.id = match_id
      and (m.user_a = auth.uid() or m.user_b = auth.uid())
      and not public.is_blocked_between(m.user_a, m.user_b)
  )
);

insert into public.communities (slug, name, description, emoji)
values
  ('book-lovers', 'Book lovers', 'Find someone who always has a good recommendation.', '📚'),
  ('weekend-hikers', 'Weekend hikers', 'Fresh air, scenic trails, and good conversation.', '🥾'),
  ('food-explorers', 'Food explorers', 'Meet people who love trying somewhere new.', '🍜'),
  ('creative-minds', 'Creative minds', 'A space for art, music, making, and inspiration.', '🎨'),
  ('slow-dating', 'Slow dating', 'Get to know people intentionally, without the rush.', '🌱');

alter publication supabase_realtime add table public.messages;
