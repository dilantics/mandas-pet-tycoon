// The rules of the sanctuary. No drawing in here, so the whole game can also be played by a script.
// The tower goes up forever, in regions of 8 rooms with a two-room boss floor on top of each.
// Room i is in region i>>3, and i&7 is its place there, top left to bottom right: even = left column, odd = right column.

// ---------- ingredients. Each room makes one, and a second, rarer one from level 3 ----------
const FOODS={pie:'Pie',truffle:'Truffle',egg:'Egg',syrup:'Maple syrup',honey:'Honey',carrot:'Carrot',seed:'Seeds',
  butter:'Butter',salt:'Rock salt',cream:'Fresh cream',nut:'Walnut',petal:'Petals',pumpkin:'Pumpkin',berry:'Berries',
  flour:'Flour',oats:'Oats',tea:'Tea leaves',rice:'Rice',cress:'Watercress',lotus:'Lotus root',cheese:'Cheese',pickle:'Pickles',jam:'Jam',royal:'Royal jelly',
  seaweed:'Seaweed',pearl:'Pearl sugar',mushroom:'Mushrooms',juniper:'Juniper berries',ice:'Clear ice',snowberry:'Snowberries',star:'Star candy',moon:'Moon milk',pepper:'Hot peppers',spice:'Smoky spice'};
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
  // one more kind of room opens with every new region. from = the first region it can be built in
  mill:{from:1,name:'Flour Mill',sign:'MILL',skill:'build',t:9,makes:'flour',rare:'oats',job:'Grinds flour. Every Pie Oven works 20% faster.',spot:'next door to a Pie Oven'},
  tea:{from:2,name:'Tea House',sign:'TEA',skill:'cook',t:9,makes:'tea',rare:'rice',job:'Dries tea leaves. Rooms next door stay awake longer.',spot:'next door to a Stage or on the top floor of a region'},
  pond:{from:3,name:'Lily Pond',sign:'POND',skill:'care',t:9,makes:'cress',rare:'lotus',job:'Grows watercress. Visitors here leave 3 hearts.',spot:'on the bottom floor of a region'},
  cellar:{from:4,name:'Cheese Cellar',sign:'CHEESE',skill:'cook',t:9.5,makes:'cheese',rare:'pickle',job:'Ages cheese. Dishes cook 25% faster.',spot:'on the bottom floor of a region'},
  jam:{from:5,name:'Jam Kitchen',sign:'JAM',skill:'grow',t:9.5,makes:'jam',rare:'royal',job:'Boils jam. Guests with a craving pay 50% more.',spot:'next door to a Hive'},
  tide:{from:6,name:'Tide Pool',sign:'TIDE',skill:'dig',t:9.5,makes:'seaweed',rare:'pearl',job:'Gathers seaweed, and coins that wash up each time.',spot:'on the bottom floor of a region'},
  den:{from:7,name:'Shroom Den',sign:'SHROOMS',skill:'grow',t:9.5,makes:'mushroom',rare:'juniper',job:'Grows mushrooms. Rooms next door work 15% faster.',spot:'next door to a Dig Site'},
  ice:{from:8,name:'Ice House',sign:'ICE',skill:'build',t:10,makes:'ice',rare:'snowberry',job:'Cuts clear ice. Shelves hold 10 more of everything.',spot:'on the top floor of a region'},
  stars:{from:9,name:'Star Deck',sign:'STARS',skill:'show',t:10,makes:'star',rare:'moon',job:'Catches star candy, and 3 hearts each time.',spot:'on the top floor of a region'},
  grill:{from:10,name:'Grill Pit',sign:'GRILL',skill:'cook',t:10,makes:'pepper',rare:'spice',job:'Roasts hot peppers. Visitors here pay double.',spot:'next door to a Garden'},
};
const TYPES=Object.keys(ROOMS);
const unlocked=S=>TYPES.filter(t=>(ROOMS[t].from||0)<=S.bosses),newRoom=n=>TYPES.find(t=>ROOMS[t].from===n);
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
  platter:{name:'Pie platter',tier:1,s:5,need:{pie:4},loves:'dex piper crab goat frog'},
  eggs:{name:'Scrambled eggs',tier:1,s:5,need:{egg:2,pie:1},loves:'chicken rooster pigeon'},
  toast:{name:'Truffle toast',tier:1,s:5,need:{truffle:2,pie:1},loves:'hedgehog armadillo'},
  soup:{name:'Carrot soup',tier:1,s:6,need:{carrot:3},loves:'spitllama archerfish'},
  buns:{name:'Honey buns',tier:1,s:6,need:{honey:2,pie:2},loves:'hive hummingbird'},
  twists:{name:'Maple twists',tier:1,s:6,need:{syrup:2,pie:2},loves:'beaver woodpecker'},
  crackers:{name:'Seed crackers',tier:1,s:6,need:{seed:3,pie:1},loves:'songbird goose'},
  custard:{name:'Honey custard',tier:2,s:9,need:{egg:3,honey:2},loves:'fox axolotl'},
  pancakes:{name:'Maple pancakes',tier:2,s:9,need:{egg:2,syrup:3,pie:2},loves:'otter seaturtle'},
  cake:{name:'Carrot cake',tier:2,s:10,need:{carrot:3,egg:2,honey:2},loves:'elephant toucan'},
  omelette:{name:'Truffle omelette',tier:2,s:9,need:{truffle:3,egg:3,pie:1},loves:'owl wolf'},
  granola:{name:'Toasted granola',tier:2,s:9,need:{seed:3,honey:2,syrup:2},loves:'redsquirrel cat'},
  tart:{name:'Berry tart',tier:3,s:13,need:{berry:3,butter:1,honey:2,egg:2},loves:'parrot peacock'},
  brittle:{name:'Salted walnut brittle',tier:3,s:13,need:{nut:3,salt:2,syrup:3,butter:1},loves:'raccoon gorilla'},
  pumpkin:{name:'Spiced pumpkin pie',tier:3,s:14,need:{pumpkin:2,cream:2,egg:2,syrup:2,pie:3},loves:'kangaroo bat'},
  potpie:{name:'Garden pot pie',tier:3,s:14,need:{pumpkin:1,carrot:4,truffle:3,salt:1,butter:1,pie:4},loves:'falcon hammerhead'},
  sundae:{name:'Meadow sundae',tier:4,s:18,need:{cream:3,petal:3,berry:2,nut:2},dish:{granola:1},loves:'orca eel'},
  layer:{name:'Hill Country layer cake',tier:4,s:20,need:{cream:2,butter:2,petal:2,berry:2},dish:{custard:1,cake:1},loves:'goldeagle'},
  // ---- the later rooms bring these
  bread:{name:'Honey bread',tier:2,s:9,need:{flour:3,honey:2},loves:'porcupine rhino'},
  muffins:{name:'Berry oat muffins',tier:3,s:13,need:{oats:3,flour:2,berry:2,egg:2},loves:'macpeng bearcub'},
  teacake:{name:'Tea cakes',tier:2,s:10,need:{tea:3,flour:2,egg:2},loves:'pipaw snail'},
  ricebowl:{name:'Truffle rice bowl',tier:3,s:13,need:{rice:3,truffle:3,tea:2},loves:'luckycat orangutan'},
  salad:{name:'Marsh salad',tier:2,s:9,need:{cress:3,carrot:2,seed:2},loves:'glassfrog slug'},
  lotus:{name:'Lotus pancakes',tier:3,s:13,need:{lotus:2,flour:3,syrup:2},loves:'dragonfly mamaduck'},
  toastie:{name:'Cheese toastie',tier:3,s:12,need:{cheese:3,butter:1},dish:{bread:1},loves:'dungbeetle hermit'},
  pizza:{name:'Midnight pizza',tier:4,s:17,need:{cheese:4,flour:3,pickle:2,truffle:2},loves:'cobra chameleon'},
  scones:{name:'Jam scones',tier:3,s:12,need:{jam:3,flour:2,cream:1},loves:'caterpillar'},
  trifle:{name:'Royal trifle',tier:4,s:19,need:{royal:2,jam:3,cream:2},dish:{teacake:1},loves:'tiger goldfish'},
  rolls:{name:'Seaweed rolls',tier:3,s:13,need:{seaweed:4,rice:2},loves:'penguin squid pelican'},
  pearl:{name:'Pearl pudding',tier:4,s:18,need:{pearl:2,rice:2,cream:2},loves:'octopus dolphin'},
  risotto:{name:'Wild mushroom risotto',tier:3,s:14,need:{mushroom:4,rice:2,cheese:2},loves:'mantis'},
  stew:{name:'Taiga stew',tier:4,s:19,need:{juniper:2,mushroom:3,carrot:4},dish:{bread:1},loves:'anglerfish'},
  float:{name:'Iceberg float',tier:3,s:13,need:{ice:4,berry:2,syrup:2},loves:'pufferfish shrimp'},
  sorbet:{name:'Snowberry sorbet',tier:4,s:18,need:{snowberry:2,ice:3,petal:2},loves:'mrfreeze'},
  comet:{name:'Comet cookies',tier:3,s:14,need:{star:4,oats:2,butter:1},loves:'jellyfish'},
  mooncake:{name:'Moon cake',tier:4,s:20,need:{moon:2,star:2,flour:2},dish:{cake:1},loves:'swordfish'},
  chili:{name:'Badlands chili',tier:3,s:14,need:{pepper:4,pumpkin:1,cheese:2},loves:'scorpion'},
  sunset:{name:'Smoky sunset platter',tier:4,s:20,need:{spice:2,pepper:3,mushroom:2,cheese:2},dish:{potpie:1},loves:'phoenix'},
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
// ---------- pace. Everything that decides how long the climb takes is here ----------
const PACE={
  build0:[40,140,320,600,1000,1600,2400],             // coins for each new room in the first region
  build:n=>2500*Math.pow(1.5,n-1),                     // coins for the first new room of region n; each one after costs 22% more
  buildSecs0:[8,15,30,60,100,150,220],
  buildSecs:(n,k)=>60*(4+2*k)*(.7+.3*n),               // 4 minutes for the first room of region 1, up to about an hour in region 10
  up:[0,150,600,1800,4500,9000,16000,28000,45000,70000],upScale:n=>Math.pow(1.35,n),
  upSecs:[0,15,60,240,600,1200,2400,3600,5400,7200],
  cook:[0,1.5,5,12,20],                               // how much longer than its basic time a dish of each tier takes
  hearts:n=>1000*Math.pow(1.36,n),
  order:n=>1+Math.floor(n/5),
  byHand:.3,                                          // tapping can do this much of any job; golden guests can do more
};
const MAX_LV=10,DISH_CYCLES=14,AWAY_RATE=.05;
// ---------- the bosses. Each stops the tower growing until it is fed a giant meal, then moves in on a floor of its own and helps out for good ----------
const BOSSES=[
  {id:'eagle',name:'Bald Eagle',place:'Hill Country',order:'potpie brittle layer',perk:'Everyone works 25% faster.'},
  {id:'redbeaver',name:'Redwood Beaver',place:'Redwood Burrows',order:'bread muffins potpie',perk:'Building and upgrades cost 20% less.'},
  {id:'giantpanda',name:'Giant Panda',place:'Bamboo Grove',order:'teacake ricebowl omelette',perk:'Animals stay awake twice as long.'},
  {id:'gator',name:'Marsh Gator',place:'Whispering Marsh',order:'salad lotus tart',perk:'Visitors pay 25% more.'},
  {id:'alleyraccoon',name:'Alley Raccoon',place:'Back Alleys',order:'toastie pizza sundae',perk:'Finds a random ingredient every 20 seconds.'},
  {id:'queenbee',name:'Hornet Queen',place:'Hornet Hollow',order:'scones trifle brittle',perk:'Visitors leave 1 extra heart.'},
  {id:'octopus',name:'Giant Octopus',place:'Coral Shallows',order:'rolls pearl pumpkin',perk:'Dishes cook twice as fast.'},
  {id:'wolfalpha',name:'Grey Wolf Alpha',place:'Night Taiga',order:'risotto stew granola',perk:'Rare ingredients turn up more often.'},
  {id:'polarbear',name:'Giant Polar Bear',place:'Polar Shelf',order:'float sorbet muffins',perk:'Shelves hold 20 more of everything.'},
  {id:'lion',name:'Mountain Lion',place:'Mountain Peak',order:'comet mooncake risotto',perk:'Visitors come 25% more often.'},
  {id:'ironram',name:'Ironhorn Ram',place:'Iron Badlands',order:'chili sunset trifle',perk:'Every hammer tap counts double.'},
];
const region=i=>i>>3,bossAt=n=>BOSSES[n%BOSSES.length],lap=n=>Math.floor(n/BOSSES.length);
const placeName=n=>bossAt(n).place+(lap(n)?' '+(lap(n)+1):''); // after all eleven, the regions come round again with bigger orders
const perk=(S,id)=>{const k=BOSSES.findIndex(b=>b.id===id);return S.bosses>k?1+Math.floor((S.bosses-k-1)/BOSSES.length):0};
const bossOrder=S=>{const o={};for(const k of bossAt(S.bosses).order.split(' '))o[k]=PACE.order(S.bosses);return o};
const mealPies=S=>Math.min(80,30+5*S.bosses),dishCycles=S=>Math.round(DISH_CYCLES*(1+.6*S.bosses)),heartsNeeded=S=>Math.round(PACE.hearts(S.bosses)/50)*50,heartsHere=S=>S.love-S.loveAt;
const capOf=(S,f)=>(f==='pie'?PIE_CAP:CAP)+5*S.bosses+20*perk(S,'polarbear')+(has(S,'ice')?10:0),homeOf=S=>40+16*S.bosses;

const lots=()=>Array.from({length:8},()=>({}));
function newGame(){
  const S={v:3,coins:55,hearts:0,love:0,time:0,food:{pie:6},dishes:{},made:{},met:{},rooms:lots(),bosses:0,loveAt:0,bossPet:{},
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
  const later=TYPES.filter(t=>ROOMS[t].from&&ROOMS[t].from<=S.bosses),dream=first||Math.random()<.6?job:pick(later.length&&Math.random()<.7?later:unlocked(S)); // the later rooms need dreamers too
  if(dream!==job){const k=ROOMS[dream].skill;sk[k]=Math.max(sk[k],3)}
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
const has=(S,t)=>slotOf(S,t)>=0;
const ready=r=>!!r.type&&!(r.work&&r.work.new);
// the job a room is doing: its own, or for the Copycat the one to its right
function jobAt(S,i){const r=S.rooms[i];if(!ready(r))return null;if(r.type!=='copy')return r.type;const n=left(i)&&S.rooms[i+1];return n&&ready(n)&&n.type!=='copy'?n.type:null}
function inSpot(S,i){
  return{oven:()=>nextDoor(S,i,'coop'),coop:()=>nextDoor(S,i,'oven'),dig:()=>(i&7)>5,shop:()=>(i&7)>5,hive:()=>nextDoor(S,i,'garden'),
    mill:()=>nextDoor(S,i,'oven'),tea:()=>(i&7)<2||nextDoor(S,i,'stage'),pond:()=>(i&7)>5,cellar:()=>(i&7)>5,jam:()=>nextDoor(S,i,'hive'),tide:()=>(i&7)>5,den:()=>nextDoor(S,i,'dig'),ice:()=>(i&7)<2,stars:()=>(i&7)<2,grill:()=>nextDoor(S,i,'garden'),
    garden:()=>nextDoor(S,i,'hive')&&!nextDoor(S,i,'dig'),stage:()=>(i&7)<2&&!nextDoor(S,i,'shop'),copy:()=>!!jobAt(S,i)}[S.rooms[i].type]?.()||false;
}
function bonuses(S,i){
  const t=S.rooms[i].type,b=[];
  if(inSpot(S,i))b.push(t==='copy'?{k:1,t:'Great spot! Someone to copy.'}:{k:1.4,t:'Great spot! 40% faster.'});
  if(t==='garden'&&nextDoor(S,i,'dig'))b.push({k:.75,t:'The Dig Site keeps digging up the carrots: 25% slower.'});
  if(t==='stage'&&nextDoor(S,i,'shop'))b.push({k:.75,t:'Hammering next door: 25% slower.'});
  if(nextDoor(S,i,'stage'))b.push({k:1,t:'Music next door keeps everyone awake longer.'});
  if(nextDoor(S,i,'tea'))b.push({k:1,t:'Tea from next door keeps everyone awake longer.'});
  if(nextDoor(S,i,'den'))b.push({k:1.15,t:'The Shroom Den next door helps: 15% faster.'});
  if(t==='oven'&&has(S,'mill'))b.push({k:1.2,t:'Fresh flour from the mill: 20% faster.'});
  return b;
}
function workerSpeed(S,a,i){
  const c=crew(S,i),mate=c.length>1&&c.find(o=>o!==a);let k=fit(a,S.rooms[i].type);
  if(a.trait==='social'&&mate)k*=1.25;if(a.trait==='loner'&&!mate)k*=1.25;if(a.trait==='messy')k*=1.3;if(mate&&mate.trait==='messy')k*=.85;
  return k*(tired(a)?.5:1);
}
const speed=(S,i)=>crew(S,i).reduce((n,a)=>n+workerSpeed(S,a,i),0)*(1+.3*(S.rooms[i].lv-1))*bonuses(S,i).reduce((a,b)=>a*b.k,1)*(1+.25*perk(S,'eagle'));
const deal=(S,c)=>Math.ceil(c*(slotOf(S,'shop')>=0?.85:1)*Math.pow(.8,perk(S,'redbeaver')));
const builtN=(S,n)=>S.rooms.slice(n*8,n*8+8).filter(r=>r.type).length;
// higher regions cost more, and visitors pay more there
const neat=c=>{const u=c<1000?10:c<1e4?50:100;return Math.round(c/u)*u};
const buildCost=(S,n=S.bosses)=>deal(S,neat(n?PACE.build(n)*Math.pow(1.22,builtN(S,n)):PACE.build0[Math.max(0,builtN(S,0)-1)]||0));
// in the very first region the kinds open one by one: how many rooms you need before each
const EARLY={garden:2,hive:3,shop:4,stage:5,copy:6};
// what can go on an empty lot in region n: one of each kind. The newest kind always keeps a place, because its boss will ask for it
const unbuilt=(S,n=S.bosses)=>{const here=S.rooms.slice(n*8,n*8+8),free=here.filter(r=>!r.type).length,k=newRoom(n);
  if(!free)return[];if(free===1&&k&&!here.some(r=>r.type===k))return[k];
  return unlocked(S).filter(t=>!here.some(r=>r.type===t)&&!(n===0&&(EARLY[t]||0)>8-free)).sort((a,b)=>(ROOMS[b].from||0)-(ROOMS[a].from||0))};
// above the first region a room can be turned into another kind, for the price of a new one
const remodelCost=(S,i)=>deal(S,neat(PACE.build(region(i))*1.5));
const couldBe=(S,i)=>region(i)<1?[]:unlocked(S).filter(t=>!S.rooms.slice(region(i)*8,region(i)*8+8).some(r=>r.type===t)).sort((a,b)=>(ROOMS[b].from||0)-(ROOMS[a].from||0));
const upCost=(S,i)=>deal(S,neat((PACE.up[S.rooms[i].lv]||0)*PACE.upScale(region(i))));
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
  if(j==='dig')S.coins+=3;if(j==='tide')S.coins+=10+5*region(i);
  if(j==='stage')love(S,1);if(j==='stars')love(S,3);
}
function addDish(S,i,n){
  const t=S.rooms[i].type,D=dishCycles(S),m=S.meal;if(!t||S.phase!=='cook')return;
  // the eight rooms of the newest region each cook one part. Rooms further down help the same kind of room, or whichever is furthest behind
  const base=S.bosses*8;let k=i-base;
  if(k<0){k=S.rooms.slice(base).findIndex(r=>r.type===t);if(k<0||(m[k]||0)>=D){k=0;for(let q=1;q<8;q++)if((m[q]||0)<(m[k]||0))k=q}n*=.7}
  const was=m[k]||0;if(was>=D)return;
  m[k]=Math.min(D,was+n);
  if(m[k]>=D)say('dish',{i:base+k,t:S.rooms[base+k].type});
  if([0,1,2,3,4,5,6,7].every(q=>(m[q]||0)>=D)){S.phase='feast';S.feast=0;say('feast')}
}

// ---------- the kitchen ----------
// can every room this recipe needs be built yet?
const roomFor=f=>TYPES.find(t=>ROOMS[t].makes===f||ROOMS[t].rare===f);
const within=(S,k)=>Object.keys(RECIPES[k].need).every(f=>(ROOMS[roomFor(f)].from||0)<=S.bosses)&&Object.keys(RECIPES[k].dish||{}).every(d=>within(S,d));
const known=S=>{const m=new Set();S.rooms.forEach((r,i)=>{const j=jobAt(S,i);if(j){m.add(ROOMS[j].makes);if(r.lv>=RARE_LV)m.add(ROOMS[j].rare)}});for(const f in S.food)m.add(f);return m};
// a recipe is in the book once you know where to get everything in it
const canLearn=(S,k,m=known(S))=>Object.keys(RECIPES[k].need).every(f=>m.has(f))&&Object.keys(RECIPES[k].dish||{}).every(d=>canLearn(S,d,m));
function missing(S,k){const R=RECIPES[k],m=[];for(const f in R.need)if((S.food[f]||0)<R.need[f])m.push(f);for(const d in R.dish||{})if((S.dishes[d]||0)<R.dish[d])m.push(d);return m}
function cook(S,k){
  if(S.cooking)return'One dish at a time.';if(!canLearn(S,k))return'You don’t know where to find everything yet.';if(missing(S,k).length)return'You need more ingredients.';
  const R=RECIPES[k];for(const f in R.need)S.food[f]-=R.need[f];for(const d in R.dish||{})S.dishes[d]-=R.dish[d];
  const s=cookTime(S,k);S.cooking={k,s,of:s};say('stir');return true;
}
// one tap of help. It counts for more on long jobs, up to a share of the whole job
function byHand(S,w,k){if(!w)return false;const max=w.of*PACE.byHand;if(w.of>30&&(w.hand||0)>=max)return false;const n=(w.of>30?Math.max(1,w.of*.006):1)*k;w.hand=(w.hand||0)+n;w.s-=n;return true}
const spent=w=>w&&w.of>30&&(w.hand||0)>=w.of*PACE.byHand;
function stir(S){return byHand(S,S.cooking,1)&&(say('stir'),true)}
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
  if(g.want){if(!(S.dishes[g.want]>0))return'They are hoping for '+RECIPES[g.want].name.toLowerCase()+'.';S.dishes[g.want]--;const t=RECIPES[g.want].tier;S.coins+=Math.round((t*t*20+20)*(has(S,'jam')?1.5:1));love(S,t*5)}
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
const site=S=>S.rooms.find(r=>r.work&&r.work.new);
function build(S,i,t){
  const r=S.rooms[i],n=region(i),c=buildCost(S,n);if(r.type||!unbuilt(S,n).includes(t))return'';if(site(S))return'The builders are busy. One new room at a time.';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=buildTime(S,n);S.rooms[i]={type:t,lv:1,w:[],p:0,n:0,work:{new:1,s,of:s}};say('hammer',{i});return true;
}
// how long each job will take, for the buttons
const buildTime=(S,n)=>jobSecs(S,n?PACE.buildSecs(n,builtN(S,n)):PACE.buildSecs0[Math.max(0,builtN(S,0)-1)]||10),upTime=(S,i)=>jobSecs(S,PACE.upSecs[S.rooms[i].lv]*(1+region(i)*.15)),cookTime=(S,k)=>RECIPES[k].s*PACE.cook[RECIPES[k].tier]/(1+perk(S,'octopus'))/(has(S,'cellar')?1.25:1);
function remodel(S,i,t){
  const r=S.rooms[i],c=remodelCost(S,i);if(site(S))return'The builders are busy. One new room at a time.';if(!ready(r)||r.work||S.phase==='cook'||!couldBe(S,i).includes(t))return'';if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=jobSecs(S,PACE.buildSecs(region(i),0));S.rooms[i]={type:t,lv:1,w:[],p:0,n:0,work:{new:1,s,of:s}};say('hammer',{i});return true;
}
function upgrade(S,i){
  const r=S.rooms[i];if(!ready(r)||r.work)return'';if(r.lv>=MAX_LV)return'Already at the top level.';const c=upCost(S,i);if(S.coins<c)return'You need '+c+' coins.';
  S.coins-=c;const s=upTime(S,i);r.work={s,of:s};say('hammer',{i});return true;
}
function swap(S,a,b){ // whole rooms change places, workers and all
  const A=S.rooms[a],B=S.rooms[b];if(a===b)return'';if(A.work||B.work)return'Wait until the building work is done.';
  S.rooms[a]=B;S.rooms[b]=A;say('swap',{i:b});checkSpots(S);return true;
}
function checkSpots(S){S.rooms.forEach((r,i)=>{if(ready(r)&&!S.spots[r.type+(region(i)||'')]&&inSpot(S,i)){S.spots[r.type+(region(i)||'')]=1;love(S,8);say('spot',{i,t:r.type})}})}
function pet(S,i){const c=crew(S,i);if(!c.length)return'';let woke=0;for(const a of c){if(a.energy<60){woke++;love(S,a.trait==='cuddly'?3:1)}a.energy=100}say('pet',{i,woke});return true}
function hurry(S,i){const r=S.rooms[i];if(!r.work)return'';if(!byHand(S,r.work,1+perk(S,'ironram')))return'Your arms are tired! The builders will finish it, or a golden guest can help.';say('hammer',{i});return true}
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
    const calm=(nextDoor(S,i,'stage')||nextDoor(S,i,'tea')?.5:1)/(1+perk(S,'giantpanda'));for(const a of crew(S,i))if(region(i)<S.bosses)a.energy=100;else a.energy=Math.max(0,a.energy-dt/1.8*calm*(a.trait==='lively'?.5:1));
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
  if(S.regulars.length&&open.length){S.goldIn=(S.goldIn??90)-dt;S.visitIn-=dt;if(S.visitIn<=0){
    S.visitIn=Math.max(3.2,10-S.regulars.length*.5)/((1+.6*S.bosses)*(1+.25*perk(S,'lion')));
    S.goldIn=S.goldIn??90;const gold=S.goldIn<=0?1:0;if(gold)S.goldIn=150+Math.random()*120;if(S.visitors.length<Math.min(26,7+5*S.bosses)||gold)S.visitors.push({gold,id:S.id++,kind:pick(S.regulars),to:pick(open),s:'in',t:0})}}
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
// every few minutes a golden guest walks in. Tap them for a hand: they push the longest job along, finish a dish, or tip well
function goldTap(S,id){
  const v=S.visitors.find(o=>o.id===id);if(!v||!v.gold)return'';v.gold=0;
  const jobs=S.rooms.filter(r=>r.work).map(r=>r.work).sort((a,b)=>b.s-a.s),can=[];if(jobs[0]&&jobs[0].s>20)can.push('build','build');if(S.cooking&&S.cooking.s>10)can.push('cook');if(!can.length)can.push('tip');
  const k=pick(can);let c=0;if(k==='build')jobs[0].s-=jobs[0].of*.2;if(k==='cook')S.cooking.s-=S.cooking.of*.6;if(k==='tip'){c=Math.round(60+S.rate*90);S.coins+=c}
  love(S,5);say('gold',{k,c});return true;
}
const tips=S=>(1+.1*Object.keys(S.decor).length)*(1+.25*perk(S,'gator')); // every decoration makes guests 10% more generous
function pay(S,v){
  const r=S.rooms[v.to];if(!ready(r))return;
  const h=({stage:3,pond:3,stars:3}[jobAt(S,v.to)]||1)+perk(S,'queenbee');love(S,h);say('love',{i:v.to,h});
  S.drops.push({id:S.id++,i:v.to,x:Math.random(),v:Math.round((5+2*r.lv)*(1+.5*region(v.to))*GUESTS[v.kind].pay*tips(S)*(r.type==='grill'?2:1)),t:0});
}
function awayPay(S,secs){ // slow earnings while the game is closed, for as long as it is closed
  const s=secs;if(s<120||!S.animals.length)return null;
  const coins=Math.round(S.rate*s*AWAY_RATE),got={};S.coins+=coins;
  S.rooms.forEach((r,i)=>{const j=ready(r)&&r.w.length&&jobAt(S,i);if(j){const f=ROOMS[j].makes,cap=capOf(S,f),n=Math.max(0,Math.min(cap-(S.food[f]||0),Math.floor(s/120)));if(n){S.food[f]=(S.food[f]||0)+n;got[f]=(got[f]||0)+n}}});
  for(const r of S.rooms)if(r.work)r.work.s=Math.min(r.work.s,Math.max(.1,r.work.s-s));if(S.cooking)S.cooking.s=Math.max(.1,S.cooking.s-s); // building and cooking carry on too
  for(const a of S.animals)a.energy=100;return{coins,food:Object.values(got).reduce((a,b)=>a+b,0),s};
}
// the first thing in the way of a recipe: a room that is missing, or one that is still too small
function lacking(S,k,m=known(S)){
  for(const f in RECIPES[k].need)if(!m.has(f)){const t=TYPES.find(t=>ROOMS[t].makes===f||ROOMS[t].rare===f);return has(S,t)?'Upgrade the '+ROOMS[t].name+' to level 3 for '+FOODS[f].toLowerCase()+'.':S.rooms.some(r=>!r.type)?'Build the '+ROOMS[t].name+' for '+FOODS[f].toLowerCase()+'.':'Turn a room into the '+ROOMS[t].name+' for '+FOODS[f].toLowerCase()+'.'}
  for(const d in RECIPES[k].dish||{}){const q=lacking(S,d,m);if(q)return q}return'';
}
function goal(S){
  if(S.placing){const a=byId(S,S.placing);return'Tap a room for '+a.name+'. More stars means a better fit.'}
  if(S.phase==='eagle'){const l=orderLeft(S),b=bossAt(S.bosses).name,p=mealPies(S),lack=l.map(k=>lacking(S,k)).find(Boolean);if(lack)return lack;return l.length?'The '+b+' wants '+RECIPES[l[0]].name.toLowerCase()+'.':(S.food.pie||0)<p?'Save up '+p+' pies for the giant meal.':'Start the giant meal!'}
  if(S.phase==='cook')return'Tap the rooms to help cook!';
  if(S.phase==='feast')return'The '+bossAt(S.bosses).name+' is eating...';
  const n=S.animals.length,g=S.gate.find(o=>o.a);
  if(g)return n?g.a.name+' would like to move in!':g.a.name+' is hungry. Feed them!';
  if(!n)return'Someone is coming to the gate...';
  if(S.cooking&&!spent(S.cooking))return'Tap Stir to cook faster.';
  if(S.coming.length)return'Something smells good. Who is that?';
  const w=site(S);if(w&&!spent(w.work))return'Tap the scaffolding to build faster.';
  const m=known(S),fresh=BOOK.filter(k=>!S.made[k]&&canLearn(S,k,m));
  if(!S.cooking&&fresh.some(k=>!missing(S,k).length))return'Cook a new recipe to attract a new animal.';
  if(!w&&unbuilt(S).length&&S.coins>=buildCost(S))return S.bosses?'Build a room in '+placeName(S.bosses)+'.':'Build a room to get a new ingredient.';
  if(fresh.length)return'Gather ingredients for '+RECIPES[fresh[0]].name.toLowerCase()+'.';
  if(w)return'Building the '+roomName(w)+'. It carries on while you are away.';
  if(unbuilt(S).length)return'Earn '+buildCost(S)+' coins for the next room.';
  {const q=BOOK.filter(k=>!canLearn(S,k,m)&&within(S,k)).map(k=>lacking(S,k,m)).find(Boolean);if(q)return q}
  return'Earn hearts: '+heartsHere(S)+' of '+heartsNeeded(S)+'. Something big is coming closer.';
}

// ---------- names ----------
const NAME_MAX=14;
const tidy=t=>Array.from(String(t).replace(/\s+/g,' ').trim()).slice(0,NAME_MAX).join('').trim();
const roomName=r=>r.name||ROOMS[r.type].name;
// an empty name gives the usual one back
function renameAnimal(S,id,t){const a=byId(S,id);if(!a)return'';a.name=tidy(t)||SPECIES[a.sp][0];return true}
function renameRoom(S,i,t){const r=S.rooms[i];if(!r||!r.type)return'';const n=tidy(t);if(n&&n!==ROOMS[r.type].name)r.name=n;else delete r.name;return true}

// ---------- what the animals are thinking. Some of it is a hint, the rest is just them ----------
const QUIPS={
  piper:["Everything smells like pie. I have never been happier.", "I barked at the oven. It started it."],
  pipaw:["Grandpa rules: naps first, pies second.", "I have been baking since before you were a puppy."],
  fox:["I did not eat the missing pie. It was already missing.", "I have a plan. It is mostly pie."],
  raccoon:["I washed my hands twice. And the pie.", "One person's trash is my lunch."],
  crab:["I walked to work sideways again. Still on time.", "Free hugs. Careful, though."],
  macpeng:["I am dressed for a party and nobody has invited me.", "Slid down the hall. Would do it again."],
  orangutan:["I can stir four bowls at once. Watch.", "Long arms, short breaks."],
  pelican:["Yes, I am saving that for later. In my mouth.", "I can fit nine pies in here. We checked."],
  phoenix:["The oven asked me for advice today.", "I sneezed and toasted the bread. You are welcome."],
  dex:["I can hear the ground from here.", "I buried something important. I forget what."],
  hedgehog:["I give very careful hugs.", "A leaf is stuck on me. I think it suits me."],
  armadillo:["Rolled to work. Did not stop in time.", "If it gets scary I simply become a ball."],
  wolf:["I only howl on my lunch break.", "Everyone thinks I am tough. I cried at the song."],
  dungbeetle:["I pushed something very big today. Ask me about it.", "Round things are the best things."],
  scorpion:["I wave with my tail. People keep leaving.", "I am sweet once you get to know me."],
  anglerfish:["I brought my own light.", "It is so bright up here. Who turned on the sky?"],
  shrimp:["I can see twelve kinds of colors. This wall is two of them.", "I punched a rock. The rock lost."],
  slug:["I left home on Monday. I am nearly at work.", "Do not rush me. This is me rushing."],
  chicken:["I crossed the hall. Do not ask why.", "I laid an egg and nobody clapped."],
  rooster:["I woke everyone up. You are welcome.", "I practiced my morning song. All night."],
  goose:["I honked at a guest. They deserved it.", "This hallway is mine now."],
  mamaduck:["Everyone stay in a line, please.", "Have you eaten? You look like you have not eaten."],
  seaturtle:["I am 90 and this is my first job.", "Slow and steady wins the pie."],
  pigeon:["I found a crumb. Best day ever.", "I know this city. This is not a city. I still know it."],
  kangaroo:["I keep my lunch in my pocket. And my hat.", "Took the stairs. All of them. At once."],
  bearcub:["I am not sleepy. You are sleepy.", "I got honey on the ceiling. Do not look up."],
  owl:["Who? No, really, who took my pencil?", "I read the whole recipe book. Twice."],
  beaver:["I fixed the shelf. Then I ate it.", "This wall could use more wood. So could that one."],
  woodpecker:["Knock knock. No, really, I love knocking.", "I have a headache and no regrets."],
  rhino:["I moved the piano. We did not need it moved.", "Small, but have you seen my horn?"],
  gorilla:["I am very gentle. I only broke two chairs.", "I picked you a flower. It was a tree."],
  mantis:["I stand like this because it looks wise.", "Every nail is a small meditation."],
  hammerhead:["Yes, I have heard the joke. I AM the hammer.", "I can see both ends of the hall at once."],
  swordfish:["Opened a letter today. Then a door.", "Please stop handing me fruit to slice."],
  goat:["The blueprints were delicious.", "I stood on the roof. It was right there."],
  tiger:["Told a joke. Everyone laughed very fast.", "I am practicing my indoor roar."],
  hive:["We took a vote. We love it here.", "Buzz means yes. Buzz also means no."],
  hummingbird:["I had six breakfasts and it is only nine.", "SorryIcannotstoptotalk."],
  caterpillar:["Big plans. I am going to change completely.", "I bought forty shoes. Two were the wrong size."],
  dragonfly:["I am not a dragon. I checked.", "I flew backwards by accident and everyone cheered."],
  frog:["I sat very still for an hour. Great meeting.", "There is a fly in here. Leave it to me."],
  axolotl:["I am always smiling. It is just my face. But also yes.", "I stubbed my toe. I will grow another."],
  pufferfish:["I am calm. I am calm. I am NOT calm.", "I held my breath in the lift and got stuck."],
  cobra:["I bought a scarf. It is all scarf.", "I am only hissing the tune."],
  elephant:["I remember everyone's birthday. Everyone's.", "I sneezed. Sorry about the window."],
  snail:["I live at work. I also live at home.", "Somebody passed me on the stairs. A plant, I think."],
  spitllama:["I only spit when I am excited. I am often excited.", "My hair took no time at all."],
  porcupine:["I lost a needle in the carrots. Chew slowly.", "I popped the birthday balloon. Again."],
  redsquirrel:["I hid 300 nuts and remember four of them.", "Is anyone using that acorn?"],
  archerfish:["I watered the plants from across the room.", "I got the bug. And the lamp."],
  squid:["I wrote a letter. I am the pen.", "Oops. Ink."],
  penguin:["I waddled 40 floors in my dreams.", "I brought you a pebble. It is a very good pebble."],
  otter:["I have a favorite rock. Want to meet it?", "I held hands with my roommate so we would not float off."],
  goldfish:["What a nice castle. What a nice castle!", "I had something to tell you. It is gone now."],
  dolphin:["I did a flip. Nobody was looking. I did it again.", "I know a joke, but it is very high-pitched."],
  songbird:["I have a song stuck in my head. I put it there.", "La la la. That one is about soup."],
  peacock:["I am not showing off. This is my resting tail.", "I took one look in the mirror. It took an hour."],
  toucan:["My nose got here before I did.", "I can taste all the colors on my beak."],
  falcon:["I arrived before I left.", "I spotted a crumb from three floors up."],
  jellyfish:["I went with the flow. The flow went to the lift.", "No bones, no worries."],
  eel:["I shook hands with the new worker. Oops.", "I fixed the light. I was the light."],
  bat:["I read the sign upside down. It makes more sense.", "Good evening. Is it still evening?"],
  goldeagle:["The view from here is acceptable.", "The boss and I are cousins. We do not discuss it."],
  orca:["I took a bath and now the hall has a bath.", "I am wearing black and white. It goes with everything."],
  mrfreeze:["Is it hot in here, or is it everyone but me?", "I left my snack out and it is still frozen."],
  parrot:["Is it hot in here? Is it hot in here?", "I never repeat gossip. I never repeat gossip."],
  chameleon:["I have been in this room for an hour. Nobody noticed.", "I tried plaid today. I need to lie down."],
  octopus:["I gave eight high fives. It was one person.", "I would help, but my hands are full. Six of them."],
  glassfrog:["You can see what I had for lunch. It was good.", "I have nothing to hide. Really."],
  luckycat:["I waved at everyone today. Everyone.", "Found a coin. Then another. It just happens."],
  hermit:["I moved house this morning. Same address.", "Knock before you lift my roof."],
  cat:["I pushed a cup off the table. It had to be done.", "I sat on the plans. They are my plans now."]
};
// everything this animal might say right now: [things it wants or notices], [things it would say any day]
function thoughts(S,a){
  const i=roomOf(S,a.id),r=i>=0&&S.rooms[i],mate=r&&crew(S,i).find(o=>o!==a),D=ROOMS[a.dream].name,want=[],any=QUIPS[a.sp].slice();
  const free=S.rooms.some(o=>ready(o)&&o.type===a.dream&&o.w.length<2),exists=has(S,a.dream),best=Object.keys(a.sk).sort((x,y)=>a.sk[y]-a.sk[x])[0];
  if(!r)want.push(free?'Is there a spot free in the '+D+'? Asking for me.':exists?'I keep dreaming about the '+D+'.':'Someone should build a '+D+'. Just saying.');
  else{
    const here=roomName(r).replace(/^the /i,'');
    if(tired(a))return[['Five more minutes...','Is it nap o’clock yet?','I am just resting my eyes. Pet me if it is urgent.'],[]];
    if(r.type===a.dream)any.push('I get paid for this? I would do it for free.','The '+here+' is everything I dreamed of.');
    else want.push(exists?'The '+here+' is nice. The '+D+' is nicer.':'One day there will be a '+D+' here, and I will be ready.');
    if(a.sk[ROOMS[r.type].skill]<2)want.push('I have no idea what I am doing, and it shows.','I am better at '+SKILLS[best].toLowerCase()+', you know.');
    if(a.trait==='loner')mate?want.push(mate.name+' breathes so loudly.','I do my best work alone.'):any.push('Nobody here but me. Perfect.');
    if(a.trait==='social')mate?any.push(mate.name+' and I have a secret handshake now.'):want.push('It is quiet in here. Too quiet.');
    if(a.trait==='messy'&&mate)want.push(mate.name+' says I am messy. I say creative.');
    if(mate&&mate.trait==='messy')want.push('I found '+mate.name+'’s lunch in my hat.');
    if(r.type==='garden'&&nextDoor(S,i,'dig'))want.push('Who keeps digging up my carrots?');
    if(r.type==='stage'&&nextDoor(S,i,'shop'))want.push('I cannot hear myself sing over all that hammering.');
    if(nextDoor(S,i,'stage')&&r.type!=='stage')any.push('I love the music next door.');
    if(inSpot(S,i))any.push('Best spot in the building.');else want.push('This room would be happier '+ROOMS[r.type].spot+'.');
    const f=ROOMS[r.type].makes;if(f&&f!=='pie'&&(S.food[f]||0)>=capOf(S,f))want.push('The '+FOODS[f].toLowerCase()+' shelf is full. Can somebody cook something?');
  }
  if(a.trait==='lucky')any.push('I found a coin in my shoe. I do not wear shoes.');if(a.trait==='cuddly')any.push('I could use a cuddle. No reason.');if(a.trait==='lively')any.push('I ran up the stairs. Twice. For fun.');
  if(S.phase==='eagle'){const l=orderLeft(S);want.push('There is a '+bossAt(S.bosses).name+' on the roof. Is nobody else worried?');if(l.length)want.push('The boss wants '+RECIPES[l[0]].name.toLowerCase()+'. I would share mine, but no.')}
  const dish=BOOK.find(k=>RECIPES[k].loves.includes(a.sp));if(dish)any.push('I would go anywhere for '+RECIPES[dish].name.toLowerCase()+'.');
  if(S.bosses)any.push('The '+bossAt(S.bosses-1).name+' waved at me in the lift.');
  return[want,any];
}
function think(S,a){const[w,y]=thoughts(S,a);return pick(w.length&&(!y.length||Math.random()<.45)?w:y)}

// ---------- saves from the first version still load ----------
function upgradeSave(O){
  if(O.v===3)return O;if(O.v===2){O.v=3;if(O.phase==='cook')O.meal={};return O}if(O.v!==1)return null;
  const map={piper:'oven',dex:'dig',chicken:'coop',beaver:'shop',hive:'hive',elephant:'garden',songbird:'stage',parrot:'copy'},rec={dex:'platter',chicken:'eggs',beaver:'twists',hive:'buns',elephant:'cake',songbird:'crackers',parrot:'tart'};
  const S=newGame();S.rooms[6]={};S.coins=O.coins;S.hearts=S.love=O.hearts;S.time=O.time;S.fed=O.fed;S.regulars=O.regulars||[];S.food.pie=Math.min(PIE_CAP,Math.floor(O.food));if(O.phase==='done'){S.bosses=1;S.loveAt=S.love;S.rooms.push(...lots())}
  const add=(w,i)=>{const a=born(S,w,1);S.animals.push(a);S.met[w]=1;if(rec[w])S.made[rec[w]]=1;if(i>=0){S.rooms[i]={type:map[w],lv:O.rooms[i].lv||1,w:[a.id],p:0,n:0};S.dreamt[a.id]=1}};
  O.rooms.forEach((r,i)=>{if(r.who)add(r.who,i)});if(O.placing)add(O.placing,-1);
  if(!S.rooms.some(r=>r.type==='oven')){const e=S.rooms.findIndex((r,i)=>i>5&&!r.type);S.rooms[e<0?S.rooms.findIndex(r=>!r.type):e]={type:'oven',lv:1,w:[],p:0,n:0}}
  let paid=O.rooms.filter(r=>r.built&&!r.who).length-(O.rooms.some(r=>r.who==='piper')?0:1);if(paid>0)S.coins+=paid*100; // rooms that stood empty are paid back
  return S;
}
if(typeof module!=='undefined')module.exports={FOODS,ROOMS,TYPES,SPECIES,TRAITS,SKILLS,RECIPES,BOOK,GUESTS,DECOR,WEAR_COST,BOSSES,newGame,tick,feed,assign,rest,exchange,rehome,build,upgrade,swap,pet,petBoss,hurry,grab,cook,stir,setOut,startMeal,buyDecor,wear,missing,canLearn,known,unbuilt,buildCost,upCost,jobAt,bonuses,speed,fit,born,crew,inSpot,addDish,awayPay,goal,event,slotOf,ready,openSpot,upgradeSave,orderLeft,byId,roomOf,capOf,perk,bossOrder,mealPies,dishCycles,heartsNeeded,heartsHere,placeName,bossAt,unlocked,newRoom,remodel,remodelCost,EARLY,couldBe,within,lacking,site,spent,goldTap,PACE,NAME_MAX,QUIPS,roomName,renameAnimal,renameRoom,thoughts,think,has,buildTime,upTime,cookTime};
