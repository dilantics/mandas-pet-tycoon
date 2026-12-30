// Plays the rules without a picture. Run with: npm test
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),R=require(path.join(root,'rules.js'));
const art=new Function(fs.readFileSync(path.join(root,'art.js'),'utf8')+';return{SPR,HATS,SHIRTS,BOSS_ART}')();
const run=(S,secs)=>{for(let t=0;t<secs;t+=.1)R.tick(S,.1);R.event.length=0};
const SPOT={oven:2,dig:6,coop:4,hive:5,garden:3,shop:7,stage:1,copy:0};
// a tower with n finished regions and every room built in the current one
function tower(n){
  const S=R.newGame();S.bosses=n;S.rooms=Array.from({length:8*(n+1)},()=>({}));
  for(let k=0;k<=n;k++)for(const t in SPOT){const i=k*8+SPOT[t],a=R.born(S,R.RECIPES.platter.loves[k%3]);S.animals.push(a);S.rooms[i]={type:t,lv:3,w:[a.id],p:0,n:0}}
  return S;
}
const feedBoss=S=>{const o=R.bossOrder(S);for(const k in o)S.dishes[k]=o[k];S.food.pie=R.mealPies(S);assert.equal(R.startMeal(S),true);while(S.phase==='cook')S.rooms.forEach((r,i)=>R.addDish(S,i,1));run(S,10)};

test('every animal, boss and costume has art, and every animal loves exactly one dish',()=>{
  const loved=R.BOOK.flatMap(k=>R.RECIPES[k].loves);
  for(const s of Object.keys(R.SPECIES)){assert.ok(art.SPR[s]&&art.SPR[s+'_icon'],s);assert.equal(loved.filter(x=>x===s).length,1,s)}
  for(const k of R.BOOK)assert.ok(R.RECIPES[k].loves.length,k);
  for(const b of R.BOSSES)assert.ok(art.BOSS_ART[b.id]?.f.idle&&art.BOSS_ART[b.id].f.idle2,b.id);
  for(const w of[...art.HATS,...art.SHIRTS])assert.ok(R.WEAR_COST[w.id],w.id);
});
test('every boss order uses the newest room, and nothing that is not open yet',()=>{
  const S=R.newGame(),uses=k=>[...Object.keys(R.RECIPES[k].need),...Object.keys(R.RECIPES[k].dish||{}).flatMap(uses)];
  R.BOSSES.forEach((b,n)=>{S.bosses=n;const o=b.order.split(' '),t=R.newRoom(n);for(const k of o)assert.ok(R.within(S,k),b.name+' asks for '+k);
    if(t)assert.ok(o.flatMap(uses).some(f=>f===R.ROOMS[t].makes||f===R.ROOMS[t].rare),b.name+' skips the '+t)});
  for(const f in R.FOODS)assert.equal(R.TYPES.filter(t=>R.ROOMS[t].makes===f||R.ROOMS[t].rare===f).length,1,f);
  for(const f in R.FOODS)assert.ok(R.BOOK.some(k=>R.RECIPES[k].need[f]),'nothing uses '+f);
});
test('one new room opens per region, and its lot can not be used up',()=>{
  const S=tower(0);for(let n=1;n<=10;n++){S.bosses=n;assert.equal(R.unlocked(S).length,8+n);while(S.rooms.length<8*(n+1))S.rooms.push({});const t=R.newRoom(n);
    for(let k=0;k<7;k++)S.rooms[n*8+k]={type:R.unbuilt(S,n).filter(x=>x!==t)[0],lv:1,w:[],p:0,n:0};assert.deepEqual(R.unbuilt(S,n),[t])}
});
test('a finished region can be changed to fit a new room, but the first region stays',()=>{
  const S=tower(1);S.coins=1e6;S.rooms[8].type='copy';assert.deepEqual(R.couldBe(S,8),['mill']);assert.deepEqual(R.couldBe(S,0),[]);assert.equal(R.remodel(S,8,'mill'),true);run(S,2);assert.ok(!R.ready(S.rooms[8]));R.awayPay(S,4*3600);run(S,1);assert.ok(R.ready(S.rooms[8]));assert.equal(S.rooms[8].type,'mill');
});
test('saves from the tower version load, even in the middle of a giant meal',()=>{const S=tower(1);S.v=2;S.phase='cook';S.meal={oven:3};const T=R.upgradeSave(JSON.parse(JSON.stringify(S)));assert.equal(T.v,3);assert.deepEqual(T.meal,{});for(let k=0;k<99&&T.phase==='cook';k++)T.rooms.forEach((r,i)=>R.addDish(T,i,1));assert.equal(T.phase,'feast')});
test('all eight rooms can be in their great spot at once',()=>{const S=tower(0);for(let i=0;i<8;i++)assert.ok(R.inSpot(S,i),S.rooms[i].type)});
test('the tower keeps growing through every boss and round again',()=>{
  const S=tower(0);
  for(let n=0;n<13;n++){
    S.rooms=tower(n).rooms.map(r=>({...r,w:[]}));S.love=S.loveAt+R.heartsNeeded(S);run(S,.2);assert.equal(S.phase,'eagle','boss '+n);
    feedBoss(S);assert.equal(S.bosses,n+1);assert.equal(S.phase,'play');assert.equal(S.rooms.length,8*(n+2));assert.equal(R.unbuilt(S).length,Math.min(18,9+n));
  }
  assert.equal(R.placeName(11),'Hill Country 2');S.coins=1e9;assert.equal(R.build(S,13*8+6,'oven'),true);assert.notEqual(R.build(S,13*8+5,'oven'),true);
});
test('animals can be placed, traded, rested and rehomed',()=>{
  const S=tower(0),[a,b]=S.animals,i=R.roomOf(S,a.id),j=R.roomOf(S,b.id);
  assert.equal(R.exchange(S,a.id,b.id),true);assert.equal(R.roomOf(S,a.id),j);assert.equal(R.roomOf(S,b.id),i);
  R.rest(S,a.id);assert.equal(R.roomOf(S,a.id),-1);const h=S.hearts;assert.equal(R.rehome(S,b.id),true);assert.equal(S.hearts,h+10);assert.equal(R.byId(S,b.id),undefined);
});
test('a dish set out brings somebody who loves it',()=>{const S=tower(0);S.dishes.sundae=1;assert.equal(R.setOut(S,'sundae'),true);run(S,3);const g=S.gate.find(g=>g.a);assert.ok(R.RECIPES.sundae.loves.includes(g.a.sp));assert.equal(R.feed(S,g.id),true);assert.ok(S.met[g.a.sp])});
test('hearts buy costumes once, coins buy decorations once',()=>{
  const S=tower(0);S.hearts=25;S.love=500;S.coins=200;assert.equal(R.wear(S,'hat','cap'),true);assert.equal(S.hearts,5);assert.equal(S.love,500);R.wear(S,'hat','cap');R.wear(S,'hat','cap');assert.equal(S.hearts,5);assert.equal(S.wear.hat,'cap');
  assert.equal(R.buyDecor(S,'flowers'),true);assert.notEqual(R.buyDecor(S,'flowers'),true);assert.equal(S.coins,50);
});
test('time away has no limit, and shelves never overflow',()=>{
  const pay=h=>{const S=tower(0);S.rate=2;const a=R.awayPay(S,h*3600);for(const f in S.food)assert.ok(S.food[f]<=R.capOf(S,f),f);return a.coins};
  assert.equal(pay(8)*9,pay(72));assert.equal(R.awayPay(tower(0),60),null);
});
test('saves from the first version still load',()=>{
  const kinds=['parrot','songbird','beaver','elephant','chicken','hive','piper','dex'];
  const old={v:1,coins:321,food:42.5,hearts:400,time:900,rooms:kinds.map(who=>({built:true,who,lv:2,energy:80,p:0})),regulars:['bunny','bear'],gate:[],cooking:null,coming:null,visitors:[],drops:[],recruited:8,fed:30,phase:'done',doneAt:800,rate:1};
  const S=R.upgradeSave(old);assert.equal(S.coins,321);assert.equal(S.animals.length,8);assert.equal(S.bosses,1);assert.equal(S.rooms.length,16);assert.equal(S.rooms.filter(R.ready).length,8);run(S,60);
  const early=R.upgradeSave({...old,phase:'eagle',rooms:old.rooms.map((r,i)=>i===6?r:{built:i===7,who:null})});assert.equal(early.bosses,0);assert.equal(early.animals.length,1);run(early,60);
  assert.equal(R.upgradeSave({v:9}),null);
});
test('long jobs: tapping helps up to a point, golden guests help more, time away finishes them',()=>{
  const S=tower(1);S.coins=1e7;S.rooms[15]={};S.rooms[14]={};assert.equal(R.build(S,15,R.unbuilt(S,1)[0]),true);const w=S.rooms[15].work;assert.ok(w.of>300);assert.notEqual(R.build(S,14,R.unbuilt(S,1)[0]),true,'one site at a time');
  let n=0;while(R.hurry(S,15)===true)n++;assert.ok(n<80);assert.ok(w.s>w.of*.65&&w.s<w.of*.72);
  const s=w.s;S.visitors.push({id:9999,kind:'bunny',gold:1,to:0,s:'stay',t:0});assert.equal(R.goldTap(S,9999),true);assert.ok(w.s<s);assert.notEqual(R.goldTap(S,9999),true);
  R.awayPay(S,86400);run(S,1);assert.ok(R.ready(S.rooms[15]));
});
test('animals and rooms can be renamed, and an empty name gives the usual one back',()=>{
  const S=tower(1),a=S.animals[0];R.renameAnimal(S,a.id,'  Sir   Barks a Lot the Third ');assert.equal(a.name,'Sir Barks a Lo');R.renameAnimal(S,a.id,'   ');assert.equal(a.name,R.SPECIES[a.sp][0]);
  R.renameRoom(S,8,'Snack Lab');assert.equal(R.roomName(S.rooms[8]),'Snack Lab');R.swap(S,8,9);assert.equal(R.roomName(S.rooms[9]),'Snack Lab');R.renameRoom(S,9,'');assert.equal(R.roomName(S.rooms[9]),R.ROOMS[S.rooms[9].type].name);assert.ok(!('name'in S.rooms[9]));
});
test('every animal has something sensible to say, wherever it is',()=>{
  for(const phase of['play','eagle'])for(const sp in R.SPECIES)for(const trait in R.TRAITS)for(const where of['room','alone','meadow','tired']){
    const S=tower(1);S.phase=phase;const a=R.born(S,sp);a.trait=trait;S.animals.push(a);
    if(where!=='meadow')S.rooms[9].w=where==='room'?[a.id,S.rooms[9].w[0]]:[a.id];if(where==='tired')a.energy=5;
    const[w,y]=R.thoughts(S,a);assert.ok(w.length+y.length>1);for(const t of[...w,...y])assert.ok(t.length<=100&&!/undefined|null|NaN|\[/.test(t),t);
  }
});
