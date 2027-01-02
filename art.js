/* 동물 키우기와 몬스터 식당의 그림. 표정은 바깥 요소의 class 로 바꾼다 : eat, yum(기쁨), no(싫음), sleep (art.css) */
const INK='#33283d';
const pick=a=>a[Math.floor(Math.random()*a.length)];
const P_=(d,f,s,w)=>`<path d="${d}" fill="${f||'none'}"${s?` stroke="${s}" stroke-width="${w||4}" stroke-linecap="round" stroke-linejoin="round"`:''}/>`;
const C_=(x,y,r,f,s,w)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${s?` stroke="${s}" stroke-width="${w||4}"`:''}/>`;
const E_=(x,y,a,b,f,s,t)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${s?` stroke="${s}" stroke-width="4"`:''}${t?` transform="rotate(${t} ${x} ${y})"`:''}/>`;
const two=f=>f+`<g transform="matrix(-1 0 0 1 200 0)">${f}</g>`;      /* 왼쪽을 그리면 오른쪽도 */

/* ===== 동물 : pet-data.js 의 PETS 와 같은 순서 =====
   c 몸, d 테두리, b 배, back 머리·몸 뒤, patch 얼굴 무늬, nose 코, top 머리 위, my 입 높이 */
const nose=(f,y)=>P_(`M92 ${y}h16q-2 9-8 9t-8-9z`,f);
const point=(c,d,i)=>two(P_('M44 72 46 18q22 6 38 26z',c,d)+P_('M54 54 55 32q10 4 17 12z',i));
const round=(c,d,i)=>two(C_(52,46,19,c,d)+C_(52,46,9,i));
const tail=(c,d,p)=>P_(p||'M140 168q36 2 32-30',null,d,18)+P_(p||'M140 168q36 2 32-30',null,c,11);
const ART=[
{c:'#ffc078',d:'#c9813a',b:'#fff1dc',back:tail('#ffc078','#c9813a')+point('#ffc078','#c9813a','#ff9fa8'),patch:P_('M100 40v16M86 42l3 13M114 42l-3 13',null,'#d98f45',5)+E_(100,106,24,16,'#fff1dc'),nose:nose('#f0788c',98)+two(P_('M58 102 34 98M58 109 36 112',null,'#c9813a',2.5))},
{c:'#f0c48c',d:'#a8763f',b:'#fff3e0',back:tail('#f0c48c','#a8763f'),patch:E_(124,84,20,23,'#c08a50')+E_(100,108,27,19,'#fff3e0'),nose:E_(100,100,10,7,INK),top:two(P_('M52 52Q24 48 26 88q2 22 16 18 12-4 14-36z','#b57d45','#8a5a2c'))},
{c:'#fff7f4',d:'#c79fa4',b:'#ffffff',back:C_(146,166,13,'#fff','#c79fa4')+two(P_('M62 52Q40 2 60-4q24-2 26 46z','#fff7f4','#c79fa4')+P_('M67 40Q56 10 64 8q10 2 11 30z','#ffb9c4')),nose:nose('#f0788c',98)+P_('M95 114h10v9h-10z','#fff','#c79fa4',2),my:112},
{c:'#ffb3c4',d:'#cf6f88',b:'#ffd9e2',back:P_('M144 164q20-4 14-16t-12 2 16 10',null,'#cf6f88',5)+two(P_('M50 64 42 26q26 0 38 18z','#ff9ab0','#cf6f88')),nose:E_(100,104,21,15,'#ff8ba5','#cf6f88')+E_(93,104,3.5,5.5,'#a94d68')+E_(107,104,3.5,5.5,'#a94d68'),my:122},
{c:'#a9744a',d:'#6e4526',b:'#f6d3ab',back:tail('#a9744a','#6e4526','M140 170q44 0 34-36-8-16-18-4')+two(C_(38,86,19,'#a9744a','#6e4526')+C_(38,86,10,'#f6d3ab')),patch:P_('M100 64q-14-16-30-8-18 10-14 32 2 14 12 18-4 30 32 30t32-30q10-4 12-18 4-22-14-32-16-8-30 8z','#f6d3ab'),nose:two(E_(95,103,2.5,3.5,'#6e4526')),top:P_('M90 38q4-14 12-12-2 6 2 8 6-6 12-2-6 2-8 10',"#a9744a",'#6e4526')},
{c:'#ffa53d',d:'#b96512',b:'#fff3df',back:tail('#ffa53d','#b96512')+round('#ffa53d','#b96512','#fff3df'),patch:P_('M100 38v20M86 40l4 15M114 40l-4 15',null,INK,6)+two(P_('M41 84l14 4M41 99l13-1',null,INK,5))+two(E_(88,108,16,13,'#fff3df')),nose:nose('#e8607a',97)},
{c:'#ff8546',d:'#b54a16',b:'#fff4e8',back:P_('M138 172q50 6 40-46-30 4-46 30z','#ff8546','#b54a16')+P_('M178 126q3 22-9 34-6-14-16-18 10-12 25-16z','#fff4e8')+two(P_('M44 72 42 10q26 10 42 34z','#ff8546','#b54a16')+P_('M43 30 42 12q12 5 20 13z',INK)),patch:two(P_('M40 96q20-10 34 4 14 10 26 10v32q-46 0-60-46z','#fff4e8')),nose:E_(100,101,8,6,INK)},
{c:'#b98253',d:'#74492a',b:'#ecc9a0',back:round('#b98253','#74492a','#ecc9a0'),patch:E_(100,107,26,19,'#ecc9a0'),nose:E_(100,99,10,7,INK)},
{c:'#ffd069',d:'#bd8420',b:'#fff3d2',back:tail('#ffd069','#bd8420')+C_(172,136,12,'#b5651d')+Array.from({length:14},(_,i)=>{const a=i*Math.PI/7;return C_(100+62*Math.cos(a),86+56*Math.sin(a),22,'#c9742a','#8f4c14')}).join('')+E_(100,86,64,58,'#c9742a')+round('#ffd069','#bd8420','#fff3d2'),patch:two(E_(89,108,15,12,'#fff3d2')),nose:nose('#a8562a',97)},
{c:'#ffffff',d:'#8d8d99',b:'#ffffff',limb:'#43404d',back:two(C_(50,46,20,'#43404d','#2b2833')),patch:two(E_(75,92,17,20,'#43404d',0,25)),nose:E_(100,102,8,6,'#2b2833'),white:1},
{c:'#51668f',d:'#2f3e5e',b:'#ffffff',limb:'#51668f',foot:'#ffb03a',patch:P_('M100 66q-12-16-30-9-22 10-18 38 6 38 48 38t48-38q4-28-18-38-18-7-30 9z','#fff'),beak:1,top:P_('M92 38q-4-14 6-16 0 8 6 8 4-4 8-2-2 8-8 12','#51668f','#2f3e5e')},
{c:'#8fd460',d:'#4c8f2b',b:'#f0fbd8',back:two(C_(68,44,23,'#8fd460','#4c8f2b')),eyeAt:[68,44,12],nose:two(C_(94,90,2,'#4c8f2b')),my:106,wide:1},
{c:'#a9bdd8',d:'#64799a',b:'#dbe6f4',back:two(E_(34,84,32,37,'#a9bdd8','#64799a')+E_(36,86,19,24,'#ffc4d0')),nose:P_('M100 96q-3 30 8 38 12 8 20-4',null,'#64799a',23)+P_('M100 96q-3 30 8 38 12 8 20-4',null,'#a9bdd8',15)+P_('M94 106h11M95 116h12',null,'#64799a',2.5),mx:-22,my:114},
{c:'#a8d672',d:'#5c8b34',b:'#f7edbd',back:E_(100,150,64,46,'#b07b46','#74492a')+P_('M52 128l18 14-12 22M148 128l-18 14 12 22',null,'#74492a',4),nose:two(C_(95,98,2,'#5c8b34')),my:106},
{c:'#6fb7ee',d:'#3579b4',b:'#eef8ff',fin:1,back:P_('M100 36V16M100 18q-4-14-18-10M100 18q4-14 18-10',null,'#9fdcff',7)+P_('M138 172q20 2 26-14-18-4-18-20 20 0 26 14 10-16 26-12-2 20-22 24-8 22-34 20z','#6fb7ee','#3579b4'),patch:P_('M42 98q58 24 116 0-6 42-58 42t-58-42z','#eef8ff'),my:110,wide:1},
{c:'#6fcfae',d:'#33876c',b:'#f2f8cf',back:P_('M136 178q46 4 52-32-22 2-34-8z','#6fcfae','#33876c')+P_('M58 50 50 22l24 8 6-22 20 16 20-16 6 22 24-8-8 28z','#ffb347','#c97a16'),patch:E_(100,110,32,18,'#9be3c8'),nose:two(E_(91,102,2.5,3.5,'#33876c')),my:112,wide:1},
{c:'#b78af0',d:'#6c42a8',b:'#ffe9a8',back:P_('M136 176q40 6 46-26l8 2-6-18-14 12 7 2q-8 14-32 8z','#b78af0','#6c42a8')+two(P_('M62 142Q20 96 4 122q10 2 10 14 12-2 16 10 10-4 20 8z','#ffcf5c','#c98f16')+P_('M62 48Q42 30 48 6q20 12 32 34z','#fff0c4','#c9a24a')),patch:E_(100,110,30,17,'#d3b5fa'),nose:two(E_(91,102,2.5,3.5,'#6c42a8')),my:112},
{c:'#fffaff',d:'#b59ac9',b:'#fff',back:P_('M138 170q40 8 38-34-18 4-26 16z','#ff9fd0','#c96da0')+P_('M150 168q20 2 24-24','none','#8fd3ff',7)+two(P_('M54 58 48 24q20 4 30 22z','#fffaff','#b59ac9'))+P_('M128 38q40 12 36 66-12 22-22 8z','#ff9fd0','#c96da0')+P_('M142 54q16 18 14 46',null,'#8fd3ff',8),patch:E_(100,110,26,16,'#ffe3f1'),nose:two(E_(94,104,2,3,'#b59ac9')),my:113,top:P_('M90 42 100-6l10 48z','#ffe07a','#d0a02c')+P_('M93 28l13-6M95 14l8-4',null,'#d0a02c',3)+P_('M80 46q-4-18 18-14 22-6 24 16-12-8-20-2-10-6-22 0z','#ff9fd0','#c96da0')}];

function petSvg(i,o){
  o=o||{};const a=ART[i],L=a.limb||a.c,my=a.my||108,mx=a.mx||0,[ex,ey,er]=a.eyeAt||[76,90,10];
  const eye=x=>E_(x,ey,er,er*1.15,INK)+C_(x+er*.3,ey-er*.4,er*.36,'#fff')+C_(x-er*.35,ey+er*.45,er*.17,'#fff');
  const lash=(dy,c)=>P_(`M${ex-10} ${ey+4}q10 ${dy} 20 0M${190-ex} ${ey+4}q10 ${dy} 20 0`,null,a.white&&c?'#fff':INK,5);
  const w=a.wide?24:12,m=`transform="translate(${mx} ${my})"`;
  const mouth=a.beak?`<g class="m0">${P_('M84 104q16-12 32 0-16 18-32 0z','#ffb03a','#d07f12',3)}</g><g class="m3">${P_('M84 110q16-14 32 0-16 4-32 0z','#ffb03a','#d07f12',3)}</g>`+
      ['m1','m2'].map(k=>`<g class="${k}">${P_('M84 104q16 34 32 0z','#a33a4c','#d07f12',3)+P_('M82 104q18-16 36 0-18 8-36 0z','#ffb03a','#d07f12',3)}</g>`).join('')
    :`<g ${m}><g class="m0">${a.wide?P_(`M${100-w} 0q${w} 18 ${2*w} 0`,null,INK,4):P_('M86 0q7 9 14 0q7 9 14 0',null,INK,4)}</g><g class="m1">${E_(100,7,w*.9,11,'#8c2f45')+E_(100,13,w*.5,5,'#ff8da0')}</g><g class="m2">${P_(`M${100-w-4} -1h${2*w+8}q-2 22-${w+4} 22t-${w+4}-22z`,'#8c2f45',INK,3)+E_(100,14,w*.55,5,'#ff8da0')}</g><g class="m3">${P_('M88 9q12-13 24 0',null,INK,4)}</g></g>`;
  const k=o.adult?'':' transform="translate(25 48) scale(.75)"';
  const foot=a.foot||L;
  return `<svg class="art" viewBox="0 -14 200 214" aria-hidden="true"><g class="all">
  <g${o.adult?'':' transform="translate(0 6)"'}>
  <g${k}>${a.fin?'':two(E_(76,189,20,10,foot,a.d))}</g>
  <g class="behind">${a.back||''}</g>
  <g${k}>${E_(100,152,46,40,a.c,a.d)+E_(100,158,30,28,a.b)+two(`<g class="arm">${E_(58,148,11,20,L,a.d,28)}</g>`)}
  ${o.adult?P_('M68 124q32 20 64 0l-3 12q-29 16-58 0z','#ff6b6b','#c23d48',3)+P_('M94 140l-8 22 14-8 14 8-8-22z','#ff6b6b','#c23d48',3)+C_(100,139,5,'#ffe07a'):''}</g>
  <g class="head">${E_(100,86,62,53,a.c,a.d)+(a.patch||'')}
  ${two(E_(a.eyeAt?52:55,a.eyeAt?94:108,9,6,'#ff8fa0')).replace(/<ellipse/g,'<ellipse opacity=".55"')}
  <g class="ey">${eye(ex)+eye(200-ex)}</g><g class="eh">${lash(-15,1)}</g><g class="es">${lash(10,1)}</g>
  ${mouth}${a.nose||''}${a.top||''}
  ${o.crown?P_('M66 38 60 2l22 16L100-8l18 26 22-16-6 36q-34-12-68 0z','#ffd34d','#c98f16')+C_(100,24,5,'#ff6b6b')+C_(80,27,4,'#6fb7ee')+C_(120,27,4,'#6fb7ee'):''}</g></g></g></svg>`;
}
/* 알 : 안에 있는 동물의 색 무늬. g 가 커지면 금이 간다 */
function eggSvg(i,g){
  const a=ART[i],c=['#ffffff','#fffaff','#fff7f4'].includes(a.c)?'#ffb9d2':a.c,Z='M34 112l20-14 16 16 18-18 18 18 18-18 16 16 26-12';
  const half=(id,clip)=>`<g class="${id}"><g clip-path="url(#${id})">${P_('M100 8c40 0 68 62 68 108 0 44-28 74-68 74s-68-30-68-74C32 70 60 8 100 8z','#fffdf5','#cdb896',5)+C_(70,70,14,c)+C_(128,54,10,c)+C_(136,112,17,c)+C_(62,134,15,c)+C_(104,152,12,c)+C_(98,98,9,c)+P_('M62 52q10-22 24-28',null,'#fff',9)}</g></g>`;
  return `<svg class="art" viewBox="0 -14 200 214" aria-hidden="true"><defs><clipPath id="up"><path d="M0-20h200V102L166 98l-26 12-16-16-18 18-18-18-18 18-16-16-20 14L0 102z"/></clipPath><clipPath id="dn"><path d="M0 220h200V102L166 98l-26 12-16-16-18 18-18-18-18 18-16-16-20 14L0 102z"/></clipPath></defs>
  <g class="all">${half('dn')+half('up')}${g>0?P_('M70 112l18-16 18 18 18-18',null,'#8a6f4a',4):''}${g>1?P_(Z+'M88 96l-6-20 12-10M124 96l10-16',null,'#8a6f4a',4):''}</g></svg>`;
}

/* ===== 몬스터 손님 ===== */
const SKIN=[['#8be36a','#3f9a2a','#d3f7bd'],['#ff9dbd','#cc4f7c','#ffdbe7'],['#98a5ff','#4d5acb','#dbe0ff'],['#ffbd5c','#cc7a10','#ffe8c0'],['#66dcd4','#1f918b','#cdf7f3'],['#cb95ff','#7f3fc4','#ecd9ff'],['#ff8b78','#c2432f','#ffd5cc'],['#7cc4ff','#2b75b8','#d5ecff']];
const SHAPE=['M28 206V112Q28 30 100 30t72 82v94z','M20 206Q12 118 46 74 66 42 100 42t54 32q34 44 26 132z','M30 206V72q0-34 34-34h72q34 0 34 34v134z'];
const HAIR=[
  c=>two(P_('M64 50Q40 34 44 6q20 6 40 34z','#fff3cf',c)),
  c=>two(P_('M82 42Q76 14 58 8',null,c,6)+C_(56,8,9,'#ffd34d',c,3)),
  c=>P_('M68 46 74 12l16 18 10-28 10 28 16-18 6 34z',c,c,5),
  c=>two(C_(50,50,18,c)+C_(50,50,9,'#fff',0)).replace(/#fff"/g,'#ffffff88"'),
  c=>P_('M100 36V14',null,c,6)+two(P_('M100 16Q80-8 72 8t28 8z','#8be36a','#3f9a2a',3)),
  c=>P_('M64 42q-4-34 36-34t36 34z','#fff','#a9bfd6')+P_('M58 42h84',null,'#a9bfd6',9)];
function look(vip){return{s:Math.floor(Math.random()*SKIN.length),b:Math.floor(Math.random()*SHAPE.length),h:Math.floor(Math.random()*HAIR.length),n:1+Math.floor(Math.random()*3),p:Math.floor(Math.random()*3),t:Math.floor(Math.random()*3),vip}}
function monsterSvg(k){
  const [c,d,b]=k.vip?['#ffd75e','#b9820c','#fff4c9']:SKIN[k.s],xs=[[100],[72,128],[56,100,144]][k.n-1],r=[27,21,16][k.n-1];
  const teeth=[P_('M76 127l8 14 9-15zM124 127l-8 14-9-15z','#fff'),P_('M90 126h9v12h-9zM101 126h9v12h-9z','#fff'),P_('M70 128l7 10 7-11 7 11 7-11 7 11 7-11 7 11 7-11z','#fff')][k.t];
  const mark=[two(C_(48,178,8,d)+C_(60,194,5,d)+C_(44,156,4,d)),P_('M34 158q12 6 24 0M34 176q12 6 24 0M142 158q12 6 24 0M142 176q12 6 24 0',null,d,6),''][k.p];
  return `<svg class="art" viewBox="0 -14 200 214" role="img" aria-label="몬스터 손님 · Монстр"><g class="all">
  ${k.vip?'':HAIR[k.h](d)}
  <g class="armL">${P_('M34 156Q4 146 10 112',null,d,21)+P_('M34 156Q4 146 10 112',null,c,13)}</g><g class="armR">${P_('M166 156q30-10 24-44',null,d,21)+P_('M166 156q30-10 24-44',null,c,13)}</g>
  ${P_(SHAPE[k.b],c,d,5)+E_(100,179,45,26,b)}<g opacity=".45">${mark}</g>
  ${k.vip?P_('M62 48 54 4l26 18L100-10l20 32 26-18-8 44q-38-14-76 0z','#fff0a8','#b9820c')+C_(100,28,6,'#ff6b6b')+C_(77,32,4,'#6fb7ee')+C_(123,32,4,'#6fb7ee'):''}
  <g class="ey">${xs.map(x=>C_(x,88,r,'#fff',d,3)+`<g class="pupil">${C_(x,90,r*.52,INK)+C_(x+r*.2,90-r*.22,r*.19,'#fff')}</g>`).join('')}</g>
  <g class="eh">${xs.map(x=>P_(`M${x-r*.8} 94q${r*.8}-${r*1.4} ${r*1.6} 0`,null,INK,6)).join('')}</g>
  ${two(E_(44,122,9,6,'#ff6f8d')).replace(/<ellipse/g,'<ellipse opacity=".45"')}
  <g class="m0">${P_('M76 130q24 20 48 0',null,INK,5)+P_('M86 137l5 9 6-7z','#fff',INK,2)}</g>
  <g class="m1"><g class="chew">${E_(100,144,35,25,'#6b1c36',INK)+E_(100,159,20,8,'#ff7f98')+teeth}</g></g>
  <g class="m2">${P_('M64 126h72q-4 42-36 42t-36-42z','#6b1c36',INK)+E_(100,158,17,8,'#ff7f98')+teeth}</g>
  <g class="m3">${P_('M70 142q10-14 20 0t20 0 20 0',null,INK,5)+P_('M103 142v16q9 10 18 0v-16','#ff7f98',INK,3)}</g></g></svg>`;
}

/* 떠올랐다 사라지는 그림. o : x,y 시작(%), dx,dy 움직임(px), s 크기, t 시간, w 기다림, r 회전 */
function fx(host,html,o){
  const e=document.createElement('span');e.className='fx '+(o.c||'');e.innerHTML=html;
  e.style.cssText=`left:${o.x}%;top:${o.y}%;font-size:${o.s||28}px;--x:${o.dx||0}px;--y:${o.dy==null?-90:o.dy}px;--r:${o.r||0}deg;--t:${o.t||1.5}s;--w:${o.w||0}s`;
  host.append(e);setTimeout(()=>e.remove(),((o.t||1.5)+(o.w||0))*1000+300);
}
/* 여러 개를 둘레에 뿌리기 */
function burst(host,list,n,o){for(let i=0;i<n;i++)fx(host,pick(list),{x:50+(Math.random()-.5)*(o.wide||50),y:(o.y||60)+(Math.random()-.5)*16,dx:(Math.random()-.5)*70,dy:-60-Math.random()*60,s:20+Math.random()*14,t:1.3+Math.random()*.6,w:i*(o.gap||.1),r:(Math.random()-.5)*60})}
