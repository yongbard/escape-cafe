# 고치기 전과 뒤를 나란히: python compare.py 전폴더 뒤폴더 나올파일 배율 이름들...
import sys
from PIL import Image
a, b, out, z, ks = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5:]
rows = [[Image.open(f"{d}/{k}.png") for k in ks] for d in (a, b)]; w = sum(i.width + 4 for i in rows[0]); h = max(i.height for r in rows for i in r) + 4
c = Image.new("RGBA", (w, h * 2), (125, 132, 178, 255))
for y, r in enumerate(rows):
    x = 2
    for i, i0 in zip(r, rows[0]): c.alpha_composite(i, (x, y * h + h - 2 - i.height)); x += i0.width + 4
c.resize((w * z, h * 2 * z), 0).save(out)
