# data/art/raw 의 그림을 진짜 도트로 줄이고(공용 색은 docs/2026-12-30-pixel-guide.md), 벽·바닥은 코드로 그려 src/public/art 에 둔다
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R, O, OUT = "data/art/raw/", "data/art/dots/", "src/public/art/"; os.makedirs(O, exist_ok=True); os.makedirs(OUT, exist_ok=True)   # 낱장은 O, 게임에 들어가는 묶음은 OUT
rng = np.random.default_rng(7)
TW, TH, WH = 64, 32, 66   # 바닥 한 칸, 벽 높이
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)

HOLES = {'chair', 'plant', 'mop', 'bed', 'schooldesk', 'd'}   # 다리나 잎 사이로 바탕이 보이는 것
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
    if os.path.basename(f).startswith(('mech', 'schooldesk', 'photozone')): r_ = np.where(~out)[0].max(); out |= (y * H > r_ - 34) & (sat < 70) & (a.mean(-1) > 75)   # 발밑에 붙은 그림자
    m = nd.binary_opening(~out, iterations=2); lab, n = nd.label(m); s = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if s[i] > 250])
    r, c = np.where(m.any(1))[0], np.where(m.any(0))[0]; sl = np.s_[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
    return a[sl], m[sl]

BAN = dict(artist=('초록', '민트', '청록'), artistb=('초록', '민트', '청록'), woman=('나무', '주황'), womanb=('나무', '주황'), boy=('주황',), sewing=('빨강',), momb=('먹',))   # 섞이면 얼룩이 되는 줄은 못 쓰게 한다
# 이름: (번호, 높이 또는 (너비,높이), 벽 방향)  벽 방향 r = 오른쪽 뒷벽, l = 왼쪽 뒷벽, R/L = 문처럼 앞을 보는 벽
P = dict(bed=(2, 66), skeleton=(1, 56), cabinet=(1, 62), drawer=(1, 32), chest=(2, 54), jars=(1, 32), tv=(1, 50), desk=(1, 62), chair=(1, 42), sofa=(2, 58), vending=(1, 74), lockers=(1, 64), plant=(1, 48), stairs=(2, 64), boxes=(2, 48), mop=(1, 44),
         d_num=(1, 44), d_letter=(1, 40), d_key=(1, 27), d_frames=(1, 56), d_phone=(1, 44), d_knot=(1, 46), d_pull=(1, 56), d_mirror=(1, 60), d_map=(1, 38), d_scale=(1, 46), d_block=(1, 38),
         bookshelf=(1, 68), schooldesk=(2, 42), podium=(1, 52), safe=(2, 46), gold=(1, 38), cannon=(2, 42), wheel=(2, 50), treasure=(1, 46), toilet=(2, 104), photozone=(1, 62), tools=(2, 68),
         massage=(2, 50), boardgame=(1, 40), trophy=(1, 56), i_drink=(1, 40), i_box=(1, 40), i_paint=(1, 42), i_flyer=(1, 32))
F = dict(window=(2, (30, 30)), xray=(1, (24, 26)), clock=(1, (17, 34)), photos=(2, (44, 17)), fan=(2, (28, 20)), board=(2, (40, 30)), sign=(2, (15, 30)), pipes=(2, (36, 34)), evidence=(1, (30, 30)), blinds=(1, (28, 30)), blackboard=(1, (54, 34)), sclock=(2, (17, 17)),
         vaultdial=(1, (32, 32)), cctv=(2, (32, 26)), porthole=(2, (26, 26)), flag=(1, (32, 30)), eyechart=(1, (17, 25)), door=(2, (31, 54)), door2=(2, (31, 54)), doorwood=(1, (31, 54)), doorschool=(1, (31, 54)), doorbank=(1, (31, 50)), doorship=(1, (31, 54)))
C = dict(clerk=(1, 1, 55), mech=(1, 2, 56), ghost=(1, 2, 56), boy=(2, 2, 54), girl=(1, 2, 53), tall=(2, 1, 57), gran=(1, 1, 52), dad=(1, 2, 57), kid=(1, 1, 45), mom=(2, 1, 55), man=(2, 2, 57), woman=(1, 2, 55),
         artist=(1, 1, 55), genius=(1, 1, 58), host=(1, 1, 57), uncle=(1, 1, 58), hood=(1, 1, 55), aunt=(1, 1, 54), twin=(1, 1, 45), jock=(1, 1, 55),
         oops=(2, 2, 55), scary=(1, 1, 55), eng=(1, 1, 56), actor=(1, 1, 55), writer=(1, 2, 57), maker=(1, 2, 53), master=(1, 1, 59))
FACE = dict(merchant=(1, 56), j_note=(1, 55), j_fear=(1, 55), j_key=(1, 55), j_old=(1, 56))   # 말할 때만 나오는 사람: 앞모습만
src = {k: (cut(f"{R}{k}_{v[0]}.png"), v[1], "rl" if k in F else "") for k, v in {**P, **F}.items()}   # 벽 물건은 두 벽 모양을 다 만든다
for k, (a, h) in FACE.items(): src[k] = (cut(f"{R}{k}_{a}.png"), h, "")
for k, (a, b, h) in C.items(): src[k] = (cut(f"{R}{k}_{a}.png"), h, ""); src[k + "b"] = (cut(f"{R}{k}b_{b}.png"), h, "")
for k in ("artist", "artistb"):   # 크림색 앞치마가 살색으로 뭉쳐 맨살처럼 보여서 하늘색으로 바꾼다
    a = src[k][0][0]; low_ = np.arange(a.shape[0])[:, None] > a.shape[0] * .5; q = low_ & (a[..., 0] - a[..., 1] < 34) & (a[..., 1] - a[..., 2] > 9) & (a.min(-1) > 110); a[q] = a[q].mean(-1, keepdims=True) * np.array([.42, .76, 1.08])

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
    o = chart() if k == 'eyechart' else dots(a, m, size, k in C or k in FACE or k[:-1] in C, BAN.get(k, ()))
    for q in d or " ":
        w_ = shear(o, q) if d else o; nm = k + "_" + q if d else k; Image.fromarray(w_, "RGBA").save(O + nm + ".png"); meta[nm] = w_.shape[1::-1]

# ---- 바닥과 벽
N = 8; OX, OY = N * 32 + 24, WH + 46; W, H = N * 64 + 48, OY + N * 32 + 60
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
yy, xx = np.mgrid[0:H, 0:W]; u = ((xx + .5 - OX) / 32 + (yy + .5 - OY) / 16) / 2; v = ((yy + .5 - OY) / 16 - (xx + .5 - OX) / 32) / 2   # 화면 → 칸
noise = rng.random((H, W)); st = nd.gaussian_filter(rng.random((H, W)), 5); st = (st - st.mean()) / st.std()
def pick(cond, a, b): return np.where(cond[..., None], a, b)
def grid(n, t): return ((u * n) % 1 < t) | ((v * n) % 1 < t)
def f_lobby():
    q = (np.floor(u * 2) * 7 + np.floor(v * 2) * 13).astype(int) % 5; c = np.array([hx(s) for s in ("6f76ac", "6a70a5", "757cb3", "6c73a8", "727ab0")])[q]
    g = grid(2, .07); c = pick(g, hx("50558a"), c); c = pick(grid(2, .14) & ~g, c + 14, c); return pick(noise < .012, c - 14, c)
def f_hos():
    k = (np.floor(u * 2) + np.floor(v * 2)) % 2 > 0; c = pick(k, hx("b9d2c2"), hx("7fae9f")); c = pick(grid(2, .07), hx("5f8a80"), c)
    return pick((st > 1.1) & ((xx + yy) % 2 == 0), c * .82, c)
def f_gra():
    c = pick((np.floor(u) + np.floor(v)) % 2 > 0, hx("dba650"), hx("d9a24a")); g = grid(1, .035); c = pick(g, hx("b27c33"), c)
    return pick(((np.floor(v * 14) * 5 + np.floor(u * 3 + np.floor(v * 14) * .37) * 11) % 9 == 0) & ~g, hx("cc9440"), c)
def plank(col, seam, n=4, ln=1.5):   # 마루: v 방향으로 줄, 줄마다 이음매가 어긋난다
    r_ = np.floor(v * n); e = (u + r_ * .53) % ln; t = ((r_ * 7 + np.floor((u + r_ * .53) / ln) * 5) % 5 - 2) * 5
    c = hx(col) + t[..., None]; c = pick(((v * n) % 1 < .13) | (e < .04), hx(seam), c); return pick(((v * n) % 1 > .88), c + 12, c)
def f_det():
    a_, b_ = np.floor(u * 4).astype(int), np.floor(v * 4).astype(int); k = (a_ // 2 + b_ // 2) % 2 == 0; c = pick(k, hx("8c5a34"), hx("7a4a2b")); ln = np.where(k, (u * 4) % 1, (v * 4) % 1); return pick(ln < .14, hx("5a3420"), c)
def f_sch(): return plank("d2a468", "a87a44")
def f_ban():
    k = (np.floor(u) + np.floor(v)) % 2 > 0; c = pick(k, hx("d9dce6"), hx("bcc2d2")); c = pick(np.abs(np.sin(u * 5 + v * 3 + st * 1.2)) < .06, c - 22, c); c = pick(grid(1, .06), hx("c9a344"), c); return c
def f_shi(): return plank("9c6a3c", "5e3a20", 5, 1.2)
def brick(t, z, i):
    if z < 7: return hx("2a2646") * (1.35 if z == 6 else 1)
    r_ = z // 7; j = (i + (r_ % 2) * 7) % 14
    if z % 7 == 0 or j == 0: return hx("514b86")
    n = (int((i + (r_ % 2) * 7) // 14) * 31 + r_ * 17) % 7; return hx("6f68a8") + (n - 3) * 3.2 + (13 if z % 7 == 6 else 0)
def hosp(t, z, i):
    if z < 4: return hx("4f7a72")
    if z < 30: return hx("d8efe0") if z == 29 else hx("5f9488") if z % 9 == 4 or i % 9 == 0 else hx("86bfae") + (12 if z % 9 == 3 else 0) - (14 if (i // 9 * 7 + z // 9 * 5) % 11 == 0 else 0)
    if z == 30: return hx("4f7a72")
    s_ = np.sin(i * .35) + np.sin(i * .13 + 2) + np.sin(i * .9); return hx("d9d6bd") - (34 if z > 57 + s_ * 3.4 else 24 if z > 53 + s_ * 3.4 and (i + z) % 2 == 0 else 0)
def granny(t, z, i):
    if z < 5: return hx("7a4526") * (1.25 if z == 4 else 1)
    if z > 60: return hx("8a5230") * (1.2 if z == 61 else 1)
    x, y = i % 12, (z + (i // 12 % 2) * 6) % 12
    if (x, y) in ((5, 6), (7, 6), (6, 5), (6, 7)): return hx("dd8a86")
    if (x, y) == (6, 6): return hx("f7f0d8")
    if (x, y) in ((8, 4), (4, 4), (6, 3)): return hx("9db07c")
    return hx("f0dcae") - (7 if i % 12 == 0 else 0)
def detw(t, z, i):   # 짙은 초록 벽지와 나무 판벽
    if z < 26: return hx("8a5a34") if z in (25, 24) else hx("4a2a1a") if z < 4 or i % 16 == 0 else hx("7a4c2c") if (i % 16 in (3, 12) and 7 < z < 21) or (z in (7, 21) and 3 <= i % 16 <= 12) else hx("67402a")
    if z == 26: return hx("3c2216")
    k = (i % 8, (z + (i // 8 % 2) * 6) % 12); return hx("5f8a68") if k in ((3, 5), (4, 5), (3, 6), (4, 6), (2, 4), (5, 4), (3, 8), (4, 8)) else hx("3f6650") if i % 8 else hx("385c48")
def schw(t, z, i):
    if z < 4: return hx("6b5236")
    if z < 26: return hx("8fc0a0") - (8 if i % 24 == 0 else 0)
    if z < 28: return hx("5f9478")
    return hx("f3ecd2") - (6 if (i * 7 + z * 13) % 47 == 0 else 0)
def bankw(t, z, i):   # 볼트 박은 쇠판
    x, y = i % 24, z % 22
    if z < 4: return hx("4a5068")
    if x == 0 or y == 0: return hx("626a86")
    if x == 1 or y == 21: return hx("c4cadc")
    if (x in (3, 21)) and (y in (3, 18)): return hx("6c7490")
    return hx("9aa2ba") + (8 if (x + y) % 24 < 5 else 0)
def shipw(t, z, i):
    if z > 58: return hx("6b4022") * (1.2 if z == 59 else 1)
    if i % 40 < 5: return hx("6b4022") * (1.25 if i % 40 == 1 else 1)
    if z % 10 == 0: return hx("55301a")
    return hx("a06c3e") + ((z // 10 * 3 + i // 40) % 3 - 1) * 9 + (10 if z % 10 == 9 else 0) - (14 if (i * 5 + z * 11) % 61 == 0 else 0)
# 테마: (바닥, 벽, 벽 윗면 색, 낮은 벽 색, 왼쪽 뒷벽 물건, 오른쪽 뒷벽 물건)  물건은 (그림, 벽을 따라 자리, 높이)
ROOM = dict(det=(f_det, detw, "8a5a34", "7a4c2c", [("blinds", .4, 30)], [("evidence", 1.6, 30)]), sch=(f_sch, schw, "e8dcb4", "8fc0a0", [("sclock", .5, 40)], [("blackboard", .8, 26)]),
            gra=(f_gra, granny, "a8683c", "a8683c", [("clock", .6, 24)], [("photos", 1.1, 40)]), ban=(f_ban, bankw, "d4d8e6", "8a92ac", [("cctv", .5, 32)], [("vaultdial", 1.7, 26)]),
            hos=(f_hos, hosp, "cfe3d3", "8fb8a8", [("window", .4, 28)], [("xray", 1.8, 29)]), shi=(f_shi, shipw, "b98450", "8a5a34", [("porthole", .5, 28)], [("flag", 1.5, 28)]))
bg = np.zeros((H, W, 4))
def put(mask, col): bg[mask, :3] = col[mask]; bg[mask, 3] = 255
def wall(axis, at_, s0, s1, tex, cap, side=1.0):  # x: v=at_ 벽(오른쪽 뒷벽), y: u=at_ 벽(왼쪽 뒷벽)
    for i in range(int((s1 - s0) * 32)):
        t = s0 + (i + .5) / 32; X = int(OX + (t - at_) * 32 if axis == "x" else OX + (at_ - t) * 32); Y = int(OY + (t + at_) * 16)
        for z in range(WH): bg[Y - z, X, :3] = np.clip(tex(t, z, i) * side, 0, 255); bg[Y - z, X, 3] = 255
        for j in range(4): bg[Y - WH - j, X, :3] = (hx(cap) * (1.12 if j == 3 else .92 if j else .7)).clip(0, 255); bg[Y - WH - j, X, 3] = 255
def light(lamps, amb):  # 네댓 단계로 끊고 점을 섞어 번지게 한다
    L = np.zeros((H, W))
    for lu, lv, r_, p in lamps: X, Y = OX + (lu - lv) * 32, OY + (lu + lv) * 16 - 14; L = np.maximum(L, p * np.clip(1.25 - np.sqrt(((xx - X) / 45) ** 2 + ((yy - Y) / 34) ** 2) / r_, 0, 1))
    q = np.floor(np.clip(L, 0, 1) * 5 + B4[yy % 4, xx % 4]) / 5; bg[..., :3] = np.clip(bg[..., :3] * (hx(amb) / 255 * (1 - q[..., None]) + np.array([1.16, 1.08, .92]) * q[..., None]), 0, 255)
def limit(n=NBG):
    on = bg[..., 3] > 0; fl_ = bg[..., :3][on]; bp = group(fl_[rng.integers(0, len(fl_), 16000)], n); bg[on, :3] = bp[near(fl_, bp)]; return bp
def hang(items, axis, at_, s0):
    for k, t, z in items:
        o = np.asarray(Image.open(O + k + ("_r" if axis == "x" else "_l") + ".png")).astype(float); h_, w_ = o.shape[:2]; t = t + s0
        X = round(OX + (t - at_) * 32 if axis == "x" else OX + (at_ - t) * 32 - w_); Y = round(OY + (t + at_) * 16 - z - h_ + w_ / 2); m_ = o[..., 3] > 0; bg[Y:Y + h_, X:X + w_][m_] = o[m_]
def shade(m): bg[m, :3] *= .74
HEX = lambda P_: ["%02x%02x%02x" % tuple(int(x) for x in c) for c in sorted(P_.tolist(), key=sum)]; used_bg = {}
# 가게
fl = (u >= 0) & (u < N) & (v >= 0) & (v < N); put(fl, f_lobby()); wall("x", 0, 0, 8, brick, "8d84bd"); wall("y", 0, 0, 8, brick, "8d84bd", .84); shade(fl & ((v < .2) | (u < .2)))
for x0, y0, x1, y1 in ((.1, 3.12, .9, 3.6), (4.12, 6.1, 4.6, 6.9), (6.1, 4.12, 6.9, 4.6)): pass
light([(4.2, 3.9, 3.6, 1.0), (6.2, 6.3, 3.0, .95), (.8, 4, 1.8, .8), (4, .8, 1.8, .8)], "aaa4dc")
for i in range(N * 32):   # 앞쪽 바닥 두께
    for sx, X in ((1, OX - N * 32 + i), (.72, OX + N * 32 - 1 - i)):
        Y = OY + N * 16 + i // 2
        for z in range(22): r_ = z // 7; bg[Y + z, X, :3] = (hx("7a73ad") if z < 2 else hx("2c2850") if z % 7 == 0 or (i + r_ % 2 * 8) % 16 == 0 else hx("3d3868")) * sx; bg[Y + z, X, 3] = 255
used_bg["가게"] = HEX(limit()); hang([("board", 3.4, 32)], "x", 0, 0); hang([("pipes", 3.3, 26)], "y", 0, 0); hang([("sign", 4.45, 30)], "y", 0, 0)
Image.fromarray(bg.astype(np.uint8), "RGBA").save(O + "bg.png")
# 방: 자리와 크기마다 한 장. 안쪽 벽을 다시 덧그릴 수 있게 벽까지 한 그림에 둔다
place = {}
def crop(nm):
    r_, c_ = np.where((bg[..., 3] > 0).any(1))[0], np.where((bg[..., 3] > 0).any(0))[0]; y, x = r_[0], c_[0]; o = bg[y:r_[-1] + 1, x:c_[-1] + 1]
    Image.fromarray(o.astype(np.uint8), "RGBA").save(O + nm + ".png"); meta[nm] = o.shape[1::-1]; place[nm] = [int(x), int(y)]
LOT = {0: [(0, 0, 3, 3)], 1: [(0, 5, 3, 3), (0, 5, 4, 3)], 2: [(5, 0, 3, 3), (5, 0, 3, 4)]}
for lot, boxes_ in LOT.items():
    for x0, y0, w_, h_ in boxes_:
        inn = (u >= x0) & (u < x0 + w_) & (v >= y0) & (v < y0 + h_); sz = max(w_, h_)
        for th, (ff, tex, cap, lowc, lw, rw) in ROOM.items():
            bg = np.zeros((H, W, 4)); put(inn, ff()); shade(inn & ((v < y0 + .16) | (u < x0 + .16))); wall("x", y0, x0, x0 + w_, tex, cap); wall("y", x0, y0, y0 + h_, tex, cap, .84)
            light([(x0 + w_ * .55, y0 + h_ * .55, 2.9, 1.1)], "c6bede"); p_ = limit(); used_bg.setdefault(th, HEX(p_)); hang(lw, "y", x0, y0 + (h_ - 3) * .6); hang(rw, "x", y0, x0 + (w_ - 3) * .6); crop(f"room_{th}_{lot}_{sz}")
        if sz == 3:   # 빈 자리: 맨바닥에 노란 줄
            bg = np.zeros((H, W, 4)); a_, b_ = u - x0, v - y0; c = np.broadcast_to(hx("6e6a86"), (H, W, 3)); c = pick(st > .8, hx("65617d"), c); c = pick(noise < .02, hx("595572"), c)
            m_ = (np.minimum(np.minimum(a_, 3 - a_), np.minimum(b_, 3 - b_)) < .11) & (np.minimum(np.minimum(a_, 3 - a_), np.minimum(b_, 3 - b_)) > .05); c = pick(m_, pick(((a_ + b_) * 4).astype(int) % 2 == 0, hx("e6b422"), hx("2c2742")), c); put(inn, c); crop(f"empty_{lot}")
# 앞쪽 낮은 벽: 사람 앞에 와야 하므로 한 칸씩 따로 둔다
def low(name, axis, col, h=13):
    c0 = hx(col); o = np.zeros((h + 16 + 6, 32, 4))
    for i in range(32):
        k = i // 2 if axis == "x" else (31 - i) // 2; f = 1 if axis == "x" else .8
        for z in range(h): o[k + 5 + z, i] = [*np.clip(c0 * f * (.7 if z > h - 3 else 1.08 if i % 16 == 1 else .86 if i % 16 == 0 else 1), 0, 255), 255]
        for z in range(5): o[k + z, i] = [*np.clip(c0 * (1.38 if z < 4 else 1.1), 0, 255), 255]
        o[k, i, :3] = c0 * .45; o[k + h + 4, i, :3] = c0 * .4
    q = o[..., 3] > 0; o[q, :3] = pal[near(o[..., :3][q], pal)]; Image.fromarray(o.astype(np.uint8), "RGBA").save(O + name + ".png"); meta[name] = o.shape[1::-1]
for th, q in ROOM.items(): low(f"low_{th}_x", "x", q[3]); low(f"low_{th}_y", "y", q[3])
open("data/art/palette.json", "w", encoding="utf-8").write(json.dumps(dict(sprite=RAMP, back=used_bg), ensure_ascii=False))

# ---- 그림 한 장에 모으고 자리를 json 으로 남긴다
ks = sorted(meta, key=lambda k: -meta[k][1]); x = y = hh = 0; pos = {}
for k in ks:
    w, h = meta[k]
    if x + w > 1024: x, y, hh = 0, y + hh + 1, 0
    pos[k] = [int(v) for v in (x, y, w, h)]; x += w + 1; hh = max(hh, h)
A_ = Image.new("RGBA", (1024, y + hh))
for k, (x, y, w, h) in pos.items(): A_.paste(Image.open(O + k + ".png"), (x, y))
A_.save(OUT + "atlas.png", optimize=True); Image.open(O + "bg.png").save(OUT + "bg.png", optimize=True)
json.dump(dict(frames=pos, rooms=place, bg=[W, H], ox=OX, oy=OY), open(OUT + "atlas.json", "w"))
def stat(d):  # 색 수와 홀로 떠 있는 점의 수 (바닥 제외)
    cs, lone = set(), 0
    for k in [k for k in pos if not k.startswith(('room', 'empty', 'low'))]:
        a = np.asarray(Image.open(d + k + ".png")).astype(int); c = np.where(a[..., 3] > 0, a[..., 0] * 65536 + a[..., 1] * 256 + a[..., 2], -1); cs |= set(np.unique(c[c >= 0]))
        lone += int(((c >= 0) & (np.sum([at(c, *q, -2) == c for q in N8], 0) == 0)).sum())
    b = np.asarray(Image.open(d + "bg.png")); return len(cs), lone, len(np.unique(b[b[..., 3] > 0][:, :3], axis=0))
import sys
for d in [O] + sys.argv[1:]: print(d, "가구·사람 색 %d, 홀로 뜬 점 %d, 바닥·벽 색 %d" % stat(d))
