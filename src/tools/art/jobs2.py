# 2판에 더한 그림 (직원 7명, 장수, 심사위원 4명, 물건, 시설 2개). 실행: jobs2.py front | back
import json, sys
sys.argv, a = ["jobs.py", "front"], sys.argv[1]
exec(open("src/tools/art/jobs.py", encoding="utf-8").read().split("J = []")[0])
iso = dict(massage="a cozy brown leather massage armchair", boardgame="a round wooden table with a colorful board game, dice and cards on it", trophy="a big shiny golden trophy cup on a wooden base",
 i_drink="a small brown glass bottle of energy drink with yellow label and red cap", i_box="a small open wooden toolbox full of colorful props, gears and paint brushes", i_paint="a paint can with dripping light blue paint and a brush", i_flyer="a stack of colorful yellow and red flyers tied with a string")
ch = dict(oops="cheerful clumsy young man with messy orange hair, bandage on cheek, green striped shirt, brown shorts", scary="young woman with long dark purple hair covering one eye, black gothic dress, holding a small lantern", eng="young man with black bowl cut hair, big goggles on forehead, yellow safety vest, gray pants",
 actor="young woman with long golden blond wavy hair, elegant red theater dress", writer="thin man with long gray ponytail, small beard, navy blue Korean hanbok coat, holding a fountain pen", maker="old man with white mustache, brown leather apron, green shirt, rolled up sleeves", master="tall woman with silver short hair, black tailored suit with golden tie",
 merchant="smiling round man with teal turban hat, big purple backpack full of goods, brown coat")
judge = dict(j_note="strict middle aged woman with black hair bun, sharp red glasses, gray suit, holding a notebook", j_fear="scared chubby young man with curly brown hair, light yellow sweater, hands on cheeks", j_key="cool young woman with teal short hair, black leather jacket, keys necklace", j_old="elderly gentleman with white beard, bowler hat, brown checkered suit and monocle")
J = []
for d, t in ((iso, ISO), (ch, CH), (judge, CH)):
    for k, v in d.items(): J += [dict(out=f"data/art/raw/{k}_{s}.png", prompt=t.format(v), seed=s * 101 + len(k), w=512, h=512) for s in (1, 2)]
BACK = "the same chibi pixel art character with the same hair, clothes and colors, seen from behind, back of the head visible, no face, walking away toward the upper right, full body, crisp large pixels, dark outline, plain light gray background"
B = [dict(out=f"data/art/raw/{k}b_{s}.png", prompt=BACK, seed=s, w=512, h=512, ref=f"data/art/raw/{k}_1.png") for k in ch if k != "merchant" for s in (1, 2)]
json.dump({"front": J, "back": B}[a], open(f"data/art/{a}2.json", "w"))
