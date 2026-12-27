from pathlib import Path
import json, re
root=Path(__file__).resolve().parent.parent
pub=root/"frontend/public"
model=pub/"models/doodlenet"
classes=(model/"class_names.txt").read_text().splitlines()
assert len(classes)==len(set(classes))==345
manifest=json.loads((model/"model.json").read_text())
for group in manifest["weightsManifest"]:
    for path in group["paths"]:
        assert (model/path).is_file(),path
challenges=re.findall(r"id: '([^']+)'", (root/"frontend/src/game/challenges.ts").read_text())
assert set(challenges)<=set(classes),set(challenges)-set(classes)
assert (pub/"models/hand_landmarker.task").stat().st_size>1_000_000
for name in ("vision_wasm_internal.wasm","vision_wasm_module_internal.wasm","vision_wasm_nosimd_internal.wasm"):
    with (pub/"wasm"/name).open("rb") as f:
        assert f.read(4)==b'\0asm',name
print(f"Validated {len(classes)} model classes, {len(challenges)} challenges, weight shards and bundled WASM.")
