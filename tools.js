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

/* ===== 먹이 : 게임에서 얻고 동물 키우기에서 쓴다 ===== */
const FK='hyrus_food';
const food=()=>store.get(FK,0);
const addFood=n=>{store.set(FK,Math.max(0,Math.min(99,food()+n)));return n};
