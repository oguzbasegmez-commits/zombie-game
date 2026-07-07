(function(){
"use strict";
/* =========================================================================
   LAST BUILDING — OYUN MANTIĞI (vanilla JS, harici kütüphane yok)
   ========================================================================= */

/* ---------------------------------------------------------------------
   1) SABİT TANIMLAR
   --------------------------------------------------------------------- */
const FLOOR_NAMES = ["Çatı","1. Kat","Giriş"];
const ROOF_INDEX = 0;
const GROUND_INDEX = FLOOR_NAMES.length-1;

// Yemek Deposu kaldırıldı — Bitki Yetiştirme artık tek başına yiyecek üretimini üstleniyor.
const UPGRADE_DEFS = {
  barikat:      {name:"Barikat Güçlendirme", icon:"🧱", desc:"Bu katın barikat can puanını (Max HP) artırır.", baseCost:{food:12,ammo:10}, max:10},
  tuzak:        {name:"Tuzak Kurma",         icon:"🪤", desc:"Savaşta zombilere ek tuzak hasarı verir.",        baseCost:{ammo:15},        max:10},
  keskinNisanci:{name:"Keskin Nişancı Noktası", icon:"🎯", desc:"Savaşta uzun menzilli saldırı gücünü artırır.", baseCost:{ammo:20,electricity:5}, max:10},
  jenerator:    {name:"Elektrik Jeneratörü", icon:"⚡", desc:"Gün sonunda elektrik üretimini artırır.",          baseCost:{ammo:18,water:10}, max:8},
  atolye:       {name:"Atölye",              icon:"🔧", desc:"Gün sonunda mühimmat üretir, tamir gücünü artırır.", baseCost:{food:14,ammo:14}, max:8},
  saglikOdasi:  {name:"Sağlık Odası",        icon:"⛑️", desc:"Ekibin sağlığını iyileştirir, yaralanma riskini düşürür.", baseCost:{food:15,electricity:10}, max:8},
  gozcuKulesi:  {name:"Gözcü Kulesi",        icon:"🔭", desc:"Erken uyarı ile savunma gücünü artırır.",          baseCost:{ammo:15,electricity:8}, max:8},
  bitkiYetistirme:{name:"Bitki Yetiştirme", icon:"🌱", desc:"Bu katın balkonunda (çatıda daha verimli) sebze yetiştirir; tek yiyecek kaynağıdır, su tüketir.", baseCost:{water:14}, max:10},
  yagmurSuyuToplama:{name:"Yağmur Suyu Toplama", icon:"🌧️", desc:"Sadece çatıya kurulabilir. Yağmur sularını toplayıp temiz suya çevirir.", baseCost:{ammo:14}, max:8, roofOnly:true}
};
const UPGRADE_KEYS = Object.keys(UPGRADE_DEFS);
const LEFT_ROOM_KEYS = ["tuzak","keskinNisanci","gozcuKulesi","atolye"];
const RIGHT_ROOM_KEYS = ["saglikOdasi","bitkiYetistirme","jenerator"];
const DECOR_ICON = {
  barikat:"🧱", tuzak:"🪤", keskinNisanci:"🎯", jenerator:"🔌", atolye:"🔧",
  saglikOdasi:"💊", gozcuKulesi:"🔭", bitkiYetistirme:"🌿", yagmurSuyuToplama:"🛢️"
};
// Kat illüstrasyonundaki eşya kartlarında gösterilen kısa etiketler (tam ad çok uzun kalıyor).
const SHORT_LABEL = {
  barikat:"Barikat", tuzak:"Tuzak", keskinNisanci:"Nişancı", jenerator:"Jeneratör", atolye:"Atölye",
  saglikOdasi:"Sağlık", gozcuKulesi:"Gözcü K.", bitkiYetistirme:"Bitki", yagmurSuyuToplama:"Su Deposu"
};

const RESOURCE_META = {
  water:{ico:"💧",label:"Temiz Su"},
  food:{ico:"🍖",label:"Yiyecek"},
  ammo:{ico:"🔩",label:"Mühimmat"},
  electricity:{ico:"⚡",label:"Elektrik"},
  health:{ico:"❤️",label:"Sağlık"}
};
const RESOURCE_KEYS = ["water","food","ammo","electricity"];

const ZOMBIE_DEFS = {
  normal:  {name:"Normal Zombi",    icon:"🧟", hp:10, atk:4,  weight:0.50, unlockDay:1},
  runner:  {name:"Koşucu Zombi",    icon:"🏃", hp:6,  atk:6,  weight:0.20, unlockDay:1},
  fat:     {name:"Şişman Zombi",    icon:"🧟‍♂️", hp:30, atk:3,  weight:0.15, unlockDay:1},
  acid:    {name:"Asit Kusan Zombi",icon:"☣️", hp:12, atk:5,  weight:0.10, unlockDay:3},
  armored: {name:"Zırhlı Zombi",    icon:"🛡️", hp:26, atk:5,  weight:0.08, unlockDay:5, armor:6},
  giant:   {name:"Dev Zombi",       icon:"👹", hp:150,atk:22, weight:0,    unlockDay:7, boss:true}
};

const RARITY_DEFS = {
  Normal:   {weight:60, mult:1.0},
  Nadir:    {weight:27, mult:1.5},
  Destansı: {weight:10, mult:2.2},
  Efsanevi: {weight:3,  mult:3.3}
};
const SURVIVOR_NAME_POOL = ["Ayşe","Mehmet","Deniz","Kerem","Elif","Burak","Zeynep","Emre","Selin","Kaan",
  "Naz","Onur","Ece","Yusuf","Aslı","Baran","Ceren","Umut","Derya","Serkan"];

// Seviye / yıldız sistemi: oyuncu ve hayatta kalanlar öldürdükleri zombi başına XP kazanır, en fazla 5 yıldıza (seviyeye) kadar yükselirler.
const MAX_LEVEL = 5;
const LEVEL_XP = {1:0, 2:25, 3:70, 4:150, 5:280};
function levelForXp(xp){ let lvl=1; for(let l=2;l<=MAX_LEVEL;l++){ if(xp>=LEVEL_XP[l]) lvl=l; } return lvl; }
function statMultiplier(level){ return 1 + (level-1)*0.15; } // Lv5 => x1.6
function gainXP(entity, amount){
  if(!entity) return false;
  entity.xp = (entity.xp||0) + Math.max(0,amount);
  const newLevel = levelForXp(entity.xp);
  if(newLevel > (entity.level||1)){ entity.level = newLevel; return true; }
  if(!entity.level) entity.level = 1;
  return false;
}
function xpProgress(entity){
  const lvl = entity.level||1;
  if(lvl>=MAX_LEVEL) return 1;
  const cur = LEVEL_XP[lvl], next = LEVEL_XP[lvl+1];
  return clamp((entity.xp-cur)/(next-cur), 0, 1);
}
function starsHtml(level){
  level = clamp(level||1,1,MAX_LEVEL);
  let html = "";
  for(let i=0;i<MAX_LEVEL;i++) html += i<level ? "⭐" : `<span class="empty">⭐</span>`;
  return `<span class="stars">${html}</span>`;
}

const QUEST_POOL = [
  {id:"q_upg3",   desc:"3 geliştirme yap",                  type:"upgrades",      target:3,  reward:{ammo:20,water:15}},
  {id:"q_water",  desc:"Gün içinde 20+ su üret",             type:"waterProduced", target:20, reward:{food:20,health:8}},
  {id:"q_watch",  desc:"Gözcü kulesini geliştir",            type:"watch",         target:1,  reward:{ammo:18,electricity:8}},
  {id:"q_trap",   desc:"Tuzak kur",                          type:"trap",          target:1,  reward:{ammo:20}},
  {id:"q_fortify",desc:"Bir katın barikatını güçlendir",     type:"fortify",       target:1,  reward:{ammo:20,water:10}},
  {id:"q_rescue", desc:"Bir hayatta kalan kurtar",            type:"rescue",        target:1,  reward:{food:25,health:15}},
  {id:"q_plant",  desc:"Bir yerde bitki yetiştirme kur",      type:"plant",         target:1,  reward:{food:20}},
  {id:"q_watercollect", desc:"Yağmur suyu toplama sistemi kur", type:"watercollect", target:1, reward:{water:30}},
  {id:"q_food",   desc:"Gün içinde 18+ yiyecek üret",         type:"foodProduced",  target:18, reward:{water:18,health:8}},
  {id:"q_upg5",   desc:"5 geliştirme yap",                   type:"upgrades",      target:5,  reward:{ammo:30,water:20}},
  {id:"q_raid",   desc:"Bir binaya baskın düzenle",           type:"raid",          target:1,  reward:{ammo:25}}
];

const EVENT_POOL = [
  {id:"heli", name:"Yardım Helikopteri", icon:"🚁",
   apply:(s)=>{ s.resources.food+=20; s.resources.ammo+=15; s.resources.water+=15;
     return "Bir yardım helikopteri erzak bıraktı: +20 Yiyecek, +15 Mühimmat, +15 Temiz Su."; }},
  {id:"blackout", name:"Elektrik Kesintisi", icon:"🔋",
   apply:(s)=>{ s.resources.electricity=Math.max(0,Math.floor(s.resources.electricity*0.4)); s.today.blackout=true;
     return "Elektrik kesintisi yaşandı! Bu gün savunma gücünüz zayıfladı."; }},
  {id:"horde", name:"Büyük Zombi Sürüsü", icon:"🌊",
   apply:(s)=>{ s.today.hordeMultiplier=1.8;
     return "Ufukta büyük bir zombi sürüsü belirdi! Bu gece saldırı çok daha kalabalık olacak."; }},
  {id:"rain", name:"Sağanak Yağmur", icon:"🌧️",
   apply:(s)=>{ const bonus = 12 + totalUpgLevel("yagmurSuyuToplama")*4; s.resources.water += bonus;
     return `Sağanak yağmur toplama sistemlerini doldurdu: +${bonus} Temiz Su.`; }},
  {id:"fire", name:"Yangın", icon:"🔥",
   apply:(s)=>{ const idx=Math.floor(Math.random()*s.floors.length);
     s.floors[idx].hp=Math.max(0,Math.floor(s.floors[idx].hp*0.7));
     s.resources.food=Math.max(0,s.resources.food-12);
     return `${s.floors[idx].name} katında yangın çıktı! Barikat zarar gördü, 12 yiyecek kayboldu.`; }},
  {id:"crate", name:"Cephane Sandığı", icon:"📦",
   apply:(s)=>{ s.resources.ammo+=40; return "Terk edilmiş bir cephane sandığı bulundu: +40 Mühimmat."; }},
  {id:"newsurvivor", name:"Yeni Hayatta Kalan", icon:"🧑‍🤝‍🧑",
   apply:(s)=>{ const sv=createSurvivor(); s.survivors.push(sv);
     return `${sv.name} isimli bir hayatta kalan kapınızı çaldı ve ekibe katıldı! (${sv.rarity})`; }},
  {id:"illness", name:"Hastalık", icon:"🤒",
   apply:(s)=>{ const deaths=damageTeam(10); s.today.illness=true;
     return "Binada bir hastalık yayılıyor. Ekip sağlığı zarar gördü."+(deaths.length?` Kaybedilen: ${deaths.join(", ")}.`:""); }}
];

const RAID_NPC_NAMES = ["Kızıl Kule Sığınağı","Demir Kapı Grubu","Sessiz Blok","Kara Kule Ekibi","Yıkık Kale Sığınağı","Son Durak Grubu","Beton Yuva","Gölge Sığınak"];

const USERS_KEY = "lastBuilding_users_v2";
const LAST_USER_KEY = "lastBuilding_lastUser_v2";
const FRIEND_CODES_KEY = "lastBuilding_friendCodes_v1"; // içe aktarılan arkadaş bina kodları (anlık görüntü, canlı senkron değil)
const MAX_LOG_LINES = 200;

/* ---------------------------------------------------------------------
   2) OYUN DURUMU
   --------------------------------------------------------------------- */
let game = null;
let currentUsername = null;
let SAVE_KEY = null;
let soundOn = true;
let audioCtx = null;
let gameOverActive = false;
let eventsBound = false;
let drawerOpenFloor = null; // hangi katın geliştirme çekmecesi açık (kalıcı değil, oturuma özel)
let currentRaidTargets = [];

function freshUpgSet(){
  return {barikat:0,tuzak:0,keskinNisanci:0,jenerator:0,atolye:0,saglikOdasi:0,gozcuKulesi:0,bitkiYetistirme:0,yagmurSuyuToplama:0};
}
function freshFloors(){
  return FLOOR_NAMES.map(name=>({ name, hp:100, maxHp:100, upg:freshUpgSet() }));
}
// Eski (7 katlı) kayıtları yeni 3 katlı (Çatı / 1. Kat / Giriş) yapıya güvenli biçimde taşır.
// Orta katların geliştirme seviyeleri kaybolmasın diye "1. Kat" için her geliştirmenin en yükseği alınır.
function migrateFloors(oldFloors){
  if(!Array.isArray(oldFloors) || oldFloors.length===0) return freshFloors();
  if(oldFloors.length===FLOOR_NAMES.length){
    return oldFloors.map((f,i)=>({
      name: FLOOR_NAMES[i],
      hp: typeof f.hp==="number"?f.hp:100,
      maxHp: typeof f.maxHp==="number"?f.maxHp:100,
      upg: Object.assign(freshUpgSet(), f.upg||{})
    }));
  }
  const roof = oldFloors[0] || {};
  const ground = oldFloors[oldFloors.length-1] || {};
  const mids = oldFloors.slice(1, oldFloors.length-1);
  const mergedUpg = freshUpgSet();
  let midHp=0, midMax=0;
  if(mids.length===0){ mids.push({hp:100,maxHp:100,upg:{}}); }
  mids.forEach(f=>{
    Object.keys(mergedUpg).forEach(k=>{ mergedUpg[k] = Math.max(mergedUpg[k], (f.upg&&f.upg[k])||0); });
    midHp += (typeof f.hp==="number"?f.hp:100);
    midMax += (typeof f.maxHp==="number"?f.maxHp:100);
  });
  return [
    { name:"Çatı", hp: typeof roof.hp==="number"?roof.hp:100, maxHp: typeof roof.maxHp==="number"?roof.maxHp:100, upg: Object.assign(freshUpgSet(), roof.upg||{}) },
    { name:"1. Kat", hp: Math.round(midHp/mids.length), maxHp: Math.round(midMax/mids.length), upg: mergedUpg },
    { name:"Giriş", hp: typeof ground.hp==="number"?ground.hp:100, maxHp: typeof ground.maxHp==="number"?ground.maxHp:100, upg: Object.assign(freshUpgSet(), ground.upg||{}) }
  ];
}
// Baskın taktikleri: hem saldırı hem savunma için seçilebilir, kalıcı olarak kaydedilir.
const TACTICS_ATTACK = {
  blitz:    {name:"Ani Baskın",    icon:"⚡", desc:"Saldırı gücünü %25 artırır, ama kaybedersen kayıplar daha ağır olur.", atkMult:1.25, lossMult:1.4},
  stealth:  {name:"Sinsi Sızma",   icon:"🥷", desc:"Daha düşük saldırı gücü ama kaybetsen de ekibin çok daha az risk alır.", atkMult:0.85, lossMult:0.5},
  siege:    {name:"Tam Kuşatma",   icon:"💣", desc:"En yüksek saldırı gücü, fakat ekstra mühimmat tüketir.", atkMult:1.5, lossMult:1.6, extraAmmoCost:15},
  balanced: {name:"Dengeli",       icon:"⚖️", desc:"Standart saldırı, ekstra bonus veya risk yok.", atkMult:1.0, lossMult:1.0}
};
const TACTICS_DEFENSE = {
  fortify:  {name:"Barikat Odaklı",  icon:"🧱", desc:"Barikatların hasar emmesini artırır, tuzak/nişancı bonusu azalır.", barricadeMult:1.35, trapMult:0.85, sniperMult:0.85, gozcuMult:0.85},
  ambush:   {name:"Tuzak Odaklı",    icon:"🪤", desc:"Tuzakların etkisini büyük ölçüde artırır.", barricadeMult:0.9, trapMult:1.5, sniperMult:1.0, gozcuMult:1.0},
  overwatch:{name:"Nişancı Odaklı",  icon:"🎯", desc:"Keskin nişancı ve gözcü kulesi etkisini artırır.", barricadeMult:0.9, trapMult:1.0, sniperMult:1.4, gozcuMult:1.4},
  balanced: {name:"Dengeli",         icon:"⚖️", desc:"Standart savunma, özel bonus yok.", barricadeMult:1.0, trapMult:1.0, sniperMult:1.0, gozcuMult:1.0}
};

function freshPlayer(name){
  return { name: name||"Sen", level:1, xp:0, attack:9, defense:7, repair:6, production:6, health:100, maxHealth:100 };
}
function freshState(username){
  return {
    version:4, username,
    day:1,
    resources:{water:50, food:55, ammo:20, electricity:10},
    floors:freshFloors(),
    survivors:[],
    player:freshPlayer(username),
    selectedFloor:0,
    tactics:{attack:"balanced", defense:"balanced"},
    quests:[],
    dayCounters:{upgrades:0, waterProduced:0, foodProduced:0, zombiesKilled:0, fortify:0, rescue:0, plant:0, watercollect:0, raid:0, watch:0, trap:0},
    lifetime:{daysSurvived:0, totalZombiesKilled:0, totalUpgrades:0, lastAmmoConsumed:5, totalRaidsWon:0},
    today:{blackout:false, hordeMultiplier:1, productionMult:1, illness:false, rescuedToday:false, raidedToday:false},
    lastEvent:null,
    lastLoginDate:null,
    loginStreak:0,
    lastSaveTime:Date.now(),
    settings:{sound:true},
    log:[]
  };
}

/* ---------------------------------------------------------------------
   3) KULLANICI YÖNETİMİ
   --------------------------------------------------------------------- */
function slugUser(name){ return encodeURIComponent(name.trim().toLowerCase()); }
function saveKeyFor(name){ return "lastBuilding_save_v2_"+slugUser(name); }

function getUsersList(){
  try{ const raw = localStorage.getItem(USERS_KEY); return raw?JSON.parse(raw):[]; }catch(e){ return []; }
}
function registerUser(name){
  const list = getUsersList();
  if(!list.some(u=>u.toLowerCase()===name.toLowerCase())){
    list.unshift(name);
    if(list.length>8) list.length=8;
    localStorage.setItem(USERS_KEY, JSON.stringify(list));
  }
  localStorage.setItem(LAST_USER_KEY, name);
}

function renderLoginUsers(){
  const wrap = document.getElementById("login-users");
  const list = getUsersList();
  wrap.innerHTML = "";
  list.forEach(name=>{
    const chip = document.createElement("div");
    chip.className = "user-chip";
    chip.textContent = "👤 "+name;
    chip.addEventListener("click", ()=>{ document.getElementById("username-input").value = name; startGameForUser(name); });
    wrap.appendChild(chip);
  });
}

function showLoginGate(){
  document.getElementById("app-main").classList.add("hidden");
  document.getElementById("login-gate").classList.remove("hidden");
  const lastUser = localStorage.getItem(LAST_USER_KEY) || "";
  document.getElementById("username-input").value = lastUser;
  renderLoginUsers();
}

function startGameForUser(name){
  name = (name||"").trim();
  if(name.length===0){ alert("Lütfen bir kullanıcı adı gir."); return; }
  if(name.length>18) name = name.slice(0,18);
  currentUsername = name;
  SAVE_KEY = saveKeyFor(name);
  registerUser(name);

  const loadResult = loadGame();
  const offlineInfo = !loadResult.isNew ? applyOfflineProgress() : null;
  const loginInfo = checkDailyLogin();

  document.getElementById("login-gate").classList.add("hidden");
  document.getElementById("app-main").classList.remove("hidden");
  document.getElementById("user-btn-name").textContent = currentUsername;

  if(!eventsBound){ bindEvents(); eventsBound = true; }
  drawerOpenFloor = null;
  renderAll();
  addLog(loadResult.isNew ? `Hoş geldin ${currentUsername}. Binaya hoş geldin, hayatta kalmaya çalış.` : `Tekrar hoş geldin, ${currentUsername}. Bina hâlâ ayakta.`, "");

  if(loginInfo){
    renderResources(true);
    showLoginModal(loginInfo, offlineInfo);
  } else if(offlineInfo && offlineInfo.minutes>=1){
    let msg = `Çevrimdışı geçen ${offlineInfo.minutes} dakikada kaynaklar biraz üretildi.`;
    if(offlineInfo.decay>0) msg += ` Bu süre zarfında barikatlar toplam ${offlineInfo.decay} HP zayıfladı — ihmal etme!`;
    addLog(msg, offlineInfo.decay>0?"warn":"good");
    renderResources(true);
    renderBuilding();
    renderLog();
  }

  gameOverActive = false;
  if(game.player.health<=0) triggerGameOver();
  saveGame();
}

/* ---------------------------------------------------------------------
   4) KAYDET / YÜKLE
   --------------------------------------------------------------------- */
function saveGame(){
  if(!game || !SAVE_KEY) return;
  try{
    game.lastSaveTime = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    flashSaveIcon();
  }catch(e){ console.warn("Kaydetme başarısız:", e); }
}

function loadGame(){
  let loaded = null;
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(raw) loaded = JSON.parse(raw);
  }catch(e){ console.warn("Kayıt okunamadı, yeni oyun başlatılıyor.", e); }

  if(!loaded){
    game = freshState(currentUsername);
    rollQuests();
    return {isNew:true};
  }
  const base = freshState(currentUsername);
  game = Object.assign(base, loaded);
  game.resources = Object.assign(base.resources, loaded.resources||{});
  delete game.resources.morale;
  game.today = Object.assign(base.today, loaded.today||{});
  game.dayCounters = Object.assign(base.dayCounters, loaded.dayCounters||{});
  game.lifetime = Object.assign(base.lifetime, loaded.lifetime||{});
  game.tactics = Object.assign({attack:"balanced", defense:"balanced"}, loaded.tactics||{});
  game.player = Object.assign(freshPlayer(currentUsername), loaded.player||{});
  if(typeof game.player.maxHealth!=="number") game.player.maxHealth = 100;
  if(typeof game.player.health!=="number") game.player.health = game.player.maxHealth;
  game.floors = migrateFloors(loaded.floors);
  if(!Array.isArray(game.survivors)) game.survivors = [];
  game.survivors.forEach(sv=>{
    if(typeof sv.level!=="number") sv.level=1;
    if(typeof sv.xp!=="number") sv.xp=0;
    if(typeof sv.maxHealth!=="number") sv.maxHealth=32;
    if(typeof sv.health!=="number") sv.health=sv.maxHealth;
  });
  if(!Array.isArray(game.quests) || game.quests.length===0) rollQuests();
  if(!Array.isArray(game.log)) game.log = [];
  soundOn = game.settings && game.settings.sound !== undefined ? game.settings.sound : true;
  return {isNew:false};
}

function resetGame(){
  if(!confirm(`"${currentUsername}" kullanıcısının tüm ilerlemesi silinecek. Emin misin?`)) return;
  localStorage.removeItem(SAVE_KEY);
  game = freshState(currentUsername);
  rollQuests();
  drawerOpenFloor = null;
  renderAll();
  addLog("Oyun sıfırlandı. Yeni bir hayatta kalma hikâyesi başlıyor.", "warn");
  saveGame();
}

/* ---------------------------------------------------------------------
   5) YARDIMCI FONKSİYONLAR
   --------------------------------------------------------------------- */
function clamp(n,min,max){ return Math.max(min,Math.min(max,n)); }
function fmt(n){ return Math.round(n).toLocaleString("tr-TR"); }
function canAfford(cost){ return Object.keys(cost).every(k => (game.resources[k]||0) >= cost[k]); }
function payCost(cost){ Object.keys(cost).forEach(k=> game.resources[k] -= cost[k]); }
function upgradeCost(key, level){
  const def = UPGRADE_DEFS[key];
  const scaled = {};
  Object.keys(def.baseCost).forEach(res=>{ scaled[res] = Math.round(def.baseCost[res] * Math.pow(1.35, level)); });
  return scaled;
}
function totalUpgLevel(key){ return game.floors.reduce((sum,f)=>sum+f.upg[key],0); }
function addLog(msg, cls){
  game.log.push({msg, cls:cls||"", t:Date.now()});
  if(game.log.length > MAX_LOG_LINES) game.log.shift();
}
function dailyFoodConsumption(){ return 6 + game.survivors.length*5; }
function dailyWaterConsumption(){ return 7 + game.survivors.length*4 + totalUpgLevel("bitkiYetistirme")*1.6; }
function allCombatants(){ return [game.player, ...game.survivors]; }

/* --- SAĞLIK SİSTEMİ: moral kaldırıldı, ekip artık toplam sağlık ile takip edilir --- */
function teamHealthTotals(){
  let cur=0, max=0;
  allCombatants().forEach(e=>{ cur += Math.max(0, e.health||0); max += e.maxHealth||1; });
  return {cur:Math.round(cur), max:Math.round(max)};
}
function healTeam(amount){
  if(amount<=0) return;
  allCombatants().forEach(e=>{ e.health = Math.min(e.maxHealth, (e.health||0) + amount); });
}
// Toplam hasarı ekibe rastgele dağıtır; sağlığı 0'a düşen hayatta kalanlar kaybedilir.
// Oyuncunun (kaptan) sağlığı 0'a düşerse oyun biter — bu kontrol burada merkezi olarak yapılır,
// böylece damageTeam() çağrılan HER yerde (savaş, baskın, hastalık, başarısız keşif) otomatik işler.
function damageTeam(totalDamage){
  let remaining = totalDamage;
  const deaths = [];
  let guard = 0;
  while(remaining > 0.5 && guard < 400){
    guard++;
    const alive = allCombatants().filter(e=>(e.health||0) > 0);
    if(alive.length===0) break;
    const target = alive[Math.floor(Math.random()*alive.length)];
    const chunk = Math.min(remaining, Math.max(1.5, totalDamage/6));
    target.health = Math.max(0, (target.health||0) - chunk);
    remaining -= chunk;
    if(target.health<=0 && target!==game.player) deaths.push(target.name);
  }
  if(deaths.length>0) game.survivors = game.survivors.filter(sv=>sv.health>0);
  if((game.player.health||0)<=0 && !gameOverActive){ triggerGameOver(); }
  return deaths;
}

// Görev/giriş ödülü gibi genel kaynak ödüllerini uygular. 'health' anahtarı özel olarak
// ekip sağlığına iyileştirme olarak uygulanır (artık ayrı bir "moral" havuzu yok).
function applyRewardObject(rewardObj){
  Object.keys(rewardObj).forEach(k=>{
    if(k==="health"){ healTeam(rewardObj[k]); }
    else { game.resources[k] = (game.resources[k]||0) + rewardObj[k]; }
  });
}

/* ---------------------------------------------------------------------
   6) SES EFEKTLERİ
   --------------------------------------------------------------------- */
function ensureAudio(){
  if(!audioCtx){ try{ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ audioCtx=null; } }
  return audioCtx;
}
function beep(freq, dur, type, vol){
  if(!soundOn) return;
  const ctx = ensureAudio();
  if(!ctx) return;
  try{
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type||"sine"; osc.frequency.value = freq; gain.gain.value = vol!==undefined?vol:0.06;
    osc.connect(gain); gain.connect(ctx.destination); osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur + 0.02);
  }catch(e){}
}
const SND = {
  click:()=>beep(320,0.08,"square",0.04),
  upgrade:()=>{beep(440,0.09,"triangle",0.05); setTimeout(()=>beep(660,0.12,"triangle",0.05),80);},
  error:()=>beep(140,0.15,"sawtooth",0.05),
  rescue:()=>{beep(500,0.1,"sine",0.05); setTimeout(()=>beep(760,0.18,"sine",0.05),100);},
  day:()=>{beep(200,0.2,"sawtooth",0.05); setTimeout(()=>beep(120,0.35,"sawtooth",0.06),150);},
  danger:()=>beep(90,0.3,"square",0.07),
  quest:()=>{beep(600,0.08,"sine",0.05); setTimeout(()=>beep(900,0.15,"sine",0.05),90);},
  levelup:()=>{beep(500,0.08,"sine",0.05); setTimeout(()=>beep(750,0.08,"sine",0.05),90); setTimeout(()=>beep(1000,0.14,"sine",0.06),180);},
  raidWin:()=>{beep(420,0.1,"triangle",0.06); setTimeout(()=>beep(700,0.16,"triangle",0.06),110);},
  raidLose:()=>{beep(180,0.28,"sawtooth",0.06);}
};

/* ---------------------------------------------------------------------
   7) ÜRETİM / TÜKETİM / GELİŞTİRME
   --------------------------------------------------------------------- */
function computeProduction(){
  const survivorProd = allCombatants().reduce((s,e)=>s+e.production*statMultiplier(e.level||1),0);
  const mult = game.today.productionMult || 1;
  // Çatıdaki bitki yetiştirme daha verimlidir (roof bonus). Yiyeceğin tek kaynağı bitki yetiştirmedir.
  const roofPlantLevel = game.floors[ROOF_INDEX].upg.bitkiYetistirme;
  const otherPlantLevel = totalUpgLevel("bitkiYetistirme") - roofPlantLevel;

  // Su ve yiyecek üretimi dengelenmiştir: su biraz daha yüksek baz üretime sahiptir,
  // yiyecek ise tamamen bitki yetiştirmeye bağlıdır (daha yavaş, dengeli birikim).
  const food = (5 + roofPlantLevel*5.5 + otherPlantLevel*2.8 + survivorProd*0.28) * mult;
  const water = (6 + totalUpgLevel("yagmurSuyuToplama")*7 + survivorProd*0.3) * mult;
  const ammo = (1 + totalUpgLevel("atolye")*3);
  const electricity = (2 + totalUpgLevel("jenerator")*6) * mult;
  return {food,water,ammo,electricity};
}

function doUpgrade(floorIndex, key){
  const floor = game.floors[floorIndex];
  const def = UPGRADE_DEFS[key];
  if(def.roofOnly && floorIndex!==ROOF_INDEX){ SND.error(); return; }
  const level = floor.upg[key];
  if(level >= def.max){ SND.error(); return; }
  const cost = upgradeCost(key, level);
  if(!canAfford(cost)){ SND.error(); flashPanelError(); return; }
  payCost(cost);
  floor.upg[key] = level+1;
  if(key==="barikat"){ floor.maxHp += 25; floor.hp += 25; game.dayCounters.fortify += 1; }
  if(key==="bitkiYetistirme"){ game.dayCounters.plant += 1; }
  if(key==="yagmurSuyuToplama"){ game.dayCounters.watercollect += 1; }
  if(key==="gozcuKulesi"){ game.dayCounters.watch += 1; }
  if(key==="tuzak"){ game.dayCounters.trap += 1; }
  game.dayCounters.upgrades += 1;
  game.lifetime.totalUpgrades += 1;
  addLog(`${floor.name}: ${def.name} seviye ${level+1}'e yükseltildi.`, "good");
  SND.upgrade();
  checkQuests();
  renderResources(true);
  renderBuilding();
  renderQuests();
  renderStatusbar();
  saveGame();
}

/* ---------------------------------------------------------------------
   8) HAYATTA KALAN SİSTEMİ
   --------------------------------------------------------------------- */
function pickRarity(){
  const total = Object.values(RARITY_DEFS).reduce((s,r)=>s+r.weight,0);
  let roll = Math.random()*total;
  for(const [name,def] of Object.entries(RARITY_DEFS)){ if(roll < def.weight) return name; roll -= def.weight; }
  return "Normal";
}
function createSurvivor(){
  const rarity = pickRarity();
  const mult = RARITY_DEFS[rarity].mult;
  const name = SURVIVOR_NAME_POOL[Math.floor(Math.random()*SURVIVOR_NAME_POOL.length)];
  const rollStat = ()=> Math.round((3+Math.random()*6)*mult);
  const maxHealth = Math.round((28+Math.random()*10)*mult);
  return { id:"sv_"+Date.now()+"_"+Math.floor(Math.random()*10000), name, rarity, level:1, xp:0,
    attack:rollStat(), defense:rollStat(), repair:rollStat(), production:rollStat(),
    health:maxHealth, maxHealth };
}
const RESCUE_COST = {food:22, water:16};
function tryRescue(){
  if(game.today.rescuedToday){ SND.error(); return; }
  if(!canAfford(RESCUE_COST)){ SND.error(); flashPanelError(); return; }
  payCost(RESCUE_COST);
  game.today.rescuedToday = true;
  const successChance = clamp(0.85 - game.day*0.01, 0.55, 0.85);
  if(Math.random() < successChance){
    const sv = createSurvivor();
    game.survivors.push(sv);
    game.dayCounters.rescue += 1;
    addLog(`Keşif ekibi ${sv.name} adlı bir hayatta kalanla geri döndü! (${sv.rarity}) Saldırı gücünüz arttı, ancak yiyecek/su tüketimi de yükseldi.`, "good");
    SND.rescue();
  } else {
    damageTeam(3);
    addLog("Keşif başarısız oldu. Ekip elleri boş, biraz yaralı döndü.", "warn");
    SND.error();
  }
  checkQuests();
  renderAll();
  saveGame();
}
function survivorTotals(){
  return allCombatants().reduce((acc,e)=>{
    const m = statMultiplier(e.level||1);
    acc.attack+=e.attack*m; acc.defense+=e.defense*m; acc.repair+=e.repair*m;
    acc.production+=e.production*m; return acc;
  },{attack:0,defense:0,repair:0,production:0});
}

/* ---------------------------------------------------------------------
   9) GÖREV SİSTEMİ
   --------------------------------------------------------------------- */
function rollQuests(){
  const pool = [...QUEST_POOL];
  const picked = [];
  while(picked.length < 3 && pool.length>0){
    const idx = Math.floor(Math.random()*pool.length);
    picked.push(Object.assign({},pool[idx], {progress:0, done:false, claimed:false}));
    pool.splice(idx,1);
  }
  game.quests = picked;
}
function questProgressValue(q){ return game.dayCounters[q.type] || 0; }
function checkQuests(){
  game.quests.forEach(q=>{
    if(q.claimed) return;
    const val = questProgressValue(q);
    q.progress = val;
    if(!q.done && val >= q.target){
      q.done = true;
      applyRewardObject(q.reward);
      q.claimed = true;
      addLog(`Görev tamamlandı: "${q.desc}" — ödül alındı.`, "good");
      SND.quest();
    }
  });
  renderQuests();
}

/* ---------------------------------------------------------------------
   10) ZOMBİ SAVAŞ SİSTEMİ
   --------------------------------------------------------------------- */
function generateHorde(day){
  const growth = 1 + day*0.06;
  const baseCount = Math.round(6 + day*1.5 + (Math.random()*4-2));
  const count = Math.max(3, Math.round(baseCount * (game.today.hordeMultiplier||1)));
  const available = Object.entries(ZOMBIE_DEFS).filter(([k,d])=> !d.boss && day>=d.unlockDay);
  const weightSum = available.reduce((s,[,d])=>s+d.weight,0);
  const group = [];
  available.forEach(([key,def])=>{
    const c = Math.round(count * (def.weight/weightSum));
    if(c>0) group.push({key, count:c, hp:def.hp*growth, atk:def.atk*growth, def});
  });
  if(day % 7 === 0){
    const bd = ZOMBIE_DEFS.giant;
    group.push({key:"giant", count:1, hp:bd.hp*growth, atk:bd.atk*growth, def:bd});
  }
  return group;
}

// Öldürülen zombi sayısına göre oyuncu + tüm hayatta kalanlara XP dağıtır, seviye atlayanları döndürür.
function distributeCombatXP(zombiesKilled){
  if(zombiesKilled<=0) return [];
  const xpGain = Math.max(1, Math.round(zombiesKilled*1.4));
  const leveledUp = [];
  allCombatants().forEach(e=>{ if(gainXP(e, xpGain)) leveledUp.push(e.name); });
  return leveledUp;
}

function resolveCombat(){
  const day = game.day;
  const horde = generateHorde(day);
  const totalZombieCount = horde.reduce((s,g)=>s+g.count,0);
  const defTactic = TACTICS_DEFENSE[game.tactics.defense] || TACTICS_DEFENSE.balanced;

  const sv = survivorTotals();
  const blackoutPenalty = game.today.blackout ? 0.6 : 1;
  // Gözcü kulesi, keskin nişancı, tuzak ve barikat seviyeleri + seçilen savunma taktiği burada birleşiyor.
  const attackTotal = (sv.attack + totalUpgLevel("keskinNisanci")*5*defTactic.sniperMult) * blackoutPenalty;
  const trapTotal = totalUpgLevel("tuzak")*4*defTactic.trapMult;
  const defenseTotal = (sv.defense + totalUpgLevel("gozcuKulesi")*5*defTactic.gozcuMult + game.resources.electricity*0.05) * blackoutPenalty;

  const ammoAvailable = game.resources.ammo;
  const ammoNeeded = attackTotal * 0.5;
  const ammoRatio = ammoNeeded>0 ? clamp(ammoAvailable/ammoNeeded, 0, 1) : 1;
  const effectiveAttack = attackTotal*ammoRatio;
  const ammoConsumed = Math.min(ammoAvailable, ammoNeeded);
  game.resources.ammo = Math.max(0, game.resources.ammo - ammoConsumed);
  game.lifetime.lastAmmoConsumed = Math.max(3, Math.round(ammoConsumed));

  const killCapacityPower = effectiveAttack + trapTotal*1.2;

  let totalZombieHpCost = 0, totalZombieAtk = 0;
  horde.forEach(g=>{
    let hpCost = g.hp;
    if(g.def.armor) hpCost += g.def.armor*3;
    totalZombieHpCost += hpCost * g.count;
    totalZombieAtk += g.atk * g.count;
  });
  const avgZombieCost = totalZombieCount>0 ? totalZombieHpCost/totalZombieCount : 1;
  const avgZombieAtk = totalZombieCount>0 ? totalZombieAtk/totalZombieCount : 0;

  const zombiesKilled = Math.min(totalZombieCount, Math.floor((killCapacityPower*8) / avgZombieCost));
  const zombiesRemaining = Math.max(0, totalZombieCount - zombiesKilled);

  const ammoFromKills = Math.round(zombiesKilled * (0.8+Math.random()*0.8));
  game.resources.ammo += ammoFromKills;

  const rawIncoming = zombiesRemaining * avgZombieAtk;
  const mitigated = Math.max(0, rawIncoming - defenseTotal*1.4);

  // Barikat odaklı taktik, katlara ulaşan hasarı (barricadeMult oranında) küçültür.
  let overflow = mitigated / defTactic.barricadeMult;
  const breachedFloors = [];
  for(let i=game.floors.length-1; i>=0 && overflow>0.01; i--){
    const floor = game.floors[i];
    if(floor.hp<=0){ overflow*=0.85; continue; }
    const absorb = Math.min(floor.hp, overflow);
    floor.hp -= absorb; overflow -= absorb;
    if(floor.hp<=0){ floor.hp = 0; breachedFloors.push(floor.name); overflow *= 0.5; }
  }

  let healthDamage = zombiesRemaining>0 ? Math.min(15, 1+Math.round(zombiesRemaining*0.4)) : 0;
  let lootLost = null;

  if(overflow>5){
    healthDamage += 14;
    const resKeys = ["food","water","ammo"];
    const rk = resKeys[Math.floor(Math.random()*resKeys.length)];
    const lost = Math.floor(game.resources[rk]*0.2);
    game.resources[rk] = Math.max(0, game.resources[rk]-lost);
    lootLost = {res:rk, amount:lost};
  }

  const deaths = damageTeam(healthDamage);
  game.dayCounters.zombiesKilled += zombiesKilled;
  game.lifetime.totalZombiesKilled += zombiesKilled;

  const levelUps = distributeCombatXP(zombiesKilled);
  if(levelUps.length>0) SND.levelup();

  return { totalZombieCount, zombiesKilled, zombiesRemaining, ammoFromKills,
    breachedFloors, healthDamage, lootLost, deaths, levelUps };
}

/* ---------------------------------------------------------------------
   11) TAMİR SİSTEMİ
   --------------------------------------------------------------------- */
function autoRepair(){
  const sv = survivorTotals();
  const repairPower = sv.repair + totalUpgLevel("atolye")*3;
  if(repairPower<=0) return 0;
  let remaining = repairPower*3;
  let totalRepaired = 0;
  for(const floor of game.floors){
    if(remaining<=0) break;
    const missing = floor.maxHp - floor.hp;
    if(missing<=0) continue;
    const heal = Math.min(missing, remaining);
    floor.hp += heal; remaining -= heal; totalRepaired += heal;
  }
  return Math.round(totalRepaired);
}

/* --- ARKADAŞ BİNA KODU (aynı cihazda olmayan arkadaşlarla baskın için anlık görüntü kodu) --- */
function getFriendCodes(){
  try{ const raw = localStorage.getItem(FRIEND_CODES_KEY); return raw?JSON.parse(raw):[]; }catch(e){ return []; }
}
function saveFriendCodes(list){
  try{ localStorage.setItem(FRIEND_CODES_KEY, JSON.stringify(list.slice(0,6))); }catch(e){}
}
function structureDefenseOf(floors){
  return (floors||[]).reduce((s,f)=>{
    const u = f.upg||{};
    return s + (u.gozcuKulesi||0)*3 + (u.tuzak||0)*2.5 + (u.keskinNisanci||0)*2 + (u.barikat||0)*1.5;
  },0);
}
function buildFriendSnapshot(){
  const totalHp = game.floors.reduce((s,f)=>s+f.hp,0);
  const totalMax = game.floors.reduce((s,f)=>s+f.maxHp,0);
  return {
    n: currentUsername,
    d: game.day,
    bp: totalMax>0?Math.round(totalHp/totalMax*100):50,
    sd: Math.round(structureDefenseOf(game.floors)),
    sp: Math.round(survivorTotals().defense),
    am: Math.round(game.resources.ammo),
    dt: game.tactics.defense,
    t: Date.now()
  };
}
function exportFriendCode(){ return btoa(encodeURIComponent(JSON.stringify(buildFriendSnapshot()))); }
function importFriendCode(code){
  try{
    const snap = JSON.parse(decodeURIComponent(atob(code.trim())));
    if(!snap || !snap.n) return null;
    if(snap.n.toLowerCase()===currentUsername.toLowerCase()) return "self";
    const list = getFriendCodes().filter(f=>f.n.toLowerCase()!==snap.n.toLowerCase());
    list.unshift(snap);
    saveFriendCodes(list);
    return snap;
  }catch(e){ return null; }
}

/* ---------------------------------------------------------------------
   12) DİĞER BİNALARA BASKIN (RAID) SİSTEMİ
   Not: Bu tek dosyalık oyun bir sunucuya bağlı değildir; "gerçek oyuncu" hedefler
   bu tarayıcı/cihazdaki diğer kayıtlı profillerdir ya da arkadaş kodu ile eklenen
   anlık görüntülerdir. Yeterli hedef yoksa simüle (🤖) rakip binalar otomatik oluşturulur.
   --------------------------------------------------------------------- */
function getRaidTargets(){
  const list = getUsersList().filter(u=>u.toLowerCase()!==currentUsername.toLowerCase());
  const targets = [];
  list.forEach(name=>{
    try{
      const raw = localStorage.getItem(saveKeyFor(name));
      if(!raw) return;
      const data = JSON.parse(raw);
      const totalHp = (data.floors||[]).reduce((s,f)=>s+f.hp,0);
      const totalMax = (data.floors||[]).reduce((s,f)=>s+f.maxHp,0);
      const barricadePct = totalMax>0?Math.round(totalHp/totalMax*100):50;
      const survivorsPower = ((data.survivors||[]).reduce((s,sv)=>s+(sv.defense||0),0)) + ((data.player&&data.player.defense)||8);
      const structureDefense = structureDefenseOf(data.floors);
      const theirDefTactic = TACTICS_DEFENSE[(data.tactics&&data.tactics.defense)] || TACTICS_DEFENSE.balanced;
      const defensePower = (barricadePct*0.6 + survivorsPower + structureDefense) * theirDefTactic.barricadeMult;
      targets.push({name, isReal:true, isFriend:false, day:data.day||1, barricadePct, defensePower, ammo:(data.resources&&data.resources.ammo)||0});
    }catch(e){ /* okunamayan kayıt atlanır */ }
  });
  getFriendCodes().forEach(f=>{
    if(f.n.toLowerCase()===currentUsername.toLowerCase()) return;
    if(targets.some(t=>t.name.toLowerCase()===f.n.toLowerCase())) return;
    const theirDefTactic = TACTICS_DEFENSE[f.dt] || TACTICS_DEFENSE.balanced;
    const defensePower = ((f.bp||50)*0.6 + (f.sp||8) + (f.sd||0)) * theirDefTactic.barricadeMult;
    targets.push({name:f.n, isReal:false, isFriend:true, day:f.d||1, barricadePct:f.bp||50, defensePower, ammo:f.am||10});
  });
  while(targets.length<3){
    const name = RAID_NPC_NAMES[Math.floor(Math.random()*RAID_NPC_NAMES.length)]+" #"+Math.floor(10+Math.random()*89);
    if(targets.some(t=>t.name===name)) continue;
    const day = Math.max(1, game.day + Math.round(Math.random()*6-3));
    const bp = clamp(Math.round(40+day*3+(Math.random()*20-10)),20,95);
    targets.push({ name, isReal:false, isFriend:false, day, barricadePct:bp,
      defensePower: Math.round(bp*0.6 + 10+day*3+Math.random()*10 + day*2),
      ammo: Math.round(10+day*2) });
  }
  return targets.slice(0,5);
}

function attackTarget(target){
  if(game.today.raidedToday){ SND.error(); return; }
  const atkTactic = TACTICS_ATTACK[game.tactics.attack] || TACTICS_ATTACK.balanced;
  if(atkTactic.extraAmmoCost && !canAfford({ammo:atkTactic.extraAmmoCost})){ SND.error(); flashPanelError(); return; }
  if(atkTactic.extraAmmoCost) payCost({ammo:atkTactic.extraAmmoCost});
  game.today.raidedToday = true;

  const sv = survivorTotals();
  const headcount = allCombatants().length;
  const headcountFactor = 1 + headcount*0.05; // ekip üye sayısı saldırıyı güçlendirir
  const ammoFactor = clamp(0.7 + game.resources.ammo/80, 0.7, 1.6); // mühimmat miktarı saldırıyı güçlendirir
  const myPower = (sv.attack + totalUpgLevel("keskinNisanci")*4) * atkTactic.atkMult * headcountFactor * ammoFactor * (0.85+Math.random()*0.3);
  const defPower = target.defensePower * (0.85+Math.random()*0.3);
  const win = myPower > defPower;
  let resultText, cls;

  if(win){
    const loot = Math.round(12 + Math.random()*20 + target.day*1.5);
    game.resources.ammo += loot;
    game.lifetime.totalRaidsWon += 1;
    resultText = `${target.name} adlı binaya "${atkTactic.name}" taktiğiyle baskın düzenlendi ve KAZANILDI! +${loot} mühimmat ele geçirildi.`;
    cls = "good";
    if(target.isReal){
      try{
        const key = saveKeyFor(target.name);
        const raw = localStorage.getItem(key);
        if(raw){
          const data = JSON.parse(raw);
          if(Array.isArray(data.floors) && data.floors.length>0){
            const idx = Math.floor(Math.random()*data.floors.length);
            data.floors[idx].hp = Math.max(0, Math.round(data.floors[idx].hp*0.6));
          }
          if(data.resources) data.resources.ammo = Math.max(0, Math.round((data.resources.ammo||0)*0.7));
          data.log = Array.isArray(data.log) ? data.log : [];
          data.log.push({msg:`Binanız "${currentUsername}" tarafından baskına uğradı! Bir kat zarar gördü ve mühimmatınızın bir kısmı çalındı.`, cls:"danger", t:Date.now()});
          if(data.log.length>MAX_LOG_LINES) data.log.shift();
          localStorage.setItem(key, JSON.stringify(data));
        }
      }catch(e){ /* hedefin kaydı güncellenemedi, sorun değil */ }
    }
    // Zafer bile risksiz değildir; kayıp riski taktiğin lossMult'una göre ölçeklenir.
    if(Math.random() < 0.15*atkTactic.lossMult) damageTeam(6*atkTactic.lossMult);
    distributeCombatXP2(6);
    SND.raidWin();
  } else {
    damageTeam(10*atkTactic.lossMult);
    distributeCombatXP2(3);
    resultText = `${target.name} adlı binaya "${atkTactic.name}" taktiğiyle yapılan baskın BAŞARISIZ oldu. Ekip geri çekildi. Kaptan (sen) deneyim kazanıp kaçmayı başardın.`;
    cls = "danger";
    SND.raidLose();
  }
  game.dayCounters.raid += 1;
  addLog(`[Baskın] ${resultText}`, cls);
  checkQuests();
  renderAll();
  saveGame();
}
// Baskın için sabit XP dağıtımı (zombi öldürme XP'sinden ayrı, doğrudan miktar verir).
function distributeCombatXP2(amount){
  const leveled = [];
  allCombatants().forEach(e=>{ if(gainXP(e, amount)) leveled.push(e.name); });
  if(leveled.length>0){ SND.levelup(); addLog(`⭐ Seviye atladı: ${leveled.join(", ")}`, "good"); }
}

/* ---------------------------------------------------------------------
   13) GÜN SONU AKIŞI
   --------------------------------------------------------------------- */
function endDay(){
  if(gameOverActive) return;
  game.today = {blackout:false, hordeMultiplier:1, productionMult:1, illness:false, rescuedToday:false, raidedToday:false};
  const summary = {day:game.day, eventText:null, eventIcon:"📋"};

  if(Math.random()<0.55){
    const ev = EVENT_POOL[Math.floor(Math.random()*EVENT_POOL.length)];
    const text = ev.apply(game);
    summary.eventText = text; summary.eventIcon = ev.icon;
    game.lastEvent = {icon:ev.icon, name:ev.name, text};
    addLog(`[Olay] ${ev.name}: ${text}`, "warn");
  } else { game.lastEvent = null; }

  const prod = computeProduction();
  const foodCons = dailyFoodConsumption();
  const waterCons = dailyWaterConsumption();

  const netFoodRaw = game.resources.food + prod.food - foodCons;
  const netWaterRaw = game.resources.water + prod.water - waterCons;
  let starved = false, dehydrated = false;
  game.resources.food = Math.max(0, netFoodRaw);
  game.resources.water = Math.max(0, netWaterRaw);
  if(netFoodRaw<0) starved = true;
  if(netWaterRaw<0) dehydrated = true;
  game.resources.ammo += prod.ammo;
  game.resources.electricity += prod.electricity;

  game.dayCounters.waterProduced += prod.water;
  game.dayCounters.foodProduced += prod.food;
  summary.production = prod;
  summary.consumption = {food:foodCons, water:waterCons};

  const repaired = autoRepair();
  summary.repaired = repaired;

  const combat = resolveCombat();
  summary.combat = combat;

  // Sağlık Odası ekibi iyileştirir; açlık/susuzluk ise doğrudan ekip sağlığına hasar verir.
  const healBonus = totalUpgLevel("saglikOdasi")*2;
  if(healBonus>0) healTeam(healBonus);
  let starveDamage = 0;
  if(starved) starveDamage += 10;
  if(dehydrated) starveDamage += 10;
  const starveDeaths = starveDamage>0 ? damageTeam(starveDamage) : [];
  summary.starved = starved; summary.dehydrated = dehydrated; summary.starveDeaths = starveDeaths;

  checkQuests();

  addLog(`— GÜN ${game.day} SONU —`, "day-mark");
  addLog(`Üretim: +${fmt(prod.food)} yiyecek, +${fmt(prod.water)} su, +${fmt(prod.ammo)} mühimmat, +${fmt(prod.electricity)} elektrik. Tüketim: -${fmt(foodCons)} yiyecek, -${fmt(waterCons)} su.`, "");
  if(starved) addLog("Yiyecek stoğu tükendi! Ekip açlıktan sağlık kaybetti.", "danger");
  if(dehydrated) addLog("Su stoğu tükendi! Ekip susuzluktan sağlık kaybetti.", "danger");
  if(starveDeaths.length>0) addLog(`Açlık/susuzluktan kaybedilenler: ${starveDeaths.join(", ")}`, "danger");
  if(repaired>0) addLog(`Tamir ekipleri barikatlara ${fmt(repaired)} HP onardı.`, "good");
  addLog(`Saldırı: ${combat.totalZombieCount} zombi geldi, ${combat.zombiesKilled} öldürüldü (+${combat.ammoFromKills} mühimmat), ${combat.zombiesRemaining} binaya ulaştı.`, combat.zombiesRemaining>0?"danger":"good");
  if(combat.breachedFloors.length>0) addLog(`Barikat çöktü: ${combat.breachedFloors.join(", ")}!`, "danger");
  if(combat.lootLost) addLog(`Zombiler ${combat.lootLost.amount} ${RESOURCE_META[combat.lootLost.res].label} çaldı.`, "danger");
  if(combat.deaths && combat.deaths.length>0) addLog(`Saldırıda kaybedilenler: ${combat.deaths.join(", ")}`, "danger");
  if(combat.healthDamage>0) addLog(`Ekip sağlığı ${fmt(combat.healthDamage)} puan azaldı.`, "warn");
  if(combat.levelUps.length>0) addLog(`⭐ Seviye atladı: ${combat.levelUps.join(", ")}`, "good");

  if(combat.zombiesRemaining>2) SND.danger(); else SND.day();

  game.lifetime.daysSurvived += 1;
  game.day += 1;
  game.dayCounters = {upgrades:0, waterProduced:0, foodProduced:0, zombiesKilled:0, fortify:0, rescue:0, plant:0, watercollect:0, raid:0, watch:0, trap:0};
  rollQuests();

  saveGame();
  playDayTransition(game.day);
  showDaySummary(summary);
  renderAll();

  if(game.player.health<=0 && !gameOverActive) triggerGameOver();
}

function triggerGameOver(){
  gameOverActive = true;
  document.getElementById("gameover-days").textContent = game.lifetime.daysSurvived;
  document.getElementById("modal-gameover").classList.remove("hidden");
  addLog("Kaptanın sağlığı tükendi. Bina savunmasız kaldı. OYUN BİTTİ.", "danger");
  saveGame();
}

/* ---------------------------------------------------------------------
   14) ÇEVRİMDIŞI İLERLEME + BARİKAT ÇÜRÜMESİ + GÜNLÜK GİRİŞ
   --------------------------------------------------------------------- */
function applyBarricadeDecay(hoursElapsed){
  if(hoursElapsed < 6) return 0;
  const decayHours = hoursElapsed - 6;
  const decayRatePerHour = 0.006;
  let totalDecay = 0;
  game.floors.forEach(f=>{
    const minHp = f.maxHp*0.15;
    const dmg = f.maxHp*decayRatePerHour*decayHours;
    const before = f.hp;
    f.hp = Math.max(minHp, f.hp - dmg);
    totalDecay += before - f.hp;
  });
  return Math.round(totalDecay);
}

function applyOfflineProgress(){
  const now = Date.now();
  const elapsedMs = now - (game.lastSaveTime||now);
  const elapsedMinutes = elapsedMs/60000;
  if(elapsedMinutes < 1) return null;

  const cappedMinutes = Math.min(elapsedMinutes, 12*60);
  const prod = computeProduction();
  const fractionOfDay = cappedMinutes/180;
  const factor = Math.min(1, fractionOfDay);

  game.resources.food += prod.food*factor;
  game.resources.water += prod.water*factor;
  game.resources.ammo += prod.ammo*factor;
  game.resources.electricity += prod.electricity*factor;

  const decay = applyBarricadeDecay(elapsedMinutes/60);
  return {minutes:Math.round(cappedMinutes), decay};
}

function checkDailyLogin(){
  const todayStr = new Date().toDateString();
  if(game.lastLoginDate === todayStr) return null;
  const wasYesterday = (()=>{
    if(!game.lastLoginDate) return false;
    const prev = new Date(game.lastLoginDate);
    const diffDays = Math.round((new Date(todayStr)-prev)/86400000);
    return diffDays===1;
  })();
  game.loginStreak = wasYesterday ? (game.loginStreak+1) : 1;
  game.lastLoginDate = todayStr;
  const streak = clamp(game.loginStreak,1,7);
  const reward = { food:18+streak*4, water:15+streak*4, ammo:10+streak*3, health:8 };
  applyRewardObject(reward);
  return {streak:game.loginStreak, reward};
}

/* ---------------------------------------------------------------------
   15) DURUM / SKOR HESABI
   --------------------------------------------------------------------- */
function computeStatus(){
  const totalHp = game.floors.reduce((s,f)=>s+f.hp,0);
  const totalMax = game.floors.reduce((s,f)=>s+f.maxHp,0);
  const barricadePct = totalMax>0?Math.round(totalHp/totalMax*100):100;
  const foodCons = dailyFoodConsumption();
  const waterCons = dailyWaterConsumption();
  const ammoCons = game.lifetime.lastAmmoConsumed || 5;
  const daysFood = foodCons>0?Math.floor(game.resources.food/foodCons):99;
  const daysWater = waterCons>0?Math.floor(game.resources.water/waterCons):99;
  const daysAmmo = ammoCons>0?Math.floor(game.resources.ammo/ammoCons):99;
  const daysLeft = Math.min(daysFood,daysWater,daysAmmo);
  const daysSurvived = game.lifetime.daysSurvived;
  const th = teamHealthTotals();
  // Skor tam olarak 4 parametreyle orantılıdır: öldürülen zombi, barikat gücü, kaynak yetme süresi, hayatta kalınan gün.
  const score = Math.round(
    game.lifetime.totalZombiesKilled * 8 +
    barricadePct * 3 +
    daysLeft * 5 +
    daysSurvived * 20
  );
  return {barricadePct, daysFood, daysWater, daysAmmo, daysLeft, daysSurvived, score, teamHealthCur:th.cur, teamHealthMax:th.max};
}

/* ---------------------------------------------------------------------
   16) RENDER FONKSİYONLARI
   --------------------------------------------------------------------- */
let prevResourceValues = {};

function renderResources(animate){
  const wrap = document.getElementById("resources");
  wrap.innerHTML = "";
  RESOURCE_KEYS.forEach(key=>{
    const meta = RESOURCE_META[key];
    const val = Math.round(game.resources[key]);
    const prev = prevResourceValues[key];
    const chip = document.createElement("div");
    chip.className = "res-chip";
    const changed = animate && prev!==undefined && prev!==val;
    const cls = changed ? (val>prev?"bump":"drop") : "";
    chip.innerHTML = `
      <div class="res-flash ${changed?'play':''}"></div>
      <span class="ico">${meta.ico}</span>
      <div><div class="val ${cls}">${fmt(val)}</div><div class="lbl">${meta.label}</div></div>`;
    wrap.appendChild(chip);
    prevResourceValues[key] = val;
  });
  document.getElementById("day-counter").textContent = game.day;
}

function renderStatusbar(){
  const st = computeStatus();
  const bar = document.getElementById("statusbar");
  const daysCls = st.daysLeft<=2 ? "danger" : st.daysLeft<=5 ? "warn" : "good";
  const barCls = st.barricadePct<=30 ? "danger" : st.barricadePct<=60 ? "warn" : "good";
  const healthPct = st.teamHealthMax>0 ? Math.round(st.teamHealthCur/st.teamHealthMax*100) : 100;
  const healthCls = healthPct<=30 ? "danger" : healthPct<=60 ? "warn" : "good";
  bar.innerHTML = `
    <div class="status-chip score-chip" title="Skor = 8×Öldürülen Zombi + 3×Barikat Gücü + 5×Kaynak Yetme Süresi + 20×Hayatta Kalınan Gün">
      <span class="s-ico">🏆</span><span class="s-val">${fmt(st.score)}</span>
    </div>
    <div class="status-chip ${healthCls}" title="Ekibin toplam sağlığı (kaptan + tüm hayatta kalanlar)"><span class="s-ico">❤️</span><span class="s-val">${st.teamHealthCur}/${st.teamHealthMax}</span></div>
    <div class="status-chip"><span class="s-ico">💀</span><span class="s-val">${game.lifetime.totalZombiesKilled}</span></div>
    <div class="status-chip ${barCls}"><span class="s-ico">🧱</span><span class="s-val">%${st.barricadePct}</span></div>
    <div class="status-chip ${daysCls}"><span class="s-ico">⏳</span><span class="s-val">${st.daysLeft}g</span></div>
    <div class="status-chip"><span class="s-ico">📅</span><span class="s-val">${st.daysSurvived}</span></div>
  `;
}

function barricadeStateClass(hp,maxHp){
  const pct = maxHp>0 ? hp/maxHp : 0;
  if(pct<=0.3) return "low";
  if(pct<=0.65) return "mid";
  return "";
}
function barBlockHtml(floor){
  const pct = clamp((floor.hp/floor.maxHp)*100,0,100);
  return `<div class="barricade-bar"><div class="barricade-fill ${barricadeStateClass(floor.hp,floor.maxHp)}" style="width:${pct}%"></div></div>
  <div class="floor-sub"><span>Barikat: ${fmt(floor.hp)}/${fmt(floor.maxHp)}</span><span>${floor.hp<=0?"İHLAL EDİLDİ":"Güvenli"}</span></div>`;
}

// Bir eşya/geliştirme kartı: ikon + kısa isim + seviye rozeti, her zaman görünür (hover gerekmez).
function furnitureItemHtml(key, level){
  const def = UPGRADE_DEFS[key];
  return `<div class="furn-item" title="${def.name} — Seviye ${level}/${def.max}">
    <span class="furn-ico">${DECOR_ICON[key]}</span>
    <span class="furn-label">${SHORT_LABEL[key]}</span>
    <span class="furn-lv">Lv${level}</span>
  </div>`;
}
// Bir odanın içeriğini, o odaya atanmış geliştirme anahtarlarına göre net biçimde çizer.
// Kurulu HER geliştirme kendi etiketli kartıyla gösterilir (seviyesiyle birlikte) — böylece
// katta ne olduğu tek bakışta anlaşılır. En yüksek seviyeli geliştirme odanın rengini belirler.
function roomRender(floor, keys, extraClass){
  const installed = keys.filter(k=>floor.upg[k]>0);
  let dominant=null, maxLevel=0;
  keys.forEach(k=>{ if(floor.upg[k]>maxLevel){ maxLevel=floor.upg[k]; dominant=k; } });
  const inner = installed.length===0
    ? `<span class="room-empty">boş oda — henüz geliştirme yok</span>`
    : installed.map(k=>furnitureItemHtml(k, floor.upg[k])).join("");
  const tintClass = dominant ? `tint-${dominant}` : '';
  const cls = ["room-box", extraClass, tintClass].filter(Boolean).join(" ");
  return `<div class="${cls}">${inner}</div>`;
}
function stairBoxHtml(){
  return `<div class="stair-box"><span class="stair-lamp">💡</span><div class="stair-steps"></div><span class="stair-ico">🪜</span></div>`;
}

// Bir geliştirme kartının HTML'ini üretir (katta açılan çekmece içinde kullanılır).
function upgradeCardHtml(floor, floorIdx, key){
  const def = UPGRADE_DEFS[key];
  const locked = def.roofOnly && floorIdx!==ROOF_INDEX;
  const level = floor.upg[key];
  const maxed = level>=def.max;

  if(locked){
    return `<div class="upg-card locked">
      <div class="upg-head"><span class="upg-name">${def.icon} ${def.name}</span><span class="upg-lvl-badge">🔒</span></div>
      <div class="upg-desc">${def.desc}</div>
      <div class="upg-cost"><span>Sadece Çatı'da kurulabilir</span></div>
      <button class="upg-btn" disabled>Kilitli</button>
    </div>`;
  }
  const cost = maxed ? {} : upgradeCost(key, level);
  const costHtml = maxed ? `<span>MAKSİMUM SEVİYE</span>` : Object.keys(cost).map(k=>{
    const has = game.resources[k]>=cost[k];
    return `<span class="${has?'':'afford-no'}">${RESOURCE_META[k].ico} ${fmt(cost[k])}</span>`;
  }).join("");
  const afford = maxed ? false : canAfford(cost);
  return `<div class="upg-card">
    <div class="upg-head"><span class="upg-name">${def.icon} ${def.name}</span><span class="upg-lvl-badge">Lv ${level}/${def.max}</span></div>
    <div class="upg-desc">${def.desc}</div>
    <div class="upg-cost">${costHtml}</div>
    <button class="upg-btn" data-floor="${floorIdx}" data-key="${key}" ${(!afford||maxed)?"disabled":""}>${maxed?"Tamamlandı":"Geliştir"}</button>
  </div>`;
}
function renderDrawerHtml(floor, idx){
  const cards = UPGRADE_KEYS.map(key=>upgradeCardHtml(floor, idx, key)).join("");
  return `<div class="upgrade-drawer" data-drawer-for="${idx}">
    <div class="drawer-head"><span>${floor.name} — Yapılabilecek Geliştirmeler</span><button class="drawer-close-btn" data-close-drawer="1">✕</button></div>
    <div class="drawer-cards">${cards}</div>
  </div>`;
}

// Çatıya kurulabilecek DİĞER geliştirmeler (tuzak, nişancı, atölye, sağlık odası) SVG sahnesinde
// ayrı modüller olarak zaten çiziliyor (building-art.js / midSVG mantığına benzer şekilde roofSVG
// içinde "diğer sistemler" olarak ele alınmıyor — bu yüzden burada kısa bir metin özeti ekleniyor).
function installedSummaryLine(floor, keys){
  const installed = keys.filter(k=>floor.upg[k]>0);
  if(installed.length===0) return `<div class="floor-legend empty">bu bölgede henüz geliştirme yok</div>`;
  const parts = installed.map(k=>`${DECOR_ICON[k]} ${SHORT_LABEL[k]} Lv${floor.upg[k]}`);
  return `<div class="floor-legend">${parts.join(" &nbsp;·&nbsp; ")}</div>`;
}

function renderRoofBlock(floor, idx){
  const selected = idx===game.selectedFloor;
  const svg = window.BuildingArt ? window.BuildingArt.roofSVG(floor) : "";
  const legend = installedSummaryLine(floor, UPGRADE_KEYS.filter(k=>k!=="barikat"));
  let html = `
    <div class="roof-block${selected?' selected':''}" data-floor="${idx}">
      <div class="roof-label">${floor.name}</div>
      <div class="svg-scene">${svg}</div>
      <div class="scene-footer">${legend}${barBlockHtml(floor)}</div>
    </div>`;
  if(drawerOpenFloor===idx) html += renderDrawerHtml(floor, idx);
  return html;
}

function renderMidBlock(floor, idx){
  const selected = idx===game.selectedFloor;
  const breached = floor.hp<=0;
  const svg = window.BuildingArt ? window.BuildingArt.midSVG(floor) : "";
  const legend = installedSummaryLine(floor, [...LEFT_ROOM_KEYS, ...RIGHT_ROOM_KEYS]);
  let html = `
    <div class="floor-block${selected?' selected':''}${breached?' breached':''}" data-floor="${idx}">
      <div class="floor-tag">${breached?"💥 ":""}${floor.name}</div>
      <div class="svg-scene">${svg}</div>
      <div class="scene-footer">${legend}${barBlockHtml(floor)}</div>
    </div>`;
  if(drawerOpenFloor===idx) html += renderDrawerHtml(floor, idx);
  return html;
}

function renderGroundBlock(floor, idx){
  const selected = idx===game.selectedFloor;
  const breached = floor.hp<=0;
  const zCount = clamp(Math.round(2+game.day*0.5), 2, 10);
  const svg = window.BuildingArt ? window.BuildingArt.groundSVG(floor, zCount) : "";
  const legend = installedSummaryLine(floor, [...LEFT_ROOM_KEYS, ...RIGHT_ROOM_KEYS]);
  let html = `
    <div class="ground-block${selected?' selected':''}${breached?' breached':''}" data-floor="${idx}">
      <div class="ground-tag">${breached?"💥 ":""}${floor.name}</div>
      <div class="svg-scene">${svg}</div>
      <div class="scene-footer">${legend}${barBlockHtml(floor)}</div>
    </div>`;
  if(drawerOpenFloor===idx) html += renderDrawerHtml(floor, idx);
  return html;
}

function renderBuilding(){
  const wrap = document.getElementById("building-illustration");
  let html = "";
  let totalHp=0, totalMax=0;
  game.floors.forEach((floor, idx)=>{
    totalHp += floor.hp; totalMax += floor.maxHp;
    if(idx===ROOF_INDEX) html += renderRoofBlock(floor, idx);
    else if(idx===GROUND_INDEX) html += renderGroundBlock(floor, idx);
    else html += renderMidBlock(floor, idx);
  });
  wrap.innerHTML = html;

  wrap.querySelectorAll("[data-floor]").forEach(el=>{
    el.addEventListener("click", (e)=>{
      if(e.target.closest(".upgrade-drawer")) return; // çekmece içindeki tıklamalar katı yeniden seçmesin
      const idx = parseInt(el.getAttribute("data-floor"),10);
      game.selectedFloor = idx;
      drawerOpenFloor = (drawerOpenFloor===idx) ? null : idx;
      SND.click();
      renderBuilding();
    });
  });
  wrap.querySelectorAll(".upg-btn[data-key]").forEach(btn=>{
    btn.addEventListener("click", (e)=>{
      e.stopPropagation();
      const fIdx = parseInt(btn.getAttribute("data-floor"),10);
      const key = btn.getAttribute("data-key");
      btn.classList.add("clicked");
      doUpgrade(fIdx, key);
    });
  });
  wrap.querySelectorAll("[data-close-drawer]").forEach(btn=>{
    btn.addEventListener("click", (e)=>{
      e.stopPropagation();
      drawerOpenFloor = null;
      renderBuilding();
    });
  });

  const integrityPct = totalMax>0 ? Math.round((totalHp/totalMax)*100) : 100;
  document.getElementById("building-integrity").textContent = "%"+integrityPct;
}

function renderQuests(){
  const box = document.getElementById("quests-box");
  box.innerHTML = "";
  let doneCount=0;
  game.quests.forEach(q=>{
    const val = questProgressValue(q);
    q.progress = val;
    if(q.done) doneCount++;
    const pct = clamp((val/q.target)*100,0,100);
    const rewardText = Object.keys(q.reward).map(k=>`${RESOURCE_META[k].ico}${q.reward[k]}`).join(" ");
    const item = document.createElement("div");
    item.className = "quest-item"+(q.done?" done":"");
    item.innerHTML = `
      <div class="quest-info">
        <div class="quest-desc">${q.desc} <span style="color:var(--text-dim);">(${Math.min(val,q.target)}/${q.target})</span></div>
        <div class="quest-progress-bar"><div class="quest-progress-fill" style="width:${pct}%"></div></div>
      </div>
      <div class="quest-reward">${rewardText}</div>
      <div class="quest-check">${q.done?"✅":"⏳"}</div>`;
    box.appendChild(item);
  });
  document.getElementById("quests-remaining").textContent = `${doneCount}/${game.quests.length} tamamlandı`;
}

function healthBarHtml(entity){
  const pct = clamp(((entity.health||0)/(entity.maxHealth||1))*100,0,100);
  const cls = pct<=30?"low":pct<=60?"mid":"";
  return `<div class="health-bar" title="Sağlık"><div class="health-fill ${cls}" style="width:${pct}%"></div></div>`;
}
function renderSurvivors(){
  const grid = document.getElementById("survivors-grid");
  grid.innerHTML = "";
  document.getElementById("survivor-count").textContent = 1 + game.survivors.length;
  const th = teamHealthTotals();
  document.getElementById("team-health-tag").textContent = `❤️ ${th.cur}/${th.max}`;

  const p = game.player;
  const pCard = document.createElement("div");
  pCard.className = "player-card";
  pCard.innerHTML = `
    <div class="sv-name-row"><span class="sv-name">👑 ${p.name} (Kaptan)</span>${starsHtml(p.level)}</div>
    <div class="sv-stats">
      <span title="Saldırı">⚔️${Math.round(p.attack*statMultiplier(p.level))}</span>
      <span title="Savunma">🛡️${Math.round(p.defense*statMultiplier(p.level))}</span>
      <span title="Tamir">🔧${Math.round(p.repair*statMultiplier(p.level))}</span>
      <span title="Üretim">📦${Math.round(p.production*statMultiplier(p.level))}</span>
      <span title="Sağlık">❤️${Math.round(p.health)}/${Math.round(p.maxHealth)}</span>
    </div>
    ${healthBarHtml(p)}
    <div class="xp-bar"><div class="xp-fill" style="width:${Math.round(xpProgress(p)*100)}%"></div></div>`;
  grid.appendChild(pCard);

  game.survivors.forEach(sv=>{
    const card = document.createElement("div");
    card.className = "survivor-card";
    card.innerHTML = `
      <div class="sv-name-row"><span class="sv-name rarity-${sv.rarity}">${sv.name} <small>(${sv.rarity})</small></span>${starsHtml(sv.level)}</div>
      <div class="sv-stats">
        <span title="Saldırı">⚔️${Math.round(sv.attack*statMultiplier(sv.level))}</span><span title="Savunma">🛡️${Math.round(sv.defense*statMultiplier(sv.level))}</span>
        <span title="Tamir">🔧${Math.round(sv.repair*statMultiplier(sv.level))}</span><span title="Üretim">📦${Math.round(sv.production*statMultiplier(sv.level))}</span>
        <span title="Sağlık">❤️${Math.round(sv.health)}/${Math.round(sv.maxHealth)}</span>
      </div>
      ${healthBarHtml(sv)}
      <div class="xp-bar"><div class="xp-fill" style="width:${Math.round(xpProgress(sv)*100)}%"></div></div>`;
    grid.appendChild(card);
  });

  const rescueBtn = document.getElementById("rescue-btn");
  rescueBtn.disabled = game.today.rescuedToday;
  rescueBtn.textContent = game.today.rescuedToday ? "Bugün için keşif tamamlandı" : "🔍 Keşfe Çık (22 🍖 + 16 💧)";
}

function renderTacticsSelectors(){
  const atkSel = document.getElementById("attack-tactic-select");
  const defSel = document.getElementById("defense-tactic-select");
  if(atkSel.options.length===0){
    Object.entries(TACTICS_ATTACK).forEach(([id,t])=>{
      const opt = document.createElement("option"); opt.value=id; opt.textContent=`${t.icon} ${t.name}`; atkSel.appendChild(opt);
    });
  }
  if(defSel.options.length===0){
    Object.entries(TACTICS_DEFENSE).forEach(([id,t])=>{
      const opt = document.createElement("option"); opt.value=id; opt.textContent=`${t.icon} ${t.name}`; defSel.appendChild(opt);
    });
  }
  atkSel.value = game.tactics.attack;
  defSel.value = game.tactics.defense;
  const a = TACTICS_ATTACK[game.tactics.attack]||TACTICS_ATTACK.balanced;
  const d = TACTICS_DEFENSE[game.tactics.defense]||TACTICS_DEFENSE.balanced;
  document.getElementById("tactic-desc-box").innerHTML = `<b>${a.icon} ${a.name}:</b> ${a.desc}<br><b>${d.icon} ${d.name}:</b> ${d.desc}`;
}

function renderRaidPanel(){
  renderTacticsSelectors();
  if(currentRaidTargets.length===0) currentRaidTargets = getRaidTargets();
  const wrap = document.getElementById("raid-targets");
  wrap.innerHTML = "";
  currentRaidTargets.forEach(t=>{
    const badge = t.isFriend ? '<span class="badge-friend">👥 ARKADAŞ</span>' : (t.isReal ? '<span class="badge-real">👤 GERÇEK</span>' : '<span class="badge-npc">🤖 SİMÜLE</span>');
    const card = document.createElement("div");
    card.className = "raid-target-card";
    card.innerHTML = `
      <div class="raid-target-info">
        <div class="raid-target-name">${t.name}${badge}</div>
        <div class="raid-target-stats">Gün ${t.day} · Barikat %${t.barricadePct} · Savunma Gücü ${Math.round(t.defensePower)}</div>
      </div>
      <button class="raid-attack-btn" ${game.today.raidedToday?"disabled":""}>⚔️ Saldır</button>`;
    card.querySelector(".raid-attack-btn").addEventListener("click", ()=>attackTarget(t));
    wrap.appendChild(card);
  });
  document.getElementById("raid-status-tag").textContent = game.today.raidedToday ? "bugün kullanıldı" : "hazır";
  document.getElementById("raid-refresh-btn").disabled = game.today.raidedToday;
}

function renderEventBanner(){
  const banner = document.getElementById("event-banner");
  if(game.lastEvent){
    banner.classList.remove("empty");
    banner.innerHTML = `<span class="ev-ico">${game.lastEvent.icon}</span><span class="ev-text"><b>${game.lastEvent.name}:</b> ${game.lastEvent.text}</span>`;
  } else {
    banner.classList.add("empty");
    banner.innerHTML = "Bugün için henüz özel bir olay yaşanmadı.";
  }
}

function renderLog(){
  const panel = document.getElementById("log-panel");
  panel.innerHTML = game.log.slice(-MAX_LOG_LINES).map(l=>`<div class="log-line ${l.cls}">${l.msg}</div>`).join("");
  panel.scrollTop = panel.scrollHeight;
}

function renderAll(){
  renderResources(false);
  renderStatusbar();
  renderBuilding();
  renderQuests();
  renderSurvivors();
  renderRaidPanel();
  renderEventBanner();
  renderLog();
  document.getElementById("sound-btn").textContent = soundOn ? "🔊" : "🔇";
}

/* ---------------------------------------------------------------------
   17) KÜÇÜK GÖRSEL YARDIMCILAR
   --------------------------------------------------------------------- */
function flashSaveIcon(){
  const btn = document.getElementById("save-btn");
  if(!btn) return;
  btn.style.color = "var(--toxic-bright)";
  setTimeout(()=>{ btn.style.color=""; }, 500);
}
function flashPanelError(){
  document.body.style.boxShadow = "inset 0 0 60px rgba(156,43,43,0.4)";
  setTimeout(()=>{ document.body.style.boxShadow=""; }, 300);
}
function playDayTransition(newDay){
  const el = document.getElementById("day-transition");
  document.getElementById("day-transition-text").textContent = "GÜN " + newDay;
  el.classList.remove("play");
  void el.offsetWidth;
  el.classList.add("play");
}

/* ---------------------------------------------------------------------
   18) MODAL YÖNETİMİ
   --------------------------------------------------------------------- */
function showDaySummary(summary){
  const content = document.getElementById("summary-content");
  const c = summary.combat;
  let html = "";
  html += `<div class="summary-line"><span>Gün</span><b>${summary.day}</b></div>`;
  if(summary.eventText) html += `<div class="summary-line"><span>${summary.eventIcon} Olay</span><b style="text-align:right;max-width:250px;">${summary.eventText}</b></div>`;
  html += `<div class="summary-line"><span>🍖 Yiyecek üretim/tüketim</span><b>+${fmt(summary.production.food)} / -${fmt(summary.consumption.food)}</b></div>`;
  html += `<div class="summary-line"><span>💧 Su üretim/tüketim</span><b>+${fmt(summary.production.water)} / -${fmt(summary.consumption.water)}</b></div>`;
  html += `<div class="summary-line"><span>🔩 Mühimmat üretimi</span><b>+${fmt(summary.production.ammo)}</b></div>`;
  html += `<div class="summary-line"><span>⚡ Elektrik üretimi</span><b>+${fmt(summary.production.electricity)}</b></div>`;
  if(summary.repaired>0) html += `<div class="summary-line"><span>🔧 Onarım</span><b>+${fmt(summary.repaired)} HP</b></div>`;
  html += `<div class="summary-line"><span>🧟 Gelen zombi</span><b>${c.totalZombieCount}</b></div>`;
  html += `<div class="summary-line"><span>💀 Öldürülen</span><b>${c.zombiesKilled} (+${c.ammoFromKills} 🔩)</b></div>`;
  html += `<div class="summary-line"><span>🚪 Binaya ulaşan</span><b>${c.zombiesRemaining}</b></div>`;
  if(c.breachedFloors.length>0) html += `<div class="summary-line"><span>💥 Çöken katlar</span><b>${c.breachedFloors.join(", ")}</b></div>`;
  if(c.lootLost) html += `<div class="summary-line"><span>📉 Çalınan</span><b>${c.lootLost.amount} ${RESOURCE_META[c.lootLost.res].label}</b></div>`;
  if(c.levelUps.length>0) html += `<div class="summary-line"><span>⭐ Seviye atlayan</span><b>${c.levelUps.join(", ")}</b></div>`;
  if(c.deaths && c.deaths.length>0) html += `<div class="summary-line"><span>⚰️ Kayıplar</span><b>${c.deaths.join(", ")}</b></div>`;
  if(summary.starveDeaths && summary.starveDeaths.length>0) html += `<div class="summary-line"><span>⚰️ Açlık/susuzluk kaybı</span><b>${summary.starveDeaths.join(", ")}</b></div>`;
  if(summary.starved) html += `<div class="summary-line"><span>🥵 Açlık</span><b>Stok bitti</b></div>`;
  if(summary.dehydrated) html += `<div class="summary-line"><span>🥵 Susuzluk</span><b>Stok bitti</b></div>`;
  html += `<div class="summary-line"><span>❤️ Ekip sağlığı hasarı</span><b>${c.healthDamage>0?'-'+fmt(c.healthDamage):'0'}</b></div>`;
  { const th=teamHealthTotals(); html += `<div class="summary-line"><span>❤️ Toplam ekip sağlığı</span><b>${th.cur}/${th.max}</b></div>`; }
  content.innerHTML = html;
  document.getElementById("modal-daysummary").classList.remove("hidden");
}

function showLoginModal(loginInfo, offlineInfo){
  const row = document.getElementById("login-reward-row");
  row.innerHTML = "";
  Object.keys(loginInfo.reward).forEach(k=>{
    const chip = document.createElement("div");
    chip.className = "reward-chip";
    chip.textContent = `${RESOURCE_META[k].ico} +${loginInfo.reward[k]}`;
    row.appendChild(chip);
  });
  let streakText = `${currentUsername}, giriş serin: ${loginInfo.streak}. gün. Günlük giriş ödülün aşağıda!`;
  if(offlineInfo && offlineInfo.minutes>=1){
    streakText += ` Çevrimdışıyken ${offlineInfo.minutes} dakika geçti.`;
    if(offlineInfo.decay>0) streakText += ` Barikatlar ${offlineInfo.decay} HP zayıfladı.`;
  }
  document.getElementById("login-streak-text").textContent = streakText;
  document.getElementById("modal-login").classList.remove("hidden");
}

/* ---------------------------------------------------------------------
   19) OLAY DİNLEYİCİLERİ
   --------------------------------------------------------------------- */
function bindEvents(){
  document.getElementById("end-day-btn").addEventListener("click", ()=>{ SND.click(); endDay(); });
  document.getElementById("rescue-btn").addEventListener("click", tryRescue);
  document.getElementById("raid-refresh-btn").addEventListener("click", ()=>{
    currentRaidTargets = getRaidTargets();
    SND.click();
    renderRaidPanel();
  });
  document.getElementById("attack-tactic-select").addEventListener("change", (e)=>{
    game.tactics.attack = e.target.value;
    SND.click();
    renderTacticsSelectors();
    saveGame();
  });
  document.getElementById("defense-tactic-select").addEventListener("change", (e)=>{
    game.tactics.defense = e.target.value;
    SND.click();
    renderTacticsSelectors();
    saveGame();
    addLog(`Savunma taktiğin "${TACTICS_DEFENSE[game.tactics.defense].name}" olarak ayarlandı. Bu, seni baskına uğrattığında geçerli olur.`, "");
  });
  document.getElementById("export-code-btn").addEventListener("click", ()=>{
    const box = document.getElementById("export-code-box");
    box.value = exportFriendCode();
    box.classList.remove("hidden");
    box.select();
    SND.click();
  });
  document.getElementById("import-code-btn").addEventListener("click", ()=>{
    const input = document.getElementById("import-code-input");
    const code = input.value;
    if(!code || !code.trim()){ SND.error(); return; }
    const result = importFriendCode(code);
    if(result==="self"){ addLog("Kendi kodunu ekleyemezsin.", "warn"); SND.error(); }
    else if(!result){ addLog("Kod okunamadı. Kopyalarken eksik/bozuk olabilir.", "warn"); SND.error(); }
    else{ addLog(`${result.n} adlı arkadaşının bina kodu eklendi. Artık baskın hedeflerinde görünecek.`, "good"); SND.rescue(); input.value=""; currentRaidTargets=getRaidTargets(); renderRaidPanel(); }
  });
  document.getElementById("save-btn").addEventListener("click", ()=>{ saveGame(); addLog("Oyun manuel olarak kaydedildi.",""); renderLog(); });
  document.getElementById("reset-btn").addEventListener("click", resetGame);
  document.getElementById("user-btn").addEventListener("click", ()=>{
    saveGame();
    showLoginGate();
  });
  document.getElementById("sound-btn").addEventListener("click", ()=>{
    soundOn = !soundOn;
    game.settings.sound = soundOn;
    document.getElementById("sound-btn").textContent = soundOn ? "🔊" : "🔇";
    if(soundOn) SND.click();
    saveGame();
  });
  document.getElementById("summary-close-btn").addEventListener("click", ()=>{
    document.getElementById("modal-daysummary").classList.add("hidden");
  });
  document.getElementById("login-close-btn").addEventListener("click", ()=>{
    document.getElementById("modal-login").classList.add("hidden");
    renderAll();
    saveGame();
  });
  document.getElementById("gameover-restart-btn").addEventListener("click", ()=>{
    gameOverActive = false;
    document.getElementById("modal-gameover").classList.add("hidden");
    localStorage.removeItem(SAVE_KEY);
    game = freshState(currentUsername);
    rollQuests();
    drawerOpenFloor = null;
    renderAll();
    saveGame();
  });
  setInterval(saveGame, 15000);
}

/* ---------------------------------------------------------------------
   20) BAŞLATMA
   --------------------------------------------------------------------- */
function initApp(){
  document.getElementById("login-submit-btn").addEventListener("click", ()=>{
    startGameForUser(document.getElementById("username-input").value);
  });
  document.getElementById("username-input").addEventListener("keydown", (e)=>{
    if(e.key==="Enter") startGameForUser(document.getElementById("username-input").value);
  });
  showLoginGate();
}

document.addEventListener("DOMContentLoaded", initApp);
})();
