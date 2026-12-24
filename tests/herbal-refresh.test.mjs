// Refrescar las fichas del Herbolario ya repartidas (2.6.3): pasa nombre y descripción al idioma actual sin tocar
// cantidad, cargas ni identificación; respeta los nombres puestos a mano y las hierbas sin identificar.
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setLang } from "./herbal-i18n.test.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
globalThis.Hooks ??= { on() {}, once() {} };
const { refreshHerbalItems } = await imp("scripts/herbolario/refresh.mjs");
const { herbItemData } = await imp("scripts/herbolario/data/hamund-herbs.mjs");
const { hmItemData } = await imp("scripts/herbolario/data/herbal-medicine.mjs");
const { mpPotionItemData, mpIngredientItemData } = await imp("scripts/herbolario/data/medica-plantarum.mjs");
const { AD_HERB_ITEMS, ad_herbItemData } = await imp("scripts/herbolario/data/amethyst-dragon-herbalism.mjs");
const { adFloraItemData } = await imp("scripts/herbolario/data/amethyst-dragon-flora.mjs");
const { potionItemData } = await imp("scripts/herbolario/data/potions.mjs");
const { remedyItemData } = await imp("scripts/herbolario/data/remedies.mjs");
const { hamundExtraDocs } = await imp("scripts/herbolario/data/hamund-extras.mjs");
const { herbalToolsDocs } = await imp("scripts/herbolario/items-pack.mjs");

const mk = (data, extra = {}) => {
  const item = structuredClone({ ...data, ...extra, system: { ...data.system, ...(extra.system ?? {}) }, flags: { ...data.flags, ...(extra.flags ?? {}) } });
  item.patches = [];
  item.update = async (p) => { item.patches.push(p); };
  return item;
};
setLang("es");
const items = {
  fanana: mk(herbItemData("fanana", 3), { system: { quantity: 3, uses: { max: "6", spent: 1, autoDestroy: true } } }),
  nofall: mk(herbItemData("nofallLeaves", 2)),
  tincture: mk(herbItemData("fanana", 1, { tincture: true })),
  custom: mk(herbItemData("ghostLeaf", 1), { name: "La hoja de Mara" }),
  unidentified: mk(herbItemData("ghostLeaf", 1), { name: "Hierba sin identificar (Rara)", system: { identified: false }, flags: { "armas-ampliadas": { hamundHerb: "ghostLeaf", identified: false } } }),
  flora: mk(adFloraItemData("ad_hellPepper")),
  hm: mk(hmItemData("hmAllnight")),
  mpIng: mk(mpIngredientItemData("kudzu")),
  mpPot: mk(mpPotionItemData("mpAnimalFriendship", 1, { dcMod: 2 })),
  ad: mk(ad_herbItemData(AD_HERB_ITEMS.find(e => e.id === "ad-alc-ale"), "armas-ampliadas")),
  extra: mk(hamundExtraDocs()[0]),
  tool: mk(herbalToolsDocs()[0]),
  potion: mk(potionItemData("explorer_1")),
  remedy: mk(remedyItemData("malaria")),
  // Veneno dado con la 2.7.4: sin efecto en la ficha ni salvación enlazada.
  oldPoison: (() => {
    const d = structuredClone(herbItemData("pfr_bloodspinePoison", 1));
    delete d.effects;
    const act = Object.values(d.system.activities)[0];
    act.type = "utility"; delete act.save; act.effects = []; act.uses = { spent: 0, max: "", recovery: [] };
    const it = mk(d, { system: { quantity: 4 } });
    it.effects = [];
    it.created = [];
    it.createEmbeddedDocuments = async (type, docs, opts) => { it.created.push({ type, docs, opts }); return docs; };
    return it;
  })(),
  sword: { name: "Espada", system: {}, flags: {}, patches: [], update: async (p) => { sword.patches.push(p); } }
};
const sword = items.sword;
const actor = { items: Object.values(items) };
const lang = (l) => { setLang(l); globalThis.game.actors = [actor]; globalThis.game.items = []; };
lang("es");

// En español no hay nada que cambiar.
assert.equal((await refreshHerbalItems({ dryRun: true })).updated, 1, "en español solo el veneno de la 2.7.4 necesita ponerse al día");

lang("en");
const dry = await refreshHerbalItems({ dryRun: true });
assert.equal(dry.updated, 14, "simulación: cuenta sin tocar nada");
assert.ok(Object.values(items).every(i => i.patches.length === 0));
const res = await refreshHerbalItems();
assert.equal(res.updated, 14);
const p = (k) => Object.assign({}, ...items[k].patches);
assert.equal(p("fanana").name, undefined, "mismo nombre en los dos idiomas: no cambia");
assert.equal(p("nofall").name, "Nofall Leaves");
assert.match(p("fanana")["system.description.value"], /It has 1d6 charges/);
for (const k of Object.keys(items)) for (const key of Object.keys(p(k))) assert.ok(["name", "system.description.value", "system.activities"].includes(key), `${k}: solo nombre, descripción y acciones (no ${key})`);
// El veneno de la 2.7.4 recibe su salvación con el efecto enlazado y el efecto en la ficha, sin tocar la cantidad.
{
  const it = items.oldPoison;
  const acts = p("oldPoison")["system.activities"];
  const act = Object.values(acts)[0];
  assert.equal(act.type, "save");
  assert.equal(act.effects[0].onSave, false);
  assert.deepEqual(act.uses, { spent: 0, max: "", recovery: [] }, "conserva los usos propios de la acción");
  assert.equal(it.created.length, 1);
  assert.equal(it.created[0].type, "ActiveEffect");
  assert.deepEqual(it.created[0].docs[0].statuses, ["paralyzed"]);
  assert.equal(it.created[0].opts?.keepId, true, "con su id fijo, para que la acción lo encuentre");
  assert.equal(it.system.quantity, 4);
}
assert.equal(p("tincture").name, "Fanana tincture");
assert.equal(p("custom").name, undefined, "un nombre puesto a mano se respeta");
assert.ok(p("custom")["system.description.value"], "pero la descripción se refresca");
assert.equal(items.unidentified.patches.length, 0, "las hierbas sin identificar no se tocan");
assert.equal(p("flora").name, "Hell Pepper");
assert.equal(p("hm").name, "Allnight (wafer)");
assert.equal(p("mpIng").name, "Kudzu");
assert.equal(p("mpPot").name, "Potion of Animal Friendship");
assert.match(p("mpPot")["system.description.value"], /DC 15/, "conserva la CD con la que se elaboró");
assert.equal(p("ad").name, "Ale (AD)");
assert.equal(p("extra").name, "Tincture Master");
assert.equal(p("tool").name, "Herbalism Kit");
assert.match(p("potion")["system.description.value"], /Expedition potion/);
assert.match(p("remedy")["system.description.value"], /Herbal remedy/);
assert.equal(sword.patches.length, 0, "lo que no es del Herbolario no se toca");
console.log("herbal-refresh OK");
