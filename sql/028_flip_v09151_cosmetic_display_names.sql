-- Rename display labels only: retain IDs, ownership, equipped preferences and prices.
update public.flip_cosmetic_catalog set name=case id
 when 'lucy-wired' then 'FROST CIRCUIT'
 when 'hollis-void' then 'MIDNIGHT FREQUENCY'
 when 'pantheress-air' then 'CANDY CLOUD'
 when 'opium-static' then 'OBSIDIAN STATIC'
 else name end
where id in ('lucy-wired','hollis-void','pantheress-air','opium-static');