"""
data.js, pet-data.js, monster-data.js, bomb-data.js, teacher-data.js 에 있는 모든 한국어·러시아어 문장을 mp3 로 만들어 ../audio/ 에 저장합니다.
Создаёт mp3 для всех корейских и русских фраз из data.js.

사용법 / Запуск:
    pip install edge-tts
    python tools/make_audio.py            (이미 있는 파일은 건너뜁니다 / существующие пропускаются)
    python tools/make_audio.py --force    (전부 다시 만들기 / пересоздать всё)

파일 이름 = 언어 + '_' + 문장의 FNV-1a 해시  (index.html 의 fnv() 와 같은 규칙)
"""
import asyncio, json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "audio"
# rc = 아이, rp = 학부모 (선생님용 회화에서 서로 다른 사람처럼 들리게)
LANGS = ("ko", "ru", "rc", "rp")
VOICES = {"ko": "ko-KR-SunHiNeural", "ru": "ru-RU-SvetlanaNeural",
          "rc": "ru-RU-SvetlanaNeural", "rp": "ru-RU-SvetlanaNeural"}
PITCH = {"rc": "+45Hz", "rp": "-25Hz"}
RATE = "-10%"          # 아이들이 알아듣기 쉽게 조금 느리게 / чуть медленнее
PARALLEL = 4
# 기본 목소리로는 잘 안 들리는 단어 : (목소리, 빠르기, 읽을 글자)
SPECIAL = {("ko", "곰"): ("ko-KR-HyunsuMultilingualNeural", "-30%", "곰.")}   # 공처럼 들려서 바꿈


def fnv(s: str) -> str:
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def read_consts(src: str) -> dict:
    """data.js 의 'const NAME=[...]/{...};' 를 JSON 으로 읽기."""
    out = {}
    for m in re.finditer(r"^const (\w+)=", src, re.M):
        i = m.end()
        open_c = src[i]
        close_c = "]" if open_c == "[" else "}"
        depth, j, in_str, esc = 0, i, False, False
        while True:
            c = src[j]
            if in_str:
                if esc:
                    esc = False
                elif c == "\\":
                    esc = True
                elif c == '"':
                    in_str = False
            else:
                if c == '"':
                    in_str = True
                elif c == open_c:
                    depth += 1
                elif c == close_c:
                    depth -= 1
                    if depth == 0:
                        break
            j += 1
        out[m.group(1)] = json.loads(src[i:j + 1])
    return out


def syl(i, v, f=0):
    return chr(0xAC00 + (i * 21 + v) * 28 + f)


INI = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"
VOWL = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"
# index.html 의 CONS / VOW 목록 (글자만)
CONS = "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉ"
VOW = "ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅔ"


def collect(d: dict):
    ko, ru = set(), set()
    for name in ("PH", "VOC", "PAR"):
        for items in d[name].values():
            for it in items:
                ko.add(it[1])
                ru.add(it[2])
    for lines in d["DLG"].values():
        for l in lines:
            ko.add(l[1])
            ru.add(l[2])
    for c in CONS:
        ko.add(syl(INI.index(c), 0))
    for v in VOW + "".join(x[0] for x in d["VOW2"]):
        ko.add(syl(11, VOWL.index(v)))
    for b in d["BATCHIM"]:
        ko.add(b[3])
    for name in ("FEED", "CARE", "SAY", "ORDER1", "ORDER2", "ORDER3", "MISSION"):   # 동물 키우기, 몬스터 식당, 폭탄 돌리기
        for it in d.get(name, []):
            ko.add(it[1])
            ru.add(it[2])
    for it in d.get("PETS", []):
        ko.update((it[2], it[4]))
        ru.update((it[3], it[5]))
    rc, rp = set(), set()          # 선생님용 러시아어
    mine = [o[:3] + o[4:] for t in d.get("TALK", []) for s in t["steps"].values() for o in s["o"]]
    mine += [x[1:] for rows in d.get("SOS", {}).values() for x in rows]
    for m in mine:
        ru.add(m[0])
        ru.update(m[3:4])                     # 남자 선생님이 말할 때 달라지는 문장
    ru.update(x[3] for g in d.get("ABC", []) for x in g["l"])
    ru.update(x for n in d.get("NAMES", []) for x in n[0::2])
    ru.update(x[0] for x in d.get("FAMILY", []))
    ru.update(x for n in ("GENDER", "CHILD") for v in d.get(n, {}).values() for x in v)
    for t in d.get("TALK", []):
        (rc if t["who"] == "child" else rp).update(s["s"][0] for s in t["steps"].values())
    for k, v in d.get("GIRL", {}).items():     # 여자아이 이야기일 때 달라지는 문장도 같은 목소리로
        for x in (ru, rc, rp):
            if k in x:
                x.add(v[0])
    return sorted(ko), sorted(ru), sorted(rc), sorted(rp)


def clean(text: str, lang: str) -> str:
    """기호를 소리 내어 읽지 않게 글자와 문장부호만 남긴다 (tools.js, index.html 의 plain() 과 같은 규칙)."""
    t = re.sub(r"\([^)]*\)", "", text)       # (설명) 제거
    t = re.sub(r"\s*/\s*", ", ", t.replace("...", ""))   # 빗금은 쉼표로 쉬어 읽기
    t = re.sub(r"[^\w\s.,!?-]", "", t)
    t = re.sub(r"\s+([.,!?])", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()


async def make_one(sem, edge_tts, lang, text, force):
    path = OUT / f"{lang}_{fnv(text)}.mp3"
    if path.exists() and not force:
        return "skip"
    voice, rate, spoken = SPECIAL.get((lang, text), (VOICES[lang], RATE, clean(text, lang)))
    if not spoken:
        return "empty"
    async with sem:
        for attempt in range(3):
            try:
                # 응답이 없으면 끊고 다시 시도. 다 받은 뒤에만 제 이름으로 바꿔 만들다 만 파일이 남지 않게 한다
                part = path.with_suffix(".part")
                job = edge_tts.Communicate(spoken, voice, rate=rate, pitch=PITCH.get(lang, "+0Hz")).save(str(part))
                await asyncio.wait_for(job, 20)
                part.replace(path)
                return "ok"
            except Exception as e:  # noqa
                err = e
                await asyncio.sleep(2 * (attempt + 1))
        part.unlink(missing_ok=True)
        print("FAIL", lang, text, repr(err))
        return "fail"


async def main():
    import edge_tts
    force = "--force" in sys.argv
    OUT.mkdir(exist_ok=True)
    d = read_consts((ROOT / "data.js").read_text(encoding="utf-8"))
    for f in ("pet-data.js", "monster-data.js", "bomb-data.js", "teacher-data.js"):
        d.update(read_consts((ROOT / f).read_text(encoding="utf-8")))
    texts = dict(zip(LANGS, collect(d)))
    print(" / ".join(f"{k} {len(v)}" for k, v in texts.items()))
    sem = asyncio.Semaphore(PARALLEL)
    jobs = [make_one(sem, edge_tts, k, t, force) for k, v in texts.items() for t in v]
    res = {}
    for n, coro in enumerate(asyncio.as_completed(jobs), 1):
        r = await coro
        res[r] = res.get(r, 0) + 1
        if n % 100 == 0:
            print(f"  {n}/{len(jobs)}  {res}")
    print("완료 / готово:", res)


if __name__ == "__main__":
    asyncio.run(main())
