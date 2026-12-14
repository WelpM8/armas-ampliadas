#!/usr/bin/env python3
"""Renderiza el libro de referencia de Armas y Armaduras Ampliadas a PDF.

    python3 tools/reference/render-reference.py <salida.pdf>

Pasos: 1) node genera el HTML; 2) Chromium lo imprime (marcadores y PDF etiquetado);
3) se leen las páginas de cada ancla y se vuelve a generar con los números en el índice;
4) se pone debajo el fondo (pergamino, filete dorado y pie con capítulo y página) y encima la portada.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
import pikepdf
from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/armas-ampliadas-referencia.pdf").resolve()
WORK = Path(tempfile.mkdtemp(prefix="aa-ref-"))
FA = "/opt/npm-tools/node_modules/@fortawesome/fontawesome-free/css/all.min.css"


def make_fonts():
    """Lora es variable y Chromium la incrusta como Type 3: se sacan instancias estáticas (fontTools)."""
    d = WORK / "fonts"
    d.mkdir(exist_ok=True)
    src = "/usr/share/fonts/truetype/google-fonts"
    for var, wght, out in [("Lora-Variable.ttf", 600, "Lora-SemiBold.ttf"), ("Lora-Italic-Variable.ttf", 500, "Lora-MediumItalic.ttf")]:
        subprocess.run([sys.executable, "-m", "fontTools.varLib.instancer", f"{src}/{var}", f"wght={wght}", "-q", "-o", str(d / out)], check=True)


FONT_FACE = """@font-face { font-family: "Lora Static"; font-weight: 600; src: url("fonts/Lora-SemiBold.ttf"); }"""


def build_html(pages_json=None):
    html = WORK / "book.html"
    cmd = ["node", str(HERE / "build-reference.mjs"), str(html)] + ([str(pages_json)] if pages_json else [])
    subprocess.run(cmd, check=True, cwd=ROOT)
    return html, json.loads((WORK / "book.meta.json").read_text())


def print_pdf(browser, html, pdf, **kw):
    page = browser.new_page()
    page.goto(html.as_uri(), wait_until="networkidle")
    page.evaluate("document.fonts.ready")
    page.pdf(path=str(pdf), prefer_css_page_size=True, print_background=True, **kw)
    page.close()


def anchor_pages(pdf):
    r = PdfReader(str(pdf))
    pages = {}
    for name, dest in r.named_destinations.items():
        try:
            pages[name.lstrip("/")] = r.get_destination_page_number(dest) + 1
        except Exception:
            pass
    return pages


def running_titles(meta, pages, total):
    """Título del capítulo de cada página (para el pie)."""
    marks = sorted((pages[c["id"]], c) for c in meta["chapters"] if c["id"] in pages)
    titles = [""] * (total + 1)
    for i, (start, c) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else total + 1
        label = f"Parte {c['no']} · {c['title']}" if c["kind"] == "part" else c["title"]
        for p in range(start, end):
            titles[p] = "" if c["kind"] == "part" else label
    return titles


def chrome_html(titles, total, version):
    pages = []
    for n in range(1, total + 1):
        if n == 1:
            pages.append('<div class="pg"></div>')
            continue
        t = titles[n]
        pages.append(f'''<div class="pg bg"><div class="f1"></div><div class="f2"></div>
<div class="foot"><span class="l">Armas y Armaduras Ampliadas</span><span class="c">{t}</span><span class="n">{n}</span></div></div>''')
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@page {{ size: A4; margin: 0; }} html,body {{ margin:0; }} * {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.pg {{ width: 210mm; height: 297mm; position: relative; break-after: page; overflow: hidden; }}
.bg {{ background: radial-gradient(ellipse 120% 90% at 50% 40%, #fcf8ee 0%, #f6eedb 55%, #eddfbf 100%); }}
.f1 {{ position: absolute; inset: 6.5mm; border: .8pt solid #b48a3c; border-radius: 1.5mm; }}
.f2 {{ position: absolute; inset: 7.6mm; border: .3pt solid rgba(180,138,60,.55); border-radius: 1mm; }}
.foot {{ position: absolute; left: 15mm; right: 15mm; bottom: 9.5mm; display: flex; align-items: center; gap: 4mm;
  font: 500 7.4pt "Fira Sans", sans-serif; color: #7b6a55; letter-spacing: .04em; }}
.foot .l {{ text-transform: uppercase; letter-spacing: .14em; font-size: 6.6pt; color: #9a8466; }}
.foot .c {{ flex: 1; text-align: center; font-style: italic; font-family: "Crimson Text", serif; font-size: 9pt; letter-spacing: 0; }}
.foot .n {{ min-width: 9mm; height: 6mm; line-height: 6mm; text-align: center; color: #fbf3e1; background: #7a1f12;
  border-radius: 3mm; font-weight: 600; font-size: 7.6pt; }}
</style></head><body>{"".join(pages)}</body></html>'''


def cover_html(meta):
    v = meta["version"]
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://{FA}"><style>{FONT_FACE}
@page {{ size: A4; margin: 0; }} html,body {{ margin:0; }} * {{ box-sizing: border-box; }}
html {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.c {{ width: 210mm; height: 297mm; position: relative; overflow: hidden; color: #f3e6c8;
  background: radial-gradient(ellipse 90% 70% at 50% 42%, #8e2a17 0%, #5d150b 52%, #2b0905 100%); }}
.c::before {{ content: ""; position: absolute; inset: 0; opacity: .16;
  background: repeating-linear-gradient(135deg, transparent 0 6px, rgba(0,0,0,.35) 6px 7px); }}
.fr {{ position: absolute; inset: 9mm; border: 1.2pt solid #c9a24a; border-radius: 2mm; }}
.fr2 {{ position: absolute; inset: 11mm; border: .4pt solid rgba(201,162,74,.6); border-radius: 1.5mm; }}
.corner {{ position: absolute; width: 12mm; height: 12mm; border: 1.2pt solid #c9a24a; transform: rotate(45deg); background: #5d150b; }}
.tl {{ left: 3mm; top: 3mm; }} .tr {{ right: 3mm; top: 3mm; }} .bl {{ left: 3mm; bottom: 3mm; }} .br {{ right: 3mm; bottom: 3mm; }}
.in {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 26mm; }}
.kick {{ font: 600 9.5pt "Fira Sans", sans-serif; letter-spacing: .5em; text-transform: uppercase; color: #d9b768; }}
.emb {{ margin: 14mm 0 10mm; width: 46mm; height: 46mm; border-radius: 50%; border: 1.4pt solid #c9a24a; display: flex; align-items: center; justify-content: center;
  background: radial-gradient(circle, rgba(201,162,74,.18), rgba(0,0,0,.15)); box-shadow: 0 0 0 3mm rgba(201,162,74,.08), 0 0 0 3.4mm rgba(201,162,74,.5); }}
.emb i {{ font-size: 70pt; color: #e3c27a; }}
h1 {{ font: 600 40pt/1.02 "Lora Static", serif; margin: 0; color: #f7ecd2; letter-spacing: .01em; text-shadow: 0 1.5pt 0 rgba(0,0,0,.35); }}
.rule {{ width: 70mm; height: 0; border-top: .8pt solid #c9a24a; margin: 7mm 0 6mm; position: relative; }}
.rule::after {{ content: "◆"; position: absolute; left: 50%; top: -6.2pt; transform: translateX(-50%); color: #c9a24a; font-size: 9pt; background: #741d10; padding: 0 2mm; }}
.sub {{ font: italic 17pt/1.3 "Crimson Text", serif; color: #ecd9ad; }}
.meta {{ position: absolute; bottom: 22mm; left: 0; right: 0; text-align: center; font: 500 8.6pt/1.6 "Fira Sans", sans-serif; color: #d6be86; letter-spacing: .08em; }}
.meta b {{ color: #f3e6c8; font-weight: 600; }}
</style></head><body><div class="c"><div class="fr"></div><div class="fr2"></div>
<div class="corner tl"></div><div class="corner tr"></div><div class="corner bl"></div><div class="corner br"></div>
<div class="in"><div class="kick">Libro de referencia</div>
<div class="emb"><i class="fa-solid fa-shield-halved"></i></div>
<h1>Armas y Armaduras Ampliadas</h1><div class="rule"></div>
<div class="sub">Propiedades, metales, la Forja y el arsenal completo<br>para la mesa de juego</div></div>
<div class="meta"><b>{meta["weapons"]} armas</b> · armaduras y escudos · munición · equipo y consumibles<br>D&amp;D 5e (reglas de 2014) · edición del módulo {v}</div>
</div></body></html>'''


def restructure_outline(pdf, meta):
    """Marcadores en árbol: Índice · Parte → capítulo → secciones (<h2>), a partir del esquema plano de Chromium."""
    squash = lambda t: "".join(str(t).split()).lower()
    parts = {squash(c["title"]): c for c in meta["chapters"] if c["kind"] == "part"}
    chapters = {squash(c["title"]): c for c in meta["chapters"] if c["kind"] == "chapter"}
    no_kids = {squash("Índice"), squash("Índice alfabético de armas")}
    with pdf.open_outline() as outline:
        flat = []

        def walk(items, depth):
            for it in items:
                flat.append((depth, it))
                walk(it.children, depth + 1)
        walk(outline.root, 0)
        root, part, chapter = [], None, None
        for depth, it in flat:
            key = squash(it.title)
            if len(key) % 2 == 0 and key[: len(key) // 2] == key[len(key) // 2:]:
                key = key[: len(key) // 2]
            if depth == 0:
                if key in parts:
                    c = parts[key]
                    part = pikepdf.OutlineItem(f"Parte {c['no']} · {c['title']}", it.destination)
                    root.append(part)
                    chapter = None
                    continue
                title = chapters[key]["title"] if key in chapters else ("Índice" if key == squash("Índice") else str(it.title))
                chapter = pikepdf.OutlineItem(title, it.destination)
                if key in no_kids:
                    root.append(chapter)
                    part = None
                    chapter = None
                else:
                    (part.children if part else root).append(chapter)
            elif depth == 1 and chapter is not None:
                chapter.children.append(pikepdf.OutlineItem(" ".join(str(it.title).split()), it.destination))
        outline.root.clear()
        outline.root.extend(root)
        for item in root:
            item.is_closed = False
            for ch in item.children:
                ch.is_closed = True


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        make_fonts()
        html, meta = build_html()
        pass1 = WORK / "pass1.pdf"
        print_pdf(browser, html, pass1, outline=True, tagged=True)
        pages = anchor_pages(pass1)
        body = pass1
        for i in range(3):  # el índice con números puede mover algo: repetir hasta que no cambie
            pj = WORK / "pages.json"
            pj.write_text(json.dumps(pages))
            html, meta = build_html(pj)
            body = WORK / f"pass{i + 2}.pdf"
            print_pdf(browser, html, body, outline=True, tagged=True)
            again = anchor_pages(body)
            if again == pages:
                break
            pages = again
        total = len(PdfReader(str(body)).pages)
        titles = running_titles(meta, pages, total)

        chrome = WORK / "chrome.html"
        chrome.write_text(chrome_html(titles, total, meta["version"]))
        chrome_pdf = WORK / "chrome.pdf"
        print_pdf(browser, chrome, chrome_pdf)
        cover = WORK / "cover.html"
        cover.write_text(cover_html(meta))
        cover_pdf = WORK / "cover.pdf"
        print_pdf(browser, cover, cover_pdf)
        browser.close()

    pdf = pikepdf.open(str(body))
    chrome_doc = pikepdf.open(str(chrome_pdf))
    cover_doc = pikepdf.open(str(cover_pdf))
    for i, page in enumerate(pdf.pages):
        if i == 0:
            page.add_overlay(cover_doc.pages[0])
        else:
            page.add_underlay(chrome_doc.pages[i])
    restructure_outline(pdf, meta)
    with pdf.open_metadata() as m:
        m["dc:title"] = "Armas y Armaduras Ampliadas — Libro de referencia"
        m["dc:description"] = "Referencia de armas, armaduras, propiedades, materiales y Forja (D&D 5e)"
        m["dc:language"] = ["es-ES"]
    pdf.docinfo["/Title"] = "Armas y Armaduras Ampliadas — Libro de referencia"
    pdf.docinfo["/Subject"] = "Referencia de armas, armaduras, propiedades, materiales y Forja (D&D 5e)"
    pdf.Root.PageMode = pikepdf.Name.UseOutlines
    pdf.Root.Lang = pikepdf.String("es-ES")
    pdf.Root.ViewerPreferences = pikepdf.Dictionary(DisplayDocTitle=True)
    pdf.save(str(OUT), compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
    print(f"{OUT}: {total} páginas, {len(pages)} anclas")


if __name__ == "__main__":
    main()
