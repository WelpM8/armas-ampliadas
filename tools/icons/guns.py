#!/usr/bin/env python3
"""Iconos de las armas de fuego (el núcleo de Foundry solo trae dos o tres). Dibujo propio: SVG -> WebP de 256 px.

    python3 tools/icons/guns.py <carpeta de salida> [--svg]
Pide rsvg-convert y Pillow. Todo se dibuja con el cañón hacia la derecha y se gira al montarlo.
"""
import io, subprocess, sys
from pathlib import Path
from PIL import Image

METALS = {"steel": ("#f2f5f8", "#8d99a6", "#39434e"), "blued": ("#b9c6d8", "#4c5a70", "#161c28"), "brass": ("#fff0b8", "#d09a3a", "#5d3a10"), "iron": ("#cfcac3", "#6e6862", "#26221f"),
          "gold": ("#fff8d2", "#f0bf4a", "#8a5510"), "silver": ("#ffffff", "#c2cad6", "#5b6474"), "bronze": ("#f3cf9f", "#a8703a", "#43240f"), "bone": ("#fbf3dc", "#d8c49a", "#83683c")}
WOODS = {"walnut": ("#b9733c", "#7a4320", "#3a1c0c"), "cherry": ("#cf6b45", "#8a3520", "#3d130b"), "ebony": ("#6d5a55", "#352826", "#120c0c"), "oak": ("#d9a764", "#a06d33", "#543313"), "ivory": ("#fffaf0", "#e4d3b0", "#957c50"),
         "scale": ("#7fd6a0", "#2c7f56", "#0c3322"), "ash": ("#c9bba2", "#8e7d62", "#453a2a")}
GLOW = {"dusk": ("#4a4660", "#15131d"), "ember": ("#7a3b22", "#1d0f0c"), "sea": ("#2d5a6b", "#0c171d"), "jungle": ("#3b6142", "#0e1a12"), "sand": ("#85683c", "#20170c"), "royal": ("#6a4a8c", "#170f22"), "holy": ("#b08f3c", "#261b0a"), "storm": ("#4d6c9c", "#0d1524"), "venom": ("#4c7a2f", "#0f1c0a"), "lava": ("#b8431b", "#250b07"), "rust": ("#6d4b3a", "#1b120e")}
OUT = 'stroke="#0b0908" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'


class Gun:
    def __init__(self, metal="steel", wood="walnut", trim="brass", glow="dusk"):
        self.m, self.w, self.t, self.g, self.parts = metal, wood, trim, glow, []

    def add(self, s): self.parts.append(s); return self
    def path(self, d, fill="metal", extra=""): return self.add(f'<path d="{d}" fill="url(#{fill})" {OUT} {extra}/>')
    def bar(self, x, y, w, h, fill="metal", r=3): return self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="url(#{fill})" {OUT}/>')
    def line(self, d, color="#0b0908", w=4, op=0.55): return self.add(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" opacity="{op}"/>')
    def dot(self, x, y, r, fill="trim"): return self.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#{fill})" {OUT}/>')
    def guard(self, x, y, w=52, h=34): return self.add(f'<path d="M{x} {y} q2 {h} {w/2} {h} q{w/2-2} 0 {w/2} -{h}" fill="none" stroke="#0b0908" stroke-width="15" stroke-linecap="round"/><path d="M{x} {y} q2 {h} {w/2} {h} q{w/2-2} 0 {w/2} -{h}" fill="none" stroke="url(#trim)" stroke-width="7" stroke-linecap="round"/><path d="M{x+w*0.45} {y} q-6 12 4 20" fill="none" stroke="#0b0908" stroke-width="7" stroke-linecap="round"/>')

    # empuñaduras y culatas
    def grip(self, x, y, s=1.0, bird=False):
        p = lambda a, b: f"{x + a * s:.1f} {y + b * s:.1f}"
        end = f"Q{p(-98, 142)} {p(-62, 152)} Q{p(-30, 156)} {p(-26, 122)}" if not bird else f"Q{p(-112, 118)} {p(-92, 140)} Q{p(-52, 152)} {p(-34, 112)}"
        self.path(f"M{p(-8, -4)} Q{p(-50, 6)} {p(-66, 52)} Q{p(-82, 92)} {p(-92, 118)} {end} Q{p(-20, 78)} {p(6, 48)} L{p(48, 40)} L{p(48, -4)} Z", "wood")
        for k in range(4): self.line(f"M{p(-62 + k * 8, 66 + k * 1)} L{p(-76 + k * 9, 112)}", w=2.5, op=0.4)
        return self.dot(x - 34 * s, y + 88 * s, 6 * s)

    def stock(self, x, y, length=170, drop=52, thick=62):
        self.path(f"M{x} {y} L{x - 34} {y + 6} Q{x - 60} {y + 12} {x - 80} {y + drop * 0.45} L{x - length} {y + drop - 14} L{x - length - 4} {y + drop + thick} L{x - 74} {y + 62} Q{x - 44} {y + 50} {x} {y + 46} Z", "wood")
        self.line(f"M{x - length + 18} {y + drop + 14} Q{x - 100} {y + drop - 4} {x - 56} {y + 32}", "#fff", 3, 0.22)
        return self.path(f"M{x - length} {y + drop - 14} l-12 2 l-4 {thick + 10} l12 2 Z", "trim")

    def flintlock(self, x, y):
        self.path(f"M{x - 40} {y + 4} q34 -14 72 0 l0 22 q-36 12 -72 0 Z", "metal")
        self.path(f"M{x - 18} {y + 8} q-16 -22 -6 -46 q4 -12 20 -12 l8 14 q-16 2 -12 18 l6 24 Z", "metal")
        self.path(f"M{x + 12} {y - 12} l8 -30 l12 2 l-4 32 Z", "metal")
        return self.dot(x - 10, y + 14, 6)

    def hammer(self, x, y): return self.path(f"M{x} {y} q-22 -10 -24 -34 l-14 -8 q2 -12 18 -10 q22 4 28 40 Z", "metal")

    def cylinder(self, x, y, w=74, h=70):
        self.bar(x, y, w, h, "metal", 12)
        for k in (0.26, 0.5, 0.74): self.add(f'<rect x="{x + 12}" y="{y + h * k - 5}" width="{w - 34}" height="10" rx="5" fill="#0b0908" opacity="0.5"/>')
        return self

    def svg(self, angle=-32, scale=1.0, dx=0, dy=0):
        def grad(i, c, vertical=True): return f'<linearGradient id="{i}" x1="0" y1="0" x2="{0 if vertical else 1}" y2="1"><stop offset="0" stop-color="{c[0]}"/><stop offset="0.42" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></linearGradient>'
        a, b = GLOW[self.g]
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>{grad("metal", METALS[self.m])}{grad("trim", METALS[self.t])}{grad("wood", WOODS[self.w], False)}'
                f'<radialGradient id="bg" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient>'
                f'<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="6" dy="12" stdDeviation="9" flood-color="#000" flood-opacity="0.65"/></filter></defs>'
                f'<rect width="512" height="512" fill="url(#bg)"/><circle cx="256" cy="256" r="196" fill="none" stroke="{a}" stroke-width="2" opacity="0.55"/>'
                f'<g filter="url(#sh)" transform="translate({256 + dx} {256 + dy}) rotate({angle}) scale({scale}) translate(-256 -256)">{"".join(self.parts)}</g>'
                f'<rect x="4" y="4" width="504" height="504" fill="none" stroke="#000" stroke-width="8" opacity="0.45"/></svg>')


def flint_pistol(length=210, thick=30, **k):
    g = Gun(**k); g.grip(196, 236, 1.05, True); g.path(f"M190 232 L{190 + length * 0.72} 232 q12 0 12 14 q0 14 -12 14 L240 278 L190 284 Z", "wood")
    g.bar(214, 206, length, thick); g.bar(214 + length - 10, 202, 16, thick + 8, "trim"); g.bar(300, 204, 14, thick + 4, "trim"); g.flintlock(218, 214); g.guard(206, 280)
    return g

def revolver(barrel=150, thick=28, cyl=74, cylh=72, s=1.0, extra=None, bird=False, **k):
    g = Gun(**k); g.grip(176, 238, s, bird)
    if extra == "saber": g.path(f"M196 286 Q330 330 492 268 Q388 306 262 268 Z", "trim")
    if extra == "grape": g.bar(268, 246, barrel - 26, 26, "trim", 6)
    g.bar(254, 204, barrel, thick); g.bar(254, 204 + thick - 2, max(20, barrel - 34), 13); g.path(f"M{254 + barrel - 20} 204 l4 -14 l10 0 l2 14 Z", "metal")
    g.path("M158 196 L268 196 L268 210 L270 282 L200 288 L150 252 Z", "trim" if k.get("trim") in ("brass", "gold") and k.get("metal") != "steel" else "metal"); g.cylinder(182, 206, cyl, cylh); g.hammer(168, 206); g.guard(196, 284)
    if extra == "knuckle":
        for i in range(4): g.add(f'<circle cx="{118 + i * 9}" cy="{276 + i * 30}" r="19" fill="none" stroke="#0b0908" stroke-width="17"/><circle cx="{118 + i * 9}" cy="{276 + i * 30}" r="19" fill="none" stroke="url(#trim)" stroke-width="9"/>')
    if extra == "sight": g.bar(300, 180, barrel - 80, 14, "trim", 7)
    return g

def pepperbox(**k):
    g = Gun(**k); g.grip(190, 236, 1.05); g.bar(230, 192, 176, 84, "metal", 8)
    for y in (212, 234, 256): g.line(f"M236 {y} L400 {y}", w=5, op=0.6)
    g.bar(396, 188, 18, 92, "trim", 5); g.bar(214, 188, 24, 92, "trim", 5); g.hammer(214, 204); g.guard(202, 282); return g

def derringer(n=2, **k):
    g = Gun(**k); g.grip(214, 244, 0.95, True)
    for i in range(n): g.bar(222, 252 - 34 * (i + 1) + 4, 128, 32, "metal", 5)
    g.path("M196 206 l34 -10 l6 64 l-26 14 Z", "trim"); g.hammer(208, 214); g.guard(222, 276, 44, 28); return g

def slab_pistol(length=200, blade=False, **k):
    g = Gun(**k)
    if blade: g.path("M270 270 L470 262 Q420 296 270 290 Z", "trim")
    g.path("M176 250 L246 250 L222 392 Q188 404 158 386 Z", "wood"); g.bar(158, 196, length + 40, 56, "metal", 7); g.bar(158 + length + 34, 210, 34, 24, "trim"); g.line("M176 208 l0 32 M190 208 l0 32 M204 208 l0 32", w=5); g.bar(262, 206, 70, 16, "trim", 5); g.guard(244, 254); return g

def lever_pistol(**k):
    g = Gun(**k); g.grip(184, 232, 1.0, True); g.bar(230, 200, 214, 26); g.bar(230, 226, 196, 18, "trim", 8); g.path("M168 192 L252 192 L252 262 L190 268 Z", "trim")
    g.add(f'<path d="M206 266 q-4 60 34 62 q38 0 30 -40 L262 262" fill="none" stroke="#0b0908" stroke-width="18"/><path d="M206 266 q-4 60 34 62 q38 0 30 -40 L262 262" fill="none" stroke="url(#metal)" stroke-width="9"/>'); g.hammer(182, 204); return g

def musket(length=300, thick=20, bayonet=False, rest=False, **k):
    g = Gun(**k); g.stock(188, 226, 150, 50, 54); g.path(f"M180 226 L{180 + length * 0.86:.0f} 234 q8 14 -6 18 L250 268 L182 274 Z", "wood")
    if bayonet: g.path(f"M{198 + length - 24} 226 L{198 + length + 62} 222 L{198 + length - 24} 238 Z", "trim")
    g.bar(196, 214, length, thick, "metal", 4)
    for t in (0.38, 0.62, 0.84): g.bar(196 + length * t, 210, 12, thick + 26, "trim", 3)
    g.flintlock(204, 214); g.guard(196, 272, 48, 28)
    if rest: g.path("M386 246 l10 0 l26 118 l-12 4 Z M392 246 l10 0 l-22 122 l-12 -4 Z", "wood")
    return g

def rifle(length=270, kind="lever", scope=False, barrels=1, **k):
    g = Gun(**k); g.stock(186, 222, 150, 46, 56); g.bar(236, 204, length, 22, "metal", 4)
    if barrels == 2: g.bar(236, 226, length - 6, 22, "metal", 4)
    if kind == "lever": g.bar(236, 228, length - 46, 16, "metal", 7); g.path("M262 226 L366 226 L360 254 L262 256 Z", "wood")
    elif kind == "pump": g.bar(236, 228, length - 40, 16, "metal", 7); g.bar(306, 220, 92, 36, "wood", 10)
    elif kind != "double": g.path(f"M214 226 L{236 + length * 0.62:.0f} 228 q6 12 -6 18 L214 262 Z", "wood")
    g.path("M176 200 L256 200 L256 256 L186 266 L168 236 Z", "trim" if kind == "lever" else "metal")
    if kind == "lever": g.add('<path d="M196 262 q-14 56 22 58 q36 0 32 -40 L246 256" fill="none" stroke="#0b0908" stroke-width="18"/><path d="M196 262 q-14 56 22 58 q36 0 32 -40 L246 256" fill="none" stroke="url(#trim)" stroke-width="9"/>')
    else: g.guard(192, 264, 48, 28)
    if kind == "bolt": g.path("M196 214 l-8 44 l12 4 l12 -44 Z", "trim"); g.dot(192, 262, 10, "metal")
    if kind in ("lever", "double"): g.hammer(188, 208)
    if scope: g.bar(206, 160, 130, 26, "trim", 9); g.bar(196, 154, 22, 38, "metal", 6); g.bar(326, 152, 26, 42, "metal", 6); g.bar(230, 184, 12, 18); g.bar(300, 184, 12, 18)
    if kind == "mag": g.path("M250 254 L300 252 L316 330 L272 338 Z", "metal"); g.line("M262 276 l42 -4 M268 298 l42 -5", w=4)
    if kind == "drum": g.dot(286, 278, 46, "metal"); g.dot(286, 278, 16, "trim")
    return g

def shotgun(length=230, sawed=False, **k):
    g = Gun(**k)
    if sawed: g.grip(190, 226, 1.0, True)
    else: g.stock(186, 222, 150, 46, 56)
    g.bar(232, 196, length, 27, "metal", 5); g.bar(232, 221, length, 27, "metal", 5); g.path(f"M250 246 L{250 + min(130, length * 0.6):.0f} 246 q8 18 -10 22 L250 270 Z", "wood"); g.path("M172 200 Q200 184 246 194 L246 262 L186 266 Z", "trim"); g.hammer(190, 206); g.guard(190, 264, 54, 30); return g

def blunderbuss(length=210, pistol=False, bore=66, **k):
    g = Gun(**k)
    if pistol: g.grip(186, 234, 1.05, True)
    else: g.stock(180, 226, 146, 48, 54)
    x = 206 + length; g.path(f"M176 226 L{x - 50} 238 L{x - 60} 262 L240 272 L180 276 Z", "wood"); g.path(f"M196 206 L{x - 46} 212 Q{x - 14} 208 {x + 8} {222 - bore * 0.72:.0f} L{x + 24} {222 - bore * 0.72:.0f} L{x + 24} {222 + bore * 0.72:.0f} L{x + 8} {222 + bore * 0.72:.0f} Q{x - 14} 236 {x - 46} 234 L196 240 Z", "metal")
    g.bar(x + 8, 222 - bore * 0.78, 18, bore * 1.56, "trim", 5); g.bar(262, 205, 14, 34, "trim"); g.flintlock(206, 212); g.guard(196, 274, 50, 30); return g

def cannon(length=230, thick=76, **k):
    g = Gun(**k); g.stock(168, 228, 118, 44, 56); g.path(f"M160 184 L{170 + length} {190 + 8} L{170 + length} {190 + thick - 8} L160 {190 + thick + 8} Q136 228 160 184 Z", "metal")
    for t in (0.05, 0.42, 0.95): g.bar(164 + length * t, 182, 20, thick + 16, "trim", 5)
    g.bar(250, 272, 34, 62, "wood", 9); g.guard(190, 276, 46, 28); g.path("M176 184 q-4 -26 14 -30 l4 28 Z", "trim"); return g

def gatling(**k):
    g = Gun(**k); g.stock(168, 220, 118, 44, 56)
    for y in (186, 206, 226, 246): g.bar(230, y, 216, 18, "metal", 5)
    g.bar(410, 176, 20, 98, "trim", 5); g.bar(300, 176, 18, 98, "trim", 5); g.path("M150 178 L240 178 L240 272 L150 272 Q136 224 150 178 Z", "trim"); g.dot(192, 226, 26, "metal"); g.path("M186 240 l-26 60 l14 8 l30 -60 Z", "metal"); g.dot(166, 306, 14, "wood"); return g

def air_rifle(**k):
    g = rifle(280, "single", **k); g.dot(276, 288, 48, "trim"); g.bar(266, 230, 20, 20, "metal"); g.add('<circle cx="260" cy="270" r="11" fill="#fff" opacity="0.45"/>'); return g

def harpoon(pistol=False, **k):
    g = Gun(**k)
    g.path("M400 210 L492 219 L400 232 Z M430 219 l-40 -26 l8 26 l-8 26 Z", "trim"); g.bar(230, 214, 190, 12, "trim")
    if pistol: g.grip(190, 234, 1.05, True)
    else: g.stock(186, 224, 150, 48, 54)
    g.bar(196, 202, 176, 36, "metal", 6); g.path("M190 236 L330 238 L316 264 L190 276 Z", "wood"); g.guard(202, 272); g.add('<path d="M250 262 q30 80 -10 88 q-46 4 -30 -34 q20 -30 60 -10" fill="none" stroke="#0b0908" stroke-width="11"/><path d="M250 262 q30 80 -10 88 q-46 4 -30 -34 q20 -30 60 -10" fill="none" stroke="#d8c49a" stroke-width="5"/>'); return g

def axe_pistol(**k):
    g = flint_pistol(200, 28, **k); g.parts.insert(0, f'<path d="M330 236 L400 236 Q404 300 440 338 Q376 356 316 322 Q340 290 330 236 Z" fill="url(#metal)" {OUT}/>'); g.line("M334 318 Q376 340 424 332", "#fff", 5, 0.5); return g

def gauntlet(**k):
    g = Gun(**k); g.bar(250, 172, 200, 34, "metal", 5); g.bar(436, 166, 18, 46, "trim"); g.bar(236, 166, 24, 46, "trim")
    g.path("M96 206 L262 200 L276 296 L104 306 Q84 256 96 206 Z", "metal"); g.path("M262 196 L352 202 Q392 210 390 252 Q388 296 344 300 L270 300 Z", "metal")
    for y in (222, 246, 270): g.line(f"M300 {y} L384 {y}", w=5)
    for x in (128, 166, 204): g.line(f"M{x} 208 q10 46 2 92", w=5); g.dot(x + 14, 218, 5)
    g.path("M286 300 Q300 330 340 326 Q352 306 336 298 Z", "metal"); return g

def scrap(**k):
    g = Gun(**k); g.path("M96 268 L214 214 L226 252 L112 318 Q86 306 96 268 Z", "wood"); g.path("M206 196 L396 200 L430 172 L434 268 L396 240 L206 246 Z", "metal"); g.bar(236, 190, 16, 62, "trim"); g.bar(330, 192, 14, 56, "trim"); g.line("M120 270 l20 34 M140 260 l20 34 M160 250 l20 34", "#d8c49a", 7, 0.9)
    g.path("M430 186 l34 -10 l-14 22 Z M432 214 l40 2 l-36 14 Z M430 246 l30 18 l-34 0 Z", "trim"); g.path("M222 196 q-8 -34 14 -46 q4 22 6 44 Z", "trim"); return g

def gonne(**k):
    g = Gun(**k); g.bar(56, 232, 230, 26, "wood", 9); g.path("M262 206 L432 198 L440 192 L452 192 L452 296 L440 296 L432 290 L262 284 Q246 246 262 206 Z", "metal")
    for x in (274, 336, 404): g.bar(x, 196, 16, 98, "trim", 4)
    g.dot(296, 200, 9); g.line("M296 190 q-14 -26 10 -44", "#ffb454", 6, 0.95); return g

ICONS = {
    "pistola-chispa": (flint_pistol(), {}), "pistola-duelo": (flint_pistol(240, 22, metal="silver", wood="ebony", trim="silver", glow="royal"), {}), "pistola-caballeria": (flint_pistol(260, 34, metal="iron", wood="oak", glow="sand"), dict(scale=0.95)),
    "pistola-corta": (flint_pistol(130, 34, metal="steel", wood="cherry", glow="rust"), {}), "pistola-mecha": (flint_pistol(190, 36, metal="iron", wood="ash", trim="iron", glow="rust"), {}), "pistola-hacha": (axe_pistol(metal="steel", wood="oak", glow="sea"), dict(dx=-14)),
    "pistola-trabuco": (blunderbuss(170, True, 70, metal="brass", wood="walnut", trim="brass", glow="ember"), {}), "pistola-palanca": (lever_pistol(metal="blued", wood="cherry", trim="brass", glow="sand"), {}), "pistola-cargador": (slab_pistol(metal="blued", wood="ebony", trim="steel", glow="storm"), {}),
    "pistola-bayoneta": (slab_pistol(blade=True, metal="steel", wood="walnut", trim="silver", glow="storm"), dict(dx=-14)), "canon-de-mano": (slab_pistol(230, metal="iron", wood="ebony", trim="brass", glow="ember"), dict(scale=0.95, dx=-10)),
    "derringer": (derringer(metal="silver", wood="ivory", trim="brass", glow="royal"), dict(scale=1.15)), "pistola-bolsillo": (derringer(1, metal="steel", wood="walnut", trim="brass", glow="dusk"), dict(scale=1.2)), "pimentero": (pepperbox(metal="iron", wood="walnut", trim="brass", glow="rust"), {}),
    "guantelete-polvora": (gauntlet(metal="steel", trim="brass", glow="ember"), dict(dx=-6)), "pistola-arponera": (harpoon(True, metal="bronze", wood="oak", trim="steel", glow="sea"), dict(scale=0.94, dx=-24, dy=12)),
    "revolver": (revolver(metal="steel", wood="walnut", trim="steel", glow="dusk"), {}), "revolver-ligero": (revolver(120, 24, 64, 62, metal="blued", wood="cherry", trim="steel", glow="rust"), dict(scale=1.05)), "revolver-duelista": (revolver(170, 26, metal="silver", wood="ivory", trim="gold", glow="royal"), {}),
    "revolver-marina": (revolver(200, 22, 70, 64, metal="blued", wood="walnut", trim="brass", glow="sea", bird=True), dict(dx=-12)), "revolver-corto": (revolver(58, 28, 70, 66, 0.9, metal="blued", wood="ebony", trim="steel", glow="dusk"), dict(scale=1.18, dx=30)), "revolver-largo": (revolver(236, 24, extra="sight", metal="steel", wood="oak", trim="brass", glow="sand"), dict(scale=0.94, dx=-24)),
    "revolver-pesado": (revolver(180, 40, 88, 88, 1.1, metal="iron", wood="ebony", trim="iron", glow="ember"), dict(dx=-12)), "revolver-metralla": (revolver(170, 24, 84, 84, extra="grape", metal="blued", wood="cherry", trim="brass", glow="ember"), {}), "revolver-nudillera": (revolver(48, 24, 66, 60, 0.72, extra="knuckle", metal="steel", wood="walnut", trim="brass", glow="rust"), dict(scale=1.15, dx=26)),
    "revolver-sable": (revolver(150, 24, 70, 66, extra="saber", metal="blued", wood="walnut", trim="silver", glow="sea"), dict(scale=0.96, dx=-22)),
    "mosquete": (musket(), dict(scale=0.86, dx=-4)), "mosquete-bayoneta": (musket(280, 20, True, metal="steel", wood="cherry", trim="steel", glow="storm"), dict(scale=0.82, dx=-14)), "arcabuz": (musket(290, 34, rest=True, metal="iron", wood="ash", trim="iron", glow="rust"), dict(scale=0.86)), "jezail": (musket(330, 18, metal="blued", wood="ivory", trim="gold", glow="sand"), dict(scale=0.8, dx=-12)),
    "carabina-chispa": (musket(200, 22, metal="steel", wood="oak", glow="jungle"), dict(scale=1.0, dx=26, dy=-14)), "rifle": (rifle(280, "single", metal="blued", wood="walnut", trim="brass", glow="jungle"), dict(scale=0.84, dx=-4)), "rifle-palanca": (rifle(250, "lever", metal="blued", wood="walnut", trim="brass", glow="sand"), dict(scale=0.88)), "carabina": (rifle(190, "lever", metal="steel", wood="oak", trim="steel", glow="jungle"), dict(scale=1.0, dx=26, dy=-14)),
    "carabina-recortada": (rifle(130, "lever", metal="blued", wood="cherry", trim="brass", glow="rust"), dict(scale=1.05, dx=44, dy=-20)), "rifle-cerrojo": (rifle(280, "bolt", metal="steel", wood="walnut", trim="steel", glow="jungle"), dict(scale=0.84, dx=-4)), "rifle-mira": (rifle(290, "bolt", True, metal="blued", wood="ebony", trim="brass", glow="storm"), dict(scale=0.82, dx=-6, dy=8)),
    "rifle-doble": (rifle(250, "double", barrels=2, metal="blued", wood="cherry", trim="gold", glow="sand"), dict(scale=0.88)), "rifle-cargador": (rifle(240, "mag", metal="iron", wood="ebony", trim="steel", glow="storm"), dict(scale=0.88)), "rifle-pesado": (musket(330, 40, rest=True, metal="iron", wood="oak", trim="brass", glow="ember"), dict(scale=0.8, dx=-12)), "rifle-aire": (air_rifle(metal="steel", wood="walnut", trim="bronze", glow="sea"), dict(scale=0.84, dx=-4)),
    "arponero": (harpoon(metal="iron", wood="oak", trim="steel", glow="sea"), dict(scale=0.82, dx=-14)), "escopeta": (shotgun(metal="blued", wood="walnut", trim="steel", glow="dusk"), dict(scale=0.9)), "escopeta-corredera": (rifle(230, "pump", metal="iron", wood="walnut", trim="steel", glow="storm"), dict(scale=0.9)), "escopeta-recortada": (shotgun(120, True, metal="steel", wood="cherry", trim="brass", glow="rust"), dict(scale=1.15, dx=10)),
    "escopeta-tambor": (rifle(220, "drum", metal="iron", wood="oak", trim="brass", glow="ember"), dict(scale=0.92)), "trabuco": (blunderbuss(metal="brass", wood="walnut", trim="brass", glow="ember"), dict(scale=0.94)), "trabuco-hierro": (blunderbuss(220, False, 78, metal="iron", wood="oak", trim="iron", glow="rust"), dict(scale=0.9)),
    "canon-hombro": (cannon(metal="iron", wood="oak", trim="brass", glow="ember"), {}), "ametralladora": (gatling(metal="steel", wood="walnut", trim="brass", glow="storm"), dict(scale=0.95)), "chatarra-goblin": (scrap(metal="iron", wood="ash", trim="bone", glow="jungle"), dict(scale=1.05)), "culebrina": (gonne(metal="bronze", wood="oak", trim="iron", glow="rust"), dict(scale=0.98)),
    "viejo-confiable": (revolver(176, 28, metal="gold", wood="walnut", trim="gold", glow="holy"), {}), "palabra-de-gond": (shotgun(210, metal="iron", wood="ebony", trim="gold", glow="storm"), dict(scale=0.94)), "requiem-mezro": (revolver(180, 26, metal="silver", wood="ebony", trim="silver", glow="holy", bird=True), {}), "dona-paciencia": (rifle(300, "bolt", True, metal="blued", wood="ebony", trim="silver", glow="jungle"), dict(scale=0.8, dx=-8, dy=8)),
    "gemela-nyanzaru": (derringer(metal="gold", wood="ivory", trim="gold", glow="sea"), dict(scale=1.15)), "lengua-dendar": (pepperbox(metal="bronze", wood="scale", trim="gold", glow="venom"), {}), "corazon-picos": (blunderbuss(230, False, 80, metal="iron", wood="ebony", trim="gold", glow="lava"), dict(scale=0.88)),
}

if __name__ == "__main__":
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for name, (gun, place) in ICONS.items():
        # Las largas se quedaban pequeñas en el cuadro.
        if place.get("scale", 1) < 0.95: place = {**place, "scale": place["scale"] * 1.14}
        svg = gun.svg(**place)
        if "--svg" in sys.argv: (out / f"{name}.svg").write_text(svg)
        png = subprocess.run(["rsvg-convert", "-w", "512", "-h", "512"], input=svg.encode(), capture_output=True, check=True).stdout
        Image.open(io.BytesIO(png)).convert("RGB").resize((256, 256), Image.LANCZOS).save(out / f"{name}.webp", quality=86, method=6)
    print(len(ICONS), "iconos")
