/* 게임과 동물 키우기가 같이 쓰는 도구 : 저장, 소리, 효과음, 먹이 */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function fnv(s){const b=new TextEncoder().encode(s);let h=0x811c9dc5;for(const x of b){h^=x;h=Math.imul(h,0x01000193)>>>0}return h.toString(16).padStart(8,'0')}
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function show(id){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo(0,0)}

/* ===== 소리 ===== */
const voice=new Audio();let voiceKey=0;
const src=(t,l)=>'audio/'+l+'_'+fnv(t)+'.mp3';
/* 기기 음성이 기호를 읽지 않게 : (설명)은 빼고 빗금은 쉼표로 (tools/make_audio.py 의 clean() 과 같은 규칙) */
const plain=t=>t.replace(/\([^)]*\)/g,'').replace(/\.\.\./g,'').replace(/\s*\/\s*/g,', ').replace(/[^\p{L}\p{N}\s.,!?-]/gu,'').replace(/\s+([.,!?])/g,'$1').replace(/\s+/g,' ').trim();
function speak(t,l){
  l=l||'ko';const key=++voiceKey;
  if('speechSynthesis' in window)speechSynthesis.cancel();
  const fb=e=>{
    if(key!==voiceKey||(e&&e.name==='AbortError')||!('speechSynthesis' in window))return;
    voiceKey++;const u=new SpeechSynthesisUtterance(plain(t));u.lang=l==='ko'?'ko-KR':'ru-RU';u.rate=.85;speechSynthesis.speak(u)};
  voice.onerror=()=>fb();voice.src=src(t,l);
  const p=voice.play();if(p)p.catch(fb);
}
function hush(){voiceKey++;voice.pause();if('speechSynthesis' in window)speechSynthesis.cancel()}
let ac=null;
function tone(f,t,d,type,v){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type||'sine';o.frequency.setValueAtTime(f[0],s);o.frequency.exponentialRampToValueAtTime(f[1]||f[0],s+d);g.gain.setValueAtTime(v||.15,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d)}
const sfx={pop(c){const b=440*Math.pow(2,Math.min(c,10)/12);tone([b*2,b/2],0,.12,'triangle',.25);tone([b*1.5],.08,.12,'sine',.12)},bad(){tone([180,110],0,.25,'sawtooth',.08)},tick(){tone([660],0,.1,'sine',.15)},go(){[392,494].forEach(f=>{tone([f],.1,.18,'square',.05);tone([f],.34,.35,'square',.05)})},munch(){[0,.24,.48].forEach(t=>{tone([170,70],t,.09,'square',.07);tone([420,160],t+.03,.05,'triangle',.08)})},spark(){[1047,1319,1568,2093].forEach((f,i)=>tone([f],i*.06,.14,'sine',.09))},song(){[523,523,784,784,880,880,784].forEach((f,i)=>tone([f],i*.24,.2,'triangle',.13))},noise(d,f0,f1,v){if(!ac)return;const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;q.type='lowpass';q.frequency.setValueAtTime(f0,ac.currentTime);q.frequency.exponentialRampToValueAtTime(f1,ac.currentTime+d);g.gain.value=v;s.connect(q).connect(g).connect(ac.destination);s.start()},boom(){this.noise(1.1,1800,80,.7);tone([130,35],0,.7,'sine',.5)},splash(){this.noise(.6,6000,900,.45);tone([900,250],0,.18,'sine',.15)},end(){[523,659,784,1047].forEach((f,i)=>tone([f],i*.11,.2,'triangle',.15))}};
function unlock(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}

/* 꽃가루 */
function party(){
  const p=document.createElement('div');p.id='party';
  p.innerHTML=Array.from({length:46},()=>`<i style="left:${Math.random()*100}%;background:${['#ff6b6b','#ffd34d','#5fd08a','#6fb7ee','#c78bff'][Math.floor(Math.random()*5)]};--x:${Math.round(Math.random()*160-80)}px;--r:${Math.round(Math.random()*900)}deg;animation-delay:${(Math.random()*.7).toFixed(2)}s"></i>`).join('');
  const old=document.querySelector('#party');if(old)old.remove();document.body.append(p);setTimeout(()=>p.remove(),3600);
}

/* 그림만 보고도 뜻이 분명한 단어 */
const PIC=("연필 책 가방 자 가위 물감 시계 컴퓨터 엄마 아빠 할머니 할아버지 밥 물 우유 빵 라면 김밥 계란 아이스크림 초콜릿 치킨 주스 소금 과자 "+
"사과 바나나 포도 딸기 수박 귤 배 복숭아 오이 당근 감자 양파 마늘 토마토 고추 버섯 호박 옥수수 "+
"개 고양이 토끼 새 물고기 소 말 돼지 닭 오리 여우 곰 호랑이 사자 코끼리 원숭이 쥐 뱀 거북이 나비 벌 개구리 늑대 "+
"눈 코 입 귀 이 손 발 다리 혀 모자 바지 치마 신발 양말 장갑 목도리 티셔츠 안경 우산 해 비 구름 별 달 "+
"빨강 파랑 노랑 초록 하양 검정 주황 보라 집 병원 버스 택시 자전거 자동차 기차 비행기 축구 농구 장난감 "+
"비누 칫솔 문 거울 전화 열쇠 휴지 사랑 의사 경찰 소방관 요리사").split(" ");

/* ===== 먹이 : 게임에서 얻고 동물 키우기에서 쓴다 ===== */
const FK='hyrus_food';
const food=()=>store.get(FK,0);
const addFood=n=>{store.set(FK,Math.max(0,Math.min(99,food()+n)));return n};
