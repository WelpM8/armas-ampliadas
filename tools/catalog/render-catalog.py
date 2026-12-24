#!/usr/bin/env python3
"""Catálogo de armas en PDF para los jugadores.

    python3 tools/catalog/render-catalog.py <salida.pdf>

Chromium imprime el HTML de build-catalog.mjs, se leen las páginas de cada ancla para el índice (hasta que no cambien) y se
ponen debajo las pestañas de color y el pie, y encima la portada.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
import pikepdf
from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/catalogo-armas.pdf").resolve()
WORK = Path(tempfile.mkdtemp(prefix="aa-cat-"))
GF = Path("/usr/share/fonts/truetype/google-fonts/ofl")
COLOR = {"simples": "#2c6a4d", "marciales": "#28527a", "avanzadas": "#8c2f27", "exoticas": "#653f7d", "fabricantes": "#6b3f1f", "propiedades": "#8a5e0c", "mejoras": "#2f4146"}


def make_fonts():
    """Instancias estáticas: Chromium incrusta las variables como Type 3."""
    d = WORK / "fonts"
    d.mkdir()
    b, bi = GF / "bitter/Bitter[wght].ttf", GF / "bitter/Bitter-Italic[wght].ttf"
    s, si = GF / "sourcesans3/SourceSans3[wght].ttf", GF / "sourcesans3/SourceSans3-Italic[wght].ttf"
    for src, w, name in [(b, 700, "Bitter-700"), (b, 500, "Bitter-500"), (bi, 500, "BitterI-500"), (s, 400, "Source-400"), (s, 600, "Source-600"), (si, 400, "SourceI-400")]:
        subprocess.run([sys.executable, "-m", "fontTools.varLib.instancer", str(src), f"wght={w}", "-q", "-o", str(d / f"{name}.ttf")], check=True)


def build(pages=None):
    html = WORK / "book.html"
    args = ["node", str(HERE / "build-catalog.mjs"), str(html)]
    if pages is not None:
        (WORK / "pages.json").write_text(json.dumps(pages))
        args.append(str(WORK / "pages.json"))
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL)
    return html, json.loads((WORK / "book.meta.json").read_text())


def print_pdf(browser, html, pdf, **kw):
    page = browser.new_page()
    page.goto(html.as_uri(), wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.pdf(path=str(pdf), prefer_css_page_size=True, print_background=True, **kw)
    page.close()


def anchors(pdf):
    r = PdfReader(str(pdf))
    return {k.lstrip("/"): r.get_destination_page_number(d) + 1 for k, d in r.named_destinations.items()}


FACES = "".join(f'@font-face {{ font-family: "{f}"; font-weight: {w}; font-style: {st}; src: url("fonts/{n}.ttf"); }}' for f, w, st, n in
                [("Bitter S", 700, "normal", "Bitter-700"), ("Bitter S", 500, "normal", "Bitter-500"), ("Bitter S", 500, "italic", "BitterI-500"), ("Source S", 400, "normal", "Source-400"), ("Source S", 600, "normal", "Source-600")])


def chrome(meta, pages, total):
    """Pestañas en el borde derecho (como un listín) y pie de página."""
    starts = sorted((pages[t["id"]], t) for t in meta["tabs"])
    end_all = pages["municion"]
    out = []
    for n in range(1, total + 1):
        if n == 1:
            out.append('<div class="pg"></div>')
            continue
        cur = None
        for p, t in starts:
            if p <= n < end_all:
                cur = t
        tabs = "".join(f'<div class="tab{" on" if cur and t["id"] == cur["id"] else ""}" style="--c:{COLOR[t["id"]]}">{"<span>" + t["tab"] + "</span>" if cur and t["id"] == cur["id"] else ""}</div>' for _, t in starts)
        label = cur["title"] if cur else ("Índice por nombre" if n >= pages["ix-armas"] else "Munición corriente" if n >= end_all else "Catálogo de armas")
        out.append(f'<div class="pg"><div class="tabs">{tabs}</div><div class="foot"><span>{label}</span><b>{n}</b></div></div>')
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>{FACES}@page {{ size: A4; margin: 0; }} body {{ margin: 0; }} * {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; }} .pg {{ width: 210mm; height: 297mm; position: relative; break-after: page; overflow: hidden; }}
.tabs {{ position: absolute; right: 0; top: 22mm; display: flex; flex-direction: column; gap: 2mm; align-items: flex-end; }}
.tab {{ width: 3.2mm; height: 37mm; background: var(--c); opacity: .32; }}
.tab.on {{ width: 9.4mm; opacity: 1; display: flex; align-items: center; justify-content: center; }}
.tab span {{ writing-mode: vertical-rl; color: #fff; font: 700 11pt "Bitter S"; letter-spacing: .02em; }}
.foot {{ position: absolute; left: 15mm; right: 21mm; bottom: 8.5mm; display: flex; justify-content: space-between; font: 400 8.6pt "Source S"; color: #55625e; }} .foot b {{ font-weight: 600; color: #1b2422; font-size: 10pt; }}
</style></head><body>{"".join(out)}</body></html>'''


def outline(pdf, meta, pages, toc):
    with pdf.open_outline() as o:
        o.root.clear()
        for title, anchor, kids in toc:
            item = pikepdf.OutlineItem(title, pages[anchor] - 1)
            for t, a, sub in kids:
                k = pikepdf.OutlineItem(t, pages[a] - 1)
                k.children.extend(pikepdf.OutlineItem(tt, pages[aa] - 1) for tt, aa in sub)
                k.is_closed = True
                item.children.append(k)
            item.is_closed = True
            o.root.append(item)


def main():
    make_fonts()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        html, meta = build()
        body = WORK / "p0.pdf"
        print_pdf(browser, html, body, tagged=True)
        pages = anchors(body)
        for i in range(4):
            html, meta = build(pages)
            body = WORK / f"p{i + 1}.pdf"
            print_pdf(browser, html, body, tagged=True)
            again = anchors(body)
            if again == pages:
                break
            pages = again
        else:
            raise SystemExit("El índice no se estabiliza")
        total = len(PdfReader(str(body)).pages)
        (WORK / "chrome.html").write_text(chrome(meta, pages, total))
        print_pdf(browser, WORK / "chrome.html", WORK / "chrome.pdf")
        cover = (HERE / "cover.html").read_text().replace("/*FACES*/", FACES).replace("{weapons}", str(meta["weapons"])).replace("{props}", str(meta["props"])).replace("{upgrades}", str(meta["upgrades"]))
        (WORK / "cover.html").write_text(cover)
        print_pdf(browser, WORK / "cover.html", WORK / "cover.pdf")
        browser.close()
    pdf, ch, cv = pikepdf.open(str(body)), pikepdf.open(str(WORK / "chrome.pdf")), pikepdf.open(str(WORK / "cover.pdf"))
    for i, page in enumerate(pdf.pages):
        if i == 0:
            page.add_overlay(cv.pages[0])
        else:
            page.add_underlay(ch.pages[i])
    outline(pdf, meta, pages, meta["outline"])
    title = "Catálogo de armas"
    with pdf.open_metadata() as m:
        m["dc:title"] = title
        m["dc:language"] = ["es"]
    pdf.docinfo["/Title"] = title
    pdf.docinfo["/Subject"] = "Armas, propiedades y mejoras con sus precios (D&D 5e, 2014)"
    pdf.Root.PageMode = pikepdf.Name.UseOutlines
    pdf.Root.Lang = pikepdf.String("es")
    pdf.Root.ViewerPreferences = pikepdf.Dictionary(DisplayDocTitle=True)
    pdf.save(str(OUT), compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
    print(f"{OUT}: {total} páginas")


if __name__ == "__main__":
    main()
