"""Render one 1200x630 share image per public usecase.

Usage (from the project root):
  echo "import { PUBLIC_USECASES } from './src/lib/usecaseSeo'; console.log(JSON.stringify(PUBLIC_USECASES));" > /tmp/ucdata.ts
  bun /tmp/ucdata.ts > /tmp/usecases.json
  python3 scripts/usecase-share-images.py /tmp/usecases.json /tmp/usecase-share

Upload each PNG with lovable-assets and list it in src/lib/usecaseShareImages.ts.
"""
import asyncio
import html
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

ORANGE = "#FF6600"
BADGE = (
    '<svg width="{s}" height="{s}" viewBox="0 0 56 56" fill="none">'
    '<path d="M14 14h28v6H20v16h16v-10h-8v-6h14v22H14V14z" fill="#FF6600"/></svg>'
)


def pill(label: str, y: int, x: int) -> str:
    return (
        f'<div class="pill" style="left:{x}px;top:{y - 34}px">{html.escape(label)}</div>'
    )


def curve(x1: int, y1: int, x2: int, y2: int) -> str:
    mid = (x1 + x2) // 2
    return (
        f'<path d="M{x1} {y1} C{mid} {y1} {mid} {y2} {x2} {y2}" stroke="url(#g)" '
        'stroke-width="3" fill="none" stroke-linecap="round"/>'
    )


def spread(count: int, center: int, gap: int = 92) -> list[int]:
    start = center - (count - 1) * gap // 2
    return [start + i * gap for i in range(count)]


def flow(u: dict) -> str:
    cy, pill_w = 105, 250
    hub_x = 600 if u["source"] else 104
    left_x, right_x = 60, 1200 - 60 - pill_w
    parts, paths = [], []
    if u["source"]:
        parts.append(pill(u["source"], cy, left_x))
        paths.append(curve(left_x + pill_w, cy, hub_x - 52, cy))
    for y in spread(len(u["targets"]), cy):
        paths.append(curve(hub_x + 52, cy, right_x, y))
    for label, y in zip(u["targets"], spread(len(u["targets"]), cy)):
        parts.append(pill(label, y, right_x))
    parts.append(
        f'<div class="hub" style="left:{hub_x - 44}px;top:{cy - 44}px">{BADGE.format(s=64)}</div>'
    )
    svg = (
        '<svg class="lines" width="1200" height="210"><defs>'
        '<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1200" y2="0"><stop offset="0" stop-color="#FF8544"/>'
        '<stop offset="1" stop-color="#FF6600"/></linearGradient></defs>'
        + "".join(paths) + "</svg>"
    )
    return svg + "".join(parts)


def page(u: dict) -> str:
    title = html.escape(u["label"])
    size = 84 if len(u["label"]) <= 22 else 66
    desc = html.escape(u["description"])
    top = 200 + int(size * 1.1) + 22
    step = html.escape(f'Usecase / Step {u["step"]}: {u["phaseLabel"]}')
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;background:#1a1a1a;color:#fff;font-family:Inter,system-ui,sans-serif;position:relative;overflow:hidden}}
.brand{{position:absolute;left:60px;top:48px;display:flex;align-items:center;gap:12px;font-size:30px;font-weight:700}}
.brand span{{color:{ORANGE}}}
.site{{position:absolute;right:60px;top:58px;font-size:22px;font-weight:500;color:#9e9e9e}}
.step{{position:absolute;left:60px;top:158px;font-size:22px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:{ORANGE}}}
h1{{position:absolute;left:60px;right:60px;top:200px;font-size:{size}px;line-height:1.1;font-weight:700;letter-spacing:-.02em}}
.desc{{position:absolute;left:60px;width:900px;top:{top}px;font-size:26px;line-height:1.4;font-weight:500;color:#9e9e9e;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
.flow{{position:absolute;left:0;top:400px;width:1200px;height:210px}}
.lines{{position:absolute;left:0;top:0}}
.pill{{position:absolute;width:250px;height:68px;display:flex;align-items:center;justify-content:center;border:2px solid #3d3d3d;border-radius:14px;background:#212121;font-size:26px;font-weight:600}}
.hub{{position:absolute;width:88px;height:88px;display:flex;align-items:center;justify-content:center;border-radius:20px;background:#212121;border:2px solid {ORANGE}}}
</style></head><body>
<div class="brand">{BADGE.format(s=44)}<div><span>Shuffle</span> Security</div></div>
<div class="site">shuffle.security/usecases</div>
<div class="step">{step}</div>
<h1>{title}</h1>
<p class="desc">{desc}</p>
<div class="flow">{flow(u)}</div>
</body></html>"""


async def main(data_path: str, out_dir: str) -> None:
    usecases = json.loads(Path(data_path).read_text())
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        tab = await browser.new_page(viewport={"width": 1200, "height": 630})
        for u in usecases:
            await tab.set_content(page(u), wait_until="load")
            await tab.evaluate("document.fonts.ready")
            await tab.screenshot(path=str(out / f'{u["id"]}.png'))
        await browser.close()
    print(f"Rendered {len(usecases)} images to {out}")


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1], sys.argv[2]))
