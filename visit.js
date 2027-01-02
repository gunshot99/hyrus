/* 일별 접속 기기 수 : 한 기기가 하루에 한 번만 센다. 보내는 것은 종류(site, balloon, train)뿐이고 개인정보는 없다. */
const VISIT_API="https://hyrus-rank.hyrus-kids.workers.dev";
function visit(kind){
  const day=new Date(Date.now()+9*3600e3).toISOString().slice(0,10),key='hyrus_visit_'+kind;
  try{if(localStorage.getItem(key)===day)return;localStorage.setItem(key,day)}catch(e){return}
  const undo=()=>{try{localStorage.removeItem(key)}catch(e){}};   /* 못 보냈으면 다음에 다시 */
  fetch(VISIT_API+'/visit',{method:'POST',keepalive:true,body:JSON.stringify({kind})}).then(r=>{if(!r.ok)undo()}).catch(undo);
}
visit('site');
