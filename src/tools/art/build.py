# data/art/raw 의 그림을 진짜 도트로 줄이고(공용 색은 docs/2026-12-30-pixel-guide.md), 벽·바닥은 코드로 그려 src/sample/art 에 둔다
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R, O, OUT = "data/art/raw/", "data/art/dots/", "src/sample/art/"; os.makedirs(O, exist_ok=True)   # 낱장은 O, 게임에 들어가는 묶음은 OUT
rng = np.random.default_rng(7)
TW, TH, WH = 64, 32, 66   # 바닥 한 칸, 벽 높이
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)

HOLES = {'chair', 'plant', 'table', 'mop', 'wheelchair', 'bed'}   # 다리나 잎 사이로 바탕이 보이는 것
def cut(f):  # 회색 바탕을 테두리에서부터 지운다. 물건은 검은 테두리가 있어 안으로 새지 않는다
    a = np.asarray(Image.open(f).convert("RGB")).astype(float); H, W = a.shape[:2]
    y, x = np.mgrid[0:H, 0:W] / H; X = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    e = np.zeros((H, W), bool); e[:14] = e[-14:] = e[:, :14] = e[:, -14:] = True
    bg = X @ np.linalg.lstsq(X[e], a[e], rcond=None)[0]; d = a - bg
    sat = a.max(-1) - a.min(-1); flat = np.abs(d).max(-1) < 13
    shadow = (sat < 45) & (d.max(-1) < 4) & (a.mean(-1) > 95) & (y > .55)
    lab, _ = nd.label(flat | shadow); ids = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); out = np.isin(lab, ids[ids > 0])
    lab, n = nd.label(nd.binary_opening(np.abs(d).max(-1) < 7, iterations=2) & ~out)   # 다리 사이처럼 막힌 구멍
    for i in range(1, n + 1):
        if (lab == i).sum() > 60: out |= nd.binary_dilation(lab == i, iterations=2) & (np.abs(d).max(-1) < 20)
    if os.path.basename(f).split('_')[0] in HOLES:
        lab, n = nd.label((np.abs(d).max(-1) < 24) & (sat < 22) & ~out); s = nd.sum(lab > 0, lab, range(1, n + 1)); out |= np.isin(lab, [i + 1 for i in range(n) if s[i] > 25]) & (os.path.basename(f)[:3] != 'bed')
    if os.path.basename(f).startswith('mech'): r_ = np.where(~out)[0].max(); out |= (y * H > r_ - 34) & (sat < 70) & (a.mean(-1) > 75)   # 발밑에 붙은 그림자
    m = nd.binary_opening(~out, iterations=2); lab, n = nd.label(m); s = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if s[i] > 250])
    r, c = np.where(m.any(1))[0], np.where(m.any(0))[0]; sl = np.s_[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
    return a[sl], m[sl]

BAN = dict(woman=('나무', '주황'), womanb=('나무', '주황'), boy=('주황',), sewing=('빨강',), momb=('먹',))   # 섞이면 얼룩이 되는 줄은 못 쓰게 한다
# 이름: (번호, 높이 또는 (너비,높이), 벽 방향)  벽 방향 r = 오른쪽 뒷벽, l = 왼쪽 뒷벽, R/L = 문처럼 앞을 보는 벽
P = dict(bed=(2, 72), skeleton=(1, 62), cabinet=(1, 66), iv=(2, 58), wheelchair=(2, 46), drawer=(1, 34), chest=(2, 58), jars=(1, 34), table=(2, 32), tv=(1, 54), sewing=(1, 50), cushion=(1, 27),
         desk=(1, 62), chair=(1, 42), sofa=(2, 62), vending=(1, 76), lockers=(1, 66), plant=(1, 52), water=(2, 60), shelf=(2, 62), boxes=(2, 50), stairs=(2, 66), lamp=(1, 78), mop=(1, 48))
F = dict(mirror=(2, (30, 38), "r"), window=(2, (32, 32), "l"), eyechart=(1, (17, 24), "r"), clock=(1, (17, 34), "l"), photos=(2, (46, 17), "r"), calendar=(2, (18, 18), "l"), xray=(1, (26, 28), "l"),
         poster1=(1, (21, 30), "l"), board=(2, (40, 30), "r"), sign=(2, (15, 30), "r"), fan=(2, (28, 20), "r"), pipes=(2, (36, 34), "l"), door=(2, (31, 54), "l"), door2=(2, (31, 54), "l"))
C = dict(clerk=(1, 1, 55), mech=(1, 2, 56), ghost=(1, 2, 56), boy=(2, 2, 54), girl=(1, 2, 53), tall=(2, 1, 57), gran=(1, 1, 52), dad=(1, 2, 57), kid=(1, 1, 45), mom=(2, 1, 55), man=(2, 2, 57), woman=(1, 2, 55))
src = {k: (cut(f"{R}{k}_{v[0]}.png"), v[1], v[2] if len(v) > 2 else "") for k, v in {**P, **F}.items()}
for k, (a, b, h) in C.items(): src[k] = (cut(f"{R}{k}_{a}.png"), h, ""); src[k + "b"] = (cut(f"{R}{k}b_{b}.png"), h, "")

# ---- 공용 색: 눈에 보이는 차이(OKLab)로 묶는다. 사람은 두 배로 쳐서 살색·머리색을 지킨다
NSPR, NBG = 16, 16   # 그림 하나의 색, 바닥·벽 색(가게와 테마 방마다)
def lab_(c):
    c = np.asarray(c, float) / 255; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    l = np.cbrt(c @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .6300]]))
    return l @ np.array([[.2105, 1.9780, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]]) * [1, 1.6, 1.6]   # 색상 차이를 밝기 차이보다 크게 본다
def near(c, pal):
    u, k = np.unique(np.asarray(c).reshape(-1, 3).round().astype(np.uint8) @ np.array([65536, 256, 1]), return_inverse=True); L = lab_(pal)   # 같은 색은 한 번만 잰다
    return np.concatenate([((x[:, None] - L) ** 2).sum(-1).argmin(1) for x in np.array_split(lab_(np.stack([u >> 16, u >> 8 & 255, u & 255], 1)), len(u) // 60000 + 1)])[k.ravel()]
def group(c, n):
    c = np.concatenate(c) if isinstance(c, list) else c; L = lab_(c); cen = [L[0]]   # 멀리 떨어진 색부터 씨앗으로 잡아 드문 색(빨강, 노랑)도 남긴다
    d = ((L - cen[0]) ** 2).sum(1)
    for _ in range(n - 1): cen.append(L[(d * rng.random(len(d)) ** .3).argmax()]); d = np.minimum(d, ((L - cen[-1]) ** 2).sum(1))
    cen = np.array(cen)
    for _ in range(14):
        k = np.concatenate([((x[:, None] - cen) ** 2).sum(-1).argmin(1) for x in np.array_split(L, 8)]); cen = np.array([L[k == q].mean(0) if (k == q).any() else cen[q] for q in range(n)])
    return np.array([np.median(c[k == q], 0) if (k == q).any() else c[0] for q in range(n)]).round()
# 어두운 색 → 밝은 색 순서. 같은 재료는 같은 줄 안에서 명암을 준다. 처음 색이 테두리 색
RAMP = dict(먹="17111f 29272f 454450", 회색="3d3e52 5f6276 8b90a2 bac0cb e3e7ee ffffff", 살="b9705a e8a07c ffcfa8 ffe6cf", 나무="3a1f1a 5e3322 86502e b07340 d39b5c efc68c f8ecd0",
            노랑="75560a a57a0c d0a016 ffd11f fff17d", 주황="7a2d12 b0440f e86a14 ff9b32", 빨강="6a1022 a61c2a df2c32 ff6b5e", 분홍="7a3350 b05a72 e08d9a ffc2c4", 보라="43295f 6e4692 a277c6",
            파랑="1a2350 1e3d96 1d6ccc 56a6ef", 청록="0d4756 0b7078 16989c 4be0ef", 민트="3a766f 61a896 8fdac0 c6f2dd", 초록="123a26 1d6435 309549 7fc55e")
pal = np.array([hx(c) for r in RAMP.values() for c in r.split()]); lum = pal @ [.3, .59, .11]
meta = {}
N4 = ((0, 1), (0, -1), (1, 0), (-1, 0)); N8 = N4 + ((1, 1), (1, -1), (-1, 1), (-1, -1))
def at(o, dy, dx, fill=-1):  # 이웃 칸
    q = np.pad(o, 1, constant_values=fill); return q[1 + dy:q.shape[0] - 1 + dy, 1 + dx:q.shape[1] - 1 + dx]
def dots(a, m, size, face=False, ban=()):
    H, W = m.shape; w, h = size if isinstance(size, tuple) else (max(1, round(W * size / H)), size)
    ok = np.array([i for i, n in enumerate(n for n, r in RAMP.items() for _ in r.split()) if n not in ban]); idx = ok[near(a, pal[ok])].reshape(H, W); ys, xs = np.arange(H) * h // H, np.arange(W) * w // W; cell = ys[:, None] * w + xs[None]
    # 그림 하나는 16색까지
    use = np.bincount(idx[m], minlength=len(pal)).astype(float); mp = np.arange(len(pal)); LP = lab_(pal); live = list(np.where(use > 0)[0])
    while len(live) > NSPR:   # 적게 쓰고 비슷한 색이 있는 것부터 합친다
        D = ((LP[live][:, None] - LP[live]) ** 2).sum(-1) + np.eye(len(live)) * 9; q = (use[live] * D.min(1)).argmin(); t = live[D[q].argmin()]; use[t] += use[live[q]]; mp[mp == live[q]] = t; live.pop(q)
    idx = mp[idx]
    cnt = np.zeros((h * w, len(pal))); np.add.at(cnt, (cell[m], idx[m]), 1); area = np.bincount(cell.ravel(), minlength=h * w)   # 칸마다 가장 많은 색(가운데 한 점만 고르면 선이 끊긴다)
    # 먼저 재료(줄)를 정하고 그 안에서 명암을 고른다. 명암이 갈려 작은 리본 같은 것이 지는 일을 막는다
    line = np.array([i for i, q in enumerate(RAMP.values()) for _ in q.split()]); vote = np.stack([(cnt * (line == i)).sum(1) for i in range(len(RAMP))], 1)[:, line] * np.where(line == 0, 1.2, 1)
    o = np.where((cnt.sum(1) / area > .45), (cnt * (vote == vote.max(1, keepdims=True))).argmax(1), -1).reshape(h, w)
    o[(o >= 0) & (sum((at(o, *d) >= 0).astype(int) for d in N8) <= 1)] = -1   # 떨어진 점, 튀어나온 한 칸
    # 홀로 떠 있는 점을 이웃 색으로 합친다. 얼굴의 눈과 반짝임은 둔다
    fc = np.zeros_like(o, bool)
    if face: fc[int(h * .22):int(h * .62)] = True
    for _ in range(2):
        nb = np.stack([at(o, *d) for d in N8]); lone = (o >= 0) & ((nb == o).sum(0) == 0) & ~fc
        for y, x in np.argwhere(lone): v = nb[:, y, x]; v = v[v >= 0]; o[y, x] = np.bincount(v).argmax() if len(v) else o[y, x]
    edge = (o >= 0) & np.any([at(o, *d) < 0 for d in N4], 0)
    # 두꺼워진 테두리: 바깥선 바로 안쪽의 검은 칸은 더 안쪽 색으로 바꿔 선을 한 칸으로 만든다
    dark = (o >= 0) & (lum[o] < 34); body = (o >= 0) & ~dark
    if body.sum() > .3 * (o >= 0).sum():
        thick = dark & ~edge & np.any([at(edge, *d, False) for d in N4], 0) & ~fc
        for y, x in np.argwhere(thick):
            v = [o[y + dy, x + dx] for dy, dx in N8 if 0 <= y + dy < h and 0 <= x + dx < w and body[y + dy, x + dx] and not edge[y + dy, x + dx]]
            if len(v) >= 3: o[y, x] = np.bincount(v).argmax()
    o[edge] = 0
    # 계단 모서리의 ㄱ자 칸을 빼서 선이 한 칸으로 이어지게 한다
    for dy, dx in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        cor = (o == 0) & (at(o, dy, 0) == 0) & (at(o, 0, dx) == 0) & (at(o, -dy, 0) < 0) & (at(o, 0, -dx) < 0) & (at(o, dy, dx) > 0) & (at(o, -dy, dx) < 0) & (at(o, dy, -dx) < 0); o[cor] = -1
    lb, n = nd.label(o >= 0, np.ones((3, 3))); sz = nd.sum(o >= 0, lb, range(1, n + 1)); o[np.isin(lb, [i + 1 for i in range(n) if sz[i] < 6])] = -1
    return np.dstack([pal[o], np.where(o >= 0, 255, 0)]).astype(np.uint8)
def chart():  # 시력 검사표: 작아서 뽑은 그림이 뭉개지므로 직접 찍는다
    o = np.zeros((25, 17, 4), np.uint8); o[:] = [*hx("f8ecd0").astype(int), 255]; o[[0, -1]] = o[:, [0, -1]] = [27, 20, 40, 255]; k = [27, 20, 40, 255]
    for y, x in ((3, 6),): o[y:y + 5, x] = o[y:y + 5:2, x:x + 5] = k
    for x in (3, 7, 11): o[10:13, x] = o[10:13:2, x:x + 3] = k
    for x in range(3, 14, 3): o[15:17, x:x + 2] = k
    o[16, 3:14:3] = [*hx("f8ecd0").astype(int), 255]; o[19, 3:14:2] = k; o[22, 3:14:2] = [*hx("df2c32").astype(int), 255]
    return o
def shear(s, d):
    h, w = s.shape[:2]; o = np.zeros((h + w // 2 + 1, w, 4), np.uint8)
    for i in range(w): k = i // 2 if d == "r" else (w - 1 - i) // 2; o[k:k + h, i] = s[:, i]
    return o
for k, ((a, m), size, d) in src.items():
    o = chart() if k == 'eyechart' else dots(a, m, size, k in C or k[:-1] in C, BAN.get(k, ()))
    if d: o = shear(o, d)
    Image.fromarray(o, "RGBA").save(O + k + ".png"); meta[k] = o.shape[1::-1]

# ---- 바닥과 벽
N = 8; OX, OY = N * 32 + 24, WH + 46; W, H = N * 64 + 48, OY + N * 32 + 60
bg = np.zeros((H, W, 4)); B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
yy, xx = np.mgrid[0:H, 0:W]; u = ((xx + .5 - OX) / 32 + (yy + .5 - OY) / 16) / 2; v = ((yy + .5 - OY) / 16 - (xx + .5 - OX) / 32) / 2   # 화면 → 칸
A = dict(x0=0, y0=0, x1=4, y1=3); B = dict(x0=0, y0=5, x1=3, y1=8)
inr = lambda u, v, r: (u >= r["x0"]) & (u < r["x1"]) & (v >= r["y0"]) & (v < r["y1"])
noise = rng.random((H, W))
def put(mask, col): bg[mask, :3] = col[mask] if getattr(col, "ndim", 1) == 3 else col; bg[mask, 3] = 255
fl = (u >= 0) & (u < N) & (v >= 0) & (v < N); a, b = inr(u, v, A), inr(u, v, B)
fu, fv = u % 1, v % 1
c = np.zeros((H, W, 3))
# 가게: 남색 돌바닥, 칸마다 네 조각
q = (np.floor(u * 2) * 7 + np.floor(v * 2) * 13).astype(int) % 5; pal5 = np.array([hx(s) for s in ("6f76ac", "6a70a5", "757cb3", "6c73a8", "727ab0")]); c = pal5[q]
g = ((u * 2) % 1 < .07) | ((v * 2) % 1 < .07); c = np.where(g[..., None], hx("50558a"), c); hi = (((u * 2) % 1 < .14) | ((v * 2) % 1 < .14)) & ~g; c = np.where(hi[..., None], c + 14, c)
c = np.where((noise < .012)[..., None], c - 14, c)
# 폐병원: 낡은 타일
k = ((np.floor(u * 2) + np.floor(v * 2)) % 2)[..., None]; h1 = np.where(k > 0, hx("b9d2c2"), hx("7fae9f")); g = ((u * 2) % 1 < .07) | ((v * 2) % 1 < .07); h1 = np.where(g[..., None], hx("5f8a80"), h1)
st = nd.gaussian_filter(rng.random((H, W)), 5); st = (st - st.mean()) / st.std(); h1 = np.where(((st > 1.1) & ((xx + yy) % 2 == 0))[..., None], h1 * .82, h1); h1 = np.where((noise < .01)[..., None], hx("6d7f68"), h1)
c = np.where(a[..., None], h1, c)
# 할머니 댁: 노란 장판
e = hx("d9a24a"); h2 = np.where((np.floor(u) + np.floor(v))[..., None] % 2 > 0, hx("dba650"), e); g = (fu < .035) | (fv < .035); h2 = np.where(g[..., None], hx("b27c33"), h2)
gr = ((np.floor(v * 14) * 5 + np.floor(u * 3 + np.floor(v * 14) * .37) * 11) % 9 == 0) & ~g; h2 = np.where(gr[..., None], hx("cc9440"), h2); c = np.where(b[..., None], h2, c)
rug = (((u - 1.75) / .98) ** 2 + ((v - 6.65) / .98) ** 2); c = np.where((rug < 1)[..., None], hx("a03a4c"), c); c = np.where(((rug < .84) & (rug > .7))[..., None], hx("e9c46a"), c); c = np.where(((rug < .5) & ((np.floor(u * 8) + np.floor(v * 8)) % 2 == 0))[..., None], hx("b84a58"), c)
for du, dv, col in ((4, 1, "c9463f"), (3, 6, "c9463f")):   # 문 앞 발판
    m = (u > du + .12) & (u < du + .72) & (v > dv + .1) & (v < dv + .9); c = np.where(m[..., None], hx(col), c); m2 = m & ((u < du + .18) | (u > du + .66) | (v < dv + .16) | (v > dv + .84)); c = np.where(m2[..., None], hx("8a2a35"), c)
put(fl, c)
# 벽 밑 그늘
for m in (fl & (v < .22) , fl & (u < .22), fl & b & (v < 5.22), fl & (u >= 4) & (u < 4.1) & (v < 3), fl & (v >= 3) & (v < 3.1) & (u < 4), fl & (u >= 3) & (u < 3.1) & (v >= 5)): bg[m, :3] *= .72

def wall(axis, at, s0, s1, tex, h=WH, side=1.0):  # axis x: v=at 벽(오른쪽 뒷벽), y: u=at 벽(왼쪽 뒷벽)
    for i in range(int((s1 - s0) * 32)):
        t = s0 + (i + .5) / 32
        X = int(OX + (t * 32 - at * 32 if axis == "x" else at * 32 - t * 32)); X -= axis == "y" and 0
        Y = OY + (t + at) * 16
        for z in range(h): y = int(Y) - z; bg[y, X, :3] = np.clip(tex(t, z, i) * side, 0, 255); bg[y, X, 3] = 255; reg[y, X] = REG[tex.__name__]
        cap(X, int(Y) - h, tex, side)
REG = dict(brick=0, hosp=1, gran=2); reg = np.where(a, 1, np.where(b, 2, 0))   # 색을 따로 쓰는 구역
CAP = [hx("f4dfb0"), hx("8d7fa8")]
def cap(X, y, tex, side):
    for j in range(4): reg[y - j, X] = REG[tex.__name__]; bg[y - j, X, :3] = (CAPC * (1.12 if j == 3 else .92 if j else .7)).clip(0, 255); bg[y - j, X, 3] = 255
def brick(t, z, i):
    if z < 7: return hx("2a2646") * (1.35 if z == 6 else 1)
    r = z // 7; j = (i + (r % 2) * 7) % 14; q = hx("6f68a8")
    if z % 7 == 0 or j == 0: return hx("514b86")
    n = (int((i + (r % 2) * 7) // 14 + t // 99) * 31 + r * 17) % 7; q = q + (n - 3) * 3.2
    return q + (13 if z % 7 == 6 else 0)
def hosp(t, z, i):
    if z < 4: return hx("4f7a72")
    if z < 30:
        if z == 29: return hx("d8efe0")
        if z % 9 == 4 or i % 9 == 0: return hx("5f9488")
        return hx("86bfae") + (12 if z % 9 == 3 else 0) - (14 if (i // 9 * 7 + z // 9 * 5) % 11 == 0 else 0)
    if z == 30: return hx("4f7a72")
    q = hx("d9d6bd"); s = np.sin(i * .35) + np.sin(i * .13 + 2) + np.sin(i * .9)
    if z > 60 + s * 3.4 - 3: q = q - 34
    elif z > 56 + s * 3.4 - 3 and (i + z) % 2 == 0: q = q - 24
    return q
def gran(t, z, i):
    if z < 5: return hx("7a4526") * (1.25 if z == 4 else 1)
    if z > 60: return hx("8a5230") * (1.2 if z == 61 else 1)
    q = hx("f0dcae"); x, y = i % 12, (z + (i // 12 % 2) * 6) % 12
    if (x, y) in ((5, 6), (7, 6), (6, 5), (6, 7)): return hx("dd8a86")
    if (x, y) == (6, 6): return hx("f7f0d8")
    if (x, y) in ((8, 4), (4, 4), (6, 3)): return hx("9db07c")
    return q - (7 if i % 12 == 0 else 0)
CAPC = hx("8d84bd")
wall("x", 0, 4, 8, brick, side=1.0); wall("y", 0, 3, 5, brick, side=.84)
CAPC = hx("cfe3d3"); wall("x", 0, 0, 4, hosp); wall("y", 0, 0, 3, hosp, side=.84)
CAPC = hx("a8683c"); wall("y", 0, 5, 8, gran, side=.86); wall("x", 5, 0, 3, gran)
back = bg.copy()

# ---- 불빛: 네 단계로 끊고 점을 섞어 번지게 한다
lamps = [(6.6, 3.9, 3.4, 1.0), (1.6, 6.5, 2.5, 1.1), (2, 1.4, 2.6, .8), (4.6, 6.0, 2.6, .85), (.7, 4, 1.6, .7)]
L = np.zeros((H, W))
for lu, lv, r, p in lamps:
    X, Y = OX + (lu - lv) * 32, OY + (lu + lv) * 16 - 14; L = np.maximum(L, p * np.clip(1.25 - np.sqrt(((xx - X) / 45) ** 2 + ((yy - Y) / 34) ** 2) / r, 0, 1))
q = np.floor(np.clip(L, 0, 1) * 5 + B4[yy % 4, xx % 4]) / 5
mul = hx("aaa4dc") / 255 * (1 - q[..., None]) + np.array([1.22, 1.08, .86]) * q[..., None]
bg[..., :3] = np.clip(bg[..., :3] * mul, 0, 255)

# 앞쪽 바닥 두께
for i in range(N * 32):
    for sx, X in ((1, OX - N * 32 + i), (.72, OX + N * 32 - 1 - i)):
        Y = OY + N * 16 + i // 2
        for z in range(22):
            r = z // 7; m = z % 7 == 0 or (i + r % 2 * 8) % 16 == 0; bg[Y + z, X, :3] = (hx("7a73ad") if z < 2 else hx("2c2850") if m else hx("3d3868")) * sx; bg[Y + z, X, 3] = 255
HEX = lambda P: ["%02x%02x%02x" % tuple(int(v) for v in c) for c in P]; used_bg = {}
for i, nm in enumerate(("가게", "폐병원", "할머니 댁")):
    on = (bg[..., 3] > 0) & (reg == i); flat = bg[..., :3][on]; bp = group(flat[rng.integers(0, len(flat), 20000)], NBG); bg[on, :3] = bp[near(flat, bp)]; used_bg[nm] = HEX(sorted(bp.tolist(), key=sum))
Image.fromarray(bg.astype(np.uint8), "RGBA").save(O + "bg.png")
open("data/art/palette.json", "w", encoding="utf-8").write(json.dumps(dict(sprite=RAMP, back=used_bg), ensure_ascii=False))

# ---- 앞쪽 낮은 벽: 사람 앞에 와야 하므로 한 칸씩 따로 둔다
def low(name, axis, col, h=13):
    c0 = hx(col); o = np.zeros((h + 16 + 6, 32, 4))
    for i in range(32):
        k = i // 2 if axis == "x" else (31 - i) // 2; f = 1 if axis == "x" else .8
        for z in range(h): o[k + 5 + z, i] = [*np.clip(c0 * f * (.7 if z > h - 3 else 1.08 if i % 16 == 1 else .86 if i % 16 == 0 else 1), 0, 255), 255]
        for z in range(5): o[k + z, i] = [*np.clip(c0 * (1.38 if z in (0, 1, 2, 3) else 1.1), 0, 255), 255]
        o[k, i, :3] = c0 * .45; o[k + h + 4, i, :3] = c0 * .4
    q = o[..., 3] > 0; o[q, :3] = pal[near(o[..., :3][q], pal)]; Image.fromarray(o.astype(np.uint8), "RGBA").save(O + name + ".png"); meta[name] = o.shape[1::-1]
low("lowAx", "x", "8fb8a8"); low("lowAy", "y", "8fb8a8"); low("lowBx", "x", "a8683c"); low("lowBy", "y", "a8683c")
# ---- 그림 한 장에 모으고 자리를 json 으로 남긴다
ks = sorted(meta, key=lambda k: -meta[k][1]); x = y = hh = 0; pos = {}
for k in ks:
    w, h = meta[k]
    if x + w > 512: x, y, hh = 0, y + hh + 1, 0
    pos[k] = [int(v) for v in (x, y, w, h)]; x += w + 1; hh = max(hh, h)
A_ = Image.new("RGBA", (512, y + hh))
for k, (x, y, w, h) in pos.items(): A_.paste(Image.open(O + k + ".png"), (x, y))
A_.save(OUT + "atlas.png", optimize=True); Image.open(O + "bg.png").save(OUT + "bg.png", optimize=True)
json.dump(dict(frames=pos, bg=[W, H], ox=OX, oy=OY), open(OUT + "atlas.json", "w"))
def stat(d):  # 색 수와 홀로 떠 있는 점의 수 (바닥 제외)
    cs, lone = set(), 0
    for k in pos:
        a = np.asarray(Image.open(d + k + ".png")).astype(int); c = np.where(a[..., 3] > 0, a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2], -1); cs |= set(np.unique(c[c >= 0]))
        lone += int(((c >= 0) & (np.sum([at(c, *q, -2) == c for q in N8], 0) == 0)).sum())
    b = np.asarray(Image.open(d + "bg.png")); return len(cs), lone, len(np.unique(b[b[..., 3] > 0][:, :3], axis=0))
import sys
for d in [O] + sys.argv[1:]: print(d, "가구·사람 색 %d, 홀로 뜬 점 %d, 바닥·벽 색 %d" % stat(d))
