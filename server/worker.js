/* 게임 순위 서버 (Cloudflare Worker + D1)
   필요한 연결 : D1 데이터베이스를 변수 이름 DB 로 연결
   선택 사항   : ADMIN_KEY (비밀) 를 넣으면 /admin 에서 기록을 지울 수 있음 */
const SITE = "https://gunshot99.github.io";
const MAX_SCORE = 1500;      // 60초에 나올 수 없는 점수는 거절
const KEEP = 200;            // 단계마다 보관하는 기록 수
const NAME = /^(?:[A-Z]{3}|[А-ЯЁ]{3}|[ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ]{3})$/;
const BLOCK = new Set(["602f0948","612f0adb","5c2f02fc","762f2bea","772f2d7d","8a53eef6","9754036d","edd5cb90","c8d59151","c0d584b9","c5d58c98","c3d58972","389d13d1","60575bed","7b1ff938","94d5b90d","2353e201","15a3245c","96915857","7f913422","2442f85e","f7820aed","d03cdc05","cf080e54","b2ee7d45","1ab9e3d8","5d575734","6eabb28c","e133341b","3d471125","f0b5975d","e8b58ac5","f0d8299f","fdb5abd4","36c37d19","550195c7","74ada33a","3947905e","70309b78","34d2847d","5adebd9d","b6a86248","5719a17f","5f19ae17","6f002f61","3667ed24","2e67e08c","776481e0","26285b3a","32678d5d","4267a68d","2f6788a4","625e7a2d","1a7c1de9","525e60fd","ee79b5b6","e679a91e","f025e349","83eb70a0","f925d5cc","eed5da0e","d1f1a8b4","1f104b4f","729e0c17","248ceb83","178c2b75","138c2529","7a061783","59624293","c36a94bf","44788139","78b79558"]);

function fnv(s) {
  let h = 0x811c9dc5;
  for (const x of new TextEncoder().encode(s)) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    "access-control-allow-origin": SITE, "access-control-allow-methods": "GET,POST", "access-control-allow-headers": "content-type",
  },
});
// 순위 번호 : 풍선 1~3, 기차 4~6, 몬스터 식당 7~9, 나머지는 앞으로 만들 게임
// 접속을 세는 종류
const KINDS = ["site", "balloon", "train", "monster", "pet", "bomb", "teacher"];
const okLevel = l => Number.isInteger(l) && l >= 1 && l <= 30;

let ready = false;
async function table(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS scores (level INTEGER NOT NULL, name TEXT NOT NULL, animal INTEGER NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (level, name, animal))").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, kind))").run();
  ready = true;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (req.method === "OPTIONS") return json({});
      if (url.pathname === "/admin") return new Response(ADMIN, { headers: { "content-type": "text/html; charset=utf-8" } });
      if (!env.DB) return json({ error: "DB not connected" }, 500);
      await table(env.DB);

      if (url.pathname === "/top" && req.method === "GET") {
        const level = Number(url.searchParams.get("level"));
        if (!okLevel(level)) return json({ error: "level" }, 400);
        const r = await env.DB.prepare("SELECT name, animal, score, at FROM scores WHERE level = ? ORDER BY score DESC, at ASC LIMIT 10").bind(level).all();
        return json({ top: r.results });
      }

      if (url.pathname === "/score" && req.method === "POST") {
        if (req.headers.get("origin") !== SITE) return json({ error: "origin" }, 403);
        const b = await req.json().catch(() => null);
        if (!b || !okLevel(b.level)) return json({ error: "level" }, 400);
        if (!Number.isInteger(b.score) || b.score < 1 || b.score > MAX_SCORE) return json({ error: "score" }, 400);
        if (!Number.isInteger(b.animal) || b.animal < 0 || b.animal > 11) return json({ error: "animal" }, 400);
        if (typeof b.name !== "string" || !NAME.test(b.name) || BLOCK.has(fnv(b.name))) return json({ error: "name" }, 400);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO scores (level, name, animal, score, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (level, name, animal) DO UPDATE SET score = excluded.score, at = excluded.at WHERE excluded.score > scores.score")
            .bind(b.level, b.name, b.animal, b.score, Date.now()),
          env.DB.prepare("DELETE FROM scores WHERE level = ?1 AND rowid NOT IN (SELECT rowid FROM scores WHERE level = ?1 ORDER BY score DESC, at ASC LIMIT ?2)").bind(b.level, KEEP),
        ]);
        return json({ ok: true });
      }

      // 일별 접속 기기 수 : 날짜(한국 시간)와 숫자만 더한다
      if (url.pathname === "/visit" && req.method === "POST") {
        if (req.headers.get("origin") !== SITE) return json({ error: "origin" }, 403);
        const b = await req.json().catch(() => null);
        if (!b || !KINDS.includes(b.kind)) return json({ error: "kind" }, 400);
        const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
        await env.DB.prepare("INSERT INTO visits (day, kind, n) VALUES (?, ?, 1) ON CONFLICT (day, kind) DO UPDATE SET n = n + 1").bind(day, b.kind).run();
        return json({ ok: true });
      }

      if (url.pathname === "/visits" && req.method === "POST") {
        const b = await req.json().catch(() => null);
        if (!env.ADMIN_KEY || !b || b.key !== env.ADMIN_KEY) return json({ error: "key" }, 403);
        const r = await env.DB.prepare("SELECT day, " + KINDS.map(k => `SUM(CASE kind WHEN '${k}' THEN n ELSE 0 END) AS ${k}`).join(", ") + " FROM visits GROUP BY day ORDER BY day DESC LIMIT 60").all();
        return json({ days: r.results });
      }

      if (url.pathname === "/delete" && req.method === "POST") {
        const b = await req.json().catch(() => null);
        if (!env.ADMIN_KEY || !b || b.key !== env.ADMIN_KEY) return json({ error: "key" }, 403);
        await env.DB.prepare("DELETE FROM scores WHERE level = ? AND name = ? AND animal = ?").bind(b.level, b.name, b.animal).run();
        return json({ ok: true });
      }
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: "server" }, 500);
    }
  },
};

const ADMIN = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>한국어 학습 사이트 관리</title>
<style>
:root{--ink:#17324d;--sub:#56708a;--line:#dbe5ef;--pri:#2f63e6}
*{box-sizing:border-box}
body{font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif;color:var(--ink);background:#f3f7fb;max-width:1000px;margin:0 auto;padding:18px 14px 50px}
h1{font-size:26px;margin:0 0 14px}h2{font-size:20px;margin:0 0 12px}
section{background:#fff;border:1px solid var(--line);border-radius:16px;padding:16px;margin-bottom:16px}
input,button{font:inherit}button{cursor:pointer}
form{display:flex;gap:8px;max-width:460px}input{flex:1;min-width:0;padding:11px 12px;border:1px solid #b9c8d7;border-radius:10px}
.main{border:0;border-radius:10px;background:var(--pri);color:#fff;font-weight:700;padding:11px 16px;white-space:nowrap}
#m{min-height:22px;margin:8px 0 0;color:#c0392b;font-weight:700}#m.ok{color:#1b8a4b}
.today{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px;margin:6px 0 14px}
.today div{background:#eef4fd;border-radius:12px;padding:10px 12px}.today div:first-child{background:var(--pri);color:#fff}
.today b{display:block;font-size:28px;line-height:1.2}.today span{font-size:14px}
.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}
th{font-size:14px;color:var(--sub)}th,td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:right}th:first-child,td:first-child{text-align:left}td:nth-child(2){font-weight:700}.zero{color:#a9b8c6}
.note{font-size:14px;color:var(--sub);line-height:1.6;margin:12px 0 0}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.tabs button{flex:1 1 150px;border:2px solid var(--line);background:#fff;border-radius:12px;padding:12px 8px;font-weight:700;font-size:16px}
.tabs button.on{background:var(--pri);border-color:var(--pri);color:#fff}
.levels{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-items:start}
.lv{border:1px solid var(--line);border-radius:14px;overflow:hidden}
.lv h3{margin:0;padding:11px 14px;font-size:17px;background:#fff3c4;display:flex;justify-content:space-between}.lv h3 small{font-weight:400;color:var(--sub)}
.lv ol{list-style:none;margin:0;padding:0}
.lv li{display:grid;grid-template-columns:36px 36px 1fr auto 40px;align-items:center;padding:6px 6px 6px 10px;border-top:1px solid var(--line)}
.rk{font-weight:700;font-size:17px;color:var(--sub)}.an{font-size:25px}.nm{font-weight:700;font-size:20px;letter-spacing:3px}.nm small{display:block;font-size:12px;font-weight:400;letter-spacing:0;color:var(--sub)}
.sc{font-weight:700;font-size:22px;color:var(--pri);font-variant-numeric:tabular-nums}
.del{border:0;background:none;border-radius:8px;height:40px;font-size:16px;color:#8ba0b4}.del:hover,.del:focus-visible{background:#fde4e4;color:#c0392b}
.none{padding:22px 14px;text-align:center;color:#8ba0b4}
</style>
<h1>사이트 관리</h1>
<section><form id="f"><input id="k" type="password" autocomplete="current-password" placeholder="관리 비밀번호" aria-label="관리 비밀번호"><button class="main">접속자 보기</button></form><p id="m" role="status"></p><div id="v"></div></section>
<section><h2>🏆 순위</h2><div class="tabs" id="t"></div><div class="levels" id="l"></div><p class="note">기록을 지우려면 위에 관리 비밀번호를 넣고 ✕ 를 누르세요.</p></section>
<script>
const A=["🐯","🦊","🐰","🐻","🐼","🐱","🐶","🐸","🦁","🐵","🐧","🦄"],GAMES=["🎈 풍선 팡!","🚂 글자 기차","👾 몬스터 식당"],KIND=[["site","📱 접속 기기"],["balloon","🎈 풍선"],["train","🚂 기차"],["monster","👾 몬스터"],["pet","🥚 동물"],["bomb","💣 폭탄"],["teacher","🧑‍🏫 선생님"]];
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const say=(x,ok)=>{$("m").textContent=x;$("m").className=ok?"ok":""};
const kday=a=>new Date(a+9*3600e3).toISOString().slice(0,10);
$("f").onsubmit=async e=>{e.preventDefault();say("");let q;try{q=await fetch("/visits",{method:"POST",body:JSON.stringify({key:$("k").value})})}catch(x){return say("인터넷 연결을 확인하세요.")}
if(!q.ok)return say(q.status===403?"비밀번호가 맞지 않습니다.":"불러오지 못했습니다.");
const d=(await q.json()).days,v=$("v");v.textContent="";
const now=kday(Date.now()),t=d.find(x=>x.day===now)||{},c=el("div","today");for(const [k,n] of KIND){const b=el("div");b.append(el("span","",n),el("b","",t[k]||0));c.append(b)}
v.append(el("h2","","오늘"),c);
if(d.length){const s=el("div","scroll"),b=el("table"),h=b.insertRow();for(const x of ["날짜",...KIND.map(k=>k[1])])h.append(el("th","",x));
for(const x of d){const r=b.insertRow();r.append(el("td","",x.day+" ("+"일월화수목금토"[new Date(x.day).getUTCDay()]+")"));for(const [k] of KIND)r.append(el("td",x[k]?"":"zero",x[k]||0))}s.append(b);v.append(s)}
const p=el("p","note","사람 수가 아니라 브라우저 수입니다. 같은 폰이라도 크롬, 카카오톡, 시크릿 창으로 열면 따로 셉니다. 한 브라우저는 하루에 한 번만 셉니다. "),a=el("a","","이 브라우저는 세지 않기");a.href="https://gunshot99.github.io/hyrus/?nocount=1";a.target="_blank";p.append(a);v.append(p)};
let game=0,data=[];
function draw(){const t=$("t"),l=$("l");t.textContent="";l.textContent="";
GAMES.forEach((g,i)=>{const b=el("button",i===game?"on":"",g);b.onclick=()=>{game=i;draw()};t.append(b)});
for(let s=1;s<4;s++){const v=game*3+s,top=data[v-1],c=el("div","lv"),h=el("h3","","⭐".repeat(s)+" "+s+"단계");c.append(h);l.append(c);
if(!top){c.append(el("div","none","불러오지 못했습니다."));continue}
h.append(el("small","",top.length+"명"));if(!top.length){c.append(el("div","none","아직 기록이 없습니다."));continue}
const u=el("ol");c.append(u);top.forEach((r,i)=>{const e=el("li"),n=el("span","nm",r.name),x=el("button","del","✕");n.append(el("small","",kday(r.at).slice(5).replace("-","월 ")+"일"));x.title="지우기";x.setAttribute("aria-label",r.name+" 기록 지우기");
x.onclick=async()=>{if(!$("k").value){say("먼저 관리 비밀번호를 넣으세요.");$("k").focus();return}
if(!confirm(GAMES[game]+" "+s+"단계\\n"+(i+1)+"위 "+r.name+" "+r.score+"점 기록을 지울까요?"))return;
let q={};try{q=await fetch("/delete",{method:"POST",body:JSON.stringify({key:$("k").value,level:v,name:r.name,animal:r.animal})})}catch(z){}
say(q.ok?"지웠습니다.":q.status===403?"비밀번호가 맞지 않습니다.":"지우지 못했습니다.",q.ok);if(q.ok)load()};
e.append(el("span","rk",["🥇","🥈","🥉"][i]||i+1),el("span","an",A[r.animal]),n,el("span","sc",r.score),x);u.append(e)})}}
async function load(){data=await Promise.all([1,2,3,4,5,6,7,8,9].map(v=>fetch("/top?level="+v).then(r=>r.json()).then(j=>j.top).catch(()=>null)));draw()}
load();
</script></html>`;
