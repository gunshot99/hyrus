/* 일별 접속 기기 수 : 한 기기가 하루에 한 번만 센다. 보내는 것은 종류(site, balloon, train, monster, pet, bomb, teacher)뿐이고 개인정보는 없다. */
const VISIT_API="https://hyrus-rank.hyrus-kids.workers.dev";
function visit(kind){
  try{if(localStorage.getItem('hyrus_nocount'))return}catch(e){return}
  const day=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),key='hyrus_visit_'+kind;
  try{if(localStorage.getItem(key)===day)return;localStorage.setItem(key,day)}catch(e){return}
  const undo=()=>{try{localStorage.removeItem(key)}catch(e){}};   /* 못 보냈으면 다음에 다시 */
  fetch(VISIT_API+'/visit',{method:'POST',keepalive:true,body:JSON.stringify({kind})}).then(r=>{if(!r.ok)undo()}).catch(undo);
}
/* 관리 화면의 '이 브라우저는 세지 않기' : ?nocount=1 로 켜고 ?nocount=0 으로 끈다 */
(()=>{
  const m=/[?&]nocount=([01])/.exec(location.search);if(!m)return;const on=m[1]==='1';
  try{if(on)localStorage.setItem('hyrus_nocount','1');else localStorage.removeItem('hyrus_nocount')}catch(e){return}
  const show=()=>document.body.insertAdjacentHTML('afterbegin',`<p role="status" style="margin:0;padding:14px;background:#fff3c4;color:#17324d;text-align:center;font-weight:700">${on?'이 브라우저는 이제 접속자 수에 세지 않습니다. <a href="?nocount=0">다시 세기</a>':'이 브라우저를 다시 접속자 수에 셉니다.'}</p>`);
  if(document.body)show();else addEventListener('DOMContentLoaded',show);
})();
visit('site');
