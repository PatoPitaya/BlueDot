#!/usr/bin/env python3
"""BlueDot v13+ static + HTTP validation suite.

Runs on Windows + PowerShell + Python 3.12 with no Node.js or third-party deps.

Checks:
  1. Service worker cache name and every cached asset on disk.
  2. DOM ID parity between index.html, app.js and video_app.js.
  3. JS delimiter balance (strings/comments ignored).
  4. Strict GLSL ES 1.00 markers and uniform plumbing.
  5. v13 look plumbing in preview, thumbnails and full-resolution export.
  6. v12/v13 defaults preserved, no legacy branding, v14 editor UI order.
  7. Optional HTTP 200 check for every served asset (--url).

Usage:
    python validar_v13.py
    python validar_v13.py --url http://127.0.0.1:8080
"""

from __future__ import annotations

import argparse
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
JS_FILES = [
    "app.js", "video_app.js", "webgl_engine.js", "video_webgl.js",
    "layer_compositor.js", "raw_decoder.js", "inpaint_engine.js",
    "video_exporter.js", "i18n.js", "sw.js",
]

failures: list[str] = []
checks = 0


def ok(label: str) -> None:
    global checks
    checks += 1
    print(f"[OK]   {label}")


def fail(label: str, detail: str = "") -> None:
    global checks
    checks += 1
    failures.append(label if not detail else f"{label}: {detail}")
    print(f"[FAIL] {label}" + (f" -> {detail}" if detail else ""))


def read(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")


def strip_js_literals(source: str) -> str:
    """Remove comments and string/template literals so delimiters can be counted."""
    out: list[str] = []
    i = 0
    n = len(source)
    state = "code"
    quote = ""
    while i < n:
        ch = source[i]
        nxt = source[i + 1] if i + 1 < n else ""
        if state == "code":
            if ch == "/" and nxt == "/":
                state = "line_comment"
                i += 2
                continue
            if ch == "/" and nxt == "*":
                state = "block_comment"
                i += 2
                continue
            if ch in ("'", '"', "`"):
                state = "string"
                quote = ch
                i += 1
                continue
            out.append(ch)
            i += 1
        elif state == "line_comment":
            if ch == "\n":
                state = "code"
                out.append("\n")
            i += 1
        elif state == "block_comment":
            if ch == "*" and nxt == "/":
                state = "code"
                i += 2
            else:
                i += 1
        else:  # string
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                state = "code"
            i += 1
    return "".join(out)


def check_assets() -> list[str]:
    sw = read("sw.js")
    match = re.search(r"CACHE_NAME\s*=\s*'([^']+)'", sw)
    if match and re.fullmatch(r"bluedot-v\d+", match.group(1)):
        ok(f"sw.js CACHE_NAME is {match.group(1)}")
    else:
        fail("sw.js CACHE_NAME", match.group(1) if match else "not found")

    assets = re.findall(r"'(\./[^']*)'", sw)
    assets = [a for a in assets if a not in ("./",)]
    if not assets:
        fail("sw.js asset list", "empty")
    missing = []
    for asset in assets:
        rel = asset.removeprefix("./").partition("?")[0]
        if not (ROOT / rel).is_file():
            missing.append(asset)
    if missing:
        fail("sw.js cached assets exist", ", ".join(missing))
    else:
        ok(f"all {len(assets)} service-worker assets exist")

    for required in ["index.html", "manifest.json", "styles.css", "server_qr.py", "icons/icon-192.png"]:
        if not (ROOT / required).is_file():
            fail(f"required file {required}")
    return assets


def check_dom_ids() -> None:
    html = read("index.html")
    ids = re.findall(r'\bid="([^"]+)"', html)
    id_set = set(ids)
    duplicates = sorted({i for i in ids if ids.count(i) > 1})
    if duplicates:
        fail("duplicate DOM IDs", ", ".join(duplicates))
    else:
        ok(f"DOM IDs are unique ({len(id_set)})")

    for js in ("app.js", "video_app.js"):
        referenced = set(re.findall(r"getElementById\(['\"]([^'\"]+)['\"]\)", read(js)))
        missing = sorted(referenced - id_set)
        if missing:
            fail(f"{js} getElementById targets", ", ".join(missing))
        else:
            ok(f"{js}: {len(referenced)} DOM references resolve")


def check_js_balance() -> None:
    pairs = {"{": "}", "(": ")", "[": "]"}
    closers = {v: k for k, v in pairs.items()}
    for name in JS_FILES:
        source = strip_js_literals(read(name))
        stack: list[str] = []
        balanced = True
        detail = ""
        for idx, ch in enumerate(source):
            if ch in pairs:
                stack.append(ch)
            elif ch in closers:
                if not stack or stack[-1] != closers[ch]:
                    balanced = False
                    detail = f"unexpected '{ch}' at offset {idx}"
                    break
                stack.pop()
        if balanced and stack:
            balanced = False
            detail = f"unclosed '{stack[-1]}'"
        if balanced:
            ok(f"{name}: delimiters balanced")
        else:
            fail(f"{name}: delimiter balance", detail)


def check_glsl() -> None:
    engine = read("webgl_engine.js")
    match = re.search(r"const FRAGMENT_SHADER_SRC = `(.*?)`;", engine, re.S)
    if not match:
        fail("fragment shader source found")
        return
    shader = match.group(1)
    ok("fragment shader source found")

    if "#version 300 es" in shader:
        fail("GLSL ES 1.00", "found '#version 300 es'")
    else:
        ok("GLSL ES 1.00: no '#version 300 es'")

    if re.search(r"\btexture\s*\(", shader):
        fail("GLSL ES 1.00", "found texture() instead of texture2D()")
    else:
        ok("GLSL ES 1.00: uses texture2D()")

    if "precision" not in shader:
        fail("GLSL precision declaration")
    else:
        ok("GLSL precision declaration present")

    if "gl_FragColor" not in shader:
        fail("gl_FragColor present")
    else:
        ok("gl_FragColor present")

    for func in ("applyLocalClarity", "applyHighlightProtection", "u_localClarity", "u_highlightRolloff"):
        if func not in shader:
            fail(f"v13 shader symbol {func}")
        else:
            ok(f"v13 shader symbol {func} present")

    uniforms = re.findall(r"uniform\s+\w+\s+(u_\w+)\s*;", shader)
    missing = [u for u in uniforms if f"'{u}'" not in engine]
    if missing:
        fail("shader uniforms registered in createGLPipeline", ", ".join(missing))
    else:
        ok(f"all {len(uniforms)} shader uniforms are looked up")

    counts = {
        "localClarity mentions": engine.count("localClarity"),
        "highlightRolloff mentions": engine.count("highlightRolloff"),
        "applyLookUniforms calls": engine.count("applyLookUniforms(pipe, preset"),
    }
    if (counts["applyLookUniforms calls"] < 2):
        fail("applyLookUniforms wired into preview/thumbnail paths", str(counts))
    else:
        ok(f"applyLookUniforms wired into preview/thumbnail paths ({counts['applyLookUniforms calls']} calls)")
    if "gl.uniform1f(exportPipe.uniforms.localClarity" not in engine or "gl.uniform1f(exportPipe.uniforms.highlightRolloff" not in engine:
        fail("v13 uniforms set in full-resolution export")
    else:
        ok("v13 uniforms set in full-resolution export")

    if "resolveV13Look(preset, preset2, intensity2, opts, aiProfile" not in engine:
        fail("export path resolves v13 look before tile padding")
    else:
        ok("export path resolves v13 look before tile padding")


def check_defaults_and_branding() -> None:
    app = read("app.js")
    defaults = {
        "stampEnabled: true": "stampEnabled: true",
        "frameEnabled: false": "frameEnabled: false",
        "captionEnabled = false": "captionEnabled = false",
    }
    for label, needle in defaults.items():
        if needle in app:
            ok(f"default preserved: {label}")
        else:
            fail(f"default preserved: {label}")

    legacy_hits = []
    for name in [
        "index.html", "app.js", "video_app.js", "webgl_engine.js", "video_webgl.js",
        "video_exporter.js", "layer_compositor.js", "raw_decoder.js", "inpaint_engine.js",
        "styles.css", "manifest.json", "sw.js", "server_qr.py", "README_INSTALAR.txt",
    ]:
        text = read(name)
        for needle in ("FujiPocket", "Fuji Pocket", "FUJIPOCKET"):
            if needle in text:
                legacy_hits.append(f"{name}:{needle}")
        # PaleDotEngine is the single allowed legacy name: a guarded alias so an
        # older cached controller cannot crash with "not a constructor".
        if re.search(r"PaleDot(?!Engine)", text):
            legacy_hits.append(f"{name}:PaleDot")
    if legacy_hits:
        fail("no legacy branding/cache references", ", ".join(legacy_hits))
    else:
        ok("no legacy branding or paledot references")


def check_engine_boot() -> None:
    """The WebGL engine must stay a constructor exposed before app.js uses it."""
    engine = read("webgl_engine.js")
    if re.search(r"class\s+BlueDotEngine\s*\{", engine):
        ok("webgl_engine.js declares class BlueDotEngine")
    else:
        fail("engine class declaration")

    if re.search(r"global\.BlueDotEngine\s*=\s*BlueDotEngine\s*;", engine):
        ok("window.BlueDotEngine is assigned the constructor")
    else:
        fail("window.BlueDotEngine assignment")

    if (
        re.search(r"global\.PaleDotEngine\s*=\s*BlueDotEngine\s*;", engine)
        and "typeof global.PaleDotEngine !== 'function'" in engine
    ):
        ok("legacy window.PaleDotEngine alias keeps the same constructor")
    else:
        fail("legacy engine alias guarded by a typeof check")

    if re.search(r"global\.(?:BlueDotEngine|PaleDotEngine)\s*=\s*\{", engine):
        fail("engine global assigned a plain object")
    else:
        ok("engine globals are never plain objects or instances")

    html = read("index.html")
    order = re.findall(r'<script src="\./([^"?]+)', html)
    for required in ("webgl_engine.js", "app.js"):
        if required not in order:
            fail("script load order", f"{required} missing")
            break
    else:
        if order.index("webgl_engine.js") < order.index("app.js"):
            ok("index.html loads webgl_engine.js before app.js")
        else:
            fail("script load order", " -> ".join(order))

    if "i18n.js" in order and "app.js" in order and "video_app.js" in order and order.index("i18n.js") < order.index("app.js") < order.index("video_app.js"):
        ok("i18n loads before photo and video controllers")
    else:
        fail("i18n script order", " -> ".join(order))

    if re.search(r"<script[^>]*type=[\"']module[\"']", html):
        fail("classic scripts only", 'found a type="module" script')
    else:
        ok("index.html uses classic scripts (shared window globals)")

    app = read("app.js")
    if "function resolveEngineClass" in app and "typeof candidates[i] === 'function'" in app:
        ok("app.js resolves the engine constructor defensively")
    else:
        fail("app.js defensive engine resolution")

    if "new EngineClass(previewCanvas)" in app and "Motor WebGL no disponible" in app:
        ok("app.js instantiates the engine and reports a clear missing-engine error")
    else:
        fail("app.js engine instantiation / error message")


def check_editor_ui() -> None:
    html = read("index.html")
    css = read("styles.css")

    brand = re.search(r'<header class="top-bar top-bar--brand">.*?</header>', html, re.S)
    if brand and 'class="brand-wordmark"' in brand.group(0) and "BlueDot" in brand.group(0) and "EDIT · CREATE · SHARE" in brand.group(0):
        ok("editor header shows BlueDot wordmark")
    else:
        fail("editor header brand block")

    if re.search(r'<div class="strip-head">.*?id="preset-readout"', html, re.S):
        ok("film strip has its own header (style readout)")
    else:
        fail("film strip header")

    style_drawer = re.search(r'<section id="style-drawer".*?</section>', html, re.S)
    if (style_drawer
            and html.find('id="style-drawer"') < html.find('id="quick-controls"')
            and 'id="film-strip"' in style_drawer.group(0)):
        ok("styles strip sits inside Estilos, above the lower console")
    else:
        fail("styles strip order above console")

    console = re.search(r'<section id="quick-controls" class="tool-rail".*?</section>', html, re.S)
    if console:
        block = console.group(0)
        if block.count('class="pill-btn quick-tool') == 9:
            ok("tool rail shows editing tools plus Manual mode")
        else:
            fail("tool rail tiles", str(block.count('class="pill-btn quick-tool')))
    else:
        fail("tool rail markup")

    if (console and console.group(0).count('aria-expanded="false"') == 9
            and console.group(0).count('aria-controls=') == 8
            and 'aria-controls="ai-drawer"' in console.group(0)):
        ok("tool rail panels and Manual mode expose their states")
    else:
        fail("tool rail accessible panel controls")

    for sid in ("ai-light-slider", "color-slider", "opacity-slider"):
        if f'id="{sid}"' in html:
            ok(f"essential slider present: {sid}")
        else:
            fail(f"essential slider missing: {sid}")

    if ".tool-rail" in css:
        ok("tool rail styled")
    else:
        fail("tool rail styles")

    if re.search(r"\.film-card::before", css) and re.search(r"\.film-card\.is-active", css):
        ok("film cards styled as perforated frames")
    else:
        fail("film card frame styles")

    welcome = re.search(r'<main id="welcome-screen".*?</main>', html, re.S)
    if html.count('data-language-toggle') == 1 and welcome and 'data-language-toggle' in welcome.group(0):
        ok("language switch is on the home screen")
    else:
        fail("language switch screen coverage", str(html.count('data-language-toggle')))

    i18n = read("i18n.js")
    if "bluedot-language" in i18n and "localStorage.setItem" in i18n and "localStorage.getItem" in i18n:
        ok("language preference is saved and restored")
    else:
        fail("language preference persistence")

    if "Your story, in an instant." in i18n and "Cambiar a English" in html:
        ok("English copy and accessible language switch are present")
    else:
        fail("English copy / language switch labels")

    if ("observer.observe(document.body, { childList: true, subtree: true, characterData: true })" in i18n
            and "if (el.getAttribute('aria-label') !== label)" in i18n):
        ok("language observer avoids attribute mutation loops")
    else:
        fail("language observer mutation-loop guard")


def check_http(assets: list[str], base_url: str) -> None:
    base = base_url.rstrip("/") + "/"
    targets = [""] + [a[2:] if a.startswith("./") else a for a in assets]
    for target in targets:
        url = base + target
        try:
            with urllib.request.urlopen(url, timeout=10) as response:
                status = response.status
        except urllib.error.HTTPError as exc:
            status = exc.code
        except Exception as exc:  # noqa: BLE001
            fail(f"HTTP {target or './'}", str(exc))
            continue
        if status == 200:
            ok(f"HTTP 200 {url}")
        else:
            fail(f"HTTP {url}", f"status {status}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate BlueDot")
    parser.add_argument("--url", help="Base URL of a running server, e.g. http://127.0.0.1:8080")
    args = parser.parse_args()

    print(f"BlueDot validation · {ROOT}")
    print("-" * 68)
    assets = check_assets()
    check_dom_ids()
    check_js_balance()
    check_glsl()
    check_defaults_and_branding()
    check_engine_boot()
    check_editor_ui()
    if args.url:
        check_http(assets, args.url)
    print("-" * 68)
    print(f"{checks} checks · {len(failures)} failure(s)")
    if failures:
        for item in failures:
            print(f"  - {item}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
