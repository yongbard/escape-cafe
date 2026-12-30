# FLUX.2-klein-4B(Apache 2.0)로 그림을 뽑는다. 할 일 목록(json)을 받아 이미 있는 파일은 건너뛴다(끊겨도 이어서).
# 목록 한 줄: {"out": 경로, "prompt": 글, "seed": 수, "w": 너비, "h": 높이, "ref": 참고 그림(없어도 됨)}
# 글 부호화 → 글 모델 내리기 → 그림 모델만 GPU 에 올리는 순서라 메모리를 적게 쓴다.
# 실행: HF_HOME=../gene_league_261216/models/hf HF_HUB_OFFLINE=1 PYTHONUTF8=1 {pixelgen}/python.exe src/tools/art/flux.py jobs.json
import gc, json, pathlib, sys, time
import torch
from PIL import Image
from diffusers import Flux2KleinPipeline

MODEL = "black-forest-labs/FLUX.2-klein-4B"
jobs = [j for j in json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")) if not pathlib.Path(j["out"]).exists()]
print(len(jobs), "장", flush=True)
if not jobs:
    sys.exit()
t0 = time.time()
enc = Flux2KleinPipeline.from_pretrained(MODEL, transformer=None, vae=None, torch_dtype=torch.bfloat16)
enc.text_encoder.to("cuda")
emb = {}
with torch.no_grad():
    for p in {j["prompt"] for j in jobs}:
        e = enc.encode_prompt(prompt=p, device="cuda")
        emb[p] = (e[0] if isinstance(e, tuple) else e).cpu()
del enc
gc.collect(); torch.cuda.empty_cache()
print("글", round(time.time() - t0), "s", flush=True)
pipe = Flux2KleinPipeline.from_pretrained(MODEL, text_encoder=None, tokenizer=None, torch_dtype=torch.bfloat16).to("cuda")
print("모델", round(time.time() - t0), "s", flush=True)
for j in jobs:
    t = time.time()
    ref = {"image": Image.open(j["ref"]).convert("RGB")} if j.get("ref") else {}
    im = pipe(prompt_embeds=emb[j["prompt"]].to("cuda"), num_inference_steps=4, guidance_scale=1.0, width=j["w"], height=j["h"],
              generator=torch.Generator("cpu").manual_seed(j["seed"]), **ref).images[0]
    pathlib.Path(j["out"]).parent.mkdir(parents=True, exist_ok=True)
    im.save(j["out"])
    print(j["out"], round(time.time() - t, 1), "s", flush=True)
