"""
사이트에 올리기 전 점검.

    python tools/check.py          점검만 하기 (파일을 고치지 않음)
    python tools/check.py --fix    html 안의 ?v= 번호를 파일 내용에 맞게 고친 뒤 점검
    python tools/check.py --push   git push 직전에 자동 실행 (tools/hooks/pre-push)

?v= 번호는 js/css 파일 내용으로 만든 값이라, 내용이 바뀌면 번호도 바뀝니다.
새 컴퓨터에서 처음 한 번:  git config core.hooksPath tools/hooks
"""
import hashlib, re, subprocess, sys

sys.dont_write_bytecode = True
import make_audio as audio

ROOT = audio.ROOT
DATA_FILES = ("data.js", "pet-data.js", "monster-data.js", "bomb-data.js", "teacher-data.js")
LINK = re.compile(r'((?:src|href)=")([\w./-]+\.(?:js|css))(?:\?v=([\w.]*))?(")')
LATIN, HANGUL, CYRILLIC = re.compile("[A-Za-z]"), re.compile("[가-힣ㄱ-ㅎㅏ-ㅣ]"), re.compile("[А-Яа-яЁё]")


def version(path):
    """줄바꿈 방식(윈도우/리눅스)이 달라도 같은 값이 나오게 한다."""
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]


def check_versions(fix):
    bad = []
    for page in sorted(ROOT.glob("*.html")):
        if page.name == "_test.html":
            continue
        src = page.read_bytes().decode("utf-8")

        def repl(m):
            target = ROOT / m[2]
            if not target.exists():
                bad.append(f"{page.name}: {m[2]} 파일이 없음")
                return m[0]
            v = version(target)
            if m[3] != v and not fix:
                bad.append(f"{page.name}: {m[2]} 의 ?v= 번호가 없거나 예전 것임 → python tools/check.py --fix")
            return f"{m[1]}{m[2]}?v={v}{m[4]}"

        new = LINK.sub(repl, src)
        if fix and new != src:
            page.write_bytes(new.encode("utf-8"))
            print("번호 고침:", page.name)
    return bad


def check_row(where, ko, ru, pron=None):
    bad = []
    if not ko.strip() or not ru.strip():
        bad.append("한국어나 러시아어가 비어 있음")
    if CYRILLIC.search(ko):
        bad.append("한국어 칸에 러시아 글자")
    if LATIN.search(ru) or HANGUL.search(ru):
        bad.append("러시아어 칸에 영어/한글 글자")
    if pron is not None:
        if not pron.strip():
            bad.append("발음이 비어 있음")
        if LATIN.search(pron) or HANGUL.search(pron):
            bad.append("발음 칸에 영어/한글 글자")
    return [f"{where} '{ko}': {b}" for b in bad]


def check_data(d):
    bad = []
    groups = [(f"{n} {k}", v) for n in ("PH", "VOC", "PAR", "DLG") for k, v in d[n].items()]
    groups += [(n, d[n]) for n in ("FEED", "CARE", "SAY", "ORDER1", "ORDER2", "ORDER3", "MISSION")]
    for where, rows in groups:
        seen = set()
        for r in rows:
            if len(r) < 4:
                bad.append(f"{where}: 칸이 모자람 {r}")
                continue
            bad += check_row(where, r[1], r[2], r[3])
            if where.startswith("VOC") and r[1] in seen:
                bad.append(f"{where} '{r[1]}': 같은 주제에 두 번 있음")
            seen.add(r[1])
    for r in d["PETS"]:
        if len(r) < 6:
            bad.append(f"PETS: 칸이 모자람 {r}")
            continue
        bad += check_row("PETS", r[2], r[3]) + check_row("PETS", r[4], r[5])
    return bad


def check_teacher(d):
    """선생님용 : 한글 발음, 세게 읽는 곳 표시, 대화가 끝까지 이어지는지."""
    bad = []

    def line(where, ru, pron, ko):
        bad.extend(check_row(where, ko, ru))
        if CYRILLIC.search(pron) or LATIN.search(pron) or not HANGUL.search(pron):
            bad.append(f"{where} '{ru}': 발음은 한글로만")
        if pron.count("*") < 2 and len(ru) > 9 or pron.count("*") % 2:
            bad.append(f"{where} '{ru}': 세게 읽는 곳 * 표시 확인")

    for t in d["TALK"]:
        where, steps, seen, todo = "TALK " + t["id"], t["steps"], set(), ["a"]
        while todo:
            k = todo.pop()
            if k in seen:
                continue
            seen.add(k)
            if k not in steps:
                bad.append(f"{where}: '{k}' 가 없음")
                continue
            line(where, *steps[k]["s"][:3])
            for o in steps[k]["o"]:
                line(where, *o[:3])
                if len(o) > 4:
                    line(where, o[4], o[5], o[2])
                if o[3]:
                    todo.append(o[3])
        bad += [f"{where}: '{k}' 로 가는 길이 없음" for k in steps if k not in seen]
    about = {x[0]: x[2] for t in d["TALK"] if t["who"] == "parent" for s in t["steps"].values() for x in [s["s"], *s["o"]]}
    for k, v in d["GIRL"].items():            # 학부모 대화에서 여자아이일 때 달라지는 문장
        if k not in about:
            bad.append(f"GIRL '{k}': TALK 의 학부모 대화에 없는 문장")
        line("GIRL", v[0], v[1], v[2] if len(v) > 2 else about.get(k, "뜻"))
    for k in about:
        if re.search(r"\b(он|его|ему|него|нему|ним|нём|сын\w*)\b", k.lower()) and k not in d["GIRL"]:
            bad.append(f"TALK '{k}': 여자아이일 때 문장을 GIRL 에 추가")
    for g in d["ABC"]:
        for x in g["l"]:
            line("ABC " + x[0], *x[3:6])
    if sum(len(g["l"]) for g in d["ABC"]) != 33:
        bad.append("ABC: 글자가 33개가 아님")
    for n in d["NAMES"]:
        for i in range(0, len(n), 2):
            line("NAMES", n[i], n[i + 1], "이름")
    used = {r[2] for n in ("PH", "VOC", "PAR") for v in d[n].values() for r in v} | {r[2] for v in d["DLG"].values() for r in v}
    for k in used:                            # 남녀 표현을 괄호로 함께 적은 문장은 나눠 적은 것도 있어야 한다
        if re.search(r"[а-яё]\((а|ла|на)\)|\((она|ей|её|ней|[а-яё]+(ла|лась|на))\)", k) and k not in d["GENDER"] and k not in d["CHILD"]:
            bad.append(f"'{k}': data.js 의 GENDER(말하는 사람) 또는 CHILD(아이 이야기)에 [여자, 남자] 추가")
    for k, v in {**d["GENDER"], **d["CHILD"]}.items():
        if k not in used:
            bad.append(f"GENDER/CHILD '{k}': data.js 에 없는 문장")
        if len(v) != 2 or any(LATIN.search(x) or HANGUL.search(x) or "(" in x for x in v):
            bad.append(f"GENDER/CHILD '{k}': [여자, 남자] 두 문장을 확인")
    prons = {**d["WORDPR"], **d["SAYPR"]}        # 아이들 화면 단어와 문장의 한글 발음
    need = {g for r in used for g in {**d["GENDER"], **d["CHILD"]}.get(r, [r])}
    bad += [f"'{r}': 한글 발음이 없음 → teacher-data.js 의 WORDPR(단어) 또는 SAYPR(문장)" for r in sorted(need - set(prons))]
    split = lambda s, abc: re.findall(f"[{abc}]+(?:-[{abc}]+)*", s)
    for r, p in prons.items():
        if r not in need:
            bad.append(f"WORDPR/SAYPR '{r}': data.js 에 없는 단어나 문장")
        said = audio.clean(r, "ru").lower().replace("119", "сто девятнадцать")
        ru, ko = split(said, "а-яё"), split(p, "가-힣*")
        if re.search(r"[^가-힣*,.!? -]", p) or len(ru) != len(ko) or p.count(",") != said.count(","):
            bad.append(f"WORDPR/SAYPR '{r}': 발음은 한글로만, 낱말 수를 맞춰서")
        elif any(len(re.findall("[аеёиоуыэюя]", x)) > 1 and (y.count("*") < 2 or y.count("*") % 2) for x, y in zip(ru, ko) if x not in ("для", "ёнпхиль")):
            bad.append(f"WORDPR/SAYPR '{r}': 낱말마다 세게 읽는 곳 * 표시 확인")
    for x in d["FAMILY"]:
        line("FAMILY", *x)
    for name, rows in d["SOS"].items():
        for x in rows:
            line("SOS " + name, *x[1:4])
            if len(x) > 4:
                line("SOS " + name, x[4], x[5], x[3])
    return bad


def git(*args):
    return subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, check=True).stdout.decode("utf-8")


def check_audio(d, pushing):
    """올릴 때는 커밋에 들어간 음성을, 평소에는 폴더에 있는 음성을 본다."""
    if pushing:
        have = {p.rsplit("/", 1)[-1] for p in git("ls-tree", "-r", "-z", "--name-only", "HEAD", "audio").split("\0") if p}
    else:
        have = {p.name for p in audio.OUT.glob("*.mp3")}
    bad = []
    for lang, texts in zip(audio.LANGS, audio.collect(d)):
        for t in texts:
            if not audio.clean(t, lang) and (lang, t) not in audio.SPECIAL:
                continue
            name = f"{lang}_{audio.fnv(t)}.mp3"
            path = audio.OUT / name
            if name not in have or (path.exists() and path.stat().st_size == 0):
                bad.append(f"음성 없음 '{t}' ({name}) → python tools/make_audio.py")
    return bad


def main():
    for s in (sys.stdout, sys.stderr):
        s.reconfigure(encoding="utf-8")
    pushing = "--push" in sys.argv
    bad = check_versions("--fix" in sys.argv)
    try:
        d = {}
        for f in DATA_FILES:
            d.update(audio.read_consts((ROOT / f).read_text(encoding="utf-8")))
        bad += check_data(d) + check_teacher(d) + check_audio(d, pushing)
    except (ValueError, IndexError, KeyError) as e:
        bad.append(f"데이터 파일을 읽을 수 없음 (쉼표·따옴표·괄호 확인): {e!r}")
    if pushing and git("status", "--porcelain").strip():
        bad.append("커밋하지 않은 파일이 있음 → 커밋한 뒤 다시 올리기")
    if bad:
        print(f"점검 실패: {len(bad)}건")
        for b in bad[:30]:
            print("  -", b)
        if len(bad) > 30:
            print(f"  ... 외 {len(bad) - 30}건")
        return 1
    words = sum(len(v) for v in d["VOC"].values())
    print(f"점검 통과: 단어 {words}개 / {len(d['VOC'])}주제")
    return 0


if __name__ == "__main__":
    sys.exit(main())
