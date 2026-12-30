# 1단계에 더 필요한 그림 (방 6개, 장치 13, 시설, 사람 8). 실행: jobs1.py front | back
import json, sys
sys.argv, a = ["jobs.py", "front"], sys.argv[1]
exec(open("src/tools/art/jobs.py", encoding="utf-8").read().split("J = []")[0])
iso = dict(
 d_num="a small wooden table with a metal box locked by a big golden number dial combination padlock", d_letter="a small wooden writing desk with torn pieces of an old letter and a magnifying glass", d_key="a terracotta flower pot tipped over with soil and a shiny golden key",
 d_frames="a wooden easel holding three small framed paintings", d_phone="a small round table with a red vintage rotary telephone", d_knot="a wooden barrel with a thick rope tied in a big knot on top", d_pull="a wooden post frame with two hanging ropes with red handles and a brass bell",
 d_mirror="a tall standing cracked mirror in dark wooden frame with red handwriting on the glass", d_map="a wooden table with an unrolled old treasure map with a red X and a compass", d_scale="a brass balance scale with small weights on a wooden table", d_block="a low wooden table with a colorful wooden block puzzle",
 bookshelf="a tall dark wooden bookshelf full of old books", armchair="a green leather detective armchair with a brown trench coat and hat on it", schooldesk="a wooden school desk with a chair and a notebook", podium="a wooden teacher lectern podium with a globe on top",
 safe="a big steel bank safe with a round wheel handle", gold="a stack of shiny gold bars on a small steel cart", cannon="an old black pirate ship cannon on wooden wheels", wheel="a wooden pirate ship steering wheel on a stand", treasure="an open pirate treasure chest full of gold coins",
 toilet="a small tiled restroom booth with a blue door", photozone="a photo backdrop stand with colorful balloons and a big golden star", tools="a tall gray broom closet with a mop, broom and red bucket")
flat = dict(evidence="a cork evidence board with photos connected by red string", blinds="a window with closed venetian blinds and orange street light", blackboard="a green school blackboard with white chalk drawings", sclock="a round white school wall clock",
 vaultdial="a round steel bank vault door with bolts", cctv="four small security camera monitors in a grid", porthole="a round brass ship porthole showing blue sea", flag="a black pirate flag with white skull and crossbones", doorwood="a dark brown wooden office door with frosted glass window", doorschool="a pale wooden school sliding door with small window",
 doorbank="a shiny steel bank vault door with a wheel handle", doorship="a wooden plank ship door with iron bands")
ch = dict(artist="young woman with short white hair, red beret, paint stained cream smock, holding a paintbrush", genius="young man with wild messy purple hair, round glasses, white lab coat, purple turtleneck", host="young woman with neat black bun hair, maroon hotel uniform vest, white gloves",
 uncle="middle aged man with mustache, orange hiking jacket and hiking hat", hood="young man with blond hair, light blue hoodie and headphones around neck", aunt="middle aged woman with short permed brown hair, pink cardigan and handbag", twin="little girl with black twin tails, pink dress", jock="high school boy with buzz cut, red and white baseball jacket")
J = []
for d, t in ((iso, ISO), (flat, FLAT), (ch, CH)):
    for k, v in d.items(): J += [dict(out=f"data/art/raw/{k}_{s}.png", prompt=t.format(v), seed=s * 101 + len(k), w=512, h=512) for s in (1, 2)]
BACK = "the same chibi pixel art character with the same hair, clothes and colors, seen from behind, back of the head visible, no face, walking away toward the upper right, full body, crisp large pixels, dark outline, plain light gray background"
B = [dict(out=f"data/art/raw/{k}b_{s}.png", prompt=BACK, seed=s, w=512, h=512, ref=f"data/art/raw/{k}_1.png") for k in ch for s in (1, 2)]
json.dump({"front": J, "back": B}[a], open(f"data/art/{a}1.json", "w"))
