// The rules of the sanctuary. No drawing in here, so the whole game can also be played by a script.
// The tower goes up forever, in regions of 8 rooms with a two-room boss floor on top of each.
// Room i is in region i>>3, and i&7 is its place there, top left to bottom right: even = left column, odd = right column.

// ---------- ingredients. Each room makes one, and a second, rarer one from level 3 ----------
const FOODS={pie:'Pie',truffle:'Truffle',egg:'Egg',syrup:'Maple syrup',honey:'Honey',carrot:'Carrot',seed:'Seeds',
  butter:'Butter',salt:'Rock salt',cream:'Fresh cream',nut:'Walnut',petal:'Petals',pumpkin:'Pumpkin',berry:'Berries'};
const CAP=20,PIE_CAP=80,RARE_LV=3;
// ---------- rooms ----------
const ROOMS={
  oven:{name:'Pie Oven',skill:'cook',t:3,makes:'pie',rare:'butter',job:'Bakes pies to feed guests.',spot:'next door to the Coop'},
  dig:{name:'Dig Site',skill:'dig',t:9,makes:'truffle',rare:'salt',job:'Digs up truffles, and 3 coins each time.',spot:'on the bottom floor of a region'},
  coop:{name:'Coop',skill:'care',t:8.5,makes:'egg',rare:'cream',job:'Gathers fresh eggs.',spot:'next door to the Pie Oven'},
  shop:{name:'Workshop',skill:'build',t:9,makes:'syrup',rare:'nut',job:'Taps maple trees. Building and upgrades take half the time and cost 15% less.',spot:'on the bottom floor of a region'},
  hive:{name:'Hive',skill:'care',t:8.5,makes:'honey',rare:'petal',job:'Fills jars of honey.',spot:'next door to the Garden'},
  garden:{name:'Garden',skill:'grow',t:8.5,makes:'carrot',rare:'pumpkin',job:'Grows carrots.',spot:'next door to the Hive, away from the Dig Site'},
  stage:{name:'Stage',skill:'show',t:9,makes:'seed',rare:'berry',job:'Earns seeds and 1 heart a song. Guests stay longer and leave extra hearts.',spot:'on the top floor of a region, away from the Workshop'},
  copy:{name:'Copycat',skill:'show',t:5,makes:null,rare:null,job:'Makes whatever the room to its right makes.',spot:'in the left column, beside a working room'},
};
const TYPES=Object.keys(ROOMS);
const SKILLS={cook:'Cooking',dig:'Digging',care:'Caring',build:'Building',grow:'Growing',show:'Performing'};
// ---------- animals: species -> [name, the job most of them dream of, rarity 0-4] ----------
const SPECIES={
  piper:['Piper','oven',0],pipaw:['Pipaw','oven',2],fox:['Fox','oven',2],raccoon:['Raccoon','oven',2],crab:['Crab','oven',0],macpeng:['Mac-Peng','oven',1],orangutan:['Orangutan','oven',2],pelican:['Pelican','oven',2],phoenix:['Baby Phoenix','oven',4],
  dex:['Dex','dig',0],hedgehog:['Hedgehog','dig',1],armadillo:['Armadillo','dig',1],wolf:['Wolf','dig',2],dungbeetle:['Dung Beetle','dig',1],scorpion:['Scorpion','dig',1],anglerfish:['Anglerfish','dig',3],shrimp:['Mantis Shrimp','dig',2],slug:['Slug','dig',1],
  chicken:['Chicken','coop',2],rooster:['Rooster','coop',0],goose:['Goose','coop',1],mamaduck:['Mama Duck','coop',4],seaturtle:['Sea Turtle','coop',1],pigeon:['Pigeon','coop',1],kangaroo:['Kangaroo','coop',3],bearcub:['Bear Cub','coop',3],owl:['Owl','coop',3],
  beaver:['Beaver','shop',1],woodpecker:['Woodpecker','shop',0],rhino:['Rhino Beetle','shop',1],gorilla:['Gorilla','shop',2],mantis:['Mantis','shop',2],hammerhead:['Hammerhead','shop',3],swordfish:['Swordfish','shop',2],goat:['Goat','shop',0],tiger:['Tiger','shop',3],
  hive:['Honeybees','hive',2],hummingbird:['Hummingbird','hive',1],caterpillar:['Caterpillar','hive',3],dragonfly:['Dragonfly','hive',1],frog:['Frog','hive',0],axolotl:['Axolotl','hive',2],pufferfish:['Pufferfish','hive',1],cobra:['Cobra','hive',1],
  elephant:['Elephant','garden',3],snail:['Snail','garden',1],spitllama:['Llama','garden',1],porcupine:['Porcupine','garden',0],redsquirrel:['Red Squirrel','garden',1],archerfish:['Archerfish','garden',0],squid:['Squid','garden',0],penguin:['Penguin','garden',1],otter:['Otter','garden',1],goldfish:['Goldfish','garden',4],dolphin:['Dolphin','garden',3],
  songbird:['Songbird','stage',2],peacock:['Peacock','stage',2],toucan:['Toucan','stage',2],falcon:['Falcon','stage',3],jellyfish:['Jellyfish','stage',2],eel:['Electric Eel','stage',3],bat:['Bat','stage',3],goldeagle:['Golden Eagle','stage',4],orca:['Orca','stage',3],mrfreeze:['Mr. Freeze','stage',2],
  parrot:['Parrot','copy',1],chameleon:['Chameleon','copy',3],octopus:['Octopus','copy',2],glassfrog:['Glass Frog','copy',3],luckycat:['Lucky Cat','copy',4],hermit:['Hermit Crab','copy',2],cat:['Cat','copy',2],
};
const TRAITS={
  lively:['Lively','Gets sleepy half as fast.'],cuddly:['Cuddly','Gives 3 hearts when you wake them.'],lucky:['Lucky','Sometimes makes double.'],
  social:['Friendly','25% faster with a roommate.'],loner:['Quiet','25% faster working alone.'],messy:['Messy','Works 30% faster, but slows a roommate by 15%.'],
};
const NICK='Biscuit Maple Pepper Juniper Waffles Clover Nugget Pickle Hazel Mochi Bramble Olive Peanut Sunny Ziggy Willow Tater Ginger Button Marble Acorn Dumpling Fern Noodle Pumpkin Skipper Beans Cricket Honey Rusty Poppy Moss Tofu Bandit Daisy Fig Gus Ollie Pip Sage Toast Winnie Cocoa Domino'.split(' ');
// ---------- recipes, simple to complicated. need = ingredients, dish = finished dishes that go in too, loves = who comes running for it ----------
const RECIPES={
  platter:{name:'Pie platter',tier:1,s:5,need:{pie:4},loves:'dex piper crab goat frog rooster'},
  eggs:{name:'Scrambled eggs',tier:1,s:5,need:{egg:2,pie:1},loves:'chicken porcupine pigeon hermit'},
  toast:{name:'Truffle toast',tier:1,s:5,need:{truffle:2,pie:1},loves:'hedgehog armadillo dungbeetle slug'},
  soup:{name:'Carrot soup',tier:1,s:6,need:{carrot:3},loves:'spitllama snail archerfish squid'},
  buns:{name:'Honey buns',tier:1,s:6,need:{honey:2,pie:2},loves:'hive hummingbird dragonfly pufferfish'},
  twists:{name:'Maple twists',tier:1,s:6,need:{syrup:2,pie:2},loves:'beaver woodpecker rhino macpeng'},
  crackers:{name:'Seed crackers',tier:1,s:6,need:{seed:3,pie:1},loves:'songbird goose penguin scorpion'},
  custard:{name:'Honey custard',tier:2,s:9,need:{egg:3,honey:2},loves:'fox axolotl jellyfish pelican'},
  pancakes:{name:'Maple pancakes',tier:2,s:9,need:{egg:2,syrup:3,pie:2},loves:'otter seaturtle pipaw orangutan'},
  cake:{name:'Carrot cake',tier:2,s:10,need:{carrot:3,egg:2,honey:2},loves:'elephant toucan mantis'},
  omelette:{name:'Truffle omelette',tier:2,s:9,need:{truffle:3,egg:3,pie:1},loves:'owl wolf swordfish cobra'},
  granola:{name:'Toasted granola',tier:2,s:9,need:{seed:3,honey:2,syrup:2},loves:'redsquirrel cat shrimp mrfreeze'},
  tart:{name:'Berry tart',tier:3,s:13,need:{berry:3,butter:1,honey:2,egg:2},loves:'parrot chameleon peacock glassfrog'},
  brittle:{name:'Salted walnut brittle',tier:3,s:13,need:{nut:3,salt:2,syrup:3,butter:1},loves:'raccoon gorilla octopus tiger'},
  pumpkin:{name:'Spiced pumpkin pie',tier:3,s:14,need:{pumpkin:2,cream:2,egg:2,syrup:2,pie:3},loves:'kangaroo bearcub caterpillar bat'},
  potpie:{name:'Garden pot pie',tier:3,s:14,need:{pumpkin:1,carrot:4,truffle:3,salt:1,butter:1,pie:4},loves:'falcon hammerhead anglerfish dolphin'},
  sundae:{name:'Meadow sundae',tier:4,s:18,need:{cream:3,petal:3,berry:2,nut:2},dish:{granola:1},loves:'orca eel goldfish mamaduck'},
  layer:{name:'Hill Country layer cake',tier:4,s:20,need:{cream:2,butter:2,petal:2,berry:2},dish:{custard:1,cake:1},loves:'luckycat goldeagle phoenix'},
};
const BOOK=Object.keys(RECIPES);
for(const k of BOOK)RECIPES[k].loves=RECIPES[k].loves.split(' ');
const GUESTS={
  bunny:{name:'Bunny',eat:2,pay:1},squirrel:{name:'Squirrel',eat:2,pay:1},turtle:{name:'Turtle',eat:3,pay:1.2},bird:{name:'Bluebird',eat:3,pay:1.2},
  llama:{name:'Wild Llama',eat:5,pay:1.5},skunk:{name:'Skunk',eat:5,pay:1.5},mole:{name:'Mole',eat:6,pay:1.6},boar:{name:'Boar',eat:8,pay:2},bear:{name:'Bear',eat:10,pay:2.6},
};
const GUEST_ORDER=Object.keys(GUESTS);
// ---------- things to buy ----------
const DECOR={flowers:['Flower boxes',150],lights:['String lights',300],flag:['Bunting',450],fountain:['Fountain',800],statue:['Eagle statue',1500]};
const WEAR_COST={cap:20,straw:30,beanie:40,ranger:55,frog:70,redbeaver:85,crown:150,stripes:20,hearts:30,purple:40,flannel:55,overalls:70,royal:150};
const BUILD_COST=[40,130,300,520,800,1150,1600],MAX_LV=5,DISH_CYCLES=14,AWAY_RATE=.05;
// ---------- the bosses. Each stops the tower growing until it is fed a giant meal, then moves in on a floor of its own and helps out for good ----------
const BOSSES=[
  {id:'eagle',name:'Bald Eagle',place:'Hill Country',order:'potpie brittle layer',perk:'Everyone works 25% faster.'},
  {id:'redbeaver',name:'Redwood Beaver',place:'Redwood Burrows',order:'twists potpie sundae',perk:'Building and upgrades cost 20% less.'},
  {id:'giantpanda',name:'Giant Panda',place:'Bamboo Grove',order:'cake granola omelette',perk:'Animals stay awake twice as long.'},
  {id:'gator',name:'Marsh Gator',place:'Whispering Marsh',order:'pancakes tart potpie',perk:'Visitors pay 25% more.'},
  {id:'alleyraccoon',name:'Alley Raccoon',place:'Back Alleys',order:'pumpkin brittle sundae',perk:'Finds a random ingredient every 20 seconds.'},
  {id:'queenbee',name:'Hornet Queen',place:'Hornet Hollow',order:'buns brittle layer',perk:'Visitors leave 1 extra heart.'},
  {id:'octopus',name:'Giant Octopus',place:'Coral Shallows',order:'omelette pumpkin sundae',perk:'Dishes cook twice as fast.'},
  {id:'wolfalpha',name:'Grey Wolf Alpha',place:'Night Taiga',order:'omelette potpie sundae',perk:'Rare ingredients turn up more often.'},
  {id:'polarbear',name:'Giant Polar Bear',place:'Polar Shelf',order:'brittle pumpkin sundae',perk:'Shelves hold 20 more of everything.'},
  {id:'lion',name:'Mountain Lion',place:'Mountain Peak',order:'twists tart potpie',perk:'Visitors come 25% more often.'},
  {id:'ironram',name:'Ironhorn Ram',place:'Iron Badlands',order:'toast brittle layer',perk:'Every hammer tap counts double.'},
];
const region=i=>i>>3,bossAt=n=>BOSSES[n%BOSSES.length],lap=n=>Math.floor(n/BOSSES.length);
const placeName=n=>bossAt(n).place+(lap(n)?' '+(lap(n)+1):''); // after all eleven, the regions come round again with bigger orders
const perk=(S,id)=>{const k=BOSSES.findIndex(b=>b.id===id);return S.bosses>k?1+Math.floor((S.bosses-k-1)/BOSSES.length):0};
const bossOrder=S=>{const o={};for(const k of bossAt(S.bosses).order.split(' '))o[k]=1+lap(S.bosses);return o};
const mealPies=S=>Math.min(80,30+5*S.bosses),dishCycles=S=>Math.round(DISH_CYCLES*(1+.6*S.bosses)),heartsNeeded=S=>600+450*S.bosses,heartsHere=S=>S.love-S.loveAt;
const capOf=(S,f)=>(f==='pie'?PIE_CAP:CAP)+5*S.bosses+20*perk(S,'polarbear'),homeOf=S=>40+16*S.bosses;

const lots=()=>Array.from({length:8},()=>({}));
function newGame(){
  const S={v:2,coins:55,hearts:0,love:0,time:0,food:{pie:6},dishes:{},made:{},met:{},rooms:lots(),bosses:0,loveAt:0,bossPet:{},
    animals:[],regulars:[],gate:[],cooking:null,coming:[],guestIn:20,visitIn:6,nextIn:1,drops:[],visitors:[],id:1,fed:0,cooked:0,
    dreamt:{},spots:{},decor:{},wear:{hat:'',shirt:'',own:{}},placing:null,phase:'play',meal:null,rate:0};
  S.rooms[6]={type:'oven',lv:1,w:[],p:0,n:0};return S;
}
const event=[];const say=(type,o)=>event.push(Object.assign({type},o)); // things the picture and sound react to
const pick=a=>a[Math.floor(Math.random()*a.length)];
const love=(S,n)=>{S.hearts+=n;S.love+=n}; // hearts can be spent; love only grows, and it is what brings the eagle

// ---------- one animal ----------
function born(S,sp,first){
  const[name,job,rar]=SPECIES[sp],best=ROOMS[job].skill,sk={};
  for(const k in SKILLS)sk[k]=1+Math.floor(Math.random()*3);           // 1-3 stars in everything...
  sk[best]=Math.min(5,3+Math.floor(Math.random()*2)+(rar>2?1:0));       // ...3-5 in what this species is good at
  const other=pick(Object.keys(SKILLS).filter(k=>k!==best));sk[other]=Math.max(sk[other],2+Math.floor(Math.random()*3)); // ...and one surprise
  const dream=first||Math.random()<.6?job:pick(TYPES);
  const used=S.animals.map(a=>a.name);
  return{id:S.id++,sp,name:first?name:pick(NICK.filter(n=>!used.includes(n)).concat(used.length>30?[name]:[])),sk,dream,trait:pick(Object.keys(TRAITS)),energy:100};
}
const byId=(S,id)=>S.animals.find(a=>a.id===id);
const roomOf=(S,id)=>S.rooms.findIndex(r=>r.w&&r.w.includes(id));
const crew=(S,i)=>(S.rooms[i].w||[]).map(id=>byId(S,id)).filter(Boolean);
const tired=a=>a.energy<25;
// how well an animal suits a room, as a speed: 1 is an average worker
const fit=(a,type)=>(.4+.2*a.sk[ROOMS[type].skill])*(a.dream===type?1.5:1);

// ---------- the building ----------
const left=i=>i%2===0;
function neighbors(i){const n=[left(i)?i+1:i-1],l=i&7;if(l>1)n.push(i-2);if(l<6)n.push(i+2);return n}
const nextDoor=(S,i,t)=>neighbors(i).some(n=>S.rooms[n].type===t&&!S.rooms[n].work?.new);
const slotOf=(S,t)=>S.rooms.findIndex(r=>r.type===t&&!r.work?.new);
const ready=r=>!!r.type&&!(r.work&&r.work.new);
// the job a room is doing: its own, or for the Copycat the one to its right
function jobAt(S,i){const r=S.rooms[i];if(!ready(r))return null;if(r.type!=='copy')return r.type;const n=left(i)&&S.rooms[i+1];return n&&ready(n)&&n.type!=='copy'?n.type:null}
function inSpot(S,i){
  return{oven:()=>nextDoor(S,i,'coop'),coop:()=>nextDoor(S,i,'oven'),dig:()=>(i&7)>5,shop:()=>(i&7)>5,hive:()=>nextDoor(S,i,'garden'),
    garden:()=>nextDoor(S,i,'hive')&&!nextDoor(S,i,'dig'),stage:()=>(i&7)<2&&!nextDoor(S,i,'shop'),copy:()=>!!jobAt(S,i)}[S.rooms[i].type]?.()||false;
}
function bonuses(S,i){
  const t=S.rooms[i].type,b=[];
  if(inSpot(S,i))b.push(t==='copy'?{k:1,t:'Great spot! Someone to copy.'}:{k:1.4,t:'Great spot! 40% faster.'});
  if(t==='garden'&&nextDoor(S,i,'dig'))b.push({k:.75,t:'The Dig Site keeps digging up the carrots: 25% slower.'});
  if(t==='stage'&&nextDoor(S,i,'shop'))b.push({k:.75,t:'Hammering next door: 25% slower.'});
  if(nextDoor(S,i,'stage'))b.push({k:1,t:'Music next door keeps everyone awake longer.'});
  return b;
}
function workerSpeed(S,a,i){
  const c=crew(S,i),mate=c.length>1&&c.find(o=>o!==a);let k=fit(a,S.rooms[i].type);
  if(a.trait==='social'&&mate)k*=1.25;if(a.trait==='loner'&&!mate)k*=1.25;if(a.trait==='messy')k*=1.3;if(mate&&mate.trait==='messy')k*=.85;
  return k*(tired(a)?.5:1);
}
const speed=(S,i)=>crew(S,i).reduce((n,a)=>n+workerSpeed(S,a,i),0)*(1+.3*(S.rooms[i].lv-1))*bonuses(S,i).reduce((a,b)=>a*b.k,1)*(1+.25*perk(S,'eagle'));
const deal=(S,c)=>Math.round(c*(slotOf(S,'shop')>=0?.85:1)*Math.pow(.8,perk(S,'redbeaver')));
const builtN=(S,n)=>S.rooms.slice(n*8,n*8+8).filter(r=>r.type).length;
// higher regions cost more, and visitors pay more there
const buildCost=(S,n=S.bosses)=>deal(S,n?Math.round((20+25*builtN(S,n))*(1+n*n*.45+n*.55))*10:BUILD_COST[Math.max(0,builtN(S,0)-1)]||0);
const unbuilt=(S,n=S.bosses)=>{const here=S.rooms.slice(n*8,n*8+8);return TYPES.filter(t=>!here.some(r=>r.type===t))}; // one of each in every region
const upCost=(S,i)=>deal(S,([0,150,400,800,1500][S.rooms[i].lv]||0)*(1+region(i)*.8));
const jobSecs=(S,s)=>s*(slotOf(S,'shop')>=0?.5:1);
const openSpot=S=>S.rooms.some(r=>ready(r)&&r.w.length<2);

function gain(S,f,n){
  const cap=capOf(S,f),had=S.food[f]||0,add=Math.min(n,cap-had);S.food[f]=had+add;
  const over=n-add;if(over>0&&f!=='pie')S.coins+=over*2; // a full shelf sells the rest
  return over>0&&f!=='pie'?over*2:0;
}
function produce(S,i){
  const r=S.rooms[i],j=jobAt(S,i);r.n=(r.n||0)+1;
  if(S.phase==='cook'){addDish(S,i,1);return}
  if(!j)return;
  const R=ROOMS[j],f=r.lv>=RARE_LV&&r.n%(perk(S,'wolfalpha')?2:3)===0?R.rare:R.makes,dbl=crew(S,i).some(a=>a.trait==='lucky')&&Math.random()<.15?2:1;
  const sold=gain(S,f,dbl);say('made',{i,f,n:dbl,sold});
  if(j==='dig'){S.coins+=3}
  if(j==='stage')love(S,1);
}
function addDish(S,i,n){
  const t=S.rooms[i].type,D=dishCycles(S);if(!t||S.phase!=='cook')return;
  const was=S.meal[t]||0;if(was>=D)return;
  S.meal[t]=Math.min(D,was+n);
  if(S.meal[t]>=D)say('dish',{i,t});
  if(TYPES.every(a=>(S.meal[a]||0)>=D)){S.phase='feast';S.feast=0;say('feast')}
}

// ---------- the kitchen ----------
const known=S=>{const m=new Set();S.rooms.forEach((r,i)=>{const j=jobAt(S,i);if(j){m.add(ROOMS[j].makes);if(r.lv>=RARE_LV)m.add(ROOMS[j].rare)}});for(const f in S.food)m.add(f);return m};
// a recipe is in the book once you know where to get everything in it
const canLearn=(S,k,m=known(S))=>Object.keys(RECIPES[k].need).every(f=>m.has(f))&&Object.keys(RECIPES[k].dish||{}).every(d=>canLearn(S,d,m));
function missing(S,k){const R=RECIPES[k],m=[];for(const f in R.need)if((S.food[f]||0)<R.need[f])m.push(f);for(const d in R.dish||{})if((S.dishes[d]||0)<R.dish[d])m.push(d);return m}
function cook(S,k){
  if(S.cooking)return'One dish at a time.';if(!canLearn(S,k))return'You don’t know where to find everything yet.';if(missing(S,k).length)return'You need more ingredients.';
  const R=RECIPES[k];for(const f in R.need)S.food[f]-=R.need[f];for(const d in R.dish||{})S.dishes[d]-=R.dish[d];
  const s=R.s/(1+perk(S,'octopus'));S.cooking={k,s,of:s};say('stir');return true;
}
function stir(S){if(!S.cooking)return'';S.cooking.s-=1;say('stir');return true}
// put a finished dish outside: somebody who loves it turns up, most likely somebody you have not met
function setOut(S,k){
  if(!(S.dishes[k]>0))return'';if(S.coming.length+S.gate.filter(g=>g.a).length>=2)return'Look after the animals at the gate first.';
  if(S.animals.length>=homeOf(S))return'The meadow is full. Find someone a new home first.';
  S.dishes[k]--;attract(S,k);return true;
}
function attract(S,k){const L=RECIPES[k].loves,fresh=L.filter(s=>!S.met[s]),sp=fresh.length?(S.made[k]>1?pick(fresh):fresh[0]):pick(L);S.coming.push({sp,k,s:2.5});say('smell',{k})}

// ---------- what the player can do. Each returns true, or a short reason why not ----------
function feed(S,id){
  const g=S.gate.find(a=>a.id===id);if(!g)return'They already left.';
  if(g.a){
    if(!S.animals.length){if((S.food.pie||0)<2)return'Not enough pies yet.';S.food.pie-=2}
    S.gate=S.gate.filter(a=>a!==g);S.animals.push(g.a);const isNew=!S.met[g.a.sp];S.met[g.a.sp]=1;S.fed++;love(S,isNew?6:3);
    say('welcome',{a:g.a,isNew});if(openSpot(S))S.placing=g.a.id;return true;
  }
  const G=GUESTS[g.kind];
  if(g.want){if(!(S.dishes[g.want]>0))return'They are hoping for '+RECIPES[g.want].name.toLowerCase()+'.';S.dishes[g.want]--;const t=RECIPES[g.want].tier;S.coins+=t*t*20+20;love(S,t*5)}
  else{if((S.food.pie||0)<G.eat)return'Not enough pies yet.';S.food.pie-=G.eat;love(S,3);S.coins+=G.eat+2}
  S.gate=S.gate.filter(a=>a!==g);S.fed++;S.regulars.push(g.kind);if(S.regulars.length>14)S.regulars.shift();
  S.visitIn=Math.min(S.visitIn,2);say('fed',{kind:g.kind,want:g.want});return true;
}
function assign(S,id,i){ // put an animal to work in room i. With both spots taken, use exchange
  const r=S.rooms[i],a=byId(S,id);if(!a)return'';if(!r.type)return'Build a room there first.';if(!ready(r))return'That room is still being built.';
  if(r.w.includes(id))return'';if(r.w.length>1)return'That room already has two workers.';
  const old=roomOf(S,id);if(old>=0)S.rooms[old].w=S.rooms[old].w.filter(x=>x!==id);
  r.w.push(id);if(S.placing===id)S.placing=null;say('moved',{i,a});
  if(a.dream===r.type&&!S.dreamt[id]){S.dreamt[id]=1;love(S,8);say('dream',{i,a})}
  return true;
}
function rest(S,id){const i=roomOf(S,id);if(i>=0)S.rooms[i].w=S.rooms[i].w.filter(x=>x!==id);if(S.placing===id)S.placing=null;return true}
function exchange(S,inId,outId){ // the two animals trade places
  const i=roomOf(S,outId),o=roomOf(S,inId);if(i<0)return'';rest(S,outId);const r=assign(S,inId,i);if(r!==true)return r;if(o>=0&&o!==i)assign(S,outId,o);return true;
}
function rehome(S,id){const a=byId(S,id);if(!a)return'';if(S.animals.length<2)return'You need at least one helper.';rest(S,id);S.animals=S.animals.filter(x=>x!==a);love(S,10);say('home',{a});return true}
function build(S,i,t){
  const r=S.rooms[i],n=region(i),c=buildCost(S,n);if(r.type||!unbuilt(S,n).includes(t))return'';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,4+builtN(S,n)*2.5+n*4);S.rooms[i]={type:t,lv:1,w:[],p:0,n:0,work:{new:1,s,of:s}};say('hammer',{i});return true;
}
function upgrade(S,i){
  const r=S.rooms[i];if(!ready(r)||r.work)return'';if(r.lv>=MAX_LV)return'Already at the top level.';const c=upCost(S,i);if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,5*r.lv);r.work={s,of:s};say('hammer',{i});return true;
}
function swap(S,a,b){ // whole rooms change places, workers and all
  const A=S.rooms[a],B=S.rooms[b];if(a===b)return'';if(A.work||B.work)return'Wait until the building work is done.';
  S.rooms[a]=B;S.rooms[b]=A;say('swap',{i:b});checkSpots(S);return true;
}
function checkSpots(S){S.rooms.forEach((r,i)=>{if(ready(r)&&!S.spots[r.type+(region(i)||'')]&&inSpot(S,i)){S.spots[r.type+(region(i)||'')]=1;love(S,8);say('spot',{i,t:r.type})}})}
function pet(S,i){const c=crew(S,i);if(!c.length)return'';let woke=0;for(const a of c){if(a.energy<60){woke++;love(S,a.trait==='cuddly'?3:1)}a.energy=100}say('pet',{i,woke});return true}
function hurry(S,i){const r=S.rooms[i];if(!r.work)return'';r.work.s-=1+perk(S,'ironram');say('hammer',{i});return true}
function grab(S,id){const d=S.drops.find(o=>o.id===id);if(!d)return'';const v=Math.ceil(d.v*1.25);S.coins+=v;S.drops=S.drops.filter(o=>o!==d);say('coin',{i:d.i,t:'+'+v});return true}
function buyDecor(S,k){const c=DECOR[k][1];if(S.decor[k])return'';if(S.coins<c)return'You need '+c+' coins.';S.coins-=c;S.decor[k]=1;say('bought');return true}
function wear(S,kind,id){const key=kind+':'+id,W=S.wear;if(id&&!W.own[key]){const c=WEAR_COST[id];if(S.hearts<c)return'You need '+c+' hearts.';S.hearts-=c;W.own[key]=1;say('bought')}W[kind]=W[kind]===id?'':id;return true}
function petBoss(S,n){if(!(n<S.bosses))return'';if(S.time-(S.bossPet[n]??-99)<60)return'The '+bossAt(n).name+' is happy already. Try again in a minute.';S.bossPet[n]=S.time;love(S,10+5*n);say('petboss',{n,h:10+5*n});return true}
const orderLeft=(S,o=bossOrder(S))=>Object.keys(o).filter(k=>(S.dishes[k]||0)<o[k]);
function startMeal(S){
  if(S.phase!=='eagle')return'';if(orderLeft(S).length)return'Cook the dishes on the order first.';if((S.food.pie||0)<mealPies(S))return'You need '+mealPies(S)+' pies as well.';
  const o=bossOrder(S);for(const k in o)S.dishes[k]-=o[k];S.food.pie-=mealPies(S);S.phase='cook';S.meal={};say('mealstart');return true;
}

// ---------- time ----------
function tick(S,dt){
  S.time+=dt;const c0=S.coins;
  for(let i=0;i<S.rooms.length;i++){const r=S.rooms[i];if(!r.type)continue;
    if(r.work){r.work.s-=dt;if(r.work.s<=0){const n=r.work.new;r.work=null;if(n){say('built',{i});checkSpots(S)}else{r.lv++;say('up',{i})}}}
    if(!ready(r)||!r.w.length)continue;
    const calm=(nextDoor(S,i,'stage')?.5:1)/(1+perk(S,'giantpanda'));for(const a of crew(S,i))if(region(i)<S.bosses)a.energy=100;else a.energy=Math.max(0,a.energy-dt/1.8*calm*(a.trait==='lively'?.5:1));
    const own=jobAt(S,i),j=own||(S.phase==='cook'?r.type:null); // a Copycat with nobody to copy still helps with the giant meal, slowly
    if(j){r.p=(r.p||0)+dt*speed(S,i)*(own?1:.5)/ROOMS[j].t;if(r.p>=1){r.p=Math.min(r.p-1,.9);produce(S,i)}}
  }
  if(perk(S,'alleyraccoon')){S.snoop=(S.snoop||0)+dt*perk(S,'alleyraccoon');if(S.snoop>20){S.snoop=0;gain(S,pick([...known(S)]),1)}}
  // the gate
  if(!S.animals.length&&!S.gate.length){S.nextIn-=dt;if(S.nextIn<=0){const a=born(S,'piper',1);a.trait='lively';S.gate.push({id:S.id++,a,t:0});say('gate',{a})}}
  if(S.cooking){S.cooking.s-=dt;if(S.cooking.s<=0){const k=S.cooking.k;S.cooking=null;S.cooked++;S.made[k]=(S.made[k]||0)+1;S.dishes[k]=(S.dishes[k]||0)+1;love(S,RECIPES[k].tier);
    const first=S.made[k]===1;say('cooked',{k,first});if(first&&S.animals.length<homeOf(S))attract(S,k)}} // the first time you cook something, the smell brings a new friend for free
  for(const c of S.coming){c.s-=dt;if(c.s<=0){const a=born(S,c.sp,!S.met[c.sp]);S.gate.unshift({id:S.id++,a,k:c.k,t:0});say('gate',{a,k:c.k})}}
  S.coming=S.coming.filter(c=>c.s>0);
  if(S.animals.length>1){S.guestIn-=dt;if(S.guestIn<=0){S.guestIn=15;if(S.gate.filter(g=>g.kind).length<3&&S.phase!=='feast'){
    const top=Math.min(GUEST_ORDER.length,2+S.animals.length),kind=GUEST_ORDER[(S.fed*5+S.id*3)%top],menu=BOOK.filter(k=>S.made[k]&&RECIPES[k].tier<4);
    S.gate.push({id:S.id++,kind,want:menu.length>1&&Math.random()<.45&&!S.gate.some(g=>g.want)?pick(menu):null,t:0});say('gate',{})}}}
  for(const g of S.gate)g.t+=dt;S.gate=S.gate.filter(g=>!(g.want&&g.t>120)); // a guest with a craving tries again another day
  // visitors walk in, ride the lift, enjoy one room, pay and go home
  const open=S.rooms.map((r,i)=>ready(r)&&r.w.length?i:-1).filter(i=>i>=0);
  if(S.regulars.length&&open.length){S.visitIn-=dt;if(S.visitIn<=0){
    S.visitIn=Math.max(3.2,10-S.regulars.length*.5)/((1+.6*S.bosses)*(1+.25*perk(S,'lion')));
    if(S.visitors.length<Math.min(26,7+5*S.bosses))S.visitors.push({id:S.id++,kind:pick(S.regulars),to:pick(open),s:'in',t:0})}}
  for(const v of S.visitors){v.t+=dt;
    const up=region(v.to)*5+3-((v.to&7)>>1),ride=Math.min(5,.7+up*.45),walk=left(v.to)?3.2:1.4;
    const len={in:2.2,up:ride,go:walk,stay:jobAt(S,v.to)==='stage'?7:4,back:walk,down:ride,out:2.2}[v.s];
    v.k=Math.min(1,v.t/len);
    if(v.t>=len){v.t=0;v.k=0;if(v.s==='stay')pay(S,v);v.s={in:'up',up:'go',go:'stay',stay:'back',back:'down',down:'out',out:'gone'}[v.s]}
  }
  S.visitors=S.visitors.filter(v=>v.s!=='gone');
  for(const d of S.drops){d.t+=dt;if(d.t>7){S.coins+=d.v;d.got=1;say('coin',{i:d.i,t:'+'+d.v,quiet:1})}}
  S.drops=S.drops.filter(d=>!d.got);
  if(S.phase==='play'&&heartsHere(S)>=heartsNeeded(S)&&S.rooms.every(ready)){S.phase='eagle';say('eagle')}
  if(S.phase==='feast'){S.feast+=dt;if(S.feast>9){const n=S.bosses++;S.loveAt=S.love;S.rooms.push(...lots());S.phase='play';S.meal=null;say('done',{n})}}
  S.rate+=(Math.max(0,S.coins-c0)/dt-S.rate)*Math.min(1,dt/60); // coins a second, smoothed over a minute
}
const tips=S=>(1+.1*Object.keys(S.decor).length)*(1+.25*perk(S,'gator')); // every decoration makes guests 10% more generous
function pay(S,v){
  const r=S.rooms[v.to];if(!ready(r))return;
  const h=(jobAt(S,v.to)==='stage'?3:1)+perk(S,'queenbee');love(S,h);say('love',{i:v.to,h});
  S.drops.push({id:S.id++,i:v.to,x:Math.random(),v:Math.round((5+2*r.lv)*(1+.5*region(v.to))*GUESTS[v.kind].pay*tips(S)),t:0});
}
function awayPay(S,secs){ // slow earnings while the game is closed, for as long as it is closed
  const s=secs;if(s<120||!S.animals.length)return null;
  const coins=Math.round(S.rate*s*AWAY_RATE),got={};S.coins+=coins;
  S.rooms.forEach((r,i)=>{const j=ready(r)&&r.w.length&&jobAt(S,i);if(j){const f=ROOMS[j].makes,cap=capOf(S,f),n=Math.max(0,Math.min(cap-(S.food[f]||0),Math.floor(s/120)));if(n){S.food[f]=(S.food[f]||0)+n;got[f]=(got[f]||0)+n}}});
  for(const r of S.rooms)if(r.work)r.work.s=Math.min(r.work.s,Math.max(.1,r.work.s-s));if(S.cooking)S.cooking.s=Math.max(.1,S.cooking.s-s); // building and cooking carry on too
  for(const a of S.animals)a.energy=100;return{coins,food:Object.values(got).reduce((a,b)=>a+b,0),s};
}
function goal(S){
  if(S.placing){const a=byId(S,S.placing);return'Tap a room for '+a.name+'. More stars means a better fit.'}
  if(S.phase==='eagle'){const l=orderLeft(S),b=bossAt(S.bosses).name,p=mealPies(S);return l.length?'The '+b+' wants '+RECIPES[l[0]].name.toLowerCase()+'.':(S.food.pie||0)<p?'Save up '+p+' pies for the giant meal.':'Start the giant meal!'}
  if(S.phase==='cook')return'Tap the rooms to help cook!';
  if(S.phase==='feast')return'The '+bossAt(S.bosses).name+' is eating...';
  const n=S.animals.length,g=S.gate.find(o=>o.a);
  if(g)return n?g.a.name+' would like to move in!':g.a.name+' is hungry. Feed them!';
  if(!n)return'Someone is coming to the gate...';
  if(S.cooking)return'Tap Stir to cook faster.';
  if(S.coming.length)return'Something smells good. Who is that?';
  const site=S.rooms.find(r=>r.work&&r.work.new);if(site)return'Tap the scaffolding to build faster.';
  const m=known(S),fresh=BOOK.filter(k=>!S.made[k]&&canLearn(S,k,m));
  if(fresh.some(k=>!missing(S,k).length))return'Cook a new recipe to attract a new animal.';
  if(unbuilt(S).length&&S.coins>=buildCost(S))return S.bosses?'Build a room in '+placeName(S.bosses)+'.':'Build a room to get a new ingredient.';
  if(fresh.length)return'Gather ingredients for '+RECIPES[fresh[0]].name.toLowerCase()+'.';
  if(unbuilt(S).length)return'Earn '+buildCost(S)+' coins for the next room.';
  if(BOOK.some(k=>!canLearn(S,k,m)))return'Upgrade rooms to level 3 for rare ingredients.';
  return'Earn hearts: '+heartsHere(S)+' of '+heartsNeeded(S)+'. Something big is coming closer.';
}

// ---------- saves from the first version still load ----------
function upgradeSave(O){
  if(O.v===2)return O;if(O.v!==1)return null;
  const map={piper:'oven',dex:'dig',chicken:'coop',beaver:'shop',hive:'hive',elephant:'garden',songbird:'stage',parrot:'copy'},rec={dex:'platter',chicken:'eggs',beaver:'twists',hive:'buns',elephant:'cake',songbird:'crackers',parrot:'tart'};
  const S=newGame();S.rooms[6]={};S.coins=O.coins;S.hearts=S.love=O.hearts;S.time=O.time;S.fed=O.fed;S.regulars=O.regulars||[];S.food.pie=Math.min(PIE_CAP,Math.floor(O.food));if(O.phase==='done'){S.bosses=1;S.loveAt=S.love;S.rooms.push(...lots())}
  const add=(w,i)=>{const a=born(S,w,1);S.animals.push(a);S.met[w]=1;if(rec[w])S.made[rec[w]]=1;if(i>=0){S.rooms[i]={type:map[w],lv:O.rooms[i].lv||1,w:[a.id],p:0,n:0};S.dreamt[a.id]=1}};
  O.rooms.forEach((r,i)=>{if(r.who)add(r.who,i)});if(O.placing)add(O.placing,-1);
  if(!S.rooms.some(r=>r.type==='oven')){const e=S.rooms.findIndex((r,i)=>i>5&&!r.type);S.rooms[e<0?S.rooms.findIndex(r=>!r.type):e]={type:'oven',lv:1,w:[],p:0,n:0}}
  let paid=O.rooms.filter(r=>r.built&&!r.who).length-(O.rooms.some(r=>r.who==='piper')?0:1);if(paid>0)S.coins+=paid*100; // rooms that stood empty are paid back
  return S;
}
if(typeof module!=='undefined')module.exports={FOODS,ROOMS,TYPES,SPECIES,TRAITS,SKILLS,RECIPES,BOOK,GUESTS,DECOR,WEAR_COST,BOSSES,newGame,tick,feed,assign,rest,exchange,rehome,build,upgrade,swap,pet,petBoss,hurry,grab,cook,stir,setOut,startMeal,buyDecor,wear,missing,canLearn,known,unbuilt,buildCost,upCost,jobAt,bonuses,speed,fit,born,crew,inSpot,addDish,awayPay,goal,event,slotOf,ready,openSpot,upgradeSave,orderLeft,byId,roomOf,capOf,perk,bossOrder,mealPies,dishCycles,heartsNeeded,heartsHere,placeName,bossAt};
