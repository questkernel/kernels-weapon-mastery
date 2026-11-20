"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"module.json"),"utf8"));
const source=fs.readFileSync(path.join(root,"scripts","qkwm-core.js"),"utf8");
assert.deepEqual(manifest.esmodules,["scripts/qkwm-core.js"]);
assert.deepEqual(manifest.relationships.requires.map(x=>x.id),["socketlib"]);
assert.ok(!source.includes("game.socket.emit"),"Transport must use a verified requester identity");
assert.ok(!/midi.?qol/i.test(source),"Standalone engine must not call another combat module");

const settings={
  npcWeaponMastery:false,hideNpcInfoFromPlayers:true,publicCardMode:"off",
  autoApplyConditions:true,autoMovePush:true,debug:false,blockedMasteryWarning:false
};
const hooks={};
const messages=[];
let number=0, damageApplied=[],effects=[],conditions=[],saveDC=0;
let selection=null,extraAttacks=0,extraDamages=0,extraBonus="";
let cleaveAttacks=0,cleaveDamageCards=[],cleaveOutcome={isSuccess:true,total:18,isCritical:false};
let moveResult=true,partialMove=false,wallAtX=null,moveCalls=[],snapCalls=[],socketCalls=[],warnings=[],dialogs=[];
const socketHandlers={};
const gm={id:"gm",active:true,isGM:true};
const player={id:"player",active:true,isGM:false,targets:new Set()};
const intruder={id:"intruder",active:true,isGM:false,targets:new Set()};
const users={get:id=>[gm,player,intruder].find(u=>u.id===id),find:fn=>[gm,player].find(fn),some:fn=>[gm,player].some(fn)};
const actor={
  id:"pc",uuid:"Actor.pc",type:"character",isOwner:true,name:"Hero",hasPlayerOwner:true,
  system:{
    abilities:{str:{mod:3},dex:{mod:4}},
    attributes:{prof:3},traits:{size:"med",weaponProf:{mastery:{value:["weapon:mar:shortsword","weapon:mar:greataxe","weapon:sim:dagger","weapon:mar:maul"]}}}
  },
  effects:[],items:[],
  getRollData:()=>({}),
  getActiveTokens:()=>[],
  testUserPermission:user=>user.id!=="intruder",
  createEmbeddedDocuments:async (_name,arr)=>{effects.push(...arr);return arr}
};
const item={
  id:"sword",uuid:"Actor.pc.Item.sword",name:"Shortsword +1",type:"weapon",parent:actor,
  system:{
    type:{baseItem:"shortsword"},
    identifier:"shortsword",mastery:"vex",
    properties:new Set(["fin","lgt"]),equipped:true,quantity:1,
    damage:{base:{number:1,denomination:6,types:["piercing"],bonus:"1"}},
    activities:new Map([["atk",{type:"attack",
      async rollAttack(){cleaveAttacks++;return[cleaveOutcome]},
      async rollDamage(){throw new Error("Cleave must not call the normal weapon damage activity")}
    }]]),
    masteryOptions:["graze","push","sap","slow","topple","vex"]
  },
  img:"icons/svg/sword.svg",
  toObject(){return {
    type:"weapon",name:this.name,
    system:{damage:{base:{bonus:"1",types:["piercing"]}},activities:{atk:{type:"attack"}}},
    flags:{}
  }}
};
const foe={uuid:"Actor.foe",name:"Hidden Monster",type:"npc",hasPlayerOwner:false,
  system:{traits:{size:"med"},attributes:{ac:{value:15}}},
  effects:[],
  async createEmbeddedDocuments(_name,arr){effects.push(...arr);return arr;},
  async applyDamage(arr){damageApplied.push(...arr);return this;},
  async rollSavingThrow({target}){saveDC=target;return[{isSuccess:false,total:7}]},
  async toggleStatusEffect(name){conditions.push(name);}
};
const mainToken={id:"main",actor,center:{x:50,y:50},document:{uuid:"Scene.a.Token.main",x:0,y:0,hidden:false}};
const targetToken={id:"target",actor:foe,center:{x:150,y:50},document:{
  uuid:"Scene.a.Token.target",x:100,y:0,hidden:false,
  getSnappedPosition(p){
    snapCalls.push({...p});
    return {x:Math.round(p.x/100)*100,y:Math.round(p.y/100)*100};
  },
  async move(p,options){
    moveCalls.push({position:p,options});
    if(wallAtX!==null && p.x>wallAtX) {
      if(this.x<wallAtX) this.x=wallAtX; // Simulate core clipping movement at the wall.
      return false;
    }
    if(!moveResult) {
      if(partialMove) this.x+=50; // Core stopped halfway through a movement.
      return false;
    }
    Object.assign(this,p);return true;
  }
},checkCollision:()=>false};
const nextToken={id:"second",actor:foe,center:{x:150,y:150},document:{uuid:"Scene.a.Token.second",x:100,y:100,hidden:false}};
Object.defineProperty(targetToken,"center",{get(){return {x:this.document.x+50,y:this.document.y+50}}});
for(const t of [mainToken,targetToken,nextToken]) t.setTarget=async (enabled,{releaseOthers}={})=>{
  if(releaseOthers) game.user.targets.clear();
  if(enabled) game.user.targets.add(t);else game.user.targets.delete(t);
};
const map=new Map([[actor.uuid,actor],[item.uuid,item],[foe.uuid,foe]]);
actor.getActiveTokens=()=>[mainToken];
const game={
  user:{...gm,targets:new Set()},users,system:{id:"dnd5e",version:"6.0.6"},
  settings:{get:(_id,name)=>settings[name],register:()=>{}},
  time:{worldTime:100},combat:{id:"c",round:1,turn:0,started:true,combatant:{actor},combatants:[{actor}]},
  socket:{on(){},emit(){}}
};
const context={
  console,game,
  canvas:{grid:{size:100,getSnappedPoint:p=>({x:Math.round(p.x/100)*100,y:Math.round(p.y/100)*100})},scene:{grid:{distance:5}},dimensions:{width:3000,height:3000},
    tokens:{controlled:[],placeables:[mainToken,targetToken,nextToken]}},
  foundry:{utils:{
    getProperty:(obj,key)=>key.split(".").reduce((a,k)=>a?.[k],obj),
    escapeHTML:s=>s,
    randomID:()=>String(++number),
    isNewerVersion:()=>true
  },applications:{api:{DialogV2:{confirm:async()=>true,wait:async options=>{dialogs.push(options.window.title);return selection===false?null:selection??targetToken.document.uuid}}}}},
  ActiveEffect:{implementation:{getEffectStart:()=>({time:100,round:1,turn:0})}},
  CONFIG:{Token:{movement:{defaultAction:"walk"}},Dice:{DamageRoll:class{
    constructor(formula,data,options){this.formula=formula;this.data=data;this.options=options}
    static async toMessage(rolls,message,options){cleaveDamageCards.push({rolls,message,options});return message}
  }},Item:{documentClass:class{
    constructor(data,{parent}){this.data=data;this.parent=parent;extraBonus=data.system.damage.base.bonus;
      this.system={activities:new Map([["attack",{type:"attack",rollAttack:async()=>{extraAttacks++;return [{isSuccess:true,total:18}]},
        rollDamage:async()=>{extraDamages++;return []}}]])};}
  }}},
  CONST:{DOCUMENT_OWNERSHIP_LEVELS:{OWNER:3},GRID_SNAPPING_MODES:{TOP_LEFT_VERTEX:1}},
  ChatMessage:{getSpeaker:()=>({alias:"hero"}),create:async data=>{messages.push(data);return data}},
  Hooks:{once(name,cb){hooks[name]=cb},on(name,cb){hooks[name]=cb}},
  ui:{notifications:{warn:msg=>warnings.push(msg),error:msg=>warnings.push(msg)}},
  socketlib:{registerModule:()=>({
    register:(name,fn)=>{socketHandlers[name]=fn},
    async executeAsGM(name,payload){
      socketCalls.push({name,payload});
      const caller=game.user;
      game.user=gm;
      try{return await socketHandlers[name].call({socketdata:{userId:caller.id}},payload)}
      finally{game.user=caller}
    }
  })},
  fromUuid:async uuid=>map.get(uuid)??null
};
vm.createContext(context);
vm.runInContext(source,context,{filename:"qkwm-core.js"});
hooks["socketlib.ready"]();
assert.equal(typeof socketHandlers.resolveMastery,"function");
const js=code=>vm.runInContext(code,context);
async function run(){
  const q=js("QKWM");
  for(const type of ["cleave","graze","nick","push","sap","slow","topple","vex"]) {
    assert.ok([...Object.values(q.PHB_WEAPON_MASTERIES)].includes(type),type);
  }
  assert.equal(js("allowed")(actor,item,"vex"),true,"PC has shortsword mastery");
  actor.system.traits.weaponProf.mastery.value=[];
  assert.equal(js("allowed")(actor,item,"vex"),false,"Unselected PC denied");
  settings.npcWeaponMastery=true;
  assert.equal(js("allowed")({...actor,type:"npc"},item,"vex"),true,"NPC override works");
  settings.npcWeaponMastery=false;
  actor.system.traits.weaponProf.mastery.value=["weapon:mar:shortsword","weapon:mar:greataxe"];
  assert.equal(js("masteryFor")(item,[{options:{mastery:"sap"}}]),"sap","Native mastery override");
  assert.equal(js("success")({total:16},targetToken),true);
  assert.equal(js("success")({total:12},targetToken),false);
  assert.equal(js("sizeAllowed")(actor,foe),true);
  assert.deepEqual(Array.from(js("otherCleaveTargets")({token:mainToken,item},targetToken)).map(t=>t.id),["second"]);
  const greataxe={system:{damage:{base:{number:1,denomination:12,bonus:"99",types:["slashing"]}}}};
  assert.equal(js("cleaveDiceFormula")(greataxe,{isCritical:false}),"1d12","Greataxe Cleave is dice-only");
  assert.equal(js("cleaveDiceFormula")(greataxe,{isCritical:true}),"2d12","Critical Greataxe Cleave doubles dice");
  assert.equal(js("effectRecord")(item,"slow").system.changes.length,5);
  assert.equal(js("effectRecord")(item,"slow").duration.expiry,"sourceStart");
  assert.equal(js("effectRecord")(item,"vex").duration.expiry,"sourceEnd");
  await js("doGMOperation")({id:"a",mastery:"graze",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid,ability:"dex"},"gm");
  assert.deepEqual(damageApplied.map(x=>x.value),[4],"Graze damage uses ability, not enchanted bonus");
  await js("doGMOperation")({id:"a",mastery:"graze",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid,ability:"dex"},"gm");
  assert.equal(damageApplied.length,1,"Duplicate request rejected");
  await js("doGMOperation")({id:"b",mastery:"topple",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid,ability:"dex"},"gm");
  assert.equal(saveDC,15,"Topple DC = 8+3+4");
  assert.deepEqual(conditions,["prone"]);
  await js("doGMOperation")({id:"c",mastery:"slow",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid},"gm");
  assert.equal(effects.at(-1).flags["kernels-weapon-mastery"].kind,"slow");
  assert.equal(effects.at(-1).system.changes[0].key,"system.attributes.movement.speeds.walk");
  await js("doGMOperation")({id:"d",mastery:"vex",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid},"gm");
  assert.equal(effects.at(-1).flags["kernels-weapon-mastery"].targetUuid,targetToken.document.uuid);
  assert.equal(effects.at(-1).flags["kernels-weapon-mastery"].kind,"vex");
  await js("doGMOperation")({id:"e",mastery:"push",actorUuid:actor.uuid,itemUuid:item.uuid,sourceTokenUuid:mainToken.document.uuid,targetUuid:targetToken.document.uuid,feet:10},"gm");
  assert.ok(targetToken.document.x>100,"Push updates native TokenDocument");
  await js("doGMOperation")({id:"f",mastery:"sap",actorUuid:actor.uuid,itemUuid:item.uuid,targetUuid:targetToken.document.uuid},"gm");
  assert.equal(effects.at(-1).flags["kernels-weapon-mastery"].kind,"sap");
  const off={...item,id:"other",name:"Dagger",system:{...item.system,type:{baseItem:"dagger"},properties:new Set(["lgt"]),equipped:true}};
  actor.items=[item,off];
  assert.equal(js("nickOffhands")({actor,item}).length,1,"Nick finds other equipped Light weapon");
  assert.ok(typeof hooks["dnd5e.postRollAttack"]==="function","Native post-attack hook registered");
  assert.ok(typeof hooks["dnd5e.preRollAttack"]==="function","Native roll config hook registered");

  // Advantage/disadvantage must be injected into stock D&D5e rolls.
  game.user.targets.clear();game.user.targets.add(targetToken);
  let removed=0;
  actor.effects=[{
    disabled:false,getFlag:(_scope,key)=>key==="kind"?"sap":undefined,
    delete:async()=>{removed++}
  },{
    disabled:false,getFlag:(_scope,key)=>key==="kind"?"vex":key==="targetUuid"?targetToken.document.uuid:undefined,
    delete:async()=>{removed++}
  }];
  const activity={actor,item};
  const config={subject:activity,rolls:[{options:{}}]};
  js("onNativePreAttack")(config);
  assert.equal(config.disadvantage,true,"Sap sets native disadvantage");
  assert.equal(config.advantage,true,"Vex sets native advantage");
  assert.equal(config.rolls[0].options.disadvantage,true);
  assert.equal(config.rolls[0].options.advantage,true);
  actor.effects=[];

  // Cleave must make one real second weapon roll, followed by a native damage roll.
  targetToken.document.x=100;targetToken.document.y=0;
  actor.items=[item];
  item.system.mastery="cleave";
  item.system.masteryOptions.push("cleave");
  selection=nextToken.document.uuid;
  game.user.targets.clear();game.user.targets.add(targetToken);
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveAttacks,1,"Cleave invokes a second native attack on the real weapon");
  assert.equal(cleaveDamageCards.length,1,"Successful Cleave produces a separate native damage card");
  assert.equal(cleaveDamageCards[0].rolls[0].formula,"1d6[piercing]","Cleave damage consists of weapon dice only");
  assert.equal(cleaveDamageCards[0].message.type,"damage","Cleave publishes a D&D5e damage message");
  assert.equal(cleaveDamageCards[0].message.system.targets[0].token,nextToken.document.uuid);
  assert.equal(extraDamages,0,"Cleave never calls the normal damage activity");
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveAttacks,1,"Cleave once per turn");

  // Nick can borrow a different mastered Light weapon, with no bonus action.
  actor.system.traits.weaponProf.mastery.value.push("weapon:sim:dagger");
  off.system.mastery="nick";
  item.system.mastery="vex";
  actor.items=[item,off];
  selection=off.id;
  await js("onNativeAttack")([{options:{mastery:"vex",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(extraAttacks,0,"Nick never automatically makes another attack");
  assert.equal(extraDamages,0,"Nick never automatically rolls damage");
  assert.ok(messages.at(-1).content.includes("Weapon Mastery: Nick"),"Nick publishes a chat reminder");
  assert.ok(messages.at(-1).content.includes("Dagger"),"Reminder names a different equipped Light weapon");
  assert.ok(messages.at(-1).content.includes("normally does not add your ability modifier"),"Reminder explains damage modifier rules");
  assert.ok(!dialogs.includes("Nick: Light Extra Attack"),"Nick never opens a weapon selection dialog");
  const nickCount=()=>messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length;
  const sameTurnNick=nickCount();
  await js("onNativeAttack")([{options:{mastery:"vex",ability:"dex"},total:6,isSuccess:false}],{subject:activity});
  assert.equal(nickCount(),sameTurnNick,"Nick reminder appears only once per combat turn, including on misses");
  game.combat.turn++;
  await js("onNativeAttack")([{options:{mastery:"vex",ability:"dex"},total:6,isSuccess:false}],{subject:activity});
  assert.equal(nickCount(),sameTurnNick+1,"Nick reminder can appear on the next combat turn");
  assert.equal(extraAttacks,0,"Nick reminders never roll attacks or damage");
  game.combat.turn=0;
  // Push is a single native movement, authorised via the GM SocketLib handler.
  game.user=player;
  player.targets.clear();
  player.targets.add(targetToken);
  item.system.mastery="push";
  selection=10;
  targetToken.document.x=100;
  targetToken.document.y=0;
  const beforeMoves=moveCalls.length;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(dialogs.at(-1),"Push Mastery — Move Target","Attacker chooses Push on their own client");
  assert.equal(moveCalls.length,beforeMoves+1,"10-foot Push uses exactly one core movement operation");
  assert.equal(socketCalls.at(-1).name,"resolveMastery","Player uses authenticated GM socket");
  assert.equal(socketCalls.at(-1).payload.feet,10,"Player's requested distance is preserved");
  assert.equal(socketCalls.at(-1).payload.sourceTokenUuid,mainToken.document.uuid,"Attack source token is preserved");
  assert.equal(moveCalls.at(-1).position.action,"walk","Push uses ordinary Foundry movement");
  assert.equal(moveCalls.at(-1).options.constrainOptions.ignoreWalls,false,"Core wall collision is always enabled");
  assert.equal(moveCalls.at(-1).options.constrainOptions.ignoreCost,true,"Forced movement does not use movement budget");
  assert.equal(snapCalls.length,0,"Push never pre-snaps or applies its own scene-grid constraints");
  assert.equal(targetToken.document.x,300,"Unobstructed Push moves 10 feet");

  // Distances are expressed in real feet; even coarse-grid scenes should
  // pass the exact position to Foundry without a custom rejection or snap.
  context.canvas.scene.grid.distance=10;
  targetToken.document.x=100;
  selection=5;
  const tenGridMoves=moveCalls.length;
  const tenGridWarn=warnings.length;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(targetToken.document.x,150,"5ft Push uses half a 10ft cell instead of rejecting");
  assert.equal(moveCalls.length,tenGridMoves+1,"5ft Push is one native movement on 10ft grid");
  assert.equal(warnings.length,tenGridWarn,"No invented grid-scale failure");

  selection=10;
  targetToken.document.x=100;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(targetToken.document.x,200,"10ft Push uses one 10ft cell");
  assert.equal(moveCalls.length,tenGridMoves+2,"10ft Push uses one native movement");

  // 50ft cells, common on overland maps, must also permit a literal 5ft/10ft
  // movement rather than silently rounding up to a whole 50ft square.
  context.canvas.scene.grid.distance=50;
  for(const feet of [5,10]) {
    selection=feet;
    targetToken.document.x=100;
    const count=moveCalls.length;
    const warningCount=warnings.length;
    await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
    assert.equal(targetToken.document.x,100+(feet/50)*100,
      "A "+feet+"ft Push on a 50ft grid moves the exact proportional distance");
    assert.equal(moveCalls.length,count+1,"One native movement per successful Push");
    assert.equal(warnings.length,warningCount,"No module-side grid rejection");
  }
  context.canvas.scene.grid.distance=5;
  selection=10;

  // When Foundry constrains a single 10-foot path, it owns the clipped result.
  targetToken.document.x=100;
  wallAtX=200;
  const beforeWall=moveCalls.length;
  const clipped=await js("pushToken")(mainToken,targetToken,10);
  assert.equal(clipped.ok,true,"Core-approved partial displacement is successful");
  assert.equal(clipped.reason,"partially-moved","Clipped Push is reported as partial");
  assert.equal(targetToken.document.x,200,"Token stops at wall, without passing through");
  assert.equal(moveCalls.length,beforeWall+1,"Clipped Push is still one core movement");
  wallAtX=null;

  // Blocked movement must never invent a position.
  moveResult=false;
  selection=5;
  targetToken.document.x=100;
  const beforeWarnings=warnings.length;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(targetToken.document.x,100,"Blocked core movement leaves token in place");
  assert.ok(warnings.length>beforeWarnings,"Attacker receives a useful failure warning");
  assert.ok(warnings.at(-1).includes("Foundry did not move the token"),"Warning reports native rejection without claiming a wall collision");
  assert.equal(socketCalls.at(-1).payload.feet,5,"5-foot Push travels through the same socket");

  // Even if the completed movement is false, committed partial displacement counts.
  partialMove=true;
  targetToken.document.x=100;
  const partial=await js("pushToken")(mainToken,targetToken,10);
  assert.equal(partial.ok,true,"Committed partial displacement is recognised");
  assert.equal(partial.reason,"partially-moved");
  assert.equal(targetToken.document.x,150,"No manual coordinate update inside Push");
  partialMove=false;
  moveResult=true;
  const staleVisual={...targetToken,center:{x:900,y:900}};
  assert.equal(js("center")(staleVisual).x,200,"Uses committed coordinates instead of animated display");

  targetToken.document.x=101;
  const unsnappedMoves=moveCalls.length;
  const offGrid=await js("pushToken")(mainToken,targetToken,5);
  assert.equal(offGrid.ok,true,"Off-grid positions are passed to Foundry without module blocking");
  assert.equal(targetToken.document.x,201,"Off-grid token retains its relative offset");
  assert.equal(moveCalls.length,unsnappedMoves+1,"Off-grid Push is one native request");
  targetToken.document.x=100;
  // Native attack resolution has already validated the hit; never impose
  // a second melee-range restriction on ranged attacks or slightly off-grid hits.
  game.user=gm;
  for(const [name,x] of [["ranged",600],["offset",101]]) {
    targetToken.document.x=x;
    item.system.attackType=name==="ranged"?"ranged":"melee";
    const outcome=await js("doGMOperation")({
      id:"hit-"+name,mastery:"push",feet:5,
      actorUuid:actor.uuid,itemUuid:item.uuid,
      sourceTokenUuid:mainToken.document.uuid,targetUuid:targetToken.document.uuid
    },"gm");
    assert.equal(outcome.ok,true,`A confirmed ${name} hit is never rejected by an invented range recheck`);
    assert.ok(targetToken.document.x>x,`Confirmed ${name} hit moves the target`);
  }
  delete item.system.attackType;
  targetToken.document.x=100;
  game.user=player;

  // Linked actors may have multiple tokens. Only an unambiguous attack source is safe.
  const duplicateToken={
    id:"duplicate",actor,controlled:false,
    document:{uuid:"Scene.a.Token.duplicate",x:800,y:800}
  };
  context.canvas.tokens.placeables.push(duplicateToken);
  assert.equal(js("findToken")(actor),null,"Never guess first token for multiple unselected linked tokens");
  selection=10;
  const beforeAmbiguous=socketCalls.length;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(socketCalls.length,beforeAmbiguous,"Ambiguous source never sends a Push to GM");
  assert.ok(warnings.at(-1).includes("attacker is ambiguous"),"Ambiguous source is explained locally");
  mainToken.controlled=true;
  assert.equal(js("findToken")(actor),mainToken,"Captured controlled attacker wins over actor duplicates");
  mainToken.controlled=false;
  actor.token={object:duplicateToken};
  assert.equal(js("findToken")(actor),duplicateToken,"Synthetic actor explicitly identifies its own token");
  delete actor.token;
  context.canvas.tokens.placeables.pop();
  selection=false;
  const callsBeforeCancel=socketCalls.length;
  await js("onNativeAttack")([{options:{mastery:"push",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(socketCalls.length,callsBeforeCancel,"Cancelling Push issues no GM command");

  // An unowned client must never manufacture a valid Push socket operation.
  game.user=gm;
  const priorMoves=moveCalls.length;
  const forged=await socketHandlers.resolveMastery.call({socketdata:{userId:"intruder"}},{
    id:"forgery",userId:"gm",mastery:"push",feet:10,
    actorUuid:actor.uuid,itemUuid:item.uuid,
    sourceTokenUuid:mainToken.document.uuid,targetUuid:targetToken.document.uuid
  });
  assert.equal(forged.ok,false,"Unowned actor cannot be pushed by a forged client");
  assert.equal(forged.reason,"requester-is-not-authorized","Socket permission failure is explicit");
  assert.equal(moveCalls.length,priorMoves,"Unauthorized request never reaches movement");

  // Cleave stays on the attacker's own client: it requires no GM socket.
  game.user=player;
  player.targets.clear();player.targets.add(targetToken);
  item.system.mastery="cleave";
  selection=nextToken.document.uuid;
  game.combat.round++;
  const countBefore=socketCalls.length;
  const attacksBefore=cleaveAttacks;
  const cardsBefore=cleaveDamageCards.length;
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(dialogs.at(-1),"Cleave: Second Creature","Attacking player receives Cleave dialog");
  assert.equal(cleaveAttacks,attacksBefore+1,"Player rolls Cleave follow-up locally");
  assert.equal(cleaveDamageCards.length,cardsBefore+1,"Player receives distinct dice-only Cleave damage card");
  assert.equal(socketCalls.length,countBefore,"Cleave does not contact GM");

  // A missed second attack MUST NOT create a damage roll.
  game.combat.round++;
  cleaveOutcome={isSuccess:false,total:5,isCritical:false};
  const beforeMiss=cleaveDamageCards.length;
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveDamageCards.length,beforeMiss,"Missed Cleave attack creates no damage roll");

  // A critical Cleave doubles dice, never adds STR, DEX or the weapon's flat bonus.
  game.combat.round++;
  cleaveOutcome={isSuccess:true,total:25,isCritical:true};
  item.system.damage.base.bonus="999";
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveDamageCards.at(-1).rolls[0].formula,"2d6[piercing]","Critical Cleave doubles raw weapon dice only");
  assert.ok(!cleaveDamageCards.at(-1).rolls[0].formula.includes("999"),"No weapon flat modifiers");
  assert.equal(socketCalls.length,countBefore,"All Cleave rolls remain local to the player");
  // Regression: free-play attacks happen without any combat turn advancement.
  // Prior implementation latched "free:Actor.pc:16" forever because
  // game.time.worldTime stayed static between repeated attacks.
  game.combat.started=false;
  game.time.worldTime=100;
  cleaveOutcome={isSuccess:true,total:20,isCritical:false};
  item.system.damage.base.bonus="1";
  selection=nextToken.document.uuid;
  const freeBefore=cleaveAttacks;
  const freeCards=cleaveDamageCards.length;
  for(let n=0;n<3;n++) {
    await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  }
  assert.equal(cleaveAttacks,freeBefore+3,"Cleave reopens for three independent attacks outside combat");
  assert.equal(cleaveDamageCards.length,freeCards+3,"Each out-of-combat Cleave has a separate damage roll");
  assert.equal(game.time.worldTime,100,"Free-play repeatability does not depend on world time");

  // Nick also uses turn gating: free-play additional Light attacks should not
  // be permanently disabled because no combat turn or world time advances.
  actor.system.traits.weaponProf.mastery.value=["weapon:mar:shortsword","weapon:sim:dagger"];
  actor.items=[item,off];
  item.system.mastery="vex";
  selection=off.id;
  const freeNickBefore=messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length;
  const freeExtraAttacksBefore=extraAttacks;
  for(let n=0;n<2;n++) {
    await js("onNativeAttack")([{options:{mastery:"vex",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  }
  const freeNickAfter=messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length;
  assert.equal(freeNickAfter,freeNickBefore+2,"Nick posts a reminder on independent out-of-combat attacks");
  assert.equal(extraAttacks,freeExtraAttacksBefore,"Repeated reminders never automate attacks");
  actor.items=[item];
  item.system.mastery="cleave";
  selection=nextToken.document.uuid;

  // A running encounter continues to enforce once-per-turn use.
  game.combat.started=true;
  game.combat.round=25;
  game.combat.turn=0;
  const encounterBefore=cleaveAttacks;
  for(let n=0;n<3;n++) {
    await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  }
  assert.equal(cleaveAttacks,encounterBefore+1,"Cleave limited to one extra attack in the same combat turn");
  game.combat.turn=1; // Includes off-turn reaction attacks (once per *turn*).
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveAttacks,encounterBefore+2,"New combat turn permits Cleave again");
  game.combat.round=26;game.combat.turn=0;
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveAttacks,encounterBefore+3,"Next round permits Cleave again");

  // A combat belonging to another actor should not latch free-play attacks.
  game.combat.combatants=[{actor:{id:"someone-else",uuid:"Actor.other"}}];
  const outsiderBefore=cleaveAttacks;
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  await js("onNativeAttack")([{options:{mastery:"cleave",ability:"dex"},total:20,isSuccess:true}],{subject:activity});
  assert.equal(cleaveAttacks,outsiderBefore+2,"Non-participant is not incorrectly locked by somebody else's combat");
  game.combat.combatants=[{actor}];
  game.combat.started=false;

  // Smart 5e owns generic damage prompts; mastery waits for that dialog.
  let smartCalls=0,smartCompleted=false;
  game.qkSmart5e={promptAttackDamage:async()=>{smartCalls++;await Promise.resolve();smartCompleted=true;return true;}};
  actor.system.traits.weaponProf.mastery.value=[];
  item.system.mastery="vex";
  const normalActivity={actor,item,type:"attack",damage:{parts:[{number:1,denomination:6}]},rollDamage:async()=>{}};
  game.user=player;
  player.targets.clear();player.targets.add(targetToken);
  const hitRoll={isCritical:false,total:19,options:{ability:"dex",attackMode:"melee",target:15}};
  await js("onNativeAttackCompleted")([hitRoll],{subject:normalActivity});
  assert.equal(smartCalls,1,"Damage dialogue is delegated to Smart 5e, not implemented in Weapon Mastery");
  assert.equal(smartCompleted,true,"Smart 5e dialog completes before mastery effects");
  await js("onNativeAttackCompleted")([hitRoll],{subject:{...normalActivity,item:{...item,type:"spell"}}});
  assert.equal(smartCalls,1,"Non-weapon attacks belong to Smart 5e directly, without duplicate delegation");
  js("pendingAttacks.add('Actor.pc')");
  await js("onNativeAttackCompleted")([hitRoll],{subject:normalActivity});
  js("pendingAttacks.delete('Actor.pc')");
  assert.equal(smartCalls,1,"Cleave/Nick secondary attacks are not delegated again");
  delete game.qkSmart5e;
  await js("onNativeAttackCompleted")([hitRoll],{subject:normalActivity});
  assert.equal(smartCalls,1,"Weapon Mastery still runs when Smart 5e is not installed");

  // Live failure regression: a single mastered Nick weapon posts a reminder
  // even when no OTHER Light weapon has been equipped yet. The card must appear
  // before Smart 5e's separate damage-dialog request completes.
  actor.system.traits.weaponProf.mastery.value=["weapon:sim:dagger"];
  const nickWeapon={...item,id:"nickOnly",name:"Dagger of Nick",
    system:{...item.system,
      type:{baseItem:"dagger"},identifier:"dagger",mastery:"nick",
      equipped:true,properties:new Set(["lgt"])
    }};
  actor.items=new Map([[nickWeapon.id,nickWeapon]]);
  const nickActivity={...normalActivity,item:nickWeapon};
  player.targets.clear();
  let finishDamagePrompt;
  let damagePromptStarted=0;
  game.qkSmart5e={promptAttackDamage:async()=>{
    damagePromptStarted++;
    return new Promise(resolve=>{finishDamagePrompt=resolve;});
  }};
  const beforeNick=messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length;
  const nickRoll={total:5,isCritical:false,options:{mastery:"nick"}};
  const complete=js("onNativeAttackCompleted")([nickRoll],{subject:nickActivity});
  for(let i=0;i<12&&!damagePromptStarted;i++) await Promise.resolve();
  const afterNick=messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length;
  assert.equal(afterNick,beforeNick+1,"Nick posts a chat reminder with NO other equipped Light weapon");
  assert.ok(messages.at(-1).content.includes("Choose a different Light weapon"),
    "Nick reminder tells the player to choose another Light weapon manually");
  assert.ok(!dialogs.includes("Nick: Light Extra Attack"),"Nick never asks the user to select an attack weapon");
  assert.equal(extraAttacks,freeExtraAttacksBefore,"Reminder must never roll another attack");
  assert.equal(damagePromptStarted,1,"The regular damage prompt still follows the Nick reminder");
  finishDamagePrompt(true);
  await complete;
  assert.equal(messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length,afterNick,
    "Nick is not duplicated after normal damage dialog");

  // Calling Nick with no selected target or without any configured damage
  // is still a valid reminder: it describes the Light-attack timing, not a hit.
  delete game.qkSmart5e;
  await js("onNativeAttackCompleted")([nickRoll],{subject:nickActivity});
  assert.equal(messages.filter(m=>m.content?.includes("Weapon Mastery: Nick")).length,afterNick+1,
    "Nick continues to post on separate free-play attacks with no target");

  console.log("QuestKernel core: native mastery flows and pre-damage Nick reminder validated");
}
run().catch(err=>{console.error(err);process.exitCode=1});
