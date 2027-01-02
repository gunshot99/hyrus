/* 게임 공통 : 소리, 단어, 시간, 순위표, 이니셜 */
/* ===== 설정 : 순위 서버 주소 (비어 있으면 순위는 이 기기에만 저장) ===== */
const API="https://hyrus-rank.hyrus-kids.workers.dev";
const GAME_SEC=60;

/* 그림만 보고도 뜻이 분명한 단어 (1·2단계) */
const PIC=("연필 책 가방 자 가위 물감 시계 컴퓨터 엄마 아빠 할머니 할아버지 밥 물 우유 빵 라면 김밥 계란 아이스크림 초콜릿 치킨 주스 소금 과자 "+
"사과 바나나 포도 딸기 수박 귤 배 복숭아 오이 당근 감자 양파 마늘 토마토 고추 버섯 호박 옥수수 "+
"개 고양이 토끼 새 물고기 소 말 돼지 닭 오리 여우 곰 호랑이 사자 코끼리 원숭이 쥐 뱀 거북이 나비 벌 개구리 늑대 "+
"눈 코 입 귀 이 손 발 다리 혀 모자 바지 치마 신발 양말 장갑 목도리 티셔츠 안경 우산 해 비 구름 별 달 "+
"빨강 파랑 노랑 초록 하양 검정 주황 보라 집 병원 버스 택시 자전거 자동차 기차 비행기 축구 농구 장난감 "+
"비누 칫솔 문 거울 전화 열쇠 휴지 사랑 의사 경찰 소방관 요리사").split(" ");
/* 그림이 비슷해서 한 화면에 같이 나오면 안 되는 단어 */
const ALIKE=[["자동차","택시","버스","기차"],["물","비"],["집","병원"],["엄마","할머니"],["아빠","할아버지"],["해","달","별"],["손","장갑"],["발","신발","다리"],["치마","티셔츠"]];
const ANIMALS=["🐯","🦊","🐰","🐻","🐼","🐱","🐶","🐸","🦁","🐵","🐧","🦄"];
const SCRIPTS=[["ABC","ABCDEFGHIJKLMNOPQRSTUVWXYZ"],["АБВ","АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ"],["ㄱㄴㄷ","ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"]];
/* 쓸 수 없는 이니셜(해시) */
const BLOCK=new Set(["602f0948","612f0adb","5c2f02fc","762f2bea","772f2d7d","8a53eef6","9754036d","edd5cb90","c8d59151","c0d584b9","c5d58c98","c3d58972","389d13d1","60575bed","7b1ff938","94d5b90d","2353e201","15a3245c","96915857","7f913422","2442f85e","f7820aed","d03cdc05","cf080e54","b2ee7d45","1ab9e3d8","5d575734","6eabb28c","e133341b","3d471125","f0b5975d","e8b58ac5","f0d8299f","fdb5abd4","36c37d19","550195c7","74ada33a","3947905e","70309b78","34d2847d","5adebd9d","b6a86248","5719a17f","5f19ae17","6f002f61","3667ed24","2e67e08c","776481e0","26285b3a","32678d5d","4267a68d","2f6788a4","625e7a2d","1a7c1de9","525e60fd","ee79b5b6","e679a91e","f025e349","83eb70a0","f925d5cc","eed5da0e","d1f1a8b4","1f104b4f","729e0c17","248ceb83","178c2b75","138c2529","7a061783","59624293","c36a94bf","44788139","78b79558"]);


/* ===== 화면 ===== */
document.body.insertAdjacentHTML("afterbegin",`<section class="screen on" id="home"><div class="wrap">
  <div class="top"><a class="back" href="index.html">← 공부하기 · Учиться</a><a class="back" id="other"></a></div>
  <h1 id="title"></h1>
  <p class="lead" id="lead"></p>
  <div class="panel" id="levels"></div>
  <div class="panel">
    <h2>🏆 최고 점수 10 · Лучшие 10</h2>
    <div class="tabs" id="tabs"></div>
    <ol class="rank" id="rank"></ol>
    <p class="src" id="src"></p>
  </div>
</div></section>`);
document.querySelector("#play").insertAdjacentHTML("afterend",`<section class="screen" id="over"><div class="wrap">
  <div class="panel final"><p>점수 · Очки</p><div class="v" id="fv">0</div><p id="fi"></p><p class="good" id="fb"></p></div>
  <div class="panel" id="entry">
    <h2>🏆 10위 안에 들었어요! · Ты в десятке!</h2>
    <div class="slots" id="slots"></div>
    <div class="animals" id="animals"></div>
    <div class="tabs" id="scripts"></div>
    <div class="keys" id="keys"></div>
    <p id="msg" role="status"></p>
    <button class="primary" id="save">이름 올리기 · Записать</button>
  </div>
  <div class="panel" id="review"><h2>👂 다시 들어 봐요 · Послушай ещё раз</h2><div id="revlist"></div></div>
  <button class="primary" id="retry">다시 하기 · Ещё раз</button>
  <button class="second" id="tohome">순위 보기 · Таблица</button>
</div></section>`);

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function fnv(s){const b=new TextEncoder().encode(s);let h=0x811c9dc5;for(const x of b){h^=x;h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo(0,0)}

/* ===== 소리 ===== */
const voice=new Audio();let voiceKey=0;
const src=(t,l)=>'audio/'+l+'_'+fnv(t)+'.mp3';
function speak(t,l){
  l=l||'ko';const key=++voiceKey;
  if('speechSynthesis' in window)speechSynthesis.cancel();
  const fb=e=>{
    if(key!==voiceKey||(e&&e.name==='AbortError')||!('speechSynthesis' in window))return;
    voiceKey++;const u=new SpeechSynthesisUtterance(t);u.lang=l==='ko'?'ko-KR':'ru-RU';u.rate=.85;speechSynthesis.speak(u)};
  voice.onerror=()=>fb();voice.src=src(t,l);
  const p=voice.play();if(p)p.catch(fb);
}
function hush(){voiceKey++;voice.pause();if('speechSynthesis' in window)speechSynthesis.cancel()}
let ac=null;
function tone(f,t,d,type,v){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type||'sine';o.frequency.setValueAtTime(f[0],s);o.frequency.exponentialRampToValueAtTime(f[1]||f[0],s+d);g.gain.setValueAtTime(v||.15,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)}
const sfx={pop(c){const b=440*Math.pow(2,Math.min(c,10)/12);tone([b*2,b/2],0,.12,'triangle',.25);tone([b*1.5],.08,.12,'sine',.12)},bad(){tone([180,110],0,.25,'sawtooth',.08)},tick(){tone([660],0,.1,'sine',.15)},go(){[392,494].forEach(f=>{tone([f],.1,.18,'square',.05);tone([f],.34,.35,'square',.05)})},end(){[523,659,784,1047].forEach((f,i)=>tone([f],i*.11,.2,'triangle',.15))}};
function unlock(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}

/* ===== 단어 ===== */
const WORDS=Object.values(VOC).flat().map(x=>({e:x[0],ko:x[1],ru:x[2],pr:x[3]}));
const PICWORDS=PIC.map(k=>WORDS.find(w=>w.ko===k)).filter(Boolean);
const TEXTWORDS=WORDS.filter(w=>w.ko.length<=6);
const clash=(a,b)=>a.ko===b.ko||a.e===b.e||a.ru===b.ru||ALIKE.some(g=>g.includes(a.ko)&&g.includes(b.ko));

/* ===== 게임 공통 ===== */
let G=null,GAME=null;
/* 새 판 준비 : pool 의 단어를 섞고 3-2-1 을 센 뒤 go() 를 부른다 */
function begin(level,pool,extra,go){
  unlock();show('play');if(G)G.on=false;
  visit(GAME.base?'train':'balloon');
  G={level,pool,queue:shuffle(pool),score:0,combo:0,best:0,hits:0,miss:new Map(),left:GAME_SEC,on:true,run:false,lock:0,cur:null,clean:true,heard:0,...extra};
  $('#field').innerHTML='<div id="count"></div>';$('#field').classList.remove('lock');$('#say').innerHTML='소리를 잘 들어요!<br>Слушай внимательно!';
  hud();
  const g=G;let n=3;
  /* 터치한 순간에 한 번 재생해 두어야 아이폰에서도 소리가 난다 */
  voice.muted=true;voice.src=src(g.queue[0].ko,'ko');const p=voice.play();if(p)p.catch(()=>{});
  const step=()=>{if(!g.on)return;
    if(n>0){$('#count').textContent=n--;sfx.tick();setTimeout(step,700)}
    else{voice.pause();voice.muted=false;$('#count').remove();g.run=true;g.last=performance.now();go()}};
  step();
}
/* 다음 단어 꺼내기 */
function draw(){
  if(!G.queue.length)G.queue=shuffle(G.pool);
  const cur=G.queue.shift();G.cur=cur;G.clean=true;G.heard=0;
  if(G.queue[0])fetch(src(G.queue[0].ko,'ko')).catch(()=>{});
  return cur;
}
/* 틀린 단어는 세 단어 뒤에 다시 나온다 */
function missed(sec){
  G.combo=0;G.lock=sec;$('#field').classList.add('lock');sfx.bad();hud();
  if(G.clean){G.clean=false;G.miss.set(G.cur.ko,G.cur);G.queue.splice(3,0,G.cur)}
}
/* 시간·잠금·다시 읽어 주기. 끝났으면 false */
function clock(g,dt){
  g.left-=dt;
  if(g.lock>0){g.lock-=dt;if(g.lock<=0)$('#field').classList.remove('lock')}
  g.heard+=dt;if(g.heard>4&&g.cur){g.heard=0;speak(g.cur.ko)}
  $('#tm').textContent=Math.max(0,Math.ceil(g.left));$('#bar i').style.transform=`scaleX(${Math.max(0,g.left/GAME_SEC)})`;$('#bar').classList.toggle('hurry',g.left<10);
  if(g.left<=0){finish();return false}
  return true;
}
function hud(){$('#sc').textContent=G.score;$('#co').textContent=G.combo>1?'🔥 x'+G.combo:''}
function told(w){$('#say').innerHTML=`<span>${w.e} <b>${esc(w.ko)}</b><br>${esc(w.ru)}</span>`}
function quit(){if(G)G.on=false;G=null;hush();show('home');home()}
$('#quit').onclick=quit;
$('#again').onclick=()=>{if(G&&G.run&&G.cur){speak(G.cur.ko);G.heard=0}};

/* ===== 순위 ===== */
const RK='hyrus_rank',PK='hyrus_pending',BK='hyrus_best',NK='hyrus_name';
let level=1,me=null;
const sortTop=a=>a.sort((x,y)=>y.score-x.score||x.at-y.at).slice(0,10);
function localTop(l){return store.get(RK,{})[l]||[]}
function localAdd(r){
  const all=store.get(RK,{}),a=all[r.level]||[],old=a.find(x=>x.name===r.name&&x.animal===r.animal);
  if(old){if(r.score>old.score){old.score=r.score;old.at=r.at}}else a.push({name:r.name,animal:r.animal,score:r.score,at:r.at});
  all[r.level]=sortTop(a);store.set(RK,all);
}
async function call(path,body){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);
  try{const r=await fetch(API+path,{signal:c.signal,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
    const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j.error||r.status);e.status=r.status;throw e}return j}
  finally{clearTimeout(t)}
}
async function getTop(l){
  if(!API)return{top:localTop(l),shared:false};
  try{return{top:(await call('/top?level='+l)).top,shared:true}}catch(e){return{top:localTop(l),shared:false}}
}
/* 인터넷이 끊겼을 때 남겨 둔 점수 보내기 */
async function flush(){
  if(!API)return;const q=store.get(PK,[]);if(!q.length)return;store.set(PK,[]);
  for(const r of q){try{await call('/score',r)}catch(e){if(!e.status||e.status>=500)store.set(PK,[...store.get(PK,[]),r].slice(-20))}}
}
let rankReq=0;
async function drawRank(l){
  level=l;store.set('hyrus_level'+GAME.base,l);const id=++rankReq,abs=GAME.base+l;
  $('#tabs').innerHTML=[1,2,3].map(i=>`<button data-l="${i}" class="${i===l?'on':''}">${'⭐'.repeat(i)}</button>`).join('');
  $('#src').textContent=API?'불러오는 중… · Загрузка…':'';
  const {top,shared}=await getTop(abs);if(id!==rankReq)return;
  $('#rank').innerHTML=Array.from({length:10},(_,i)=>{const r=top[i];
    return r?`<li class="${me&&me.level===abs&&me.name===r.name&&me.animal===r.animal?'me':''}"><span class="p">${['🥇','🥈','🥉'][i]||i+1}</span><span class="a">${ANIMALS[r.animal]||''}</span><span class="nm">${esc(r.name)}</span><span class="s">${r.score}</span></li>`
    :`<li class="empty"><span class="p">${i+1}</span><span class="a"></span><span class="nm">---</span><span class="s">0</span></li>`}).join('');
  $('#src').textContent=shared?'모든 기기의 순위예요. · Общий рейтинг со всех устройств.':API?'연결이 안 되어 이 기기의 순위만 보여요. · Нет связи: рейтинг только этого устройства.':'이 기기에서 한 게임의 순위예요. · Рейтинг этого устройства.';
}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)drawRank(+b.dataset.l)};
function home(){
  const best=store.get(BK,{});
  $('#levels').innerHTML=GAME.levels.map((l,i)=>`<button class="lv" data-l="${i+1}"><span class="n">${'⭐'.repeat(i+1)}</span><span><b>${l[1]}</b><small>${l[2]}</small></span>${best[GAME.base+i+1]?`<span class="best">최고 · Рекорд<b>${best[GAME.base+i+1]}</b></span>`:''}</button>`).join('');
  drawRank(level);
}
$('#levels').onclick=e=>{const b=e.target.closest('.lv');if(b){level=+b.dataset.l;GAME.start(level)}};

/* ===== 결과와 이니셜 ===== */
let nm=[],ani=0,scr=0,last=null;
async function finish(){
  const g=G,abs=GAME.base+g.level;g.on=false;g.run=false;g.score=Math.min(g.score,1500);hush();sfx.end();
  const best=store.get(BK,{}),old=best[abs]||0,newBest=g.score>old;
  if(newBest){best[abs]=g.score;store.set(BK,best)}
  last={level:abs,score:g.score,at:Date.now()};
  $('#fv').textContent=g.score;
  $('#fi').innerHTML=`맞힌 단어 ${g.hits}개 · 최고 콤보 ${g.best}<br>Слов: ${g.hits} · Лучшая серия: ${g.best}`;
  $('#fb').textContent=newBest?'🎉 이 기기 최고 기록! · Новый рекорд!':'';
  const m=[...g.miss.values()].slice(0,8);$('#review').hidden=!m.length;
  $('#revlist').innerHTML=m.map(w=>`<div class="rev"><span class="e">${w.e}</span><span class="t"><b>${esc(w.ko)}</b><span>[${esc(w.pr)}] ${esc(w.ru)}</span></span><button data-t="${esc(w.ko)}" data-l="ko" aria-label="한국어 듣기">🔊</button><button data-t="${esc(w.ru)}" data-l="ru" aria-label="Слушать по-русски"><small>RU</small>🔈</button></div>`).join('');
  $('#entry').hidden=true;show('over');
  if(!g.score)return;
  const rec=last,{top}=await getTop(abs);if(last!==rec)return;
  const cut=top.length<10?0:top[9].score;
  if(g.score>cut){entry();$('#entry').hidden=false}
  else $('#fb').textContent+=(newBest?' ':'')+`10위까지 ${cut-g.score+1}점! · До десятки: ${cut-g.score+1}`;
}
function entry(){
  const s=store.get(NK,null);nm=s?[...s.name]:[];ani=s?s.animal:Math.floor(Math.random()*ANIMALS.length);
  scr=nm.length?Math.max(0,SCRIPTS.findIndex(x=>x[1].includes(nm[0]))):0;$('#msg').textContent='';$('#save').disabled=false;drawEntry();
}
function drawEntry(){
  $('#slots').innerHTML=`<span class="ani">${ANIMALS[ani]}</span>`+[0,1,2].map(i=>`<span class="${i===nm.length?'cur':''}">${nm[i]||''}</span>`).join('');
  $('#animals').innerHTML=ANIMALS.map((a,i)=>`<button data-i="${i}" class="${i===ani?'on':''}">${a}</button>`).join('');
  $('#scripts').innerHTML=SCRIPTS.map((s,i)=>`<button data-i="${i}" class="${i===scr?'on':''}">${s[0]}</button>`).join('');
  $('#keys').innerHTML=[...SCRIPTS[scr][1]].map(c=>`<button data-c="${c}">${c}</button>`).join('')+'<button class="del" data-c="" aria-label="지우기 · Стереть">⌫</button>';
  $('#save').disabled=nm.length<3;
}
$('#animals').onclick=e=>{const b=e.target.closest('button');if(b){ani=+b.dataset.i;drawEntry()}};
$('#scripts').onclick=e=>{const b=e.target.closest('button');if(b&&+b.dataset.i!==scr){scr=+b.dataset.i;nm=[];drawEntry()}};
$('#keys').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#msg').textContent='';if(!b.dataset.c)nm.pop();else if(nm.length<3)nm.push(b.dataset.c);drawEntry()};
$('#save').onclick=async()=>{
  const name=nm.join('');
  const no=()=>{$('#msg').textContent='다른 글자를 골라 주세요. · Выбери другие буквы.';nm=[];drawEntry()};
  if(BLOCK.has(fnv(name)))return no();
  const r={...last,name,animal:ani};$('#save').disabled=true;
  if(API){try{await call('/score',r)}catch(e){if(e.message==='name')return no();if(!e.status||e.status>=500)store.set(PK,[...store.get(PK,[]),r].slice(-20))}}
  localAdd(r);store.set(NK,{name,animal:ani});me=r;level=r.level-GAME.base;show('home');home();
  $('#rank').scrollIntoView({block:'center'});
};
$('#revlist').onclick=e=>{const b=e.target.closest('button');if(b)speak(b.dataset.t,b.dataset.l)};
$('#retry').onclick=()=>GAME.start(last.level-GAME.base);
$('#tohome').onclick=()=>{hush();show('home');home()};

/* 각 게임이 부르는 시작 함수. base : 순위 번호의 시작 (풍선 0 → 1~3, 기차 3 → 4~6) */
function setup(g){
  GAME=g;$('#title').textContent=g.title;$('#lead').innerHTML=g.lead;
  $('#other').href=g.other[0];$('#other').textContent=g.other[1];
  level=store.get('hyrus_level'+g.base,1);home();flush();
}
