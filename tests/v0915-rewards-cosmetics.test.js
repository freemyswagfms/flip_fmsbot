import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ui=()=>{const window={};runInNewContext(read('src/scripts/profile-cosmetics.js'),{window});return window.FLIPProfileCosmetics};
test('Duplicate artist names are collapsed without losing the currently selected database ID',()=>{
 const artists=[{id:'travis-scott',name:'Travis Scott'},{id:'travis-scott-2',name:'Travis Scott'},
 {id:'esdeekid',name:'EsDeeKid'},{id:'esdeekid-2',name:'  EsDeeKid  '},
 {id:'lil-uzi-vert',name:'Lil Uzi Vert'},{id:'lil-uzi-vert-2',name:'LIL UZI VERT'}];
 const html=ui().profileSettings({favorite_artist:{id:'travis-scott-2'},badges:[]},artists,{online:true});
 assert.equal((html.match(/>Travis Scott<\/option>/g)||[]).length,1);
 assert.match(html,/value="travis-scott-2" selected/);
 assert.equal((html.match(/value="esdeekid(?:-2)?"/g)||[]).length,1);
 assert.equal((html.match(/value="lil-uzi-vert(?:-2)?"/g)||[]).length,1);
 assert.equal(artists.length,6);
});
test('New cosmetics render in shop, identity and independent effect slot without losing previous items',()=>{
 const c=ui(),items=[{kind:'background',id:'lucy-wired',name:'LUCY WIRED',price:650},
 {kind:'profile_effect',id:'dream-glow',name:'DREAM GLOW',price:550},
 {kind:'avatar_frame',id:'void-ring',name:'VOID RING',price:550},
 {kind:'showcase_skin',id:'wired-grid',name:'WIRED GRID',price:500}];
 const profile={appearance:{background:'lucy-wired',profile_effect:'dream-glow',avatar_frame:'void-ring',showcase_skin:'wired-grid',frame_color:'pink'}};
 const html=c.shop({shop:{items,owned:['dream-glow']},profile,online:true});
 for(const id of items.map(x=>x.id))assert.match(html,new RegExp(id));
 assert.match(html,/ЭФФЕКТЫ ПРОФИЛЯ/);
 assert.match(html,/data-cosmetic-reset-kind="profile_effect"/);
 const cl=c.classes(profile);
 for(const str of ['flip-bg-lucy-wired','flip-effect-dream-glow','flip-frame-void-ring','flip-scene-wired-grid','flip-color-pink'])assert.ok(cl.includes(str));
 assert.equal(c.safe('background','pastel-dream'),'pastel-dream');
 assert.equal(c.safe('avatar_frame','neon-ring'),'neon-ring');
 const css=read('src/styles/cosmetics-v0915.css');
 for(const id of items.map(x=>x.id))assert.ok(css.includes(id));
});
test('Resource receipt groups server-recorded F, XP and actual level bonuses without awarding anything locally',()=>{
 const window={};runInNewContext(read('src/scripts/admin-reward-reveal.js'),{window});
 const r=window.FLIPAdminReward;
 const f=r.normalize({id:1,kind:'admin_reward',read:false,details:{kind:'f',amount:500}});
 const xp=r.normalize({id:2,kind:'admin_reward',read:false,details:{kind:'xp',amount:120,level_before:4,level_after:5,level_f:80,bonus_packs:0}});
 assert.deepEqual(JSON.parse(JSON.stringify(r.summarize([f,xp]))),{f:500,xp:120,level:5,levelF:80,packs:0});
 assert.equal(r.normalize({id:3,kind:'admin_reward',read:true,details:{kind:'f',amount:5}}),null);
 assert.equal(r.normalize({id:3,kind:'admin_reward',read:false,details:{kind:'f',amount:-1}}),null);
 assert.match(read('src/scripts/app.js'),/onAcknowledge:id=>bridge\.markEventsRead\(id\)/);
 assert.match(read('src/scripts/delivery-reveal.js'),/FLIPAdminReward\?\.isOpen/);
});
test('Migration preserves authenticated server ownership and never backfills old resource grants',()=>{
 const sql=read('sql/027_flip_v0915_rewards_cosmetics.sql');
 assert.match(sql,/profile_effect_id text/);
 assert.match(sql,/on conflict \(id\) do nothing/);
 assert.match(sql,/admin-resource:/);
 assert.match(sql,/v_balance-v_player.balance/);
 assert.match(sql,/on conflict\(event_key\) do nothing/);
 assert.doesNotMatch(sql,/delete from public.flip_cosmetic_ownership/i);
 assert.match(read('api/flip.js'),/\['background','avatar_frame','showcase_skin','profile_effect','title'\]/);
 const html=read('index.html');assert.match(html,/cosmetics-v0915.css\?v=0.9.16/);
 assert.match(html,/admin-reward-reveal.js\?v=0.9.16/);
});
