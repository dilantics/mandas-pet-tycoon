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
  for(const s of Object.keys(R.SPECIES)){assert.ok(art.SPR[s],s);assert.ok(art.SPR[s].r.every(r=>r.length===art.SPR[s].r[0].length),s);assert.equal(loved.filter(x=>x===s).length,1,s)}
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
test('PawBook: news, small talk and likes work, and the feed never grows without end',()=>{
  const S=tower(2);S.regulars=['bunny','bear'];for(const b of R.BOSSES)assert.ok(R.BOSS_POSTS[b.id]?.length,b.id);
  for(let k=0;k<400;k++)R.smallTalk(S);const a=S.animals[3];
  for(const e of[{type:'welcome',a},{type:'dream',a,i:9},{type:'cooked',k:'tart',first:1},{type:'built',i:9},{type:'up',i:9},{type:'eagle'},{type:'done',n:1},{type:'home',a},{type:'gold'},{type:'named',a}])assert.ok(R.newsPost(S,e),e.type);
  assert.equal(R.newsPost(S,{type:'made',i:1}),null);assert.equal(S.feed.length,R.FEED_MAX);
  for(const p of S.feed){assert.ok(p.by.n&&p.text&&p.text.length<=130,p.text);assert.ok(!/undefined|null|NaN/.test(JSON.stringify(p)),JSON.stringify(p))}
  const h=S.hearts;assert.equal(R.likePost(S,S.feed[0].id),true);assert.notEqual(R.likePost(S,S.feed[0].id),true);assert.equal(S.hearts,h+1);
  const old=R.newGame();delete old.feed;assert.equal(R.smallTalk(old),null);R.catchUp(old,1e6);
  const T=tower(0);R.catchUp(T,86400);assert.ok(T.feed.length>=3&&T.feed.every((p,i)=>!i||p.at<=T.feed[i-1].at));
});
test('save codes: a tower survives the trip, and bad codes are refused',async()=>{
  const S=tower(2);S.regulars=['bunny'];S.animals[0].name='Zoé 🐾';for(let k=0;k<20;k++)R.smallTalk(S);for(let k=0;k<2000;k++)R.tick(S,.05);R.event.length=0;const now=1.8e12;
  const code=await R.packSave(S,now-1000),d=await R.openSave('  '+code.replace(/(.{60})/g,'$1\n'),now);assert.equal(typeof d,'object',d);
  assert.equal(d.at,now-1000);assert.deepEqual(d.S,JSON.parse(JSON.stringify({...S,visitors:[],drops:[],ride:null,unread:S.unread||0})));
  assert.equal((await R.openSave(await R.packSave(S,now*2),now)).at,now); // a clock from the future earns nothing
  for(const bad of['','hello',code.slice(0,-9),code.slice(0,20),code.replace(/.$/,'#'),'RT1p.'+R.sum('e30=')+'.e30='])assert.equal(typeof await R.openSave(bad,now),'string',bad.slice(0,30));
  for(const f of[()=>R.newGame(),()=>tower(0),()=>tower(4)])assert.ok(R.checkSave(f()));
  const evil=(f)=>{const T=JSON.parse(JSON.stringify(S));f(T);return R.checkSave(T)},x='<img src=x onerror=alert(1)>';
  for(const f of[T=>T.rooms[0].type=x,T=>T.rooms[0].type='constructor',T=>T.animals[0].sp=x,T=>T.animals[0].trait=x,T=>T.animals[0].id=x,T=>T.coins=x,T=>T.coins=null,T=>T.food[x]=1,T=>T.dishes.nope=2,T=>T.gate=[{id:1,t:0,kind:x}],T=>T.feed[0].likes=x,T=>T.feed[0].id=x,T=>T.feed[0].by={boss:x,n:'a'},T=>T.rooms.pop(),T=>T.rooms[0].w=[99999],T=>T.wear.hat=x,T=>T.bosses=1e9,T=>T.phase='nope',T=>delete T.animals])assert.equal(evil(f),null,String(f));
  assert.ok(evil(T=>T.feed[0].text=x)); // free text is allowed, and always shown as plain text
});
test('PawBook chatter: no unfilled blanks, riddles get answers, gifts pay once',()=>{
  const S=tower(2);S.regulars=['bunny'];let gifts=0,riddles=0;
  for(let k=0;k<1500;k++){const p=R.smallTalk(S);if(!p)continue;assert.ok(!/[{}]|undefined|null|NaN|false/.test(p.text+p.re.map(q=>q.t).join()),p.text);
    if(p.gift){gifts++;const c=S.coins,g=p.gift;assert.equal(R.takeGift(S,p.id),g);assert.equal(S.coins,c+g);assert.ok(!R.takeGift(S,p.id))}
    const r=R.RIDDLES.find(q=>q[0]===p.text);if(r){riddles++;assert.equal(p.re[1].t,r[1])}}
  assert.ok(gifts>5&&riddles>5);
});
test('guests ride to a room that makes what they want, buy one, and leave sad when it is sold out',()=>{
  const S=tower(1);S.regulars=['bear'];let bought=0,sad=0;S.food.honey=60;
  for(let k=0;k<12000;k++){R.tick(S,.05);for(const v of S.visitors)if(v.f){assert.ok(R.LIKES.bear.includes(v.f));if(v.sad)sad++}bought+=R.event.filter(e=>e.type==='love').length;R.event.length=0}
  assert.ok(bought>10);
  const T=tower(0);T.regulars=['bunny'];T.food.carrot=0;const v={id:1,kind:'bunny',to:3,f:'carrot',s:'stay',t:99,k:0};T.visitors=[v];const h=T.hearts;R.tick(T,.05);assert.equal(v.sad,1);assert.equal(T.hearts,h);
});
const wait=(S,o)=>S.ride={id:999,kind:'bunny',who:'guest',to:9,y:0,v:0,dir:0,s:'wait',t:0,idle:0,...o};
function drive(S){R.board(S);const g=R.floorH(S.ride.to);for(let k=0;k<4000&&S.ride;k++){const r=S.ride,d=g-r.y-r.v*.07;r.dir=Math.abs(d)<3?0:Math.sign(d);R.liftTick(S,.0167)}}
test('the lift: every kind of passenger can be driven, or left alone',()=>{
  for(const lv of R.LIFT.v.keys()){const S=tower(2);S.lift.lv=lv;S.regulars=['bunny'];wait(S,{to:18});const c=S.coins;drive(S);assert.equal(S.ride,null);assert.ok(S.coins>c,'speed '+lv);assert.equal(R.event.filter(e=>e.type==='ride').length,1);R.event.length=0}
  const mk=(o,f)=>{const S=tower(1);S.regulars=['bear'];if(f)f(S);wait(S,o);drive(S);assert.equal(S.ride,null);R.event.length=0;return S};
  assert.ok(mk({who:'delivery',f:'honey',to:5},S=>{S.food.honey=0}).food.honey>=20);
  assert.equal(mk({who:'spender',f:'honey',to:5},S=>{S.food.honey=30}).food.honey,R.KEEP);
  assert.ok(mk({who:'builder',to:8},S=>{S.rooms[8].work={s:1000,of:1000}}).rooms[8].work.s<=850);
  {const S=tower(1),h=S.hearts;wait(S,{who:'baby',mum:S.animals[0].id});drive(S);assert.ok(S.hearts>=h+13)}R.event.length=0;
  {const S=tower(1),a=R.born(S,'redpanda');wait(S,{who:'hire',a});drive(S);assert.equal(S.gate[0].a,a)}R.event.length=0;
  {const S=tower(1);S.regulars=['bear'];wait(S);const c=S.coins;for(let k=0;k<900;k++)R.liftTick(S,.05);assert.equal(S.ride,null);assert.equal(S.coins,c)} // nobody drove: they take the stairs, no penalty
  {const S=tower(1);S.lift.op=S.lift.own=1;wait(S);const c=S.coins;for(let k=0;k<600&&S.ride;k++)R.liftTick(S,.05);assert.ok(S.coins>c)}R.event.length=0; // the operator does
  const seen={};{const S=tower(2);S.regulars=['bear','bird'];S.made.eggs=1;S.rooms[8].work={s:900,of:900};S.food.honey=90;S.food.carrot=0;for(let k=0;k<600;k++){const r=R.newRide(S);seen[r.who]=1;assert.ok(S.rooms[r.to].type)}}
  assert.deepEqual(Object.keys(seen).sort(),['baby','builder','critic','delivery','guest','hire','spender']);
});
test('the scrapbook holds every animal, dish and boss once, and each full page pays once',()=>{
  const all=k=>R.PAGES.filter(p=>p.kind===k).flatMap(p=>p.list).sort();
  assert.deepEqual(all('animal'),Object.keys(R.SPECIES).sort());assert.deepEqual(all('dish'),R.BOOK.slice().sort());assert.equal(all('boss').length,11);
  const S=tower(0),p=R.PAGES[1];assert.notEqual(R.claimPage(S,p.id),true);for(const x of p.list)S.met[x]=1;const c=S.coins;assert.equal(R.claimPage(S,p.id),true);assert.equal(S.coins,c+R.pageGift(p).coins);assert.notEqual(R.claimPage(S,p.id),true);
  const old=R.newGame();for(const k of['book','lift','ride','riderIn'])delete old[k];const up=R.upgradeSave(old);assert.deepEqual([up.book,up.lift.lv,up.riderIn],[{},0,45]);
});
test('the guided start: a new player who only does what it says finishes every step, and old saves are left alone',()=>{
  const S=R.newGame(),seen=[];let t=0;
  for(;t<4000;t++){R.tick(S,.1);const g=R.guideNow(S);if(!g||g.tip)break;if(seen.at(-1)!==g.id)seen.push(g.id);assert.ok(!/undefined|null|NaN/.test(g.text),g.text);
    if(t%5)continue;const f=S.gate.find(q=>q.a),a=S.animals.find(q=>R.roomOf(S,q.id)<0);
    if(g.ok)S.guide.seen[g.id]=1;else if(g.at[0]&&g.at[0].act==='put')assert.equal(R.assign(S,S.placing,g.spot.room),true);
    else if(g.at[0]&&g.at[0].act==='feed')assert.equal(R.feed(S,g.at[0].arg||f.id),true);else if(g.at[0]&&g.at[0].act==='cook')assert.equal(R.cook(S,g.at[0].arg||'platter'),true);
    else if(g.at[0]&&g.at[0].act==='build')assert.equal(R.build(S,g.spot.room,'dig'),true);else if(g.at[0]&&g.at[0].act==='place')S.placing=g.at[0].arg;
    else if(g.spot&&g.spot.drop&&S.drops[0])R.grab(S,S.drops[0].id)}
  assert.equal(S.guide.n,R.GUIDE.length);assert.ok(t*.1<150,'took '+t*.1+' s');assert.deepEqual(seen.slice(0,4),['meet','job','cook','build']);
  R.event.length=0;const old=tower(0);delete old.guide;assert.equal(R.guideNow(R.upgradeSave(old)),null);const bad=R.newGame();bad.guide={n:'x'};assert.equal(R.upgradeSave(bad).guide.n,0);
});
test('animals at the gate have different lines, and everybody keeps their own',()=>{
  const S=tower(2),seen=new Set();let last='';S.guide.off=1;
  for(let id=1;id<=400;id++){const a=R.born(S,'giraffe');a.id=id;a.dream='garden';const t=R.waitLine(S,a);assert.equal(R.waitLine(S,a),t);assert.notEqual(t,last);assert.ok(!/[{}]|undefined/.test(t));seen.add(last=t)}
  assert.equal(seen.size,R.WAITING.length);
  const p=R.born(S,'piper'),N=R.newGame(),d=R.born(N,'dex');for(let id=1;id<30;id++){p.id=d.id=id;assert.equal(R.waitLine(S,p),'lalala, i’m unemployed');assert.equal(R.waitLine(N,d),'lalala, i’m unemployed')}
});
test('animals from harder dishes are better workers, and old saves catch up without losing anything',()=>{
  const S=tower(10),avg={};
  for(const k of R.BOOK)for(const sp of R.RECIPES[k].loves)for(let n=0;n<40;n++){const a=R.born(S,sp),t=R.RECIPES[k].tier,best=a.sk[R.ROOMS[R.SPECIES[sp][1]].skill],dream=a.sk[R.ROOMS[a.dream].skill],L=Object.values(a.sk);
    assert.ok(L.every(v=>v>=1&&v<=5));if(t>2)assert.ok(best>=4&&dream>=4,sp);if(t>3)assert.ok(best===5&&dream===5&&Math.min(...L)>=3,sp);(avg[t]=avg[t]||[]).push(R.fit(a,a.dream))}
  const m=[1,2,3,4].map(t=>avg[t].reduce((a,b)=>a+b)/avg[t].length);assert.ok(m[0]<m[1]&&m[1]<m[2]&&m[2]<m[3],m.join());
  const four=t=>{let n=0,all=0;for(const k of R.BOOK)if(R.RECIPES[k].tier===t)for(const sp of R.RECIPES[k].loves)for(let q=0;q<60;q++){const m=Math.max(...Object.values(R.born(S,sp).sk));assert.ok(t>2||m<5);all++;if(m>3)n++}return n/all};
  assert.ok(four(1)<.13);assert.ok(four(2)>.12&&four(2)<.28);assert.equal(four(3),1);
  {const K=R.newGame(),f=R.born(K,'fox');for(const k in f.sk)f.sk[k]=4;K.animals=[f];assert.ok(Object.values(R.upgradeSave(JSON.parse(JSON.stringify(K))).animals[0].sk).every(v=>v===4))} // the ones you have keep every star
  const O=R.newGame(),a=R.born(O,'gorilla');for(const k in a.sk)a.sk[k]=1;a.sk.cook=5;O.animals=[a];const g=R.born(O,'orca');for(const k in g.sk)g.sk[k]=1;O.gate=[{id:99,a:g,t:0}];
  const U=R.upgradeSave(JSON.parse(JSON.stringify(O)));assert.ok(U.animals[0].sk.build>=4&&U.animals[0].sk.cook===5&&U.animals[0].sk[R.ROOMS[a.dream].skill]>=4);assert.equal(U.gate[0].a.sk.show,5);
  assert.deepEqual(R.upgradeSave(JSON.parse(JSON.stringify(U))),U);
});
