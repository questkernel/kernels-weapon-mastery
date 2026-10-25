"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const code = fs.readFileSync(path.join(__dirname, "..", "scripts", "qkwm-midi.js"), "utf8");
const tokenMovementListeners = new Set();
const context = {
  console,
  // Keep negative-path tests fast; movement callbacks still run normally.
  setTimeout: (callback, ms) => setTimeout(callback, ms >= 5000 ? 60 : ms),
  clearTimeout,
  Hooks: {
    once() {},
    on(event, handler) {
      if (event === "moveToken") tokenMovementListeners.add(handler);
      return handler;
    },
    off(event, handler) {
      if (event === "moveToken") tokenMovementListeners.delete(handler);
    }
  },
  game: { user: { isGM: true }, settings: { get() { return true; } } },
  foundry: { utils: { getProperty() {}, isNewerVersion() { return true; } } },
  canvas: { scene: { grid: { distance: 5 } },
    grid: { size: 100, getSnappedPoint: p => ({x: Math.round(p.x / 100) * 100, y: Math.round(p.y / 100) * 100}) } },
  CONFIG: { Token: { movement: { defaultAction: "walk" } } },
  CONST: { GRID_SNAPPING_MODES: { CENTER: 1, TOP_LEFT_VERTEX: 16 } },
};
vm.createContext(context);
vm.runInContext(code, context, { filename: "qkwm-midi.js" });

const source = { center: { x: 50, y: 50 } };
let calls = [];
function makeToken({ x = 100, y = 0, blocked = false, stopAt = null, width = 1, height = 1 } = {}) {
  const document = {
    uuid: "Scene.test.Token.victim", x, y, width, height,
    async move(waypoint, options) {
      calls.push({ waypoint, options });
      if (blocked) return false;
      this.x = stopAt == null ? waypoint.x : stopAt;
      this.y = waypoint.y;
      return stopAt == null;
    }
  };
  return { document, actor: { system: { traits: { size: "med" } } },
    get center() { return { x: document.x + 50 * width, y: document.y + 50 * height }; } };
}

async function run() {
  // 1 square between centres; 10 ft should advance 2 squares.
  calls = [];
  const medium = makeToken();
  assert.equal(await context.movePushTarget(medium, source, 10), true);
  assert.equal(medium.document.x, 300);
  assert.equal(medium.document.y, 0);
  assert.equal(calls[0].waypoint.forced, true);
  assert.equal(calls[0].options.constrainOptions.ignoreWalls, false);
  assert.equal(calls[0].options.constrainOptions.ignoreTokens, false);

  // Foundry may resolve the movement boolean while visual/document coordinates
  // are still catching up. This must not produce a false failure toast.
  const animated = makeToken();
  animated.document.move = async () => true;
  assert.equal(await context.movePushTarget(animated, source, 10), true);
  assert.equal(animated.document.x, 100);

  // The committed Foundry document source can change before doc.x catches
  // up with the animation, even when a partial movement returns false.
  const committed = makeToken();
  committed.document._source = { x: 100, y: 0 };
  committed.document.move = async () => {
    committed.document._source.x = 200;
    return false;
  };
  assert.equal(await context.movePushTarget(committed, source, 10), true);
  assert.equal(committed.document.x, 100);

  // A blocked move is not reported as successful.
  calls = [];
  const wall = makeToken({ blocked: true });
  assert.equal(await context.movePushTarget(wall, source, 10), false);
  assert.equal(wall.document.x, 100);
  assert.equal(context.KernelsWeaponMastery.lastPushFailure?.code, "foundry-move-rejected");

  // Even a constrained partial move is truthfully recognised.
  calls = [];
  const partial = makeToken({ stopAt: 200 });
  assert.equal(await context.movePushTarget(partial, source, 10), true);
  assert.equal(partial.document.x, 200);

  // Diagonal push advances two spaces on a 5ft square grid.
  calls = [];
  const diagonal = makeToken({ x: 100, y: 100 });
  assert.equal(await context.movePushTarget(diagonal, source, 10), true);
  assert.equal(diagonal.document.x, 300);
  assert.equal(diagonal.document.y, 300);

  // Large tokens stay on grid vertices rather than half-cell offsets.
  calls = [];
  const large = makeToken({ x: 100, y: 0, width: 2, height: 2 });
  assert.equal(await context.movePushTarget(large, source, 10), true);
  assert.equal(large.document.x, 300);
  assert.equal(large.document.y, 100);

  // Player push uses an explicit token UUID and an actual GM result.
  context.game.user.isGM = false;
  let received = null;
  context.MidiQOL = {
    async moveToken(...args) { received = args; return true; }
  };
  const playerTarget = makeToken();
  assert.equal(await context.movePushTarget(playerTarget, source, 5), true);
  assert.equal(received[0], "Scene.test.Token.victim");
  assert.equal(received[1].x, 250);
  assert.equal(received[2].ignoreWalls, false);
  assert.equal(received[2].ignoreTokens, false);
  assert.equal(tokenMovementListeners.size, 0);

  // Midi's socket can return undefined while movement is confirmed by
  // Foundry 14's dedicated moveToken hook, before animated x/y catches up.
  const remotelyMoved = makeToken();
  context.MidiQOL.moveToken = async () => {
    setTimeout(() => {
      for (const callback of tokenMovementListeners) {
        callback(remotelyMoved.document, { passed: { waypoints: [{ x: 200, y: 0 }] } });
      }
    }, 25);
    return undefined;
  };
  assert.equal(await context.movePushTarget(remotelyMoved, source, 10), true);
  assert.equal(tokenMovementListeners.size, 0);
  assert.equal(remotelyMoved.document.x, 100, "v14 moveToken event precedes the animation");

  // A movement plan alone is not a successful Push.
  context.MidiQOL.moveToken = async () => {
    for (const callback of tokenMovementListeners) {
      callback(makeToken().document, { passed: { waypoints: [] } });
    }
  };
  assert.equal(await context.movePushTarget(makeToken(), source, 10), false);
  assert.equal(tokenMovementListeners.size, 0);

  // Other tokens changing position cannot confirm this target's Push.
  context.MidiQOL.moveToken = async () => {
    for (const callback of tokenMovementListeners) {
      callback({ uuid: "Scene.test.Token.other" }, { passed: { waypoints: [{ x: 250, y: 0 }] } });
    }
    return undefined;
  };
  assert.equal(await context.movePushTarget(makeToken(), source, 10), false);
  assert.equal(tokenMovementListeners.size, 0);

  // No token movement and no success from Midi must remain a genuine failure.
  context.MidiQOL.moveToken = async () => undefined;
  assert.equal(await context.movePushTarget(makeToken(), source, 10), false);
  context.MidiQOL.moveToken = async () => false;
  assert.equal(await context.movePushTarget(makeToken(), source, 10), false);
  assert.equal(context.KernelsWeaponMastery.lastPushFailure?.code, "midi-gm-move-unconfirmed");
  assert.equal(await context.movePushTarget(makeToken(), null, 10), false);
  assert.equal(context.KernelsWeaponMastery.lastPushFailure?.code, "missing-attacker-token");
  assert.equal(tokenMovementListeners.size, 0);

  console.log("Push mastery movement: 13 targeted cases passed.");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
