// 2.13.1: el HUD no gasta de más. Nada de desenfocar el mapa, ni rehacerse al andar, ni tocar el DOM si está igual; ninguna animación sin fin.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
Object.assign(globalThis, { Hooks: { on() {}, once() {} }, CONFIG: { DND5E: {} }, ui: { notifications: {} }, ChatMessage: {}, foundry: { utils: { debounce: (f) => f, mergeObject: (a, b) => ({ ...a, ...b }), escapeHTML: String }, applications: { api: { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B } } }, game: { user: {}, settings: { get: () => null }, i18n: { lang: "es", localize: (k) => k, format: (k) => k } } });
for (const f of readdirSync(new URL("../styles/", import.meta.url)).filter(x => x.endsWith(".css"))) { const css = readFileSync(new URL(`../styles/${f}`, import.meta.url), "utf8"); assert.doesNotMatch(css, /backdrop-filter:\s*(?!none)/, `${f}: se recalcula en cada fotograma del mapa`); assert.doesNotMatch(css, /animation[^;}]*\binfinite\b/, f); }
const { onlyMoved, paint } = await import("../scripts/apps/hud.mjs");
assert.ok(onlyMoved({ _id: "t", x: 100, y: 200, rotation: 90 })); assert.ok(!onlyMoved({ x: 1, elevation: 10 })); assert.ok(!onlyMoved({ actorId: "b" })); assert.ok(!onlyMoved({ light: {} }));
let writes = 0; const el = { firstElementChild: {}, set innerHTML(v) { writes++; } };
assert.deepEqual([paint(el, "a"), paint(el, "a"), paint(el, "b"), paint(el, "a")], [true, false, true, true]); assert.equal(writes, 3); el.firstElementChild = null; assert.ok(paint(el, "a"), "si lo vaciaron, se vuelve a pintar");
console.log("HUD_PERF_OK");
