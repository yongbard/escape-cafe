# src/sample 을 파일 하나로 묶는다(그림·글꼴을 안에 넣음). 더블클릭으로 열린다: results/sample.html
import base64, glob, json, os, re
b = lambda p: base64.b64encode(open(p, "rb").read()).decode()
s = open("src/sample/index.html", encoding="utf-8").read()
s = re.sub(r"url\((fonts/[^)]+)\)", lambda m: f"url(data:font/woff2;base64,{b('src/sample/' + m[1])})", s)
art = {os.path.basename(f)[:-4]: "data:image/png;base64," + b(f) for f in glob.glob("src/sample/art/*.png")}
for x, y in (("await (await fetch('art/atlas.json')).json()", open("src/sample/art/atlas.json").read()), ("load('art/atlas.png'),load('art/bg.png')", "load(ART.atlas),load(ART.bg)"), ('<script type="module">', '<script type="module">const ART=' + json.dumps(art))):
    assert x in s; s = s.replace(x, y)
open("results/sample.html", "w", encoding="utf-8").write(s); print(len(s) // 1024, "KB")
