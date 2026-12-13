// Arma improvisada (1.67): catálogo, reconstrucción con el constructor, aviso al DJ, ventana y paso previo al ataque.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, "scripts", rel)).href);
const flat = (o, p = "") => Object.entries(o).reduce((a, [k, v]) => { const key = p ? `${p}.${k}` : k; return v && typeof v === "object" && !Array.isArray(v) ? Object.assign(a, flat(v, key)) : (a[key] = v, a); }, {});
const ES = flat(JSON.parse(readFileSync(path.join(ROOT, "lang/es.json"), "utf8")));
const settings = new Map();
globalThis.foundry = {
  applications: { api: { ApplicationV2: class { constructor(o = {}) { this.options = o; } render() { return this; } }, DialogV2: {}, HandlebarsApplicationMixin: (B) => B } },
  utils: {
    escapeHTML: (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    mergeObject: (a, b) => ({ ...a, ...b }), deepClone: (x) => JSON.parse(JSON.stringify(x)), debounce: (f) => f,
    getProperty: (o, p) => p.split(".").reduce((x, k) => x?.[k], o),
    setProperty: (o, p, v) => { const ks = p.split("."), l = ks.pop(); let c = o; for (const k of ks) c = (c[k] ??= {}); c[l] = v; },
    randomID: () => Math.random().toString(36).slice(2, 18)
  }
};
globalThis.game = {
  i18n: { lang: "es", has: (k) => k in ES, localize: (k) => ES[k] ?? k, format: (k, d) => Object.entries(d ?? {}).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), ES[k] ?? k) },
  time: { worldTime: 1000 }, release: { generation: 14 },
  settings: { get: (m, k) => settings.get(k), set: async (m, k, v) => settings.set(k, v), register() {}, registerMenu() {} },
  user: { isGM: true, id: "gm" }, users: [], modules: { get: () => null }, packs: { get: () => null, contents: [] }
};
globalThis.CONFIG = { DND5E: { itemProperties: {}, weaponTypeMap: { simpleM: "melee", martialM: "melee", simpleR: "ranged", martialR: "ranged" },
  damageTypes: { bludgeoning: { label: "Contundente" }, piercing: { label: "Perforante" }, slashing: { label: "Cortante" }, fire: { label: "Fuego" }, cold: { label: "Frío" } } } };
globalThis.ChatMessage = { create: async () => ({}) };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
globalThis.Hooks = { on() {}, once() {}, callAll() {} };

const { CATALOG } = await imp("data/catalog.mjs");
const { buildItem } = await imp("build.mjs");
const { equipmentPool } = await imp("loot.mjs");


// 1. En el catálogo: simple cuerpo a cuerpo, 1d4 contundente, gratis, con «Cambiar objeto improvisado», fuera del botín.
{
  const e = CATALOG.find(c => c.id === "improvised-weapon");
  assert.ok(e, "existe en el catálogo");
  assert.equal(e.category, "simpleM");
  assert.deepEqual([e.damage.number, e.damage.die, e.damage.types[0]], [1, 4, "bludgeoning"]);
  assert.equal(Number(e.cost?.value) || 0, 0, "sin coste (la tienda descarta lo que cuesta 0)");
  const built = buildItem(e);
  assert.equal(built.flags["armas-ampliadas"].id, "improvised-weapon");
  assert.equal(built.system.activities.aaImprovise00000?.type, "utility", "actividad para cambiar el objeto");
  assert.ok(!equipmentPool("legendary", "weapon").some(x => x.entry?.id === "improvised-weapon"), "fuera del botín");
  assert.ok(!equipmentPool("legendary", "all").some(x => x.entry?.id === "improvised-weapon"));
}

// 1b. Foundry exige ids de 16 caracteres alfanuméricos: todas las actividades de todos los objetos del módulo.
{
  const { buildAll } = await imp("build.mjs");
  const bad = [];
  for (const [pack, docs] of Object.entries(buildAll())) {
    for (const d of docs) for (const id of Object.keys(d.system?.activities ?? {})) if (!/^[a-zA-Z0-9]{16}$/.test(id)) bad.push(`${pack}/${d.name}: ${id}`);
  }
  assert.deepEqual(bad, [], "ids de actividad de 16 caracteres");
}

// 2. De configuración a arma: normalizar, reconstruir con el constructor, borrar lo que sobra.
const { PROPERTIES } = await imp("data/properties.mjs");
const { isImprovised, normalizeImprovised, defaultImprovised, improvisedEntry, improvisedUpdate, applyImprovised, improvisedNoticeHTML, onImprovisedPreUse, setImprovisedDialog, improvisedRun, registerImprovised } = await imp("improvised.mjs");
function mkItem(actor = null) {
  const built = buildItem(CATALOG.find(c => c.id === "improvised-weapon"));
  const it = JSON.parse(JSON.stringify(built));
  Object.assign(it, { id: "imp1", actor, parent: actor });
  it.system.properties = new Set(it.system.properties ?? []);
  it.system.activities = new Map(Object.entries(it.system.activities ?? {}));
  it.updates = [];
  it.update = async (u) => { it.updates.push(u); return it; };
  it.getFlag = (ns, k) => it.flags?.[ns]?.[k];
  return it;
}
const actorWith = (...feats) => ({ id: "a1", name: "Kaelen", type: "character", items: feats.map((n, i) => ({ id: `f${i}`, name: n, type: "feat", system: {} })) });
{
  const item = mkItem(actorWith());
  assert.equal(isImprovised(item), true);
  assert.equal(isImprovised({ flags: { "armas-ampliadas": { id: "club" } } }), false);
  const cfg = normalizeImprovised({ label: "  Pata de mesa ", die: 8, type: "bludgeoning", thrown: true, proficient: true, props: ["aaBrutal", "aaDisarm", "aaFlexible", "nope", "aaBrutal"], values: {} });
  assert.equal(cfg.label, "Pata de mesa");
  assert.deepEqual(cfg.props, ["aaBrutal", "aaDisarm", "aaFlexible"], "solo propiedades conocidas, sin repetir");
  assert.equal(cfg.values.aaFlexible, "1d4", "valor por defecto del dado");
  assert.equal(normalizeImprovised({ die: 7 }).die, 4, "dado no válido → 1d4");
  assert.equal(normalizeImprovised({ type: "nonsense" }).type, "bludgeoning");
  assert.deepEqual(Object.keys(normalizeImprovised({ props: ["aaBrutal"], values: { aaFlexible: "1d6" } }).values), [], "valores solo de las elegidas");
  assert.equal(normalizeImprovised({ die: 6, props: ["ver"] }).values.ver, "1d8", "Versátil: el dado siguiente");

  const entry = improvisedEntry(cfg);
  assert.equal(entry.id, "improvised-weapon");
  assert.deepEqual(entry.range, { value: 20, long: 60 });

  const up = improvisedUpdate(item, cfg);
  assert.equal(up.name, "Pata de mesa (improvisada)");
  assert.equal(up["system.damage.base"].denomination, 8);
  assert.deepEqual(up["system.damage.base"].types, ["bludgeoning"]);
  assert.deepEqual([up["system.range.value"], up["system.range.long"]], [20, 60]);
  assert.ok(up["system.properties"].includes("thr") && up["system.properties"].includes("aaBrutal"));
  assert.equal(up["system.proficient"], 1);
  assert.ok(up["system.activities.aaDisarm00000000"] && up["system.activities.aaFlexible000000"], "actividades de las propiedades");
  assert.ok(up["system.activities.aaImprovise00000"], "y la de cambiar el objeto");
  assert.equal(up["flags.armas-ampliadas.props.aaFlexible"], "1d4");
  assert.deepEqual(up["flags.armas-ampliadas.improvised"], cfg);
  const melee = improvisedUpdate(item, normalizeImprovised({}));
  assert.deepEqual([melee["system.range.value"], melee["system.range.long"]], [null, null], "cuerpo a cuerpo: sin alcance de arrojar");
  assert.equal(melee.name, ES["AA.Improvised.DefaultName"] ?? "Arma improvisada", "sin objeto: el nombre del catálogo");
  assert.equal(melee["system.proficient"], 0);

  // Quitar Desarmar borra su actividad y su valor; nunca el ataque ni «Cambiar objeto».
  item.system.activities = new Map(Object.entries(Object.fromEntries(Object.entries(up).filter(([k]) => k.startsWith("system.activities.")).map(([k, v]) => [k.slice(18), v]))));
  item.flags["armas-ampliadas"].props = { aaFlexible: "1d4" };
  const up2 = improvisedUpdate(item, normalizeImprovised({ ...cfg, props: ["aaBrutal"] }));
  assert.ok("system.activities.-=aaDisarm00000000" in up2 && "system.activities.-=aaFlexible000000" in up2);
  assert.ok(!("system.activities.-=aaImprovise00000" in up2) && !("system.activities.-=aaAttack00000000" in up2));
  assert.ok("flags.armas-ampliadas.props.-=aaFlexible" in up2);

  // En Foundry v14 se borra con ForcedDeletion (como unsetPath del módulo), no con «-=».
  class ForcedDeletion {}
  globalThis.foundry.data = { operators: { ForcedDeletion } };
  const up14 = improvisedUpdate(item, normalizeImprovised({ ...cfg, props: ["aaBrutal"] }));
  assert.ok(up14["system.activities.aaDisarm00000000"] instanceof ForcedDeletion, "actividad borrada con ForcedDeletion");
  assert.ok(up14["flags.armas-ampliadas.props.aaFlexible"] instanceof ForcedDeletion, "valor borrado con ForcedDeletion");
  assert.ok(!Object.keys(up14).some(k => k.includes("-=")), "sin «-=» en v14");
  delete globalThis.foundry.data;

  // Las 239 propiedades de arma, una a una con su valor por defecto, se reconstruyen sin error.
  const weaponProps = PROPERTIES.filter(p => p.kind === "weapon");
  assert.ok(weaponProps.length >= 239);
  for (const p of weaponProps) assert.doesNotThrow(() => improvisedUpdate(item, normalizeImprovised({ props: [p.key] })), p.key);

  // Competencia por defecto: con Camorrista de taberna / Tavern Brawler, sí.
  assert.equal(defaultImprovised(actorWith("Camorrista de taberna"), mkItem()).proficient, true);
  assert.equal(defaultImprovised(actorWith("Tavern Brawler"), mkItem()).proficient, true);
  assert.equal(defaultImprovised(actorWith("Atleta"), mkItem()).proficient, false);
  // Lo guardado manda.
  const saved = mkItem(actorWith());
  saved.flags["armas-ampliadas"].improvised = cfg;
  assert.deepEqual(defaultImprovised(saved.actor, saved), cfg);

  // applyImprovised actualiza el objeto con esa reconstrucción.
  const target = mkItem(actorWith());
  await applyImprovised(target, cfg);
  assert.equal(target.updates.length, 1);
  assert.equal(target.updates[0].name, "Pata de mesa (improvisada)");
}

// 3. Tarjeta privada al DJ cuando un jugador configura o cambia su objeto.
{
  const sent = [];
  globalThis.ChatMessage.create = async (data) => { sent.push(data); return data; };
  game.users = [{ id: "gm", isGM: true }, { id: "gm2", isGM: true }, { id: "p1", isGM: false }];
  const actor = actorWith();
  const item = mkItem(actor);
  const cfg = normalizeImprovised({ label: "Ancla", die: 8, type: "bludgeoning", props: ["aaBrutal", "hvy"] });
  const html = improvisedNoticeHTML(actor, item, cfg);
  assert.ok(html.includes("Kaelen") && html.includes("Ancla") && html.includes("1d8"), "quién, qué objeto y el dado");
  assert.match(html, /1d8 contundente/i, "el tipo de daño, con su nombre");
  assert.ok(html.includes(ES["AA.Prop.aaBrutal"]) , "cada propiedad por su nombre");
  game.user = { id: "p1", isGM: false };
  await applyImprovised(item, cfg);
  assert.equal(sent.length, 1, "jugador: aviso al DJ");
  assert.deepEqual(sent[0].whisper, ["gm", "gm2"], "solo a los DJ");
  item.flags["armas-ampliadas"].improvised = cfg;
  await applyImprovised(item, cfg);
  assert.equal(sent.length, 1, "misma configuración: sin aviso");
  game.user = { id: "gm", isGM: true };
  await applyImprovised(item, normalizeImprovised({ ...cfg, die: 12 }));
  assert.equal(sent.length, 1, "el DJ no se avisa a sí mismo");
  globalThis.ChatMessage.create = async () => ({});
}

// 4. La ventana: objeto, dado, tipo, casillas, buscador y lista de propiedades (D&D arriba, módulo debajo).
{
  const { improvisedDialogHTML, readImprovisedForm } = await imp("apps/improvised-dialog.mjs");
  const actor = actorWith();
  const item = mkItem(actor);
  const cfg = normalizeImprovised({ label: "Botella", die: 6, type: "slashing", thrown: true, props: ["aaBrutal", "aaFlexible", "fin"], values: { aaFlexible: "1d6" } });
  const html = improvisedDialogHTML(actor, item, cfg);
  assert.match(html, /<input[^>]*name="label"[^>]*value="Botella"/);
  for (const d of [4, 6, 8, 10, 12]) assert.match(html, new RegExp(`<input[^>]*type="radio"[^>]*name="die"[^>]*value="${d}"`), `1d${d}`);
  assert.match(html, /name="die" value="6" checked/, "el dado guardado, marcado");
  const typeSel = html.match(/<select name="type"[\s\S]*?<\/select>/)?.[0] ?? "";
  assert.ok(typeSel.indexOf('value="bludgeoning"') < typeSel.indexOf('value="fire"') && typeSel.indexOf('value="slashing"') < typeSel.indexOf('value="fire"'), "contundente, cortante y perforante primero");
  assert.match(typeSel, /value="slashing" selected/);
  assert.match(html, /name="thrown" checked/);
  assert.match(html, /name="proficient"(?! checked)/);
  assert.match(html, /name="keep"/);
  assert.match(html, /<input[^>]*type="search"[^>]*name="propSearch"/);
  const sys = html.indexOf('class="aa-imp-group is-system"'), mod = html.indexOf('class="aa-imp-group is-module"');
  assert.ok(sys > -1 && mod > sys, "D&D arriba, módulo debajo");
  for (const k of ["lgt", "fin", "hvy", "rch", "two", "ver"]) assert.ok(html.slice(sys, mod).includes(`value="${k}"`), k);
  assert.match(html, /name="props" value="aaBrutal" checked/);
  assert.match(html, /name="props" value="fin" checked/);
  assert.match(html, /name="value\.aaFlexible"[^>]*value="1d6"/, "las que llevan valor, con su campo");
  assert.doesNotMatch(html, /name="value\.aaBrutal"/, "las que no, sin campo");
  const modNames = [...html.slice(mod).matchAll(/class="aa-imp-name">([^<]*)</g)].map(m => m[1]);
  assert.deepEqual(modNames, [...modNames].sort((x, y) => x.localeCompare(y, "es")), "ordenadas por nombre");
  assert.match(html, /class="aa-imp-count"/, "contador de elegidas");
  assert.match(typeSel, />Cortante</, "tipos con mayúscula inicial");
  const summary = html.match(/<p class="aa-imp-chosen">([\s\S]*?)<\/p>/)?.[1] ?? "";
  assert.ok(summary.includes(ES["AA.Prop.aaBrutal"]) && summary.includes("1d6"), "resumen de las elegidas, con su valor");
  // Botón «Limpiar» (1.68.1): en la cabecera de las propiedades, de tipo botón (no envía ni ataca); apagado sin elegidas.
  const clearBtn = html.match(/<button[^>]*class="aa-imp-clear"[^>]*>/)?.[0] ?? "";
  assert.ok(clearBtn, "botón Limpiar");
  assert.match(clearBtn, /type="button"/);
  assert.doesNotMatch(clearBtn, /data-action=/, "no es una acción de la ventana (no la cierra)");
  assert.doesNotMatch(clearBtn, /disabled/, "con propiedades elegidas, activo");
  assert.ok(html.indexOf('class="aa-imp-clear"') < html.indexOf('class="aa-imp-list"'), "arriba, junto al contador");
  const emptyHtml = improvisedDialogHTML(actor, item, normalizeImprovised({ label: "Silla" }));
  assert.match(emptyHtml.match(/<button[^>]*class="aa-imp-clear"[^>]*>/)?.[0] ?? "", /disabled/, "sin elegidas, apagado");

  const read = readImprovisedForm({ label: "Ancla", die: "12", type: "bludgeoning", thrown: "on", props: ["aaBrutal", "aaFlexible"], "value.aaFlexible": "1d6", "value.aaBrutal": "x" });
  assert.deepEqual(read, { label: "Ancla", die: 12, type: "bludgeoning", thrown: true, proficient: false, props: ["aaBrutal", "aaFlexible"], values: { aaFlexible: "1d6" }, keep: false });
  assert.deepEqual(readImprovisedForm({ props: "aaBrutal" }).props, ["aaBrutal"], "una sola propiedad llega como texto");
}

// 5. Antes de atacar: corta el ataque, pide la configuración, reconstruye y relanza el mismo ataque.
{
  game.user = { id: "gm", isGM: true };
  const used = [];
  function armed(actor = actorWith()) {
    const it = mkItem(actor);
    for (const [id, a] of it.system.activities) {
      a.id = id; a.item = it;
      a.use = async (u, d, m) => { used.push({ id, u, d, m }); return true; };
    }
    it.system.attackModes = [{ value: "oneHanded" }, { value: "twoHanded" }];
    return it;
  }
  const atk = (it) => it.system.activities.get("aaAttack00000000");
  const chosen = normalizeImprovised({ label: "Silla", die: 10, props: ["hvy"] });
  let asked = [];
  setImprovisedDialog(async (actor, item, opts) => { asked.push(opts); return chosen; });

  // Sin configurar: corta, pregunta, aplica y relanza con las mismas opciones.
  let it = armed();
  let r = onImprovisedPreUse(atk(it), { attackMode: "twoHanded", event: null }, { configure: true }, { create: true });
  assert.equal(r, false, "corta el ataque");
  await improvisedRun();
  assert.deepEqual(asked.at(-1), { attack: true });
  assert.equal(it.updates.length, 1, "aplica la configuración");
  assert.equal(it.updates[0].name, "Silla (improvisada)");
  assert.equal(used.length, 1, "relanza el ataque");
  assert.deepEqual(used[0].u, { attackMode: "twoHanded", event: null, aaImprovisedReady: true });
  assert.deepEqual([used[0].d, used[0].m], [{ configure: true }, { create: true }], "con las mismas opciones de diálogo y mensaje");

  // Ya configurado en esta tirada: sigue.
  assert.equal(onImprovisedPreUse(atk(it), { aaImprovisedReady: true }), undefined);
  // «No volver a preguntar»: sigue.
  it.flags["armas-ampliadas"].improvised = normalizeImprovised({ ...chosen, keep: true });
  assert.equal(onImprovisedPreUse(atk(it), {}), undefined);

  // Cancelar la ventana: no ataca ni cambia nada.
  setImprovisedDialog(async () => null);
  it = armed(); used.length = 0;
  assert.equal(onImprovisedPreUse(atk(it), {}), false);
  await improvisedRun();
  assert.equal(it.updates.length, 0); assert.equal(used.length, 0);
  setImprovisedDialog(async (actor, item, opts) => { asked.push(opts); return chosen; });

  // Un modo que ya no existe tras reconstruir: se relanza sin modo.
  it = armed(); used.length = 0;
  it.update = async (u) => { it.updates.push(u); it.system.attackModes = [{ value: "oneHanded" }]; return it; };
  onImprovisedPreUse(atk(it), { attackMode: "twoHanded" });
  await improvisedRun();
  assert.equal(used[0].u.attackMode, undefined, "sin el modo que ya no tiene");

  // Arma normal, o arma improvisada sin dueño: nada.
  const club = { id: "aaAttack00000000", type: "attack", item: { flags: { "armas-ampliadas": { id: "club" } }, actor: actorWith() } };
  assert.equal(onImprovisedPreUse(club, {}), undefined);
  const loose = armed(null);
  assert.equal(onImprovisedPreUse(atk(loose), {}), undefined, "sin actor, no pregunta");

  // «Cambiar objeto improvisado»: pregunta con «Guardar», aplica y no ataca.
  it = armed(); used.length = 0;
  r = onImprovisedPreUse(it.system.activities.get("aaImprovise00000"), {});
  assert.equal(r, false);
  await improvisedRun();
  assert.deepEqual(asked.at(-1), { attack: false });
  assert.equal(it.updates.length, 1);
  assert.equal(used.length, 0, "no ataca");

  // El gancho se registra.
  const hooks = [];
  const prevOn = Hooks.on; Hooks.on = (name, fn) => hooks.push(name);
  registerImprovised();
  Hooks.on = prevOn;
  assert.ok(hooks.includes("dnd5e.preUseActivity"));
}

// 6. Pulsar atacar otra vez con la ventana abierta no abre otra (ni ataca dos veces).
{
  game.user = { id: "gm", isGM: true };
  let release;
  let opened = 0;
  setImprovisedDialog(() => { opened++; return new Promise(res => { release = res; }); });
  const it = mkItem(actorWith());
  const calls = [];
  for (const [id, a] of it.system.activities) { a.id = id; a.item = it; a.use = async (u) => { calls.push(u); return true; }; }
  const atk = it.system.activities.get("aaAttack00000000");
  assert.equal(onImprovisedPreUse(atk, {}), false);
  assert.equal(onImprovisedPreUse(atk, {}), false, "el segundo clic también se corta…");
  assert.equal(opened, 1, "…pero no abre otra ventana");
  release(normalizeImprovised({ die: 6 }));
  await improvisedRun();
  assert.equal(calls.length, 1, "un solo ataque");
  // Cerrada la ventana, se puede volver a preguntar.
  setImprovisedDialog(async () => null);
  assert.equal(onImprovisedPreUse(atk, {}), false);
  await improvisedRun();
}

// 7. En el HUD, «Cambiar objeto improvisado» lleva su icono (una silla), no el genérico.
{
  const { hudModel } = await imp("apps/hud.mjs");
  const actor = actorWith();
  const it = mkItem(actor);
  it.system.equipped = true;
  it.type = "weapon";
  actor.items.push(it);
  actor.items.contents = actor.items;
  actor.getFlag = () => undefined;
  const w = hudModel(actor).weapons.find(x => x.id === "imp1");
  assert.equal(w?.actions.find(a => a.activity === "aaImprovise00000")?.icon, "fa-solid fa-chair");
}

// 10. Atajos (1.69): objetos típicos y «se parece a…» un arma del compendio (regla del Manual del DJ).
{
  const { IMPROVISED_PRESETS, presetConfig, resembleOptions, resembleConfig } = await imp("improvised.mjs");
  const { improvisedDialogHTML } = await imp("apps/improvised-dialog.mjs");
  assert.ok(IMPROVISED_PRESETS.length >= 5, "varios objetos típicos");
  const leg = presetConfig("tableLeg");
  assert.equal(leg.label, ES["AA.Improvised.Preset.tableLeg"], "nombre en español");
  assert.deepEqual({ die: leg.die, type: leg.type }, { die: 4, type: "bludgeoning" });
  const rock = presetConfig("rock");
  assert.equal(rock.thrown, true, "la piedra se arroja");
  const beam = presetConfig("beam");
  assert.ok(beam.props.includes("two") && beam.props.includes("hvy") && beam.die >= 8, "la viga: pesada, a dos manos, más dado");
  for (const p of IMPROVISED_PRESETS) {
    const c = presetConfig(p.key);
    assert.deepEqual(normalizeImprovised(c).props, c.props, `${p.key}: propiedades válidas`);
    assert.ok(ES[`AA.Improvised.Preset.${p.key}`], `${p.key}: traducido`);
  }
  assert.equal(presetConfig("nada"), null);

  const opts = resembleOptions();
  assert.ok(opts.length > 100, "las armas cuerpo a cuerpo del compendio");
  assert.ok(opts.some(o => o.id === "dagger" && o.name === "Daga"));
  assert.ok(!opts.some(o => o.id === "improvised-weapon"), "no se parece a sí misma");
  assert.ok(!opts.some(o => o.id === "longbow"), "sólo cuerpo a cuerpo");
  assert.deepEqual(opts.map(o => o.name), [...opts.map(o => o.name)].sort((a, b) => a.localeCompare(b, "es")), "por nombre");
  const dag = resembleConfig("dagger");
  assert.deepEqual({ die: dag.die, type: dag.type, thrown: dag.thrown }, { die: 4, type: "piercing", thrown: true });
  assert.ok(dag.props.includes("fin") && dag.props.includes("lgt") && dag.props.includes("aaExecute"), "copia sus propiedades");
  assert.ok(!dag.props.includes("thr"), "arrojadiza va en su casilla, no como propiedad");
  const ls = resembleConfig("longsword");
  assert.equal(ls.die, 8);
  assert.equal(ls.values.ver, "1d10");
  assert.equal(ls.values.aaFlexible, "1d4", "y sus valores");
  assert.equal(resembleConfig("greatsword").die, 12, "2d6 se acerca con 1d12 (el máximo)");
  assert.equal(resembleConfig("greatclub").die, 8, "2d4 con 1d8");
  assert.equal(resembleConfig("longbow"), null);
  assert.deepEqual(normalizeImprovised(ls).props, ls.props, "todo válido para la improvisada");

  const html = improvisedDialogHTML(null, null, normalizeImprovised({}));
  const chips = [...html.matchAll(/<button type="button" class="aa-imp-preset" data-preset="([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual(chips, IMPROVISED_PRESETS.map(p => p.key), "un botón por objeto típico");
  assert.match(html, /<input[^>]*name="like"[^>]*list="aa-imp-like-list"/, "campo «Se parece a…» con lista");
  assert.match(html, /<datalist id="aa-imp-like-list"><option value="[^"]+" data-id="[^"]+">/);
  assert.ok(html.indexOf("aa-imp-preset") < html.indexOf('name="label"'), "los atajos, arriba");
}

console.log("improvised: all assertions passed");
