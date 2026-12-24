-- Malaysian-only voting infrastructure; safe to apply on a shared free project.
-- Do not use the old Singapore setup/migration files.
begin;
create table public.santa_my_rounds (
  room text not null check (room ~ '^[a-z0-9-]{1,32}$'),
  round_no int not null check (round_no > 0),
  ends_at timestamptz not null,
  outcome text check (outcome in ('lift', 'pole', 'tie', 'empty')),
  lift_votes int check (lift_votes >= 0),
  pole_votes int check (pole_votes >= 0),
  primary key (room, round_no)
);
create table public.santa_my_votes (
  room text not null,
  round_no int not null,
  voter uuid not null,
  choice text not null check (choice in ('lift', 'pole')),
  primary key (room, round_no, voter),
  foreign key (room, round_no) references public.santa_my_rounds(room, round_no) on delete cascade
);
alter table public.santa_my_rounds enable row level security;
alter table public.santa_my_votes enable row level security;
revoke all on public.santa_my_rounds, public.santa_my_votes from public, anon, authenticated;
grant select on public.santa_my_rounds, public.santa_my_votes to anon, authenticated;
create policy "Read MY rounds" on public.santa_my_rounds for select to anon, authenticated using (true);
create policy "Read MY votes" on public.santa_my_votes for select to anon, authenticated using (true);

-- Anonymous public game: controlled RPCs are deliberately exposed. No direct writes.
-- Both casting and closing lock the same round row, eliminating deadline races.
-- An empty search path and qualified object names avoid search-path injection.
create function public.santa_my_cast_vote(p_room text, p_round int, p_voter uuid, p_choice text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.santa_my_rounds;
begin
  select * into r from public.santa_my_rounds where room = p_room and round_no = p_round for update;
  if not found or r.outcome is not null or r.ends_at <= clock_timestamp() then
    raise exception 'Round closed';
  end if;
  insert into public.santa_my_votes(room,round_no,voter,choice) values (p_room,p_round,p_voter,p_choice)
    on conflict (room,round_no,voter) do nothing;
end $$;

create function public.santa_my_close_round(p_room text, p_round int)
returns public.santa_my_rounds language plpgsql security definer set search_path = '' as $$
declare r public.santa_my_rounds; l int; p int;
begin
  select * into r from public.santa_my_rounds where room = p_room and round_no = p_round for update;
  if not found or r.outcome is not null or r.ends_at > clock_timestamp() then return r; end if;
  select count(*) filter (where choice = 'lift'), count(*) filter (where choice = 'pole')
    into l,p from public.santa_my_votes where room = p_room and round_no = p_round;
  update public.santa_my_rounds set lift_votes=l, pole_votes=p,
    outcome=case when l+p=0 then 'empty' when l=p then 'tie' when l>p then 'lift' else 'pole' end
    where room=p_room and round_no=p_round returning * into r;
  return r;
end $$;

create function public.santa_my_start_round(p_room text)
returns public.santa_my_rounds language plpgsql security definer set search_path = '' as $$
declare r public.santa_my_rounds;
begin
  if p_room is null or p_room !~ '^[a-z0-9-]{1,32}$' then raise exception 'bad room'; end if;
  perform pg_advisory_xact_lock(hashtextextended('santa-my-round:' || p_room, 0));
  select * into r from public.santa_my_rounds where room=p_room order by round_no desc limit 1;
  if found and r.outcome is null then
    if r.ends_at > clock_timestamp() then return r; end if;
    perform public.santa_my_close_round(p_room,r.round_no);
  end if;
  insert into public.santa_my_rounds(room,round_no,ends_at)
    values(p_room,coalesce(r.round_no,0)+1,clock_timestamp()+interval '12 seconds') returning * into r;
  return r;
end $$;
revoke all on function public.santa_my_cast_vote(text,int,uuid,text), public.santa_my_close_round(text,int), public.santa_my_start_round(text) from public, anon, authenticated;
grant execute on function public.santa_my_cast_vote(text,int,uuid,text), public.santa_my_close_round(text,int), public.santa_my_start_round(text) to anon, authenticated;
alter publication supabase_realtime add table public.santa_my_rounds, public.santa_my_votes;
commit;
