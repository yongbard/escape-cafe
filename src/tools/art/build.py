# data/art/raw 의 그림을 진짜 도트로 줄이고(색 144개 공용), 벽·바닥은 코드로 그려 src/sample/art 에 둔다
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R, O = "data/art/raw/", "src/sample/art/"; os.makedirs(O, exist_ok=True)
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
    m = nd.binary_opening(~out, iterations=2); lab, n = nd.label(m); s = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if s[i] > 250])
    r, c = np.where(m.any(1))[0], np.where(m.any(0))[0]; sl = np.s_[r[0]:r[-1] + 1, c[0]:c[-1] + 1]
    return a[sl], m[sl]

# 이름: (번호, 높이 또는 (너비,높이), 벽 방향)  벽 방향 r = 오른쪽 뒷벽, l = 왼쪽 뒷벽, R/L = 문처럼 앞을 보는 벽
P = dict(bed=(2, 72), skeleton=(1, 62), cabinet=(1, 66), iv=(2, 58), wheelchair=(2, 46), drawer=(1, 34), chest=(2, 58), jars=(1, 34), table=(2, 32), tv=(1, 54), sewing=(1, 50), cushion=(1, 27),
         desk=(1, 62), chair=(1, 42), sofa=(2, 62), vending=(1, 76), lockers=(1, 66), plant=(1, 52), water=(2, 60), shelf=(2, 62), boxes=(2, 50), stairs=(2, 66), lamp=(1, 78), mop=(1, 48))
F = dict(mirror=(2, (30, 38), "r"), window=(2, (32, 32), "l"), eyechart=(1, (17, 24), "r"), clock=(1, (17, 34), "l"), photos=(2, (46, 17), "r"), calendar=(2, (18, 18), "l"), xray=(1, (26, 28), "l"),
         poster1=(1, (21, 30), "l"), board=(2, (40, 30), "r"), sign=(2, (15, 30), "r"), fan=(2, (28, 20), "r"), pipes=(2, (36, 34), "l"), door=(2, (31, 54), "l"), door2=(2, (31, 54), "l"))
C = dict(clerk=(1, 1, 55), mech=(1, 2, 56), ghost=(1, 2, 56), boy=(2, 2, 54), girl=(1, 2, 53), tall=(2, 1, 57), gran=(1, 1, 52), dad=(1, 2, 57), kid=(1, 1, 45), mom=(2, 1, 55), man=(2, 2, 57), woman=(1, 2, 55))
src = {k: (cut(f"{R}{k}_{v[0]}.png"), v[1], v[2] if len(v) > 2 else "") for k, v in {**P, **F}.items()}
for k, (a, b, h) in C.items(): src[k] = (cut(f"{R}{k}_{a}.png"), h, ""); src[k + "b"] = (cut(f"{R}{k}b_{b}.png"), h, "")

s = [a[m][rng.integers(0, m.sum(), 2500)] for (a, m), _, _ in src.values()]
pal = np.array(Image.fromarray(np.concatenate(s).astype(np.uint8)[None]).quantize(144, Image.Quantize.MEDIANCUT, kmeans=6).getpalette()[:432], float).reshape(-1, 3)
lum = pal @ [.3, .59, .11]
meta = {}
def dots(a, m, size):  # 칸마다 가장 많이 나온 색을 고른다(평균을 내면 흐려진다). 어두운 선은 조금 더 쳐 준다
    H, W = m.shape; w, h = size if isinstance(size, tuple) else (max(1, round(W * size / H)), size)
    idx = ((a[:, :, None] - pal) ** 2 @ np.array([.9, 1.3, .8])).argmin(-1)
    ys, xs = np.arange(H) * h // H, np.arange(W) * w // W; cell = ys[:, None] * w + xs[None]
    cnt = np.zeros((h * w, len(pal))); np.add.at(cnt, (cell[m], idx[m]), 1); area = np.bincount(cell.ravel(), minlength=h * w)
    op = (cnt.sum(1) / area > .45).reshape(h, w); rgb = pal[(cnt * np.where(lum < 45, 1.25, 1)).argmax(1)].reshape(h, w, 3)
    edge = op & ~nd.binary_erosion(op, border_value=0)   # 바깥 테두리는 한 칸 어둡게
    rgb[edge] = np.where((rgb[edge] @ [.3, .59, .11])[:, None] > 60, rgb[edge] * .38 + hx("171228") * .3, rgb[edge])
    return np.dstack([rgb, op * 255]).astype(np.uint8)
def shear(s, d):
    h, w = s.shape[:2]; o = np.zeros((h + w // 2 + 1, w, 4), np.uint8)
    for i in range(w): k = i // 2 if d == "r" else (w - 1 - i) // 2; o[k:k + h, i] = s[:, i]
    return o
for k, ((a, m), size, d) in src.items():
    o = dots(a, m, size)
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
        for z in range(h): y = int(Y) - z; bg[y, X, :3] = np.clip(tex(t, z, i) * side, 0, 255); bg[y, X, 3] = 255
        cap(X, int(Y) - h, tex, side)
CAP = [hx("f4dfb0"), hx("8d7fa8")]
def cap(X, y, tex, side):
    for j in range(4): bg[y - j, X, :3] = (CAPC * (1.12 if j == 3 else .92 if j else .7)).clip(0, 255); bg[y - j, X, 3] = 255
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
Image.fromarray(bg.astype(np.uint8), "RGBA").save(O + "bg.png")

# ---- 앞쪽 낮은 벽: 사람 앞에 와야 하므로 한 칸씩 따로 둔다
def low(name, axis, col, h=13):
    c0 = hx(col); o = np.zeros((h + 16 + 6, 32, 4))
    for i in range(32):
        k = i // 2 if axis == "x" else (31 - i) // 2; f = 1 if axis == "x" else .8
        for z in range(h): o[k + 5 + z, i] = [*np.clip(c0 * f * (.7 if z > h - 3 else 1.08 if i % 16 == 1 else .86 if i % 16 == 0 else 1), 0, 255), 255]
        for z in range(5): o[k + z, i] = [*np.clip(c0 * (1.38 if z in (0, 1, 2, 3) else 1.1), 0, 255), 255]
        o[k, i, :3] = c0 * .45; o[k + h + 4, i, :3] = c0 * .4
    Image.fromarray(o.astype(np.uint8), "RGBA").save(O + name + ".png"); meta[name] = o.shape[1::-1]
low("lowAx", "x", "8fb8a8"); low("lowAy", "y", "8fb8a8"); low("lowBx", "x", "a8683c"); low("lowBy", "y", "a8683c")
meta["bg"] = (W, H)
json.dump(dict(size={k: [int(i) for i in v] for k, v in meta.items()}, ox=OX, oy=OY), open(O + "meta.json", "w"))
used = {tuple(p) for f in os.listdir(O) if f.endswith("png") and f != "bg.png" for p in np.asarray(Image.open(O + f)).reshape(-1, 4)[:, :3]}
print(len(meta), "장, 바닥", W, H, "가구·사람 색", len(used))
