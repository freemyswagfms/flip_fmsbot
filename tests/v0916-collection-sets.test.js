import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function runtime(){const ctx={window:{},URL};runInNewContext(read('src/scripts/catalog.js'),ctx);runInNewContext(read('src/scripts/collection.js'),ctx);return ctx.window}
function setup(){
 const {FLIPCatalog:c,FLIPCollection:u}=runtime();
 const artists=[{id:'don-toliver',name:'Don Toliver'},{id:'don-toliver-2',name:'  DON TOLIVER  '},{id:'esdeekid',name:'EsDeeKid'}];
 const releases=[{id:'alpha',artist_id:'don-toliver',title:'Alpha'},{id:'alpha',artist_id:'don-toliver-2',title:'Beta'},{id:'gamma',artist_id:'esdeekid',title:'Gamma'}];
 const cards=releases.flatMap(r=>c.rarities.map(rarity=>({artist_id:r.artist_id,release_id:r.id,rarity,active:true})));
 cards.push({artist_id:'don-toliver',release_id:'alpha',rarity:'hidden',active:true});
 c.importServerCatalog({artists,releases,cards});
 const a=c.getCard('don-toliver','alpha','rare'),b=c.getCard('don-toliver-2','alpha','epic');
 const state={received:[a,a,b],discovered:[a.id,b.id]};
 return {c,u,state,a,b};
}
test('Artist aliases collapse to a single row, but release and variant identities survive',()=>{
 const {c,u,state,a,b}=setup();
 const html=u.home(state);
 assert.equal((html.match(/data-collection-artist="don-toliver"/g)||[]).length,1);
 assert.doesNotMatch(html,/data-collection-artist="don-toliver-2"/);
 const detail=u.artist(state,'don-toliver');
 assert.match(detail,/Alpha/);assert.match(detail,/Beta/);
 assert.match(detail,/data-collection-release-artist="don-toliver-2"/);
 assert.match(u.release(state,'don-toliver-2','alpha'),/data-owned-card="don-toliver-2\/alpha\/epic"/);
 assert.equal(u.inventory(state).owned.get(a.id).count,2);
 assert.equal(u.inventory(state).owned.get(b.id).count,1);
 assert.equal(c.artists.length,3);
});
test('Set progress counts active distinct variants from all aliases, not duplicates or secret cards',()=>{
 const {c,u,state}=setup(),group=c.artistGroups().find(g=>g.id==='don-toliver');
 const p=u.setProgress(group,u.inventory(state).owned);
 assert.equal(p.total,10);assert.equal(p.found,2);assert.equal(p.pct,20);assert.equal(p.completed,0);
 assert.equal(p.rarities.find(r=>r.id==='rare').found,1);
 assert.equal(p.rarities.find(r=>r.id==='epic').found,1);
 const html=u.artist(state,'don-toliver-2');
 assert.match(html,/ДИСКОГРАФИЯ/);assert.match(html,/25%/);assert.match(html,/100%/);
 assert.match(u.artist(state,'esdeekid'),/Gamma/);
 assert.doesNotMatch(u.release(state,'esdeekid','gamma'),/data-owned-card=/);
});
test('Inactive and unavailable variants cannot create artificial targets',()=>{
 const {FLIPCatalog:c,FLIPCollection:u}=runtime();
 c.importServerCatalog({artists:[{id:'test-artist',name:'Test Artist'}],releases:[{artist_id:'test-artist',id:'test-release',title:'Test Release'}],cards:[{artist_id:'test-artist',release_id:'test-release',rarity:'rare',active:true},{artist_id:'test-artist',release_id:'test-release',rarity:'epic',active:false}]});
 const p=u.setProgress(c.artistGroups()[0],new Map());
 assert.equal(p.total,1);assert.equal(p.found,0);
});
