/* FLIP v0.9.9 — curated, server-owned profile cosmetics.
 * Artwork is CSS/SVG only. The browser never grants entitlements or F.
 */
(()=>{
 'use strict';
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=n=>Number(n||0).toLocaleString('ru-RU',{maximumFractionDigits:2});
 const types=['background','avatar_frame','showcase_skin','profile_effect','title'];
 const cosmeticNames={
  'lucy-wired':'LUCY WIRED',
  'hollis-void':'HOLLIS VOID',
  'pantheress-air':'PANTHERESS AIR',
  'opium-static':'OPIUM STATIC',
  'red-signal':'RED SIGNAL',
  'acid-system':'ACID SYSTEM',
  'wired-grid':'WIRED GRID',
  'night-void':'NIGHT VOID',
  'pastel-gallery':'PASTEL GALLERY',
  'scarlet-display':'SCARLET DISPLAY',
  'acid-display':'ACID DISPLAY',
  'glass-bloom':'GLASS BLOOM',
  'void-ring':'VOID RING',
  'soft-blush':'SOFT BLUSH',
  'glitch-signal':'GLITCH SIGNAL',
  'neon-pulse':'NEON PULSE',
  'soft-particles':'SOFT PARTICLES',
  'light-sweep':'LIGHT SWEEP',
  'dust-haze':'DUST HAZE',
  'screen-static':'SCREEN STATIC',
  'tiny-sparks':'TINY SPARKS',
  'dream-glow':'DREAM GLOW',
  'acid-signal':'ACID SIGNAL','midnight-grid':'MIDNIGHT GRID','redline':'REDLINE',
  'lunar-haze':'LUNAR HAZE','prism-shift':'PRISM SHIFT',
  'neon-ring':'NEON RING','liquid-chrome':'LIQUID CHROME','pulse':'PULSE',
  'glass-cabinet':'GLASS CABINET','black-chrome':'BLACK CHROME','red-velvet':'RED VELVET',
  'blush-gallery':'BLUSH GALLERY','pastel-dream':'PASTEL DREAM','aurora-flow':'AURORA FLOW',
  'midnight-vault':'MIDNIGHT VAULT','prism-chamber':'PRISM CHAMBER',
  'archive-hunter':'ARCHIVE HUNTER','no-skips':'NO SKIPS','day-one':'DAY ONE'
 };
 const allowedKinds={
  background:new Set(['acid-signal','midnight-grid','redline','pastel-dream','lunar-haze','prism-shift','lucy-wired','hollis-void','pantheress-air','opium-static','red-signal','acid-system']),
  avatar_frame:new Set(['neon-ring','liquid-chrome','pulse','aurora-flow','void-ring','soft-blush','glitch-signal','neon-pulse']),
  showcase_skin:new Set(['glass-cabinet','black-chrome','red-velvet','blush-gallery','midnight-vault','prism-chamber','wired-grid','night-void','pastel-gallery','scarlet-display','acid-display','glass-bloom']),
  profile_effect:new Set(['soft-particles','light-sweep','dust-haze','screen-static','tiny-sparks','dream-glow']),
  title:new Set(['archive-hunter','no-skips','day-one'])
 };
 const kinds={
  background:'ФОНЫ ПРОФИЛЯ',avatar_frame:'РАМКИ АВАТАРА',
  showcase_skin:'ОФОРМЛЕНИЯ ВИТРИНЫ',profile_effect:'ЭФФЕКТЫ ПРОФИЛЯ',title:'ТИТУЛЫ ИГРОКА'
 };
 const kindTag={background:'BG',avatar_frame:'FRAME',showcase_skin:'SHOWCASE',profile_effect:'EFFECT',title:'TITLE'};
 const frameColors=[
  ['green','Зелёный'],['pink','Розовый'],['red','Красный'],
  ['orange','Оранжевый'],['blue','Синий'],['white','Белый'],
  ['violet','Фиолетовый'],['cyan','Голубой'],['rgb','RGB'],['glitch','Глитч']
 ];
 const safeColor=color=>frameColors.some(([key])=>key===color)?color:'green';
 const frameColorPicker=profile=>{
  const color=safeColor(profile?.appearance?.frame_color);
  return '<section class="flip-frame-palette"><div class="flip-frame-palette-top">'+
    '<strong>ЦВЕТ РАМКИ</strong><span>БЕСПЛАТНО</span></div>'+
    '<div class="flip-frame-swatches" role="group" aria-label="Цвет рамки">'+
    frameColors.map(([key,label])=>
      '<button type="button" data-profile-frame-color="'+key+'" aria-label="'+label+
      '" aria-pressed="'+String(color===key)+'" title="'+label+'" class="flip-frame-swatch flip-color-'+key+
      (color===key?' active':'')+'"><span></span></button>').join('')+'</div></section>';
 };
 const safe=(kind,id)=>allowedKinds[kind]?.has(id)?id:null;
 const classes=(profile,override=null)=>{
  const p=profile?.appearance||{};
  const o=override&&allowedKinds[override.kind]?.has(override.id)?
    {...p,[override.kind]:override.id}:p;
  return ['flip-profile-themed',
   o.background?'flip-bg-'+safe('background',o.background):'flip-bg-default',
   o.avatar_frame?'flip-frame-'+safe('avatar_frame',o.avatar_frame):'flip-frame-default',
   o.showcase_skin?'flip-scene-'+safe('showcase_skin',o.showcase_skin):'flip-scene-default',
   o.profile_effect&&safe('profile_effect',o.profile_effect)?'flip-effect-'+o.profile_effect:'flip-effect-default',
   'flip-color-'+safeColor(o.frame_color)].join(' ');
 };
 function identity({profile,name,handle,avatar,level,xp=0,xpToNext=null,publicMode=false,tradePublicId=null,override=null}){
  const item=override&&override.kind==='title'?override.id:profile?.appearance?.title;
  const title=safe('title',item)?cosmeticNames[item]:null;
  const artist=profile?.favorite_artist?.name||'';
  // Live values are supplied by flip_public_profile / flip_snapshot.
  // Fallback threshold follows the same server progression rule.
  const currentXp=Math.max(0,Number(xp)||0);
  const threshold=Math.max(1,Number(xpToNext)||
    (100+50*(Math.max(1,Number(level)||1)-1)));
  const progress=Math.min(100,Math.max(0,100*currentXp/threshold));
  return '<section class="flip-identity '+esc(classes(profile,override))+'">'+
   '<div class="flip-identity-art" aria-hidden="true"><i></i><i></i><i></i></div>'+
   '<div class="flip-identity-top"><span>FLIP / COLLECTOR</span>'+
   (publicMode?(tradePublicId?
     '<button class="flip-identity-trade" type="button" data-profile-trade="'+
      esc(tradePublicId)+'" aria-label="Предложить обмен с '+esc(name||'игроком')+'">'+
      'ОБМЕН <span aria-hidden="true">↗</span></button>':
     '<span>PLAYER PROFILE</span>'):'<span>YOUR IDENTITY</span>')+'</div>'+
   '<div class="flip-identity-row"><div class="flip-identity-avatar">'+avatar+'</div>'+
   '<div class="flip-identity-meta"><strong>'+esc(name||'FLIP PLAYER')+'</strong>'+
   '<small class="flip-identity-handle">'+esc(handle||'')+'</small>'+
   (title?'<span class="flip-identity-title">'+esc(title)+'</span>':'')+
   '<div class="flip-identity-level"><span>LVL '+fmt(level)+'</span>'+
   '<span>'+fmt(profile?.cp)+' CP</span></div></div></div>'+
   (artist?'<div class="flip-identity-favorite"><span>♪</span> '+esc(artist)+'</div>':'')+
   '<div class="flip-identity-progress" role="progressbar" aria-label="Прогресс уровня"'+
    ' aria-valuemin="0" aria-valuemax="'+esc(threshold)+'"'+
    ' aria-valuenow="'+esc(Math.min(currentXp,threshold))+'">'+
    '<div style="width:'+progress+'%"></div></div>'+
    '<div class="flip-identity-progress-caption"><span>'+
    fmt(currentXp)+' / '+fmt(threshold)+' XP</span>'+
    (publicMode?'':'<span>СЛЕДУЮЩИЙ УРОВЕНЬ · +30 F</span>')+'</div>'+
   '</section>';
 }
 function profileSettings(profile,artists,{online=false}={}){
  if(!online)return '';
  const favorite=profile?.favorite_artist?.id||'';
  const unique=new Map();
  for(const a of Array.isArray(artists)?artists:[]){
   if(!a||a.active===false||!a.id||typeof a.name!=='string')continue;
   const key=a.name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
   if(!key)continue;
   const previous=unique.get(key);
   if(!previous||a.id===favorite||(previous.id!==favorite&&String(a.id).localeCompare(String(previous.id))<0))
     unique.set(key,a);
  }
  const all=[...unique.values()].sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'})).slice(0,150);
  const badges=Array.isArray(profile?.badges)?profile.badges:[];
  const pinned=profile?.pinned_badges||[];
  const select=(slot)=>{
   const value=pinned.find(x=>Number(x.slot)===slot)?.code||'';
   return '<label class="flip-profile-pin-select"><span>ЗНАЧОК '+slot+'</span>'+
     '<select data-profile-pin="'+slot+'"><option value="">НЕ ЗАКРЕПЛЁН</option>'+
     badges.map(b=>'<option value="'+esc(b.code)+'" '+(b.code===value?'selected':'')+'>'+
       esc(b.title)+'</option>').join('')+'</select></label>';
  };
  return '<section class="content-card flip-profile-settings">'+
    '<div class="flip-profile-heading"><h3>МОЙ СТИЛЬ</h3>'+
      '<button type="button" data-profile-open-cosmetics>КОСМЕТИКА ↗</button></div>'+
    '<label class="flip-profile-favorite-select"><span>ЛЮБИМЫЙ АРТИСТ</span>'+
    '<select data-profile-favorite><option value="">НЕ ВЫБРАН</option>'+
    all.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===favorite?'selected':'')+'>'+
      esc(a.name)+'</option>').join('')+'</select></label>'+
    '<div class="flip-profile-pin-grid">'+[1,2,3].map(select).join('')+'</div>'+
    '</section>';
 }
 function featuredBadges(profile){
  const badges=Array.isArray(profile?.pinned_badges)?profile.pinned_badges:[];
  if(!badges.length)return '';
  return '<section class="flip-profile-featured"><div class="flip-profile-heading">'+
   '<h3>ЗНАКИ ОТЛИЧИЯ</h3><span>'+badges.length+' / 3</span></div>'+
   '<div class="flip-profile-featured-grid">'+badges.map(b=>
    '<div class="flip-profile-featured-badge"><b>'+esc(b.symbol||'✦')+'</b>'+
    '<span>'+esc(b.title)+'</span></div>').join('')+'</div></section>';
 }
 function shop({shop,profile,player,online=false,busy=false,previewId=null}={}){
  const items=(Array.isArray(shop?.items)?shop.items:[]).filter(item=>safe(item.kind,item.id));
  const owned=new Set(Array.isArray(shop?.owned)?shop.owned:[]);
  const equipped=profile?.appearance||{};
  const frameColor=safeColor(profile?.appearance?.frame_color);
  const rawAvatar=player?.telegramAvatarUrl;
  const photo=typeof rawAvatar==='string'&&/^https:\/\/[^"'<> ]+$/.test(rawAvatar)?
    '<img src="'+esc(rawAvatar)+'" alt="" decoding="async" referrerpolicy="no-referrer">':'F';
  const groups=types.map(type=>{
   const list=items.filter(item=>item.kind===type);
   return '<section class="flip-cosmetic-category"><div class="flip-cosmetic-category-head">'+
    '<h4>'+kinds[type]+'</h4>'+
 (equipped[type]?'<button type="button" class="flip-cosmetic-reset" data-cosmetic-reset-kind="'+type+'">СБРОСИТЬ ✕</button>':'<span>'+list.length+' '+(list.length===1?'ПРЕДМЕТ':list.length>=2&&list.length<=4?'ПРЕДМЕТА':'ПРЕДМЕТОВ')+'</span>')+'</div>'+
    (type==='avatar_frame'?frameColorPicker(profile):'')+
    '<div class="flip-cosmetic-grid">'+list.map(item=>{
      const selected=previewId===item.id,has=owned.has(item.id);
      const active=equipped[type]===item.id;
      const frameSample=type==='avatar_frame';
      return '<article class="flip-cosmetic-item '+(selected?'is-previewing ':'')+
       (active?'is-equipped':'')+'"><button type="button" class="flip-cosmetic-preview-btn" '+
        'data-cosmetic-preview="'+esc(item.id)+'" aria-label="Примерить '+esc(item.name)+'">'+
        '<span class="flip-cosmetic-sample flip-sample-'+esc(item.id)+
        (frameSample?' flip-frame-'+esc(item.id)+' flip-color-'+frameColor:type==='profile_effect'?' flip-effect-'+esc(item.id):'')+'">'+
        (frameSample?
          '<span class="flip-identity-avatar flip-cosmetic-sample-avatar"><span class="flip-cosmetic-preview-avatar">'+photo+'</span></span>':
          '<span class="flip-cosmetic-sample-mark">F<span>.</span></span>')+'</span>'+
        '<span class="flip-cosmetic-name">'+esc(item.name)+'</span>'+
        '<small>'+esc(kindTag[type])+'</small></button>'+
        (active?'<span class="flip-cosmetic-owned is-equipped">ПРИМЕНЕНО ✓</span>':
        has?'<button type="button" class="flip-cosmetic-equip" data-cosmetic-equip="'+
          esc(item.id)+'" '+(busy?'disabled':'')+'>ПРИМЕНИТЬ ↗</button>':
        '<button type="button" class="flip-cosmetic-buy" data-cosmetic-buy="'+
        esc(item.id)+'" '+(!online||busy?'disabled':'')+'>'+fmt(item.price)+' F · КУПИТЬ</button>')+
        '</article>';
   }).join('')+'</div></section>';
  }).join('');
  const trial=items.find(i=>i.id===previewId)||null;
  const balance=shop?.balance??player?.balance??0;
  const displayName=player?.telegramName||profile?.first_name||'FLIP PLAYER';
  const currentTitle=trial?.kind==='title'?trial.id:profile?.appearance?.title;
  const title=safe('title',currentTitle)?cosmeticNames[currentTitle]:'';
  const slots=Array.isArray(profile?.slots)?profile.slots.slice(0,3):[];
  const thumbs=slots.map(slot=>{
    const parts=String(slot.card_id||'').split('/');
    const data=parts.length===3?window.FLIPCatalog?.getCard(...parts):null;
    return data?.art?'<span><img src="'+esc(data.art)+'" alt="" loading="lazy"></span>':
      '<span class="flip-cosmetic-mini-empty">+</span>';
  }).join('');
  return '<div class="flip-cosmetic-store">'+
   '<section class="flip-cosmetic-hero '+esc(classes(profile,trial))+'">'+
    '<div class="flip-cosmetic-hero-head"><span>FLIP / IDENTITY</span>'+
    '<span>COLLECT YOUR LOOK</span></div>'+
    '<div class="flip-cosmetic-hero-preview"><span class="flip-identity-avatar flip-cosmetic-preview-shell"><span class="flip-cosmetic-preview-avatar">'+photo+'</span></span>'+
    '<div><small>ПРИМЕРКА НА ПРОФИЛЕ</small><strong>'+esc(displayName)+'</strong>'+
    '<span>'+esc(title||trial?.name||'ТВОЙ СТИЛЬ')+'</span></div></div>'+
    '<div class="flip-cosmetic-mini-showcase">'+thumbs+'</div>'+
    '<div class="flip-cosmetic-hero-bottom"><span>'+items.length+' ПРЕДМЕТОВ · 5 КАТЕГОРИЙ</span>'+
    (trial?'<button type="button" data-cosmetic-clear-preview>СБРОСИТЬ ПРИМЕРКУ ✕</button>':'')+
    '</div></section>'+
    '<section class="flip-cosmetic-slot-panel"><div class="flip-cosmetic-slot-icon">▦</div>'+
    '<div class="flip-cosmetic-slot-copy"><strong>РАСШИРЬ ВИТРИНУ</strong>'+
    '<small>'+Math.max(3,Number(shop?.slot_count)||3)+' / 6 МЕСТ ОТКРЫТО</small></div>'+
    (Math.min(6,Math.max(3,Number(shop?.slot_count)||3))<6?'<button data-cosmetic-buy-slot type="button" '+
      (!online||busy?'disabled':'')+'>'+fmt(shop?.next_slot_price)+' F ↗</button>':
      '<span class="flip-cosmetic-slot-max">МАКСИМУМ ✓</span>')+'</section>'+
    groups+'</div>';
 }
 window.FLIPProfileCosmetics={identity,profileSettings,featuredBadges,shop,
  safe,classes,cosmeticNames,frameColors,safeColor};
})();
