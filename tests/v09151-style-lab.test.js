import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ui=()=>{const window={};runInNewContext(read('src/scripts/profile-cosmetics.js'),{window});return window.FLIPProfileCosmetics};
test('Style Lab has accessible filters, search, preview purchase and descriptive names',()=>{
 const c=ui(),items=[{id:'lucy-wired',kind:'background',name:'LUCY WIRED',price:650},{id:'void-ring',kind:'avatar_frame',name:'VOID RING',price:550}];
 const html=c.shop({shop:{items,owned:[]},profile:{appearance:{}},previewId:'lucy-wired',online:true});
 assert.match(html,/data-cosmetic-search/);
 assert.match(html,/data-cosmetic-category-filter="avatar_frame"/);
 assert.match(html,/data-cosmetic-ownership-filter="owned"/);
 assert.match(html,/data-cosmetic-count/);
 assert.match(html,/FROST CIRCUIT/);
 assert.doesNotMatch(html,/LUCY WIRED/);
 assert.match(html,/Вращающийся световой контур/);
 assert.match(html,/flip-cosmetic-trial-action/);
 assert.match(html,/data-cosmetic-buy="lucy-wired"/);
});
test('Category, ownership and query filters combine and restore without changing entitlements',()=>{
 const c=ui();
 const item=(owned,search)=>({dataset:{owned:String(owned),search},hidden:false});
 const a=item(true,'frost circuit ледяные линии'),b=item(false,'candy cloud'),d=item(false,'void ring');
 const group=(category,items)=>({dataset:{cosmeticGroup:category},hidden:false,querySelectorAll:()=>items});
 const g=group('background',[a,b]),h=group('avatar_frame',[d]);
 const counter={textContent:''},empty={hidden:true};
 const root={querySelectorAll(selector){return selector==='[data-cosmetic-group]'?[g,h]:selector==='[data-cosmetic-item]'?[a,b,d]:[];},querySelector(selector){return selector==='[data-cosmetic-count]'?counter:empty;}};
 c.filter(root,'category','background');assert.equal(d.hidden,true);assert.equal(counter.textContent,'2 / 3');
 c.filter(root,'ownership','owned');assert.equal(b.hidden,true);assert.equal(a.hidden,false);
 c.filter(root,'query','unknown');assert.equal(empty.hidden,false);
 c.filter(root,'query','ледяные');assert.equal(a.hidden,false);assert.equal(empty.hidden,true);
 c.filter(root,'category','all');c.filter(root,'ownership','all');c.filter(root,'query','');
 assert.equal(counter.textContent,'3 / 3');assert.equal(a.dataset.owned,'true');
});
test('Statistics wrapper never paints its gaps and new skins have independent panel and tile colors',()=>{
 const css=read('src/styles/shop-v09151.css');
 assert.match(css,/\.flip-profile-lower\[class\*="flip-scene-"\]\{background:transparent!important/);
 for(const id of ['wired-grid','night-void','pastel-gallery','scarlet-display','acid-display','glass-bloom']){
  assert.match(css,new RegExp('flip-profile-lower\\.flip-scene-'+id+'\\{--lower-panel:[^}]+--lower-tile:'));
 }
});
test('Frame previews use visible distinct animations and preserve photo masking and reduced motion',()=>{
 const css=read('src/styles/shop-v09151.css');
 for(const a of ['flipV16Orbit','flipV16Wave','flipV16Breath','flipV16Glitch','flipV16Flash'])assert.ok(css.includes('@keyframes '+a));
 assert.match(css,/mask-composite:exclude/);assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/flip-leader-frame-soft-blush/);assert.match(css,/flip-leader-frame-void-ring/);
 assert.match(read('src/scripts/app.js'),/data-cosmetic-category-filter/);
 assert.match(read('src/scripts/app.js'),/data-cosmetic-search/);
 assert.match(read('index.html'),/shop-v09151.css\?v=0.9.15.1/);
});
