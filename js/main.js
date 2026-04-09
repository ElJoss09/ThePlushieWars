import { Game } from "./game.js";
import { Tower } from "./entities/Tower.js";
import { MAPS, MAP_LIST } from "./entities/Map.js";
import { WAVE_DEFINITIONS } from "./entities/Wave.js";

// Lista secuencial de imágenes por tipo de Cozy
const COZY_IMAGES = {
  slime: "assets/images/slime.svg",
  leafy: "assets/images/leafy.svg",
  astral: "assets/images/astral.svg",
  gummy: "assets/images/gummy.svg",
};

let game = null;
let currentMap = null;
let selectedType = "basic";
let gameInterval = null;
let resolvedPath = []; // path en píxeles reales

window.startGame = startGame;
window.selectTower = selectTower;
window.undo = undoTower;
window.redo = redoTower;
window.startNextWave = sendWave;
window.goToMenu = goToMenu;

// ─── Poblar menú dinámicamente desde MAP_LIST ───────────────
const MAP_ICONS = { Lava: "🌋", Forest: "🌲", Galaxy: "🌌", Candy: "🍬" };
const MAP_DESC = {
  Lava: "Desafíos de fuego",
  Forest: "Escóndete entre los árboles",
  Galaxy: "Invasores cósmicos de peluche",
  Candy: "Peligrosamente dulce",
};

window.addEventListener("DOMContentLoaded", () => {
  const grid = document.getElementById("map-grid");
  MAP_LIST.forEach((name) => {
    const map = MAPS[name];
    const btn = document.createElement("button");
    btn.className = `map-btn ${name.toLowerCase()}-btn`;
    btn.innerHTML = `
      <span class="map-icon">${MAP_ICONS[name]}</span>
      <span class="map-name">${map.name}</span>
      <span class="map-desc">${MAP_DESC[name]}</span>`;
    btn.onclick = () => startGame(name);
    grid.appendChild(btn);
  });

  // Poblar tabla de oleadas en el menú
  const waveTable = document.getElementById("wave-preview");
  WAVE_DEFINITIONS.forEach((def) => {
    const row = document.createElement("tr");
    row.innerHTML = `<td>${def.number}</td><td>${def.count}</td><td>${def.hp}</td><td>${def.speed} px/tick</td>`;
    waveTable.appendChild(row);
  });
});

// ─── Iniciar juego ──────────────────────────────────────────
function startGame(mapName) {
  game = new Game();
  currentMap = MAPS[mapName] || MAPS.Lava;

  document.getElementById("map-selection").style.display = "none";
  document.getElementById("game-container").style.display = "flex";
  document.getElementById("game-over-overlay").style.display = "none";

  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.classList.add(currentMap.cssClass);

  resolvePathPixels();
  drawPath();
  mapEl.addEventListener("click", onMapClick);

  clearInterval(gameInterval);
  gameInterval = setInterval(tick, 200); // tick rápido para movimiento suave

  log("🎮 Juego iniciado en " + currentMap.name, "info");
  log("📋 Coloca torres y luego envía una oleada.", "info");
  selectTower("basic");
  updateHUD();
}

// ─── Path en píxeles reales ─────────────────────────────────
function resolvePathPixels() {
  const mapEl = document.getElementById("map");
  const W = mapEl.offsetWidth;
  const H = mapEl.offsetHeight;
  resolvedPath = currentMap.path.map((p) => ({
    x: (p.xPct / 100) * W,
    y: (p.yPct / 100) * H,
  }));
}

function drawPath() {
  const svg = document.getElementById("path-svg");
  svg.innerHTML = "";
  const pts = resolvedPath.map((p) => `${p.x},${p.y}`).join(" ");

  const shadow = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "polyline",
  );
  shadow.setAttribute("points", pts);
  shadow.setAttribute("class", "path-line-solid");
  svg.appendChild(shadow);

  const dashed = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "polyline",
  );
  dashed.setAttribute("points", pts);
  dashed.setAttribute("class", "path-line");
  svg.appendChild(dashed);

  addMarker(svg, resolvedPath[0], "🚩", "path-start");
  addMarker(svg, resolvedPath[resolvedPath.length - 1], "🏠", "path-end");
}

function addMarker(svg, pt, emoji, cls) {
  const fo = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "foreignObject",
  );
  fo.setAttribute("x", pt.x - 18);
  fo.setAttribute("y", pt.y - 18);
  fo.setAttribute("width", 36);
  fo.setAttribute("height", 36);
  fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="path-marker ${cls}">${emoji}</div>`;
  svg.appendChild(fo);
}

// ─── Torres ─────────────────────────────────────────────────
function onMapClick(e) {
  const mapEl = document.getElementById("map");
  const rect = mapEl.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const tower = new Tower(selectedType, x, y);
  game.placeTower(tower);
  renderTower(tower);
  log(
    `🏰 ${tower.label} colocado en (${Math.round(x)}, ${Math.round(y)})`,
    "good",
  );
}

function selectTower(type) {
  selectedType = type;
  document
    .querySelectorAll(".tower-btn")
    .forEach((b) => b.classList.remove("selected"));
  document.getElementById("btn-" + type)?.classList.add("selected");
}

function undoTower() {
  const t = game.undo();
  if (t) {
    document.getElementById("tower-" + t.id)?.remove();
    document.getElementById("ring-" + t.id)?.remove();
    log(`↩️ Deshecho: ${t.label} eliminado`, "bad");
  }
}

function redoTower() {
  const t = game.redo();
  if (t) {
    renderTower(t);
    log(`↪️ Rehecho: ${t.label} colocado`, "good");
  }
}

function renderTower(tower) {
  const mapEl = document.getElementById("map");

  const ring = document.createElement("div");
  ring.className = "tower-range-ring";
  ring.id = "ring-" + tower.id;
  const r = tower.rangeRadius();
  ring.style.width = r * 2 + "px";
  ring.style.height = r * 2 + "px";
  ring.style.left = tower.x + "px";
  ring.style.top = tower.y + "px";
  mapEl.appendChild(ring);

  const div = document.createElement("div");
  div.className = "tower";
  div.id = "tower-" + tower.id;
  div.textContent = tower.emoji;
  div.style.left = tower.x + "px";
  div.style.top = tower.y + "px";
  div.title = `${tower.label} | Daño: ${tower.damage} · Rango: ${tower.range}`;
  mapEl.appendChild(div);
}

// ─── Oleadas ────────────────────────────────────────────────
function sendWave() {
  if (game.waveActive) {
    log("⚠️ ¡Ya hay una oleada en curso!", "bad");
    return;
  }
  if (game.waveQueue.isEmpty()) {
    log("🎉 ¡Todas las oleadas completadas!", "info");
    return;
  }
  const wave = game.spawnNextWave();
  log(
    `🌊 ¡Oleada ${wave.number}! ${wave.count} Cozies · HP ${wave.hp} · Vel ${wave.speed}`,
    "bad",
  );
  updateHUD();
}

// ─── Tick ───────────────────────────────────────────────────
function tick() {
  if (!game) return;

  const { killed, escaped } = game.tick(resolvedPath);

  if (killed > 0)
    log(`💥 ¡${killed} Cozy(s) eliminado(s)! +${killed * 10} pts`, "good");
  if (escaped > 0)
    log(`😱 ¡${escaped} Cozy(s) escapó! -${escaped * 15} vida`, "bad");

  renderEnemies();
  updateHUD();
  if (killed > 0) flashTowers();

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

// ─── Render enemigos con imagen SVG ─────────────────────────
function renderEnemies() {
  const mapEl = document.getElementById("map");
  mapEl.querySelectorAll(".cozy").forEach((el) => el.remove());

  for (const cozy of game.enemyQueue.items) {
    if (cozy._spawnDelay > 0) continue;

    const div = document.createElement("div");
    div.className = "cozy";
    div.style.left = cozy.x + "px";
    div.style.top = cozy.y + "px";

    const img = document.createElement("img");
    img.src = COZY_IMAGES[cozy.type];
    img.alt = cozy.type;
    img.className = "cozy-img";
    div.appendChild(img);

    const hpBar = document.createElement("div");
    hpBar.className = "cozy-hp-bar";
    const hpFill = document.createElement("div");
    const pct = cozy.healthPercent();
    hpFill.className =
      "cozy-hp-fill" + (pct < 0.3 ? " low" : pct < 0.6 ? " medium" : "");
    hpFill.style.width = pct * 100 + "%";
    hpBar.appendChild(hpFill);
    div.appendChild(hpBar);

    mapEl.appendChild(div);
  }
}

function flashTowers() {
  document.querySelectorAll(".tower").forEach((el) => {
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
  });
}

function updateHUD() {
  document.getElementById("health").textContent = game.playerHealth;
  document.getElementById("wave").textContent = game.currentWave || "-";
  document.getElementById("score").textContent = game.score;
  document.getElementById("cozy-count").textContent = game.enemyQueue.size();
}

function showEndScreen(win) {
  document.getElementById("overlay-icon").textContent = win ? "🎉" : "💀";
  document.getElementById("overlay-title").textContent = win
    ? "¡Ganaste!"
    : "¡Juego Terminado!";
  document.getElementById("overlay-msg").textContent = win
    ? "¡Todos los Cozies han sido derrotados! ¡Tu base está segura!"
    : "¡Los Cozies llegaron a tu base!";
  document.getElementById("overlay-score").textContent = game.score;
  document.getElementById("game-over-overlay").style.display = "flex";
}

function goToMenu() {
  clearInterval(gameInterval);
  game = null;
  document.getElementById("game-container").style.display = "none";
  document.getElementById("game-over-overlay").style.display = "none";
  document.getElementById("map-selection").style.display = "flex";
  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.innerHTML =
    '<svg id="path-svg" width="100%" height="100%" style="position:absolute;top:0;left:0;pointer-events:none;z-index:1;"></svg>';
}

function log(msg, type = "info") {
  const logEl = document.getElementById("event-log");
  const entry = document.createElement("div");
  entry.className = "log-entry " + type;
  entry.textContent = msg;
  logEl.prepend(entry);
  while (logEl.children.length > 30) logEl.lastChild.remove();
}
