# 견본 그림 목록. 가구는 비스듬한 그림, 벽 물건은 정면 그림(나중에 build.py 가 벽에 맞게 기울인다)
import json, sys
ISO = "single isometric pixel art game sprite of {}, crisp large pixels, dark outline, 2:1 dimetric view, plain light gray background, centered, no text"
FLAT = "single flat front view pixel art game sprite of {}, perfectly frontal, orthographic, no perspective, crisp large pixels, dark outline, plain light gray background, centered"
CH = "pixel art game sprite of a tiny chibi person, two heads tall, big round head, small body, three-quarter view facing lower left, standing, full body, {}, crisp large pixels, dark outline, 16-bit simulation game sprite, plain light gray background, centered"
iso = dict(
 bed="an old hospital bed with white sheet, pillow and a small blood stain", skeleton="a human skeleton anatomy model on a small stand", cabinet="a mint green metal hospital medicine cabinet with glass doors and bottles",
 iv="a hospital IV drip stand with a blood bag", wheelchair="an old empty wheelchair", drawer="a small steel hospital bedside drawer with a brass combination padlock", curtain="a mint hospital folding privacy screen on wheels",
 chest="an antique Korean wooden bandaji chest with brass butterfly fittings and folded colorful silk blankets stacked on top", jars="three brown Korean onggi clay jars of different sizes", table="a small low round Korean wooden soban table with a kettle and rice cakes",
 tv="a retro 1970s wooden television set with legs and antenna", sewing="an antique black sewing machine on a small wooden table", cushion="a flat red silk Korean floor cushion with golden embroidery", screen="a Korean folding screen painted with mountains and cranes",
 desk="a wooden reception counter with a computer monitor, a brass bell and a row of keys", chair="a simple wooden waiting chair", sofa="a two seat mustard yellow sofa", vending="a glowing red drink vending machine full of cans",
 lockers="a blue steel locker cabinet with six small doors", plant="a potted monstera plant", water="an office water cooler", shelf="a wooden shelf filled with padlocks, puzzle boxes and board games", boxes="a stack of cardboard moving boxes", stairs="a short concrete staircase going up with a yellow handrail",
 lamp="a tall floor lamp with a warm glowing yellow shade", mop="a yellow mop bucket on wheels with a mop", bench="a purple waiting bench for three people")
flat = dict(
 mirror="a large cracked mirror in a dark wooden frame with red writing scratches", window="a boarded up hospital window with moonlight", eyechart="an eye test chart poster", clock="an old wooden pendulum wall clock", photos="three framed old family photographs",
 calendar="a paper wall calendar with a big red number", xray="a glowing blue x-ray light box showing ribs", poster1="a spooky movie poster of a haunted hospital, green", poster2="a treasure pirate ship poster, orange", door="a heavy steel door with a red warning lamp and a big padlock",
 door2="a traditional Korean lattice door with white paper and warm light behind it", board="a cork board with polaroid photos of smiling people", sign="a glowing yellow neon key shaped sign", fan="a Korean hand fan decoration with painted flowers", pipes="rusty basement wall pipes with a valve")
ch = dict(
 clerk="young shop clerk woman with brown ponytail, yellow apron over white shirt", mech="stocky man with black short hair, blue work overalls, holding a wrench", ghost="woman with long straight black hair covering part of her face, white long ghost dress, pale skin",
 boy="high school boy with messy black hair, navy school uniform, backpack", girl="high school girl with orange bob hair, navy school uniform with red ribbon", tall="tall student with glasses and green hoodie",
 gran="old Korean grandmother with gray permed curly hair, purple floral vest, baggy pants", dad="father with brown side parted hair, beige cardigan", kid="small boy with yellow cap and red striped shirt", mom="mother with long wavy dark brown hair, teal coat",
 man="young man with black hair and gray coat and red scarf", woman="young woman with long pink-brown hair, white knit sweater and plaid skirt")
J = []
for d, t, w, h in ((iso, ISO, 512, 512), (flat, FLAT, 512, 512), (ch, CH, 512, 512)):
    for k, v in d.items():
        J += [dict(out=f"data/art/raw/{k}_{s}.png", prompt=t.format(v), seed=s * 101 + len(k), w=w, h=h) for s in (1, 2)]
BACK = "the same chibi pixel art character with the same hair, clothes and colors, seen from behind, back of the head visible, no face, walking away toward the upper right, full body, crisp large pixels, dark outline, plain light gray background"
B = [dict(out=f"data/art/raw/{k}b_{s}.png", prompt=BACK, seed=s, w=512, h=512, ref=f"data/art/raw/{k}_1.png") for k in ch for s in (1, 2)]
json.dump({"front": J, "back": B}[sys.argv[1]], open(f"data/art/{sys.argv[1]}.json", "w"))
