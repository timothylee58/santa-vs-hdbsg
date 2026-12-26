-- Apply once on audit-sys only. No access to either Classic schema is needed.
create schema santa_v2;
revoke all on schema santa_v2 from public, anon, authenticated;
create table santa_v2.cup (
 region text primary key check (region in ('sg','my')),
 runs bigint not null default 0, points bigint not null default 0
);
insert into santa_v2.cup(region) values ('sg'), ('my');
-- Fixed-size token pool. A slot can hold one anonymous run for up to 30 minutes.
create table santa_v2.tickets (
 slot integer primary key check (slot between 0 and 16383),
 player uuid not null, run uuid not null, region text not null,
 route text not null, seed integer not null, started timestamptz not null,
 finished boolean not null default false
);
alter table santa_v2.cup enable row level security;
alter table santa_v2.tickets enable row level security;
revoke all on all tables in schema santa_v2 from public, anon, authenticated;

create function public.santa_v2_board() returns jsonb language sql stable security definer
set search_path='' as $$
 select jsonb_object_agg(region,jsonb_build_object('runs',runs,'average',
   coalesce(round(points::numeric/nullif(runs,0),1),0))) from santa_v2.cup
$$;

create function public.santa_v2_begin(p_player uuid,p_run uuid,p_region text,p_route text,p_seed integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare bucket int := hashtext(p_player::text) & 16383;
begin
 if p_player is null or p_run is null or p_seed is null or p_seed<0
    or p_region is null or p_region not in ('sg','my')
    or p_route is null or p_route not in ('lift','pole','cats','rain','train') then return false; end if;
 insert into santa_v2.tickets as t(slot,player,run,region,route,seed,started)
 values(bucket,p_player,p_run,p_region,p_route,p_seed,now())
 on conflict(slot) do update set player=p_player,run=p_run,region=p_region,
   route=p_route,seed=p_seed,started=now(),finished=false
 where (t.player=p_player and t.run<>p_run and t.started<=now()-interval '2 seconds')
    or t.started<now()-interval '30 minutes';
 return found;
end $$;

create function public.santa_v2_finish(p_player uuid,p_run uuid,p_moves text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t santa_v2.tickets; misses int:=0; n int:=length(p_moves); earned int;
begin
 if p_moves is null or p_moves !~ '^[012]{3,6}$' then return null; end if;
 select * into t from santa_v2.tickets
 where slot=(hashtext(p_player::text) & 16383) and player=p_player and run=p_run
   and not finished and started between now()-interval '30 minutes' and now()-interval '2 seconds'
 for update;
 if not found then return null; end if;
 for i in 1..n loop
   if misses=3 then return null; end if;
   if substr(p_moves,i,1)::int <> t.seed%3 then misses:=misses+1; end if;
   t.seed:=t.seed/3;
 end loop;
 if misses<3 and n<>6 then return null; end if;
 earned:=(n-misses)*15+case when misses<3 then 10 else 0 end;
 update santa_v2.tickets set finished=true where slot=t.slot;
 update santa_v2.cup set runs=runs+1,points=points+earned where region=t.region;
 return public.santa_v2_board();
end $$;
revoke all on function public.santa_v2_board(),public.santa_v2_begin(uuid,uuid,text,text,integer),public.santa_v2_finish(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.santa_v2_board(),public.santa_v2_begin(uuid,uuid,text,text,integer),public.santa_v2_finish(uuid,uuid,text) to anon;
