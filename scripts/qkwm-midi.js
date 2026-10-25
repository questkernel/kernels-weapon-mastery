/* Kernel's Weapon Mastery — Foundry v14, D&D 5e and Midi-QOL. */

const QKWM = globalThis.KernelsWeaponMastery = globalThis.KernelsWeaponMastery ?? {};
globalThis.QKA = globalThis.QKA ?? {};

QKWM.ID = "kernels-weapon-mastery";
QKWM.LEGACY_ID = "weapon-mastery-free";
QKWM.VERSION = "2.2.3-dev.4";
QKWM.SOCKET = `module.${QKWM.ID}`;
QKWM.ICON = "modules/kernels-weapon-mastery/assets/qk-fantasy-round.webp";
QKWM.MASTERIES = new Set(["cleave", "graze", "nick", "push", "sap", "slow", "topple", "vex"]);
QKWM.SOCKET_ACTIONS = new Set(["postGMDetail", "createMasteryEffect", "deleteMasteryEffects", "rollToppleSave"]);

// 2024 PHB defaults. These are used only as a fallback when an enchanted,
// silvered, or templated copy of a PHB weapon no longer exposes the core
// dnd5e mastery field on the item sheet. Explicit item/system/flag mastery
// data still wins.
QKWM.PHB_WEAPON_MASTERIES = Object.freeze({
  club: "slow",
  dagger: "nick",
  greatclub: "push",
  handaxe: "vex",
  javelin: "slow",
  lighthammer: "nick",
  mace: "sap",
  quarterstaff: "topple",
  sickle: "nick",
  spear: "sap",
  lightcrossbow: "slow",
  dart: "vex",
  shortbow: "vex",
  sling: "slow",
  battleaxe: "topple",
  flail: "sap",
  glaive: "graze",
  greataxe: "cleave",
  greatsword: "graze",
  halberd: "cleave",
  lance: "topple",
  longsword: "sap",
  maul: "topple",
  morningstar: "sap",
  pike: "push",
  rapier: "vex",
  scimitar: "nick",
  shortsword: "vex",
  trident: "topple",
  warpick: "sap",
  warhammer: "push",
  whip: "slow",
  blowgun: "vex",
  handcrossbow: "vex",
  heavycrossbow: "push",
  longbow: "slow",
  net: "slow"
});
QKWM.PHB_WEAPON_KEYS = Object.freeze(Object.keys(QKWM.PHB_WEAPON_MASTERIES).sort((a, b) => b.length - a.length));

QKA.weaponMastery = QKWM;

const MODES = () => globalThis.CONST?.ACTIVE_EFFECT_MODES ?? { ADD: 2, MULTIPLY: 1, OVERRIDE: 5, CUSTOM: 0 };

function versionAtLeast(current, minimum) {
  current = String(current ?? "0");
  minimum = String(minimum ?? "0");
  return current === minimum || foundry.utils.isNewerVersion(current, minimum);
}

function dnd6Plus() {
  return game.system?.id === "dnd5e" && versionAtLeast(game.system.version, "6.0.0");
}

function setting(key, fallback = null) {
  try { return game.settings.get(QKWM.ID, key); }
  catch { return fallback; }
}

function debug(...args) {
  if (setting("debug", false)) console.log("QKWM |", ...args);
}

function warn(...args) {
  console.warn("QKWM |", ...args);
}

function esc(value) {
  return foundry.utils.escapeHTML(String(value ?? ""));
}

function stripHtml(value) {
  const raw = String(value ?? "");
  try {
    const div = document.createElement("div");
    div.innerHTML = raw;
    return (div.textContent || div.innerText || raw).trim();
  } catch {
    return raw.replace(/<[^>]*>/g, "").trim();
  }
}

function titleCase(value) {
  const s = String(value ?? "").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
}

function midiReady() {
  return !!(game.modules.get("midi-qol")?.active && globalThis.MidiQOL);
}

function isGM() {
  return !!game.user?.isGM;
}

function activeGM() {
  return game.users?.find(u => u.active && u.isGM) ?? null;
}

function getProp(obj, path, fallback = null) {
  try {
    const v = foundry.utils.getProperty(obj, path);
    return v === undefined ? fallback : v;
  } catch { return fallback; }
}

function readFlag(doc, scope, key, fallback = null) {
  // Do not call Document#getFlag for legacy/unregistered scopes. Foundry v14
  // validates flag scopes and will throw for an inactive scope such as "qka".
  const v = getProp(doc, `flags.${scope}.${key}`, undefined);
  return v === undefined ? fallback : v;
}

function jQueryLike(nodes) {
  const list = Array.from(nodes ?? []);
  list.each = function each(fn) { this.forEach((el, i) => fn.call(el, i, el)); return this; };
  list.on = function on(eventName, selectorOrHandler, maybeHandler) {
    const delegated = typeof selectorOrHandler === "string";
    const handler = delegated ? maybeHandler : selectorOrHandler;
    if (typeof handler !== "function") return this;
    this.forEach(el => el.addEventListener(eventName, event => {
      if (!delegated) return handler.call(el, event);
      const match = event.target?.closest?.(selectorOrHandler);
      if (match && el.contains(match)) handler.call(match, event);
    }));
    return this;
  };
  list.attr = function attr(name, value) {
    if (value === undefined) return this[0]?.getAttribute?.(name);
    this.forEach(el => el.setAttribute?.(name, value));
    return this;
  };
  list.data = function data(name, value) {
    if (!name) return this[0]?.dataset ?? {};
    if (value === undefined) return this[0]?.dataset?.[name];
    this.forEach(el => { if (el.dataset) el.dataset[name] = value; });
    return this;
  };
  list.addClass = function addClass(cls) { this.forEach(el => el.classList?.add(...String(cls).split(/\s+/).filter(Boolean))); return this; };
  list.removeClass = function removeClass(cls) { this.forEach(el => el.classList?.remove(...String(cls).split(/\s+/).filter(Boolean))); return this; };
  list.toggleClass = function toggleClass(cls, force) { this.forEach(el => el.classList?.toggle(cls, force)); return this; };
  list.hasClass = function hasClass(cls) { return !!this[0]?.classList?.contains(cls); };
  list.val = function val(value) { if (value === undefined) return this[0]?.value; this.forEach(el => { if ("value" in el) el.value = value; }); return this; };
  list.text = function text(value) { if (value === undefined) return this[0]?.textContent ?? ""; this.forEach(el => { el.textContent = value; }); return this; };
  list.html = function html(value) { if (value === undefined) return this[0]?.innerHTML ?? ""; this.forEach(el => { el.innerHTML = value; }); return this; };
  list.hide = function hide() { this.forEach(el => { if (el.style) el.style.display = "none"; }); return this; };
  list.show = function show() { this.forEach(el => { if (el.style) el.style.display = ""; }); return this; };
  list.remove = function remove() { this.forEach(el => el.remove?.()); return this; };
  list.find = function find(selector) { return jQueryLike(this.flatMap(el => Array.from(el.querySelectorAll?.(selector) ?? []))); };
  return list;
}

function installHtmlFindCompat() {
  // Item Piles 3.3.1 + dnd5e 5.3.3 currently registers a chat render hook
  // that still calls html.find(...). Foundry v14 passes HTMLElement. This
  // small compat layer stops that external hook from breaking every chat card.
  if (!globalThis.HTMLElement?.prototype) return;
  if (typeof globalThis.HTMLElement.prototype.find === "function") return;
  Object.defineProperty(globalThis.HTMLElement.prototype, "find", {
    configurable: true,
    value(selector) {
      if (globalThis.jQuery) return globalThis.jQuery(this).find(selector);
      if (globalThis.$) return globalThis.$(this).find(selector);
      return jQueryLike(this.querySelectorAll?.(selector));
    }
  });
}

function selectedValueFromDialogHtml(html, selector) {
  if (html?.find) return html.find(selector)?.val?.() ?? html.find(selector)?.[0]?.value ?? null;
  return html?.querySelector?.(selector)?.value ?? null;
}

async function fromUuidSafe(uuid) {
  if (!uuid) return null;
  try { return await fromUuid(uuid); }
  catch { return null; }
}

function fromUuidSyncSafe(uuid) {
  if (!uuid) return null;
  try { return fromUuidSync(uuid); }
  catch { return null; }
}

function hasProp(props, key) {
  if (!props) return false;
  if (props instanceof Set) return props.has(key);
  if (Array.isArray(props)) return props.includes(key);
  if (typeof props === "object") return !!props[key];
  return false;
}

function normalizeMastery(raw) {
  if (!raw) return "";
  if (typeof raw === "object") raw = raw.value ?? raw.id ?? raw.slug ?? "";
  const s = String(raw).trim().toLowerCase().replace(/[^a-z]/g, "");
  return QKWM.MASTERIES.has(s) ? s : "";
}

function masteryValuesFromObject(value, out = []) {
  if (value == null) return out;
  if (Array.isArray(value)) {
    for (const entry of value) masteryValuesFromObject(entry, out);
    return out;
  }
  if (typeof value === "object") {
    // Prefer fields explicitly named mastery, but also unwrap the common
    // Foundry value/id/slug shapes used by item and activity data.
    for (const [key, entry] of Object.entries(value)) {
      if (String(key).toLowerCase() === "mastery") out.push(entry);
      else if (["value", "id", "slug"].includes(String(key).toLowerCase())) out.push(entry);
      else if (typeof entry === "object") masteryValuesFromObject(entry, out);
    }
    return out;
  }
  out.push(value);
  return out;
}

function getMastery(item, wf = null) {
  const activity = wf?.activity ?? wf?.itemCardData?.activity ?? null;
  const workflowItemData = wf?.itemData ?? wf?.item?.toObject?.() ?? null;
  const candidates = [
    // dnd5e 6 stores the mastery actually selected for this attack on the attack roll.
    // Prefer it over the item's default so Tactical Master and other alternate mastery
    // choices resolve the property used for this specific attack.
    wf?.attackRoll?.options?.mastery,
    wf?.attackRolls?.[0]?.options?.mastery,
    wf?.rolls?.[0]?.options?.mastery,
    wf?.options?.mastery,
    wf?.workflowOptions?.mastery,
    activity?.mastery,
    activity?.system?.mastery,
    getProp(activity, "flags.dnd5e.mastery"),
    getProp(item, "system.mastery"),
    getProp(item, "system.mastery.value"),
    getProp(workflowItemData, "system.mastery"),
    readFlag(item, "qka", "mastery"),
    readFlag(item, "wm", "mastery"),
    readFlag(item, QKWM.ID, "mastery"),
    ...masteryValuesFromObject(getProp(item, "flags.dnd5e.last", {})),
    ...masteryValuesFromObject(getProp(workflowItemData, "flags.dnd5e.last", {}))
  ];
  for (const c of candidates) {
    const m = normalizeMastery(c);
    if (m) return m;
  }

  // Every standard 2024 weapon is covered here. This also catches enchanted,
  // silvered, imported, or duplicated items whose live mastery field has been
  // stripped while preserving baseItem, identifier, compendium source, or name.
  return inferMasteryFromWeapon(item);
}

QKWM.getMastery = getMastery;

function npcMasteryEnabled(actor) {
  return actor?.type === "npc" && setting("npcWeaponMastery", false) === true;
}

function hasWeaponMastery(actor) {
  return npcMasteryEnabled(actor) || actorMasteryChoiceKeys(actor).size > 0;
}

function asArray(value) {
  if (value == null || value === false) return [];
  if (Array.isArray(value)) return value;
  if (value instanceof Set) return Array.from(value);
  if (typeof value === "object") {
    const out = [];
    if ("value" in value) out.push(...asArray(value.value));
    if ("chosen" in value) out.push(...asArray(value.chosen));
    if ("bonus" in value) out.push(...asArray(value.bonus));
    for (const [k, v] of Object.entries(value)) {
      if (["value", "chosen", "bonus"].includes(k)) continue;
      if (v === true) out.push(k);
      else if (typeof v === "string" || Array.isArray(v) || v instanceof Set) out.push(...asArray(v));
    }
    return out;
  }
  return [value];
}

function normalizeWeaponKey(value) {
  if (!value) return "";

  let raw = "";
  if (typeof value === "object") {
    raw = value.value ?? value.id ?? value.slug ?? value.name ?? value.key ?? "";
  } else {
    raw = String(value);
  }

  raw = raw.trim().toLowerCase();
  if (!raw) return "";

  const clean = v => String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/^system\.traits\.weaponprof\./, "")
    .replace(/[^a-z0-9:]/g, "");

  const aliases = {
    simple: "sim",
    simpleweapon: "sim",
    simpleweapons: "sim",
    martial: "mar",
    martialweapon: "mar",
    martialweapons: "mar"
  };

  // dnd5e advancement format:
  // weapon:mar:scimitar -> scimitar
  // weapon:sim:shortbow -> shortbow
  const parts = clean(raw).split(":").filter(Boolean);
  const ignored = new Set(["weapon", "weapons", "mastery", "masteries", "sim", "simple", "mar", "martial"]);

  if (parts.length > 1) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const part = aliases[parts[i]] ?? parts[i];
      if (!ignored.has(part)) return part;
    }
  }

  const s = clean(raw).replace(/:/g, "");
  return aliases[s] ?? s;
}

function inferredWeaponKeysFromName(value) {
  const normalized = normalizeWeaponKey(value);
  if (!normalized) return [];

  const out = new Set();
  for (const key of QKWM.PHB_WEAPON_KEYS) {
    if (normalized === key || normalized.includes(key)) out.add(key);
  }
  return Array.from(out);
}

function inferMasteryFromWeapon(item) {
  if (!item || item.type !== "weapon") return "";
  for (const key of itemWeaponKeys(item)) {
    const mastery = QKWM.PHB_WEAPON_MASTERIES[key];
    if (mastery) return mastery;
  }
  return "";
}

function itemWeaponKeys(item) {
  const keys = new Set();
  if (!item || item.type !== "weapon") return keys;

  const add = v => {
    const n = normalizeWeaponKey(v);
    if (n) keys.add(n);
  };

  // Authoritative dnd5e v14 weapon identity.
  // Enchantments like Silvered Weapon, +1 Weapon, Flaming Weapon, etc. should
  // leave this as the original base weapon.
  add(getProp(item, "system.type.baseItem"));

  // Secondary fallbacks if a custom, enchanted, or imported item lacks baseItem.
  add(getProp(item, "system.identifier"));
  add(getProp(item, "flags.dnd5e.baseItem"));

  // Compendium/source UUIDs are not weapon keys. Extract only a recognised
  // weapon name from them so opaque IDs can never leak into diagnostics or
  // accidentally become mastery selections.
  for (const source of [
    getProp(item, "flags.core.sourceId"),
    getProp(item, "_stats.compendiumSource"),
    getProp(item, "_stats.duplicateSource")
  ]) {
    for (const key of inferredWeaponKeysFromName(source)) keys.add(key);
  }
  for (const key of inferredWeaponKeysFromName(item.name)) keys.add(key);

  return keys;
}

function actorMasteryChoiceKeys(actor) {
  // Authoritative Foundry dnd5e character-sheet field. Each checked award icon
  // in Configure Weapon Proficiencies is stored here as a weapon key.
  //
  // Do not include weaponProf.mastery.bonus: dnd5e uses that for additional
  // mastery properties available at attack time (for example Tactical Master),
  // not for the actor's selected mastery weapons.
  const selected = actor?.system?.traits?.weaponProf?.mastery?.value;
  return new Set(asArray(selected).map(normalizeWeaponKey).filter(Boolean));
}

function masteryAccess(actor, item, mastery) {
  const choices = actorMasteryChoiceKeys(actor);
  const keys = itemWeaponKeys(item);

  // NPC access doesn't add a mastery property to the weapon.
  if (npcMasteryEnabled(actor) && item?.type === "weapon" && normalizeMastery(mastery)) {
    return { ok: true, code: "npc-mastery", choices, itemKeys: keys };
  }

  if (!choices.size) {
    return {
      ok: false,
      code: "no-mastery-selections",
      reason: "This actor has no Weapon Mastery weapons selected in Configure Weapon Proficiencies.",
      choices,
      itemKeys: keys
    };
  }

  for (const key of keys) {
    if (choices.has(key)) {
      return { ok: true, code: "matched-sheet-mastery", choices, itemKeys: keys };
    }
  }

  return {
    ok: false,
    code: "weapon-not-mastered",
    reason: "This weapon is not checked for Weapon Mastery in Configure Weapon Proficiencies.",
    choices,
    itemKeys: keys
  };
}

async function warnBlockedMastery(wf, mastery, access) {
  const actor = wf?.actor;
  const item = wf?.item;
  const key = workflowKey(wf, `blocked-${mastery}-${access?.code ?? "unknown"}`);
  if (alreadySeen(key)) return;

  // A blocked mastery is not a combat result, so never create a public or
  // whispered chat card for it. Players only need a short, readable notice.
  // Raw matching keys remain available in the console when debug is enabled.
  const weaponName = item?.name ?? "This weapon";
  const message = access?.code === "no-mastery-selections"
    ? `${titleCase(mastery)} unavailable: no Weapon Mastery weapons are selected.`
    : `${titleCase(mastery)} unavailable: ${weaponName} is not selected for Weapon Mastery.`;

  if (setting("blockedMasteryWarning", true) && (isGM() || actor?.isOwner)) {
    ui.notifications.warn(message);
  }

  debug("Mastery blocked", {
    actor: actor?.name ?? null,
    item: item?.name ?? null,
    mastery,
    code: access?.code ?? "unknown",
    reason: access?.reason ?? "Not allowed",
    itemKeys: Array.from(access?.itemKeys ?? itemWeaponKeys(item)),
    actorChoices: Array.from(access?.choices ?? actorMasteryChoiceKeys(actor))
  });
}

function isWeaponAttack(wf) {
  const item = wf?.item;
  if (!item || item.type !== "weapon") return false;
  if (wf?.isMeleeAttack || wf?.isRangedAttack) return true;
  const actionType = getProp(item, "system.actionType", "");
  if (["mwak", "rwak", "weapon"].includes(actionType)) return true;
  const acts = item?.system?.activities ?? {};
  for (const a of Object.values(acts)) {
    const type = a?.attack?.type ?? a?.type;
    if (["mwak", "rwak", "weapon", "attack"].includes(type)) return true;
  }
  return true;
}

function isMeleeWeapon(wf) {
  if (wf?.isMeleeAttack !== undefined) return !!wf.isMeleeAttack;
  const item = wf?.item;
  if (!item) return false;
  const actionType = getProp(item, "system.actionType", "");
  if (actionType === "mwak") return true;
  const props = item.system?.properties;
  const range = item.system?.range ?? {};
  const long = Number(range.long ?? 0);
  const value = Number(range.value ?? 5);
  if (hasProp(props, "rch") || hasProp(props, "reach")) return true;
  if (hasProp(props, "thr") || hasProp(props, "throw") || hasProp(props, "thrown")) return false;
  return long <= 0 && value <= 10;
}

function reachFeet(item) {
  return hasProp(item?.system?.properties, "rch") || hasProp(item?.system?.properties, "reach") ? 10 : 5;
}

function getTokenFromWorkflow(wf) {
  return wf?.token?.object ?? wf?.token ?? canvas.tokens?.get?.(wf?.tokenId) ?? null;
}

function getTokenName(token) {
  return token?.document?.name ?? token?.name ?? token?.actor?.name ?? "Unknown";
}

function getTokenUuid(token) {
  return token?.document?.uuid ?? token?.uuid ?? null;
}

function tokenActor(token) {
  return token?.actor ?? token?.document?.actor ?? null;
}

function isDeadOrDefeatedToken(token) {
  const actor = tokenActor(token);
  if (!actor) return false;

  // Prefer explicit Foundry/dnd5e status state. This preserves legitimate
  // zero-HP-but-not-dead creatures (for example a PC making death saves).
  if (actor.statuses?.has?.("dead") || actor.statuses?.has?.("defeated")) return true;

  for (const effect of actor.effects ?? []) {
    if (effect?.statuses?.has?.("dead") || effect?.statuses?.has?.("defeated")) return true;
    const statusId = String(effect?.getFlag?.("core", "statusId") ?? "").toLowerCase();
    if (statusId === "dead" || statusId === "defeated") return true;
  }

  // Foundry's combat tracker defeat flag can exist independently of an actor
  // status effect, so treat a defeated combatant as a dead Cleave candidate too.
  if (token?.combatant?.defeated || token?.document?.combatant?.defeated) return true;
  const combatant = game.combat?.combatants?.find?.(c =>
    c?.tokenId === token.id ||
    c?.token?.id === token.id ||
    c?.token?.document?.id === token.id
  );
  return !!combatant?.defeated;
}

function safeTargetLabel(token, { gm = false } = {}) {
  if (!token) return "target";
  if (gm || !setting("hideNpcInfoFromPlayers", true) || tokenActor(token)?.hasPlayerOwner) return getTokenName(token);
  return "creature";
}

function safeActorLabel(actor, { gm = false } = {}) {
  if (!actor) return "creature";
  if (gm || !setting("hideNpcInfoFromPlayers", true) || actor.hasPlayerOwner) return actor.name;
  return "Creature";
}

function makeSpeaker(actor, token = null, { publicCard = false, alias = null } = {}) {
  // Foundry v14 wants a TokenDocument here, not a Token object. Keep speaker data plain.
  const tokenDocument = token?.document ?? token ?? null;
  const shouldHide = publicCard && setting("hideNpcInfoFromPlayers", true) && actor && !actor.hasPlayerOwner;
  const safeAlias = alias || (shouldHide ? "Creature" : null);
  try {
    if (safeAlias && shouldHide) return ChatMessage.getSpeaker({ alias: safeAlias });
    const speaker = ChatMessage.getSpeaker({ actor: actor ?? tokenDocument?.actor, token: tokenDocument ?? undefined, alias: safeAlias ?? undefined });
    if (safeAlias) speaker.alias = safeAlias;
    return speaker;
  } catch {
    try { return ChatMessage.getSpeaker(safeAlias ? { alias: safeAlias } : { actor }); }
    catch { return { alias: safeAlias || actor?.name || "Weapon Mastery" }; }
  }
}

function gmWhisperIds() {
  try {
    return ChatMessage.getWhisperRecipients("GM").map(u => typeof u === "string" ? u : u.id).filter(Boolean);
  } catch {
    return Array.from(game.users ?? []).filter(u => u.isGM).map(u => u.id).filter(Boolean);
  }
}

async function safeChatMessage(data = {}, options = {}) {
  const clean = {
    user: game.user?.id,
    speaker: data.speaker ?? ChatMessage.getSpeaker(),
    content: String(data.content ?? ""),
    flags: data.flags ?? {}
  };
  if (Array.isArray(data.whisper) && data.whisper.length) clean.whisper = data.whisper.map(u => typeof u === "string" ? u : u.id).filter(Boolean);
  if (data.flavor) clean.flavor = String(data.flavor);
  try { return await ChatMessage.create(clean, options); }
  catch (err) {
    warn("Chat message create failed", { error: err, data: clean });
    ui.notifications?.warn?.("QK Weapon Mastery: chat card failed; see console for details.");
    return null;
  }
}

function workflowKey(wf, suffix = "") {
  return `${workflowInstanceKey(wf, "workflow")}:${wf?.attackRoll?.total ?? ""}:${suffix}`;
}

function workflowStableKey(wf, suffix = "") {
  return `${wf?.uuid ?? wf?.id ?? wf?.itemCardId ?? wf?.item?.uuid ?? wf?.item?.id ?? "wf"}:${suffix}`;
}

function workflowInstanceKey(wf, suffix = "") {
  // Midi-QOL 14 assigns the activity UUID to Workflow.id. sequenceId and
  // workflowName are stable across hooks for one use but unique on the next use.
  const instance = wf?.sequenceId ?? wf?.workflowName ?? wf?.itemCardUuid ?? wf?.itemCardId;
  return `${instance ?? workflowStableKey(wf, "use")}:${suffix}`;
}

function actorTurnKey(actor, wf, suffix = "") {
  if (game.combat?.started) return `${suffix}:${actor?.uuid ?? actor?.id ?? "actor"}:${game.combat.id}:${game.combat.round}:${game.combat.turn}`;
  return `${suffix}:${actor?.uuid ?? actor?.id ?? "actor"}:${workflowInstanceKey(wf, "turn")}`;
}

function isSecondaryCleave(wf) {
  return !!(
    wf?.workflowOptions?.qkwmCleaveSecondary ||
    wf?.options?.qkwmCleaveSecondary ||
    readFlag(wf?.item, QKWM.ID, "cleaveSecondary", false) ||
    readFlag(wf?.item, "qka", "cleaveSecondary", false)
  );
}

function isSecondaryNick(wf) {
  return !!(
    wf?.workflowOptions?.qkwmNickSecondary ||
    wf?.options?.qkwmNickSecondary
  );
}

function targetSetFromWorkflow(wf) {
  const out = [];
  const push = t => {
    const tok = t?.object ?? t;
    if (tok?.actor && !out.some(x => x.id === tok.id)) out.push(tok);
  };
  for (const t of wf?.targets ?? []) push(t);
  for (const t of wf?.targetSet ?? []) push(t);
  if (!out.length && Array.isArray(wf?.targetUuids)) {
    for (const uuid of wf.targetUuids) {
      const tok = canvas.tokens?.placeables?.find(t => t.document?.uuid === uuid);
      if (tok) push(tok);
    }
  }
  return out;
}

function hitSetFromWorkflow(wf) {
  const ids = new Set();
  for (const t of wf?.hitTargets ?? []) {
    const tok = t?.object ?? t;
    if (tok?.id) ids.add(tok.id);
    if (tok?.document?.uuid) ids.add(tok.document.uuid);
  }
  return ids;
}

function firstHitTarget(wf) {
  const hit = Array.from(wf?.hitTargets ?? [])[0];
  if (hit) return hit.object ?? hit;
  return null;
}

function missedTargets(wf) {
  const targets = targetSetFromWorkflow(wf);
  const hits = hitSetFromWorkflow(wf);
  if (!targets.length) return [];
  if (!hits.size) return targets;
  return targets.filter(t => !hits.has(t.id) && !hits.has(t.document?.uuid));
}

function getAttackAbility(item, actor, wf = null) {
  const candidates = [
    wf?.activity?.attack?.ability,
    wf?.activity?.damage?.ability,
    wf?.attackRoll?.options?.ability,
    item?.system?.ability
  ];
  for (const c of candidates) if (c && actor?.system?.abilities?.[c]) return c;
  const finesse = hasProp(item?.system?.properties, "fin") || hasProp(item?.system?.properties, "finesse");
  const dex = Number(actor?.system?.abilities?.dex?.mod ?? 0);
  const str = Number(actor?.system?.abilities?.str?.mod ?? 0);
  return finesse && dex > str ? "dex" : "str";
}

function abilityMod(actor, ability) {
  return Number(actor?.system?.abilities?.[ability]?.mod ?? 0) || 0;
}

function profBonus(actor) {
  return Number(actor?.system?.attributes?.prof ?? actor?.system?.prof ?? 0) || 0;
}

function firstDamagePart(activity) {
  const parts = activity?.damage?.parts;
  if (!parts) return null;
  if (Array.isArray(parts)) return parts[0] ?? null;
  if (parts instanceof Map || parts?.values) return Array.from(parts.values())[0] ?? null;
  if (typeof parts === "object") return Object.values(parts)[0] ?? null;
  return null;
}

function damageType(item, wf = null) {
  const part = firstDamagePart(wf?.activity);
  const candidates = [
    part?.types,
    part?.type,
    wf?.defaultDamageType,
    getProp(item, "system.damage.base.types"),
    getProp(item, "system.damage.parts.0.1"),
    getProp(item, "system.damage.type")
  ];
  for (let c of candidates) {
    if (!c) continue;
    if (c instanceof Set) c = Array.from(c);
    if (Array.isArray(c)) c = c[0];
    if (typeof c === "object") c = Object.keys(c).find(k => c[k]);
    if (c) return String(c).toLowerCase();
  }
  return "slashing";
}

function baseWeaponDamageNoAbility(item, wf = null) {
  const type = damageType(item, wf);
  const base = getProp(item, "system.damage.base", {}) ?? {};

  let formula = "";
  if (getProp(base, "custom.enabled", false) && base?.custom?.formula) {
    formula = String(base.custom.formula).trim();
  }

  const number = Number(base?.number ?? 0);
  const denomination = Number(base?.denomination ?? 0);
  if (!formula && number > 0 && denomination > 0) formula = `${number}d${denomination}`;

  const legacyPart = getProp(item, "system.damage.parts.0.0", "");
  if (!formula && legacyPart) {
    const dice = Array.from(String(legacyPart).matchAll(/\d+d\d+(?:[khrl]\d+)?/gi)).map(m => m[0]);
    if (dice.length) formula = dice.join(" + ");
  }

  if (!formula) formula = "0";

  const bonus = String(base?.bonus ?? "").trim();
  if (bonus) formula = `(${formula}) + (${bonus})`;

  const magicalBonus = item?.system?.magicAvailable ? String(item.system.magicalBonus ?? "").trim() : "";
  if (magicalBonus) formula = `(${formula}) + (${magicalBonus})`;

  return { formula, type };
}

function disableItemDamage(data) {
  for (const activity of Object.values(data?.system?.activities ?? {})) {
    if (activity?.type === "attack") {
      activity.damage ??= {};
      activity.damage.includeBase = false;
      activity.damage.parts = [];
      activity.damage.critical ??= {};
      activity.damage.critical.bonus = "";
    }
  }
  return data;
}

function gridFt() {
  return Number(canvas.scene?.grid?.distance ?? 5) || 5;
}

function tokenCenter(token) {
  const d = token?.document ?? token;
  const size = canvas.grid?.size ?? 100;
  const w = Number(d?.width ?? 1) * size;
  const h = Number(d?.height ?? 1) * size;
  return token?.center ?? { x: Number(d?.x ?? 0) + w / 2, y: Number(d?.y ?? 0) + h / 2 };
}

function pushDestinationCenter(target, source, feet) {
  const from = tokenCenter(source);
  const current = tokenCenter(target);
  const dx = Number(current.x) - Number(from.x);
  const dy = Number(current.y) - Number(from.y);

  // Foundry square-grid distance is measured in grid spaces, not Euclidean
  // pixels. Normalising by the dominant axis means a 10 ft diagonal push on a
  // 5 ft grid moves two diagonal squares instead of snapping down to one.
  const gridLength = Math.max(Math.abs(dx), Math.abs(dy));
  if (!Number.isFinite(gridLength) || gridLength < 0.001) return null;

  const gridSize = Number(canvas.grid?.size ?? canvas.dimensions?.size ?? 100) || 100;
  const sceneDistance = Number(gridFt()) || 5;
  const pushPixels = (Number(feet) / sceneDistance) * gridSize;
  if (!Number.isFinite(pushPixels) || pushPixels <= 0) return null;

  return {
    x: Number(current.x) + (dx / gridLength) * pushPixels,
    y: Number(current.y) + (dy / gridLength) * pushPixels
  };
}

/**
 * Move a Push target using the Foundry 14 movement lifecycle. On the GM
 * client, use TokenDocument.move() so collision checks and its boolean result
 * are authoritative. Players delegate to Midi-QOL's execute-as-GM API,
 * passing the TokenDocument UUID (not a workflow token wrapper).
 */
function pushFailure(code, detail = {}) {
  QKWM.lastPushFailure = { code, ...detail };
  warn("Push movement declined", QKWM.lastPushFailure);
  return false;
}

async function movePushTarget(target, source, feet) {
  QKWM.lastPushFailure = null;
  if (!target) return pushFailure("missing-target");
  if (!source) return pushFailure("missing-attacker-token");
  const doc = target?.document ?? target;
  if (!doc?.uuid) return pushFailure("missing-target-uuid");
  const destination = pushDestinationCenter(target, source, feet);
  if (!destination) return pushFailure("invalid-push-direction", { feet });

  const options = { animate: true, ignoreWalls: false, ignoreTokens: false };
  // Foundry v14 animates the token display separately from the document's
  // committed position; compare source coordinates, not animated transforms.
  const committedPosition = () => ({
    x: Number(doc._source?.x ?? doc.x),
    y: Number(doc._source?.y ?? doc.y)
  });
  const before = committedPosition();
  const positionChanged = () => {
    const now = committedPosition();
    return Math.hypot(now.x - before.x, now.y - before.y) > 0.5;
  };

  if (isGM() && typeof doc.move === "function") {
    const gridSize = Number(canvas.grid?.size ?? canvas.dimensions?.size ?? 100) || 100;
    // Snap the token's TOP-LEFT position, not its centre; centering on an
    // individual grid cell misaligns Large (2x2) and other multi-cell tokens.
    const topLeft = {
      x: destination.x - Number(doc.width ?? 1) * gridSize / 2,
      y: destination.y - Number(doc.height ?? 1) * gridSize / 2
    };
    const snapped = canvas.grid?.getSnappedPoint?.(topLeft, {
      mode: CONST.GRID_SNAPPING_MODES.TOP_LEFT_VERTEX
    }) ?? topLeft;
    const completed = await doc.move({
      x: snapped.x,
      y: snapped.y,
      action: CONFIG.Token.movement.defaultAction,
      forced: true,
      snapped: true
    }, {
      constrainOptions: { ignoreWalls: false, ignoreTokens: false, ignoreCost: true },
      autoRotate: false
    });
    // Foundry v14 returns a boolean for completed movement. During animation,
    // document coordinates can lag behind that result. Preserve partial moves.
    if (completed === true || positionChanged()) return true;
    return pushFailure("foundry-move-rejected", {
      gm: true,
      targetUuid: doc.uuid,
      from: before,
      destination: snapped,
      returned: completed,
      movementState: doc.movement?.state ?? null,
      movementConstrained: doc.movement?.constrained ?? null
    });
  }

  if (typeof globalThis.MidiQOL?.moveToken !== "function") return pushFailure("midi-movement-api-unavailable");

  // In Foundry v14 a TokenDocument.move() operation is reported via the
  // moveToken hook on every connected client, not necessarily by updateToken.
  // Midi's GM socket can return before the movement confirmation reaches the
  // player. The event's passed waypoints prove actual movement; a planned or
  // wholly blocked movement has no passed waypoints.
  let confirmMovement;
  const movementObserved = new Promise(resolve => { confirmMovement = resolve; });
  const hookId = Hooks.on("moveToken", (updated, movement) => {
    if (updated?.uuid !== doc.uuid) return;
    if (movement?.passed?.waypoints?.length > 0) confirmMovement(true);
  });
  let timer;
  try {
    const result = await MidiQOL.moveToken(doc.uuid, destination, options);
    if (result === true || positionChanged()) return true;
    // Allow time for the remote GM movement to be propagated to this client,
    // including animation, rather than treating a missing socket result as
    // failure immediately.
    const settle = new Promise(resolve => { timer = setTimeout(() => resolve(false), 5000); });
    const confirmed = await Promise.race([movementObserved, settle]);
    if (confirmed) return true;
    return pushFailure("midi-gm-move-unconfirmed", {
      gm: false,
      targetUuid: doc.uuid,
      from: before,
      destination,
      returned: result ?? null,
      movementState: doc.movement?.state ?? null
    });
  } finally {
    if (timer) clearTimeout(timer);
    Hooks.off("moveToken", hookId);
  }
}

function distanceFeet(a, b) {
  try {
    if (typeof MidiQOL?.getDistance === "function") return MidiQOL.getDistance(a, b, true);
  } catch {}
  const pa = tokenCenter(a), pb = tokenCenter(b);
  const size = canvas.grid?.size ?? 100;
  return Math.max(Math.abs(pa.x - pb.x), Math.abs(pa.y - pb.y)) / size * gridFt();
}

function sizeRank(actor, token = null) {
  const raw = String(actor?.system?.traits?.size ?? actor?.system?.details?.size ?? "med").toLowerCase();
  const map = { tiny: 0, sm: 1, small: 1, med: 2, medium: 2, lg: 3, large: 3, huge: 4, grg: 5, gargantuan: 5 };
  if (raw in map) return map[raw];
  const w = Number(token?.document?.width ?? 1);
  if (w >= 4) return 5;
  if (w >= 3) return 4;
  if (w >= 2) return 3;
  return 2;
}

function publicCardHtml({ mastery, item, outcome, lines = [], note = "", actions = [] }) {
  const img = item?.img || QKWM.ICON;
  const itemName = item?.name || "Weapon Mastery";
  return `
    <div class="dnd5e2 qkwm-core-card">
      <div class="chat-card qkwm-card" data-qkwm-card="public">
        <section class="card-header no-description qkwm-card-header">
          <div class="item-icon">
            <img src="${esc(img)}" alt="${esc(itemName)}" class="gold-icon qkwm-card-img">
          </div>
          <div class="name-stacked">
            <span class="title">${esc(titleCase(mastery))} Mastery</span>
            <span class="subtitle">${esc(itemName)}</span>
          </div>
        </section>
        <section class="card-flavor qkwm-outcome">${esc(outcome)}</section>
        ${lines.map(line => `<p class="supplement qkwm-line"><strong>${esc(line.label)}</strong><span>${esc(line.value)}</span></p>`).join("")}
        ${note ? `
          <section class="card-description qkwm-note">
            <div class="wrapper"><p>${esc(note)}</p></div>
          </section>` : ""}
        ${actions.length ? `
          <div class="card-buttons qkwm-actions" role="group" aria-label="Nick extra attack">
            ${actions.map(action => `
              <button type="button" class="qkwm-action-button" data-qkwm-action="nick-attack"
                data-item-uuid="${esc(action.itemUuid)}" data-activity-id="${esc(action.activityId)}"
                data-attack-mode="${esc(action.attackMode)}">
                <i class="fa-solid ${action.attackMode === "thrown-offhand" ? "fa-arrow-up-right-from-square" : "fa-swords"}" aria-hidden="true"></i>
                <span>${esc(action.label)}</span>
              </button>`).join("")}
          </div>` : ""}
      </div>
    </div>`;
}

async function postPublicCard({ mastery, actor, item, token = null, outcome, lines = [], note = "", actions = [], cardFlags = {} }) {
  if (setting("publicCardMode", "brief") === "off") return null;
  return safeChatMessage({
    speaker: makeSpeaker(actor, token, { publicCard: true }),
    content: publicCardHtml({ mastery, item, outcome, lines, note, actions }),
    flags: { [QKWM.ID]: { mastery, version: QKWM.VERSION, public: true, ...cardFlags } }
  });
}

async function postGMDetail({ mastery, actor, item, token = null, target = null, outcome, lines = [], note = "" }) {
  if (!setting("gmDetailWhispers", true)) return null;
  const details = [...lines];
  if (target) details.unshift({ label: "Target", value: getTokenName(target) });
  const payload = {
    mastery,
    actorUuid: actor?.uuid ?? null,
    tokenUuid: getTokenUuid(token),
    itemUuid: item?.uuid ?? null,
    itemName: item?.name ?? "Weapon",
    itemImg: item?.img ?? QKWM.ICON,
    outcome,
    lines: details,
    note
  };
  if (!isGM()) return emitGM("postGMDetail", payload);
  const sourceActor = actor ?? await fromUuidSafe(payload.actorUuid);
  const sourceTokenDoc = await fromUuidSafe(payload.tokenUuid);
  return safeChatMessage({
    speaker: makeSpeaker(sourceActor, sourceTokenDoc, { publicCard: false }),
    whisper: gmWhisperIds(),
    content: publicCardHtml({ mastery, item: { name: payload.itemName, img: payload.itemImg }, outcome, lines: details, note }),
    flags: { [QKWM.ID]: { mastery, version: QKWM.VERSION, gmDetail: true } }
  });
}

function socketForMe(payload) {
  return !!payload?.targetUserId && payload.targetUserId === game.user.id;
}

function userOwnsActor(user, actor) {
  if (!user || !actor) return false;
  if (user.isGM) return true;
  const ownerLevel = CONST.DOCUMENT_OWNERSHIP_LEVELS?.OWNER ?? 3;
  return !!actor.testUserPermission?.(user, ownerLevel);
}

async function validateSocketRequest(payload) {
  if (!socketForMe(payload) || !QKWM.SOCKET_ACTIONS.has(payload?.action)) return false;
  const sender = game.users?.get(payload.fromUserId);
  if (!sender?.active) return false;

  const data = payload.data ?? {};
  const sourceActor = await fromUuidSafe(data.sourceActorUuid ?? data.actorUuid);
  if (!userOwnsActor(sender, sourceActor)) return false;

  if (payload.action === "postGMDetail") {
    if (!QKWM.MASTERIES.has(String(data.mastery ?? "").toLowerCase())) return false;
    const item = await fromUuidSafe(data.itemUuid);
    const tokenDoc = await fromUuidSafe(data.tokenUuid);
    if (data.itemUuid && item?.parent?.uuid !== sourceActor.uuid) return false;
    if (data.tokenUuid && tokenDoc?.actor?.uuid !== sourceActor.uuid) return false;
    return true;
  }

  if (payload.action === "createMasteryEffect") {
    const mastery = String(data.mastery ?? "").toLowerCase();
    if (!["sap", "slow", "vex"].includes(mastery)) return false;
    const sourceItem = await fromUuidSafe(data.sourceItemUuid);
    const targetActor = await fromUuidSafe(data.targetActorUuid);
    return sourceItem?.parent?.uuid === sourceActor.uuid && !!targetActor?.createEmbeddedDocuments;
  }

  if (payload.action === "deleteMasteryEffects") {
    const mastery = String(data.mastery ?? "").toLowerCase();
    const targetActor = await fromUuidSafe(data.actorUuid);
    if (!["sap", "vex"].includes(mastery) || !targetActor?.deleteEmbeddedDocuments) return false;
    return mastery === "sap" ? targetActor.uuid === sourceActor.uuid : true;
  }

  if (payload.action === "rollToppleSave") {
    const sourceItem = await fromUuidSafe(data.sourceItemUuid);
    const sourceTokenDoc = await fromUuidSafe(data.sourceTokenUuid);
    const targetTokenDoc = await fromUuidSafe(data.targetTokenUuid);
    if (sourceItem?.parent?.uuid !== sourceActor.uuid || !targetTokenDoc?.actor) return false;
    if (data.sourceTokenUuid && sourceTokenDoc?.actor?.uuid !== sourceActor.uuid) return false;
    return true;
  }

  return false;
}

async function emitGM(action, data = {}) {
  if (isGM()) return QKWM.actions[action]?.(data);
  const gm = activeGM();
  if (!gm) {
    ui.notifications.warn(`QK Weapon Mastery: ${action} needs an active GM.`);
    return false;
  }
  game.socket.emit(QKWM.SOCKET, { action, data, targetUserId: gm.id, fromUserId: game.user.id });
  return true;
}

function qkEffects(actor, mastery = null) {
  return Array.from(actor?.effects ?? []).filter(e => {
    const m = e.getFlag?.(QKWM.ID, "mastery");
    return m && (!mastery || m === mastery);
  });
}

function findSap(actor) {
  return qkEffects(actor, "sap")[0] ?? null;
}

function findVex(targetActor, sourceActor) {
  return qkEffects(targetActor, "vex").find(e => e.getFlag(QKWM.ID, "sourceActorUuid") === sourceActor?.uuid) ?? null;
}

function matchingMasteryEffects(actor, mastery, sourceActor = null) {
  return qkEffects(actor, mastery).filter(effect =>
    !sourceActor || effect.getFlag(QKWM.ID, "sourceActorUuid") === sourceActor.uuid
  );
}

function itemActivity(item, activityId) {
  if (!item || !activityId) return null;
  const activities = item.system?.activities;
  const direct = activities?.get?.(activityId);
  if (direct) return direct;
  const values = itemActivities(item);
  return values.find(activity => activity?.id === activityId || activity?._id === activityId) ?? null;
}

function itemActivities(item) {
  const activities = item?.system?.activities;
  if (!activities) return [];
  if (typeof activities.values === "function") return Array.from(activities.values());
  return Object.values(activities);
}

function isAttackActivity(activity) {
  return !!(
    activity &&
    (activity.type === "attack" || activity.attack) &&
    activity.canUse !== false &&
    !activity.midiProperties?.automationOnly
  );
}

function toDnd6EffectChange(change) {
  const modes = MODES();
  let type = change?.type;
  if (!type) {
    if (change?.mode === modes.ADD) type = "add";
    else if (change?.mode === modes.OVERRIDE) type = "override";
    else if (change?.mode === modes.MULTIPLY) type = "multiply";
    else type = "custom";
  }
  return {
    key: change?.key ?? "",
    type,
    value: change?.value ?? "",
    priority: change?.priority ?? null,
    phase: change?.phase ?? "initial"
  };
}

function masteryEffect({ mastery, sourceActor, sourceItem, targetActor, name, icon, changes = [], note = "", expiry = "sourceStart" }) {
  const combat = game.combat;
  const flags = {
    [QKWM.ID]: {
      mastery,
      sourceActorUuid: sourceActor?.uuid,
      sourceItemUuid: sourceItem?.uuid,
      targetActorUuid: targetActor?.uuid,
      expiry,
      createdRound: combat?.round ?? null,
      createdTurn: combat?.turn ?? null
    }
  };

  if (dnd6Plus()) {
    const nativeExpiry = expiry === "sourceNextTurn" ? "sourceEnd" : expiry;
    return {
      name: name ?? `Weapon Mastery: ${titleCase(mastery)}`,
      type: "base",
      img: icon || sourceItem?.img || QKWM.ICON,
      origin: sourceItem?.uuid,
      start: ActiveEffect.implementation.getEffectStart(),
      duration: { value: null, units: "rounds", expiry: nativeExpiry, expired: false },
      description: `<p>${esc(note)}</p>`,
      system: {
        changes: changes.map(toDnd6EffectChange),
        origin: { item: sourceItem?.uuid, actor: sourceActor?.uuid }
      },
      flags
    };
  }

  return {
    name: name ?? `Weapon Mastery: ${titleCase(mastery)}`,
    icon: icon || sourceItem?.img || QKWM.ICON,
    origin: sourceItem?.uuid,
    duration: { rounds: 1, turns: 1, startRound: combat?.round ?? null, startTurn: combat?.turn ?? null },
    description: `<p>${esc(note)}</p>`,
    changes,
    flags
  };
}

function slowChanges() {
  const movementRoot = dnd6Plus() ? "system.attributes.movement.speeds" : "system.attributes.movement";
  return ["walk", "fly", "swim", "burrow", "climb"].map(k => ({
    key: `${movementRoot}.${k}`,
    mode: MODES().ADD,
    value: -10,
    priority: 20
  }));
}

function sapChanges() {
  return [
    { key: "flags.midi-qol.disadvantage.attack.all", mode: MODES().OVERRIDE, value: 1, priority: 20 }
  ];
}

function masteryEffectData(mastery, sourceActor, sourceItem, targetActor) {
  if (mastery === "sap") return masteryEffect({
    mastery,
    sourceActor,
    sourceItem,
    targetActor,
    name: "Weapon Mastery: Sap",
    icon: sourceItem?.img,
    changes: sapChanges(),
    note: "Disadvantage on the next attack roll before the start of the attacker's next turn.",
    expiry: "sourceStart"
  });
  if (mastery === "slow") return masteryEffect({
    mastery,
    sourceActor,
    sourceItem,
    targetActor,
    name: "Weapon Mastery: Slow",
    icon: sourceItem?.img,
    changes: slowChanges(),
    note: "Speed reduced by 10 feet until the start of the attacker's next turn.",
    expiry: "sourceStart"
  });
  if (mastery === "vex") return masteryEffect({
    mastery,
    sourceActor,
    sourceItem,
    targetActor,
    name: "Weapon Mastery: Vex",
    icon: sourceItem?.img,
    changes: [],
    note: "The attacker's next attack roll against this target has advantage before the end of the attacker's next turn.",
    expiry: "sourceNextTurn"
  });
  return null;
}

async function applyMasteryEffect(mastery, sourceActor, sourceItem, targetActor, wf = null) {
  if (!setting("autoApplyConditions", true)) return false;
  if (!sourceActor || !sourceItem || !targetActor) return false;
  const data = {
    mastery,
    sourceActorUuid: sourceActor.uuid,
    sourceItemUuid: sourceItem.uuid,
    targetActorUuid: targetActor.uuid,
    activityId: wf?.activity?.id ?? wf?.activity?._id ?? null
  };
  if (!isGM() && !targetActor.isOwner) return emitGM("createMasteryEffect", data);
  return QKWM.actions.createMasteryEffect(data);
}

async function deleteMasteryEffects(actor, mastery, sourceActor = null) {
  if (!actor) return false;
  const effects = matchingMasteryEffects(actor, mastery, sourceActor);
  if (!effects.length) return true;
  if (isGM() || actor.isOwner) {
    await actor.deleteEmbeddedDocuments("ActiveEffect", effects.map(effect => effect.id));
    return true;
  }
  return emitGM("deleteMasteryEffects", {
    actorUuid: actor.uuid,
    mastery,
    sourceActorUuid: sourceActor?.uuid ?? actor.uuid
  });
}

async function finalizeMidiDamageCard(workflow, targets = []) {
  const message = workflow?.itemCard ?? fromUuidSyncSafe(workflow?.itemCardUuid);
  if (!message?.update) return message ?? null;

  // D&D5e 6 moved recorded targets to the typed ChatMessage system model.
  // Midi's D&D6 damage tray also requires its workflow message marker, which a
  // directly-created DamageOnlyWorkflow card does not reliably receive.
  const update = { "flags.midi-qol.messageType": "damage" };

  if (dnd6Plus()) {
    const TargetsField = globalThis.dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
    const targetSet = new Set(targets.map(target => target?.object ?? target).filter(Boolean));
    const nativeTargets = TargetsField?.getDescriptors?.(targetSet) ?? [];

    if (nativeTargets.length) {
      const existingTargets = getProp(message, "flags.dnd5e.targets", []) ?? [];
      const midiTargets = nativeTargets.map(descriptor => {
        const existing = existingTargets.find(target =>
          target?.token === descriptor.token ||
          target?.actor === descriptor.actor ||
          target?.uuid === descriptor.actor ||
          target?.uuid === descriptor.token
        );
        return {
          ...descriptor,
          ...(existing ?? {}),
          actor: descriptor.actor,
          token: descriptor.token,
          img: descriptor.img,
          name: descriptor.name,
          ac: descriptor.ac,
          uuid: descriptor.actor
        };
      });

      update["system.targets"] = nativeTargets;
      update["flags.dnd5e.targets"] = midiTargets;
    }
  }

  await message.update(update);
  return message;
}

async function midiDamageOnly({ actor, token, target, roll, type, item, flavor }) {
  const safeFlavor = stripHtml(flavor ?? "Weapon Mastery");
  if (!midiReady()) {
    await safeRollToMessage(roll, { speaker: makeSpeaker(actor, token), flavor: safeFlavor });
    return null;
  }
  try {
    const workflow = new MidiQOL.DamageOnlyWorkflow(
      actor,
      token,
      roll.total,
      type,
      [target],
      roll,
      {
        flavor: safeFlavor,
        itemCardUuid: "new",
        item,
        targetUuids: [target?.document?.uuid].filter(Boolean),
        damageList: undefined
      }
    );
    await workflow.ready;
    await finalizeMidiDamageCard(workflow, [target]);
    return workflow;
  } catch (err) {
    warn("Midi DamageOnlyWorkflow failed; falling back to direct Midi damage/apply flow", err);
    try {
      if (typeof MidiQOL.applyTokenDamage === "function") {
        await MidiQOL.applyTokenDamage([{ value: roll.total, type, properties: [] }], roll.total, new Set([target]), item, new Set(), { existingDamage: [], superSavers: new Set(), semiSuperSavers: new Set() });
      }
    } catch (applyErr) { warn("Midi applyTokenDamage fallback failed", applyErr); }
    await safeRollToMessage(roll, { speaker: makeSpeaker(actor, token), flavor: safeFlavor });
    return null;
  }
}

function seenSet() {
  QKWM._seen ??= new Set();
  return QKWM._seen;
}

function alreadySeen(key) {
  const seen = seenSet();
  if (seen.has(key)) return true;
  seen.add(key);
  if (seen.size > 500) seen.clear();
  return false;
}

async function safeRollToMessage(roll, data = {}, options = {}) {
  try { return await roll?.toMessage?.({ ...data, flavor: stripHtml(data.flavor ?? "Roll") }, options); }
  catch (err) {
    warn("Roll.toMessage failed", err);
    return safeChatMessage({
      speaker: data.speaker ?? ChatMessage.getSpeaker(),
      content: `<div class="qkwm-card"><section class="qkwm-card-content"><p><strong>${esc(stripHtml(data.flavor ?? "Roll"))}</strong></p><p>Total: ${esc(roll?.total ?? "?")}</p></section></div>`,
      flags: { [QKWM.ID]: { rollFallback: true, version: QKWM.VERSION } }
    });
  }
}

function validCleaveCandidates(attacker, primary, item) {
  const reach = reachFeet(item);
  const primaryRadius = 5;
  const out = [];

  // Do not rely on MidiQOL.findNearby here. Its disposition argument has changed
  // shape between Midi releases and can return an empty array for valid targets
  // without throwing, which made Cleave silently stop before opening its dialog.
  for (const candidate of canvas.tokens?.placeables ?? []) {
    if (!candidate?.actor) continue;
    if (candidate.id === attacker?.id || candidate.id === primary?.id) continue;
    if (!isGM() && candidate.document?.hidden) continue;
    if (isDeadOrDefeatedToken(candidate)) continue;

    const fromPrimary = distanceFeet(primary, candidate);
    if (!Number.isFinite(fromPrimary) || fromPrimary > primaryRadius + 0.1) continue;

    const fromAttacker = distanceFeet(attacker, candidate);
    if (!Number.isFinite(fromAttacker) || fromAttacker > reach + 0.1) continue;

    candidate.__qkwmDist = fromAttacker;
    candidate.__qkwmPrimaryDist = fromPrimary;
    out.push(candidate);
  }

  debug("Cleave candidates", {
    attacker: getTokenName(attacker),
    primary: getTokenName(primary),
    reach,
    candidates: out.map(t => ({
      id: t.id,
      name: getTokenName(t),
      attackerDistance: t.__qkwmDist,
      primaryDistance: t.__qkwmPrimaryDist
    }))
  });

  return out.sort((a, b) => (a.__qkwmDist ?? 0) - (b.__qkwmDist ?? 0));
}

async function chooseCleaveTarget(candidates) {
  if (!candidates?.length) return null;
  const showNames = isGM() || !setting("hideNpcInfoFromPlayers", true);
  const content = `
    <div class="qkwm-dialog">
      <p class="qkwm-dialog-rule"><strong>Cleave.</strong> Choose the second creature. Monster names and AC are hidden from player-facing choices.</p>
      <div class="qkwm-choice-list">
        ${candidates.map((t, i) => `
          <label class="qkwm-choice">
            <span class="qkwm-choice-index">${i + 1}</span>
            <span class="qkwm-choice-main">
              <span class="qkwm-choice-name">${esc(showNames ? getTokenName(t) : `Creature ${i + 1}`)}</span>
              <span class="qkwm-choice-meta">${esc(Math.round(t.__qkwmDist ?? 0))} ft from attacker</span>
            </span>
            <input type="radio" name="qkwm-target" value="${esc(t.id)}" ${i === 0 ? "checked" : ""}>
          </label>`).join("")}
      </div>
    </div>`;

  return new Promise(resolve => {
    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2) return resolve(null);

    const app = new DialogV2({
      window: { title: "Cleave Mastery", icon: "fa-solid fa-arrows-split-up-and-left", resizable: true },
      position: { width: 480, height: "auto" },
      content,
      buttons: [
        {
          action: "cleave",
          label: "Cleave",
          icon: "fa-solid fa-check",
          default: true,
          callback: (event, button, dialog) => {
            const root = dialog?.element ?? app.element;
            const id = root?.querySelector?.("input[name='qkwm-target']:checked")?.value;
            resolve(candidates.find(t => t.id === id) ?? null);
          }
        },
        { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark", callback: () => resolve(null) }
      ],
      close: () => resolve(null)
    });
    app.render(true);
  });
}

async function choosePushDistance(target) {
  const label = safeTargetLabel(target, { gm: isGM() });
  const content = `
    <div class="qkwm-dialog">
      <p class="qkwm-dialog-rule"><strong>Push.</strong> Move ${esc(label)} up to 10 feet directly away.</p>
      <div class="form-group">
        <label>Distance</label>
        <select name="qkwm-push-distance">
          <option value="10" selected>10 ft</option>
          <option value="5">5 ft</option>
          <option value="0">Do not push</option>
        </select>
      </div>
    </div>`;

  return new Promise(resolve => {
    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2) return resolve(10);
    const app = new DialogV2({
      window: { title: "Push Mastery", icon: "fa-solid fa-hand", resizable: false },
      position: { width: 380, height: "auto" },
      content,
      buttons: [
        { action: "push", label: "Push", icon: "fa-solid fa-arrow-right", default: true, callback: (event, button, dialog) => resolve(Number((dialog?.element ?? app.element)?.querySelector("select[name='qkwm-push-distance']")?.value ?? 10)) },
        { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark", callback: () => resolve(0) }
      ],
      close: () => resolve(0)
    });
    app.render(true);
  });
}

async function handleGraze(wf) {
  const key = workflowKey(wf, "graze");
  if (alreadySeen(key)) return;
  const actor = wf.actor, item = wf.item, token = getTokenFromWorkflow(wf);
  const misses = missedTargets(wf);
  if (!misses.length) return;
  const ability = getAttackAbility(item, actor, wf);
  const amount = Math.max(0, abilityMod(actor, ability));
  if (!amount) return;
  const type = damageType(item, wf);
  for (const target of misses) {
    const DamageRoll = CONFIG?.Dice?.DamageRoll ?? Roll;
    const roll = await new DamageRoll(`${amount}[${type}]`, actor.getRollData?.() ?? {}, { type, flavor: `Weapon Mastery: Graze` }).evaluate();
    await midiDamageOnly({ actor, token, target, roll, type, item, flavor: "Weapon Mastery: Graze" });
    await postPublicCard({
      mastery: "graze",
      actor, item, token,
      outcome: `Graze damage rolled for ${safeTargetLabel(target)}.`,
      lines: [
        { label: "Damage", value: `${amount} ${type}` },
        { label: "Damage Application", value: "Handled by Midi-QOL" }
      ]
    });
    await postGMDetail({
      mastery: "graze",
      actor, item, token, target,
      outcome: "Graze resolved",
      lines: [
        { label: "Damage", value: `${amount} ${type}` },
        { label: "Ability", value: ability.toUpperCase() }
      ]
    });
  }
}

async function handleCleave(wf) {
  const actor = wf.actor, item = wf.item, token = getTokenFromWorkflow(wf);
  if (!actor || !item || !token || !isMeleeWeapon(wf)) return;

  // AttackRollComplete snapshots the hit because some Midi configurations clear
  // hitTargets before DamageRollComplete/RollComplete fires.
  const primary = firstHitTarget(wf) ?? wf.qkwmCleavePrimary ?? null;
  if (!primary) return;

  const combatKey = game.combat?.started ? `${game.combat.id}:${game.combat.round}:${game.combat.turn}` : null;
  if (combatKey && actor.getFlag(QKWM.ID, "usedCleaveTurn") === combatKey) return;

  const candidates = validCleaveCandidates(token, primary, item);
  if (!candidates.length) {
    debug("Cleave not offered: no second creature is both within 5 ft of the first target and within weapon reach.");
    if (setting("showNoTargetWarning", true) && (isGM() || actor?.isOwner)) {
      ui.notifications.warn("Cleave detected, but there is no second creature within 5 ft of the first target and within this weapon's reach.");
    }
    return;
  }

  // Mark the workflow only after a confirmed hit and valid candidates exist.
  // Earlier hooks may contain incomplete target data; consuming the key there
  // prevented the later, complete hook from ever offering Cleave.
  const key = workflowInstanceKey(wf, "cleave");
  if (alreadySeen(key)) return;

  const second = await chooseCleaveTarget(candidates);
  if (!second) return;
  if (!candidates.some(t => t.id === second.id)) return ui.notifications.warn("Chosen Cleave target is no longer valid.");
  if (combatKey) await actor.setFlag(QKWM.ID, "usedCleaveTurn", combatKey);

  const priorTargets = Array.from(game.user.targets ?? []);
  try {
    const attackData = disableItemDamage(item.toObject());
    delete attackData._id;
    attackData.name = `${item.name} — Cleave`;
    attackData.flags ??= {};
    attackData.flags[QKWM.ID] ??= {};
    attackData.flags[QKWM.ID].cleaveSecondary = true;

    const ability = getAttackAbility(item, actor, wf);
    const mod = abilityMod(actor, ability);
    const baseDamage = baseWeaponDamageNoAbility(item, wf);
    const type = baseDamage.type;
    const formula = mod < 0 ? `(${baseDamage.formula}) + (${mod})` : baseDamage.formula;

    const follow = new CONFIG.Item.documentClass(attackData, { parent: actor });
    await second.setTarget(true, { releaseOthers: true, user: game.user });

    const followWorkflow = await MidiQOL.completeItemUse(
      follow,
      {
        midiOptions: {
          targetUuids: [second.document.uuid],
          ignoreUserTargets: true,
          fastForward: true,
          workflowOptions: {
            qkwmCleaveSecondary: true,
            autoRollAttack: true,
            fastForwardAttack: true,
            targetConfirmation: "none"
          }
        }
      },
      { configure: false }
    );

    const didHit = !!firstHitTarget(followWorkflow);
    if (!didHit) {
      await postPublicCard({
        mastery: "cleave",
        actor, item, token,
        outcome: `Follow-up attack missed the second ${safeTargetLabel(second)}.`,
        lines: [{ label: "Damage", value: "No damage" }]
      });
      await postGMDetail({
        mastery: "cleave",
        actor, item, token, target: second,
        outcome: "Cleave follow-up missed",
        lines: [{ label: "Primary", value: getTokenName(primary) }]
      });
      return;
    }

    const DamageRoll = CONFIG?.Dice?.DamageRoll ?? Roll;
    const roll = await new DamageRoll(formula, actor.getRollData?.() ?? {}, {
      type,
      types: [type],
      isCritical: !!(followWorkflow?.isCritical || followWorkflow?.attackRoll?.isCritical),
      flavor: "Weapon Mastery: Cleave — adjusted damage"
    }).evaluate();

    // Keep the adjusted roll on the Midi DamageOnlyWorkflow card. A separate
    // Roll.toMessage() is a plain Foundry roll and cannot host Midi's D&D6
    // damage-application tray.
    await midiDamageOnly({
      actor,
      token,
      target: second,
      roll,
      type,
      item,
      flavor: "Weapon Mastery: Cleave"
    });

    await postPublicCard({
      mastery: "cleave",
      actor, item, token,
      outcome: `Follow-up attack hit a second ${safeTargetLabel(second)}.`,
      lines: [
        { label: "Damage Roll", value: `${roll.formula ?? formula} = ${roll.total} ${type}` },
        { label: "Ability Mod", value: mod > 0 ? `+${mod} not added` : mod < 0 ? `${mod} retained` : "None" },
        { label: "Critical", value: roll.isCritical ? "Critical damage dice applied" : "No" },
        { label: "Resistance", value: "Applied after this adjusted roll by Midi-QOL" }
      ]
    });
    await postGMDetail({
      mastery: "cleave",
      actor, item, token, target: second,
      outcome: "Cleave follow-up hit",
      lines: [
        { label: "Primary", value: getTokenName(primary) },
        { label: "Damage Formula", value: roll.formula ?? formula },
        { label: "Damage Type", value: type },
        { label: "Ability Modifier", value: mod > 0 ? `+${mod} omitted` : mod < 0 ? `${mod} retained` : "None" },
        { label: "Resistance", value: "Applied by Midi-QOL after the adjusted damage roll" }
      ]
    });
  } finally {
    for (const t of Array.from(game.user.targets ?? [])) await t.setTarget(false, { releaseOthers: false, user: game.user });
    for (const t of priorTargets) await t.setTarget(true, { releaseOthers: false, user: game.user });
  }
}

async function handlePush(wf) {
  const target = firstHitTarget(wf);
  if (!target) return;
  if (sizeRank(target.actor, target) > 3) {
    await postPublicCard({ mastery: "push", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), outcome: "Push has no effect.", lines: [{ label: "Reason", value: "Target is larger than Large" }] });
    return;
  }

  const feet = await choosePushDistance(target);
  if (!feet) return;

  const token = getTokenFromWorkflow(wf);
  const autoMove = setting("autoMovePush", true);
  let moved = false;

  if (autoMove) {
    try {
      moved = await movePushTarget(target, token, feet);
      if (!moved) {
        const code = QKWM.lastPushFailure?.code ?? "movement-not-confirmed";
        ui.notifications.warn(`Weapon Mastery: Push not moved (${code}). See console for details.`);
      }
    } catch (err) {
      warn("Push auto-move failed", err);
      ui.notifications.warn("Weapon Mastery: Push could not move the target automatically. Move it manually.");
    }
  }

  await postPublicCard({
    mastery: "push", actor: wf.actor, item: wf.item, token,
    outcome: moved ? `${safeTargetLabel(target)} pushed up to ${feet} ft.` : `${safeTargetLabel(target)} can be pushed up to ${feet} ft.`,
    lines: [{ label: "Direction", value: "Directly away" }],
    note: moved ? "Movement stops at walls and occupied spaces." : "The GM should move the token manually."
  });
  await postGMDetail({
    mastery: "push", actor: wf.actor, item: wf.item, token, target,
    outcome: moved ? `Moved up to ${feet} ft` : `Push chosen: up to ${feet} ft`,
    lines: [{ label: "Auto Move", value: moved ? "Requested with collision checks" : autoMove ? "Failed; manual movement required" : "Off" }]
  });
}

async function handleSap(wf) {
  const target = firstHitTarget(wf);
  if (!target?.actor) return;
  const applied = await applyMasteryEffect("sap", wf.actor, wf.item, target.actor, wf);
  await postPublicCard({ mastery: "sap", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), outcome: `${safeTargetLabel(target)} is sapped.`, lines: [{ label: "Next Attack", value: "Disadvantage" }, { label: "Automation", value: applied ? "Effect applied" : "Manual tracking" }] });
  await postGMDetail({ mastery: "sap", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), target, outcome: applied ? "Sap effect applied" : "Sap requires manual tracking" });
}

async function handleSlow(wf) {
  const target = firstHitTarget(wf);
  if (!target?.actor) return;
  const applied = await applyMasteryEffect("slow", wf.actor, wf.item, target.actor, wf);
  await postPublicCard({ mastery: "slow", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), outcome: `${safeTargetLabel(target)} is slowed.`, lines: [{ label: "Speed", value: "-10 ft" }, { label: "Automation", value: applied ? "Effect applied" : "Manual tracking" }] });
  await postGMDetail({ mastery: "slow", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), target, outcome: applied ? "Slow effect applied" : "Slow requires manual tracking" });
}

async function handleVex(wf) {
  const target = firstHitTarget(wf);
  if (!target?.actor) return;
  const applied = await applyMasteryEffect("vex", wf.actor, wf.item, target.actor, wf);
  await postPublicCard({ mastery: "vex", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), outcome: `${safeTargetLabel(target)} is vexed.`, lines: [{ label: "Next Attack", value: "Advantage vs this target" }, { label: "Automation", value: applied ? "Effect applied" : "Manual tracking" }] });
  await postGMDetail({ mastery: "vex", actor: wf.actor, item: wf.item, token: getTokenFromWorkflow(wf), target, outcome: applied ? "Vex effect applied" : "Vex requires manual tracking" });
}

function isLightWeapon(item) {
  const properties = item?.system?.properties;
  return item?.type === "weapon" && (hasProp(properties, "lgt") || hasProp(properties, "light"));
}

function itemQuantity(item) {
  const quantity = Number(item?.system?.quantity ?? 1);
  return Number.isFinite(quantity) ? quantity : 1;
}

function nickMasteryAllowed(actor, item, wf = null) {
  return getMastery(item, wf) === "nick" && masteryAccess(actor, item, "nick").ok;
}

function hasTwoWeaponFighting(actor) {
  return Array.from(actor?.items ?? []).some(item =>
    item?.type === "feat" && normalizeWeaponKey(getProp(item, "system.identifier", "")) === "twoweaponfighting"
  );
}

function itemAttackModeValues(item) {
  const values = new Set();
  const modes = item?.system?.attackModes;
  const entries = Array.isArray(modes)
    ? modes
    : modes?.values ? Array.from(modes.values()) : Object.values(modes ?? {});
  for (const mode of entries) {
    const value = typeof mode === "string" ? mode : mode?.value;
    if (value) values.add(String(value));
  }
  return values;
}

function nickAttackModes(item) {
  if (!isLightWeapon(item)) return [];
  const available = itemAttackModeValues(item);
  const modes = [];
  if (!available.size || available.has("offhand")) modes.push("offhand");
  if (available.has("thrown-offhand")) modes.push("thrown-offhand");
  return modes;
}

function nickTurnDescriptor(actor, wf = null) {
  const combat = game.combat;
  if (!combat?.started) {
    return {
      qualifies: true,
      combatId: null,
      combatantId: null,
      round: null,
      turn: null,
      turnKey: actorTurnKey(actor, wf, "nick")
    };
  }

  const combatant = combat.combatant;
  const qualifies = !!combatant?.actor && combatant.actor.uuid === actor?.uuid;
  return {
    qualifies,
    combatId: combat.id,
    combatantId: combatant?.id ?? null,
    round: combat.round,
    turn: combat.turn,
    turnKey: actorTurnKey(actor, wf, "nick")
  };
}

function isQualifyingNickTrigger(wf) {
  if (!wf?.actor || !isLightWeapon(wf.item) || isSecondaryNick(wf)) return false;
  const activation = String(wf.activity?.effectiveActivationType ?? wf.activity?.activation?.type ?? "").toLowerCase();
  if (activation && activation !== "action") return false;
  return nickTurnDescriptor(wf.actor, wf).qualifies;
}

function nickOfferActions(wf) {
  const actor = wf?.actor;
  const sourceItem = wf?.item;
  if (!actor || !isQualifyingNickTrigger(wf)) return [];

  const sourceHasNick = nickMasteryAllowed(actor, sourceItem, wf);
  const actions = [];
  for (const item of Array.from(actor.items ?? [])) {
    if (!isLightWeapon(item) || itemQuantity(item) <= 0) continue;

    const sameStack = item.uuid === sourceItem.uuid;
    if (sameStack && itemQuantity(sourceItem) < 2) continue;

    const activities = itemActivities(item).filter(isAttackActivity);
    const modes = nickAttackModes(item);
    for (const activity of activities) {
      if (!sourceHasNick && !nickMasteryAllowed(actor, item, { activity })) continue;
      const activityId = activity.id ?? activity._id;
      if (!activityId) continue;
      for (const attackMode of modes) {
        const verb = attackMode === "thrown-offhand" ? "Throw" : "Attack with";
        const other = sameStack ? "another " : "";
        const activityLabel = activities.length > 1 ? ` — ${activity.name ?? "Attack"}` : "";
        actions.push({
          itemUuid: item.uuid,
          activityId,
          attackMode,
          sameStack,
          label: `${verb} ${other}${item.name}${activityLabel}`
        });
      }
    }
  }
  return actions;
}

function nickOfferIsCurrent(actor, offer) {
  if (!actor || !offer?.turnKey) return false;
  const combat = game.combat;
  if (!offer.combatId) {
    const combatants = combat?.combatants?.values ? Array.from(combat.combatants.values()) : Array.from(combat?.combatants ?? []);
    const actorEnteredCombat = !!combat?.started && combatants.some(c => c.actor?.uuid === actor.uuid);
    return !actorEnteredCombat;
  }
  if (!combat?.started || combat.id !== offer.combatId) return false;
  const current = nickTurnDescriptor(actor);
  return current.qualifies && current.combatantId === offer.combatantId && current.round === offer.round && current.turn === offer.turn && current.turnKey === offer.turnKey;
}

function effectiveNickAttackMode(actor, attackMode) {
  if (!hasTwoWeaponFighting(actor)) return attackMode;
  return attackMode === "thrown-offhand" ? "thrown" : "oneHanded";
}

function nickWorkflowMatches(config, useId) {
  return config?.workflow?.workflowOptions?.qkwmNickUseId === useId;
}

async function clearNickTurnFlag(actor, turnKey) {
  if (actor?.getFlag?.(QKWM.ID, "usedNickTurn") !== turnKey) return;
  try { await actor.unsetFlag(QKWM.ID, "usedNickTurn"); }
  catch (err) { warn("Could not clear unused Nick turn flag", err); }
}

async function useNickExtraAttack(message, button) {
  const offer = readFlag(message, QKWM.ID, "nickOffer", null);
  if (readFlag(message, QKWM.ID, "nickUsed", false)) {
    return ui.notifications.warn("Nick's Light extra attack has already been used from this card.");
  }
  const itemUuid = button?.dataset?.itemUuid;
  const activityId = button?.dataset?.activityId;
  const attackMode = button?.dataset?.attackMode;
  const allowed = Array.isArray(offer?.actions) && offer.actions.some(action =>
    action.itemUuid === itemUuid && action.activityId === activityId && action.attackMode === attackMode
  );
  if (!allowed) return ui.notifications.warn("Nick extra attack data is no longer valid.");

  const actor = await fromUuidSafe(offer.actorUuid);
  if (!userOwnsActor(game.user, actor)) return ui.notifications.warn("You do not own the actor for this Nick attack.");
  if (!nickOfferIsCurrent(actor, offer)) return ui.notifications.warn("That Nick extra attack is no longer available this turn.");
  if (offer.combatId && actor.getFlag(QKWM.ID, "usedNickTurn") === offer.turnKey) {
    return ui.notifications.warn("Nick's Light extra attack has already been used this turn.");
  }

  const sourceItem = await fromUuidSafe(offer.sourceItemUuid);
  const item = await fromUuidSafe(itemUuid);
  const action = offer.actions.find(entry => entry.itemUuid === itemUuid && entry.activityId === activityId && entry.attackMode === attackMode);
  if (!sourceItem || sourceItem.parent?.uuid !== actor.uuid || !isLightWeapon(sourceItem)) {
    return ui.notifications.warn("The weapon that enabled Nick is no longer available.");
  }
  if (!item || item.parent?.uuid !== actor.uuid || !isLightWeapon(item) || itemQuantity(item) <= 0) {
    return ui.notifications.warn("The selected Light weapon is no longer available.");
  }
  if (item.uuid === sourceItem.uuid && !action?.sameStack) return ui.notifications.warn("The Light extra attack must use a different weapon.");
  const sourceActivity = itemActivity(sourceItem, offer.sourceActivityId);
  const sourceWorkflow = sourceActivity ? { activity: sourceActivity } : null;
  const activity = itemActivity(item, activityId);
  if (!isAttackActivity(activity) || !nickAttackModes(item).includes(attackMode)) {
    return ui.notifications.warn("The selected weapon attack is no longer valid for Nick.");
  }
  const itemWorkflow = { activity };
  if (!nickMasteryAllowed(actor, sourceItem, sourceWorkflow) && !nickMasteryAllowed(actor, item, itemWorkflow)) {
    return ui.notifications.warn("Nick is no longer selected for either Light weapon.");
  }

  const useId = foundry.utils.randomID();
  const rollMode = effectiveNickAttackMode(actor, attackMode);
  QKWM._nickUsesPending ??= new Set();
  if (QKWM._nickUsesPending.has(offer.turnKey)) return ui.notifications.warn("That Nick extra attack is already being resolved.");
  QKWM._nickUsesPending.add(offer.turnKey);

  const card = button.closest?.(".qkwm-card");
  const controls = Array.from(card?.querySelectorAll?.('[data-qkwm-action="nick-attack"]') ?? []);
  controls.forEach(control => { control.disabled = true; });

  let started = false;
  let preHookId = null;
  let postHookId = null;
  try {
    if (offer.combatId) await actor.setFlag(QKWM.ID, "usedNickTurn", offer.turnKey);

    preHookId = Hooks.on("dnd5e.preRollAttack", config => {
      if (nickWorkflowMatches(config, useId)) config.attackMode = rollMode;
    });
    postHookId = Hooks.on("dnd5e.postAttackRollConfiguration", (rolls, config, dialog, messageConfig) => {
      if (!nickWorkflowMatches(config, useId)) return;
      config.attackMode = rollMode;
      for (const roll of rolls ?? []) {
        roll.options ??= {};
        roll.options.attackMode = rollMode;
      }
      foundry.utils.setProperty(messageConfig, "data.flags.dnd5e.roll.attackMode", rollMode);
    });

    const workflow = await MidiQOL.completeActivityUse(
      activity,
      {
        attackMode: rollMode,
        midiOptions: {
          workflowOptions: {
            qkwmNickSecondary: true,
            qkwmNickUseId: useId
          }
        }
      },
      { configure: false }
    );

    started = !!(workflow?.attackRoll || workflow?.attackRolled || Number(workflow?.attackRollCount ?? 0) > 0);
    if (started) {
      try { await message.setFlag(QKWM.ID, "nickUsed", true); }
      catch (err) { warn("Could not persist the used Nick chat action", err); }
    } else if (offer.combatId) await clearNickTurnFlag(actor, offer.turnKey);
  } catch (err) {
    if (offer.combatId) await clearNickTurnFlag(actor, offer.turnKey);
    warn("Nick extra attack failed", err);
    ui.notifications.warn("Weapon Mastery: the Nick extra attack could not be completed.");
  } finally {
    if (preHookId !== null) Hooks.off("dnd5e.preRollAttack", preHookId);
    if (postHookId !== null) Hooks.off("dnd5e.postAttackRollConfiguration", postHookId);
    QKWM._nickUsesPending.delete(offer.turnKey);
    if (!started) controls.forEach(control => { control.disabled = false; });
  }
}

function onRenderChatMessageHTML(message, html) {
  const offer = readFlag(message, QKWM.ID, "nickOffer", null);
  if (!offer) return;
  const buttons = Array.from(html?.querySelectorAll?.('[data-qkwm-action="nick-attack"]') ?? []);
  if (!buttons.length) return;

  const actor = fromUuidSyncSafe(offer.actorUuid);
  if (!userOwnsActor(game.user, actor)) {
    buttons.forEach(button => button.remove());
    return;
  }

  const used = readFlag(message, QKWM.ID, "nickUsed", false)
    || (!!offer.combatId && actor?.getFlag?.(QKWM.ID, "usedNickTurn") === offer.turnKey);
  for (const button of buttons) {
    button.disabled = used || !nickOfferIsCurrent(actor, offer);
    if (used) button.title = "Nick's Light extra attack has already been used this turn.";
    button.addEventListener("click", event => {
      event.preventDefault();
      useNickExtraAttack(message, button).catch(err => warn("Nick chat action failed", err));
    });
  }
}

async function handleNick(wf, actions = nickOfferActions(wf)) {
  const actor = wf.actor;
  if (!actor || !isQualifyingNickTrigger(wf)) return;
  const turn = nickTurnDescriptor(actor, wf);
  const key = turn.turnKey;
  if (alreadySeen(key)) return;

  const twoWeaponFighting = hasTwoWeaponFighting(actor);
  const lines = [
    { label: "Reminder", value: "Your Light extra attack can be made as part of the Attack action instead of as a Bonus Action." },
    { label: "Extra Weapon", value: actions.length ? "Choose a different Light weapon below." : "No different Light weapon attack is currently available." },
    { label: "Damage", value: twoWeaponFighting ? "Ability modifier included (Two-Weapon Fighting)." : "Positive ability modifier omitted; negative modifier retained." },
    { label: "Limit", value: "Once per turn." }
  ];

  const nickOffer = actions.length ? {
    actorUuid: actor.uuid,
    sourceItemUuid: wf.item.uuid,
    sourceActivityId: wf.activity?.id ?? wf.activity?._id ?? null,
    sourceWorkflowKey: workflowStableKey(wf, "nick-source"),
    turnKey: turn.turnKey,
    combatId: turn.combatId,
    combatantId: turn.combatantId,
    round: turn.round,
    turn: turn.turn,
    actions
  } : null;

  await postPublicCard({
    mastery: "nick",
    actor,
    item: wf.item,
    token: getTokenFromWorkflow(wf),
    outcome: actions.length ? "Nick extra attack available." : "Nick reminder.",
    lines,
    note: actions.length ? "Select a target, then choose the qualifying extra attack." : "",
    actions,
    cardFlags: nickOffer ? { nickOffer } : {}
  });

  await postGMDetail({
    mastery: "nick",
    actor,
    item: wf.item,
    token: getTokenFromWorkflow(wf),
    outcome: actions.length ? "Nick attack choices posted" : "Nick reminder posted",
    lines: [
      ...lines,
      { label: "Offered Attacks", value: actions.map(action => action.label).join(", ") || "none" }
    ]
  });
}

async function maybeHandleNickReminder(wf) {
  if (!isQualifyingNickTrigger(wf)) return false;
  const mastery = getMastery(wf.item, wf);
  const access = mastery === "nick" ? masteryAccess(wf.actor, wf.item, mastery) : null;
  const actions = nickOfferActions(wf);

  if (!actions.length && mastery !== "nick") return false;
  if (!actions.length && !access?.ok) {
    await warnBlockedMastery(wf, mastery, access);
    return false;
  }

  await handleNick(wf, actions);
  return true;
}

async function handleTopple(wf) {
  const target = firstHitTarget(wf);
  if (!target?.actor) return;
  await emitGM("rollToppleSave", {
    targetTokenUuid: getTokenUuid(target),
    sourceActorUuid: wf.actor.uuid,
    sourceItemUuid: wf.item.uuid,
    sourceTokenUuid: getTokenUuid(getTokenFromWorkflow(wf)),
    activityId: wf.activity?.id ?? wf.activity?._id ?? null
  });
}

function setAdvantageMode(wf, { advantage = false, disadvantage = false } = {}) {
  if (advantage && disadvantage) return;
  try {
    if (advantage) {
      wf.advantage = true;
      wf.disadvantage = false;
      foundry.utils.setProperty(wf, "options.advantage", true);
      foundry.utils.setProperty(wf, "attackRollOptions.advantage", true);
      foundry.utils.setProperty(wf, "workflowOptions.advantage", true);
    } else if (disadvantage) {
      wf.disadvantage = true;
      wf.advantage = false;
      foundry.utils.setProperty(wf, "options.disadvantage", true);
      foundry.utils.setProperty(wf, "attackRollOptions.disadvantage", true);
      foundry.utils.setProperty(wf, "workflowOptions.disadvantage", true);
    }
  } catch (err) { warn("Could not set advantage/disadvantage on Midi workflow", err); }
}

function onPreAttackRoll(wf) {
  try {
    if (!wf?.actor || !wf?.item) return;
    if (!isWeaponAttack(wf) || isSecondaryCleave(wf)) return;
    const actor = wf.actor;

    const target = Array.from(wf.targets ?? game.user.targets ?? [])[0]?.object ?? Array.from(game.user.targets ?? [])[0] ?? null;
    const sap = findSap(actor);
    const vex = target?.actor ? findVex(target.actor, actor) : null;
    if (!sap && !vex) return;
    setAdvantageMode(wf, { advantage: !!vex && !sap, disadvantage: !!sap && !vex });
    wf.qkwmConsumeSap = !!sap;
    wf.qkwmConsumeVex = !!vex;
  } catch (err) { warn("preAttackRoll failed", err); }
}

async function consumeAfterAttack(wf) {
  try {
    const actor = wf.actor;
    if (!actor) return;
    if (wf.qkwmConsumeSap || findSap(actor)) await deleteMasteryEffects(actor, "sap");
    const target = Array.from(wf.targets ?? game.user.targets ?? [])[0]?.object ?? Array.from(game.user.targets ?? [])[0] ?? null;
    if (target?.actor) {
      if (wf.qkwmConsumeVex || findVex(target.actor, actor)) await deleteMasteryEffects(target.actor, "vex", actor);
    }
  } catch (err) { warn("consumeAfterAttack failed", err); }
}

async function onHitsChecked(wf) {
  try {
    if (!wf?.actor || !wf?.item) return;
    if (!isWeaponAttack(wf) || isSecondaryCleave(wf)) return;

    const mastery = getMastery(wf.item, wf);
    if (mastery !== "cleave") return;

    const access = masteryAccess(wf.actor, wf.item, mastery);
    if (!access.ok) return warnBlockedMastery(wf, mastery, access);

    // hitsChecked is Midi-QOL's reliable point after hit determination. In
    // current workflows AttackRollComplete can run before hitTargets is filled,
    // while DamageRollComplete may be skipped entirely by the user's roll mode.
    const hit = firstHitTarget(wf);
    if (!hit) return;

    wf.qkwmCleavePrimary = hit;
    queueCleave(wf, 25);
  } catch (err) { warn("hitsChecked failed", err); }
}

function queueCleave(wf, delay = 100) {
  if (!wf) return;
  QKWM._cleaveTimers ??= new Map();

  const key = workflowInstanceKey(wf, "cleave-timer");
  const current = QKWM._cleaveTimers.get(key);
  const queuedWorkflow = current?.workflow ?? wf;
  const confirmedPrimary = firstHitTarget(wf) ?? wf.qkwmCleavePrimary ?? null;
  if (confirmedPrimary) queuedWorkflow.qkwmCleavePrimary = confirmedPrimary;

  if (current && current.delay <= delay) return;
  if (current?.timer) clearTimeout(current.timer);

  const timer = setTimeout(() => {
    QKWM._cleaveTimers.delete(key);
    handleCleave(queuedWorkflow).catch(err => warn("Cleave failed", err));
  }, delay);

  QKWM._cleaveTimers.set(key, { timer, delay, workflow: queuedWorkflow });
}

async function onAttackRollComplete(wf) {
  try {
    if (!wf?.actor || !wf?.item) return;
    if (!isWeaponAttack(wf) || isSecondaryCleave(wf)) return;
    await consumeAfterAttack(wf);

    // Nick changes the timing of the Light extra attack, not its hit condition.
    // Wait until the triggering attack roll completes so its chat action cannot
    // be used while the source attack configuration is still open.
    if (!isSecondaryNick(wf)) await maybeHandleNickReminder(wf);

    const mastery = getMastery(wf.item, wf);
    if (!mastery) return;

    const access = masteryAccess(wf.actor, wf.item, mastery);
    if (!access.ok) return warnBlockedMastery(wf, mastery, access);

    if (mastery === "nick") return;
    if (mastery === "graze") return handleGraze(wf);

    const hit = firstHitTarget(wf);
    if (!hit) return;

    if (mastery === "cleave") {
      // Preserve the confirmed target and use this as a delayed fallback. Normal
      // damage/RollComplete hooks replace this timer with an earlier one, while
      // manual/no-damage workflows still receive Cleave after the attack settles.
      wf.qkwmCleavePrimary = hit;
      queueCleave(wf, 350);
      return;
    }

    const handlers = { push: handlePush, sap: handleSap, slow: handleSlow, topple: handleTopple, vex: handleVex };
    await handlers[mastery]?.(wf);
  } catch (err) { warn("AttackRollComplete failed", err); }
}

async function onDamageRollComplete(wf) {
  try {
    if (!wf?.actor || !wf?.item) return;
    if (!isWeaponAttack(wf) || isSecondaryCleave(wf)) return;

    const mastery = getMastery(wf.item, wf);
    if (mastery !== "cleave") return;

    const access = masteryAccess(wf.actor, wf.item, mastery);
    if (!access.ok) return warnBlockedMastery(wf, mastery, access);

    const hit = firstHitTarget(wf);
    if (hit) wf.qkwmCleavePrimary = hit;
    queueCleave(wf, 100);
  } catch (err) { warn("DamageRollComplete failed", err); }
}

function sceneCombatActors(combat = game.combat) {
  const out = new Map();
  for (const combatant of combat?.combatants ?? []) {
    const actor = combatant?.actor;
    if (actor?.uuid) out.set(actor.uuid, actor);
  }
  for (const token of canvas.tokens?.placeables ?? []) {
    if (token.actor?.uuid) out.set(token.actor.uuid, token.actor);
  }
  return Array.from(out.values());
}

function isLaterCombatPoint(point, createdRound, createdTurn) {
  if (!Number.isFinite(createdRound) || !Number.isFinite(createdTurn)) return false;
  const round = Number(point?.round);
  const turn = Number(point?.turn);
  if (!Number.isFinite(round) || !Number.isFinite(turn)) return false;
  return round > createdRound || (round === createdRound && turn > createdTurn);
}

async function expireEffectsForCombat(combat, previous = {}, current = {}) {
  // dnd5e 6 owns sourceStart/sourceEnd expiry natively through Active Effect v2.
  // Keep this hook only as a backwards-compatible 5.3 fallback.
  if (dnd6Plus()) return;
  if (!isGM() || !combat?.started) return;
  const previousActor = combat.combatants?.get?.(previous.combatantId)?.actor ?? null;
  const currentActor = combat.combatants?.get?.(current.combatantId)?.actor ?? null;
  if (!previousActor && !currentActor) return;
  const deletes = [];
  for (const actor of sceneCombatActors(combat)) {
    for (const effect of qkEffects(actor)) {
      const expiry = effect.getFlag(QKWM.ID, "expiry");
      const source = effect.getFlag(QKWM.ID, "sourceActorUuid");
      const roundFlag = effect.getFlag(QKWM.ID, "createdRound");
      const turnFlag = effect.getFlag(QKWM.ID, "createdTurn");
      const createdRound = roundFlag == null ? Number.NaN : Number(roundFlag);
      const createdTurn = turnFlag == null ? Number.NaN : Number(turnFlag);
      if (expiry === "sourceStart" && source === currentActor?.uuid && isLaterCombatPoint(current, createdRound, createdTurn)) {
        deletes.push({ actor, effect });
      }
      if (expiry === "sourceNextTurn" && source === previousActor?.uuid && isLaterCombatPoint(previous, createdRound, createdTurn)) {
        deletes.push({ actor, effect });
      }
    }
  }
  for (const { actor, effect } of deletes) {
    try { await actor.deleteEmbeddedDocuments("ActiveEffect", [effect.id]); }
    catch (err) { warn("Effect expiry failed", err); }
  }
}

QKWM.actions = {
  async postGMDetail({ mastery, actorUuid, tokenUuid, itemUuid, itemName, itemImg, outcome, lines = [], note = "" } = {}) {
    const actor = await fromUuidSafe(actorUuid);
    const tokenDoc = await fromUuidSafe(tokenUuid);
    const item = await fromUuidSafe(itemUuid);
    return safeChatMessage({
      speaker: makeSpeaker(actor, tokenDoc, { publicCard: false }),
      whisper: gmWhisperIds(),
      content: publicCardHtml({ mastery, item: { name: item?.name ?? itemName ?? "Weapon", img: item?.img ?? itemImg ?? QKWM.ICON }, outcome, lines, note }),
      flags: { [QKWM.ID]: { mastery, version: QKWM.VERSION, gmDetail: true } }
    });
  },

  async createMasteryEffect({ mastery, sourceActorUuid, sourceItemUuid, targetActorUuid, activityId } = {}) {
    if (!setting("autoApplyConditions", true)) return false;
    mastery = String(mastery ?? "").toLowerCase();
    if (!["sap", "slow", "vex"].includes(mastery)) return false;
    const sourceActor = await fromUuidSafe(sourceActorUuid);
    const sourceItem = await fromUuidSafe(sourceItemUuid);
    const targetActor = await fromUuidSafe(targetActorUuid);
    if (!sourceActor || sourceItem?.parent?.uuid !== sourceActor.uuid || !targetActor?.createEmbeddedDocuments) return false;
    const activity = itemActivity(sourceItem, activityId);
    if (getMastery(sourceItem, activity ? { activity } : null) !== mastery || !masteryAccess(sourceActor, sourceItem, mastery).ok) return false;

    const sourceFilter = mastery === "vex" ? sourceActor : null;
    const existing = matchingMasteryEffects(targetActor, mastery, sourceFilter);
    if (existing.length) await targetActor.deleteEmbeddedDocuments("ActiveEffect", existing.map(effect => effect.id));

    const effectData = masteryEffectData(mastery, sourceActor, sourceItem, targetActor);
    if (!effectData) return false;
    await targetActor.createEmbeddedDocuments("ActiveEffect", [effectData]);
    return true;
  },

  async deleteMasteryEffects({ actorUuid, mastery, sourceActorUuid } = {}) {
    const actor = await fromUuidSafe(actorUuid);
    const sourceActor = await fromUuidSafe(sourceActorUuid);
    mastery = String(mastery ?? "").toLowerCase();
    if (!actor?.deleteEmbeddedDocuments || !["sap", "vex"].includes(mastery)) return false;
    const sourceFilter = mastery === "vex" ? sourceActor : null;
    if (mastery === "vex" && !sourceFilter) return false;
    const effects = matchingMasteryEffects(actor, mastery, sourceFilter);
    if (!effects.length) return true;
    await actor.deleteEmbeddedDocuments("ActiveEffect", effects.map(effect => effect.id));
    return true;
  },

  async applyProne({ actorUuid } = {}) {
    const actor = await fromUuidSafe(actorUuid);
    if (!actor) return false;

    const hasProne = () => {
      try {
        if (actor.statuses?.has?.("prone")) return true;
        return Array.from(actor.effects ?? []).some(e =>
          e.statuses?.has?.("prone") ||
          e.getFlag?.("core", "statusId") === "prone" ||
          String(e.name ?? e.label ?? "").toLowerCase() === "prone"
        );
      } catch { return false; }
    };

    if (hasProne()) return true;

    const attempts = [
      async () => actor.toggleStatusEffect?.("prone", { active: true, overlay: false })
    ];

    if (dnd6Plus()) {
      attempts.push(async () => {
        const effect = await ActiveEffect.implementation.fromStatusEffect("prone");
        return ActiveEffect.implementation.create(effect, { parent: actor, keepId: true });
      });
    } else {
      attempts.push(
        async () => actor.toggleCondition?.("prone", { active: true, overlay: false }),
        async () => actor.createEmbeddedDocuments?.("ActiveEffect", [{
          name: "Prone",
          icon: "icons/svg/falling.svg",
          statuses: ["prone"],
          flags: { core: { statusId: "prone" }, [QKWM.ID]: { condition: "prone" } }
        }])
      );
    }

    for (const attempt of attempts) {
      try {
        if (typeof attempt !== "function") continue;
        await attempt();
        if (hasProne()) return true;
      } catch (err) {
        warn("Prone apply attempt failed", err);
      }
    }

    return false;
  },

  async rollToppleSave({ targetTokenUuid, sourceActorUuid, sourceItemUuid, sourceTokenUuid, activityId } = {}) {
    const tokenDoc = await fromUuidSafe(targetTokenUuid);
    const targetActor = tokenDoc?.actor;
    const sourceActor = await fromUuidSafe(sourceActorUuid);
    const sourceItem = await fromUuidSafe(sourceItemUuid);
    const sourceTokenDoc = await fromUuidSafe(sourceTokenUuid);
    const sourceToken = sourceTokenDoc?.object ?? null;
    const targetToken = tokenDoc?.object ?? null;
    if (!targetActor || !sourceActor || sourceItem?.parent?.uuid !== sourceActor.uuid) return false;
    const activity = itemActivity(sourceItem, activityId);
    const activityWorkflow = activity ? { activity } : null;
    if (getMastery(sourceItem, activityWorkflow) !== "topple" || !masteryAccess(sourceActor, sourceItem, "topple").ok) return false;

    const ability = getAttackAbility(sourceItem, sourceActor, activityWorkflow);
    const dc = 8 + profBonus(sourceActor) + abilityMod(sourceActor, ability);

    const flavor = "Weapon Mastery: Topple — Constitution Save";
    let roll = null;
    try {
      if (typeof targetActor.rollSavingThrow === "function") {
        roll = await targetActor.rollSavingThrow(
          { ability: "con", target: Number(dc) },
          { configure: false },
          { data: { flavor } }
        );
      }
    } catch (err) { warn("Topple save roll failed", err); }

    const realRoll = Array.isArray(roll) ? roll[0] : roll;
    if (!realRoll) {
      await postPublicCard({
        mastery: "topple",
        actor: sourceActor,
        item: sourceItem,
        token: sourceToken,
        outcome: "The Constitution save could not be rolled.",
        lines: [{ label: "Prone", value: "Not applied; resolve manually" }]
      });
      await postGMDetail({
        mastery: "topple",
        actor: sourceActor,
        item: sourceItem,
        token: sourceToken,
        target: targetToken,
        outcome: "Topple save failed to execute",
        lines: [{ label: "DC", value: dc }, { label: "Prone", value: "Not applied" }]
      });
      return false;
    }

    const total = Number(realRoll.total);
    const failed = total < Number(dc);
    let proneApplied = false;
    if (failed && setting("autoApplyConditions", true)) proneApplied = await QKWM.actions.applyProne({ actorUuid: targetActor.uuid });

    await postPublicCard({
      mastery: "topple",
      actor: sourceActor,
      item: sourceItem,
      token: sourceToken,
      outcome: failed ? (proneApplied ? `${safeTargetLabel(targetToken)} falls prone.` : `${safeTargetLabel(targetToken)} fails the save.`) : `${safeTargetLabel(targetToken)} keeps its footing.`,
      lines: [{ label: "Save", value: failed ? "Failed" : "Succeeded" },
        ...(failed ? [{ label: "Prone", value: proneApplied ? "Applied" : "Not applied" }] : [])]
    });
    await postGMDetail({
      mastery: "topple",
      actor: sourceActor,
      item: sourceItem,
      token: sourceToken,
      target: targetToken,
      outcome: failed ? (proneApplied ? "Failed save — Prone applied" : "Failed save — Prone not applied") : "Saved",
      lines: [
        { label: "CON Save", value: total },
        { label: "DC", value: dc },
        { label: "DC Ability", value: String(ability ?? "str").toUpperCase() },
        ...(failed ? [{ label: "Prone Applied", value: proneApplied ? "Yes" : "No" }] : [])
      ]
    });
    return true;
  }
};

function registerSettings() {
  game.settings.register(QKWM.ID, "schemaVersion", {
    name: "QKWM | Internal schema version",
    scope: "world",
    config: false,
    type: Number,
    default: 0
  });
  game.settings.register(QKWM.ID, "debug", {
    name: "QKWM | Debug logs",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });
  game.settings.register(QKWM.ID, "blockedMasteryWarning", {
    name: "QKWM | Warn when mastery is blocked",
    hint: "Shows a short on-screen notice when the weapon is not selected for Weapon Mastery. No chat card is created.",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(QKWM.ID, "npcWeaponMastery", {
    name: "QKWM | Grant Weapon Mastery to NPCs",
    hint: "When enabled, NPCs can use their weapons' recognised mastery properties without selecting each weapon under Configure Weapon Proficiencies. Does not affect player characters, add masteries to weapons, or modify NPC sheets.",
    scope: "world",
    config: true,
    type: Boolean,
    default: false
  });
  game.settings.register(QKWM.ID, "hideNpcInfoFromPlayers", {
    name: "QKWM | Hide NPC names/AC from player-facing mastery UI",
    hint: "Player-facing mastery cards and choice dialogs use creature labels instead of monster names and never show AC.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(QKWM.ID, "gmDetailWhispers", {
    name: "QKWM | Whisper mastery detail to GM",
    hint: "GM gets the real target name and useful automation detail. Players get a clean, non-spoilery card.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(QKWM.ID, "publicCardMode", {
    name: "QKWM | Public mastery cards",
    scope: "world",
    config: true,
    type: String,
    default: "brief",
    choices: { brief: "Brief core-style cards", off: "Off — rely on Midi/core cards only" }
  });
  game.settings.register(QKWM.ID, "autoApplyConditions", {
    name: "QKWM | Auto-apply conditions/effects",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(QKWM.ID, "autoMovePush", {
    name: "QKWM | Auto-move Push targets",
    hint: "If enabled, Push moves the target token automatically. If disabled, the GM receives the result and moves the token manually.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(QKWM.ID, "startupNotice", {
    name: "QKWM | Show startup notice",
    scope: "client",
    config: true,
    type: Boolean,
    default: false
  });
  game.settings.register(QKWM.ID, "showNoTargetWarning", {
    name: "QKWM | Warn when no target is selected",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });
}

Hooks.once("init", () => {
  // The HTMLElement#find shim exists only for the legacy dnd5e 5.3 / Item Piles
  // chat-render combination. Avoid modifying the global DOM prototype on dnd5e 6.
  if (!dnd6Plus()) installHtmlFindCompat();
  registerSettings();
});

Hooks.once("ready", async () => {
  if (game.user?.isGM) {
    const schema = Number(setting("schemaVersion", 0));
    if (schema < 9) await game.settings.set(QKWM.ID, "schemaVersion", 9);
  }

  game.socket.on(QKWM.SOCKET, async payload => {
    try {
      if (!isGM() || !socketForMe(payload)) return;
      if (!await validateSocketRequest(payload)) {
        debug("Rejected socket request", { action: payload?.action, fromUserId: payload?.fromUserId });
        return;
      }
      const fn = QKWM.actions[payload.action];
      if (typeof fn === "function") await fn(payload.data ?? {});
    } catch (err) { warn("Socket action failed", err); }
  });

  if (!midiReady()) {
    ui.notifications.error("QuestKernel Weapon Mastery needs Midi-QOL active. Enable Midi-QOL, then reload.");
    return;
  }

  if (game.modules.get(QKWM.LEGACY_ID)?.active && (game.user?.isGM || game.user?.isSelf)) {
    ui.notifications.warn("Kernel's Weapon Mastery: the old weapon-mastery-free package is also active. Disable the old package to prevent duplicate/competing mastery hooks.");
  }
  if (game.user?.isGM && setting("startupNotice", false)) {
    ui.notifications.info(`Kernel's Weapon Mastery ${QKWM.VERSION} ready — Midi-QOL mode`);
  }
});

Hooks.on("midi-qol.preAttackRoll", onPreAttackRoll);
Hooks.on("midi-qol.AttackRollComplete", onAttackRollComplete);
Hooks.on("midi-qol.hitsChecked", onHitsChecked);
Hooks.on("midi-qol.DamageRollComplete", onDamageRollComplete);
// Some Midi-QOL configurations skip the damage-complete hook.
// RollComplete and the delayed AttackRollComplete timer are safe fallbacks;
// valid Cleave workflows are de-duplicated only after candidate validation.
Hooks.on("midi-qol.RollComplete", onDamageRollComplete);
Hooks.on("combatTurnChange", expireEffectsForCombat);
Hooks.on("renderChatMessageHTML", onRenderChatMessageHTML);

// Legacy namespace helpers for old macros/items that ask for QKA.utils.
QKA.MODULE_ID = QKWM.ID;
QKA.utils = QKA.utils ?? {};
QKA.utils.getMastery = getMastery;
QKA.utils.hasWeaponMastery = hasWeaponMastery;
QKA.utils.masteryAccess = masteryAccess;
QKA.utils.actorMasteryChoiceKeys = actorMasteryChoiceKeys;
QKA.utils.itemWeaponKeys = itemWeaponKeys;
QKA.utils.inferMasteryFromWeapon = inferMasteryFromWeapon;
QKA.utils.getAttackAbility = getAttackAbility;
QKA.utils.damageType = damageType;
QKA.utils.reachFeet = reachFeet;
