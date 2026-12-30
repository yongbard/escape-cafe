# 모아 보기: python sheet.py 나올파일 칸크기 한줄개수 그림들...
import sys
from PIL import Image, ImageDraw
out, s, n, fs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
c = Image.new("RGB", (s * n, s * -(-len(fs) // n)))
for i, f in enumerate(fs):
    c.paste(Image.open(f).convert("RGB").resize((s, s)), (i % n * s, i // n * s)); ImageDraw.Draw(c).text((i % n * s + 3, i // n * s + 2), f.replace("\\", "/").split("/")[-1][:-4], fill="red")
c.save(out)
