// La marca de iniciativa de Flash Rolls no se queda pegada (hacía que borrase las tarjetas de ataque de Midi).
import assert from "node:assert/strict";

const FLASH = "flash-rolls-5e", hooks = {};
globalThis.Hooks = { on: (h, f) => (hooks[h] ??= []).push(f) };
const fire = async (h, ...a) => { const r = (hooks[h] ?? []).map(f => f(...a)); await new Promise(ok => setTimeout(ok)); return r; };
const actor = (id, group, { owner = "ana", isOwner = true } = {}) => ({
  id, uuid: `Actor.${id}`, isOwner, writes: 0,
  flags: group ? { [FLASH]: { tempInitiativeConfig: { groupRollId: group }, tempAttackConfig: 1 } } : {},
  testUserPermission: (u) => u.id === owner,
  async unsetFlag(scope, key) { this.writes++; await null; delete this.flags[scope][key]; }
});
const marked = (a) => !!a.flags[FLASH]?.tempInitiativeConfig;
const gm = { id: "dj", isGM: true };
const list = [];
const actors = { get: (id) => list.find(a => a.id === id), [Symbol.iterator]: () => list[Symbol.iterator]() };
let on = true;
globalThis.game = { user: gm, users: { activeGM: gm }, actors, messages: [{ flags: { [FLASH]: { isGroupRoll: true, groupRollId: "viva" } } }], modules: { get: () => ({ active: on }) } };
const { registerFlashGuard } = await import("../scripts/flash-guard.mjs");

// Sin Flash Rolls no hace nada.
on = false; registerFlashGuard(); assert.deepEqual(hooks, {}); on = true;

// Al cargar: fuera las de peticiones que ya no están en el chat; las vivas esperan.
const stale = actor("a", "muerta"), live = actor("b", "viva"), clean = actor("c");
list.push(stale, live, clean);
registerFlashGuard(); await new Promise(ok => setTimeout(ok));
assert.equal(marked(stale), false); assert.equal(marked(live), true); assert.equal(clean.writes, 0);
assert.equal(stale.flags[FLASH].tempAttackConfig, 1, "lo demás de Flash no se toca");

// Atacar con la iniciativa a medias: la marca se va antes de que salga la tarjeta, y no se frena el ataque.
assert.deepEqual(await fire("dnd5e.preUseActivity", { actor: live }), [undefined]);
assert.equal(marked(live), false);

// Tirar la iniciativa no la quita (Flash la necesita); cualquier otra tirada, sí, venga del actor o de una actividad.
const c = actor("d", "viva"); list.push(c);
assert.deepEqual(await fire("dnd5e.preRoll", { subject: c, hookNames: ["initiativeDialog", "abilityCheck", "d20Test", ""] }), [undefined]);
assert.equal(marked(c), true);
await fire("dnd5e.preRoll", { subject: { actor: c }, hookNames: ["attack", "d20Test", ""] });
assert.equal(marked(c), false); assert.equal(c.writes, 1);

// Ficha suelta: la suya y la del original.
const base = actor("e", "viva"), token = actor("e", "viva"); token.uuid = "Scene.x.Token.y.Actor.e"; list.push(base);
await fire("dnd5e.preUseActivity", { actor: token });
assert.equal(marked(base), false); assert.equal(marked(token), false);

// Quien no es dueño no escribe.
const other = actor("f", "viva", { isOwner: false });
await fire("dnd5e.preUseActivity", { actor: other }); assert.equal(other.writes, 0);

// Se borra el mensaje de la petición, o se va el jugador.
const g = actor("g", "uno"), h = actor("h", "dos", { owner: "luis" }); list.push(g, h);
await fire("deleteChatMessage", { flags: { [FLASH]: { groupRollId: "uno" } } }); assert.equal(marked(g), true, "una tirada suelta no cuenta");
await fire("deleteChatMessage", { flags: { [FLASH]: { isGroupRoll: true, groupRollId: "uno" } } });
assert.equal(marked(g), false); assert.equal(marked(h), true);
await fire("userConnected", { id: "luis" }, true); assert.equal(marked(h), true);
await fire("userConnected", { id: "luis" }, false); assert.equal(marked(h), false);
console.log("flash-guard.test.mjs: ALL PASSED");
