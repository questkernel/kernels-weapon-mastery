/* Kernel's Weapon Mastery — native Foundry v14 / D&D5e 6.
 * No external combat automation library. */
const QKWM = globalThis.KernelsWeaponMastery = globalThis.KernelsWeaponMastery ?? {};
QKWM.ID = "kernels-weapon-mastery";
QKWM.VERSION = "3.0.1-dev.6";
QKWM.SOCKET = "module.kernels-weapon-mastery";
QKWM.MASTERIES = new Set(["cleave", "graze", "nick", "push", "sap", "slow", "topple", "vex"]);
QKWM.PHB_WEAPON_MASTERIES = Object.freeze({
  club:"slow", dagger:"nick", greatclub:"push", handaxe:"vex", javelin:"slow",
  lighthammer:"nick", mace:"sap", quarterstaff:"topple", sickle:"nick", spear:"sap",
  lightcrossbow:"slow", dart:"vex", shortbow:"vex", sling:"slow",
  battleaxe:"topple", flail:"sap", glaive:"graze", greataxe:"cleave",
  greatsword:"graze", halberd:"cleave", lance:"topple", longsword:"sap",
  maul:"topple", morningstar:"sap", pike:"push", rapier:"vex",
  scimitar:"nick", shortsword:"vex", trident:"topple", warpick:"sap",
  warhammer:"push", whip:"slow", blowgun:"vex", handcrossbow:"vex",
  heavycrossbow:"push", longbow:"slow", net:"slow"
});
const pending = new WeakMap();
const pendingAttacks = new Set();
const processed = new Set();
let masterySocket = null;
const guarded = new Set();

function setting(name, fallback) {
  try { return game.settings.get(QKWM.ID, name); } catch { return fallback; }
}
function debug(...args) { if (setting("debug", false)) console.debug("QKWM |", ...args); }
function warn(message) { console.warn("QKWM |", message); ui.notifications?.warn?.(message); }
function prop(value, key) { return foundry.utils.getProperty(value, key); }
function safe(value) { return foundry.utils.escapeHTML(String(value ?? "")); }
function hasProperty(item, key) {
  const props = item?.system?.properties;
  return !!(props?.has?.(key) || (Array.isArray(props) && props.includes(key)) || props?.[key]);
}
function norm(value) { return String(value?.value ?? value ?? "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function weaponKeys(item) {
  const found = new Set();
  for (const raw of [item?.system?.type?.baseItem, item?.system?.identifier, item?.name]) {
    const key = norm(raw);
    if (key) found.add(key);
    for (const w of Object.keys(QKWM.PHB_WEAPON_MASTERIES)) {
      if (key === w || (key.startsWith(w) && /^([ +\-0-9]|$)/.test(String(raw ?? "").toLowerCase().slice(w.length)))) found.add(w);
    }
  }
  return found;
}
function selections(actor) {
  const raw = actor?.system?.traits?.weaponProf?.mastery?.value;
  const entries = raw instanceof Set ? [...raw] : Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : Object.entries(raw ?? {}).filter(([,v]) => v).map(([k]) => k);
  return new Set(entries.map(v => norm(String(v).split(":").pop())).filter(Boolean));
}
function masteryFor(item, rolls) {
  const requested = norm(rolls?.[0]?.options?.mastery || item?.system?.mastery);
  if (QKWM.MASTERIES.has(requested)) return requested;
  for (const key of weaponKeys(item)) {
    if (QKWM.PHB_WEAPON_MASTERIES[key]) return QKWM.PHB_WEAPON_MASTERIES[key];
  }
  return "";
}
function allowed(actor, item, mastery) {
  if (!actor || item?.type !== "weapon" || !QKWM.MASTERIES.has(mastery)) return false;
  if (actor.type === "npc" && setting("npcWeaponMastery", false)) return true;
  const selected = selections(actor);
  return [...weaponKeys(item)].some(key => selected.has(key));
}
function findToken(actor) {
  // Resolve the actual attacking token when the native attack begins.
  // A linked actor can have multiple tokens: choosing the first active token
  // would move its target in the wrong direction.
  if(!actor) return null;
  const tokens=(canvas.tokens?.placeables??[]).filter(t=>t.actor?.uuid===actor.uuid);
  const specific=actor.token?.object;
  if(specific && tokens.includes(specific)) return specific; // Synthetic/token actor.
  const selected=tokens.filter(t=>t.controlled);
  if(selected.length===1) return selected[0];
  if(selected.length>1) return null; // Ambiguous attacker, not an arbitrary choice.
  return tokens.length===1 ? tokens[0] : null;
}
function tokenByUuid(uuid) {
  return canvas.tokens?.placeables?.find?.(t => t.document?.uuid === uuid) ?? null;
}
function unitFeet() { return Number(canvas.scene?.grid?.distance ?? 5) || 5; }
function gridSize() { return Number(canvas.grid?.size ?? 100) || 100; }
function center(token) {
  const doc=token?.document??token;
  const committed=doc?._source??doc;
  if(!Number.isFinite(Number(committed?.x)) || !Number.isFinite(Number(committed?.y))) return null;
  // Foundry's own token geometry also handles non-square token shapes.
  if(typeof doc.getCenterPoint==="function") return doc.getCenterPoint(committed);
  return {
    x:Number(committed.x)+Number(committed.width??doc?.width??1)*gridSize()/2,
    y:Number(committed.y)+Number(committed.height??doc?.height??1)*gridSize()/2
  };
}
function dist(a,b) {
  const p=center(a), q=center(b);
  const ad=a?.document??a, bd=b?.document??b;
  const halfW=(Number(ad?.width??1)+Number(bd?.width??1))*gridSize()/2;
  const halfH=(Number(ad?.height??1)+Number(bd?.height??1))*gridSize()/2;
  const gap=Math.max(0,Math.abs(p.x-q.x)-halfW,Math.abs(p.y-q.y)-halfH);
  return (Math.ceil(gap/gridSize())+1)*unitFeet();
}
function reach(item) { return hasProperty(item,"rch") ? 10 : 5; }
function isDead(token) {
  return !token?.actor || token.combatant?.defeated ||
    token.actor.statuses?.has?.("dead") || token.actor.statuses?.has?.("defeated");
}
function label(token) {
  return setting("hideNpcInfoFromPlayers",true) && !game.user?.isGM && !token?.actor?.hasPlayerOwner
    ? "creature" : token?.document?.name ?? token?.name ?? "creature";
}
function detailCard(actor, mastery, message) {
  if (setting("publicCardMode","brief")==="off") return;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({actor}),
    content: `<p class="qkwm-card"><strong>Weapon Mastery: ${safe(mastery[0].toUpperCase()+mastery.slice(1))}</strong> — ${safe(message)}</p>`
  });
}
/**
 * There is no reliable "turn" outside an active encounter. World time can
 * remain unchanged across many free-play attacks, so never latch a mastery
 * against game.time.worldTime. In combat, reactions and held actions share
 * the actual encounter's round/turn identifier.
 */
function turnKey(actor) {
  const combat=game.combat;
  if (!combat?.started) return null;
  const participant=[...(combat.combatants??[])].some(c =>
    c.actor?.uuid===actor.uuid || (c.actorId===actor.id && !!actor.id)
  );
  if (!participant) return null;
  return `${combat.id}:${combat.round}:${combat.turn}:${actor.uuid}`;
}
function usedThisTurn(actor,mastery) {
  const key=turnKey(actor);
  return key ? guarded.has(`${key}:${mastery}`) : false;
}
function once(actor,mastery) {
  const turn=turnKey(actor);
  if (!turn) return true; // Each free-play attack is independently eligible.
  const key=`${turn}:${mastery}`;
  if(guarded.has(key)) return false;
  guarded.add(key);
  if(guarded.size>600) guarded.clear();
  return true;
}
function attackContext(activity) {
  const actor=activity?.actor ?? activity?.item?.parent;
  const item=activity?.item;
  if (!actor || !item || item.type!=="weapon") return null;
  return {actor,item,activity,token:findToken(actor),targets:[...(game.user?.targets ?? [])]};
}
function success(roll, target) {
  return knownHit(roll,target) === true;
}
function chosenAbility(ctx,roll) {
  const ability=roll?.options?.ability;
  if (ability && ctx.actor.system?.abilities?.[ability]) return ability;
  const dex=Number(ctx.actor.system?.abilities?.dex?.mod ?? 0);
  const str=Number(ctx.actor.system?.abilities?.str?.mod ?? 0);
  return hasProperty(ctx.item,"fin") && dex>str ? "dex" : "str";
}
function mod(ctx,roll) { return Number(ctx.actor?.system?.abilities?.[chosenAbility(ctx,roll)]?.mod ?? 0)||0; }
function typeOf(item) {
  return item?.system?.damage?.base?.types?.[0] ?? "slashing";
}
 async function choose(title, options) {
  if (!options.length) return null;
  const body=`<p>Choose an option:</p><select name="qkwm-choice">${options.map((o,i)=>`<option value="${i}">${safe(o.label)}</option>`).join("")}</select>`;
  return foundry.applications.api.DialogV2.wait({
    window:{title},content:body,
    buttons:[
      {action:"select",label:"Select",default:true,callback:(_e,_b,dialog)=>{
        const index=Number(dialog.element?.querySelector('[name="qkwm-choice"]')?.value ?? 0);
        return options[index]?.value ?? null;
      }},
      {action:"cancel",label:"Cancel",callback:()=>null}
    ],close:()=>null
  });
}

function effectRecord(source, kind, data={}) {
  const start=ActiveEffect.implementation?.getEffectStart?.() ?? {
    time:Number(game.time?.worldTime??0),round:game.combat?.round??null,turn:game.combat?.turn??null
  };
  const changes=kind==="slow" ? ["walk","fly","swim","climb","burrow"].map(speed=>({
    key:`system.attributes.movement.speeds.${speed}`,
    type:"add",value:-10,priority:20,phase:"initial"
  })) : [];
  return {
    name:`Weapon Mastery: ${kind[0].toUpperCase()+kind.slice(1)}`,
    img:source?.img??"icons/skills/melee/strike-sword-blue.webp",
    type:"base",origin:source?.uuid,disabled:false,
    start,duration:{value:1,units:"rounds",expiry:kind==="slow"?"sourceStart":kind==="vex"?"sourceEnd":"turnStart",expired:false},
    system:{changes,magical:false,origin:{item:source?.uuid,actor:source?.parent?.uuid}},
    description:`<p>${safe(data.description??kind)}</p>`,
    flags:{[QKWM.ID]:{kind,...data}}
  };
}
function findEffect(actor,kind,targetUuid=null) {
  return [...(actor?.effects??[])].find(e=>!e.disabled && e.getFlag?.(QKWM.ID,"kind")===kind &&
    (!targetUuid || e.getFlag?.(QKWM.ID,"targetUuid")===targetUuid));
}
async function status(actor,status) {
  if (typeof actor.toggleStatusEffect==="function")
    return actor.toggleStatusEffect(status,{active:true});
  return false;
}
function sizeAllowed(a,b) {
  const sizes=["tiny","sm","med","lg","huge","grg"];
  const x=sizes.indexOf(a?.system?.traits?.size??"med");
  const y=sizes.indexOf(b?.system?.traits?.size??"med");
  return x>=0 && y>=0 && y<=x+1;
}
/** Convert Push distance to WHOLE grid squares. No rounding up.
 */
function pushSquares(feet) {
  const gridFeet=unitFeet();
  if(gridFeet>10) return {ok:false,reason:"grid-scale-exceeds-ten-feet",gridFeet};
  if(gridFeet>feet) return {ok:false,reason:"grid-scale-exceeds-selected-push",gridFeet};
  const squares=feet/gridFeet;
  if(!Number.isInteger(squares)) return {ok:false,reason:"push-not-whole-grid-squares",gridFeet};
  return {ok:true,squares,gridFeet};
}
/** Push the struck token away from the attacking token.
 * Foundry owns wall/terrain constraints and movement completion. No separate
 * collision checks, manual stepping or direct coordinate updates.
 */
async function pushToken(source,target,feet) {
  const rejected=reason=>({ok:false,reason});
  if(!source || !target || ![5,10].includes(Number(feet)))
    return rejected("invalid-movement-request");
  const grid=pushSquares(Number(feet));
  if(!grid.ok) return grid;
  const doc=target.document;
  if(typeof doc?.move!=="function") return rejected("movement-api-unavailable");
  const origin=center(source), position=center(target);
  if(!origin || !position) return rejected("token-position-unavailable");
  const dx=position.x-origin.x, dy=position.y-origin.y;
  const scale=Math.max(Math.abs(dx),Math.abs(dy));
  if(scale<1) return rejected("tokens-overlap");
  const distance=grid.squares*gridSize();
  const from={x:Number(doc._source?.x??doc.x),y:Number(doc._source?.y??doc.y)};
  const requested={x:from.x+dx/scale*distance,y:from.y+dy/scale*distance};
  const snapped=typeof doc.getSnappedPosition==="function";
  const to=snapped ? doc.getSnappedPosition(requested) : requested;
  const waypoint={x:Math.round(to.x),y:Math.round(to.y),snapped};
  if(Math.hypot(waypoint.x-from.x,waypoint.y-from.y)<0.5)
    return rejected("no-available-grid-displacement");
  try {
    const completed=await doc.move(waypoint,{
      constrainOptions:{ignoreWalls:false,ignoreCost:true},
      autoRotate:false,showRuler:false
    });
    const after={x:Number(doc._source?.x??doc.x),y:Number(doc._source?.y??doc.y)};
    const travelled=Math.hypot(after.x-from.x,after.y-from.y);
    const moved=completed===true || travelled>0.5;
    const result={
      ok:moved,
      reason:!moved?"blocked-by-movement-engine":completed===true?"moved":"partially-moved"
    };
    if(!moved) console.warn("QKWM | Native Push stopped",{
      targetUuid:doc.uuid,from,requested,to,after,completed,
      movementState:doc.movement?.state,constrained:doc.movement?.constrained
    });
    else debug("Push moved",{from,to,after,completed});
    return result;
  }catch(error) {
    console.error("QKWM | Native Push failed",error);
    return rejected("movement-exception");
  }
}
async function doGMOperation(data, verifiedUserId) {
  const pushing=data?.mastery==="push";
  const rejected=(reason)=>pushing ? {ok:false,reason} : false;
  if(!game.user?.isGM || !verifiedUserId) return rejected("gm-identity-unavailable");
  const source=await fromUuid(data.actorUuid);
  const item=await fromUuid(data.itemUuid);
  const target=tokenByUuid(data.targetUuid);
  if(!source || !item || item.parent?.uuid!==source.uuid || !target?.actor)
    return rejected("actor-weapon-or-target-unavailable-on-gm");
  // SocketLib supplies this identity from the authenticated socket sender; never trust payload user IDs.
  const sender=game.users?.get?.(verifiedUserId);
  const required=CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
  if(!sender?.active || (!sender.isGM&&!source.testUserPermission(sender,required)))
    return rejected("requester-is-not-authorized");
  const mastery=String(data.mastery??"");
  if(!allowed(source,item,mastery) || !["graze","push","sap","slow","topple","vex"].includes(mastery))
    return rejected("mastery-not-authorized-on-weapon");
  // Never let a client request an arbitrary mastery not available on the weapon.
  const alternate=[...(item.system?.masteryOptions??[])].map(option=>norm(option?.value??option));
  if(masteryFor(item)!==mastery && !alternate.includes(mastery))
    return rejected("weapon-does-not-have-requested-mastery");
  const dedupe=String(data.id??"");
  if(!dedupe || processed.has(dedupe)) return rejected("duplicate-or-invalid-request");
  processed.add(dedupe);
  if(processed.size>2000) processed.clear();
  if(mastery==="graze") {
    const ability=String(data.ability??"str");
    if(!["str","dex"].includes(ability)) return false;
    const amount=Math.max(0,Number(source.system.abilities?.[ability]?.mod??0));
    if(amount && typeof target.actor.applyDamage==="function")
      await target.actor.applyDamage([{value:amount,type:typeOf(item)}]);
    return true;
  }
  if(mastery==="push") {
    if(!sizeAllowed(source,target.actor)) return rejected("target-too-large");
    if(!setting("autoMovePush",true)) return rejected("automatic-push-disabled");
    const sourceToken=tokenByUuid(data.sourceTokenUuid);
    if(!sourceToken || sourceToken.actor?.uuid!==source.uuid)
      return rejected("attacking-token-not-on-gm-canvas");
    if(![5,10].includes(Number(data.feet))) return rejected("invalid-push-distance");
    // The native attack has already hit this target. Recalculating melee
    // reach here incorrectly rejects legal ranged and slightly off-grid hits.
    return pushToken(sourceToken,target,Number(data.feet));
  }
  if(mastery==="topple") {
    const ability=["str","dex"].includes(data.ability)?data.ability:"str";
    const dc=8+Number(source.system.attributes?.prof??2)+Number(source.system.abilities?.[ability]?.mod??0);
    const rolls=await target.actor.rollSavingThrow({
      ability:"con",target:dc,hookNames:["qkwmNativeTopple"]
    },{},{
      data:{flavor:`Topple: Constitution save DC ${dc}`,speaker:ChatMessage.getSpeaker({actor:target.actor})}
    });
    if(!rolls?.length) return false;
    const failed=rolls[0].isSuccess===false || Number(rolls[0].total)<dc;
    if(failed && setting("autoApplyConditions",true)) await status(target.actor,"prone");
    return failed;
  }
  if(mastery==="sap" || mastery==="slow" || mastery==="vex") {
    if(!setting("autoApplyConditions",true)) return false;
    const affected=mastery==="vex"?source:target.actor;
    const previous=findEffect(affected,mastery,mastery==="vex"?target.document.uuid:null);
    if(previous) await previous.delete();
    await affected.createEmbeddedDocuments("ActiveEffect",[effectRecord(item,mastery,{
      targetUuid:mastery==="vex"?target.document.uuid:undefined,
      sourceUuid:source.uuid,
      description:mastery==="sap"?"Disadvantage on the next attack before your next turn.":mastery==="slow"?"Speed -10 feet until this effect expires.":"Your next attack against this creature has advantage."
    })]);
    return true;
  }
  return false;
}
async function requestOperation(ctx,mastery,target,extra={}) {
  const data={
    id:foundry.utils.randomID(),mastery,
    actorUuid:ctx.actor.uuid,itemUuid:ctx.item.uuid,
    sourceTokenUuid:ctx.token?.document?.uuid,targetUuid:target?.document?.uuid,...extra
  };
  if(game.user?.isGM) return doGMOperation(data,game.user.id);
  if(!masterySocket) {
    if(mastery==="push") return {ok:false,reason:"socketlib-not-initialized"};
    warn("SocketLib bridge unavailable. Check that SocketLib is active.");
    return false;
  }
  try {
    // The GM owns the movement operation. Push carries a reason back to
    // the attacking player's UI instead of returning an opaque false.
    const response=await masterySocket.executeAsGM("resolveMastery",data);
    if(mastery==="push")
      return response && typeof response==="object" && typeof response.ok==="boolean"
        ? response : {ok:response===true,reason:"unexpected-gm-response"};
    return response===true;
  } catch(error) {
    console.error("QKWM | GM mastery request failed",error);
    if(mastery==="push") return {ok:false,reason:"socketlib-remote-error"};
    ui.notifications?.warn?.("Weapon Mastery: GM action failed. Check the GM console.");
    return false;
  }
}
function pushFailureText(reason,gridFeet,feet) {
  if(reason==="grid-scale-exceeds-ten-feet") return "Push failed as grid scale exceeds 10ft.";
  if(reason==="grid-scale-exceeds-selected-push")
    return `Push failed: the scene grid is ${gridFeet}ft per square, exceeding the selected ${feet}ft Push.`;
  if(reason==="push-not-whole-grid-squares")
    return `Push failed: ${feet}ft does not equal a whole number of ${gridFeet}ft grid squares.`;
  const reasons={
    "gm-identity-unavailable":"The GM could not verify this request.",
    "actor-weapon-or-target-unavailable-on-gm":"The GM could not resolve the attacker, weapon or target on this scene.",
    "requester-is-not-authorized":"The requester does not own the attacking actor.",
    "mastery-not-authorized-on-weapon":"The attacking actor cannot use this weapon's mastery.",
    "weapon-does-not-have-requested-mastery":"This weapon does not have Push mastery.",
    "duplicate-or-invalid-request":"This Push request was invalid or already processed.",
    "target-too-large":"This creature is too large to push.",
    "automatic-push-disabled":"Automatic Push movement is disabled in module settings.",
    "attacking-token-not-on-gm-canvas":"The GM cannot find the attacking token on their active scene.",
    "invalid-push-distance":"The requested Push distance was invalid.",
    "invalid-movement-request":"The Push movement request was invalid.",
    "movement-api-unavailable":"Foundry's token movement API is unavailable for this target.",
    "token-position-unavailable":"The attacker or target position is unavailable.",
    "tokens-overlap":"The attacker and target occupy the same centre.",
    "no-available-grid-displacement":"No new grid position is available in the Push direction.",
    "blocked-by-movement-engine":"Foundry stopped the movement, potentially due to walls, surfaces or another movement restriction.",
    "movement-exception":"Foundry raised an error while attempting to move the token. Check the GM console.",
    "socketlib-not-initialized":"SocketLib has not initialized.",
    "socketlib-remote-error":"SocketLib could not complete the request on the GM client.",
    "unexpected-gm-response":"The GM returned an unexpected Push result."
  };
  return reasons[reason]??"The GM could not complete the movement.";
}
/**
 * Nick changes the timing of a Light-weapon extra attack, not which weapon,
 * target, or attack roll the player chooses. Show one instructional chat card
 * per encounter turn, or once per separate free-play attack outside combat.
 * No player dialog, auto-roll, damage application or equipment mutation.
 */
async function postNickReminder(actor, weapons) {
  const names=[...new Set(weapons.map(i=>i.name))];
  const choices=names.length ? `Eligible different Light weapon${names.length===1?"":"s"}: <strong>${names.map(safe).join(", ")}</strong>.`
    : "Choose a different Light weapon.";
  return ChatMessage.create({
    speaker:ChatMessage.getSpeaker({actor}),
    content:`<section class="qkwm-card qkwm-nick-reminder"><strong>Weapon Mastery: Nick</strong>
      <p>You can make your Light property's extra attack <strong>as part of the Attack action</strong>, rather than using a Bonus Action (once per turn).</p>
      <p>${choices} Select the intended target and roll that weapon's attack normally. The extra attack normally does not add your ability modifier to damage unless you have the Two-Weapon Fighting style.</p>
      <p><em>Reminder only — QuestKernel has not rolled an attack or spent an action.</em></p>
    </section>`
  });
}
/**
 * A Cleave hit is NOT the item's normal damage action. Roll the weapon's base
 * dice in a separate native D&D5e damage chat card, without any ability, magical
 * or situational flat bonuses. The attack itself still uses the real weapon.
 */
function cleaveDiceFormula(weapon, attackRoll) {
  const base=weapon?.system?.damage?.base;
  if(!base || base.custom?.enabled) return null; // Never guess what a custom formula means.
  const number=Number(base.number), faces=Number(base.denomination);
  if(!Number.isInteger(number)||number<1||number>20 || ![4,6,8,10,12,20].includes(faces)) return null;
  const count=number*(attackRoll?.isCritical===true?2:1);
  return `${count}d${faces}`;
}
async function rollCleaveDamage(ctx,weapon,target,attackRoll) {
  const formula=cleaveDiceFormula(weapon,attackRoll);
  if(!formula) {
    warn("Cleave: this weapon has no supported base damage dice. Roll its unmodified weapon dice manually.");
    return false;
  }
  const DamageRoll=CONFIG.Dice?.DamageRoll;
  if(!DamageRoll || typeof DamageRoll.toMessage!=="function") {
    warn("Cleave: native D&D5e damage roll unavailable.");
    return false;
  }
  const type=typeOf(weapon);
  const roll=new DamageRoll(`${formula}[${type}]`,ctx.actor.getRollData?.()??{},{
    type,flavor:"Cleave — weapon dice only"
  });
  const descriptor={
    token:target.document.uuid,
    actor:target.actor.uuid,
    name:label(target),
    ac:null
  };
  await DamageRoll.toMessage([roll],{
    type:"damage",
    flavor:`${weapon.name} — Cleave damage (no modifiers)`,
    speaker:ChatMessage.getSpeaker({actor:ctx.actor,token:ctx.token?.document}),
    system:{targets:[descriptor]}
  },{create:true});
  return true;
}
async function rollCleave(ctx,target) {
  const weapon=ctx.item, actor=ctx.actor;
  const activity=[...(weapon?.system?.activities?.values?.()??[])]
    .find(a=>a.type==="attack" && typeof a.rollAttack==="function");
  if(!activity){warn("Cleave: no native Attack activity found on the weapon.");return false;}
  if(pendingAttacks.has(actor.uuid))return false;
  const previous=[...(game.user?.targets??[])];
  pendingAttacks.add(actor.uuid);
  try {
    await target.setTarget(true,{releaseOthers:true,user:game.user});
    // This is the second attack roll, in addition to the original successful hit.
    const attacks=await activity.rollAttack({rolls:[{options:{qkSmart5eSkipDamagePrompt:true}}]}, {configure:false});
    if(!attacks?.length)return false;
    // The second target only takes damage if its own attack roll hits.
    if(!success(attacks[0],target))return true;
    return rollCleaveDamage(ctx,weapon,target,attacks[0]);
  } finally {
    for(const t of [...(game.user?.targets??[])])
      await t.setTarget(false,{releaseOthers:false,user:game.user});
    for(const t of previous)
      await t.setTarget(true,{releaseOthers:false,user:game.user});
    pendingAttacks.delete(actor.uuid);
  }
}
function otherCleaveTargets(ctx,first) {
  if(!ctx.token||!first) return [];
  return [...(canvas.tokens?.placeables??[])].filter(t=>
    t.id!==ctx.token.id&&t.id!==first.id&&!isDead(t) &&
    (!t.document.hidden||game.user.isGM) &&
    dist(first,t)<=5.1 && dist(ctx.token,t)<=reach(ctx.item)+0.1);
}
function light(item) { return item?.type==="weapon"&&hasProperty(item,"lgt")&&Number(item.system?.quantity??1)>0; }
function equippedWeapons(actor) {
  // Foundry actor.items is a Collection; always iterate its document values.
  const items=actor?.items;
  return items?.contents ?? (typeof items?.values==="function" ? [...items.values()] : [...(items??[])]);
}
function nickOffhands(ctx) {
  if(!light(ctx.item))return [];
  return equippedWeapons(ctx.actor).filter(item=>
    item.id!==ctx.item.id && light(item) && item.system?.equipped!==false
  );
}
/** Nick is a reminder: do not require the player to pre-equip a second weapon
 * merely to tell them how the Nick/Light extra attack is performed.
 */
async function maybePostNickReminder(ctx, roll) {
  if(!ctx?.actor || !ctx.item || !light(ctx.item))return false;
  const mastery=masteryFor(ctx.item,roll);
  const ownsNick=mastery==="nick" && allowed(ctx.actor,ctx.item,"nick");
  const alternatives=nickOffhands(ctx);
  const masteredNickAlternative=alternatives.filter(i=>
    masteryFor(i)==="nick" && allowed(ctx.actor,i,"nick")
  );
  if(!ownsNick && !masteredNickAlternative.length)return false;
  if(usedThisTurn(ctx.actor,"nick"))return false;
  const combat=game.combat;
  if(combat?.started && combat.combatant?.actor?.uuid!==ctx.actor.uuid)return false;
  const choices=ownsNick?alternatives:masteredNickAlternative;
  await postNickReminder(ctx.actor,choices);
  once(ctx.actor,"nick"); // Restricts reminders, never consumes an attack.
  return true;
}

function knownHit(roll,target) {
  if(!roll)return null;
  if(roll.isCritical===true)return true;
  if(roll.isFumble===true)return false;
  const targetAC=roll.options?.target;
  const ac=targetAC!==null && targetAC!==undefined && Number.isFinite(Number(targetAC))
    ? Number(targetAC)
    : Number(target?.actor?.system?.attributes?.ac?.value ?? NaN);
  if(!Number.isFinite(ac))return null;
  return Number(roll.total)>=ac;
}
async function onNativeAttackCompleted(rolls,data) {
  const activity=data?.subject;
  const actor=activity?.actor??activity?.item?.parent;
  // Smart 5e handles spell and non-weapon attacks directly; only weapons
  // require Weapon Mastery to coordinate the native damage/mastery dialogs.
  if(activity?.item?.type!=="weapon")return;
  if(!actor || !rolls?.length || (!actor.isOwner&&!game.user.isGM))return;
  if(pendingAttacks.has(actor.uuid))return;
  // Nick is an attack-timing reminder, not a damage result. Display it
  // immediately after the attack, BEFORE the normal damage configuration.
  const nickCtx=pending.get(activity)??attackContext(activity);
  let nickHandled=false;
  try {
    nickHandled=await maybePostNickReminder(nickCtx,rolls[0]);
  }catch(error) {
    console.error("QKWM | Nick chat reminder failed",error);
    ui.notifications?.warn?.("Weapon Mastery: Nick reminder could not be posted.");
  }
  // Generic attack -> damage chaining belongs to Smart 5e Automation.
  try {
    await game.qkSmart5e?.promptAttackDamage?.(rolls,data);
  } catch(error) {
    console.error("QKWM | Smart 5e damage prompt failed",error);
    ui.notifications?.warn?.("Could not open the normal Damage dialog; use Damage in chat.");
  }
  await onNativeAttack(rolls,data,{nickHandled});
}
function onNativePreAttack(config) {
  const ctx=attackContext(config?.subject);
  if(!ctx || pendingAttacks.has(ctx.actor.uuid)) return;
  pending.set(ctx.activity,ctx);
  const sap=findEffect(ctx.actor,"sap");
  if(sap) {
    config.disadvantage=true;
    if(config.rolls?.[0]) {
      config.rolls[0].options??={};
      config.rolls[0].options.disadvantage=true;
    }
  }
  const target=ctx.targets.length===1?ctx.targets[0]:null;
  const vex=target?findEffect(ctx.actor,"vex",target.document.uuid):null;
  if(vex) {
    config.advantage=true;
    if(config.rolls?.[0]) {
      config.rolls[0].options??={};
      config.rolls[0].options.advantage=true;
    }
  }
}
async function onNativeAttack(rolls,data,{nickHandled=false}={}) {
  const activity=data?.subject;
  const ctx=pending.get(activity)??attackContext(activity);
  pending.delete(activity);
  if(!ctx || !rolls?.length || pendingAttacks.has(ctx.actor.uuid))return;
  if(!ctx.actor.isOwner&&!game.user.isGM)return;

  // Sap is spent on the next attack, regardless of hit/miss.
  const sap=findEffect(ctx.actor,"sap");
  if(sap&&ctx.actor.isOwner)await sap.delete();
  const selectedTarget=ctx.targets.length===1?ctx.targets[0]:null;
  const vex=selectedTarget?findEffect(ctx.actor,"vex",selectedTarget.document.uuid):null;
  if(vex&&ctx.actor.isOwner)await vex.delete();
  const roll=rolls[0], mastery=masteryFor(ctx.item,roll);
  const isHit=!!selectedTarget&&success(roll,selectedTarget);
  const eligible=allowed(ctx.actor,ctx.item,mastery);
  if(!eligible&&mastery&&setting("blockedMasteryWarning",true)) {
    debug("Mastery not selected",ctx.actor.name,ctx.item.name,mastery);
  }
  // Direct attack resolution can also be invoked independently in tests.
  // The normal postRollAttack hook already posted Nick before damage.
  if(!nickHandled)await maybePostNickReminder(ctx,roll);
  if(!eligible) return;
  if(!selectedTarget && setting("showNoTargetWarning",true)) {
    ui.notifications?.warn?.("Select one creature before rolling a weapon attack to resolve mastery effects.");
    return;
  }
  if(!selectedTarget)return;
  if(mastery==="graze"&&!isHit) {
    const amount=Math.max(0,mod(ctx,roll));
    if(amount>0) {
      const applied=await requestOperation(ctx,"graze",selectedTarget,{ability:chosenAbility(ctx,roll)});
      await detailCard(ctx.actor,"graze",applied
        ?`Miss: ${amount} ${typeOf(ctx.item)} damage resolved for ${label(selectedTarget)}.`
        :`Graze damage ${amount} ${typeOf(ctx.item)} must be applied manually.`);
    }
    return;
  }
  if(!isHit)return;
  if(mastery==="cleave") {
    const candidates=otherCleaveTargets(ctx,selectedTarget);
    if(!candidates.length || usedThisTurn(ctx.actor,"cleave"))return;
    const chosen=await choose("Cleave: Second Creature",candidates.map(t=>({label:label(t),value:t.document.uuid})));
    const target=candidates.find(t=>t.document.uuid===chosen);
    if(target && once(ctx.actor,"cleave")) {
      await detailCard(ctx.actor,"cleave",`Swing at a second creature within 5 ft of ${label(selectedTarget)}.`);
      await rollCleave(ctx,target);
    }
  }else if(mastery==="push") {
    if(!sizeAllowed(ctx.actor,selectedTarget.actor))return;
    if(!ctx.token?.document?.uuid) {
      ui.notifications?.warn?.("Push: Select the token making this attack; the attacker is ambiguous or not on the scene.");
      return;
    }
    const feet=await choose("Push Mastery — Move Target",[
      {label:"Push 10 feet",value:10},
      {label:"Push 5 feet",value:5}
    ]);
    if([5,10].includes(feet)) {
      const result=setting("autoMovePush",true)
        ? await requestOperation(ctx,"push",selectedTarget,{feet})
        : {ok:false,reason:"automatic-push-disabled"};
      const moved=result?.ok===true;
      await detailCard(ctx.actor,"push",moved
        ?`${label(selectedTarget)} pushed by native Foundry movement (up to ${feet} ft).`
        :`Push could not move ${label(selectedTarget)}: ${pushFailureText(result?.reason,result?.gridFeet,feet)}`);
      if(!moved) {
        console.warn("QKWM | Push rejected", {reason:result?.reason??"unknown",feet});
        const gridFailure=["grid-scale-exceeds-ten-feet","grid-scale-exceeds-selected-push","push-not-whole-grid-squares"].includes(result?.reason);
        const message=pushFailureText(result?.reason,result?.gridFeet,feet);
        ui.notifications?.warn?.(gridFailure ? message : `Push: ${message} [${result?.reason??"unknown"}]`);
      }
    }
  }else if(mastery==="sap"||mastery==="slow"||mastery==="vex") {
    const requested=await requestOperation(ctx,mastery,selectedTarget);
    const desc={sap:"Next attack at disadvantage.",slow:"All speeds -10 feet.",vex:"Next attack against this creature at advantage."};
    await detailCard(ctx.actor,mastery,requested ? `${desc[mastery]} Effect requested.`
      : `${desc[mastery]} Apply manually (automatic effect unavailable).`);
  }else if(mastery==="topple") {
    await requestOperation(ctx,"topple",selectedTarget,{ability:chosenAbility(ctx,roll)});
    await detailCard(ctx.actor,"topple",`${label(selectedTarget)} must make a Constitution save or fall prone.`);
  }
}
function registerSettings() {
  const world=(name,type,defaultValue,hint,choices)=>game.settings.register(QKWM.ID,name,{
    name:`QKWM | ${name.replace(/([A-Z])/g," $1")}`,
    hint,scope:"world",config:true,type,default:defaultValue,...(choices?{choices}:{})
  });
  world("npcWeaponMastery",Boolean,false,"Grant appropriate weapon mastery effects to NPCs automatically.");
  world("hideNpcInfoFromPlayers",Boolean,true,"Use anonymous creature labels in player-facing mastery messages.");
  world("gmDetailWhispers",Boolean,true,"Reserved for additional GM-only combat notes.");
  world("publicCardMode",String,"brief","Show short mastery results.",{brief:"Brief cards",off:"Off"});
  world("autoApplyConditions",Boolean,true,"Apply Sap, Slow, Topple and Vex through native D&D5e Active Effects.");
  world("autoMovePush",Boolean,true,"Try native token movement for Push. Blocked movement is not forced.");
  world("debug",Boolean,false,"Log detailed mastery decisions to console.");
  game.settings.register(QKWM.ID,"blockedMasteryWarning",{
    name:"QKWM | Mastery selection warnings",scope:"client",config:true,type:Boolean,default:true
  });
  game.settings.register(QKWM.ID,"showNoTargetWarning",{
    name:"QKWM | Warn when attack has no target",scope:"client",config:true,type:Boolean,default:true
  });
}
QKWM.getMastery = masteryFor;
QKWM.masteryAccess = (actor,item,mastery) => ({
  ok:allowed(actor,item,mastery),choices:selections(actor),itemKeys:weaponKeys(item)
});
QKWM.hasWeaponMastery = actor => actor?.type==="npc" && setting("npcWeaponMastery",false)||selections(actor).size>0;
QKWM.native = Object.freeze({
  dist,otherCleaveTargets,nickOffhands,success,weaponKeys,masteryFor,allowed,postNickReminder
});
globalThis.QKA = globalThis.QKA ?? {};
globalThis.QKA.weaponMastery = QKWM;
Hooks.once("init",registerSettings);
Hooks.once("socketlib.ready",()=>{
  masterySocket=socketlib.registerModule(QKWM.ID);
  masterySocket.register("resolveMastery",async function(data){
    return doGMOperation(data,this?.socketdata?.userId);
  });
});
Hooks.once("ready",()=>{
  if(game.system?.id!=="dnd5e" || !foundry.utils.isNewerVersion(game.system?.version??"0","5.9.9")) {
    ui.notifications.error("Kernel's Weapon Mastery Core requires D&D 5e 6.");
    return;
  }
  if(!masterySocket) ui.notifications.error("Weapon Mastery: SocketLib has not initialized.");
  console.info(`Kernel's Weapon Mastery ${QKWM.VERSION}: native D&D5e combat ready.`);
});
Hooks.on("dnd5e.preRollAttack",onNativePreAttack);
Hooks.on("dnd5e.postRollAttack",(rolls,data)=>{
  void onNativeAttackCompleted(rolls,data).catch(err=>console.error("QKWM | Native attack chain",err));
});
