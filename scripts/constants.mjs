export const MODULE_ID = "armas-ampliadas";
export const VERSION = "2.4.12";

export const loc = (key, data) => {
  const full = `AA.${key}`;
  return data ? game.i18n.format(full, data) : game.i18n.localize(full);
};

export const esc = (s) => {
  const fn = globalThis.foundry?.utils?.escapeHTML;
  if (typeof fn === "function") return fn(String(s ?? ""));
  return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
};
