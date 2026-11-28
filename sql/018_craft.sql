-- FLIP 0.9.18: atomic ranked duplicate crafting, private audit and idempotency.
create table if not exists public.flip_crafts (
 telegram_id bigint not null references public.flip_players(telegram_id) on delete cascade,
 request_id uuid not null, mode text not null check(mode in ('random','target')),
 materials text[] not null, result_card_id text not null references public.flip_cards(id),
 created_at timestamptz not null default now(), primary key(telegram_id,request_id)
);
alter table public.flip_crafts enable row level security;
revoke all on public.flip_crafts from public, anon, authenticated;
grant select,insert on public.flip_crafts to service_role;
create or replace function public.flip_craft_history(p_telegram_id bigint) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('total',(select count(*) from public.flip_crafts where telegram_id=p_telegram_id),
 'spent',(select coalesce(sum(cardinality(materials)),0) from public.flip_crafts where telegram_id=p_telegram_id),
 'legendary',(select count(*) from public.flip_crafts f join public.flip_cards c on c.id=f.result_card_id where f.telegram_id=p_telegram_id and c.rarity='legendary'),
 'mythic',(select count(*) from public.flip_crafts f join public.flip_cards c on c.id=f.result_card_id where f.telegram_id=p_telegram_id and c.rarity='mythic'),
 'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from
 (select mode,materials,result_card_id,created_at from public.flip_crafts where telegram_id=p_telegram_id order by created_at desc limit 30)x),'[]'::jsonb));
$$;
create or replace function public.flip_craft(p_telegram_id bigint,p_request_id uuid,p_mode text,p_materials text[]) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare old public.flip_crafts%rowtype; m record; c public.flip_cards%rowtype;
 r text; next_r text; result_id text; required int; affected int; target_artist text; target_release text;
begin
 if p_request_id is null or p_mode is null or p_mode not in ('random','target') then raise exception 'CRAFT_BAD_INPUT'; end if;
 required:=case when p_mode='random' then 5 else 6 end;
 if cardinality(p_materials) is distinct from required or array_position(p_materials,null) is not null then raise exception 'CRAFT_BAD_INPUT';end if;
 perform 1 from public.flip_players where telegram_id=p_telegram_id for update;
 if not found then raise exception 'ACCOUNT_NOT_FOUND';end if;
 if public.flip_player_is_banned(p_telegram_id) then raise exception 'CRAFT_BAD_INPUT';end if;
 select * into old from public.flip_crafts where telegram_id=p_telegram_id and request_id=p_request_id;
 if found then
  if old.mode<>p_mode or old.materials<>p_materials then raise exception 'DUPLICATE_REQUEST_ACTION';end if;
  return jsonb_build_object('card_id',old.result_card_id,'materials',old.materials,'state',public.flip_snapshot(p_telegram_id),'history',public.flip_craft_history(p_telegram_id));
 end if;
 for m in select id,count(*)::int as n from unnest(p_materials) as x(id) group by id order by id loop
  select * into c from public.flip_cards where id=m.id and active;
  if not found or c.rarity not in ('common','rare','epic','legendary') then raise exception 'CRAFT_BAD_INPUT';end if;
  if r is null then r:=c.rarity;target_artist:=c.artist_id;target_release:=c.release_id;
  elsif r<>c.rarity or (p_mode='target' and (target_artist<>c.artist_id or target_release<>c.release_id)) then raise exception 'CRAFT_BAD_INPUT';end if;
  perform 1 from public.flip_inventory where telegram_id=p_telegram_id and card_id=m.id and ranked_quantity>=m.n+1 for update;
  if not found then raise exception 'CRAFT_NOT_ENOUGH';end if;
 end loop;
 next_r:=case r when 'common' then 'rare' when 'rare' then 'epic' when 'epic' then 'legendary' when 'legendary' then 'mythic' end;
 select fc.id into result_id from public.flip_cards fc
 join public.flip_artists a on a.id=fc.artist_id and a.active
 join public.flip_releases rel on rel.artist_id=fc.artist_id and rel.id=fc.release_id and rel.active
 where fc.active and fc.rarity=next_r and (p_mode='random' or (fc.artist_id=target_artist and fc.release_id=target_release))
 order by public.flip_random() limit 1;
 if result_id is null then raise exception 'CRAFT_NO_RESULT';end if;
 for m in select id,count(*)::int as n from unnest(p_materials) as x(id) group by id order by id loop
  update public.flip_inventory set quantity=quantity-m.n,ranked_quantity=ranked_quantity-m.n
   where telegram_id=p_telegram_id and card_id=m.id and ranked_quantity>=m.n+1;
  get diagnostics affected=row_count;
  if affected<>1 then raise exception 'CRAFT_NOT_ENOUGH';end if;
 end loop;
 insert into public.flip_inventory(telegram_id,card_id,quantity,ranked_quantity,test_quantity) values(p_telegram_id,result_id,1,1,0)
 on conflict(telegram_id,card_id) do update set quantity=public.flip_inventory.quantity+1,ranked_quantity=public.flip_inventory.ranked_quantity+1;
 insert into public.flip_discoveries(telegram_id,card_id) values(p_telegram_id,result_id) on conflict do nothing;
 insert into public.flip_crafts(telegram_id,request_id,mode,materials,result_card_id) values(p_telegram_id,p_request_id,p_mode,p_materials,result_id);
 return jsonb_build_object('card_id',result_id,'materials',p_materials,'state',public.flip_snapshot(p_telegram_id),'history',public.flip_craft_history(p_telegram_id));
end;$$;
revoke all on function public.flip_craft(bigint,uuid,text,text[]) from public,anon,authenticated;
revoke all on function public.flip_craft_history(bigint) from public,anon,authenticated;
grant execute on function public.flip_craft(bigint,uuid,text,text[]) to service_role;
grant execute on function public.flip_craft_history(bigint) to service_role;
