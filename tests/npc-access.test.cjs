"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "scripts", "qkwm-midi.js"), "utf8");
const settings = { npcWeaponMastery: false };
const settingDefinitions = new Map();
const hookCallbacks = {};
const context = {
  Hooks: { once(name, callback) { hookCallbacks[name] = callback; }, on() {} },
  console,
  game: {
    settings: {
      get(_namespace, key) { return settings[key]; },
      register(_namespace, key, definition) { settingDefinitions.set(key, definition); }
    },
    system: { id: "dnd5e", version: "6.0.3" }
  },
  foundry: {
    utils: {
      getProperty(object, dotted) {
        return String(dotted).split(".").reduce((value, key) => value?.[key], object);
      },
      isNewerVersion() { return true; }
    }
  }
};
vm.runInNewContext(source, context, { filename: "qkwm-midi.js" });
hookCallbacks.init();
assert.equal(settingDefinitions.get("npcWeaponMastery")?.scope, "world");
assert.equal(settingDefinitions.get("npcWeaponMastery")?.default, false);
const utils = context.QKA.utils;
const actor = (type, selected = []) => ({
  type,
  system: { traits: { weaponProf: { mastery: { value: selected } } } }
});
const weapon = (baseItem, mastery) => ({
  type: "weapon",
  name: baseItem,
  system: { type: { baseItem }, ...(mastery ? { mastery } : {}) }
});
const npc = actor("npc");
const pc = actor("character");
const sword = weapon("longsword", "sap");
const axe = weapon("greataxe", "cleave");

assert.equal(utils.masteryAccess(npc, sword, "sap").ok, false, "NPC grant is off by default");
assert.equal(utils.hasWeaponMastery(npc), false);
settings.npcWeaponMastery = true;
assert.equal(utils.masteryAccess(npc, sword, "sap").ok, true, "NPC can use explicit property");
assert.equal(utils.masteryAccess(npc, axe, "cleave").ok, true, "NPC can use a different weapon");
assert.equal(utils.masteryAccess(npc, axe, "cleave").code, "npc-mastery");
assert.equal(utils.hasWeaponMastery(npc), true);
for (const mastery of context.KernelsWeaponMastery.MASTERIES) {
  const customWeapon = weapon("customblade", mastery);
  assert.equal(context.KernelsWeaponMastery.getMastery(customWeapon), mastery, mastery + " property");
  assert.equal(utils.masteryAccess(npc, customWeapon, mastery).ok, true, mastery + " NPC access");
}
assert.equal(utils.masteryAccess(pc, sword, "sap").ok, false, "PC must still choose weapon");
assert.equal(utils.hasWeaponMastery(pc), false);
const masteredPc = actor("character", ["longsword"]);
assert.equal(utils.masteryAccess(masteredPc, sword, "sap").ok, true);
assert.equal(utils.masteryAccess(masteredPc, axe, "cleave").ok, false);
assert.equal(utils.hasWeaponMastery(masteredPc), true);
assert.equal(utils.masteryAccess(npc, { type: "feat", name: "Sap" }, "sap").ok, false);
assert.equal(utils.masteryAccess(npc, sword, "unknown").ok, false);
const unrecognised = weapon("customclaws");
assert.equal(context.KernelsWeaponMastery.getMastery(unrecognised), "");
assert.equal(context.KernelsWeaponMastery.getMastery(weapon("maul")), "topple");
settings.npcWeaponMastery = false;
const selectedNpc = actor("npc", ["longsword"]);
assert.equal(utils.masteryAccess(selectedNpc, sword, "sap").ok, true, "Existing selections still work");
assert.equal(utils.masteryAccess(npc, sword, "sap").ok, false, "Switching grant off works");
console.log("NPC Weapon Mastery access tests passed (35 assertions).");
