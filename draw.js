// Everything on the canvas. Sizes are in game pixels; the canvas is scaled up by a whole number so pixels stay square.
const cv=document.getElementById('g'),c=cv.getContext('2d');
let W=187,H=250,Z=1,LAY=null,blink=0;
const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
const FACE='"Press Start 2P",ui-monospace,monospace';
function txt(s,x,y,col,al,edge){c.font='8px '+FACE;c.textAlign=al||'left';c.textBaseline='top';if(edge){c.fillStyle=edge;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]])c.fillText(s,x+a,y+b)}c.fillStyle=col;c.fillText(s,x,y)}

function layout(cssW,cssH,dpr){
  const pw=Math.round(cssW*dpr),ph=Math.round(cssH*dpr);
  Z=Math.max(1,Math.floor(Math.min(pw/172,ph/242)));W=Math.ceil(pw/Z);H=Math.ceil(ph/Z);
  cv.width=W*Z;cv.height=H*Z;cv.style.width=cv.width/dpr+'px';cv.style.height=cv.height/dpr+'px';scenery=null;
  const bw=Math.min(W-8,236),roomW=Math.floor((bw-18-9)/2),bw2=roomW*2+27,x=Math.round((W-bw2)/2);
  LAY={x,bw:bw2,roomW,g0:H-10,fh:36,bh:58,shaft:x+roomW*2+9,rooms:[],boss:[]};
}
// The tower can be any height, so the picture slides: cam is how many game pixels we have climbed.
const view={cam:0,to:null};
const SEC=()=>LAY.fh*4+LAY.bh,topAt=n=>31+n*SEC()+LAY.fh*4; // how high above the ground the roof is while region n is being built
const camMax=S=>Math.max(0,Math.round(topAt(S.bosses)+76-(H-10)));
const camFor=(S,n)=>Math.max(0,Math.min(camMax(S),Math.round(31+n*SEC()+LAY.fh*2+10-H/2))); // region n in the middle of the picture
const lookAt=n=>{view.to=n};
function place(S,dt){
  const max=camMax(S);if(view.to!=null){const q=view.to==='top'?max:view.to==='ground'?0:camFor(S,view.to);view.cam+=(q-view.cam)*Math.min(1,dt*7);if(Math.abs(q-view.cam)<1){view.cam=q;view.to=null}}
  view.cam=Math.max(0,Math.min(max,view.cam));
  const L=LAY,g=L.ground=L.g0+Math.round(view.cam),base=g-31;L.top=g-topAt(S.bosses);
  for(let i=0;i<S.rooms.length;i++){const l=i&7,q=L.rooms[i]||(L.rooms[i]={});q.x=L.x+3+(l%2)*(L.roomW+3);q.y=base-(i>>3)*SEC()-(4-(l>>1))*L.fh;q.w=L.roomW;q.h=L.fh-4}
  L.rooms.length=S.rooms.length;L.boss=Array.from({length:S.bosses},(_,n)=>({x:L.x+3,y:base-(n+1)*SEC(),w:L.roomW*2+3,h:L.bh-4}));
}
const inView=q=>q.y<H&&q.y+q.h>-4;
const regionInView=S=>Math.max(0,Math.min(S.bosses,Math.floor((view.cam+H/2-41)/SEC())));

// ---------- sprites ----------
function rows(b,r,p,x,y,s,flip,over){const n=r[0].length;
  r.forEach((row,j)=>{for(let i=0;i<n;){let m=i+1;while(m<n&&row[m]===row[i])m++;if(row[i]!=='.'){b.fillStyle=over||p[row[i]];b.fillRect(x+(flip?n-m:i)*s,y+j*s,(m-i)*s,s)}i=m}})}
const sprite=(id,x,y,flip)=>rows(c,SPR[id].r,SPR[id].p,Math.round(x+8-SPR[id].r[0].length/2),Math.round(y),1,flip); // x is the left of a 16 wide spot; other widths are centered on it
// 9x9 ingredient pictures, drawn for this game
const FOOD_ART={
  pie:[{a:'#ffe0ac',b:'#c07c3c',c:'#8a4a20'},'.........|..aaaaa..|.aabaaba.|aaaaaaaaa|bbbbbbbbb|.bcbcbcb.|.bbbbbbb.|.........'],
  truffle:[{a:'#6a4a3a',b:'#8c6850',c:'#3c2820'},'.........|..aaaa...|.abbaaa..|aabaacaa.|aaaaaaaac|acaabaac.|.aaaaacc.|...ccc...'],
  egg:[{a:'#fff8ea',b:'#e0ccb0'},'...aa....|..aaaa...|.aaaaaa..|.aaaaaa..|aaaaaaab.|aaaaaabb.|.aaaabb..|..bbbb...'],
  syrup:[{a:'#c8641c',b:'#f09a3c',c:'#fff4dc',d:'#8a3e10'},'...cc....|...cc....|..aaaa...|.abaaaa..|.acccca..|.acccca..|.abaaad..|..dddd...'],
  honey:[{a:'#ffc428',b:'#fff0a8',c:'#e8dcc0',d:'#c88810'},'.ccccccc.|..aaaaa..|.abaaaaa.|abaaaaaad|abaaaaaad|.aaaaaad.|..ddddd..|.........'],
  carrot:[{a:'#ff8a2c',b:'#d8641c',c:'#6cc050'},'.....c.c.|......cc.|....aacc.|...aaaa..|..abaaa..|..aaab...|.aab.....|.a.......'],
  seed:[{a:'#e8d8a0',b:'#5a4a30'},'.........|..a...a..|.aba.aba.|.aba.aba.|..a.a.a..|...aba...|...aba...|....a....'],
  butter:[{a:'#ffe878',b:'#e8c040',c:'#fff8c8'},'.........|..cccccc.|.ccccccaa|aaaaaaaab|aaaaaaabb|aaaaaaab.|bbbbbbb..|.........'],
  salt:[{a:'#ffffff',b:'#b8d0e8',c:'#8aa8c8'},'....a....|...aab...|..aaabb..|.aaaabbc.|.aabbbbc.|aaabbbcc.|.bbbbcc..|.........'],
  cream:[{a:'#ffffff',b:'#c8d8f0',c:'#6fb6ff'},'..ccccc..|...aaa...|..aaaab..|.aaaaaab.|.accccca.|.aaaaaab.|.aaaaabb.|..bbbbb..'],
  nut:[{a:'#a87040',b:'#784820',c:'#d0a070'},'.........|...bbb...|..acaab..|.acabaab.|.aaabaab.|.acabaab.|..aabab..|...bbb...'],
  petal:[{a:'#ff8fc0',b:'#ffd84a',c:'#ffc0dc'},'...aa....|..acca...|.aa.caaa.|acaabbaca|acaabbaca|.aa.caaa.|..acca...|...aa....'],
  pumpkin:[{a:'#f07820',b:'#c85810',c:'#4c8840'},'....cc...|....c....|.aabaaba.|aabaaabaa|aabaaabaa|aabaaabaa|.abaaaba.|..bbbbb..'],
  berry:[{a:'#c02858',b:'#ff6a90',c:'#5a9450'},'....c....|..c.cc...|..aac....|.abaaaaa.|.aaaabaa.|..aaaaaaa|...aa.aa.|.........'],
  flour:[{a:'#f4ead8',b:'#c8b898',c:'#a8743a'},'..aaaaa..|...bbb...|..aaaaa..|.aaaaaab.|.aacccab.|.aacccab.|.aaaaaab.|..bbbbb..'],
  oats:[{a:'#e0b860',b:'#a87c30',c:'#8a9a40'},'...a.a...|..aabaa..|..baaab..|..aabaa..|..baaab..|...aba...|....c....|....c....'],
  tea:[{a:'#5aa048',b:'#8fd070',c:'#38702c'},'....a....|...aba...|...aba.c.|.c.aba.cc|cc.aba.c.|.ccaaacc.|..ccacc..|....c....'],
  rice:[{a:'#ffffff',b:'#d0dce8',c:'#3a68b0',d:'#24488a'},'...aaa...|..aabaa..|.aabaaba.|aabaabaab|ccccccccc|.ccccccd.|..ccccd..|...ddd...'],
  cress:[{a:'#6cc050',b:'#a8e080',c:'#3f8038'},'.aa...aa.|abaa.aaba|aaaa.aaaa|.aacacaa.|...cac...|.aa.c.aa.|.abaccba.|....c....'],
  lotus:[{a:'#f0dcc0',b:'#b08c68',c:'#8a6848'},'..aaaaa..|.aabaaba.|aaaaaaaaa|abaacaaba|abaacaaba|aaaaaaaaa|.aabaaba.|..ccccc..'],
  cheese:[{a:'#ffd048',b:'#d89c20',c:'#fff0a0'},'......cc.|....ccaa.|..ccaaaaa|ccaaaaaaa|aaabbaaaa|aaabbaaba|aaaaaaaaa|bbbbbbbbb'],
  pickle:[{a:'#6a9a30',b:'#a0c850',c:'#40661c'},'......aa.|....aaba.|...aabaac|..abaaac.|.aaabac..|aabaac...|abaac....|.ccc.....'],
  jam:[{a:'#c02848',b:'#ff7088',c:'#e8dcc0',d:'#80142c'},'.ccccccc.|..ccccc..|.aaaaaaa.|.abaaaad.|.acccccd.|.acccccd.|.abaaaad.|..ddddd..'],
  royal:[{a:'#ffe8a0',b:'#fffbe0',c:'#a060d0',d:'#7038a0'},'..c.c.c..|..ccccc..|.aaaaaaa.|.abbaaac.|.abaaaac.|.aaaaaac.|.aaaaacc.|..ddddd..'],
  seaweed:[{a:'#2f8a5a',b:'#58c088',c:'#1c5a3c'},'.a...b...|.ab..bb.a|..a.b..aa|..aab.aa.|.ca.bba..|.c..ab.c.|..c.ac.c.|...cacc..'],
  pearl:[{a:'#f4f0ff',b:'#ffffff',c:'#b8b0d8',d:'#ffc0dc'},'.........|...aaa...|..abbaa..|.abbaaad.|.abaaaad.|.aaaaadc.|..aaddc..|...ccc...'],
  mushroom:[{a:'#d84838',b:'#fff4e0',c:'#c8b090'},'...aaa...|..abbaa..|.aabbaba.|aaaaaaaaa|abbaaabba|...bbb...|...bbc...|..bbbcc..'],
  juniper:[{a:'#4a58a8',b:'#8898e0',c:'#3f7050'},'....c....|.cc.c.cc.|..cccc...|.aa.c.aa.|abaacabaa|aaaa.aaaa|.aabaaaa.|...aaa...'],
  ice:[{a:'#a8e0f8',b:'#e8faff',c:'#68b0d8'},'..bbbbbb.|.bbbbbba.|aaaaaaaca|abbaaaaca|abaaaaaca|aaaaaaaca|aaaaaaac.|cccccccc.'],
  snowberry:[{a:'#f4f8ff',b:'#b8c8e0',c:'#5a9450'},'....c....|.cc.cc...|..aac.aa.|.aaabaaab|.aaabaaab|..bbaabb.|...aaab..|....bb...'],
  star:[{a:'#ffe04a',b:'#fff8b0',c:'#e0a020'},'....a....|...aba...|...aba...|aaabbbaaa|.aabbbac.|..aabac..|..aacaa..|.aa...ac.'],
  moon:[{a:'#f0f0ff',b:'#a8b0e0',c:'#6870b0'},'...aaa...|.aaab....|.aab.....|aaab.....|aaab.....|.aab....a|.aaabbba.|...aaac..'],
  pepper:[{a:'#e83020',b:'#ff8060',c:'#4c9840'},'.....cc..|....cc...|...aaa...|..abaaa..|..abaaa..|..aaaa...|.aaaa....|aaa......'],
  spice:[{a:'#a84818',b:'#e07830',c:'#d8c8a8',d:'#8a7858'},'.........|...bbb...|..babab..|.abbabba.|ccccccccc|.cccccd..|..cccdd..|...ddd...'],
};
function foodIcon(g,f,x,y,s){const A=FOOD_ART[f];if(A)rows(g,A[1].split('|'),A[0],Math.round(x),Math.round(y),s||1)}
function dressed(el){const b=el.getContext('2d');el.width=24;el.height=28;manda(9,27,false,b,S&&S.wear)}
function wearIcon(el,kind,id){const b=el.getContext('2d');el.width=24;el.height=28;manda(9,27,false,b,{[kind]:id})}
function iconCanvas(el,who,kind){
  if(el.dataset.food){el.width=9;el.height=9;foodIcon(el.getContext('2d'),el.dataset.food,0,0);return}
  if(el.dataset.boss){const A=BOSS_ART[el.dataset.boss],q=A.f.idle.r;el.width=q[0].length;el.height=q.length;rows(el.getContext('2d'),q,A.p,0,0,1,true);return}
  if(el.dataset.wear){const[k,id]=el.dataset.wear.split(':');wearIcon(el,k,id);return}
const b=el.getContext('2d');el.width=el.height=who?16:20;b.clearRect(0,0,20,20);
  if(who&&!SPR[who+'_icon']){const A=SPR[who],w=A.r[0].length,h=A.r.length,n=Math.max(16,w,h);if(!el.closest('.no'))el.style.background='#5f5596';el.width=el.height=n;rows(b,A.r,A.p,Math.floor((n-w)/2),Math.floor((n-h)/2),1);return} // wild ones have no portrait, so show the whole animal
  if(who)rows(b,SPR[who+'_icon'].r,SPR[who+'_icon'].p,0,0,1);else{wild(kind,kind==='bear'?1:5,18,false,0,b)}}
// the wild animals are Legend of Manda's own block drawings. They face left; flip turns them right
function wild(kind,x,y,flip,t,ctx){
  const D='#14111f',g=ctx||c,w={bunny:10,turtle:14,squirrel:8,llama:10,bird:10,boar:14,skunk:13,bear:18,mole:8}[kind];
  x=Math.round(x);y=Math.round(y);
  const b=(a,j,m,h,col)=>{g.fillStyle=col;g.fillRect(flip?x+w-a-m:x+a,y+j,m,h)};
  const step=t&&Math.floor(t*6)%2;if(step)y-=1;
  switch(kind){
    case'bunny':{const k='#f1ece2';b(0,-6,9,6,k);b(1,-10,2,4,k);b(4,-10,2,4,k);b(8,-5,2,2,'#fff');b(1,-5,1,1,D);break}
    case'turtle':{const k='#4f9a5a';b(3,-7,10,5,k);b(5,-9,6,2,k);b(0,-6,3,3,'#b6d77a');b(4,-2,2,2,'#b6d77a');b(10,-2,2,2,'#b6d77a');b(0,-6,1,1,D);break}
    case'squirrel':{const k='#d07a35';b(5,-10,3,8,'#f0a060');b(0,-6,6,6,k);b(-1,-8,4,3,k);b(-1,-7,1,1,D);break}
    case'llama':{const k='#e6d3a3';b(2,-7,8,4,k);b(2,-3,2,3,k);b(8,-3,2,3,k);b(1,-13,3,6,k);b(-1,-14,4,3,k);b(2,-16,1,2,k);b(0,-13,1,1,D);break}
    case'bird':{const k='#5b8cff';b(1,-5,8,4,k);b(0,-6,3,3,k);b(-2,-5,2,1,'#ffd84a');b(3,step?-8:-2,4,3,'#9fbaff');b(0,-6,1,1,D);break}
    case'boar':{const k='#9a6650';b(2,-9,12,7,k);b(3,-2,2,2,k);b(11,-2,2,2,k);b(0,-8,4,5,k);b(-1,-5,2,1,'#fff');b(1,-7,1,1,D);break}
    case'skunk':{const k='#4a4458';b(9,-11,4,8,k);b(10,-11,1,6,'#fff');b(1,-6,9,5,k);b(2,-7,8,1,'#fff');b(-1,-5,3,3,k);b(0,-4,1,1,D);break}
    case'bear':{const k='#7a4a2a';b(0,-14,18,14,k);b(1,-17,4,3,k);b(12,-17,4,3,k);b(-2,-9,4,4,'#c89a6a');b(2,-12,2,2,D);break}
    case'mole':b(0,-8,8,8,'#8a7a9a');b(-1,-5,2,2,'#ff9ab5');b(1,-2,2,2,'#e8d8c8');b(1,-7,1,1,D);break;
  }
}
const wearArt=(b,list,id)=>{const d=id&&list.find(o=>o.id===id);if(d)for(const q of d.art.split(',')){const[x,y,w,h,col]=q.split(' ');b(+x,+y,+w,+h,col)}};
function manda(x,y,flip,ctx,W){const g=ctx||c,b=(a,j,w,h,col)=>{g.fillStyle=col;g.fillRect(flip?x+8-a-w:x+a,y+j,w,h)};
  b(-1,-16,3,10,'#6b3f22');b(0,-19,8,4,'#6b3f22');b(2,-15,6,4,'#f1c27d');b(6,-14,1,1,'#14111f');b(1,-11,7,6,'#5ee6c8');b(2,-5,2,5,'#2d2a4a');b(5,-5,2,5,'#2d2a4a');
  if(W){wearArt(b,SHIRTS,W.shirt);wearArt(b,HATS,W.hat)}}
function boss(id,k,x,y,flip){const A=BOSS_ART[id],a=A.f[k?'idle2':'idle'];rows(c,a.r,A.p,Math.round(x),Math.round(y-a.r.length),1,flip)}
const bossW=id=>BOSS_ART[id].f.idle.r[0].length,bossH=id=>BOSS_ART[id].f.idle.r.length;
function eagle(pose,x,y,flip){const A=BOSS_ART.eagle,a=A.f[pose];rows(c,a.r,A.p,Math.round(x),Math.round(y-a.r.length),1,flip)}
const heart=(x,y,col)=>{x=Math.round(x);y=Math.round(y);box(x,y,2,2,col);box(x+3,y,2,2,col);box(x,y+1,5,2,col);box(x+1,y+3,3,1,col);box(x+2,y+4,1,1,col)};
const coin=(x,y)=>{x=Math.round(x);y=Math.round(y);box(x+1,y,3,5,'#ffd84a');box(x,y+1,5,3,'#ffd84a');box(x+2,y+1,1,3,'#b8860b')};
const pie=(x,y)=>{box(x+1,y-4,7,2,'#ffe0ac');box(x,y-2,9,2,'#c07c3c')};

// ---------- Hill Country, painted once per size ----------
let scenery=null,HILL_MIX='#24485a'; // the plain colour at the very top of the painted sky
function paintHills(){
  scenery=document.createElement('canvas');scenery.width=W;scenery.height=H;const g=scenery.getContext('2d'),K=HILL_COL,hold=H,dy=hold-226;
  const b=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y+dy,w,h)};
  for(let i=0;i<4;i++)b(0,i?20+i*22:-dy,W,hold,K.sky[i]);
  const sx=W-46;b(sx,16,14,14,K.sun);b(sx-2,19,18,8,K.sun);b(sx+3,13,8,20,K.sun);
  for(let i=0;i<6;i++){const x=i*96+(i%2)*30-20,y=26+(i*17)%34-Math.round(dy*.5);b(x,y,34,4,K.cloud);b(x+6,y-3,18,3,K.cloud);b(x+11,y-5,8,2,K.cloud)}
  for(const art of[hillFarArt,hillMidArt,hillNearArt])for(let o=0;o<W;o+=480)art((x,y,w,h,col)=>b(o+x,y,w,h+20,col),K);
  g.fillStyle='#24485a55';g.fillRect(0,0,W,H);const p=g.getImageData(0,0,1,1).data;HILL_MIX=`rgb(${p[0]},${p[1]},${p[2]})`;
}
// ---------- rooms ----------
const PAINT={oven:'#6b3b2c',dig:'#4b3425',coop:'#5f5b38',shop:'#4e4030',hive:'#6e5424',garden:'#2c5a3a',stage:'#563f66',copy:'#6b3838',
  mill:'#6a5a44',tea:'#3e5a40',pond:'#2a5a5c',cellar:'#5c4a30',jam:'#6a3048',tide:'#24506e',den:'#46364e',ice:'#40688a',stars:'#262a5a',grill:'#5a2e24'};
function props(j,x,y,t,r,busy){ // furniture, standing on y, right side of the room starting at x
  const on=busy&&Math.floor(t*5)%2;
  if(j==='oven'){box(x,y-18,24,18,'#8a4a38');box(x+3,y-12,18,9,'#1c1410');box(x+4,y-5,16,2,'#ff8a3a');box(x+(on?7:9),y-8,7,3,'#ffcf4a');box(x+15,y-21,5,3,'#6e3628');if(busy){const k=t*.8%1;c.globalAlpha=1-k;box(x+16,Math.round(y-22-k*6),3,2,'#d8c8b8');c.globalAlpha=1}}
  if(j==='dig'){box(x-2,y-3,28,3,'#7a5230');box(x+3,y-7,18,4,'#7a5230');box(x+8,y-10,9,3,'#8c6238');box(x+9,y-15,8,2,'#fff4dc');box(x+8,y-16,2,4,'#fff4dc');box(x+16,y-16,2,4,'#fff4dc');if(on){box(x-5,y-7,2,2,'#8c6238');box(x-2,y-11,1,1,'#8c6238')}}
  if(j==='coop'){box(x,y-4,24,4,'#b8944a');box(x+2,y-5,20,1,'#d8b868');for(let i=0;i<3;i++)box(x+3+i*7,y-9,4,5,'#fff8ea')}
  if(j==='shop'){for(const[a,b]of[[0,0],[9,0],[18,0],[4,1],[13,1]]){box(x+a,y-7-b*7,8,7,'#a8713c');box(x+a+2,y-5-b*7,4,3,'#d8a868')}if(on)box(x-5,y-9,2,2,'#ffe08a')}
  if(j==='hive'){const n=r.full||0;for(let i=0;i<6;i++){const a=x+(i%3)*8,b=y-(i>2?9:0);box(a,b-7,6,7,i<n?'#ffc428':'#8a7038');box(a,b-8,6,1,'#fff0b8');if(i<n)box(a+2,b-4,2,2,'#fff0b8')}box(x-1,y-9,24,1,'#3c2c14')}
  if(j==='garden')for(let i=0;i<4;i++){const a=x+i*6;box(a+1,y-6,1,6,'#8fdc6a');box(a-1,y-4,5,1,'#6cc050');box(a,y-9,3,3,['#ff6a4a','#ffb03a'][i%2]);if(on)box(a,y-12,1,1,'#9fd8ff')}
  if(j==='stage'){box(x-26,y-3,50,3,'#a8743a');box(x+4,y-13,2,10,'#d8c8a0');box(x+8,y-17,2,14,'#d8c8a0');box(x+12,y-11,2,8,'#d8c8a0');if(busy){const k=t%1.4;box(Math.round(x-6+k*5),Math.round(y-16-k*7),1,5,'#ffe08a');box(Math.round(x-8+k*5),Math.round(y-12-k*7),3,2,'#ffe08a')}}
  if(j==='mill'){const k=busy?Math.floor(t*4)%2:0;box(x+7,y-16,14,16,'#c8b898');box(x+6,y-18,16,3,'#8a4a38');box(x+12,y-6,5,6,'#5b3f25');if(k){box(x+4,y-22,20,2,'#fff4dc');box(x+13,y-31+9,2,18,'#fff4dc')}else for(let i=-8;i<9;i+=2){box(x+13+i,y-13+i,3,2,'#fff4dc');box(x+13-i,y-13+i,3,2,'#fff4dc')}box(x,y-5,6,5,'#f4ead8');box(x+1,y-6,4,1,'#c8b898')}
  if(j==='tea'){box(x,y-6,24,2,'#a8743a');box(x+2,y-4,2,4,'#7a5230');box(x+20,y-4,2,4,'#7a5230');box(x+5,y-13,9,7,'#d8e8d0');box(x+14,y-11,3,2,'#d8e8d0');box(x+7,y-15,5,2,'#7ab868');box(x+18,y-9,4,3,'#fff4dc');box(x,y-24,24,2,'#c03a34');for(const a of[2,10,18])box(x+a,y-22,4,4,'#ffb84a');if(busy){const k=t*.7%1;c.globalAlpha=1-k;box(x+9,Math.round(y-17-k*4),2,2,'#fff');c.globalAlpha=1}}
  if(j==='pond'){box(x-4,y-4,30,4,'#3a9ac0');box(x-4,y-4,30,1,'#8fd8f0');for(const[a,k]of[[-2,0],[8,1],[18,0]]){box(x+a,y-5-(on&&k?1:0),7,2,'#5ab050')}box(x+9,y-9-(on?1:0),5,4,'#ff9ac8');box(x+11,y-10-(on?1:0),1,3,'#ffe0f0');for(const a of[1,22]){box(x+a,y-17,1,13,'#6cc050');box(x+a-1,y-18,3,5,'#8a5a30')}}
  if(j==='cellar'){box(x-1,y-11,26,2,'#8a6238');box(x-1,y-2,26,2,'#8a6238');for(const[a,b]of[[0,2],[9,2],[18,2],[4,11],[13,11]]){box(x+a,y-b-6,7,6,'#ffd048');box(x+a,y-b-6,7,1,'#fff0a0');box(x+a+2,y-b-4,2,2,'#d89c20')}if(on)box(x+20,y-20,2,2,'#fff0a0')}
  if(j==='jam'){box(x+2,y-4,20,4,'#4a3a3a');box(x+4,y-3,16,2,on?'#ffcf4a':'#ff8a3a');box(x+3,y-13,18,9,'#8a8f9a');box(x+2,y-14,20,2,'#c8ccd4');box(x+5,y-13,14,2,'#e03058');if(busy){box(x+7+(on?5:0),y-16,3,2,'#ff7088');box(x+13-(on?4:0),y-19,2,2,'#ff7088')}box(x-7,y-7,6,7,'#c02848');box(x-7,y-8,6,2,'#e8dcc0')}
  if(j==='tide'){box(x-6,y-3,32,3,'#d8c088');box(x-3,y-6,25,4,'#48a8d8');box(x-3+(on?2:0),y-7,9,1,'#c8f0ff');box(x+11-(on?2:0),y-7,8,1,'#c8f0ff');box(x+19,y-10,7,8,'#6a7080');box(x+3,y-15,2,10,'#2f8a5a');box(x+1+(on?1:0),y-18,2,5,'#58c088');box(x+9,y-12,2,7,'#2f8a5a');box(x+13,y-4,5,2,'#ff8a6a');box(x+15,y-6,1,5,'#ff8a6a')}
  if(j==='den'){for(const[a,h,w,col]of[[0,10,9,'#d84838'],[9,18,12,'#8a68c8'],[18,8,8,'#d84838']]){box(x+a+(w>>1)-1,y-h+3,3,h-3,'#f4ead8');box(x+a,y-h,w,4,col);box(x+a+2,y-h-2,w-4,2,col);box(x+a+2,y-h+1,2,1,'#fff')}if(on){box(x+4,y-16,1,1,'#c8ffb0');box(x+22,y-14,1,1,'#c8ffb0')}}
  if(j==='ice'){for(const[a,b]of[[0,0],[9,0],[18,0],[4,8],[13,8]]){box(x+a,y-8-b,8,8,'#a8e0f8');box(x+a,y-8-b,8,1,'#e8faff');box(x+a+1,y-6-b,1,3,'#fff');box(x+a+7,y-7-b,1,7,'#68b0d8')}for(const a of[2,8,20])box(x+a,y-22,2,a%3+3,'#c8f0ff');if(on)box(x+1,y-13,2,2,'#fff')}
  if(j==='stars'){for(const[a,b,k]of[[-8,20,0],[-1,15,1],[5,22,0],[20,20,1]])if(Math.floor(t*2+k)%2)box(x+a,y-b,2,2,'#ffe04a');box(x+9,y-7,2,7,'#8a6238');box(x+5,y-3,2,3,'#8a6238');box(x+14,y-3,2,3,'#8a6238');box(x+6,y-5,9,2,'#8a6238');for(let i=0;i<5;i++)box(x+3+i*4,y-9-i*2,6,4,i>3?'#ffd84a':'#c8ccd4')}
  if(j==='grill'){box(x+1,y-10,22,6,'#3a3a44');box(x+1,y-11,22,1,'#8a8f9a');box(x+3,y-4,2,4,'#3a3a44');box(x+19,y-4,2,4,'#3a3a44');for(let i=0;i<4;i++)box(x+3+i*5,y-9,3,2+(i+(on?1:0))%2,'#ff7a2a');for(const a of[3,9,15]){box(x+a,y-13,5,2,a===9?'#6cc050':'#e83020')}if(busy){const k=t*.8%1;c.globalAlpha=(1-k)*.8;box(x+11,Math.round(y-17-k*5),4,2,'#c8c0c8');c.globalAlpha=1}}
  if(j==='copy'){box(x+2,y-17,20,15,'#a8683a');box(x+4,y-15,16,11,'#cfe8f8');box(x+6+(on?2:0),y-12,5,2,'#fff')}
}
// each region's own colours: planks, grass on the planks, roof, boss room wall
const LOOK=[['#6b5232','#8fbf5a','#96382c','#3d5a68'],['#5a3a24','#a8703e','#7a3a24','#4a3222'],['#4a7a3a','#b8e07a','#3f7a4a','#2a5236'],['#354e43','#5a8a6e','#3a6a5a','#2a4440'],['#54506a','#ffb84a','#5a5478','#34324a'],['#8a6420','#ffd84a','#c08a20','#5e4618'],
  ['#2c6e78','#5cd6c8','#2a7a90','#1c4c5e'],['#4d5e6b','#b8d0dc','#3e5468','#26384a'],['#7da5c4','#dcecf7','#6a9ac4','#3c6e91'],['#6b7480','#dfe8f2','#5a6478','#3a4660'],['#4f373c','#c88a78','#7a4038','#46282c']];
const lookOf=n=>LOOK[n%LOOK.length];
function drawBossRoom(S,n,ui){
  const q=LAY.boss[n],B=bossAt(n),fy=q.y+q.h,L=lookOf(n),t=S.time+n*3,w=bossW(B.id);
  box(q.x,q.y,q.w,q.h,L[3]);c.fillStyle='rgba(255,255,255,.05)';for(let x=6;x<q.w;x+=14)c.fillRect(q.x+x,q.y,6,q.h);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(q.x,q.y,q.w,10);
  txt(B.name.toUpperCase(),q.x+3,q.y+1,'#ffd84a');
  // a window, a rug and a full pie table, so it looks lived in
  const wx=q.x+q.w-34;box(wx,q.y+15,26,18,L[1]);box(wx+2,q.y+17,22,14,'#8fc4d8');box(wx+12,q.y+17,2,14,L[1]);box(wx+2,q.y+27,22,4,'#5a9450');
  box(q.x+10,fy-2,q.w-52,2,L[2]);box(q.x+q.w-34,fy-9,28,2,'#a8743a');box(q.x+q.w-32,fy-7,2,7,'#7a5230');box(q.x+q.w-10,fy-7,2,7,'#7a5230');pie(q.x+q.w-30,fy-9);pie(q.x+q.w-18,fy-9);
  const room=Math.max(0,q.w-48-w),k=(t*.06)%2,x=q.x+8+room*(k<1?k:2-k);
  boss(B.id,Math.floor(t*1.6)%2,x,fy,k<1);
  if(S.time-(S.bossPet[n]??-99)<4)for(let i=0;i<3;i++)heart(x+w/2-10+i*8,q.y+14-Math.floor(blink*4+i)%3,'#ff8fc0');
  if(ui.sel===-10-n)frame(q,'#ffd84a');
}
// a name you typed, cut to fit over the door: whole words if possible
const sign=(t,n)=>{t=Array.from(t.toUpperCase());if(t.length<=n)return t.join('');const cut=t.slice(0,n+1).lastIndexOf(' ');return t.slice(0,cut>2?cut:n).join('').trim()};
let heads={}; // where each working animal's head is right now, for the speech bubble
function drawRoom(S,i,ui){
  const q=LAY.rooms[i],r=S.rooms[i],fy=q.y+q.h,t=S.time+i*.37;
  if(!ready(r)){
    box(q.x,q.y,q.w,q.h,'#221c33');const col=r.work?'#c98d4a':'#6a5f94';
    for(let x=0;x<q.w;x+=8){box(q.x+x,q.y+1,4,1,col);box(q.x+x,fy-2,4,1,col)}
    if(r.work){const k=1-r.work.s/r.work.of;for(let a=6;a<q.w-4;a+=18)box(q.x+a,q.y+4,2,q.h-6,'#8a6238');box(q.x+3,q.y+14,q.w-6,2,'#a8743a');box(q.x+6,fy-9,q.w-12,4,'#120f24');box(q.x+6,fy-9,Math.round((q.w-12)*k),4,'#ffd84a');txt(clock(r.work.s),q.x+q.w/2,q.y+4,'#fff4dc','center','#221c33')}
    else{txt('BUILD',q.x+q.w/2,q.y+7,'#d8ccff','center');const cost=big(ui.cost[i>>3]);coin(q.x+q.w/2-cost.length*4-5,q.y+19);txt(cost,q.x+q.w/2+4,q.y+18,S.coins>=ui.cost[i>>3]?'#ffd84a':'#9a8fc4','center')}
    if(ui.sel===i)frame(q,'#ffd84a');return}
  const j=jobAt(S,i),R=ROOMS[r.type],team=crew(S,i);
  box(q.x,q.y,q.w,q.h,PAINT[r.type]);c.fillStyle='rgba(0,0,0,.13)';for(let x=9;x<q.w;x+=12)c.fillRect(q.x+x,q.y,1,q.h);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(q.x,q.y,q.w,10);
  txt(r.name?sign(r.name,Math.floor((q.w-12)/8)):R.sign||R.name.toUpperCase(),q.x+3,q.y+1,r.name?'#ffe9a0':'#fff4dc');
  const busy=team.some(a=>!tired(a))&&(!!j||S.phase==='cook');
  props(r.type==='copy'&&j?j:r.type,q.x+q.w-27,fy,t,{full:Math.ceil((S.food.honey||0)/capOf(S,'honey')*6)},busy);
  team.forEach((a,n)=>{const zz=tired(a),go=busy&&!zz,tt=t+n*1.7,bob=go?Math.floor(tt*4)%2:0,ax=q.x+4+n*18+(go?Math.round(Math.sin(tt*1.3)*2):0),ay=fy-SPR[a.sp].r.length-bob+1;heads[a.id]=[ax+8,ay];
    sprite(a.sp,ax,ay);
    if(a.dream===r.type&&!zz&&Math.floor(tt*.5)%3===0)heart(ax+6,ay-7-Math.floor(tt*3)%2,'#ff8fc0');
    if(zz)txt('z',ax+9,Math.round(ay-5-(tt*.7%1)*3),'#d8e8ff')});
  if(!team.length)txt('NOBODY',q.x+4,q.y+17,'#d8c8e8');
  if(inSpot(S,i)){const a=q.x+q.w-9,b=q.y+1;box(a+3,b,1,7,'#ffd84a');box(a,b+3,7,1,'#ffd84a');box(a+2,b+1,3,5,'#ffd84a');box(a+1,b+2,5,3,'#ffd84a')}
  for(let k=1;k<Math.min(r.lv,6);k++)box(q.x+q.w-3-k*4,q.y+11,3,3,r.lv-5>=k?'#ff8fc0':'#ffd84a'); // gold squares to level 6, then they turn pink one by one
  box(q.x,fy-1,Math.round(q.w*(r.p||0)),1,S.phase==='cook'?'#ff9a4a':'#fff4dc'); // the thin bar along the floor is this job's progress
  if(S.phase==='cook'&&region(i)===S.bosses){const k=(S.meal[i&7]||0)/dishCycles(S);box(q.x+22,q.y+12,q.w-48,3,'#120f24');box(q.x+22,q.y+12,Math.round((q.w-48)*k),3,k>=1?'#9fe08a':'#ffd84a')}
  if(r.work){const k=1-r.work.s/r.work.of;box(q.x+3,q.y+11,20,3,'#120f24');box(q.x+3,q.y+11,Math.round(20*k),3,'#6fd0ff')}
  // choosing a room for somebody: show how well they would do here, out of 5
  const who=S.placing&&byId(S,S.placing);
  if(who){c.fillStyle='rgba(15,10,30,.62)';c.fillRect(q.x,q.y+10,q.w,q.h-10);if(team.length>1)txt('FULL',q.x+q.w/2,q.y+16,'#b8a8dc','center');else{const n=who.sk[R.skill],x0=q.x+Math.round(q.w/2)-20;for(let k=0;k<5;k++)star(x0+k*8,q.y+15,k<n?'#ffd84a':'#4a4060');if(who.dream===r.type)heart(x0+42,q.y+15,'#ff8fc0');frame(q,Math.floor(blink*3)%2?'#ffd84a':'#8a7038')}}
  if(ui.sel===i||(ui.moving!=null&&ui.moving!==i&&Math.floor(blink*3)%2))frame(q,'#ffd84a');
}
const star=(x,y,col)=>{box(x+2,y,2,6,col);box(x,y+2,6,2,col);box(x+1,y+1,4,4,col)};
function frame(q,col){box(q.x,q.y,q.w,1,col);box(q.x,q.y+q.h-1,q.w,1,col);box(q.x,q.y,1,q.h,col);box(q.x+q.w-1,q.y,1,q.h,col)}
// where a visitor is right now
function visitorAt(v){
  const q=LAY.rooms[v.to],fy=q.y+q.h,lift=LAY.shaft+1,g=LAY.ground,tx=q.x+Math.round(q.w*.42)+(v.id%3)*5,m=(a,b)=>a+(b-a)*v.k;
  switch(v.s){case'in':return[m(W+4,lift),g,0];case'up':return[lift,m(g,fy),0,1];case'go':return[m(lift,tx),fy,0];case'stay':return[tx,fy,0,1];case'back':return[m(tx,lift),fy,1];case'down':return[lift,m(fy,g),1,1];default:return[m(lift,W+4),g,1]}
}
const clock=s=>{s=Math.max(0,Math.ceil(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+m+'m':m?m+'m '+(s%60)+'s':s+'s'};
const floats=[];
function drawAll(S,ui,dt){
  blink+=dt;c.setTransform(Z,0,0,Z,0,0);c.imageSmoothingEnabled=false;
  place(S,dt);const cam=view.cam;if(!scenery)paintHills();
  // the hills drop away as you climb, and the sky turns from day to dusk to stars
  const far=Math.round(cam*.35),k=Math.min(1,cam/1500);if(far>0)box(0,0,W,H,HILL_MIX);if(far<H)c.drawImage(scenery,0,far);
  if(k>0){c.globalAlpha=k*.88;box(0,0,W,H,'#0d0d28');if(k>.25){c.globalAlpha=Math.min(1,(k-.25)*1.6);for(let i=0;i<46;i++){const y=(i*53+Math.round(cam*.12))%H;box((i*71)%W,y,1+(i%7===0),1,Math.floor(blink+i)%5?'#fff4dc':'#9a8fc4')}}c.globalAlpha=1}
  const L=LAY,b=L.x+L.bw,g=L.ground,bot=g-31;
  // decorations out front
  if(S.decor.statue){const x=b+3;if(x+12<W){box(x,g-6,12,6,'#8a8f9a');box(x+3,g-17,6,11,'#c8a040');box(x,g-15,12,4,'#e8c868');box(x+4,g-20,4,3,'#fff4dc')}else{box(b-40,g-6,12,6,'#8a8f9a');box(b-37,g-17,6,11,'#c8a040');box(b-40,g-15,12,4,'#e8c868');box(b-36,g-20,4,3,'#fff4dc')}}
  if(S.decor.fountain){const x=L.x+Math.round(L.bw/2)+14,k=Math.floor(blink*6)%3;box(x,g-5,24,5,'#8a8f9a');box(x+2,g-6,20,2,'#6fd0ff');box(x+11,g-13,2,8,'#c8ccd4');box(x+8-k,g-14+k*2,2,2,'#bfe8ff');box(x+14+k,g-14+k*2,2,2,'#bfe8ff');box(x+11,g-16,2,2,'#bfe8ff')}
  // posts, walls, roof
  for(const x of[L.x+4,L.x+Math.round(L.bw/2)-3,b-22])box(x,bot,5,g-bot,'#3a2a1e');
  box(L.x,L.top-3,L.bw,bot-L.top+3,'#33241c');
  {const k=lookOf(S.bosses)[2];box(L.x-4,L.top-7,L.bw+8,5,k);box(L.x,L.top-10,L.bw,3,k);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(L.x,L.top-10,L.bw,3)}
  // lift shaft
  box(L.shaft,L.top,15,g-L.top,'#1c1626');for(let y=L.top+3+Math.max(0,Math.floor(-L.top/6))*6;y<Math.min(g,H);y+=6)box(L.shaft+7,y,1,3,'#4a4060');
  heads={};L.rooms.forEach((q,i)=>{if(inView(q))drawRoom(S,i,ui)});L.boss.forEach((q,n)=>{if(inView(q))drawBossRoom(S,n,ui)});
  const plank=(y,n)=>{if(y<-4||y>H)return;const k=lookOf(n);box(L.x,y,L.shaft-L.x,4,k[0]);box(L.x,y+3,L.shaft-L.x,1,'#33241c');for(let x=L.x+2;x<L.shaft-6;x+=12)box(x,y,5,1,k[1])};
  for(let i=0;i<L.rooms.length;i+=2){const y=L.rooms[i].y+L.fh-4;plank(y,i>>3);if(S.decor.flowers&&y>-9&&y<H+9){box(L.x-5,y-4,5,4,'#7c5a36');box(L.x-5,y-7,2,3,'#ff6a90');box(L.x-2,y-6,2,2,'#ffd84a')}}
  L.boss.forEach((q,n)=>plank(q.y+q.h,n));
  if(S.decor.lights)for(let x=L.x,n=0;x<b;x+=9,n++)box(x,L.top-2+(n%2),2,2,['#ffd84a','#ff8fc0','#8fdc6a','#6fd0ff'][(n+Math.floor(blink*2))%4]);
  if(S.decor.flag)for(let x=L.x+4,n=0;x<L.shaft-4;x+=8,n++){const col=['#d83a4a','#ffd84a','#4a88d8'][n%3];box(x,bot,5,2,col);box(x+1,bot+2,3,1,col);box(x+2,bot+3,1,1,col)}
  // the path
  box(0,g,W,4,'#6b5232');for(let x=0;x<W;x+=16)box(x,g,6,1,'#8fbf5a');box(0,g+4,W,H,'#16261c');
  // rescue sign, Manda and the gate
  const s0=2;box(s0+2,g-27,2,27,'#5b3f25');box(s0+50,g-27,2,27,'#5b3f25');const call=S.gate.length&&S.phase!=='feast'&&Math.floor(blink*1.2)%2;box(s0,g-29,54,11,call?'#fff4dc':'#8a6538');txt(call?'HUNGRY':'RESCUE',s0+3,g-27,call?'#8a1c34':'#fff4dc');
  let gx=4;const gs=S.gate.slice(0,3),mx=66;
  gs.forEach((a,n)=>{const nap=!a.a&&!a.want&&a.t>40,hop=!nap&&Math.floor(blink*4+n)%6===0?2:0;
    if(a.a){sprite(a.a.sp,gx,g-SPR[a.a.sp].r.length-hop);heads[a.a.id]=[gx+8,g-SPR[a.a.sp].r.length]}else wild(a.kind,gx+2,g-hop,true);
    if(nap)txt('z',gx+11,Math.round(g-17-blink*.7%1*3),'#d8e8ff');gx+=a.kind==='bear'?21:17});
  manda(mx,g,true,null,S.wear);if(ui.sel===-1&&gs.length&&S.food.pie>=2)pie(mx-10,g-5);
  if(S.cooking||S.coming.length){const x=mx+12,k=blink*1.2%1;box(x,g-3,11,3,'#ff8a3a');box(x+(Math.floor(blink*8)%2?2:5),g-4,3,2,'#ffcf4a');box(x-1,g-11,13,8,'#4a4e62');box(x-2,g-12,15,2,'#7a8098');
    for(const o of[0,.5]){const q=(k+o)%1;c.globalAlpha=1-q;box(Math.round(x+3+o*8),Math.round(g-15-q*10),3,2,'#fff4dc');c.globalAlpha=1}}
  // visitors
  for(const v of S.visitors){const[x,y,f,still]=visitorAt(v);if(y<-4||y>H+22)continue;if(v.s==='up'||v.s==='down'){box(L.shaft,Math.round(y),15,2,'#c98d4a')}wild(v.kind,x,y,!!f,still?0:v.t);if(v.gold){const k=Math.floor(blink*5)%2;star(x+2+k,y-24-k,'#ffd84a');box(x-3,y-4-k*3,1,1,'#fff8b0');box(x+13,y-10+k*3,1,1,'#fff8b0');txt('TAP',x+6,y-34,'#ffd84a','center','#17132c')}else if(v.f&&(v.s==='in'||v.s==='up'||v.s==='go')&&v.kind!=='llama'){box(x-1,y-25,11,10,'#fff4dc');box(x+3,y-15,2,2,'#fff4dc');foodIcon(c,v.f,x,y-24)}else if(v.sad){if(v.s==='stay'||v.s==='back'){box(Math.round(x)+4,Math.round(y)-20+Math.floor(blink*3)%2,2,3,'#7ab0ff')}}else if(v.s==='stay'&&v.t>1)heart(x+3,y-20-Math.floor(blink*3)%2,'#ff8fc0')}
  drawLift(S,L,g);
  if(ui.hint)drawHint(S,ui.hint);
  for(const d of S.drops){const[x,y]=dropAt(d);coin(x,y-(d.t<.4?Math.sin(d.t/.4*Math.PI)*7:Math.floor(blink*3+d.id)%2))}
  drawBoss(S,L,g);
  for(const f of floats){f.t+=dt;c.globalAlpha=Math.max(0,Math.min(1,(1.3-f.t)*3));const y=Math.round(f.y+g-f.g-f.t*13);if(f.k==='heart')heart(f.x,y,'#ff8fc0');else if(f.k==='food'){foodIcon(c,f.f,f.x-4,y);if(f.n>1)txt('x2',f.x+7,y+1,'#fff4dc','left','#17132c')}else txt(f.s,Math.round(f.x),y,f.col,'center','#17132c');c.globalAlpha=1}
  for(let i=floats.length;i--;)if(floats[i].t>1.25)floats.splice(i,1);
}
// the guide points at a room or at the newest coin
function drawHint(S,h){
  let x,y;if(h.room!=null){const q=LAY.rooms[h.room];if(!q)return;frame(q,Math.floor(blink*3)%2?'#ffd84a':'#fff4dc');x=q.x+(q.w>>1);y=q.y+q.h-15}
  else{const d=S.drops[S.drops.length-1];if(!d)return;const p=dropAt(d);x=p[0]+2;y=p[1]-7}
  y+=Math.floor(blink*3)%2;for(const[g,col]of[[1,'#17132c'],[0,'#ffd84a']]){box(x-1-g,y-6-g,3+g*2,5+g,col);for(let k=0;k<4;k++)box(x-3+k-g,y-2+k,7-k*2+g*2,1+g,col)}
}
// the passenger and the car the player drives
function drawLift(S,L,g){
  const r=S.ride;if(!r)return;const y=Math.round(g-r.y),x=L.shaft,q=L.rooms[r.to],go=r.s==='ride',goal=g-floorH(r.to),off=Math.abs(goal-y);
  if(go&&q){const near=off<=LIFT.spot?'#9fe08a':off<=LIFT.near?'#ffd84a':'#fff4dc';if(inView(q)){frame(q,Math.floor(blink*4)%2?near:'#8a7038');box(x+15,goal-1,4,3,near);box(x-3,goal-1,3,3,near)}
    if(off>LIFT.near){const up=goal<y,ay=up?y-34:y+8;for(let k=0;k<4;k++)box(x+7-k,ay+(up?k:3-k)+(Math.floor(blink*4)%2),1+k*2,1,'#ffd84a')}}
  if(y<-4||y>H+30)return;
  if(r.s!=='wait'){box(x,y-24,15,1,'#ffd84a');box(x,y-24,1,24,'#c98d4a');box(x+14,y-24,1,24,'#c98d4a');box(x,y,15,3,off<=LIFT.spot?'#9fe08a':'#ffd84a')}
  if(r.a)sprite(r.a.sp,x,y-SPR[r.a.sp].r.length);else wild(r.kind,x+(r.kind==='bear'?-1:3),y,false,0);
  if(r.s==='wait'){const b=Math.floor(blink*3)%2,by=y-(r.kind==='llama'&&!r.a?32:29)-b;box(x-10,by,35,10,'#ffd84a');box(x+6,by+10,3,2,'#ffd84a');txt('LIFT',x+8,by+1,'#4a1c2c','center')}
  else{const by=y-(r.kind==='llama'&&!r.a?0:0)-36;if(!go||off<=LIFT.near){box(x+2,by,11,10,'#fff4dc');({critic:()=>star(x+4,by+1,'#e0a020'),builder:()=>{box(x+4,by+2,7,3,'#8a8f9a');box(x+7,by+5,1,4,'#7c5a36')},delivery:()=>foodIcon(c,r.f,x+3,by+1),spender:()=>coin(x+5,by+3),baby:()=>heart(x+5,by+3,'#ff6a90'),hire:()=>heart(x+5,by+3,'#ff6a90'),guest:()=>coin(x+5,by+3)})[r.who]()}}
}
const dropAt=d=>{const q=LAY.rooms[d.i];return[q.x+30+Math.round(d.x*Math.max(4,q.w-66)),q.y+q.h-6]};
// the boss waiting on the roof, and the feast
function drawBoss(S,L,g){
  if(S.phase==='play'||!S.phase)return;
  const B=bossAt(S.bosses),w=bossW(B.id),h=bossH(B.id),py=L.top-9,px=L.x+Math.round((L.shaft-L.x-w)/2),k=Math.floor(blink*1.6)%2;if(py<-4)return;
  if(S.phase==='feast'){
    const t=S.feast,bite=t>1&&t<7.2;
    const n=Math.ceil((1-Math.max(0,t-1.5)/5.5)*6);for(let i=0;i<n;i++)pie(px-32+(i%3)*9,py-(i>2?5:0));
    boss(B.id,k,px,py+(bite&&Math.floor(blink*5)%2?1:0),false);if(t>1)for(let i=0;i<3;i++)heart(px+w/2-12+i*9,py-h-2-((blink*12+i*7)%12),'#ff8fc0');return}
  if(B.id==='eagle'&&ui.landing>0)eagle(Math.floor(blink*6)%2?'fly2':'fly',px+ui.landing*70,py-ui.landing*40,false);
  else boss(B.id,k,px,py-Math.max(0,ui.landing||0)*70,false);
  const y=py-h-14,x=Math.round(px+w/2)-28;if(!(ui.landing>0)){box(x,y,57,11,'#fff4dc');box(x+26,y+11,4,2,'#fff4dc');txt('HUNGRY',x+4,y+2,'#8a1c34')}
}
