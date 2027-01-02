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
// 순위 번호 : 풍선 1~3, 기차 4~6, 나머지는 앞으로 만들 게임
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
        if (!b || !["site", "balloon", "train"].includes(b.kind)) return json({ error: "kind" }, 400);
        const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
        await env.DB.prepare("INSERT INTO visits (day, kind, n) VALUES (?, ?, 1) ON CONFLICT (day, kind) DO UPDATE SET n = n + 1").bind(day, b.kind).run();
        return json({ ok: true });
      }

      if (url.pathname === "/visits" && req.method === "POST") {
        const b = await req.json().catch(() => null);
        if (!env.ADMIN_KEY || !b || b.key !== env.ADMIN_KEY) return json({ error: "key" }, 403);
        const r = await env.DB.prepare("SELECT day, SUM(CASE kind WHEN 'site' THEN n ELSE 0 END) AS site, SUM(CASE kind WHEN 'balloon' THEN n ELSE 0 END) AS balloon, SUM(CASE kind WHEN 'train' THEN n ELSE 0 END) AS train FROM visits GROUP BY day ORDER BY day DESC LIMIT 60").all();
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
<style>body{font-family:"Malgun Gothic",sans-serif;max-width:480px;margin:20px auto;padding:0 14px}input,button{font:inherit;padding:10px}input{width:100%;box-sizing:border-box}li{display:flex;gap:12px;align-items:center;margin:6px 0}li span{flex:1}form{display:flex;gap:8px}form button{white-space:nowrap}table{width:100%;border-collapse:collapse}th,td{padding:8px 6px;border-bottom:1px solid #ccc;text-align:right}th:first-child,td:first-child{text-align:left}</style>
<h1>사이트 관리</h1><form id="f"><input id="k" type="password" autocomplete="current-password" placeholder="관리 비밀번호"><button>접속자 보기</button></form><p id="m" role="status"></p><div id="v"></div><h1>순위</h1><div id="l"></div>
<script>
const A=["🐯","🦊","🐰","🐻","🐼","🐱","🐶","🐸","🦁","🐵","🐧","🦄"];
f.onsubmit=async e=>{e.preventDefault();m.textContent="";const q=await fetch("/visits",{method:"POST",body:JSON.stringify({key:k.value})});
if(!q.ok){m.textContent=q.status===403?"비밀번호가 맞지 않습니다.":"불러오지 못했습니다.";return}
const d=(await q.json()).days;v.textContent="";if(!d.length){m.textContent="아직 집계된 접속이 없습니다.";return}
const h=document.createElement("h2"),t=document.createElement("table"),p=document.createElement("p");h.textContent="일별 접속 기기 수";p.textContent="한 기기는 하루에 한 번만 셉니다. 최근 60일까지 보입니다.";
const row=(c,g)=>{const r=t.insertRow();for(const x of c){const y=document.createElement(g);y.textContent=x;r.append(y)}};
row(["날짜","접속 기기","🎈 풍선","🚂 기차"],"th");for(const x of d)row([x.day+" ("+"일월화수목금토"[new Date(x.day).getUTCDay()]+")",x.site,x.balloon,x.train],"td");v.append(h,t,p)};
async function draw(){l.textContent="";const G=["🎈 풍선 팡!","🚂 글자 기차"],V=[1,2,3,4,5,6,7,8,9,10,11,12];
const all=await Promise.all(V.map(v=>fetch("/top?level="+v).then(r=>r.json())));
for(const v of V){const t=all[v-1].top||[];if(!t.length)continue;
const h=document.createElement("h2");h.textContent=(G[Math.ceil(v/3)-1]||"게임 "+Math.ceil(v/3))+" "+((v-1)%3+1)+"단계";const u=document.createElement("ol");l.append(h,u);
for(const r of t){const i=document.createElement("li"),s=document.createElement("span"),b=document.createElement("button");s.textContent=A[r.animal]+" "+r.name+"  "+r.score;b.textContent="지우기";
b.onclick=async()=>{if(!confirm(r.name+" 기록을 지울까요?"))return;const q=await fetch("/delete",{method:"POST",body:JSON.stringify({key:k.value,level:v,name:r.name,animal:r.animal})});m.textContent=q.ok?"지웠습니다.":"비밀번호가 맞지 않습니다.";if(q.ok)draw()};
i.append(s,b);u.append(i)}}}
draw();
</script></html>`;
