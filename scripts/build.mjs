/**
 * Del catálogo a objetos de dnd5e 6.1 (la forma de los datos sigue a `packs/_source/items` del sistema): armas,
 * armaduras, escudos, munición y conjuros, con sus actividades y una descripción con las propiedades explicadas.
 */
import { MAGIC_RARITIES, isMagicItem, magicRarity } from "./magic-items.mjs";
import { propIcon } from "./badges.mjs";
import { MODULE_ID, esc, loc } from "./constants.mjs";
import { applyTacticalRebalance } from "./data/rebalance.mjs";
import { CATALOG, SPECIAL } from "./data/catalog.mjs";
import { PROP } from "./data/properties.mjs";
import { SPELLS } from "./data/spells.mjs";
import { GEAR } from "./data/gear.mjs";
import { FB_FEATS } from "./data/faz-bindlestick.mjs";
import { PACKS, STD_DESC, STD_GEAR } from "./data/packs.mjs";
import { ITEM_ICONS } from "./data/icons.mjs";
import { LL_FIREARMS_SIMPLE_R, LL_FIREARMS_MARTIAL_R } from "./data/locked-loaded.mjs";
import { aeChange } from "./engine/util.mjs";
import { armorPropParts } from "./armor-props.mjs";
import { MAGIC_AMMO_FX } from "./data/magic-ammo-fx.mjs";
import { MAGIC_ARMOR_FX } from "./data/magic-armor-fx.mjs";
import { BREWS } from "./data/brews.mjs";
import { MAGIC_GEAR_FX } from "./data/magic-gear-fx.mjs";
import { FB_MARTIAL_R, FB_SIMPLE_R, fazAmmoOf } from "./data/faz-bindlestick.mjs";
import { GOND_WEAPONS } from "./data/firearms.mjs";
import { MAGIC_WEAPON_FX } from "./data/magic-weapon-fx.mjs";
import { fxChanges, magicEntry, magicParts } from "./magic-parts.mjs";
import { englishName, itemName } from "./names.mjs";
import { WHEN, rollMode, rollWhen } from "./roll-modes.mjs";

/* -------------------------------------------- */
/*  Utilidades                                  */
/* -------------------------------------------- */

function hash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/** Id estable de 16 caracteres para un objeto del catálogo. */
export const stableId = (id) => `aa${hash(id).toString(36)}${hash(`${id}#`).toString(36)}`.padEnd(16, "0").slice(0, 16);

const dice = (s) => { const m = String(s ?? "").match(/(\d+)d(\d+)/); return m ? { number: Number(m[1]), denomination: Number(m[2]) } : null; };
const damagePart = ({ number, denomination, types, bonus = "" }) => ({
  number, denomination, bonus, types, custom: { enabled: false, formula: "" }, scaling: { mode: "", number: null, formula: "" }
});
const BPS = ["bludgeoning", "piercing", "slashing"];

/** Redes: al impactar apresan. Cada una dice cómo se sale de ella en `Build.NetEscape`. */
const NETS = new Set(["net", "netcaster-crossbow", "ratcatchers-net", "net-launcher"]);
/** Lanzar la bomba pegajosa (salvación o apresado). */
export const STICKY = "aaStickyBomb0000";

/** Esqueleto común de una actividad (como las del sistema). */
function activity(_id, type, { name = "", activation = "action", range = {}, target = {}, extra = {} } = {}) {
  return foundry.utils.mergeObject({
    _id, type, name, sort: 0,
    activation: { type: activation, value: 1, condition: "", override: false },
    consumption: { targets: [], scaling: { allowed: false, max: "" }, spellSlot: true },
    description: { chatFlavor: "" },
    duration: { concentration: false, value: "", units: "inst", special: "", override: false },
    effects: [],
    range: { value: null, units: "", special: "", override: false, ...range },
    target: { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
      affects: { count: "", type: "", choice: false, special: "" }, prompt: true, override: false, ...target },
    uses: { spent: 0, recovery: [] }
  }, extra, { inplace: false });
}
const attackActivity = (_id, { name = "", activation = "action", melee = true, ability = "", includeBase = true, parts = [] } = {}) =>
  activity(_id, "attack", { name, activation, extra: {
    attack: { ability, bonus: "", critical: { threshold: null }, flat: false, type: { value: melee ? "melee" : "ranged", classification: "weapon" } },
    damage: { critical: { bonus: "" }, includeBase, parts }
  } });

/* -------------------------------------------- */
/*  Descripciones                               */
/* -------------------------------------------- */

const SYS = ["amm", "fin", "hvy", "lgt", "lod", "rch", "spc", "thr", "two", "ver", "ret", "sil"];
const propLabel = (key, entry) => {
  const name = PROP[key] ? loc(`Prop.${key}`) : SYS.includes(key) ? loc(`SysProp.${key}`) : (game?.i18n?.localize?.(globalThis.CONFIG?.DND5E?.itemProperties?.[key]?.label ?? key) ?? key);
  const v = entry.values?.[key];
  if ((key === "thr" || key === "amm") && entry.range) return `${name} (${loc("Build.Range")} ${entry.range.value}${entry.range.long ? `/${entry.range.long}` : ""})`;
  if (!v) return name;
  if (key === "aaScatter") return `${name} (${loc(`Scatter.${v.shape}`)} ${v.size})`;
  return `${name} (${v})`;
};

/** Las propiedades de una entrada del catálogo, en texto («Flexible (1d4), Versátil (1d10)»). */
export const propText = (entry) => [...entry.props].sort((a, b) => propLabel(a, entry).localeCompare(propLabel(b, entry), "es")).map(k => propLabel(k, entry)).join(", ");

function gearTypeLabel(entry) {
  const f = entry.folder ?? "";
  if (entry.kind === "weapon") return loc(`Build.WeaponCat.${entry.category ?? "martialM"}`);
  if (entry.kind === "armor") return loc(`Build.ArmorCat.${entry.category ?? "medium"}`);
  if (entry.kind === "shield") return loc("Build.GearType.equipment");
  if (entry.kind === "ammo") return loc("Build.GearType.ammo");
  if (f === "rings") return loc("Build.GearType.ring");
  if (f === "artifacts") return loc("Build.GearType.artifact");
  if (f === "fetishes") return loc("Build.GearType.fetish");
  if (f === "wondrous") return loc("Build.GearType.wondrous");
  if (f === "potions" || entry.subtype === "potion") return loc("Build.GearType.potion");
  if (f === "rods") {
    const en = String(entry.en ?? "").toLowerCase();
    if (en.includes("staff")) return loc("Build.GearType.staff");
    if (en.includes("wand")) return loc("Build.GearType.wand");
    return loc("Build.GearType.rod");
  }
  if (entry.kind === "tool") return loc("Build.GearType.tool");
  if (entry.kind === "loot") return loc("Build.GearType.loot");
  if (entry.kind === "consumable") return loc("Build.GearType.consumable");
  return loc("Build.GearType.equipment");
}

function itemMetaBar(entry, magic) {
  const pills = [];
  const typeLabel = gearTypeLabel(entry);
  if (typeLabel) pills.push(`<span class="aa-meta-pill aa-meta-type">${esc(typeLabel)}</span>`);
  if (entry.rarity && (magic || entry.rarity !== "common" || entry.book === "fimr" || entry.book === "nybor")) {
    const rKey = `Rarity.${entry.rarity}`;
    const rLabel = loc(rKey);
    pills.push(`<span class="aa-meta-pill aa-rarity-pill aa-r-${esc(entry.rarity)}">${esc(rLabel !== rKey ? rLabel : entry.rarity)}</span>`);
  }
  if (entry.attunement) {
    const att = entry.attunement === "required" ? loc("Build.Attunement") : entry.attunement === "optional" ? loc("Build.AttunementOptional") : `${loc("Build.Attunement")} (${entry.attunement})`;
    pills.push(`<span class="aa-meta-pill aa-meta-attune"><i class="fa-solid fa-sparkles"></i> ${esc(att)}</span>`);
  }
  if (entry.uses?.max) {
    const max = String(entry.uses.max);
    const uLabel = entry.kind === "consumable"
      ? (max === "1" ? loc("Build.UseSingle") : loc("Build.Uses", { max }))
      : loc("Build.Charges", { max });
    pills.push(`<span class="aa-meta-pill aa-meta-uses"><i class="fa-solid fa-bolt"></i> ${esc(uLabel)}</span>`);
  }
  if (entry.cursed) pills.push(`<span class="aa-meta-pill aa-meta-curse"><i class="fa-solid fa-skull"></i> ${esc(loc("Build.Cursed"))}</span>`);
  return pills.length ? `<div class="aa-item-meta">${pills.join("")}</div>` : "";
}

function formatInlineMd(s) {
  let out = esc(s);
  // La negrita puede llevar cursiva dentro («**dura el doble *Trepar***»).
  out = out.replace(/\*\*((?:[^*]|\*[^*]+\*(?!\*(?!\*)))+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
  return out;
}

/** Texto con formato sencillo (títulos, listas, tablas, negritas) a HTML. Lo usan las fichas y el manual. */
export function formatRichBody(rawText) {
  const txt = String(rawText ?? "").trim();
  if (!txt) return "";
  const curseMatch = txt.match(/(?:^|\n|\s)(Maldición|Maldita|Maldito|Curse)\s*:\s*([\s\S]+)$/i);
  const mainText = curseMatch ? txt.slice(0, curseMatch.index).trim() : txt;
  const curseText = curseMatch ? curseMatch[2].trim() : "";
  const out = [];

  if (mainText) {
    if (mainText.includes("\n")) {
      const lines = mainText.split(/\r?\n/);
      let i = 0;
      let firstPara = true;
      while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) { i++; continue; }
        if (line.startsWith("### ")) {
          out.push(`<h4 class="aa-item-subhead">${formatInlineMd(line.slice(4).trim())}</h4>`);
          i++;
        } else if (line.startsWith("- ")) {
          const items = [];
          while (i < lines.length && lines[i].trim().startsWith("- ")) {
            const text = formatInlineMd(lines[i].trim().slice(2).trim());
            // Una viñeta sangrada es una opción de la de arriba.
            if (/^\s{2,}-/.test(lines[i]) && items.length) items.at(-1).sub.push(`<li>${text}</li>`);
            else items.push({ text, sub: [] });
            i++;
          }
          out.push(`<ul class="aa-item-list">${items.map(x => `<li>${x.text}${x.sub.length ? `<ul class="aa-item-list">${x.sub.join("")}</ul>` : ""}</li>`).join("")}</ul>`);
        } else if (line.startsWith("|")) {
          const rows = [];
          while (i < lines.length && lines[i].trim().startsWith("|")) {
            rows.push(lines[i].trim());
            i++;
          }
          const parseRow = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
          const bodyRows = rows.filter((r) => !/^\|[\s:\-|]+\|$/.test(r));
          if (bodyRows.length) {
            const head = parseRow(bodyRows[0]).map((c) => `<th>${formatInlineMd(c)}</th>`).join("");
            const body = bodyRows.slice(1).map((r) => `<tr>${parseRow(r).map((c) => `<td>${formatInlineMd(c)}</td>`).join("")}</tr>`).join("");
            out.push(`<table class="aa-item-table"><thead><tr>${head}</tr></thead>${body ? `<tbody>${body}</tbody>` : ""}</table>`);
          }
        } else {
          const paraLines = [];
          while (i < lines.length) {
            const l = lines[i].trim();
            if (!l || l.startsWith("### ") || l.startsWith("- ") || l.startsWith("|")) break;
            paraLines.push(l);
            i++;
          }
          const pText = paraLines.join(" ");
          const cls = firstPara && lines.length > 1 && !pText.includes(":") ? ` class="aa-item-lead"` : "";
          firstPara = false;
          out.push(`<p${cls}>${formatInlineMd(pText)}</p>`);
        }
      }
    } else {
      const sentences = mainText.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¡¿+\d])/);
      const hasLabeled = sentences.some((s, idx) => idx > 0 && /^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9'()\/+\- ]{1,42}:\s+/.test(s));
      if (sentences.length >= 3 && mainText.length >= 220) {
        out.push(`<p class="aa-item-lead">${formatInlineMd(sentences[0])}</p>`);
        const rest = sentences.slice(1);
        if (hasLabeled) {
          let buf = [];
          let features = [];
          const flushBuf = () => {
            if (!buf.length) return;
            for (let j = 0; j < buf.length; j += 2) {
              out.push(`<p>${formatInlineMd(buf.slice(j, j + 2).join(" "))}</p>`);
            }
            buf = [];
          };
          const flushFeat = () => {
            if (!features.length) return;
            if (features.length === 1) {
              const [lbl, body] = features[0];
              out.push(`<p><strong>${esc(lbl)}:</strong> ${formatInlineMd(body)}</p>`);
            } else {
              out.push(`<ul class="aa-item-list">${features.map(([lbl, body]) => `<li><strong>${esc(lbl)}:</strong> ${formatInlineMd(body)}</li>`).join("")}</ul>`);
            }
            features = [];
          };
          for (const s of rest) {
            const m = s.match(/^([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ0-9'()\/+\- ]{1,42}):\s+([\s\S]+)$/);
            if (m) {
              flushBuf();
              features.push([m[1].trim(), m[2].trim()]);
            } else {
              flushFeat();
              buf.push(s);
            }
          }
          flushBuf();
          flushFeat();
        } else {
          for (let j = 0; j < rest.length; j += 2) {
            out.push(`<p>${formatInlineMd(rest.slice(j, j + 2).join(" "))}</p>`);
          }
        }
      } else {
        out.push(`<p>${formatInlineMd(mainText)}</p>`);
      }
    }
  }
  if (curseText) {
    out.push(`<div class="aa-item-curse"><strong><i class="fa-solid fa-skull"></i> ${esc(loc("Build.CurseLabel"))}:</strong> ${formatInlineMd(curseText)}</div>`);
  }
  return out.join("");
}

function describe(entry) {
  const refId = entry.baseId ?? entry.id;
  const magic = isMagicItem(entry);
  const parts = [];
  const meta = itemMetaBar(entry, magic);
  if (meta) parts.push(meta);
  if (SPECIAL.includes(refId)) parts.push(formatRichBody(loc(`Special.${refId}`)));
  else {
    const dk = `ItemDesc.${refId}`;
    const dv = loc(dk);
    if (dv && dv !== dk && dv !== `AA.${dk}`) parts.push(formatRichBody(dv));
    else if (entry.kind === "weapon" && entry.damage) {
      const dmg = entry.damage.bonus && !entry.damage.die ? String(entry.damage.bonus) : `${entry.damage.number ?? 1}d${entry.damage.die ?? 4}`;
      const ver = entry.versatile ? ` / ${entry.versatile.number ?? 1}d${entry.versatile.die}` : "";
      const dType = loc(`DamageType.${entry.damage.types?.[0] ?? "bludgeoning"}`);
      const cat = loc(`Build.WeaponCat.${entry.category ?? "martialM"}`);
      const rng = entry.range?.value ? ` (${loc("Build.Range")} ${entry.range.value}${entry.range.long ? `/${entry.range.long}` : ""} ft)` : "";
      parts.push(`<p>${esc(loc("Build.WeaponAutoDesc", { cat, dmg: `${dmg}${ver}`, type: dType, range: rng }))}</p>`);
    } else if (entry.kind === "armor" && entry.ac != null) {
      const cat = loc(`Build.ArmorCat.${entry.category ?? "medium"}`);
      parts.push(`<p>${esc(loc("Build.ArmorAutoDesc", { cat, ac: entry.ac }))}</p>`);
    } else if (entry.kind === "shield" && entry.ac != null) {
      parts.push(`<p>${esc(loc("Build.ShieldAutoDesc", { ac: entry.ac }))}</p>`);
    }
  }
  if (entry.maker) parts.push(`<p class="aa-maker"><i class="fa-solid fa-industry" inert></i> <strong>${esc(loc(`Maker.${entry.maker}.Name`))}.</strong> ${esc(loc(`Maker.${entry.maker}.Story`))}</p>`);
  const keys = [...entry.props].filter(k => PROP[k] || k === "hvy");
  if (entry.props.size) parts.push(`<p class="aa-props-summary"><strong>${esc(loc("Build.Props"))}:</strong> ${esc(propText(entry))}</p>`);
  if (keys.length) parts.push(`<dl class="aa-props">${keys.map(k => `<dt>${propIcon(k)} ${esc(propLabel(k, entry))}</dt><dd>${esc(loc(`PropDesc.${k}`))}</dd>`).join("")}</dl>`);
  if (entry.spikes) parts.push(`<div class="aa-item-rule">${esc(loc(entry.kind === "shield" ? "Build.ShieldBash" : "Build.Spikes", { damage: `${entry.spikes.number}d${entry.spikes.die}` }))}</div>`);
  if (entry.category?.startsWith("advanced")) parts.push(`<div class="aa-item-rule">${esc(loc("Build.Advanced"))}</div>`);
  if (entry.category?.startsWith("exotic")) parts.push(`<div class="aa-item-rule">${esc(loc("Build.Exotic"))}</div>`);
  const source = SOURCE_KEYS[entry.book] ?? "Build.Source";
  parts.push(`<p class="aa-source">${esc(loc(source, { name: entry.original ?? englishName(entry.en) }))}</p>`);
  return `<div class="aa-item-desc${magic ? " aa-item-magic" : ""}">${parts.join("")}</div>`;
}

const baseFlags = (entry, extra = {}) => ({ [MODULE_ID]: { id: entry.id, ...(entry.baseId ? { baseId: entry.baseId } : {}), source: entry.en, props: { ...entry.values },
  ...(entry.proposed ? { proposed: true } : {}), ...(entry.book ? { book: entry.book } : {}), ...(entry.replaceDamage ? { replaceDamage: true } : {}), ...(entry.extraDamage ? { extraDamage: entry.extraDamage } : {}), ...(entry.cursed ? { cursed: true } : {}), ...(entry.available ? { available: entry.available } : {}), ...(entry.llType ? { llType: entry.llType } : {}), ...(entry.gcAmmo ? { gcAmmo: entry.gcAmmo } : {}), ...(entry.gcAdvanced ? { gcAdvanced: true } : {}), ...(entry.gcAct ? { gcAct: entry.gcAct } : {}), ...(entry.fbMeta ? { fbMeta: entry.fbMeta, ...(entry.fbMeta.body ? { fbBody: entry.fbMeta.body } : {}), ...(entry.fbMeta.stock ? { fbStock: entry.fbMeta.stock } : {}), ...(entry.fbMeta.strReq ? { fbStrReq: entry.fbMeta.strReq } : {}), ...(entry.fbMeta.attachments?.length ? { fbAttachments: entry.fbMeta.attachments } : {}) } : {}), ...(entry.fbAmmo ? { fbAmmo: entry.fbAmmo } : {}), ...(entry.ghSpec ? { ghSpec: entry.ghSpec } : {}), ...extra } });

/* -------------------------------------------- */
/*  Armas                                       */
/* -------------------------------------------- */

const AMMO_FOR = {
  arrow: ["shortbow", "longbow", "composite-bow", "greatbow", "bowblade", "horn-bow", "warbow", "nyb-generals-bow", "nyb-godsend", "nyb-snowstorm"],
  crossbowBolt: ["light-crossbow", "hand-crossbow", "heavy-crossbow", "repeater-crossbow", "wristbow", "repeating-hand-crossbow", "chu-ko-nu", "nyb-false-shot", "nyb-whisper"],
  slingBullet: ["sling"], blowgunNeedle: ["blowgun"],
  firearmBullet: ["blackpowder-pistol", "blackpowder-repeater-rifle", "blackpowder-rifle", "blunderbuss"],
  metalShot: ["arquebus", "four-barrelled-pistol", "carbine", "rifled-musket", "musketoon", "flintlock-pistol"],
  bellowsCanister: ["flame-bellows", "frost-bellows", "storm-bellows", "dwarven-drakegun", "flame-thrower"],
  // Asinine
  rifleRound: ["nock-rifle", "crank-rifle", "turret-rifle"], shotgunShell: ["hydra-shotgun"], grenadeRound: ["grenade-launcher", "gyro-pistol"],
  cannonball: ["cannon"], ballistaBolt: ["hand-ballista"], harpoonRound: ["harpoon-rifle"]
};
// Asinine con munición de antes: pistolas y revólveres (cartuchos de papel), dardos (agujas de cerbatana), tirachinas.
AMMO_FOR.firearmBullet.push("hydra-pistol", "harmonica-pistol", "chain-revolver", "percussion-revolver");
AMMO_FOR.blowgunNeedle.push("dart-gun", "fukiya");
AMMO_FOR.slingBullet.push("slingshot", "staff-sling", "fimr-seeking-sling");
AMMO_FOR.firearmBullet.push("gc-arquebus", "gc-flintlock-pistol", "gc-musket", "gc-pocket-pistol", "gc-double-hunting-rifle", "gc-gatling-gun", "gc-harmonica-gun", "gc-howdah-pistol", "gc-hunting-rifle", "gc-lever-action-rifle", "gc-pepperbox", "gc-pistol", "gc-revolver", "gc-sniper-rifle", "gc-sniper-rifle-revolver", "gc-cowboys-sidearm", "gc-fancy-firearm", "gc-fiercebane-rifle", "gc-reapers-hand", "gc-seers-pistol", "gc-smoking-gun", "gc-songfire", "gc-travellers-rifle", "gc-wellspring-cannon");
AMMO_FOR.shotgunShell.push("gc-scattergun", "gc-shotgun", "gc-winters-breath");
AMMO_FOR.arrow.push("guarded-shortbow", "scoped-longbow", "heavy-draw-bow", "hunting-bow", "atlatl", "spring-loaded-javelin-thrower");
AMMO_FOR.crossbowBolt.push("bayonetted-light-crossbow", "mounted-heavy-crossbow", "two-shot-hand-crossbow", "arbalest", "windlass-crossbow", "double-crossbow", "crank-crossbow");
AMMO_FOR.blowgunNeedle.push("dart-blowpipe", "dart-caster", "fimr-addertongue");
AMMO_FOR.firearmBullet.push("cane-gun", "palm-pistol", "burst-rifle", "matchlock-musket", "wheel-lock-musket", "flintlock-musket", "duckfoot-pistol", "cavalry-pistol");
AMMO_FOR.shotgunShell.push("sawed-off-shotgun", "gond-grapeshot-revolver", "gond-storm-shotgun", "gond-last-word", "gond-flame-peak");
AMMO_FOR.firearmBullet.push(...GOND_WEAPONS.map(w => w.id).filter(id => !AMMO_FOR.shotgunShell.includes(id) && id !== "gond-harpoon-pistol"));
AMMO_FOR.harpoonRound.push("gond-harpoon-pistol");
AMMO_FOR.firearmBullet.push(...LL_FIREARMS_SIMPLE_R.map(w => w[0]), ...LL_FIREARMS_MARTIAL_R.map(w => w[0]));
AMMO_FOR.crossbowBolt.push("knightly-crossbow", "rogueish-crossbow", "assassins-crossbow", "clockwork-crossbow", "volatic-crossbow", "ghasts-kiss", "lifestealer-crossbow", "venomfang", "quickshot-crossbow", "enforcers-crossbow", "dragonbane-crossbow", "netcaster-crossbow", "handheld-ballista");
AMMO_FOR.arrow.push("stormcaller-longbow", "phantom-string-longbow", "tricksters-shortbow", "the-imitator", "whisperwind-bow", "snipers-longbow", "volleyshot-shortbow", "bladed-longbow", "boomerang-bow", "excessively-curved-bow");
AMMO_FOR.arrow.push("goblin-tooth-bow", "fimr-bow-five-peoples", "fimr-silverbow", "fimr-thunderbow", "fimr-silent-death", "fimr-soulshrieker");
AMMO_FOR.crossbowBolt.push("cackling-cracklebow");
AMMO_FOR.slingBullet.push("goblins-gambit");
AMMO_FOR.firearmBullet.push(
  "goblin-firestick",
  "aa-flintlock-pistol", "aa-dragoon", "aa-musket", "aa-blunderbuss", "aa-arquebus", "aa-carbine",
  "aa-break-action-pistol", "aa-break-action-rifle", "aa-shotgun", "aa-double-barrel-shotgun",
  "aa-lever-action-rifle", "aa-lever-action-shotgun", "aa-pump-action-shotgun", "aa-bolt-action-rifle", "aa-heavy-bolt-action-rifle",
  "aa-repeater-pistol", "aa-pepperbox", "aa-repeating-rifle", "aa-repeating-carbine", "aa-drum-fed-shotgun",
  "aa-automatic-pistol", "aa-revolver", "aa-hand-cannon", "aa-automatic-rifle", "aa-pistolblade",
  "aa-burst-rifle", "aa-anti-material-rifle", "aa-shoulder-cannon", "aa-rifleblade", "aa-nock-gun",
  "fimr-flintlock-pistol", "fimr-flintlock-rifle", "fimr-althares-gift"
);
AMMO_FOR.arrow.push("daikyu", "hankyu", "gh-composite-longbow", "gh-composite-shortbow");
AMMO_FOR.crossbowBolt.push("gh-arbalest", "gh-repeater-crossbow", "gh-repeater-crossbow-hand", "gh-repeater-crossbow-heavy", "toh-clockwork-crossbow");
AMMO_FOR.slingBullet.push("pellet-bow", "gh-repeater-slinger");
AMMO_FOR.blowgunNeedle.push("gh-repeater-needler");
AMMO_FOR.firearmBullet.push("gh-blackpowder-pistol", "gh-blackpowder-rifle", "toh-pistol", "toh-blunderbuss", "toh-dwarven-arquebus", "toh-dwarven-revolving-musket", "toh-musket");
AMMO_FOR.shotgunShell.push("gh-blunderbuss", "gh-hand-blunderbuss", "gh-dragon-pistol", "gh-dragon-rifle");
AMMO_FOR.bellowsCanister.push("gh-flame-bellows");
for (const w of [...FB_SIMPLE_R, ...FB_MARTIAL_R]) AMMO_FOR[fazAmmoOf(w.at(-1).fbMeta)].push(w[0]);
export const ammoTypeOf = (id) => Object.entries(AMMO_FOR).find(([, ids]) => ids.includes(id))?.[0] ?? null;
const IMG = (id, fallbackId = null) => ITEM_ICONS[id] ?? (fallbackId && ITEM_ICONS[fallbackId]) ?? "icons/weapons/swords/sword-guard.webp";

/** El daño de un arma de fuego usada como la que dice su propiedad (una culata, como una gran clava). Sin decirlo, 1d8. */
function meleeUsePart(id) {
  const as = CATALOG.find(e => e.id === id && e.kind === "weapon")?.damage;
  return damagePart({ number: as?.number ?? 1, denomination: as?.die ?? 8, types: as?.types ?? ["bludgeoning"], bonus: "@mod" });
}

function buildWeapon(source) {
  const magicDef = MAGIC_WEAPON_FX[source.id];
  const entry = weaponEntry(magicEntry(source, magicDef), magicDef);
  const melee = entry.category.endsWith("M");
  const props = new Set(entry.props);
  if (entry.id === "whipblade") props.add("ret");
  const acts = {};
  const dmg = entry.damage;
  // Macuahuitl: 1d4 cortante más al impactar. El cañón dracónico y la bomba pegajosa no atacan: piden una salvación.
  const extraParts = entry.id === "macuahuitl" ? [damagePart({ number: 1, denomination: 4, types: ["slashing"] })] : [];
  for (const p of entry.extraParts ?? []) extraParts.push(damagePart(p));
  if (entry.bonusDamage) {
    const bm = [entry.bonusDamage].flat().join(" ").match(/(\d+)d(\d+)\s+(\w+)/i);
    if (bm) extraParts.push(damagePart({ number: Number(bm[1]), denomination: Number(bm[2]), types: [bm[3].toLowerCase()] }));
  }
  if (!["dwarven-drakegun", "sticky-bomb"].includes(entry.id))
    acts.aaAttack00000000 = attackActivity("aaAttack00000000", { melee, ability: (props.has("aaCumbersome") || props.has("aaLLBulky") || (entry.fbMeta?.strReq > 0)) ? "str" : "", includeBase: !!dmg, parts: extraParts });
  // Actividades condicionales (contra tipo de criatura / golpe adicional)
  if (Array.isArray(entry.baneActs)) {
    const atkAbility = (props.has("aaCumbersome") || props.has("aaLLBulky") || (entry.fbMeta?.strReq > 0)) ? "str" : "";
    entry.baneActs.forEach((ba, i) => {
      const aid = `aaBane${String(i + 1).padStart(10, "0")}`;
      if (ba.kind === "save") {
        acts[aid] = activity(aid, "save", {
          name: loc(ba.nameKey),
          activation: ba.activation ?? "special",
          extra: {
            save: { ability: [ba.saveAbility ?? "wis"], dc: { calculation: "", formula: String(ba.dc ?? 15) } },
            damage: { onSave: "none", critical: { allow: false }, parts: [] }
          }
        });
      } else {
        const bParts = [...extraParts];
        if (ba.number && ba.die) bParts.push(damagePart({ number: ba.number, denomination: ba.die, types: [ba.type ?? "piercing"] }));
        const actObj = attackActivity(aid, { melee, ability: atkAbility, includeBase: !!dmg, parts: bParts });
        actObj.name = loc(ba.nameKey);
        if (ba.activation) actObj.activation.type = ba.activation;
        if (ba.bonus) actObj.attack.bonus = String(ba.bonus);
        if (ba.flavorKey) actObj.description.chatFlavor = loc(ba.flavorKey);
        acts[aid] = actObj;
      }
    });
  }
  const isGunEntry = !props.has("thr") && (props.has("aaLLReload") || props.has("aaLLReliability") || entry.book === "lockedLoaded" || props.has("aaBlackpowder") || (props.has("aaMisfire") && props.has("amm")) || ["firearmBullet", "metalShot", "rifleRound", "shotgunShell", "cannonball"].includes(ammoTypeOf(entry.id)));
  if (props.has("aaLLReload") || isGunEntry) acts.aaReload00000000 = activity("aaReload00000000", "utility", { name: loc("Build.Act.reload"), activation: entry.book === "gunpowderCodex" ? "bonus" : "action", extra: { activation: { condition: loc(entry.book === "gunpowderCodex" ? "Build.Act.gcReloadWhen" : "Build.Act.llReloadWhen") } } });
  if (props.has("aaLLReliability") || isGunEntry) acts.aaMaintain000000 = activity("aaMaintain000000", "utility", { name: loc("Build.Act.maintain"), activation: "special" });
  // Arcane Artillery: Apuntar (acción adicional) en las armas de fuego, y accionar el cerrojo (acción adicional) tras cada disparo. La palanca
  // y la corredera se accionan solas, con el propio ataque: si no, un rifle de palanca disparaba menos que una ballesta.
  if (isGunEntry && !melee) acts.aaAim00000000000 = activity("aaAim00000000000", "utility", { name: loc("Build.Act.aim"), activation: "bonus" });
  if (isGunEntry && /bolt-action|anti-material/.test(entry.id)) acts.aaCycleAction000 = activity("aaCycleAction000", "utility", { name: loc("Build.Act.cycleBolt"), activation: "bonus" });
  Object.assign(acts, galoreActivities(entry, props, melee), armouryActivities(entry, props, melee), asinineActivities(entry, props));
  if (entry.id === "improvised-weapon") acts.aaImprovise00000 = activity("aaImprovise00000", "utility", { name: loc("Improvised.ChangeAct"), activation: "special" });
  if (props.has("aaFlexible")) {
    const d = dice(entry.values.aaFlexible);
    acts.aaFlexible000000 = attackActivity("aaFlexible000000", { name: loc("Build.Act.flexible"), activation: "bonus", melee, includeBase: false,
      parts: [damagePart({ ...d, types: BPS })] });
  }
  // Repetidora y Repetición (L&L): un ataque más con la acción adicional.
  if (props.has("aaRepeater") || props.has("aaLLRepeating")) acts.aaRepeater000000 = attackActivity("aaRepeater000000", { name: loc("Build.Act.repeater"), activation: "bonus", melee });
  if (props.has("aaDisarm")) acts.aaDisarm00000000 = attackActivity("aaDisarm00000000", { name: loc("Build.Act.disarm"), melee: true, includeBase: false });
  if (props.has("aaDrag")) acts.aaDrag0000000000 = attackActivity("aaDrag0000000000", { name: loc("Build.Act.drag"), melee, includeBase: false });
  if (props.has("aaDeflect")) acts.aaDeflect0000000 = deflectActivity();
  // Grim Hollow: actividades tácticas de armas avanzadas
  if (props.has("aaDefending")) {
    acts.aaDefending00000 = activity("aaDefending00000", "utility", {
      name: loc("Build.Act.ghDefending"),
      activation: "reaction",
      extra: { activation: { type: "reaction", value: 1, condition: loc("Build.Act.ghDefendingWhen") } }
    });
  }
  if (props.has("aaDisarming")) {
    acts.aaDisarming00000 = attackActivity("aaDisarming00000", { name: loc("Build.Act.ghDisarming"), activation: "reaction", melee: true, includeBase: false });
  }
  if (props.has("aaEntangling")) {
    acts.aaEntangling0000 = activity("aaEntangling0000", "utility", {
      name: loc("Build.Act.ghEntangling"),
      activation: "bonus",
      extra: { activation: { type: "bonus", value: 1, condition: loc("Build.Act.ghEntanglingWhen") } }
    });
  }
  if (props.has("aaGuard")) {
    acts.aaGuard000000000 = attackActivity("aaGuard000000000", { name: loc("Build.Act.ghGuard"), activation: "reaction", melee: true, includeBase: false });
  }
  if (props.has("aaHafted")) {
    acts.aaHafted00000000 = attackActivity("aaHafted00000000", {
      name: loc("Build.Act.ghHafted"),
      activation: "bonus",
      melee: true,
      includeBase: false,
      parts: [damagePart({ number: 1, denomination: 4, types: ["bludgeoning"] })]
    });
  }
  if (props.has("aaSet")) {
    acts.aaSet00000000000 = activity("aaSet00000000000", "utility", {
      name: loc("Build.Act.ghSet"),
      activation: "bonus",
      extra: { activation: { type: "bonus", value: 1, condition: loc("Build.Act.ghSetWhen") } }
    });
  }
  if (props.has("aaTripping")) {
    acts.aaTripping000000 = activity("aaTripping000000", "save", {
      name: loc("Build.Act.ghTripping"),
      activation: "bonus",
      extra: { save: { ability: ["str"], dc: { calculation: "", formula: TRIP_DC } }, damage: { onSave: "none", parts: [] } }
    });
    acts.aaTripping000000.effects = [{ _id: stableId(`${entry.id}-trip`) }];
  }
  if (props.has("aaRestraining")) {
    acts.aaRestraining000 = activity("aaRestraining000", "utility", { name: loc("Build.Act.ghRestraining"), activation: "special",
      target: { affects: { count: "1", type: "creature", choice: false, special: "" } }, extra: { activation: { condition: loc("Build.Act.ghRestrainingWhen") } } });
    acts.aaRestraining000.effects = [{ _id: stableId(`${entry.id}-restrain`) }];
  }
  if (entry.fbMeta?.attachments?.some(a => a === "fbBayonet1h" || a === "fbBayonet2h")) {
    const bayDie = entry.fbMeta.attachments.includes("fbBayonet2h") ? 8 : 4;
    acts.aaFbBayonet00000 = attackActivity("aaFbBayonet00000", {
      name: loc("Build.Act.bayonet"), melee: true, ability: props.has("lgt") ? "" : "str", includeBase: false,
      parts: [damagePart({ number: 1, denomination: bayDie, types: ["piercing"] })]
    });
  }
  if (props.has("aaPopOutKnife")) acts.aaPopOutKnife000 = attackActivity("aaPopOutKnife000", { name: loc("Build.Act.popOutKnife"), melee: true, ability: "dex", includeBase: false,
    parts: [damagePart({ number: 1, denomination: 4, types: ["piercing"], bonus: "@mod" })] });
  if (props.has("aaPopOutSpear")) acts.aaPopOutSpear000 = attackActivity("aaPopOutSpear000", { name: loc("Build.Act.popOutSpear"), melee: true, includeBase: false,
    parts: [damagePart({ number: 1, denomination: 6, types: ["piercing"], bonus: "@mod" })] });
  if (props.has("aaSecretCompartment")) acts.aaSecretComp0000 = activity("aaSecretComp0000", "utility", { name: loc("Build.Act.secretCompartment"), activation: "bonus", target: { affects: { type: "self" } } });
  if (props.has("aaScatter")) acts.aaScatter0000000 = scatterActivity(entry, props);
  if (props.has("aaBasketHilt")) acts.aaBasketHilt0000 = attackActivity("aaBasketHilt0000", { name: loc("Build.Act.basketHilt"), activation: "action", melee: true, includeBase: false, parts: [damagePart({ number: 1, denomination: 4, types: ["bludgeoning"], bonus: "@abilities.str.mod" })] });
  if (props.has("aaMeleeUse")) acts.aaMeleeUse000000 = attackActivity("aaMeleeUse000000", { name: loc("Build.Act.meleeUse"), activation: "action", melee: true, includeBase: false, parts: [meleeUsePart(entry.values?.aaMeleeUse)] });
  if (entry.id === "bowblade" || entry.id === "bladed-longbow") acts.aaBowblade000000 = attackActivity("aaBowblade000000", { name: loc("Build.Act.bowblade"), melee: true, includeBase: false,
    parts: [damagePart({ number: 1, denomination: 6, types: ["slashing"], bonus: "@mod" })] });
  if (entry.archersAct === "stormcaller") acts.aaStormcaller000 = activity("aaStormcaller000", "save", { name: loc("Build.Act.stormcaller"), activation: "special",
    extra: { save: { ability: ["con"], dc: { calculation: "", formula: "14" } }, damage: { onSave: "half", parts: [damagePart({ number: 1, denomination: 10, types: ["lightning"] })] } } });
  if (entry.archersAct === "clockwork") acts.aaClockworkChg00 = attackActivity("aaClockworkChg00", { name: loc("Build.Act.clockworkCharged"), melee: false, includeBase: true,
    parts: [damagePart({ number: 2, denomination: 6, types: ["force"] })] });
  if (entry.archersAct === "phantom") acts.aaPhantomCover00 = attackActivity("aaPhantomCover00", { name: loc("Build.Act.phantomCover"), melee: false, includeBase: false,
    parts: [damagePart({ number: 1, denomination: 6, types: ["piercing"], bonus: "@mod" })] });
  if (entry.archersAct === "volatic") {
    acts.aaVolaticOver000 = activity("aaVolaticOver000", "save", { name: loc("Build.Act.volaticOvercharge"), activation: "bonus",
      target: { template: { count: "1", contiguous: false, type: "line", size: "50", width: "5", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "half", parts: [damagePart({ number: 8, denomination: 6, types: ["lightning"] })] } } });
    acts.aaVolaticOver000.consumption.targets = [{ type: "itemUses", target: "", value: "8", scaling: { mode: "", formula: "" } }];
  }
  if (entry.archersAct === "trickster") acts.aaTrickster00000 = activity("aaTrickster00000", "utility", { name: loc("Build.Act.trickster"), activation: "special", extra: { roll: { formula: "1d10", name: loc("Build.Act.trickster"), prompt: false, visible: true } } });
  if (entry.archersAct === "ghast") {
    acts.aaGhastKiss00000 = activity("aaGhastKiss00000", "save", { name: loc("Build.Act.ghastKiss"), activation: "special",
      extra: { save: { ability: ["con"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [] } } });
    acts.aaGhastKiss00000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.archersAct === "lifestealer") {
    acts.aaLifestealer000 = activity("aaLifestealer000", "heal", { name: loc("Build.Act.lifestealer"), activation: "special",
      target: { affects: { type: "self" } }, extra: { healing: damagePart({ number: 1, denomination: 10, types: ["temphp"] }) } });
    acts.aaLifestealer000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.archersAct === "imitator") {
    acts.aaImitator000000 = activity("aaImitator000000", "utility", { name: loc("Build.Act.imitator"), activation: "action", target: { affects: { type: "self" } } });
    acts.aaImitator000000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.archersAct === "venomfang") {
    acts.aaVenomfang00000 = activity("aaVenomfang00000", "save", { name: loc("Build.Act.venomfang"), activation: "special",
      extra: { save: { ability: ["con"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [damagePart({ number: 2, denomination: 10, types: ["poison"] })] } } });
    acts.aaVenomfang00000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.id === "aa-shoulder-cannon") acts.aaCannonLine0000 = activity("aaCannonLine0000", "save", { name: loc("Build.Act.cannonLine"), activation: "action",
    target: { template: { count: "1", contiguous: false, type: "line", size: "60", width: "10", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
    extra: { save: { ability: ["dex"], dc: { calculation: "dex", formula: "" } }, damage: { onSave: "half", parts: [damagePart({ number: 3, denomination: 10, types: ["bludgeoning"] })] } } });
  if (entry.id === "boomerang-bow") acts.aaBoomerang00000 = attackActivity("aaBoomerang00000", { name: loc("Build.Act.boomerangThrow"), melee: false, includeBase: false,
    parts: [damagePart({ number: 1, denomination: 6, types: ["bludgeoning"], bonus: "@mod" })],
    extra: { range: { value: 20, long: 60, units: "ft", reach: null } } });
  const effects = [];
  if (entry.archersAct === "ghast") {
    const eid = stableId("ghast-kiss-eff");
    effects.push({ _id: eid, name: loc("Build.Act.ghastKiss"), img: "icons/skills/toxins/poison-skull-green.webp", transfer: false, disabled: false,
      statuses: ["paralyzed", "poisoned"], changes: [], duration: { rounds: 3 }, description: loc("Special.ghasts-kiss"), flags: { [MODULE_ID]: { ghast: true } } });
    acts.aaGhastKiss00000.effects = [{ _id: eid }];
  }
  if (entry.archersAct === "venomfang") {
    const eid = stableId("venomfang-eff");
    effects.push({ _id: eid, name: loc("Build.Act.venomfang"), img: "icons/skills/toxins/poison-fangs-green.webp", transfer: false, disabled: false,
      statuses: ["poisoned"], changes: [], duration: { seconds: 60 }, description: loc("Special.venomfang"), flags: { [MODULE_ID]: { venomfang: true } } });
    acts.aaVenomfang00000.effects = [{ _id: eid }];
  }
  if (entry.gcAct === "cowboy") {
    acts.aaGcCowboy000000 = activity("aaGcCowboy000000", "utility", { name: loc("Build.Act.gcCowboy"), activation: "bonus", target: { affects: { type: "self" } } });
    acts.aaGcCowboy000000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.gcAct === "fancy") {
    effects.push({ _id: stableId("gc-fancy-cha"), name: loc("Build.GcFancyEffect"), img: IMG(entry.id), transfer: true, disabled: false,
      changes: [aeChange("system.abilities.cha.value", "add", "2")], flags: { [MODULE_ID]: { gcFancy: true } } });
  }
  if (entry.gcAct === "reaper") {
    effects.push({ _id: stableId("gc-reaper-init"), name: loc("Build.GcReaperEffect"), img: IMG(entry.id), transfer: true, disabled: false,
      changes: [aeChange("system.attributes.init.bonus", "add", "+1d10")], flags: { [MODULE_ID]: { gcReaper: true } } });
    acts.aaGcReapVamp0000 = attackActivity("aaGcReapVamp0000", { name: loc("Build.Act.gcReapVamp"), activation: "action", melee: true, includeBase: false,
      parts: [damagePart({ number: 3, denomination: 6, types: ["necrotic"] })] });
    acts.aaGcReapDisint00 = activity("aaGcReapDisint00", "save", { name: loc("Build.Act.gcReapDisint"), activation: "action",
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "18" } }, damage: { onSave: "none", parts: [damagePart({ number: 10, denomination: 6, bonus: "40", types: ["force"] })] } } });
    acts.aaGcReapFinger00 = activity("aaGcReapFinger00", "save", { name: loc("Build.Act.gcReapFinger"), activation: "action",
      extra: { save: { ability: ["con"], dc: { calculation: "", formula: "18" } }, damage: { onSave: "half", parts: [damagePart({ number: 7, denomination: 8, bonus: "30", types: ["necrotic"] })] } } });
  }
  if (entry.gcAct === "seer") {
    const eid = stableId("gc-seer-eff");
    effects.push({ _id: eid, name: loc("Build.Act.gcSeer"), img: IMG(entry.id), transfer: false, disabled: false,
      changes: [aeChange("system.attributes.senses.blindsight", "upgrade", "30")], duration: { seconds: 60 }, flags: { [MODULE_ID]: { gcSeer: true } } });
    acts.aaGcSeer00000000 = activity("aaGcSeer00000000", "utility", { name: loc("Build.Act.gcSeer"), activation: "bonus", target: { affects: { type: "self" } } });
    acts.aaGcSeer00000000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
    acts.aaGcSeer00000000.effects = [{ _id: eid }];
  }
  if (entry.gcAct === "smoking") {
    acts.aaGcSmoking00000 = activity("aaGcSmoking00000", "save", { name: loc("Build.Act.gcSmoking"), activation: "action",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "20", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["con"], dc: { calculation: "", formula: "17" } }, damage: { onSave: "half", parts: [damagePart({ number: 10, denomination: 10, types: ["necrotic"] })] } } });
    acts.aaGcSmoking00000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.gcAct === "songfire") {
    acts.aaGcSongfire0000 = activity("aaGcSongfire0000", "utility", { name: loc("Build.Act.gcSongfire"), activation: "special", target: { affects: { type: "self" } } });
  }
  if (entry.gcAct === "traveller") {
    acts.aaGcTraveller000 = activity("aaGcTraveller000", "utility", { name: loc("Build.Act.gcTraveller"), activation: "action", range: { value: 500, units: "ft" }, target: { affects: { type: "self" } } });
    acts.aaGcTraveller000.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  }
  if (entry.gcAct === "wellspring") {
    acts.aaGcWellspring00 = activity("aaGcWellspring00", "utility", { name: loc("Build.Act.gcWellspring"), activation: "special" });
  }
  if (props.has("aaTripping")) effects.push({ _id: stableId(`${entry.id}-trip`), name: loc("Build.Act.ghTripping"), img: "icons/svg/falling.svg", transfer: false, disabled: false,
    statuses: ["prone"], changes: [], description: loc("PropDesc.aaTripping"), flags: { [MODULE_ID]: { tripping: true } } });
  if (props.has("aaRestraining")) effects.push({ _id: stableId(`${entry.id}-restrain`), name: loc("Build.Act.ghRestraining"), img: "icons/svg/net.svg", transfer: false, disabled: false,
    statuses: ["restrained"], changes: [], description: loc("PropDesc.aaRestraining"), flags: { [MODULE_ID]: { restraining: true } } });
  if (props.has("aaLift")) effects.push({ _id: stableId(`${entry.id}-lift`), name: loc("Build.LiftEffect"), img: "icons/svg/net.svg", transfer: false, disabled: false,
    statuses: ["grappled"], changes: [], description: loc("PropDesc.aaLift"), flags: { [MODULE_ID]: { lift: true } } });
  if (NETS.has(entry.id)) {
    const _id = stableId(["net", "netcaster-crossbow"].includes(entry.id) ? "net-effect" : `${entry.id}-effect`);
    effects.push({ _id, name: loc("Build.NetEffect"), img: "icons/svg/net.svg", transfer: false, disabled: false, statuses: ["restrained"], changes: [],
      description: loc(`Build.NetEscape.${entry.id}`), flags: { [MODULE_ID]: { net: true } } });
    acts.aaAttack00000000.effects = [{ _id }];
  }
  if (entry.id === "sticky-bomb") {
    const _id = stableId("sticky-bomb-effect");
    effects.push({ _id, name: loc("Build.StickyEffect"), img: "icons/svg/net.svg", transfer: false, disabled: false, statuses: ["restrained"], changes: [],
      description: loc("Build.StickyEscape"), flags: { [MODULE_ID]: { sticky: true } } });
    acts[STICKY] = activity(STICKY, "save", { name: loc("Build.Act.stickyBomb"), range: { value: entry.range.value, long: entry.range.long, units: "ft" },
      target: { affects: { count: "1", type: "creature", choice: false, special: "" } },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "12" } }, damage: { onSave: "none", parts: [] }, effects: [{ _id }] } });
  }
  const magic = magicParts(entry, magicDef, IMG(entry.id), itemName(entry), buildTools);
  if (magic) { Object.assign(acts, magic.activities); effects.push(...magic.effects); }
  const uses = magic ? magic.uses : entry.uses;
  const versatile = dice(entry.values.ver);
  const ammo = props.has("amm") ? ammoTypeOf(entry.id) ?? (entry.fbMeta ? fazAmmoOf(entry.fbMeta) : null) : null;
  return {
    _id: stableId(entry.id), name: itemName(entry), type: "weapon", img: IMG(entry.id),
    system: {
      description: { value: describe(entry), chat: "" },
      identifier: entry.id, quantity: 1, weight: { value: entry.weight, units: "lb" }, price: entry.cost,
      attunement: entry.attunement ?? "", equipped: false, rarity: entry.rarity ?? "", identified: true,
      range: entry.range ? { value: entry.range.value, long: entry.range.long, units: "ft", reach: null }
        : { value: null, long: null, units: "ft", reach: props.has("rch") ? 10 : null },
      uses: uses ? { max: uses.max, recovery: uses.recovery ?? [], spent: magicDef?.empty ? Number(uses.max) : 0 } : { max: "", recovery: [], spent: 0 },
      damage: {
        base: dmg ? damagePart({ number: dmg.number, denomination: dmg.die, bonus: dmg.bonus ? String(dmg.bonus) : "", types: dmg.types }) : damagePart({ number: null, denomination: 0, types: [] }),
        versatile: versatile ? damagePart({ ...versatile, types: [] }) : damagePart({ number: null, denomination: 0, types: [] })
      },
      properties: [...props],
      proficient: null,
      type: { value: entry.category, baseItem: entry.base ?? entry.id },
      ammunition: ammo ? { type: ammo } : {},
      magicalBonus: entry.magicalBonus ?? null, mastery: "",
      activities: acts
    },
    effects,
    flags: baseFlags(entry)
  };
}

/** Lo que la tabla de armas mágicas cambia en la propia arma: daño que hace siempre, tipos que puede elegir y propiedades. */
function weaponEntry(entry, def) {
  if (!def) return entry;
  const out = { ...entry };
  if (def.dmg) { out.bonusDamage = null; out.extraParts = def.dmg.map(([number, denomination, type]) => ({ number, denomination, types: [type].flat() })); }
  if (def.types) out.damage = { ...out.damage, types: def.types };
  if (def.props) out.props = new Set([...out.props, ...def.props]);
  if (def.drop) out.props = new Set([...out.props].filter(p => !def.drop.includes(p)));
  if (def.reach) out.range = def.reach;
  if ("magic" in def) out.magicalBonus = def.magic;
  return out;
}

/** Actividades de las propiedades de Galore (y de sus armas especiales). */
function galoreActivities(entry, props, melee) {
  const acts = {};
  if (props.has("aaSplit")) {
    const d = dice(entry.values.aaSplit) ?? { number: 1, denomination: 6 };
    acts.aaSplitOffhand00 = attackActivity("aaSplitOffhand00", {
      name: loc("Build.Act.splitOffhand"),
      activation: "bonus",
      melee: true,
      includeBase: false,
      parts: [damagePart({ ...d, types: entry.damage?.types ?? ["slashing"] })]
    });
  }
  if (props.has("aaDouble")) {
    const d = dice(entry.values.aaDouble);
    acts.aaDouble00000000 = attackActivity("aaDouble00000000", { name: loc("Build.Act.double"), activation: "bonus", melee, includeBase: !d,
      parts: d ? [damagePart({ ...d, types: entry.damage?.types ?? [], bonus: "@mod" })] : [] });
  }
  if (props.has("aaTrap")) acts.aaTrapSpike00000 = attackActivity("aaTrapSpike00000", { name: loc("Build.Act.trapSpike"), melee: true, includeBase: false,
    parts: [damagePart({ number: 1, denomination: 4, types: ["piercing"], bonus: "@mod" })] });
  if (props.has("aaTrap")) acts.aaTrapSpike00000.activation.condition = loc("Build.Act.trapWhen");
  if (props.has("aaBlock")) acts.aaBlock000000000 = blockActivity();
  if (props.has("aaSwing")) acts.aaSwing000000000 = activity("aaSwing000000000", "utility", { name: loc("Build.Act.swing"), activation: "special" });
  if (props.has("aaPolearm")) {
    acts.aaPolearm0000000 = attackActivity("aaPolearm0000000", { name: loc("Build.Act.polearm"), activation: "bonus", melee: true, includeBase: false,
      parts: [damagePart({ number: 1, denomination: 4, types: ["bludgeoning"], bonus: "@mod" })] });
    acts.aaPolearm0000000.activation.condition = loc("Build.Act.polearmWhen");
  }
  if (props.has("aaReload")) acts.aaReload00000000 = activity("aaReload00000000", "utility", { name: loc("Build.Act.reload"), activation: "special",
    extra: { activation: { condition: loc("Build.Act.reloadWhen") } } });
  if (props.has("aaMisfire")) acts.aaRepair00000000 = activity("aaRepair00000000", "utility", { name: loc("Build.Act.repair"), activation: "action" });
  if (entry.id === "gladius") acts.aaUnarmed0000000 = attackActivity("aaUnarmed0000000", { name: loc("Build.Act.unarmed"), activation: "bonus", melee: true,
    includeBase: false, parts: [{ ...damagePart({ number: null, denomination: 0, types: ["bludgeoning"] }), custom: { enabled: true, formula: "1 + @mod" } }] });
  if (entry.id === "shikomizue") acts.aaScabbard000000 = attackActivity("aaScabbard000000", { name: loc("Build.Act.scabbard"), activation: "bonus", melee: true,
    includeBase: false, parts: [damagePart({ number: 1, denomination: 6, types: ["bludgeoning"] })] });
  if (entry.id === "dwarven-drakegun") {
    const drake = (id, name, template) => activity(id, "save", { name: loc(name), activation: "action",
      target: { template: { count: "1", contiguous: false, units: "ft", height: "", ...template }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "dex", formula: "" } },
        damage: { onSave: "half", parts: [damagePart({ number: 2, denomination: 6, types: ["acid"] }), damagePart({ number: 2, denomination: 6, types: ["fire"] })] } } });
    acts.aaDrakeCone00000 = drake("aaDrakeCone00000", "Build.Act.drakeCone", { type: "cone", size: "15", width: "" });
    acts.aaDrakeLine00000 = drake("aaDrakeLine00000", "Build.Act.drakeLine", { type: "line", size: "60", width: "5" });
  }
  return acts;
}

/** El modificador del Golpe de vuelta: una actividad de daño no tiene característica (su @mod es 0), así que va escrito. */
const returnMod = (entry, props) => props.has("fin") ? "max(@abilities.str.mod, @abilities.dex.mod)"
  : entry.category?.endsWith("R") ? "@abilities.dex.mod" : "@abilities.str.mod";

/** Actividades de las propiedades de Expanded Armoury. */
function armouryActivities(entry, props, melee) {
  const acts = {};
  if (props.has("aaDoubleHeaded")) {
    const d = dice(entry.values.aaDoubleHeaded) ?? { number: 1, denomination: 4 };
    const altType = entry.id === "toh-axespear" ? ["piercing"] : (entry.damage?.types ?? ["slashing"]);
    acts.aaDoubleHeaded00 = attackActivity("aaDoubleHeaded00", {
      name: loc("Build.Act.doubleHeaded"),
      activation: "bonus",
      melee: true,
      includeBase: false,
      parts: [damagePart({ ...d, types: altType, bonus: "@mod" })]
    });
  }
  if (props.has("aaDoubleEnded")) {
    const d = dice(entry.values.aaDoubleEnded) ?? { number: 1, denomination: 6 };
    const altType = entry.id === "swordstaff" ? ["bludgeoning"] : (entry.damage?.types ?? ["bludgeoning"]);
    acts.aaDoubleEnded000 = attackActivity("aaDoubleEnded000", {
      name: loc("Build.Act.doubleEnded"),
      activation: "bonus",
      melee: true,
      includeBase: false,
      parts: [damagePart({ ...d, types: altType, bonus: "@mod" })]
    });
  }
  if (props.has("aaBayonetted")) {
    const d = entry.damage ? { number: entry.damage.number, denomination: entry.damage.die } : { number: 1, denomination: 6 };
    acts.aaBayonet0000000 = attackActivity("aaBayonet0000000", {
      name: loc("Build.Act.bayonet"),
      activation: "action",
      melee: true,
      includeBase: false,
      parts: [damagePart({ ...d, types: ["piercing"], bonus: "@mod" })]
    });
  }
  if (props.has("aaParrying")) {
    acts.aaParrying000000 = activity("aaParrying000000", "utility", {
      name: loc("Build.Act.parrying"),
      activation: "reaction",
      extra: { activation: { condition: loc("Build.Act.parryingWhen") } }
    });
  }
  return acts;
}

/** CD de Zancadilla: 8 + competencia + la mejor entre Fuerza y Destreza, como dice su regla. */
export const TRIP_DC = "8 + @prof + max(@abilities.str.mod, @abilities.dex.mod)";

/** «Cargar con una criatura» (Munición viva). */
export const LIVE_AMMO = "aaLiveAmmo000000";

/** Actividades de las palabras clave de Asinine. */
function asinineActivities(entry, props) {
  const acts = {};
  if (props.has("aaKitted")) acts.aaKitted00000000 = activity("aaKitted00000000", "utility", { name: loc("Build.Act.kitted"), activation: "special",
    extra: { activation: { condition: loc("Build.Act.kittedWhen") } } });
  if (props.has("aaCorral")) acts.aaCorral00000000 = activity("aaCorral00000000", "utility", { name: loc("Build.Act.corral"), activation: "bonus",
    extra: { activation: { condition: loc("Build.Act.corralWhen") } } });
  if (props.has("aaLiveAmmo")) acts[LIVE_AMMO] = activity(LIVE_AMMO, "utility", { name: loc("Build.Act.liveAmmo"), activation: "action",
    extra: { activation: { condition: loc("Build.Act.liveAmmoWhen") } } });
  if (props.has("aaExplosive")) acts.aaExplode0000000 = activity("aaExplode0000000", "save", { name: loc("Build.Act.explode"), activation: "special",
    target: { template: { count: "1", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
    extra: { activation: { condition: loc("Build.Act.explodeWhen") }, save: { ability: ["dex"], dc: { calculation: "dex", formula: "" } },
      damage: { onSave: "none", parts: [damagePart({ number: 1, denomination: 8, types: ["fire"] })] } } });
  if (props.has("aaHook")) acts.aaHook0000000000 = activity("aaHook0000000000", "check", { name: loc("Build.Act.hook"), activation: "bonus",
    extra: { activation: { condition: loc("Build.Act.hookWhen") }, check: { ability: "", associated: ["ath", "acr"], bonus: "", dc: { calculation: "str", formula: "" }, visible: true } } });
  if (props.has("aaLift")) {
    acts.aaLift0000000000 = activity("aaLift0000000000", "save", { name: loc("Build.Act.lift"), activation: "special",
      extra: { activation: { condition: loc("Build.Act.liftWhen") }, save: { ability: ["str"], dc: { calculation: "dex", formula: "" } }, damage: { onSave: "none", parts: [] } } });
    acts.aaLift0000000000.effects = [{ _id: stableId(`${entry.id}-lift`) }];
  }
  if (props.has("aaReturn") && entry.damage) acts.aaReturn00000000 = activity("aaReturn00000000", "damage", { name: loc("Build.Act.return"), activation: "special",
    extra: { activation: { condition: loc("Build.Act.returnWhen") }, damage: { critical: { allow: false, bonus: "" },
      parts: [damagePart({ number: entry.damage.number, denomination: entry.damage.die, types: entry.damage.types, bonus: returnMod(entry, props) })] } } });
  return acts;
}

function blockActivity() {
  return activity("aaBlock000000000", "utility", { name: loc("Build.Act.block"), activation: "reaction",
    extra: { activation: { condition: loc("Build.Act.blockWhen") } } });
}

function deflectActivity() {
  return activity("aaDeflect0000000", "utility", { name: loc("Build.Act.deflect"), activation: "reaction",
    extra: { activation: { condition: loc("Build.Act.deflectWhen") } } });
}

function scatterActivity(entry, props) {
  const v = entry.values.aaScatter ?? { shape: "cone", size: entry.range?.value || 15 };
  const ability = props.has("aaCumbersome") ? "str" : (props.has("fin") || !entry.category.endsWith("M")) ? "dex" : "str";
  const shape = v.shape === "square" ? "cube" : v.shape;
  return activity("aaScatter0000000", "save", { name: loc("Build.Act.scatter"), activation: "special",
    target: { template: { count: "1", contiguous: false, type: shape, size: String(v.size), width: v.shape === "line" ? "5" : "", height: "", units: "ft" },
      affects: { count: "", type: "creature", choice: false, special: loc("Build.Act.scatterWho") }, prompt: true },
    extra: {
      save: { ability: ["dex"], dc: { calculation: ability, formula: "" } },
      damage: { onSave: "none", parts: [damagePart({ number: entry.scatterDamage?.number ?? 2, denomination: entry.scatterDamage?.denomination ?? 6, types: entry.scatterDamage?.types ?? entry.damage?.types ?? [] })] }
    } });
}

/* -------------------------------------------- */
/*  Armaduras y escudos                         */
/* -------------------------------------------- */

/** Piezas para montar actividades fuera de este archivo (la forja las usa igual que el catálogo). */
export const buildTools = { activity, damagePart, stableId };

function buildArmor(entry) {
  const acts = {};
  if (entry.spikes) {
    const part = damagePart({ number: entry.spikes.number, denomination: entry.spikes.die, types: entry.spikes.types, bonus: entry.spikesNoMod ? "" : "@mod" });
    const isShield = entry.kind === "shield";
    acts.aaSpikes00000000 = attackActivity("aaSpikes00000000", { name: loc(isShield ? "Build.Act.bash" : "Build.Act.spikes"), activation: "bonus", ability: "str", includeBase: false, parts: [part] });
    if (isShield && entry.props.has("thr") && entry.range) {
      acts.aaThrowShield000 = activity("aaThrowShield000", "attack", {
        name: loc("Build.Act.throwShield"), activation: "action",
        range: { value: entry.range.value, long: entry.range.long ?? null, units: "ft", override: true },
        extra: {
          attack: { ability: "str", bonus: "", critical: { threshold: null }, flat: false, type: { value: "ranged", classification: "weapon" } },
          damage: { critical: { bonus: "" }, includeBase: false, parts: [part] }
        }
      });
    }
    if (entry.props.has("aaReturn")) {
      acts.aaReturn00000000 = activity("aaReturn00000000", "damage", {
        name: loc("Build.Act.return"), activation: "special",
        extra: { activation: { condition: loc("Build.Act.returnWhen") }, damage: { critical: { allow: false, bonus: "" },
          parts: [damagePart({ number: entry.spikes.number, denomination: entry.spikes.die, types: entry.spikes.types, bonus: "@abilities.str.mod" })] } }
      });
    }
    if (!isShield) acts.aaSpikesGrab0000 = activity("aaSpikesGrab0000", "damage", { name: loc("Build.Act.spikesGrab"), activation: "turnStart",
      extra: { damage: { critical: { allow: false, bonus: "" }, parts: [damagePart({ ...part, bonus: "@abilities.str.mod" })] } } });
  }
  if (entry.props.has("aaDeflect")) acts.aaDeflect0000000 = deflectActivity();
  if (entry.props.has("aaBlock")) acts.aaBlock000000000 = blockActivity();
  if (entry.props.has("aaLockable")) acts.aaLockable000000 = activity("aaLockable000000", "utility", { name: loc("Build.Act.lockable"), activation: "action",
    extra: { activation: { condition: loc("Build.Act.lockableWhen") } } });
  if (entry.props.has("aaSpikedArmor") && !acts.aaSpikes00000000) acts.aaSpiked00000000 = activity("aaSpiked00000000", "damage", {
    name: loc("Build.Act.spiked"), activation: "special",
    extra: { activation: { condition: loc("Build.Act.spikedWhen") }, damage: { critical: { allow: false, bonus: "" }, parts: [damagePart({ number: 1, denomination: 4, types: ["piercing"], bonus: "@abilities.str.mod" })] } }
  });
  if (entry.id === "pavise") acts.aaPavise00000000 = activity("aaPavise00000000", "utility", { name: loc("Build.Act.pavise"), activation: "reaction",
    extra: { activation: { condition: loc("Build.Act.paviseWhen") } } });
  const effects = [];
  if (entry.id === "ad-tower-shield") {
    const efId = stableId("ad-tower-shield-cover");
    acts.aaAdTowerCover00 = activity("aaAdTowerCover00", "utility", {
      name: loc("Build.Act.adTowerCover"), activation: "bonus",
      target: { affects: { type: "self" } },
      extra: { activation: { condition: loc("Build.Act.adTowerCoverWhen") } }
    });
    acts.aaAdTowerCover00.effects = [{ _id: efId }];
    effects.push({
      _id: efId, name: loc("Build.Act.adTowerCoverEffect"), img: IMG("ad-tower-shield"),
      transfer: false, disabled: false, duration: { rounds: 1 },
      changes: [
        aeChange("system.attributes.ac.bonus", "add", "5"),
        aeChange("system.abilities.dex.save.bonus", "add", "5")
      ],
      flags: { [MODULE_ID]: { adTowerCover: true } }
    });
  }
  if (entry.id === "ad-silk-underguard") {
    effects.push({
      _id: stableId("ad-silk-underguard-fx"), name: itemName(entry), img: IMG("ad-silk-underguard"),
      transfer: true, disabled: false, statuses: [],
      changes: [
        aeChange("system.attributes.ac.bonus", "add", "1"),
        rollWhen("save:con", "adv", "/poison|veneno|dart|dardo|needle|aguja/i.test(activity?.name ?? item?.name ?? '')")
      ],
      flags: { [MODULE_ID]: { adSilkUnderguard: true } }
    });
  }
  if (entry.props.has("aaColdWeather")) {
    effects.push({
      _id: stableId(`${entry.id}-cold-weather`), name: loc("Prop.aaColdWeather"), img: IMG(entry.id),
      transfer: true, disabled: false, statuses: [],
      changes: [
        rollWhen("save:con", "adv", "/cold|fr[ií]o|exhaust|agotam/i.test(activity?.name ?? item?.name ?? '')")
      ],
      flags: { [MODULE_ID]: { aaColdWeather: true } }
    });
  }
  if (entry.props.has("aaNoisy") && !entry.stealth) {
    entry.stealth = true;
  }
  if (entry.props.has("aaMasterforged")) {
    const dr = entry.category === "heavy" ? 3 : entry.category === "medium" ? 2 : 1;
    effects.push({
      _id: stableId(`${entry.id}-masterforged`), name: loc("Prop.aaMasterforged"), img: IMG(entry.id),
      transfer: true, disabled: false, statuses: [],
      changes: [
        aeChange("system.traits.dm.amount.bludgeoning", "add", String(-dr)),
        aeChange("system.traits.dm.amount.piercing", "add", String(-dr)),
        aeChange("system.traits.dm.amount.slashing", "add", String(-dr))
      ],
      flags: { [MODULE_ID]: { aaMasterforged: dr } }
    });
  }
  if (entry.id === "aspis") {
    const efId = stableId("aspis-cover");
    acts.aaAspis000000000 = activity("aaAspis000000000", "utility", {
      name: loc("Build.Act.aspis"), activation: "bonus",
      target: { affects: { type: "self" } },
      extra: { activation: { condition: loc("Build.Act.aspisWhen") } }
    });
    acts.aaAspis000000000.effects = [{ _id: efId }];
    effects.push({
      _id: efId, name: loc("Build.Act.aspisEffect"), img: IMG("aspis"),
      transfer: false, disabled: false, duration: { rounds: 1 },
      changes: [
        aeChange("system.attributes.ac.bonus", "add", "5"),
        aeChange("system.abilities.dex.bonuses.save", "add", "5"),
        aeChange("system.attributes.movement.walk", "multiply", "0.5")
      ],
      flags: { [MODULE_ID]: { aspisCover: true } }
    });
  }
  if (Array.isArray(entry.resist) && entry.resist.length) {
    effects.push({
      _id: stableId(entry.id + ":resist"),
      name: itemName(entry),
      img: IMG(entry.id),
      transfer: true,
      disabled: false,
      changes: entry.resist.map(r => aeChange("system.traits.dr.value", "add", r)),
      flags: { [MODULE_ID]: { id: entry.id } }
    });
  }
  if (entry.swim) {
    effects.push({
      _id: stableId(entry.id + ":swim"),
      name: itemName(entry),
      img: IMG(entry.id),
      transfer: true,
      disabled: false,
      changes: [aeChange("system.attributes.movement.swim", "upgrade", String(entry.swim))],
      flags: { [MODULE_ID]: { id: entry.id } }
    });
  }
  if (entry.armorAct) {
    const a = entry.armorAct;
    const actId = stableId(`armorAct:${entry.id}`).slice(0, 16);
    const [shape, size, width] = a.area ?? [];
    const target = shape
      ? { template: { count: "1", contiguous: false, type: shape === "square" ? "cube" : shape, size: String(size), width: width ? String(width) : "", height: "", units: "ft" },
          affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true }
      : { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "", type: "", choice: false, special: "" }, prompt: true };
    const parts = (a.damage ?? []).map(([number, denomination, type, bonus = ""]) => damagePart({ number, denomination, bonus, types: [type] }));
    const extra = {};
    if (a.type === "save") Object.assign(extra, { save: { ability: [a.ability], dc: { calculation: "", formula: String(a.dc) } }, damage: { onSave: a.onSave ?? "half", parts } });
    const act = activity(actId, a.type, { name: itemName(entry), activation: a.activation ?? "bonus", target, extra });
    if (entry.uses) act.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
    acts[actId] = act;
  }
  const tools = buildTools;
  for (const p of entry.props) {
    const parts = armorPropParts(p, { seed: entry.id, img: IMG(entry.id), tier: Number(entry.values?.[p]) || 1 }, tools);
    Object.assign(acts, parts.activities); effects.push(...parts.effects);
  }
  const magic = magicParts(entry, MAGIC_ARMOR_FX[entry.id], IMG(entry.id), itemName(entry), tools, { ns: "MagicArmor", key: "magicArmor" });
  if (magic) { Object.assign(acts, magic.activities); effects.push(...magic.effects); }
  const uses = magic ? magic.uses : entry.uses;
  const props = [...entry.props];
  // Decorada: lleva el símbolo a la vista, así que sirve de canalizador (dnd5e lo llama «foc»).
  if (entry.props.has("aaDecorated")) props.push("foc");
  if (entry.stealth) props.unshift("stealthDisadvantage");
  return {
    _id: stableId(entry.id), name: itemName(entry), type: "equipment", img: IMG(entry.id),
    system: {
      description: { value: describe(entry), chat: "" },
      identifier: entry.id, quantity: 1, weight: { value: entry.weight, units: "lb" }, price: entry.cost,
      attunement: entry.attunement ?? "", equipped: false, rarity: entry.rarity ?? "", identified: true,
      uses: uses ? { max: uses.max, spent: 0, recovery: uses.recovery ?? [] } : { max: "", spent: 0, recovery: [] },
      armor: { value: entry.ac ?? (entry.category === "clothing" ? null : 10), dex: entry.dexMax, magicalBonus: entry.magicalBonus ?? null },
      strength: entry.str || null, proficient: magic?.proficient ?? null,
      type: { value: entry.category, baseItem: entry.base ?? entry.id },
      properties: props,
      activities: acts
    },
    effects,
    flags: baseFlags(entry)
  };
}

/* -------------------------------------------- */
/*  Munición                                    */
/* -------------------------------------------- */

const CP = { cp: 1, sp: 10, ep: 50, gp: 100, pp: 1000 };
function unitPrice(cost, n) {
  const { value = 0, denomination = "gp" } = typeof cost === "number" ? { value: cost, denomination: "gp" } : (cost ?? {});
  const cp = value * (CP[denomination] ?? 100) / (n || 1);
  return cp >= 100 && Number.isInteger(cp / 100) ? { value: cp / 100, denomination: "gp" } : { value: Math.round(cp * 100) / 100, denomination: "cp" };
}

function draconiteHeal() {
  return activity("aaHeal0000000000", "heal", { name: loc("Build.Act.heal"), activation: "special",
    target: { template: { count: "1", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
      affects: { count: "", type: "ally", choice: false, special: loc("Build.Act.healWho") }, prompt: true },
    extra: { activation: { condition: loc("Build.Act.healWhen") }, healing: damagePart({ number: 2, denomination: 4, types: ["healing"] }) } });
}

function ammoEffects(entry) {
  const id = entry.baseId ?? entry.id;
  if (id === "smoke-arrows") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.smokeArrow"), img: "icons/magic/air/wind-weather-snow-gusts.webp",
    transfer: false, disabled: false, statuses: ["blinded"], changes: [], description: loc("Special.smoke-arrows") }];
  if (id === "flash-arrows") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.flashArrow"), img: "icons/magic/light/explosion-star-glow-orange.webp",
    transfer: false, disabled: false, statuses: ["blinded"], changes: [], duration: { rounds: 2 }, description: loc("Special.flash-arrows") }];
  if (id === "suppressing-arrows") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.suppressArrow"), img: "icons/magic/control/debuff-chains-ropes-net-white.webp",
    transfer: false, disabled: false, statuses: ["blinded", "deafened"], changes: [], duration: { rounds: 2 }, description: loc("Special.suppressing-arrows") }];
  if (id === "cowardice-arrows") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.cowardiceArrow"), img: "icons/magic/control/fear-fright-white.webp",
    transfer: false, disabled: false, statuses: ["frightened"], changes: [], duration: { rounds: 2 }, description: loc("Special.cowardice-arrows") }];
  if (id === "charm-arrows") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.charmArrow"), img: "icons/magic/life/heart-pink.webp",
    transfer: false, disabled: false, statuses: ["charmed"], changes: [], duration: { seconds: 3600 }, description: loc("Special.charm-arrows") }];
  if (id === "arbalest-impact-bolts") return [{ _id: stableId(`${entry.id}-eff`), name: loc("Build.Act.arbalestImpact"), img: "icons/weapons/ammunition/bolt-head-yellow.webp",
    transfer: false, disabled: false, statuses: ["prone"], changes: [], duration: { rounds: 1 }, description: loc("Special.arbalest-impact-bolts") }];
  if (entry.act?.status) return [{ _id: stableId(`${entry.id}-eff`), name: itemName(entry), img: IMG(entry.id, entry.baseId),
    transfer: false, disabled: false, statuses: [entry.act.status], changes: [],
    duration: { seconds: entry.act.seconds ?? 60 }, description: loc(`Special.${id}`) }];
  return [];
}

function ammoActivities(entry, effects = []) {
  const id = entry.baseId ?? entry.id;
  if (id === "draconite-bolt") return { aaHeal0000000000: draconiteHeal() };
  if (id === "exploding-bolt") return {
    aaExplode0000000: activity("aaExplode0000000", "save", {
      name: loc("Build.Act.explodeBolt"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" },
        affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "12" } },
        damage: { onSave: "half", parts: [damagePart({ number: 1, denomination: 6, types: ["fire"] })] } }
    })
  };
  if (id === "shrapnel-bolt") return {
    aaShrapnel000000: activity("aaShrapnel000000", "save", {
      name: loc("Build.Act.shrapnelBolt"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "cone", size: "15", width: "", height: "", units: "ft" },
        affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "12" } },
        damage: { onSave: "half", parts: [damagePart({ number: 1, denomination: 6, types: ["piercing"] })] } }
    })
  };
  if (id === "bait-bolt") return {
    aaBait0000000000: activity("aaBait0000000000", "save", {
      name: loc("Build.Act.baitBolt"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
        affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "12" } }, damage: { onSave: "none", parts: [] } }
    })
  };
  if (id === "bleeding-bolt") return {
    aaBleed000000000: activity("aaBleed000000000", "damage", {
      name: loc("Build.Act.bleedingBolt"), activation: "turnStart",
      extra: { damage: { critical: { allow: false, bonus: "" }, parts: [damagePart({ number: 1, denomination: 4, types: ["necrotic"] })] } }
    })
  };
  if (id === "thunder-arrows") return {
    aaThunder0000000: activity("aaThunder0000000", "save", { name: loc("Build.Act.thunderArrow"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "13" } }, damage: { onSave: "none", parts: [] } } })
  };
  if (id === "smoke-arrows") return {
    aaSmoke000000000: activity("aaSmoke000000000", "utility", { name: loc("Build.Act.smokeArrow"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {} })
  };
  if (id === "charm-arrows") return {
    aaCharm000000000: activity("aaCharm000000000", "save", { name: loc("Build.Act.charmArrow"), activation: "special",
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "13" } }, damage: { onSave: "none", parts: [] }, ...(effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {}) } })
  };
  if (id === "suppressing-arrows") return {
    aaSuppress000000: activity("aaSuppress000000", "save", { name: loc("Build.Act.suppressArrow"), activation: "special",
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [] }, ...(effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {}) } })
  };
  if (id === "flash-arrows") return {
    aaFlash000000000: activity("aaFlash000000000", "save", { name: loc("Build.Act.flashArrow"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "10", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [] }, ...(effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {}) } })
  };
  if (id === "cowardice-arrows") return {
    aaCowardice00000: activity("aaCowardice00000", "save", { name: loc("Build.Act.cowardiceArrow"), activation: "special",
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "13" } }, damage: { onSave: "none", parts: [] }, ...(effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {}) } })
  };
  if (id === "polymorph-arrows") return {
    aaPolymorph00000: activity("aaPolymorph00000", "save", { name: loc("Build.Act.polymorphArrow"), activation: "special",
      extra: { save: { ability: ["wis"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [] } } })
  };
  if (id === "razor-arrows") return {
    aaRazor000000000: activity("aaRazor000000000", "damage", { name: loc("Build.Act.razorArrow"), activation: "turnStart",
      extra: { damage: { critical: { allow: false, bonus: "" }, parts: [damagePart({ number: 1, denomination: 4, bonus: "1", types: ["slashing"] })] } } })
  };
  if (id === "explosive-arrows") return {
    aaExplosiveArr00: activity("aaExplosiveArr00", "save", { name: loc("Build.Act.explosiveArrow"), activation: "special",
      target: { template: { count: "1", contiguous: false, type: "radius", size: "5", width: "", height: "", units: "ft" }, affects: { count: "", type: "creature", choice: false, special: "" }, prompt: true },
      extra: { save: { ability: ["dex"], dc: { calculation: "", formula: "13" } }, damage: { onSave: "none", parts: [damagePart({ number: 1, denomination: 4, types: ["force"] })] } } })
  };
  if (id === "boxing-arrows") return {
    aaBoxing00000000: activity("aaBoxing00000000", "save", { name: loc("Build.Act.boxingArrow"), activation: "special",
      extra: { save: { ability: ["con"], dc: { calculation: "", formula: "15" } }, damage: { onSave: "none", parts: [] } } })
  };
  if (id === "arbalest-impact-bolts") return {
    aaArbalestImp000: activity("aaArbalestImp000", "save", { name: loc("Build.Act.arbalestImpact"), activation: "special",
      extra: { save: { ability: ["str"], dc: { calculation: "", formula: "14" } }, damage: { onSave: "none", parts: [] }, ...(effects.length ? { effects: effects.map(e => ({ _id: e._id })) } : {}) } })
  };
  if (entry.act) {
    const a = entry.act;
    const actId = stableId(`act:${entry.id}`).slice(0, 16);
    const [shape, size, width] = a.area ?? [];
    const target = shape
      ? { template: { count: "1", contiguous: false, type: shape === "square" ? "cube" : shape, size: String(size), width: width ? String(width) : "", height: shape === "cylinder" && width ? String(width) : "", units: "ft" },
          affects: { count: "", type: a.type === "heal" ? "ally" : "creature", choice: false, special: "" }, prompt: true }
      : { template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }, affects: { count: "", type: "", choice: false, special: "" }, prompt: true };
    const parts = (a.damage ?? []).map(([number, denomination, type, bonus = ""]) => damagePart({ number, denomination, bonus, types: [type] }));
    const extra = {};
    if (a.type === "save") Object.assign(extra, { save: { ability: [a.ability], dc: { calculation: "", formula: String(a.dc) } }, damage: { onSave: a.onSave ?? "none", parts } });
    if (a.type === "damage") Object.assign(extra, { damage: { critical: { allow: false, bonus: "" }, parts } });
    if (a.type === "heal") Object.assign(extra, { healing: damagePart({ number: a.heal[0], denomination: a.heal[1], bonus: a.heal[2] ?? "", types: ["healing"] }) });
    if (effects.length) extra.effects = effects.map(e => ({ _id: e._id }));
    return { [actId]: activity(actId, a.type, { name: itemName(entry), activation: a.activation ?? "special", target, extra }) };
  }
  return {};
}

function buildAmmo(entry) {
  const effects = ammoEffects(entry);
  const acts = ammoActivities(entry, effects);
  const magicDef = MAGIC_AMMO_FX[entry.baseId ?? entry.id];
  const magic = magicParts(entry, magicDef, IMG(entry.id, entry.baseId), itemName(entry), buildTools);
  if (magic) { Object.assign(acts, magic.activities); effects.push(...magic.effects); }
  const qty = entry.quantity || 1;
  return {
    _id: stableId(entry.id), name: itemName(entry), type: "consumable", img: IMG(entry.id, entry.baseId),
    system: {
      description: { value: describe(entry), chat: "" },
      identifier: entry.id, quantity: qty, weight: { value: Math.round((entry.weight ?? 0) / qty * 1000) / 1000, units: "lb" },
      price: unitPrice(entry.cost, qty), attunement: "", equipped: false, rarity: entry.rarity ?? "", identified: true,
      // La que lleva una acción para después del impacto se queda en la ficha con 0: si no, la última no podría usarla.
      uses: { max: "", spent: 0, recovery: [], autoDestroy: !magicDef?.acts },
      damage: {
        base: entry.damage
          ? damagePart(entry.damage)
          : entry.id === "fire-arrows"
            ? damagePart({ number: 1, denomination: 4, types: ["fire"] })
            : entry.id === "broadhead-bolt"
              ? damagePart({ number: 1, denomination: 4, types: ["slashing"] })
              : entry.id === "blunt-arrows"
                ? damagePart({ number: null, denomination: 0, types: ["bludgeoning"] })
                : damagePart({ number: null, denomination: 0, types: [] }),
        replace: Boolean(entry.replaceDamage)
      },
      type: { value: "ammo", subtype: entry.ammoType },
      properties: [...(entry.props ?? [])], magicalBonus: entry.magicalBonus ?? null, activities: acts
    },
    effects,
    flags: baseFlags(entry, entry.attackOnlyBonus ? { attackOnlyBonus: entry.attackOnlyBonus } : {})
  };
}

/* -------------------------------------------- */
/*  Conjuros                                    */
/* -------------------------------------------- */

export function buildSpell(spell) {
  if (spell.descEs) {
    const isEs = (game.i18n?.lang ?? "es").startsWith("es");
    const descText = isEs ? spell.descEs : (spell.descEn || spell.descEs);
    const [shape, size] = spell.area ?? [];
    const template = shape ? { count: "", contiguous: false, type: shape, size: String(size), width: "", height: "", units: "ft" }
      : { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" };
    const affects = shape ? { type: "creature", count: "", choice: false, special: "" }
      : spell.range?.units === "self" ? { type: "self", count: "", choice: false, special: "" }
      : { type: "creature", count: "1", choice: false, special: "" };
    const parts = (spell.damage ?? []).map(([number, denomination, type]) => damagePart({ number, denomination, bonus: "", types: [type] }));
    const actType = spell.save ? "save" : parts.length ? "damage" : "utility";
    const extra = spell.save ? { save: { ability: [spell.save], dc: { calculation: "spellcasting", formula: "" } }, damage: { onSave: "half", parts } }
      : parts.length ? { damage: { critical: { allow: false, bonus: "" }, parts } } : {};
    const dur = spell.duration ?? { units: "inst" };
    const actId = stableId(`${spell.id}:cast`);
    return {
      _id: stableId(spell.id), name: itemName(spell), type: "spell", img: ITEM_ICONS[spell.id],
      system: {
        description: { value: `<p>${esc(descText)}</p><p class="aa-source">${esc(loc(spell.book === "fimr" ? "Build.SourceFimr" : "Build.SourceArtillery", { name: spell.en }))}</p>`, chat: "" },
        identifier: spell.id, level: spell.level, school: spell.school,
        properties: spell.material ? ["vocal", "somatic", "material"] : ["vocal", "somatic"],
        materials: { value: spell.material || "", consumed: false, cost: 0, supply: 0 },
        activation: { type: spell.activation ?? "action", value: 1, condition: "" },
        duration: { value: dur.value ?? "", units: dur.units ?? "inst" },
        range: { value: spell.range?.value ?? null, units: spell.range?.units ?? "self", special: "" },
        target: { affects, template },
        method: "spell", prepared: 0, sourceClass: "",
        uses: { max: "", recovery: [], spent: 0 },
        activities: { [actId]: activity(actId, actType, { activation: spell.activation ?? "action", range: { override: false }, target: { prompt: !!shape, affects, template }, extra }) }
      },
      effects: [],
      flags: { [MODULE_ID]: { id: spell.id, source: spell.en, book: spell.book ?? "arcaneArtillery", classes: spell.classes } }
    };
  }
  const radius = typeof spell.target === "object";
  const affects = spell.target === "self" ? { type: "self", count: "", choice: false, special: "" }
    : { type: "creature", count: radius ? "" : "1", choice: radius, special: radius ? loc("Spell.WillingInRadius") : loc("Spell.Willing") };
  const template = radius ? { count: "", contiguous: false, type: "radius", size: String(spell.target.size), width: "", height: "", units: "ft" }
    : { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" };
  return {
    _id: stableId(spell.id), name: itemName(spell), type: "spell", img: ITEM_ICONS[spell.id],
    system: {
      description: { value: `<p>${esc(loc("Spell.Desc"))}</p><p class="aa-source">${esc(loc("Build.Source", { name: spell.en }))}${spell.revised ? ` · ${esc(loc("Spell.Revised"))}` : ""}</p>`, chat: "" },
      identifier: spell.id, level: spell.level, school: spell.school,
      properties: ["vocal", "somatic", "material"],
      materials: { value: spell.material, consumed: false, cost: 0, supply: 0 },
      activation: { type: "action", value: 1, condition: "" },
      duration: { value: "8", units: "hour" },
      range: { value: spell.range.value ?? null, units: spell.range.units, special: "" },
      target: { affects, template },
      method: "spell", prepared: 0, sourceClass: "",
      uses: { max: "", recovery: [], spent: 0 },
      activities: { aaCast0000000000: activity("aaCast0000000000", "utility", { activation: "action",
        range: { override: false }, target: { prompt: radius, affects, template }, extra: { duration: { units: "hour", value: "8" } } }) }
    },
    effects: [],
    flags: { [MODULE_ID]: { id: spell.id, source: spell.en, spellAC: true, classes: spell.classes } }
  };
}

/* -------------------------------------------- */

/** Un objeto del catálogo como datos de dnd5e. */
export function buildItem(entry) {
  if (entry.kind === "weapon") return buildWeapon(applyTacticalRebalance(entry));
  if (entry.kind === "armor" || entry.kind === "shield") return buildArmor(applyTacticalRebalance(entry));
  if (entry.kind === "ammo") return buildAmmo(applyTacticalRebalance(entry));
  throw new Error(`Tipo desconocido: ${entry.kind}`);
}

/* -------------------------------------------- */
/*  Equipo de aventura (Galore)                 */
/* -------------------------------------------- */

const gearActivity = (entry, id, spec, primary) => {
  const range = spec.range === "self" ? { value: null, units: "self" } : spec.range === "touch" ? { value: null, units: "touch" }
    : spec.range ? { value: spec.range, units: "ft" } : {};
  const [shape, size, width] = spec.area ?? [];
  const target = { template: { count: shape ? "1" : "", contiguous: false, type: shape ?? "", size: size ? String(size) : "", width: width ? String(width) : "", height: "", units: "ft" },
    affects: { count: "", type: spec.affects ?? (shape ? "creature" : ""), choice: false, special: "" }, prompt: true };
  const parts = (spec.damage ?? []).map(([number, denomination, type, bonus = ""]) => damagePart({ number, denomination, bonus, types: [type] }));
  const extra = {};
  if (spec.type === "save") Object.assign(extra, { save: { ability: [spec.ability], dc: spec.dc === "dex" ? { calculation: "dex", formula: "" } : spec.dc === "grenadier" ? { calculation: "", formula: "8 + @prof + max(@abilities.int.mod, @abilities.wis.mod)" } : { calculation: "", formula: String(spec.dc) } },
    damage: { onSave: parts.length ? "half" : "none", parts } });
  if (spec.type === "attack") Object.assign(extra, { attack: { ability: "", bonus: "", critical: { threshold: null }, flat: false, type: { value: "ranged", classification: "weapon" } },
    damage: { critical: { bonus: "" }, includeBase: false, parts } });
  const brew = primary ? BREWS[entry.id] : null;
  if (brew?.roll) extra.roll = { formula: brew.roll, name: itemName(entry), prompt: false, visible: true };
  if (spec.type === "damage") Object.assign(extra, { damage: { critical: { allow: false, bonus: "" }, parts } });
  if (spec.type === "heal") Object.assign(extra, { healing: spec.temp ? { ...damagePart({ number: null, denomination: null, types: ["temphp"] }), custom: { enabled: true, formula: String(spec.temp) } } : damagePart({ number: spec.heal[0], denomination: spec.heal[1], bonus: spec.heal[2] ?? "", types: ["healing"] }) });
  const act = activity(id, spec.type, { name: game.i18n?.has?.(`AA.Gear.Act.${entry.id}.${primary ? "use" : "extra"}`) ? loc(`Gear.Act.${entry.id}.${primary ? "use" : "extra"}`) : loc(primary ? "Build.Act.use" : "Build.Act.extra"), activation: spec.activation ?? "action", range, target, extra });
  if (primary && entry.kind === "consumable") act.consumption.targets = [{ type: "itemUses", target: "", value: "1", scaling: { mode: "", formula: "" } }];
  const stKey = spec.fear ? "fear" : spec.blind ? "blind" : spec.restrain ? "restrain" : spec.stun ? "stun" : spec.poison ? "poison" : spec.paralyze ? "paralyze" : spec.unconscious ? "unconscious" : spec.incapacitated ? "incapacitated" : spec.invisible ? "invisible" : spec.deaf ? "deaf" : null;
  if (stKey) act.effects = [{ _id: stableId(`${entry.id}-${stKey}`) }];
  return act;
};

/** Texto de «De <libro> (<nombre>)» de cada libro de origen. */
export const SOURCE_KEYS = { galore: "Build.SourceGalore", asinine: "Build.SourceAsinine", armoury: "Build.SourceArmoury", armoryGear: "Build.SourceArmoryGear", clockwork: "Build.SourceClockwork", exotic: "Build.SourceExotic", fightersManual: "Build.SourceFightersManual", tounzen: "Build.SourceTounzen", merchant: "Build.SourceMerchant", monsterHunter: "Build.SourceMonsterHunter", wristsFists: "Build.SourceWristsFists", armorer: "Build.SourceArmorer", oriental: "Build.SourceOriental", archersArmory: "Build.SourceArchersArmory", enchantedAmmo: "Build.SourceEnchantedAmmo", legendaryLocker: "Build.SourceLegendaryLocker", goblinArsenal: "Build.SourceGoblin", arcaneArtillery: "Build.SourceArtillery", nybor: "Build.SourceNybor", fimr: "Build.SourceFimr", lockedLoaded: "Build.SourceLockedLoaded", gunpowderCodex: "Build.SourceGunpowderCodex", gond: "Build.SourceGond", fazBindlestick: "Build.SourceFazBindlestick", grimHollow: "Build.SourceGrimHollow", tomeOfHeroes: "Build.SourceTomeOfHeroes", amethystDragon: "Build.SourceAmethystDragon" };
/** Igual para materiales, piezas y kits (loot): algunos libros sólo aportan de estos. */
const LOOT_SOURCE_KEYS = { ...SOURCE_KEYS, martialUpgrades: "Build.SourceMartialUpgrades", ghesh: "Build.SourceGhesh",
  materialsRealms: "Build.SourceMaterialsRealms", alcoholDrugs: "Build.SourceAlcoholDrugs" };

/**
 * Lo que hace una pieza al gastarla en la Forja: nombre y regla salen de la propia mejora, encantamiento, runa o material
 * (así el texto de la pieza no los repite ni se queda atrás). Los textos con apartados propios ya lo explican.
 */
function forgeNote(entry, text) {
  if (/(^|\n)### /.test(text)) return "";
  const prop = entry.forUpgrade ?? entry.forEnchant;
  const [name, rule, spend] = prop ? [`Prop.${prop}`, `PropDesc.${prop}`, "Build.ForgeSpend"]
    : entry.forRunestone ? ["", `Rune.Desc.${entry.forRunestone}`, "Build.ForgeSpend"]
      : entry.forMaterial ? [`Material.${entry.forMaterial}`, `MaterialDesc.${entry.forMaterial}`, "Build.ForgeIngot"] : [];
  if (!rule) return "";
  const label = name ? loc(name).replace(/ \(E\)$/, "") : "";
  const lead = `${label}:`, full = loc(rule);
  const body = full.toLowerCase().startsWith(lead.toLowerCase()) ? full.slice(lead.length).trim() : full;
  const said = body.charAt(0).toUpperCase() + body.slice(1);
  return `<div class="aa-item-rule"><strong>${esc(loc("Build.ForgeNote"))}: ${label ? `${esc(label)}.` : ""}</strong> ${formatInlineMd(said)} <em>${esc(loc(spend))}</em></div>`;
}

/** Un objeto de aventura de Galore como datos de dnd5e. */
export function buildGear(source) {
  const magicDef = MAGIC_GEAR_FX[source.id];
  const entry = magicEntry(source, magicDef);
  if (entry.kind === "loot") {
    const srcKey = LOOT_SOURCE_KEYS[entry.book] ?? (entry.forMaterial ? "Build.SourceExpanded" : "Build.SourceArmoury");
    const lootDesc = (entry.esDesc || entry.enDesc) ? ((game.i18n?.lang ?? "es").startsWith("es") ? (entry.esDesc || entry.enDesc) : (entry.enDesc || entry.esDesc)) : loc(`Gear.${entry.id}`);
    const description = `<div class="aa-item-desc">${itemMetaBar(entry, false)}${formatRichBody(lootDesc)}${forgeNote(entry, lootDesc)}<p class="aa-source">${esc(loc(srcKey, { name: englishName(entry.en) }))}</p></div>`;
    const system = {
      description: { value: description, chat: "" }, identifier: entry.id, quantity: 1,
      weight: { value: entry.weight, units: "lb" }, price: { value: entry.cost, denomination: "gp" },
      rarity: entry.rarity ?? "", identified: true, type: { value: "material", subtype: "" }, properties: []
    };
    return {
      _id: stableId(entry.id), name: itemName(entry), type: "loot", img: IMG(entry.id), system, effects: [],
      flags: {
        [MODULE_ID]: {
          id: entry.id, source: entry.en, book: entry.book ?? (entry.forMaterial ? "expanded" : "armoury"),
          ...(entry.forMaterial ? { forMaterial: entry.forMaterial } : {}),
          ...(entry.forUpgrade ? { forUpgrade: entry.forUpgrade } : {}),
          ...(entry.forEnchant ? { forEnchant: entry.forEnchant } : {}),
          ...(entry.forNybor ? { forNybor: entry.forNybor } : {}),
          ...(entry.forRunestone ? { forRunestone: entry.forRunestone } : {})
        }
      }
    };
  }
  const acts = {};
  let useSpec = entry.use;
  if (!useSpec && (entry.book === "materialsRealms" || entry.book === "alcoholDrugs") && (entry.dc || entry.damage || entry.area)) {
    const dm = String(entry.damage ?? "").match(/^(\d+)d(\d+)(?:\+(\d+))?$/i);
    const dmgArr = dm ? [dm[3] ? [Number(dm[1]), Number(dm[2]), entry.damageType ?? "poison", dm[3]] : [Number(dm[1]), Number(dm[2]), entry.damageType ?? "poison"]] : [];
    const statusPatch = {};
    for (const k of ["paralyze", "unconscious", "blind", "incapacitated", "restrain", "poison", "stun"]) {
      if (entry[k]) statusPatch[k] = true;
    }
    if (!Object.keys(statusPatch).length && entry.subtype === "poison") statusPatch.poison = true;
    const defRange = entry.range ?? (entry.book === "alcoholDrugs" ? "self" : "touch");
    const defAffects = entry.book === "alcoholDrugs" ? "self" : "creature";
    useSpec = entry.dc
      ? { type: "save", ability: entry.saveAbility ?? "con", dc: entry.dc, range: defRange, ...(entry.area ? { area: entry.area } : {}), affects: defAffects, damage: dmgArr, ...statusPatch }
      : { type: "damage", range: defRange, ...(entry.area ? { area: entry.area } : {}), affects: defAffects, damage: dmgArr };
  }
  if (useSpec) acts.aaGearUse0000000 = gearActivity(entry, "aaGearUse0000000", useSpec, true);
  if (entry.extra) acts.aaGearExtra00000 = gearActivity(entry, "aaGearExtra00000", entry.extra, false);
  const stFrom = [useSpec, entry.extra].find(s => s?.fear || s?.blind || s?.restrain || s?.stun || s?.poison || s?.paralyze || s?.unconscious || s?.incapacitated || s?.invisible || s?.deaf);
  const stSpec = stFrom?.fear ? { key: "fear", status: "frightened", label: "Gear.Fear", img: "icons/svg/terror.svg", seconds: 60 }
    : stFrom?.blind ? { key: "blind", status: "blinded", label: "Gear.Blind", img: "icons/svg/blind.svg", seconds: 6 }
    : stFrom?.restrain ? { key: "restrain", status: "restrained", label: "Gear.Restrain", img: "icons/svg/net.svg", seconds: 60 }
    : stFrom?.stun ? { key: "stun", status: "stunned", label: "Gear.Stun", img: "icons/svg/daze.svg", seconds: 6 }
    : stFrom?.poison ? { key: "poison", status: "poisoned", label: "Gear.Poison", img: "icons/svg/poison.svg", seconds: 60 }
    : stFrom?.paralyze ? { key: "paralyze", status: "paralyzed", label: "Gear.Paralyze", img: "icons/svg/paralysis.svg", seconds: 60 }
    : stFrom?.unconscious ? { key: "unconscious", status: "unconscious", label: "Gear.Unconscious", img: "icons/svg/unconscious.svg", seconds: 3600 }
    : stFrom?.incapacitated ? { key: "incapacitated", status: "incapacitated", label: "Gear.Incapacitated", img: "icons/svg/sleep.svg", seconds: 3600 }
    : stFrom?.invisible ? { key: "invisible", status: "invisible", label: "Gear.Invisible", img: "icons/svg/invisible.svg", seconds: 3600 }
    : stFrom?.deaf ? { key: "deaf", status: "deafened", label: "Gear.Deaf", img: "icons/svg/deaf.svg", seconds: 12 }
    : null;
  const ALL_DR = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
  const GEAR_BUFFS = {
    "potion-invulnerability": { seconds: 60, changes: ALL_DR.map(t => aeChange("system.traits.dr.value", "add", t)) },
    "potion-speed": { seconds: 60, changes: [aeChange("system.attributes.ac.bonus", "add", "+2"), aeChange("system.attributes.movement.walk", "multiply", "2"), aeChange("system.abilities.dex.save.roll.mode", "add", "1")] },
    "potion-flying": { seconds: 3600, changes: [aeChange("system.attributes.movement.fly", "upgrade", "30")] },
    "potion-heroism": { seconds: 3600, changes: [aeChange("system.rolls.attack.mwak.bonus", "add", "+1d4"), aeChange("system.rolls.attack.rwak.bonus", "add", "+1d4"), aeChange("system.rolls.attack.msak.bonus", "add", "+1d4"), aeChange("system.rolls.attack.rsak.bonus", "add", "+1d4"), aeChange("system.bonuses.abilities.save", "add", "+1d4")] },
    "fireproof-oil": { seconds: 3600, changes: [aeChange("system.traits.dr.value", "add", "fire")] },
    "shadow-oil": { seconds: 3600, changes: [aeChange("system.skills.ste.bonuses.check", "add", "+2"), rollWhen("skill:ste", "adv", WHEN.dark)] },
    "whetstone-oil": { seconds: 3600, changes: [aeChange("system.rolls.damage.mwak.bonus", "add", "+1")] },
    "oil-sharpness": { seconds: 3600, changes: [aeChange("system.rolls.attack.mwak.bonus", "add", "+3"), aeChange("system.rolls.damage.mwak.bonus", "add", "+3"), aeChange("system.rolls.attack.rwak.bonus", "add", "+3"), aeChange("system.rolls.damage.rwak.bonus", "add", "+3")] },
    "silver-sheen-oil": { seconds: 3600, changes: [] },
    "drunkards-healing-potion": { seconds: 600, changes: [rollWhen("save:all", "adv", WHEN.frightened)] },
    "armor-insulation-foam": { seconds: 86400, changes: [rollWhen("save:con", "adv", "/cold|fr[ií]o/i.test(activity?.name ?? item?.name ?? '')")] },
    "suregrip": { seconds: 3600, changes: [rollWhen("skill:ath", "adv", "/climb|trep/i.test(activity?.name ?? '')")] },
    "bluestone": { seconds: 3600, changes: [aeChange("system.traits.dr.value", "add", "poison"), rollWhen("save:all", "adv", WHEN.poison)] },
    "greenstone": { seconds: 3600, changes: [rollWhen("save:wis", "adv", "/divin|scry|detect|escudriñ|mente/i.test(activity?.name ?? item?.name ?? '')")] },
    "irtios": { seconds: 3600, changes: [rollWhen("save:all", "adv", `${WHEN.poison} || /disease|enfermedad/i.test(activity?.name ?? item?.name ?? '')`)] },
    "hanseath-rock-stout": { seconds: 3600, changes: [aeChange("system.abilities.str.value", "upgrade", "23")] },
    "ambrosia-ad": { seconds: 600, changes: [aeChange("system.bonuses.spell.dc", "add", "+1"), ...rollMode("save:cha", "adv")] },
    "still-storm": { seconds: 3600, changes: [aeChange("system.traits.ci.value", "add", "charmed"), aeChange("system.traits.ci.value", "add", "frightened")] },
    "black-eye": { seconds: 10800, changes: [aeChange("system.attributes.senses.darkvision", "multiply", "2"), aeChange("system.attributes.senses.darkvision", "upgrade", "30"), ...rollMode("check:int", "dis"), ...rollMode("save:int", "dis")] },
    "coca-leaf": { seconds: 1800, changes: [...rollMode("save:con", "adv")] },
    "mushroom-powder": { seconds: 3600, changes: [aeChange("system.abilities.int.value", "add", "2"), aeChange("system.abilities.wis.value", "add", "2")] },
    "luhix": { seconds: 3600, changes: ["str", "dex", "con", "int", "wis", "cha"].map(a => aeChange(`system.abilities.${a}.value`, "add", "2")) },
    "ink-drug": { seconds: 3000, changes: [aeChange("system.abilities.con.value", "add", "4"), aeChange("system.attributes.senses.darkvision", "upgrade", "90")] },
    "terran-brandy": { seconds: 1800, changes: [aeChange("system.bonuses.spell.dc", "add", "+1"), aeChange("system.rolls.attack.msak.bonus", "add", "+1"), aeChange("system.rolls.attack.rsak.bonus", "add", "+1")] },
    "absinthe": { seconds: 1800, changes: [...rollMode("check:wis", "dis"), ...rollMode("save:wis", "dis")] },
    "baccaran": { seconds: 1500, changes: [aeChange("system.abilities.wis.value", "add", "3"), aeChange("system.abilities.str.value", "add", "-2")] },
    "bee-gee": { seconds: 3600, changes: [...rollMode("skill:prc", "adv")] },
    "cannabis": { seconds: 1440, changes: [...rollMode("check:int", "dis"), ...rollMode("save:int", "dis"), aeChange("system.attributes.init.bonus", "add", "-1")] },
    "devilweed": { seconds: 3600, changes: [aeChange("system.abilities.str.value", "add", "2"), aeChange("system.abilities.wis.value", "add", "-1")] },
    "dream-herb": { seconds: 10800, changes: [...rollMode("check:wis", "adv"), ...rollMode("save:wis", "adv"), aeChange("system.abilities.con.value", "add", "-2")] },
    "inebriating-mint": { seconds: 1200, changes: [aeChange("system.abilities.dex.value", "add", "-2"), ...rollMode("init", "dis")] },
    "mandrake-root": { seconds: 7200, changes: [aeChange("system.abilities.cha.value", "add", "2")], first: { seconds: 780, changes: [...rollMode("check:all", "dis"), ...rollMode("save:all", "dis")] } },
    "poppy": { seconds: 720, changes: [...rollMode("init", "dis"), aeChange("system.traits.ci.value", "add", "frightened")] },
    "psilocybe": { seconds: 1200, changes: [...rollMode("check:dex", "dis"), ...rollMode("save:dex", "dis")] },
    "slannish": { seconds: 3600, changes: [aeChange("system.abilities.wis.value", "add", "-1"), ...rollMode("init", "dis")] },
    "tobacco": { seconds: 600, changes: [aeChange("system.attributes.init.bonus", "add", "+1")] },
    "agony-liquid-pain": { seconds: 24, statuses: ["stunned"], changes: [] },
    "vodare": { seconds: 3600, changes: [...rollMode("skill:itm", "adv"), rollWhen("save:all", "adv", WHEN.frightened), ...rollMode("skill:per", "dis"), ...rollMode("skill:dec", "dis")] },
    "white-magnolia": { seconds: 7200, changes: [...rollMode("check:cha", "adv"), ...rollMode("save:cha", "adv")] }
  };
  const gearDesc = (entry.esDesc || entry.enDesc) ? ((game.i18n?.lang ?? "es").startsWith("es") ? (entry.esDesc || entry.enDesc) : (entry.enDesc || entry.esDesc)) : loc(`Gear.${entry.id}`);
  const brew = BREWS[entry.id];
  const buffSpec = GEAR_BUFFS[entry.id] ?? (brew?.secs ? { seconds: brew.secs, changes: fxChanges(brew.list), statuses: brew.status ? [brew.status] : [] } : null);
  const effects = stSpec ? [{ _id: stableId(`${entry.id}-${stSpec.key}`), name: loc(stSpec.label), img: stSpec.img, transfer: false, disabled: false,
    statuses: [stSpec.status], changes: [], duration: { seconds: useSpec.seconds ?? stSpec.seconds }, description: (entry.esDesc || entry.enDesc) ? ((game.i18n?.lang ?? "es").startsWith("es") ? (entry.esDesc || entry.enDesc) : (entry.enDesc || entry.esDesc)) : loc(`Gear.${entry.id}`), flags: { [MODULE_ID]: { [stSpec.key]: true } } }] : [];
  if (entry.id === "nyb-archfeys-amulet") {
    effects.push({ _id: stableId(`${entry.id}-eff`), name: itemName(entry), img: IMG(entry.id), transfer: true, disabled: false, statuses: [],
      changes: [aeChange("system.bonuses.abilities.save", "add", "1")], description: loc(`Gear.${entry.id}`), flags: { [MODULE_ID]: { nyborGear: entry.id } } });
  }
  if (entry.id === "nyb-fleet-foot-boots") {
    effects.push({ _id: stableId(`${entry.id}-eff`), name: itemName(entry), img: IMG(entry.id), transfer: true, disabled: false, statuses: [],
      changes: [aeChange("system.attributes.movement.walk", "add", "10")], description: loc(`Gear.${entry.id}`), flags: { [MODULE_ID]: { nyborGear: entry.id } } });
  }
  if (entry.id === "nyb-masters-staff") {
    effects.push({ _id: stableId(`${entry.id}-eff`), name: itemName(entry), img: IMG(entry.id), transfer: true, disabled: false, statuses: [],
      changes: [aeChange("system.abilities.int.value", "add", "2")], description: loc(`Gear.${entry.id}`), flags: { [MODULE_ID]: { nyborGear: entry.id } } });
  }
  if (Array.isArray(entry.passiveEffects) && entry.passiveEffects.length) {
    effects.push({
      _id: stableId(`${entry.id}-passive`),
      name: itemName(entry),
      img: IMG(entry.id),
      transfer: true,
      disabled: false,
      statuses: [],
      changes: entry.passiveEffects.map(([k, m, v]) => aeChange(k, m, v)),
      description: gearDesc,
      flags: { [MODULE_ID]: { passiveGear: entry.id } }
    });
  }
  if (buffSpec) {
    // `first`: lo que hace al principio, si dura otra cosa que lo de después.
    const buffs = [["buff", buffSpec], ...(buffSpec.first ? [["first", buffSpec.first]] : [])].map(([k, b]) => ({ _id: stableId(`${entry.id}-${k}`), name: itemName(entry), img: IMG(entry.id), transfer: false, disabled: false,
      statuses: b.statuses ?? [], changes: b.changes, duration: { seconds: b.seconds }, description: gearDesc, flags: { [MODULE_ID]: { buff: entry.id } } }));
    effects.push(...buffs);
    // La salvación de una droga es contra intoxicarse: lo que hace lo hace igual, se supere o no.
    const always = entry.book === "alcoholDrugs" && acts.aaGearUse0000000?.type === "save";
    if (acts.aaGearUse0000000) acts.aaGearUse0000000.effects = [...(acts.aaGearUse0000000.effects ?? []), ...buffs.map(b => ({ _id: b._id, ...(always ? { onSave: true } : {}) }))];
  }
  const magic = magicParts(entry, magicDef, IMG(entry.id), itemName(entry), buildTools);
  if (magic) { Object.assign(acts, magic.activities); effects.push(...magic.effects); }
  const uses = magic ? magic.uses : entry.uses;
  const gSrc = entry.book === "monsterHunterOils" ? "Build.SourceMonsterHunterOils" : entry.book === "martialUpgrades" ? "Build.SourceMartialUpgrades" : entry.book === "armoryGear" ? "Build.SourceArmoryGear" : entry.book === "merchant" ? "Build.SourceMerchant" : entry.book === "monsterHunter" ? "Build.SourceMonsterHunter" : entry.book === "volo" ? "Build.SourceVolo" : entry.book === "mrhexx" ? "Build.SourceMrRhexx" : entry.book === "clockwork" ? "Build.SourceClockwork" : entry.book === "packs" ? "Build.SourcePacks" : entry.book === "armorer" ? "Build.SourceArmorer" : entry.book === "oriental" ? "Build.SourceOriental" : entry.book === "ghesh" ? "Build.SourceGhesh" : entry.book === "fimr" ? "Build.SourceFimr" : entry.book === "nybor" ? "Build.SourceNybor" : entry.book === "lockedLoaded" ? "Build.SourceLockedLoaded" : entry.book === "gunpowderCodex" ? "Build.SourceGunpowderCodex" : entry.book === "fazBindlestick" ? "Build.SourceFazBindlestick" : entry.book === "grimHollow" ? "Build.SourceGrimHollow" : entry.book === "tomeOfHeroes" ? "Build.SourceTomeOfHeroes" : entry.book === "amethystDragon" ? "Build.SourceAmethystDragon" : entry.book === "materialsRealms" ? "Build.SourceMaterialsRealms" : entry.book === "alcoholDrugs" ? "Build.SourceAlcoholDrugs" : "Build.SourceGalore";
  const isGearMagic = Boolean(entry.attunement || entry.cursed || (entry.rarity && entry.rarity !== "common") || entry.folder === "artifacts" || entry.folder === "rings" || entry.folder === "rods" || entry.folder === "fetishes");
  const description = `<div class="aa-item-desc${isGearMagic ? " aa-item-magic" : ""}">${itemMetaBar(entry, isGearMagic)}${formatRichBody(gearDesc)}`
    + `<p class="aa-source">${esc(loc(gSrc, { name: englishName(entry.en) }))}</p></div>`;
  const common = { description: { value: description, chat: "" }, identifier: entry.id, quantity: 1, weight: { value: entry.weight, units: "lb" },
    price: { value: entry.cost, denomination: "gp" }, attunement: entry.attunement ?? "", equipped: false, rarity: entry.rarity ?? "", identified: true, activities: acts };
  const system = entry.kind === "consumable"
    ? { ...common, type: { value: entry.subtype ?? "trinket", subtype: "" }, uses: uses ? { max: uses.max, spent: 0, recovery: uses.recovery ?? [], autoDestroy: uses.autoDestroy ?? true } : magic ? { max: "", spent: 0, recovery: [], autoDestroy: false } : { max: "1", spent: 0, recovery: [], autoDestroy: true }, properties: [], damage: { base: damagePart({ number: null, denomination: 0, types: [] }), replace: false } }
    : entry.kind === "tool"
      // Con `baseItem` (una herramienta registrada en dnd5e, como el kit de armero) la competencia sale de la ficha.
      ? { ...common, type: { value: entry.subtype ?? "art", baseItem: entry.baseItem ?? "" }, ability: entry.ability ?? "int", proficient: entry.baseItem ? null : 0, bonus: "", chat: "" }
      : { ...common, type: { value: "trinket", baseItem: "" }, uses: uses ? { max: uses.max, spent: 0, recovery: uses.recovery ?? [] } : { max: "", spent: 0, recovery: [] }, armor: { value: null, dex: null, magicalBonus: null }, strength: null, proficient: magic?.proficient ?? null, properties: [...new Set([...(entry.props ?? []), ...(magicDef?.props ?? [])])] };
  return { _id: stableId(entry.id), name: itemName(entry), type: entry.kind, img: IMG(entry.id), system, effects,
    flags: { [MODULE_ID]: { id: entry.id, source: entry.en, book: entry.book ?? "galore", ...(entry.book ? {} : { proposedPrice: true }) } } };
}

/* ---------------- carpetas de los compendios ---------------- */

/**
 * Carpetas de cada compendio, en el orden de las reglas (orden manual); dentro de cada una, los objetos por orden
 * alfabético. Las armas van por clase y, dentro, por alcance; las armaduras por tipo; la munición por clase.
 */
const MAGIC_FOLDER = { key: "magic", children: MAGIC_RARITIES.map(r => ({ key: `magic-${r}`, label: `magic-${r}` })) };
const FOLDER_TREE = {
  armas: [...["simple", "martial", "advanced", "exotic"].map(key => ({ key, children: [{ key: `${key}M`, label: "melee" }, { key: `${key}R`, label: "ranged" }] })), MAGIC_FOLDER],
  armaduras: [...["clothing", "light", "medium", "heavy", "shield"].map(key => ({ key })), MAGIC_FOLDER],
  municion: [...["arrow", "crossbowBolt", "slingBullet", "blowgunNeedle", "firearmBullet", "metalShot", "rifleRound", "shotgunShell", "grenadeRound",
    "cannonball", "ballistaBolt", "harpoonRound", "bellowsCanister"].map(key => ({ key })), MAGIC_FOLDER],
  equipo: [...["bombs", "traps", "potions", "weaponOils", "poisons", "gear", "clothing", "tools", "packs", "powder", "specialAmmo", "clockwork", "fetishes"].map(key => ({ key })), MAGIC_FOLDER, { key: "volo" }],
  conjuros: Array.from({ length: 10 }, (_, level) => ({ key: `level-${level}` })),
  materiales: ["ingots", "gems", "upgrades", "enchants", "runestones"].map(key => ({ key })),
  paquetes: ["starter", "class", "bundles", "racial", "contents"].map(key => ({ key }))
};
const folderId = (pack, key) => stableId(`folder:${pack}:${key}`);
const folderName = (pack, label) => loc(`Folder.${pack}.${label}`);

const isMaterialEntry = (entry) => entry.folder === "materials" || entry.folder === "runestones";

const MAGIC_BOOKS = new Set(["fimr", "nybor"]);
const POWDER_BOOKS = new Set(["lockedLoaded", "gunpowderCodex", "fazBindlestick"]);
const POWDER_NAME = /\bgun|powder|cartridge|bandolier|firearm|magazine|speedloader/i;
/** El equipo era una sola carpeta con quinientas cosas (2.16.0): lo mágico va por rareza y lo demás, por para qué sirve. */
function gearFolder(entry) {
  if (/fetish/.test(entry.id)) return "fetishes";
  if (MAGIC_BOOKS.has(entry.book) || (MAGIC_RARITIES.includes(entry.rarity) && entry.rarity !== "common")) return `magic-${entry.rarity ?? "common"}`;
  if (entry.subtype === "ammo") return "specialAmmo";
  if (POWDER_BOOKS.has(entry.book) || POWDER_NAME.test(entry.en)) return "powder";
  if (/^clockwork\b/i.test(entry.en)) return "clockwork";
  if (entry.kind === "tool" || /tools|\bkit\b/i.test(entry.en)) return "tools";
  if (/'s pack\b/i.test(entry.en)) return "packs";
  if (/shoes|boots|sandals|clothing|night-suit|disguise|kimono|surcoat/i.test(entry.en)) return "clothing";
  return "gear";
}

/** La carpeta (clave) de un objeto del catálogo, o null. */
export function folderKeyOf(entry) {
  if (isMaterialEntry(entry)) {
    if (entry.forMaterial) return "ingots";
    if (entry.forUpgrade) return "upgrades";
    if (entry.forEnchant) return "enchants";
    if (entry.forRunestone) return "runestones";
    return "gems";
  }
  if (entry.folder === "gear") return gearFolder(entry);
  if (entry.folder) return entry.folder;
  // Los objetos mágicos con nombre propio (tesoro, no equipo de tienda) van en «Objetos mágicos», por rareza.
  if (["weapon", "armor", "shield", "ammo"].includes(entry.kind) && isMagicItem(entry)) return `magic-${magicRarity(entry)}`;
  if (entry.kind === "weapon") return entry.category;
  if (entry.kind === "shield") return "shield";
  if (entry.kind === "armor") return entry.category;
  if (entry.kind === "ammo") return entry.ammoType;
  return null;
}

const PACK_OF = { weapon: "armas", armor: "armaduras", shield: "armaduras", ammo: "municion", consumable: "equipo", equipment: "equipo", loot: "equipo", tool: "equipo" };
const packOfEntry = (entry) => isMaterialEntry(entry) ? "materiales" : PACK_OF[entry.kind];

/** Las carpetas de cada compendio (las de arriba antes que sus hijas). Sólo las que tienen algo dentro. */
export function buildFolders() {
  const used = new Set([...[...CATALOG, ...GEAR].map(e => `${packOfEntry(e)}:${folderKeyOf(e)}`), ...["starter", "class", "bundles", "racial", "contents"].map(k => `paquetes:${k}`), ...SPELLS.map(s => `conjuros:level-${Number(s.level) || 0}`)]);
  const out = {};
  for (const [pack, tree] of Object.entries(FOLDER_TREE)) {
    const list = [];
    tree.forEach((node, i) => {
      const children = (node.children ?? []).filter(c => used.has(`${pack}:${c.key}`));
      if (!children.length && !used.has(`${pack}:${node.key}`)) return;
      const id = folderId(pack, node.key);
      list.push({ _id: id, name: folderName(pack, node.key), type: "Item", folder: null, sorting: children.length ? "m" : "a", sort: (i + 1) * 100000, color: null });
      children.forEach((c, j) => list.push({ _id: folderId(pack, c.key), name: folderName(pack, c.label), type: "Item", folder: id, sorting: "a", sort: (j + 1) * 100000, color: null }));
    });
    out[pack] = list;
  }
  return out;
}

/** El objeto del compendio: el de la ficha más su carpeta. */
const inFolder = (entry) => ({ ...buildItem(entry), folder: folderId(PACK_OF[entry.kind], folderKeyOf(entry)) });

/** Todo, repartido por compendio (con su carpeta). */
function stdItemDoc(key, containerId, contentId) {
  const def = STD_GEAR[key];
  if (!def) throw new Error(`STD_GEAR desconocido: ${key}`);
  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  const name = isEs ? def.es : def.en;
  const rawDesc = STD_DESC[key]?.[isEs ? "es" : "en"] ?? (isEs ? `${def.es} (equipo de aventura incluido en paquete).` : `${def.en} (adventuring gear included in pack).`);
  const desc = `<p>${esc(rawDesc)}</p>`;
  const base = {
    _id: contentId,
    name,
    type: def.type,
    img: def.img,
    folder: folderId("paquetes", "contents"),
    system: {
      description: { value: desc, chat: "" },
      identifier: key,
      quantity: 1,
      weight: { value: def.weight ?? 0, units: "lb" },
      price: { value: def.cost ?? 0, denomination: "gp" },
      rarity: "",
      identified: true,
      container: containerId,
      properties: []
    },
    effects: [],
    flags: { [MODULE_ID]: { id: key, source: def.en, book: "packs" } }
  };
  if (def.type === "consumable") {
    base.system.type = { value: def.subtype ?? "trinket", subtype: "" };
    base.system.uses = { max: String(def.uses ?? 1), spent: 0, recovery: [], autoDestroy: def.autoDestroy ?? true };
  } else if (def.type === "equipment") {
    base.system.type = { value: "trinket", baseItem: "" };
    base.system.equipped = false;
  } else if (def.type === "tool") {
    base.system.type = { value: def.subtype ?? "art", baseItem: "" };
  } else if (def.type === "loot") {
    base.system.type = { value: "gear", subtype: "" };
  }
  return base;
}

export function buildPacks() {
  const catById = new Map(CATALOG.map(c => [c.id, c]));
  const gearById = new Map(GEAR.map(g => [g.id, g]));
  const isEs = (game.i18n?.lang ?? "es").startsWith("es");
  const containers = [];
  const contents = [];

  for (const pack of PACKS) {
    const cid = stableId(pack.id);
    const desc = `<p>${esc(isEs ? pack.descEs : pack.descEn)}</p><p class="aa-source">${esc(loc("Build.SourcePacks", { name: englishName(pack.en) }))}</p>`;
    containers.push({
      _id: cid,
      name: itemName(pack),
      type: "container",
      img: pack.img,
      folder: folderId("paquetes", pack.folder),
      system: {
        description: { value: desc, chat: "" },
        identifier: pack.id,
        quantity: 1,
        weight: { value: 0, units: "lb" },
        price: { value: pack.cost, denomination: "gp" },
        rarity: "",
        identified: true,
        capacity: { count: null, volume: { value: null, units: "cubicFoot" }, weight: { value: 300, units: "lb" } },
        currency: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 },
        properties: []
      },
      effects: [],
      flags: { [MODULE_ID]: { id: pack.id, source: pack.en, book: "packs" } }
    });

    pack.items.forEach((spec, idx) => {
      const refKey = spec.cat ?? spec.gear ?? spec.std;
      const itemId = stableId(`${pack.id}:c:${idx}:${refKey}`);
      let doc;
      if (spec.cat) {
        const entry = catById.get(spec.cat);
        if (!entry) throw new Error(`Catalog item not found for pack ${pack.id}: ${spec.cat}`);
        doc = foundry.utils.deepClone(buildItem(entry));
        doc._id = itemId;
        doc.folder = folderId("paquetes", "contents");
        doc.system.container = cid;
        if (spec.qty) doc.system.quantity = spec.qty;
      } else if (spec.gear) {
        const entry = gearById.get(spec.gear);
        if (!entry) throw new Error(`Gear item not found for pack ${pack.id}: ${spec.gear}`);
        doc = foundry.utils.deepClone(buildGear(entry));
        doc._id = itemId;
        doc.folder = folderId("paquetes", "contents");
        doc.system.container = cid;
        if (spec.qty) doc.system.quantity = spec.qty;
      } else {
        doc = stdItemDoc(spec.std, cid, itemId);
        if (spec.qty) doc.system.quantity = spec.qty;
      }
      contents.push(doc);
    });
  }

  return [...containers, ...contents];
}


export function buildFazFeat(feat) {
  const isEs = (game?.i18n?.lang ?? "es").startsWith("es");
  const name = isEs ? feat.es : feat.en;
  const desc = loc(`ItemDesc.${feat.id}`);
  const effects = [];
  if (feat.id === "fb-feat-gunslinger") {
    effects.push({
      _id: stableId(`eff:${feat.id}`).slice(0, 16),
      name,
      img: ITEM_ICONS[feat.id] ?? "icons/skills/targeting/crosshair-pointed-orange.webp",
      transfer: true,
      disabled: false,
      changes: [aeChange("system.attributes.init.bonus", "add", "@prof")],
      flags: { [MODULE_ID]: { fbFeat: feat.id } }
    });
  }
  return {
    _id: stableId(feat.id),
    name,
    type: "feat",
    img: ITEM_ICONS[feat.id] ?? "icons/skills/targeting/crosshair-pointed-orange.webp",
    system: {
      description: { value: `<div class="aa-item-desc"><p>${esc(desc)}</p><p class="aa-source">${esc(loc("Build.SourceFazBindlestick", { name: feat.en }))}</p></div>`, chat: "" },
      identifier: feat.id,
      type: { value: "feat", subtype: "" },
      requirements: "",
      properties: [],
      activities: {}
    },
    effects,
    flags: { [MODULE_ID]: { id: feat.id, source: feat.en, book: "fazBindlestick" } }
  };
}

export function buildAll() {
  return {
    armas: CATALOG.filter(e => e.kind === "weapon").map(inFolder),
    armaduras: CATALOG.filter(e => e.kind === "armor" || e.kind === "shield").map(inFolder),
    municion: CATALOG.filter(e => e.kind === "ammo").map(inFolder),
    conjuros: SPELLS.map(s => ({ ...buildSpell(s), folder: folderId("conjuros", `level-${Number(s.level) || 0}`) })),
    equipo: [...GEAR.filter(e => !isMaterialEntry(e)).map(e => ({ ...buildGear(e), folder: folderId("equipo", folderKeyOf(e)) })), ...FB_FEATS.map(f => ({ ...buildFazFeat(f), folder: folderId("equipo", "powder") }))],
    materiales: GEAR.filter(isMaterialEntry).map(e => ({ ...buildGear(e), folder: folderId("materiales", folderKeyOf(e)) })),
    paquetes: buildPacks()
  };
}

/** Tablas aleatorias de botín para el compendio `tablas`. */
export function buildTables() {
  const byId = new Map(GEAR.map(g => [g.id, g]));
  const catById = new Map(CATALOG.map(c => [c.id, c]));
  const mkTable = (id, img, entries, pack = "equipo") => {
    let cursor = 1;
    const results = entries.map(({ entry, w = 1 }) => {
      const start = cursor;
      const end = cursor + w - 1;
      cursor = end + 1;
      return {
        _id: stableId(`table:${id}:${entry.id}`),
        type: "document",
        documentUuid: `Compendium.${MODULE_ID}.${pack}.Item.${stableId(entry.id)}`,
        name: itemName(entry),
        img: IMG(entry.id),
        weight: w,
        range: [start, end],
        drawn: false
      };
    });
    return {
      _id: stableId(`table:${id}`),
      name: loc(`Table.${id}.Name`),
      description: loc(`Table.${id}.Desc`),
      img,
      formula: `1d${cursor - 1}`,
      replacement: true,
      displayRoll: true,
      results
    };
  };

  const smithKits = GEAR.filter(g => g.forUpgrade && !["kit-heated", "kit-frozen", "kit-runic"].includes(g.id)).map(entry => ({ entry, w: 1 }));
  const arcanistLoot = GEAR.filter(g => g.forEnchant || g.forNybor || ["kit-heated", "kit-frozen", "kit-runic"].includes(g.id)).map(entry => ({ entry, w: 1 }));
  const ingots = [
    { entry: byId.get("silver-ingot"), w: 3 },
    { entry: byId.get("cold-iron-ingot"), w: 2 },
    { entry: byId.get("masterwork-kit"), w: 2 },
    { entry: byId.get("adamantine-ingot"), w: 2 },
    { entry: byId.get("mithral-ingot"), w: 1 },
    { entry: byId.get("darksteel-ingot"), w: 1 },
    { entry: byId.get("darkwood-lumber"), w: 2 },
    { entry: byId.get("ironwood-timber"), w: 2 },
    { entry: byId.get("shadowsilk-bolt"), w: 2 },
    { entry: byId.get("deep-crystal-shard"), w: 1 },
    { entry: byId.get("dragonhide-scales"), w: 1 },
    { entry: byId.get("tamahagane-ingot"), w: 1 },
    { entry: byId.get("azurite-ingot"), w: 1 },
    { entry: byId.get("fervidite-ingot"), w: 1 },
    { entry: byId.get("glass-steel-ingot"), w: 1 },
    { entry: byId.get("sarishan-steel-ingot"), w: 2 },
    { entry: byId.get("tempered-sarishan-ingot"), w: 1 }
  ].filter(x => x.entry);
  const gearWeight = (g) => (g.cost <= 5 ? 4 : g.cost <= 25 ? 3 : g.cost <= 75 ? 2 : 1);
  const potionWeight = (g) => (g.cost <= 60 ? 4 : g.cost <= 300 ? 3 : g.cost <= 1000 ? 2 : 1);
  const ammoWeight = (c) => {
    const gp = (c.cost?.value ?? 1) * (CP[c.cost?.denomination ?? "gp"] ?? 100) / 100;
    return gp <= 5 ? 4 : gp <= 25 ? 3 : gp <= 80 ? 2 : 1;
  };
  const advGear = GEAR.filter(g => g.kind !== "loot" && !isMaterialEntry(g) && !["potions", "poisons"].includes(g.folder) && !g.id.endsWith("-pack")).map(entry => ({ entry, w: gearWeight(entry) }));
  const potionsPoisons = GEAR.filter(g => ["potions", "poisons"].includes(g.folder)).map(entry => ({ entry, w: potionWeight(entry) }));
  const specAmmo = [
    "blunt-arrows", "bodkin-arrows", "whistling-arrows", "signal-arrows", "flight-arrows", "broadhead-war-arrows",
    "fire-arrows", "firecracker-ammo", "broadhead-arrows", "shadow-ammo", "berserk-dart", "sleep-dart",
    "bodkin-bolts", "barbed-bolts", "grappling-bolts", "draconite-bolt", "bait-bolt", "broadhead-bolt",
    "exploding-bolt", "piercing-bolt", "precision-bolt", "shrapnel-bolt", "bleeding-bolt",
    "pellet-bolts", "fukimi-bari", "metsubishi", "needle-cluster", "silvered-shot", "incendiary-shot", "launcher-grenade",
    "ice-arrows", "lightning-arrows", "poison-arrows", "acid-arrows", "thunder-arrows", "rope-arrows", "smoke-arrows", "armor-piercing-arrows", "holy-arrows", "razor-arrows", "explosive-arrows", "net-canister",
    "charm-arrows", "mark-hunter-arrows", "suppressing-arrows", "flash-arrows", "corruption-arrows", "life-leeching-arrows", "cowardice-arrows", "polymorph-arrows", "boxing-arrows", "teleportation-arrows", "disruptor-arrows", "seeker-arrows",
    "arbalest-punch-bolts", "arbalest-siege-bolts", "arbalest-impact-bolts", "arbalest-whistler-bolts",
    "ice-bolts", "lightning-bolts", "poison-bolts", "acid-bolts", "thunder-bolts", "armor-piercing-bolts", "holy-bolts", "razor-bolts", "explosive-bolts", "seeker-bolts"
  ].map(id => catById.get(id)).filter(Boolean).map(entry => ({ entry, w: ammoWeight(entry) }));

  const eaWeight = (c) => ({ common: 6, uncommon: 4, rare: 2, veryRare: 1, legendary: 1 }[c.rarity] ?? 2);
  const ea101 = CATALOG.filter(c => c.kind === "ammo" && c.book === "enchantedAmmo").map(entry => ({ entry, w: eaWeight(entry) }));
  const eaLeg = CATALOG.filter(c => c.kind === "ammo" && c.book === "legendaryLocker").map(entry => ({ entry, w: 1 }));
  const fimrRunes = GEAR.filter(g => g.book === "fimr" && g.folder === "runestones").map(entry => ({ entry, w: 1 }));
  const fimrLootGear = GEAR.filter(g => g.book === "fimr" && g.kind !== "loot").map(entry => ({ entry, w: gearWeight(entry) }));
  const motrMaterials = GEAR.filter(g => g.book === "materialsRealms" && isMaterialEntry(g)).map(entry => ({ entry, w: gearWeight(entry) }));
  const motrAlchPoisons = GEAR.filter(g => g.book === "materialsRealms" && !isMaterialEntry(g)).map(entry => ({ entry, w: gearWeight(entry) }));
  const adTavernDrinks = GEAR.filter(g => g.book === "alcoholDrugs" && !g.addiction).map(entry => ({ entry, w: gearWeight(entry) }));

  return [
    mkTable("smith-kits", "icons/weapons/hammers/hammer-double-sledge-engraved.webp", smithKits, "materiales"),
    mkTable("arcanist-runes", "icons/magic/symbols/runes-star-pentagon-magenta.webp", arcanistLoot, "materiales"),
    mkTable("forge-ingots", "icons/commodities/metal/ingot-stamped-bronze.webp", ingots, "materiales"),
    mkTable("adventure-gear", "icons/commodities/tech/smoke-bomb-purple.webp", advGear),
    mkTable("potions-poisons", "icons/commodities/materials/liquid-orange.webp", potionsPoisons),
    mkTable("special-ammo", "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp", specAmmo, "municion"),
    mkTable("runestones", "icons/magic/symbols/runes-star-pentagon-orange-purple.webp", GEAR.filter(g => g.forRunestone).map(entry => ({ entry, w: 1 })), "materiales"),
    mkTable("ghesh-bombs", "icons/weapons/thrown/bomb-spiked-purple.webp", GEAR.filter(g => g.folder === "bombs" && (g.use?.dc === "grenadier" || ["healing-grenade", "light-shell", "smoke-bomb-ghesh", "spellstoring-shell", "voicebox-bomb", "warding-grenade"].includes(g.id))).map(entry => ({ entry, w: gearWeight(entry) }))),
    mkTable("enchanted-ammo-101", "icons/weapons/ammunition/arrow-broadhead-glowing-orange.webp", ea101, "municion"),
    mkTable("legendary-locker", "icons/weapons/ammunition/arrow-broadhead.webp", eaLeg, "municion"),
    mkTable("fimr-runes", "icons/magic/symbols/runes-star-pentagon-orange-purple.webp", fimrRunes, "materiales"),
    mkTable("fimr-treasures", "icons/svg/chest.svg", fimrLootGear),
    mkTable("motr-materials", "icons/commodities/gems/gem-faceted-blue.webp", motrMaterials, "materiales"),
    mkTable("motr-alchemy-poisons", "icons/commodities/materials/liquid-green.webp", motrAlchPoisons),
    mkTable("ad-tavern-drinks", "icons/consumables/potions/potion-flask-corked-orange.webp", adTavernDrinks)
  ];
}
