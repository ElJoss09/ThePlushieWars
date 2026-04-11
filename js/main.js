import { Game } from "./game.js";
import { Tower, TOWER_DEFS } from "./entities/Tower.js";
import { MAPS, MAP_LIST } from "./entities/Map.js";
import { WAVE_DEFINITIONS } from "./entities/Wave.js";

const COZY_IMG = (type) => `assets/images/enemies/${type}.svg`;
const MIN_DIST_PATH = 42;
const MIN_DIST_TOWER = 52;

let game = null;
let currentMap = null;
let selectedType = null;
let gameInterval = null;
let resolvedPath = [];
let castlePos = { x: 0, y: 0 };

window.startGame = startGame;
window.selectTower = selectTower;
window.undo = undoTower;
window.redo = redoTower;
window.startNextWave = sendWave;
window.goToMenu = goToMenu;

// ── Menú ─────────────────────────────────────────────────────
const MAP_ICONS = { Lava: "🌋", Forest: "🌲", Galaxy: "🌌", Candy: "🍬" };
const MAP_DESC = {
  Lava: "Desafíos de fuego",
  Forest: "Entre los árboles",
  Galaxy: "Invasores cósmicos",
  Candy: "Peligrosamente dulce",
};

window.addEventListener("DOMContentLoaded", () => {
  MAP_LIST.forEach((name) => {
    const map = MAPS[name];
    const btn = document.createElement("button");
    btn.className = `map-btn ${name.toLowerCase()}-btn`;
    btn.innerHTML = `<span class="map-icon">${MAP_ICONS[name]}</span><span class="map-name">${map.name}</span><span class="map-desc">${MAP_DESC[name]}</span>`;
    btn.onclick = () => startGame(name);
    document.getElementById("map-grid").appendChild(btn);
  });
  WAVE_DEFINITIONS.forEach((def) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${def.number}</td><td>${def.count}${def.boss ? " + 👹" : ""}</td><td>${def.hp}</td><td>${def.speed} px/t</td>`;
    document.getElementById("wave-preview").appendChild(tr);
  });
});

// ── Iniciar juego ─────────────────────────────────────────────
function startGame(mapName) {
  currentMap = MAPS[mapName] || MAPS.Lava;
  game = new Game(currentMap.enemyTheme);

  document.getElementById("map-selection").style.display = "none";
  document.getElementById("game-container").style.display = "flex";
  document.getElementById("game-over-overlay").style.display = "none";

  const mapEl = document.getElementById("map");
  mapEl.className = "";
  // Use SVG background for this map
  mapEl.style.backgroundImage = `url(assets/images/maps/${mapName.toLowerCase()}.svg)`;
  mapEl.style.backgroundSize = "cover";
  mapEl.style.backgroundPosition = "center";

  resolvePathPixels();
  drawPath();
  buildTowerPanel();
  mapEl.addEventListener("click", onMapClick);

  clearInterval(gameInterval);
  gameInterval = setInterval(tick, 33);

  log("🎮 " + currentMap.name + " — Coloca torres y envía oleadas.", "info");
  updateHUD();
}

// ── Path ──────────────────────────────────────────────────────
function resolvePathPixels() {
  const mapEl = document.getElementById("map");
  const W = mapEl.offsetWidth,
    H = mapEl.offsetHeight;
  resolvedPath = currentMap.path.map((p) => ({
    x: (p.xPct / 100) * W,
    y: (p.yPct / 100) * H,
  }));
  castlePos = resolvedPath[resolvedPath.length - 1];
}

function drawPath() {
  const svg = document.getElementById("path-svg");
  svg.innerHTML = "";
  // Don't draw visible path lines — the map background already shows the road
  // Only draw the spawn and castle markers
  addMarker(svg, resolvedPath[0], "🚩", "path-start");
  addMarker(svg, resolvedPath[resolvedPath.length - 1], "🏰", "path-end");
}

function addMarker(svg, pt, emoji, cls) {
  const fo = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "foreignObject",
  );
  fo.setAttribute("x", pt.x - 22);
  fo.setAttribute("y", pt.y - 22);
  fo.setAttribute("width", 44);
  fo.setAttribute("height", 44);
  fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="path-marker ${cls}">${emoji}</div>`;
  svg.appendChild(fo);
}

// ── Torres ─────────────────────────────────────────────────────
function buildTowerPanel() {
  const list = document.getElementById("tower-list");
  list.innerHTML = "";
  currentMap.towerTypes.forEach((type, idx) => {
    const def = TOWER_DEFS[type];
    const roleLbl = { basic: "Disparo", slow: "Ralentiza", area: "Área" }[
      def.role
    ];
    const btn = document.createElement("button");
    btn.className = "tower-btn";
    btn.id = "btn-tower-" + idx;
    btn.innerHTML = `
      <img src="${def.img}" class="tower-btn-img" alt="${def.label}">
      <div class="tower-info">
        <span class="tower-name">${def.label}</span>
        <span class="tower-stats">⚔️${def.damage} · 📡${def.range} · [${roleLbl}]</span>
        <span class="tower-stats">🔫 ${def.maxAmmo} balas</span>
      </div>`;
    btn.onclick = () => selectTower(type, idx);
    list.appendChild(btn);
  });
  selectTower(currentMap.towerTypes[0], 0);
}

function selectTower(type, idx) {
  selectedType = type;
  document
    .querySelectorAll(".tower-btn")
    .forEach((b) => b.classList.remove("selected"));
  document.getElementById("btn-tower-" + idx)?.classList.add("selected");
}

// ── Validación ────────────────────────────────────────────────
function isValidPlacement(x, y) {
  for (let i = 0; i < resolvedPath.length - 1; i++) {
    const A = resolvedPath[i],
      B = resolvedPath[i + 1];
    if (distPtSeg(x, y, A.x, A.y, B.x, B.y) < MIN_DIST_PATH) return false;
  }
  for (const t of game.towers) {
    if (Math.hypot(x - t.x, y - t.y) < MIN_DIST_TOWER) return false;
  }
  return true;
}

function distPtSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function onMapClick(e) {
  if (!game || !selectedType) return;
  const rect = document.getElementById("map").getBoundingClientRect();
  const x = e.clientX - rect.left,
    y = e.clientY - rect.top;
  if (!isValidPlacement(x, y)) {
    showPlacementError(x, y);
    log("❌ Muy cerca del camino u otra torre.", "bad");
    return;
  }
  const tower = new Tower(selectedType, x, y);
  game.placeTower(tower);
  renderTower(tower);
  log(`🏰 ${tower.label} · 🔫${tower.ammo}`, "good");
  updateAmmoDisplay();
}

function undoTower() {
  const t = game.undo();
  if (t) {
    document.getElementById("tower-" + t.id)?.remove();
    document.getElementById("ring-" + t.id)?.remove();
    log(`↩️ ${t.label} eliminado`, "bad");
    updateAmmoDisplay();
  }
}

function redoTower() {
  const t = game.redo();
  if (t) {
    renderTower(t);
    log(`↪️ ${t.label} restaurado`, "good");
    updateAmmoDisplay();
  }
}

function renderTower(tower) {
  const mapEl = document.getElementById("map");
  const r = tower.rangeRadius();

  const ring = document.createElement("div");
  ring.className = "tower-range-ring";
  ring.id = "ring-" + tower.id;
  ring.style.cssText = `width:${r * 2}px;height:${r * 2}px;left:${tower.x}px;top:${tower.y}px;border-color:${tower.color}55;`;
  mapEl.appendChild(ring);

  const div = document.createElement("div");
  div.className = "tower";
  div.id = "tower-" + tower.id;
  div.style.cssText = `left:${tower.x}px;top:${tower.y}px;`;
  div.title = `${tower.label}\n⚔️${tower.damage} 📡${tower.range} 🔫${tower.ammo}`;

  const img = document.createElement("img");
  img.src = tower.img;
  img.className = "tower-svg-img";
  img.alt = tower.label;
  div.appendChild(img);

  const bar = document.createElement("div");
  bar.className = "tower-ammo-bar";
  const fill = document.createElement("div");
  fill.className = "tower-ammo-fill";
  fill.style.cssText = "width:100%;background:#4ade80;";
  bar.appendChild(fill);
  div.appendChild(bar);
  mapEl.appendChild(div);
}

function updateAmmoDisplay() {
  game.towers.forEach((t) => {
    const el = document.getElementById("tower-" + t.id);
    const fill = el?.querySelector(".tower-ammo-fill");
    if (!fill) return;
    const pct = (t.ammo / t.maxAmmo) * 100;
    fill.style.width = pct + "%";
    fill.style.background =
      pct > 50 ? "#4ade80" : pct > 20 ? "#facc15" : "#f87171";
    el.classList.toggle("no-ammo", t.ammo <= 0);
  });
}

function showPlacementError(x, y) {
  const el = document.createElement("div");
  el.className = "placement-error";
  el.textContent = "✗";
  el.style.cssText = `left:${x}px;top:${y}px;`;
  document.getElementById("map").appendChild(el);
  setTimeout(() => el.remove(), 600);
}

// ── Oleadas — sin fase previa ─────────────────────────────────
function sendWave() {
  if (!game) return;
  if (game.waveActive) {
    log("⚠️ ¡Oleada en curso!", "bad");
    return;
  }
  if (game.waveQueue.isEmpty()) {
    log("🎉 ¡Todas las oleadas enviadas!", "info");
    return;
  }
  const wave = game.spawnNextWave();
  log(
    `🌊 Oleada ${wave.number}: ${wave.count} enemigos · HP ${wave.hp}${wave.hasBoss ? " 👹 BOSS!" : ""}`,
    "bad",
  );
  updateHUD();
}

// ── Tick ──────────────────────────────────────────────────────
function tick() {
  if (!game) return;
  const { killed, escaped, hits } = game.tick(resolvedPath);

  hits.forEach((h) => {
    spawnProjectile(h.towerX, h.towerY, h.x, h.y, h.projectile, h.color);
    showFloatingText(
      h.x,
      h.y - 18,
      `-${h.damage}`,
      h.isSlowed ? "#93c5fd" : "#facc15",
    );
  });
  killed.forEach((c) => {
    spawnExplosion(c.x, c.y, c.isBoss);
    showFloatingText(c.x, c.y - 28, c.isBoss ? "+100💀" : "+10", "#4ade80");
  });
  escaped.forEach(({ cozy, dmg }) => {
    showFloatingText(castlePos.x, castlePos.y - 28, `-${dmg} HP`, "#f87171");
    shakeCastle();
  });

  renderEnemies();
  updateHUD();
  updateAmmoDisplay();
  if (killed.length > 0) flashTowers();

  if (game.gameOver) {
    clearInterval(gameInterval);
    showEndScreen(false);
    return;
  }
  if (
    game.waveQueue.isEmpty() &&
    !game.waveActive &&
    game.enemyQueue.isEmpty() &&
    game.currentWave > 0
  ) {
    clearInterval(gameInterval);
    showEndScreen(true);
  }
}

// ── Render enemigos ───────────────────────────────────────────
function renderEnemies() {
  const mapEl = document.getElementById("map");
  mapEl.querySelectorAll(".cozy").forEach((el) => el.remove());
  for (const cozy of game.enemyQueue.items) {
    if (cozy._spawnDelay > 0) continue;
    const div = document.createElement("div");
    div.className =
      "cozy" +
      (cozy.isBoss ? " boss-cozy" : "") +
      (cozy.isSlowed() ? " slowed" : "");
    div.style.cssText = `left:${cozy.x}px;top:${cozy.y}px;`;
    const img = document.createElement("img");
    img.src = COZY_IMG(cozy.type);
    img.className = "cozy-img";
    div.appendChild(img);
    const hpBar = document.createElement("div");
    hpBar.className = "cozy-hp-bar";
    const fill = document.createElement("div");
    const pct = cozy.healthPercent();
    fill.className =
      "cozy-hp-fill" + (pct < 0.3 ? " low" : pct < 0.6 ? " medium" : "");
    fill.style.width = pct * 100 + "%";
    hpBar.appendChild(fill);
    div.appendChild(hpBar);
    if (cozy.isSlowed()) {
      const si = document.createElement("div");
      si.className = "slow-icon";
      si.textContent = "❄️";
      div.appendChild(si);
    }
    mapEl.appendChild(div);
  }
}

// ── Efectos ───────────────────────────────────────────────────
function spawnProjectile(fx, fy, tx, ty, emoji, color) {
  const proj = document.createElement("div");
  proj.className = "projectile";
  proj.textContent = emoji;
  proj.style.cssText = `left:${fx}px;top:${fy}px;color:${color};`;
  document.getElementById("map").appendChild(proj);
  proj.animate(
    [
      { left: fx + "px", top: fy + "px", opacity: 1 },
      { left: tx + "px", top: ty + "px", opacity: 0.5 },
    ],
    { duration: 200, easing: "linear", fill: "forwards" },
  ).onfinish = () => proj.remove();
}

function spawnExplosion(x, y, isBoss = false) {
  const mapEl = document.getElementById("map");
  const exp = document.createElement("div");
  exp.className = "explosion" + (isBoss ? " boss-explosion" : "");
  exp.style.cssText = `left:${x}px;top:${y}px;`;
  for (let i = 0; i < (isBoss ? 12 : 6); i++) {
    const p = document.createElement("div");
    p.className = "exp-particle";
    exp.appendChild(p);
  }
  const c = document.createElement("div");
  c.className = "exp-center";
  c.textContent = isBoss ? "💥👹💥" : "💥";
  exp.appendChild(c);
  mapEl.appendChild(exp);
  setTimeout(() => exp.remove(), 800);
}

function showFloatingText(x, y, text, color = "#fff") {
  const el = document.createElement("div");
  el.className = "floating-text";
  el.textContent = text;
  el.style.cssText = `left:${x}px;top:${y}px;color:${color};`;
  document.getElementById("map").appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function shakeCastle() {
  const m = document.getElementById("map");
  m.classList.remove("castle-shake");
  void m.offsetWidth;
  m.classList.add("castle-shake");
  setTimeout(() => m.classList.remove("castle-shake"), 500);
}

function flashTowers() {
  game.towers.forEach((t) => {
    const el = document.getElementById("tower-" + t.id);
    if (el && t.ammo > 0) {
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    }
  });
}

function updateHUD() {
  document.getElementById("health").textContent = game.playerHealth;
  document.getElementById("wave").textContent = game.currentWave || "-";
  document.getElementById("score").textContent = game.score;
  document.getElementById("cozy-count").textContent = game.enemyQueue.size();
  const hp = game.playerHealth;
  document.getElementById("health").style.color =
    hp > 60 ? "#4ade80" : hp > 30 ? "#facc15" : "#f87171";
}

function showEndScreen(win) {
  document.getElementById("overlay-icon").textContent = win ? "🎉" : "💀";
  document.getElementById("overlay-title").textContent = win
    ? "¡Ganaste!"
    : "¡Juego Terminado!";
  document.getElementById("overlay-msg").textContent = win
    ? "¡Base defendida con éxito!"
    : "¡Los enemigos llegaron a tu base!";
  document.getElementById("overlay-score").textContent = game.score;
  document.getElementById("game-over-overlay").style.display = "flex";
}

function goToMenu() {
  clearInterval(gameInterval);
  game = null;
  document.getElementById("game-container").style.display = "none";
  document.getElementById("game-over-overlay").style.display = "none";
  document.getElementById("map-selection").style.display = "flex";
  const m = document.getElementById("map");
  m.className = "";
  m.style.backgroundImage = "";
  m.innerHTML =
    '<svg id="path-svg" width="100%" height="100%" style="position:absolute;top:0;left:0;pointer-events:none;z-index:1;"></svg>';
}

function log(msg, type = "info") {
  const logEl = document.getElementById("event-log");
  const e = document.createElement("div");
  e.className = "log-entry " + type;
  e.textContent = msg;
  logEl.prepend(e);
  while (logEl.children.length > 30) logEl.lastChild.remove();
}
