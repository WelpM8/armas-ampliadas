/** Con el Bane Weapons 5e de verdad (1.1): todos los bonos del arma llegan, el del DJ se respeta y el motor no los repite. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), DIR = process.env.AA_BANE_PATH ?? path.resolve(HERE, "../../bane-weapons-5e");
if (!existsSync(path.join(DIR, "tests/world.mjs"))) { console.log("bane-link: SKIP (no está bane-weapons-5e al lado; AA_BANE_PATH para indicarlo)"); process.exit(0); }
const from = (f) => import(pathToFileURL(path.join(DIR, f)).href), { foe, midiCall, weapon, world } = await from("tests/world.mjs"), { exposeApi } = await from("scripts/api.mjs"); exposeApi();
Object.assign(foundry.utils, { escapeHTML: String, mergeObject: (a, b) => ({ ...a, ...b }), randomID: () => "x".repeat(16), hasProperty: () => false, setProperty() {} }); globalThis.canvas = {}; Object.assign(foundry.applications.api, { ApplicationV2: class {}, HandlebarsApplicationMixin: (B) => B });
const { baneSpecsOf, isBaneHandled, registerBaneBridge, syncWeaponBane } = await import("../scripts/bane-bridge.mjs"), { onPreDamage } = await import("../scripts/engine/damage.mjs");
const AA = "armas-ampliadas", BANE = "bane-weapons-5e", BW = globalThis.BaneWeapons;
const sword = (flags = {}, props = []) => { const w = weapon({ flags: { [AA]: flags } }); w.system.properties = new Set(props); return w; };
const hits = async (w, t) => ((await BW.damageBonus(midiCall(w, [foe(t)]))) ?? []).map(r => `${r.formula} ${r.options.type}`);
/** Lo que añade el motor de Armería contra ese objetivo (dados, sin el del arma). */
const engine = (w, t) => { const target = foe(t); game.user.targets = new Set([target]); const cfg = { subject: { item: w, actor: { name: "Ana", system: { abilities: { str: { mod: 3 } }, attributes: {} }, items: [], effects: [], statuses: new Set(), flags: {} } }, rolls: [{ base: true, parts: ["1d8", "@mod"], data: {}, options: { type: "slashing", types: ["slashing"] } }] }; onPreDamage(cfg); return cfg.rolls.flatMap(r => r.parts).filter(p => /\d*d\d/.test(p) && p !== "1d8").map(String); };

// 1. Tres orígenes en la misma arma, más el del DJ. Cada criatura recibe lo suyo, una vez.
{
  game.time.worldTime = 5000;
  const w = sword({ props: { aaSlaying: "undead" }, runestone: { key: "giantSlayer" } }, ["aaSlaying", "aaColdIron"]);
  await BW.CreateBaneWeapon(w.uuid, "undead", 10, 1, "radiant"); assert.equal(baneSpecsOf(w).length, 3); assert.deepEqual(engine(w, "undead"), ["2d6"], "sin entregar, lo tira el motor");
  assert.equal(await syncWeaponBane(w), true); assert.deepEqual(w.flags[BANE].linked.map(b => b.source), ["prop:aaSlaying", "rune:giantSlayer", "material:aaColdIron"].map(s => `${AA}:${s}`));
  assert.equal(w.flags[BANE].bane.dieFaces, 10, "el del DJ no se toca"); for (const s of ["prop:aaSlaying", "rune:giantSlayer", "material:aaColdIron"]) assert.ok(isBaneHandled(w, s), s); assert.ok(!isBaneHandled(w, "nybor:sacred"));
  for (const [t, want] of [["undead", ["1d10 radiant", "2d6 slashing"]], ["giant", ["2d6 slashing"]], ["fey", ["1d4 slashing"]], ["beast", []]]) { assert.deepEqual(await hits(w, t), want, t); assert.deepEqual(engine(w, t), [], `el motor no repite contra ${t}`); }
  const writes = world.writes; await syncWeaponBane(w); assert.equal(world.writes, writes, "sin cambios no escribe");
  // Se quita la runa y luego todo: el del DJ sigue.
  delete w.flags[AA].runestone; await syncWeaponBane(w); assert.equal(w.flags[BANE].linked.length, 2); w.system.properties = new Set(); await syncWeaponBane(w); assert.equal(w.flags[BANE].linked, undefined); assert.ok(w.flags[BANE].bane); assert.deepEqual(await hits(w, "undead"), ["1d10 radiant"]);
}
// 2. El aceite condensado acaba a los diez minutos, y un tipo escrito a mano cuenta igual que en el motor.
{
  game.time.worldTime = 0; const w = sword({ coatedOil: { id: "o", baseKey: "vampire", name: "Aceite", dmg: "1d6", creature: "undead", prep: "condensed", appliedWorldTime: 0 } });
  game.time.worldTime = 120; await syncWeaponBane(w); assert.equal(w.flags[BANE].linked[0].expiresAt, 600); assert.deepEqual(await hits(w, { value: "custom", custom: "No muerto" }), ["1d6 slashing"]);
  game.time.worldTime = 600; assert.deepEqual(await hits(w, "undead"), []); assert.ok(!isBaneHandled(w, "oil:o"));
}
// 3. Lo que guardó la versión anterior (en el sitio del DJ) pasa al suyo; al arrancar se pone al día solo.
{
  const w = sword({ props: { aaSlaying: "undead" }, baneSyncedSource: "prop:aaSlaying" }, ["aaSlaying"]); await BW.CreateBaneWeapon(w.uuid, "undead", 6, 2, "slashing", 0, { silent: true }); w.flags[AA].baneSyncedSource = "prop:aaSlaying"; game.actors = [{ items: [w] }];
  registerBaneBridge(); await new Promise(r => setTimeout(r, 20)); assert.equal(w.flags[BANE].bane, undefined); assert.equal(w.flags[AA].baneSyncedSource, undefined); assert.equal(w.flags[BANE].linked.length, 1); assert.deepEqual(await hits(w, "undead"), ["2d6 slashing"]);
}
// 4. Con Bane Weapons 1.0 (un solo sitio): si el DJ ya puso el suyo, no se pisa y lo tira el motor.
{
  const { linkBanes: _l, linkedBane: _b, ...old } = BW; globalThis.BaneWeapons = old; const w = sword({ props: { aaSlaying: "undead" } }, ["aaSlaying"]); await old.CreateBaneWeapon(w.uuid, "dragon", 8, 3, "fire");
  assert.equal(await syncWeaponBane(w), false); assert.equal(w.flags[BANE].bane.dieFaces, 8); assert.ok(!isBaneHandled(w, "prop:aaSlaying")); assert.deepEqual(engine(w, "undead"), ["2d6"]); globalThis.BaneWeapons = BW;
}
console.log("BANE_LINK_OK");
