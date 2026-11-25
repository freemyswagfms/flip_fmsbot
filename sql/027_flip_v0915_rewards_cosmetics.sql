-- FLIP 0.9.15: additive cosmetics, independent effect slot, and durable admin-reward notifications.
-- Existing entitlements and card IDs are not modified. New receipts are created only by new grants.
begin;
alter table public.flip_cosmetic_catalog drop constraint flip_cosmetic_catalog_kind_check;
alter table public.flip_cosmetic_catalog add constraint flip_cosmetic_catalog_kind_check
 check (kind in ('background','avatar_frame','showcase_skin','title','profile_effect'));
alter table public.flip_profile_settings add column if not exists profile_effect_id text
 references public.flip_cosmetic_catalog(id);
alter table public.flip_user_events drop constraint flip_user_events_kind_check;
alter table public.flip_user_events add constraint flip_user_events_kind_check check (kind in (
 'trade_offer','trade_counteroffer','trade_accepted','trade_declined','trade_cancelled','trade_countered',
 'drop','pack','achievement_claim','gift_received','gift_sent','currency_offer','currency_accepted',
 'currency_declined','currency_cancelled','admin_reward'));
insert into public.flip_cosmetic_catalog(id,kind,name,price,sort_order,active) values
 ('lucy-wired','background','LUCY WIRED',650,31,true),
 ('hollis-void','background','HOLLIS VOID',700,32,true),
 ('pantheress-air','background','PANTHERESS AIR',550,33,true),
 ('opium-static','background','OPIUM STATIC',700,34,true),
 ('red-signal','background','RED SIGNAL',500,35,true),
 ('acid-system','background','ACID SYSTEM',450,36,true),
 ('wired-grid','showcase_skin','WIRED GRID',500,41,true),
 ('night-void','showcase_skin','NIGHT VOID',650,42,true),
 ('pastel-gallery','showcase_skin','PASTEL GALLERY',500,43,true),
 ('scarlet-display','showcase_skin','SCARLET DISPLAY',600,44,true),
 ('acid-display','showcase_skin','ACID DISPLAY',450,45,true),
 ('glass-bloom','showcase_skin','GLASS BLOOM',600,46,true),
 ('void-ring','avatar_frame','VOID RING',550,51,true),
 ('soft-blush','avatar_frame','SOFT BLUSH',350,52,true),
 ('glitch-signal','avatar_frame','GLITCH SIGNAL',650,53,true),
 ('neon-pulse','avatar_frame','NEON PULSE',550,54,true),
 ('soft-particles','profile_effect','SOFT PARTICLES',350,61,true),
 ('light-sweep','profile_effect','LIGHT SWEEP',400,62,true),
 ('dust-haze','profile_effect','DUST HAZE',350,63,true),
 ('screen-static','profile_effect','SCREEN STATIC',450,64,true),
 ('tiny-sparks','profile_effect','TINY SPARKS',500,65,true),
 ('dream-glow','profile_effect','DREAM GLOW',550,66,true)
on conflict (id) do nothing;
-- Modify only the relevant clauses of the currently deployed RPCs, preserving
-- security, XP progression, other profile fields, and server-only privileges.
do $migration$
declare d text; n text;
begin
 d:=pg_get_functiondef('public.flip_profile_equip(bigint,text,text)'::regprocedure);
 n:=replace(d,'''background'',''avatar_frame'',''showcase_skin'',''title''',
              '''background'',''avatar_frame'',''showcase_skin'',''title'',''profile_effect''');
 if n=d then raise exception 'Unexpected profile equip kinds'; end if;
 d:=n;
 n:=replace(d,'title_id=CASE WHEN p_kind=''title'' THEN p_item_id ELSE title_id END,',
             'title_id=CASE WHEN p_kind=''title'' THEN p_item_id ELSE title_id END, profile_effect_id=CASE WHEN p_kind=''profile_effect'' THEN p_item_id ELSE profile_effect_id END,');
 if n=d then raise exception 'Unexpected profile equip update'; end if;
 execute n;
 d:=pg_get_functiondef('public.flip_public_profile(uuid)'::regprocedure);
 n:=replace(d,'''title'',st.title_id)', '''title'',st.title_id,''profile_effect'',st.profile_effect_id)');
 if n=d then raise exception 'Unexpected public profile appearance'; end if;
 execute n;
 d:=pg_get_functiondef('public.flip_admin_grant_resource(bigint,bigint,text,integer,text,uuid)'::regprocedure);
 n:=replace(d,$old$  return jsonb_build_object('ok',true,'replayed',false,'kind',p_kind,'amount',p_amount,$old$,
$new$  insert into public.flip_user_events(telegram_id,event_key,kind,details,is_notification)
    values(p_recipient_id,'admin-resource:'||p_request_id::text,'admin_reward',
     jsonb_build_object('kind',p_kind,'amount',p_amount,
       'level_before',v_player.level,'level_after',v_level,
       'level_f',case when p_kind='xp' then v_balance-v_player.balance else 0 end,
       'bonus_packs',v_bonus_packs-v_player.bonus_packs),true)
    on conflict(event_key) do nothing;
  return jsonb_build_object('ok',true,'replayed',false,'kind',p_kind,'amount',p_amount,$new$);
 if n=d then raise exception 'Unexpected admin grant body'; end if;
 execute n;
end;
$migration$;
-- Reassert service-only access; no new client-side grants.
revoke all on function public.flip_admin_grant_resource(bigint,bigint,text,integer,text,uuid) from public,anon,authenticated;
grant execute on function public.flip_admin_grant_resource(bigint,bigint,text,integer,text,uuid) to service_role;
revoke all on function public.flip_profile_equip(bigint,text,text),public.flip_public_profile(uuid) from public,anon,authenticated;
grant execute on function public.flip_profile_equip(bigint,text,text),public.flip_public_profile(uuid) to service_role;
commit;
