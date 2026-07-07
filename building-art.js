/* =========================================================================
   LAST BUILDING — BİNA İLLÜSTRASYON MODÜLÜ
   Bu dosya, referans görseldeki (çatı bahçesi / balkon / barikatlı giriş)
   kompozisyona yakın, SVG tabanlı düz-vektör illüstrasyonlar üretir.
   Her sahne, o katın geliştirme seviyelerine göre koşullu olarak değişir.
   game.js içindeki render fonksiyonları bu modüldeki BuildingArt.* fonksiyonlarını çağırır.
   ========================================================================= */
(function(){
"use strict";

/* ---------- ORTAK YARDIMCILAR ---------- */
function esc(s){ return String(s); }

// Basit "kırık beton çatlağı" çizgisi üretir (dekoratif).
function crackPath(x,y,len){
  const segs = 3;
  let d = `M${x},${y}`;
  for(let i=0;i<segs;i++){
    const dx = (len/segs);
    const dy = (Math.random()*10-5);
    x += dx; y += dy;
    d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

// Dikenli tel şeridi (zigzag + küçük dairecikler).
function barbedWire(x1,x2,y){
  let path = `M${x1},${y}`;
  const step = 14;
  for(let x=x1; x<=x2; x+=step){ path += ` L${x+step/2},${y-5} L${x+step},${y}`; }
  let barbs = "";
  for(let x=x1; x<=x2; x+=step*1.5){ barbs += `<circle cx="${x}" cy="${y}" r="1.6" fill="#cfd3c8"/>`; }
  return `<path d="${path}" fill="none" stroke="#c7cabd" stroke-width="1.3" opacity="0.75"/>${barbs}`;
}

// Küçük etiket rozeti (ikon+seviye), SVG içine gömülü metin olarak.
function svgTag(x,y,text,opts){
  opts = opts||{};
  const w = opts.w || (text.length*5.6+10);
  return `<g transform="translate(${x},${y})">
    <rect x="0" y="0" width="${w}" height="14" rx="4" fill="rgba(10,12,8,0.78)" stroke="rgba(255,255,255,0.18)"/>
    <text x="${w/2}" y="10" text-anchor="middle" font-size="8.5" font-family="Consolas,monospace" font-weight="700" fill="#eef1ea">${esc(text)}</text>
  </g>`;
}

function sandbagRow(x,y,count,rows){
  rows = rows||1;
  let out = "";
  for(let r=0;r<rows;r++){
    for(let i=0;i<count;i++){
      const bx = x + i*24 - (r%2===1?12:0);
      const by = y - r*13;
      out += `<ellipse cx="${bx}" cy="${by}" rx="14" ry="8" fill="#a89a78" stroke="#6f6448" stroke-width="1"/>`;
      out += `<ellipse cx="${bx}" cy="${by-2}" rx="10" ry="4.5" fill="#bcae8c" opacity="0.55"/>`;
    }
  }
  return out;
}

function zombieSilhouette(x,y,scale,delay){
  scale = scale||1;
  return `<g transform="translate(${x},${y}) scale(${scale})" class="zsvg" style="animation-delay:${delay}s">
    <circle cx="0" cy="-14" r="4.2" fill="#5c6b4a"/>
    <path d="M0,-10 L0,2" stroke="#48533a" stroke-width="3" stroke-linecap="round"/>
    <path d="M0,-6 L-6,0 M0,-6 L6,-1" stroke="#48533a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M0,2 L-4,10 M0,2 L4,10" stroke="#3c452f" stroke-width="2.6" stroke-linecap="round"/>
  </g>`;
}

/* =====================================================================
   1) ÇATI (ROOF) SAHNESİ — viewBox 0 0 1060 200
   Sabit bölgeler: [Gözcü Kulesi] [Bahçe/Sera] [Su Toplama] [Güneş Paneli] [Diğer Sistemler]
   ===================================================================== */
function roofSVG(floor){
  const u = floor.upg;
  const watchLv = u.gozcuKulesi||0;
  const jenLv = u.jenerator||0;
  const tankLv = u.yagmurSuyuToplama||0;
  const plantLv = u.bitkiYetistirme||0;
  const hasGreenhouse = plantLv>=7;

  let s = `<svg viewBox="0 0 1060 200" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">`;

  // Gökyüzü + uzak silüetler
  s += `<defs>
    <linearGradient id="skyRoof" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#5b7690"/><stop offset="65%" stop-color="#8a9aa0"/><stop offset="100%" stop-color="#aab0a4"/>
    </linearGradient>
    <linearGradient id="slabRoof" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7d8a90"/><stop offset="100%" stop-color="#4c565c"/>
    </linearGradient>
  </defs>`;
  s += `<rect x="0" y="0" width="1060" height="130" fill="url(#skyRoof)"/>`;
  s += `<g opacity="0.35" fill="#4a545c">
    <polygon points="0,130 0,80 20,80 20,60 40,60 40,90 60,90 60,70 80,70 80,130"/>
    <polygon points="950,130 950,55 970,55 970,75 990,75 990,40 1010,40 1010,90 1030,90 1030,60 1060,60 1060,130"/>
  </g>`;
  s += `<ellipse cx="150" cy="35" rx="55" ry="12" fill="#fff" opacity="0.25"/><ellipse cx="820" cy="25" rx="70" ry="14" fill="#fff" opacity="0.22"/>`;

  // Çatı döşemesi
  s += `<rect x="0" y="128" width="1060" height="72" fill="url(#slabRoof)"/>`;
  s += `<rect x="0" y="128" width="1060" height="6" fill="#96a3a8"/>`;
  s += `<g stroke="#3a4348" stroke-width="1" opacity="0.4">${crackPath(60,160,120)}
    <path d="${crackPath(500,150,160)}" fill="none" stroke="#3a4348"/>
    <path d="${crackPath(780,175,140)}" fill="none" stroke="#3a4348"/></g>`;
  for(let x=0; x<1060; x+=90) s += `<line x1="${x}" y1="128" x2="${x}" y2="200" stroke="#3a4348" stroke-width="1" opacity="0.25"/>`;

  // Dikenli tel + bayrak + tabela (her zaman var)
  s += barbedWire(6,1050,120);
  s += `<line x1="34" y1="118" x2="34" y2="70" stroke="#8a8a8a" stroke-width="2.5"/>
    <polygon points="34,70 34,88 62,80" fill="#c0392b" class="roofFlagSvg"/>`;
  s += `<g transform="translate(430,90) rotate(-3)">
    <rect x="0" y="0" width="90" height="26" rx="2" fill="#e8e2d0" stroke="#2a2a2a" stroke-width="2"/>
    <text x="45" y="11" text-anchor="middle" font-size="8" font-weight="800" font-family="Arial" fill="#1a1a1a">KEEP OUT</text>
    <text x="45" y="21" text-anchor="middle" font-size="8" font-weight="800" font-family="Arial" fill="#1a1a1a">ZOMBIES</text>
  </g>`;

  /* --- BÖLGE 1: GÖZCÜ KULESİ (x 60-220) --- */
  if(watchLv>0){
    const h = 55 + Math.min(watchLv,8)*4;
    const topY = 128-h;
    s += `<g>
      <path d="M100,128 L70,${topY+30} M140,128 L170,${topY+30} M85,128 L170,${topY+30} M125,128 L70,${topY+30}" stroke="#4a3722" stroke-width="3" opacity="0.85"/>
      <rect x="72" y="${topY}" width="96" height="32" rx="2" fill="#5a4530" stroke="#241a10" stroke-width="2"/>
      <rect x="82" y="${topY+8}" width="24" height="16" fill="#1c1408" opacity="0.7"/>
      <line x1="120" y1="${topY}" x2="120" y2="${topY-22}" stroke="#8a8a8a" stroke-width="2"/>
      <polygon points="120,${topY-22} 120,${topY-10} 148,${topY-16}" fill="#c0392b"/>
      ${watchLv>=5?`<circle cx="72" cy="${topY+16}" r="6" fill="#cfe0ea" stroke="#5c6970" stroke-width="1.5"/><line x1="72" y1="${topY+16}" x2="40" y2="${topY+40}" stroke="#cfe0ea" stroke-width="1" opacity="0.5"/>`:``}
    </g>`;
    s += svgTag(70, 130, `Gözcü Kulesi Lv${watchLv}`, {w:98});
  } else {
    s += sandbagRow(110,126,3,1);
  }

  /* --- BÖLGE 2: BAHÇE / SERA (x 250-560) --- */
  if(plantLv>0){
    const boxCount = clamp(Math.ceil(plantLv/2),1,5);
    s += `<line x1="270" y1="100" x2="270" y2="128" stroke="#5a4530" stroke-width="4"/>
      <line x1="520" y1="100" x2="520" y2="128" stroke="#5a4530" stroke-width="4"/>
      <line x1="270" y1="100" x2="520" y2="100" stroke="#5a4530" stroke-width="4"/>`;
    for(let i=0;i<3;i++){
      const vx = 300+i*70;
      s += `<path d="M${vx},100 Q${vx-15},112 ${vx-6},128" stroke="#5a8a3c" stroke-width="2.4" fill="none"/>`;
    }
    let bx = 275;
    const bw = Math.min(60, (520-275-8*boxCount)/boxCount);
    for(let i=0;i<boxCount;i++){
      s += `<rect x="${bx}" y="112" width="${bw}" height="16" rx="2" fill="#7a5c3a" stroke="#3d2c18" stroke-width="1.5"/>`;
      for(let p=0;p<3;p++) s += `<circle cx="${bx+8+p*(bw-16)/2}" cy="110" r="6" fill="#5f9b3d"/>`;
      bx += bw+8;
    }
    s += svgTag(275, 130, `Bitki Bahçesi Lv${plantLv}`, {w:100});
  } else {
    s += `<rect x="290" y="118" width="180" height="10" rx="2" fill="none" stroke="rgba(255,255,255,0.25)" stroke-dasharray="4 3"/>`;
    s += `<text x="380" y="112" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.4)" font-style="italic">bahçe yok</text>`;
  }

  /* --- BÖLGE 3: SU TOPLAMA (x 590-760) --- */
  if(tankLv>0){
    const barrelCount = clamp(tankLv,1,4);
    s += `<line x1="610" y1="128" x2="595" y2="95" stroke="#5a4530" stroke-width="3"/>
      <line x1="650" y1="128" x2="665" y2="95" stroke="#5a4530" stroke-width="3"/>
      <rect x="595" y="60" width="70" height="38" rx="8" fill="#b9ad8f" stroke="#5c5340" stroke-width="2"/>
      <ellipse cx="630" cy="60" rx="35" ry="7" fill="#cfc4a4" stroke="#5c5340" stroke-width="1.5"/>
      <circle cx="630" cy="78" r="7" fill="#3d8fb0" opacity="0.9"/>
      <path d="M630,74 q4,6 0,10 q-4,-4 0,-10" fill="#eaf4f8"/>
      <path d="M660,90 Q690,100 690,115" stroke="#2c3a2c" stroke-width="3" fill="none"/>`;
    let bx = 665;
    for(let i=0;i<barrelCount;i++){
      s += `<rect x="${bx}" y="105" width="18" height="23" rx="3" fill="#2f6fa0" stroke="#173a52" stroke-width="1.5"/>
        <rect x="${bx}" y="112" width="18" height="3" fill="#173a52"/>`;
      bx += 21;
    }
    s += svgTag(595, 132, `Su Deposu Lv${tankLv}`, {w:90});
  } else {
    s += `<text x="655" y="112" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.4)" font-style="italic">su toplama yok</text>`;
  }

  /* --- BÖLGE 4: GÜNEŞ PANELİ / SERA (x 790-980) --- */
  if(jenLv>0){
    const panels = jenLv>=5 ? 2 : 1;
    for(let i=0;i<panels;i++){
      const px = 800+i*70;
      s += `<g transform="translate(${px},108) rotate(-12)">
        <rect x="0" y="0" width="55" height="18" rx="2" fill="#274a63" stroke="#10202b" stroke-width="1.5"/>
        <line x1="14" y1="0" x2="14" y2="18" stroke="#10202b" stroke-width="1"/>
        <line x1="28" y1="0" x2="28" y2="18" stroke="#10202b" stroke-width="1"/>
        <line x1="42" y1="0" x2="42" y2="18" stroke="#10202b" stroke-width="1"/>
      </g><line x1="${px+10}" y1="126" x2="${px+10}" y2="118" stroke="#333" stroke-width="3"/>`;
    }
    s += svgTag(800, 132, `Jeneratör Lv${jenLv}`, {w:88});
  }
  if(hasGreenhouse){
    s += `<g transform="translate(895,75)">
      <polygon points="0,53 0,20 40,0 80,20 80,53" fill="rgba(210,225,215,0.22)" stroke="#8a9a8a" stroke-width="2"/>
      <line x1="0" y1="20" x2="80" y2="20" stroke="#8a9a8a" stroke-width="1.4"/>
      <line x1="40" y1="0" x2="40" y2="53" stroke="#8a9a8a" stroke-width="1.4"/>
      <circle cx="20" cy="42" r="5" fill="#5f9b3d"/><circle cx="60" cy="42" r="5" fill="#5f9b3d"/><circle cx="40" cy="45" r="5" fill="#6faa46"/>
    </g>`;
    s += svgTag(895, 132, `Sera (Bitki Lv${plantLv})`, {w:104});
  }

  s += `</svg>`;
  return s;
}

/* =====================================================================
   2) 1. KAT SAHNESİ — viewBox 0 0 1060 190
   Sabit bölgeler: [Sol oda: savunma/teknik] [Kapı+Lamba] [Sağ oda: yaşam/yardımcı]
   ===================================================================== */
function midSVG(floor){
  const u = floor.upg;
  const pct = clamp((floor.hp/floor.maxHp), 0, 1);
  const boarded = (u.barikat||0);

  let s = `<svg viewBox="0 0 1060 190" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><pattern id="brick" width="46" height="22" patternUnits="userSpaceOnUse">
      <rect width="46" height="22" fill="#6b3f30"/>
      <rect width="22" height="10" x="0" y="0" fill="#7a4a38" stroke="#4a2c22" stroke-width="0.6"/>
      <rect width="22" height="10" x="23" y="0" fill="#734434" stroke="#4a2c22" stroke-width="0.6"/>
      <rect width="22" height="10" x="-11" y="11" fill="#7a4a38" stroke="#4a2c22" stroke-width="0.6"/>
      <rect width="22" height="10" x="12" y="11" fill="#734434" stroke="#4a2c22" stroke-width="0.6"/>
      <rect width="22" height="10" x="35" y="11" fill="#7a4a38" stroke="#4a2c22" stroke-width="0.6"/>
    </pattern></defs>`;
  s += `<rect x="0" y="0" width="1060" height="150" fill="url(#brick)"/>`;
  s += `<rect x="0" y="0" width="1060" height="150" fill="#000" opacity="${0.42-pct*0.18}"/>`;
  // sarmaşık (dekoratif, her zaman)
  s += `<path d="M20,0 Q0,40 22,80 Q0,110 20,150" stroke="#3d6b2c" stroke-width="5" fill="none" opacity="0.65"/>
        <path d="M1040,0 Q1060,45 1038,85 Q1060,115 1040,150" stroke="#3d6b2c" stroke-width="5" fill="none" opacity="0.65"/>`;

  // balkon zemini + korkuluk
  s += `<rect x="0" y="150" width="1060" height="14" fill="#8b8f86"/>`;
  s += `<rect x="0" y="152" width="1060" height="5" fill="#5c5f56"/>`;
  s += `<g stroke="#3a3d36" stroke-width="2">`;
  for(let x=10;x<1060;x+=34) s += `<line x1="${x}" y1="150" x2="${x}" y2="130"/>`;
  s += `<line x1="0" y1="130" x2="1060" y2="130"/></g>`;

  // pencereler (kapının iki yanında, sabit)
  function windowSvg(x){
    return `<rect x="${x}" y="45" width="60" height="70" fill="#1a1006" stroke="#3a2818" stroke-width="3"/>
      <line x1="${x}" y1="80" x2="${x+60}" y2="80" stroke="#3a2818" stroke-width="2"/>
      <line x1="${x+30}" y1="45" x2="${x+30}" y2="115" stroke="#3a2818" stroke-width="2"/>
      <rect x="${x-4}" y="41" width="68" height="4" fill="#4a3520"/>`;
  }
  s += windowSvg(210);
  s += windowSvg(790);

  // kapı + lamba (ortada, her zaman)
  s += `<rect x="490" y="35" width="80" height="115" fill="#5a4530" stroke="#241a10" stroke-width="3"/>
    <rect x="500" y="45" width="60" height="45" fill="#3d2c18" opacity="0.5"/>
    <circle cx="555" cy="95" r="3" fill="#d4af5a"/>
    <circle cx="530" cy="20" r="6" fill="#ffe9b0" opacity="0.9"/>
    <line x1="530" y1="20" x2="530" y2="35" stroke="#3a2818" stroke-width="2"/>
    <ellipse cx="530" cy="20" rx="16" ry="10" fill="#ffe9b0" opacity="0.18"/>`;
  if(boarded>0){
    const planks = clamp(Math.ceil(boarded/2),1,5);
    for(let i=0;i<planks;i++){
      const py = 45+i*16;
      s += `<rect x="486" y="${py}" width="88" height="7" fill="#8a6a3c" stroke="#4a2c18" stroke-width="1" transform="rotate(${i%2===0?-4:4} 530 ${py})"/>`;
    }
  }

  // saksılar / çiçek kutuları korkulukta (dekoratif, her zaman biraz var)
  s += `<rect x="70" y="118" width="60" height="10" rx="2" fill="#7a5c3a"/>` +
       `<circle cx="82" cy="116" r="6" fill="#c0392b"/><circle cx="98" cy="116" r="6" fill="#e0a83a"/><circle cx="114" cy="116" r="6" fill="#c0392b"/>`;
  s += `<rect x="930" y="118" width="60" height="10" rx="2" fill="#7a5c3a"/>` +
       `<circle cx="942" cy="116" r="6" fill="#8a4ac0"/><circle cx="958" cy="116" r="6" fill="#e0a83a"/><circle cx="974" cy="116" r="6" fill="#8a4ac0"/>`;

  /* --- SOL BÖLGE: savunma/teknik (tuzak, nişancı, gözcü, atölye) --- */
  const leftKeys = ["tuzak","keskinNisanci","gozcuKulesi","atolye"];
  let lx = 60;
  leftKeys.forEach(k=>{
    const lv = u[k]||0;
    if(lv<=0) return;
    s += moduleSVG(k, lx, 55, lv);
    lx += 100;
  });

  /* --- SAĞ BÖLGE: yaşam/yardımcı (sağlık, bitki, jeneratör) --- */
  const rightKeys = ["saglikOdasi","bitkiYetistirme","jenerator"];
  let rx = 630;
  rightKeys.forEach(k=>{
    const lv = u[k]||0;
    if(lv<=0) return;
    s += moduleSVG(k, rx, 55, lv);
    rx += 100;
  });

  s += `</svg>`;
  return s;
}

// Küçük, tekrar kullanılabilir "eşya modülü" — geliştirme türüne göre basit bir obje + etiket çizer.
function moduleSVG(key, x, y, level){
  let shape = "";
  switch(key){
    case "tuzak":
      shape = `<circle cx="${x+20}" cy="${y+20}" r="16" fill="none" stroke="#8a7a3a" stroke-width="3"/>
        <path d="M${x+6},${y+20} L${x+34},${y+20} M${x+20},${y+6} L${x+20},${y+34}" stroke="#c0392b" stroke-width="2.5"/>`;
      break;
    case "keskinNisanci":
      shape = `<rect x="${x+2}" y="${y+16}" width="36" height="18" fill="#4a3a26" stroke="#241a10" stroke-width="1.5"/>
        <circle cx="${x+20}" cy="${y+12}" r="7" fill="none" stroke="#5f9b3d" stroke-width="2.5"/>
        <line x1="${x+20}" y1="${y+2}" x2="${x+20}" y2="${y+22}" stroke="#5f9b3d" stroke-width="1.2"/>
        <line x1="${x+10}" y1="${y+12}" x2="${x+30}" y2="${y+12}" stroke="#5f9b3d" stroke-width="1.2"/>`;
      break;
    case "gozcuKulesi":
      shape = `<rect x="${x+8}" y="${y+8}" width="24" height="26" rx="2" fill="#3a4a52" stroke="#1c262b" stroke-width="1.5"/>
        <circle cx="${x+16}" cy="${y+18}" r="4.5" fill="#0d1418"/><circle cx="${x+26}" cy="${y+18}" r="4.5" fill="#0d1418"/>
        <line x1="${x+20}" y1="${y+2}" x2="${x+20}" y2="${y+8}" stroke="#8a8a8a" stroke-width="2"/>`;
      break;
    case "atolye":
      shape = `<rect x="${x}" y="${y+18}" width="40" height="16" fill="#4a3a26" stroke="#241a10" stroke-width="1.5"/>
        <rect x="${x+4}" y="${y+4}" width="10" height="16" fill="#8a8a8a"/>
        <rect x="${x+18}" y="${y+8}" width="16" height="10" fill="#c06a2c"/>`;
      break;
    case "saglikOdasi":
      shape = `<rect x="${x+4}" y="${y+6}" width="32" height="30" rx="2" fill="#e8e2d0" stroke="#5c5340" stroke-width="1.5"/>
        <rect x="${x+16}" y="${y+12}" width="8" height="18" fill="#c0392b"/><rect x="${x+10}" y="${y+18}" width="20" height="6" fill="#c0392b"/>`;
      break;
    case "bitkiYetistirme":
      shape = `<rect x="${x+2}" y="${y+24}" width="36" height="10" fill="#7a5c3a" stroke="#3d2c18" stroke-width="1"/>
        <circle cx="${x+12}" cy="${y+20}" r="7" fill="#5f9b3d"/><circle cx="${x+27}" cy="${y+20}" r="7" fill="#6faa46"/>`;
      break;
    case "jenerator":
      shape = `<rect x="${x}" y="${y+10}" width="40" height="24" rx="2" fill="#e0a83a" stroke="#7a5c1a" stroke-width="1.5"/>
        <rect x="${x+4}" y="${y+15}" width="10" height="6" fill="#3a2c0a"/><rect x="${x+18}" y="${y+15}" width="10" height="6" fill="#3a2c0a"/>
        <circle cx="${x+33}" cy="${y+27}" r="3" fill="#3a2c0a"/>`;
      break;
    default:
      shape = `<rect x="${x+4}" y="${y+10}" width="32" height="24" fill="#666" stroke="#222" stroke-width="1"/>`;
  }
  return shape + svgTag(x-4, y+38, `${SHORT_LABEL_FALLBACK(key)} Lv${level}`, {w:80});
}
function SHORT_LABEL_FALLBACK(key){
  const MAP = {
    barikat:"Barikat", tuzak:"Tuzak", keskinNisanci:"Nişancı", jenerator:"Jeneratör", atolye:"Atölye",
    saglikOdasi:"Sağlık", gozcuKulesi:"Gözcü K.", bitkiYetistirme:"Bitki", yagmurSuyuToplama:"Su Deposu"
  };
  return MAP[key] || key;
}

/* =====================================================================
   3) GİRİŞ (GROUND) SAHNESİ — viewBox 0 0 1060 210
   Sabit bölgeler: [Sol: kum torbaları] [Merkez: zırhlı kapı] [Sağ: testere/tuzak engelleri]
   ===================================================================== */
function groundSVG(floor, zombieCount){
  const u = floor.upg;
  const barikatLv = u.barikat||0;
  const tuzakLv = u.tuzak||0;
  const pct = clamp((floor.hp/floor.maxHp), 0, 1);

  let s = `<svg viewBox="0 0 1060 210" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><linearGradient id="wallGround" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6b6055"/><stop offset="100%" stop-color="#443a30"/>
    </linearGradient></defs>`;
  s += `<rect x="0" y="0" width="1060" height="160" fill="url(#wallGround)"/>`;
  s += `<rect x="0" y="0" width="1060" height="160" fill="#000" opacity="${0.35-pct*0.15}"/>`;
  for(let x=0;x<1060;x+=53) s += `<line x1="${x}" y1="0" x2="${x}" y2="160" stroke="#2c241c" stroke-width="1" opacity="0.3"/>`;

  // yoğun dikenli tel (barikat seviyesiyle satır sayısı artar)
  const wireRows = clamp(1+Math.floor(barikatLv/3),1,3);
  for(let r=0;r<wireRows;r++) s += barbedWire(4,1056, 10+r*10);

  // yan pencereler
  function barredWin(x){
    return `<rect x="${x}" y="55" width="54" height="60" fill="#0d0a06" stroke="#3a2818" stroke-width="3"/>
      <line x1="${x+13}" y1="55" x2="${x+13}" y2="115" stroke="#3a2818" stroke-width="2.5"/>
      <line x1="${x+27}" y1="55" x2="${x+27}" y2="115" stroke="#3a2818" stroke-width="2.5"/>
      <line x1="${x+41}" y1="55" x2="${x+41}" y2="115" stroke="#3a2818" stroke-width="2.5"/>`;
  }
  s += barredWin(230); s += barredWin(770);

  // merkez kapı (barikat seviyesi arttıkça daha çok pekiştirme plakası)
  s += `<rect x="470" y="45" width="120" height="115" fill="#4a4038" stroke="#1c1712" stroke-width="4"/>
    <rect x="470" y="45" width="120" height="115" fill="none" stroke="#e0c23a" stroke-width="3" stroke-dasharray="10 6" opacity="0.8"/>
    <rect x="512" y="90" width="16" height="20" fill="#0d0a06" stroke="#1c1712" stroke-width="2"/>
    <circle cx="562" cy="102" r="4" fill="#e0c23a"/>`;
  const plates = clamp(Math.ceil(barikatLv/2),0,5);
  for(let i=0;i<plates;i++){
    const py = 52+i*20;
    s += `<rect x="478" y="${py}" width="104" height="9" fill="#5c6268" stroke="#2c3034" stroke-width="1.5"/>`;
    s += `<circle cx="486" cy="${py+4.5}" r="1.6" fill="#1c2024"/><circle cx="574" cy="${py+4.5}" r="1.6" fill="#1c2024"/>`;
  }

  // uyarı tabelaları (referans görseldeki gibi her zaman sabit)
  s += `<g transform="translate(60,90) rotate(-2)">
    <rect x="0" y="0" width="86" height="30" fill="#e8e2d0" stroke="#c0392b" stroke-width="2.5"/>
    <text x="43" y="13" text-anchor="middle" font-size="8.5" font-weight="800" fill="#c0392b" font-family="Arial">DANGER</text>
    <text x="43" y="24" text-anchor="middle" font-size="8" font-weight="800" fill="#1a1a1a" font-family="Arial">KEEP OUT</text>
  </g>`;
  s += `<g transform="translate(900,75) rotate(2)">
    <rect x="0" y="0" width="76" height="55" fill="#5a4530" stroke="#241a10" stroke-width="2.5"/>
    <text x="38" y="20" text-anchor="middle" font-size="9" font-weight="800" fill="#e8e2d0" font-family="Arial">KEEP</text>
    <text x="38" y="33" text-anchor="middle" font-size="9" font-weight="800" fill="#e8e2d0" font-family="Arial">OUT</text>
    <text x="38" y="47" text-anchor="middle" font-size="12" fill="#e8e2d0">☠</text>
  </g>`;

  // zemin (toprak)
  s += `<rect x="0" y="160" width="1060" height="50" fill="#3a3025"/>`;

  // SOL: kum torbaları (barikat seviyesiyle satır/yükseklik artar)
  const sbRows = clamp(1+Math.floor(barikatLv/3),1,3);
  s += `<g>${sandbagRow(150,158,4,sbRows)}</g>`;
  s += svgTag(120,166,`Barikat Lv${barikatLv}`,{w:82});

  // SAĞ: testere tekerleri + tahta yığını (tuzak seviyesiyle artar)
  const sawCount = clamp(1+Math.floor(tuzakLv/3),1,4);
  let sawX = 700;
  for(let i=0;i<sawCount;i++){
    s += `<circle cx="${sawX}" cy="172" r="17" fill="#7a7a72" stroke="#2c2c28" stroke-width="2.5"/>`;
    for(let a=0;a<10;a++){
      const ang = a*Math.PI/5;
      const x2 = sawX + Math.cos(ang)*17, y2 = 172+Math.sin(ang)*17;
      const x3 = sawX + Math.cos(ang)*21, y3 = 172+Math.sin(ang)*21;
      s += `<line x1="${x2.toFixed(1)}" y1="${y2.toFixed(1)}" x2="${x3.toFixed(1)}" y2="${y3.toFixed(1)}" stroke="#2c2c28" stroke-width="2"/>`;
    }
    s += `<circle cx="${sawX}" cy="172" r="4" fill="#2c2c28"/>`;
    sawX += 40;
  }
  s += `<rect x="850" y="185" width="90" height="8" fill="#7a5c3a" stroke="#3d2c18" stroke-width="1"/>
    <rect x="855" y="177" width="80" height="8" fill="#8a6a44" stroke="#3d2c18" stroke-width="1"/>`;
  s += svgTag(700,190,`Tuzak Lv${tuzakLv}`,{w:76});

  // dışarıda dolaşan zombiler
  let zg = "";
  for(let i=0;i<zombieCount;i++){
    const zx = 40+ (i*(980/Math.max(1,zombieCount-1||1)));
    zg += zombieSilhouette(zx, 205, 1.1, i*0.18);
  }
  s += zg;

  s += `</svg>`;
  return s;
}

function clamp(n,min,max){ return Math.max(min,Math.min(max,n)); }

window.BuildingArt = { roofSVG, midSVG, groundSVG };
})();
