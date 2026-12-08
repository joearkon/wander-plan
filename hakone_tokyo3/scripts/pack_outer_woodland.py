"""Pack the static Draco city and capture planted bounds after the web scene's terrain cuts.

Run from the project root with serve.py listening on port 8780.
"""
import json
import re
import struct
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
MODELS = WEB / "models"
TREE = re.compile(r"^SM_(School_Ridge_Trees|Route_Cedars|Park_Woodland)_")


def compact(source):
    size = struct.unpack_from("<I", source, 12)[0]
    doc = json.loads(source[20:20 + size])
    binary = source[28 + size:]
    removed = {node.pop("mesh") for node in doc["nodes"] if TREE.match(node.get("name", ""))}
    keep = [i for i in range(len(doc["meshes"])) if i not in removed]
    remap = {old: new for new, old in enumerate(keep)}
    for node in doc["nodes"]:
        if "mesh" in node:
            node["mesh"] = remap[node["mesh"]]
    doc["meshes"] = [doc["meshes"][i] for i in keep]
    primitives = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    if set(doc) & {"animations", "skins", "images"} or any("targets" in p for p in primitives):
        raise ValueError("Unexpected dependencies in static city export")
    keep = sorted({i for p in primitives for i in [p["indices"], *p["attributes"].values()]})
    remap = {old: new for new, old in enumerate(keep)}
    doc["accessors"] = [doc["accessors"][i] for i in keep]
    for p in primitives:
        p["attributes"] = {k: remap[i] for k, i in p["attributes"].items()}
        p["indices"] = remap[p["indices"]]
    refs = [p["extensions"]["KHR_draco_mesh_compression"] for p in primitives]
    refs.extend(a for a in doc["accessors"] if "bufferView" in a)
    keep = sorted({r["bufferView"] for r in refs})
    remap = {old: new for new, old in enumerate(keep)}
    for r in refs:
        r["bufferView"] = remap[r["bufferView"]]
    doc["bufferViews"] = [doc["bufferViews"][i] for i in keep]
    data = bytearray()
    for view in doc["bufferViews"]:
        data.extend(bytes(-len(data) % 4))
        offset = view.get("byteOffset", 0)
        view["byteOffset"] = len(data)
        data.extend(binary[offset:offset + view["byteLength"]])
    doc["buffers"][0]["byteLength"] = len(data)
    data.extend(bytes(-len(data) % 4))
    meta = json.dumps(doc, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    return (struct.pack("<4sII", b"glTF", 2, 28 + len(meta) + len(data))
            + struct.pack("<I4s", len(meta), b"JSON") + meta
            + struct.pack("<I4s", len(data), b"BIN\0") + data)


def capture(page):
    def load_source(route):
        name = route.request.url.split("/")[-1].split("?")[0]
        src = (WEB / name).read_text(encoding="utf8")
        if name == "tokyo3.mjs":
            src = src.replace("{plantBakedWoodland,loadWoodland}", "{rebuildWoodland,loadWoodland}")
            src = src.replace("plantBakedWoodland(scene,new Float32Array(plants));", "")
            src = src.replace("buildings.capture(finished,o.name);", """
              if (/^SM_(School_Ridge_Trees|Route_Cedars|Park_Woodland)_/.test(o.name)){
                rebuildWoodland(scene,finished);finished.dispose();return null;
              }
              buildings.capture(finished,o.name);""")
        else:
            src = src.replace("plantBounds(scene,bounds.values());", """
              window.plants??=[];
              for(const b of bounds.values())window.plants.push(...b.min.toArray(),...b.max.toArray());""")
        route.fulfill(body=src, content_type="text/javascript")

    page.route("**/tokyo3.mjs*", load_source)
    page.route("**/woodland_forms.mjs*", load_source)
    page.route("**/models/tokyo3-runtime.glb", lambda r: r.fulfill(path=MODELS / "tokyo3.glb"))
    page.route("**/models/hillside-plants.bin", lambda r: r.fulfill(body=b""))
    page.goto("http://127.0.0.1:8780/tokyo3?scene=1", wait_until="domcontentloaded")
    page.wait_for_function("window.Tokyo3?.state.ready", timeout=180000)
    values = page.evaluate("window.plants")
    if not values or len(values) % 6:
        raise ValueError("Missing or incomplete tree positions")
    return struct.pack(f"<{len(values)}f", *values)


if __name__ == "__main__":
    city = compact((MODELS / "tokyo3.glb").read_bytes())
    with sync_playwright() as api:
        browser = api.chromium.launch(channel="msedge", args=["--enable-unsafe-swiftshader"])
        plants = capture(browser.new_page())
        browser.close()
    for filename, content in [("tokyo3-runtime.glb", city), ("hillside-plants.bin", plants)]:
        staged = MODELS / (filename + ".tmp")
        staged.write_bytes(content)
        staged.replace(MODELS / filename)
