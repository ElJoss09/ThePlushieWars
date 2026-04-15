/**
 * main.js - Controlador principal
 * Coordina Game, HUD, Menu, Tutorial y Audio.
 */
import { Game } from "./game.js";
import { Tower, TOWER_DEFS } from "./entities/Tower.js";
import { MAPS } from "./entities/Map.js";
import { HUD } from "./ui/hud.js";
import { Menu } from "./ui/menu.js";
import { Tutorial } from "./ui/tutorial.js";
import { Audio } from "./audio.js";

const IMG_ENEMY = (type) => `assets/images/enemies/${type}.svg`;
const IMG_MAP = (name) => `assets/images/maps/${name.toLowerCase()}.svg`;
const IMG_PORTAL = (theme) => `assets/images/portal/${theme}_portal.svg`;
const IMG_CASTLE = () => `assets/images/portal/castle.svg`;

const MIN_DIST_PATH = 42;
const MIN_DIST_TOWER = 52;

let game = null;
let currentMap = null;
let selectedType = null;
let gameInterval = null;
let resolvedPath = [];
let castlePos = { x: 0, y: 0 };
let spawnPos = { x: 0, y: 0 };
let paused = false;

const hud = new HUD();
const menu = new Menu(startGame);
const tutorial = new Tutorial();

// Exponer globales para onclick del HTML
window.selectTower = selectTower;
window.undo = undoTower;
window.redo = redoTower;
window.startNextWave = sendWave;
window.goToMenu = goToMenu;
window.openTutorial = () => {
  Audio.playClick();
  tutorial.show();
};
window.nextTutStep = () => {
  Audio.playClick();
  tutorial.next();
};
window.prevTutStep = () => {
  Audio.playClick();
  tutorial.prev();
};
window.togglePause = () => togglePause();

// Activar audio en el primer clic
document.addEventListener(
  "pointerdown",
  () => {
    Audio.init();
    if (!game) Audio.startMenuBGM();
  },
  { once: true },
);

window.addEventListener("DOMContentLoaded", () => menu.init());

// Reposicionar torres si la ventana cambia de tamaño
window.addEventListener("resize", () => {
  if (!game || !currentMap) return;
  const mapEl = document.getElementById("map");
  const W = mapEl.offsetWidth,
    H = mapEl.offsetHeight;
  if (!W || !H) return;
  resolvePathPixels();
  drawMapDecorations();
  game.towers.forEach((t) => {
    if (t.xPct !== undefined) {
      t.x = t.xPct * W;
      t.y = t.yPct * H;
      const el = document.getElementById("tower-" + t.id);
      const ring = document.getElementById("ring-" + t.id);
      if (el) {
        el.style.left = t.x + "px";
        el.style.top = t.y + "px";
      }
      if (ring) {
        ring.style.left = t.x + "px";
        ring.style.top = t.y + "px";
      }
    }
  });
});

// ── Iniciar juego ─────────────────────────────────────────
function startGame(mapName) {
  Audio.playClick();
  Audio.stopBGM();
  Audio.startGameBGM();

  currentMap = MAPS[mapName] || MAPS.Lava;
  game = new Game(currentMap.enemyTheme, currentMap.maxTowers);
  paused = false;

  menu.hide();
  hud.hideEndScreen();
  hidePauseOverlay();

  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.style.backgroundImage = `url(${IMG_MAP(mapName)})`;
  mapEl.style.backgroundSize = "cover";
  mapEl.style.backgroundPosition = "center";

  resolvePathPixels();
  drawMapDecorations();
  buildTowerPanel();

  mapEl.removeEventListener("click", onMapClick);
  mapEl.addEventListener("click", onMapClick);

  clearInterval(gameInterval);
  gameInterval = setInterval(tick, 33);

  hud.log(
    `🎮 ${currentMap.name} — Máx. ${currentMap.maxTowers} torres`,
    "info",
  );
  hud.log(
    `📋 ${game.waveList.length} oleadas · ¡Coloca torres y envía!`,
    "info",
  );
  hud.update(game);

  // Mostrar tutorial la primera vez
  setTimeout(() => tutorial.show(), 300);
}

// ── Path ──────────────────────────────────────────────────
function resolvePathPixels() {
  const mapEl = document.getElementById("map");
  const W = mapEl.offsetWidth,
    H = mapEl.offsetHeight;
  resolvedPath = currentMap.path.map((p) => ({
    x: (p.xPct / 100) * W,
    y: (p.yPct / 100) * H,
  }));
  spawnPos = resolvedPath[0];
  castlePos = resolvedPath[resolvedPath.length - 1];
}

function drawMapDecorations() {
  const svg = document.getElementById("path-svg");
  svg.innerHTML = "";
  addImageMarker(
    svg,
    spawnPos,
    IMG_PORTAL(currentMap.enemyTheme),
    "portal-spawn",
    56,
  );
  addImageMarker(svg, castlePos, IMG_CASTLE(), "castle-marker", 60);
}

function addImageMarker(svg, pt, imgSrc, cls, size) {
  const half = size / 2;
  const fo = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "foreignObject",
  );
  fo.setAttribute("x", pt.x - half);
  fo.setAttribute("y", pt.y - half);
  fo.setAttribute("width", size);
  fo.setAttribute("height", size);
  fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" class="map-marker ${cls}">
    <img src="${imgSrc}" width="${size}" height="${size}" alt="${cls}" onerror="this.style.display='none'">
  </div>`;
  svg.appendChild(fo);
}

// ── Panel de torres ───────────────────────────────────────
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
    btn.title = def.desc;
    btn.innerHTML = `
      <img src="${def.img}" class="tower-btn-img" alt="${def.label}" onerror="this.style.display='none'">
      <div class="tower-info">
        <span class="tower-name">${def.label}</span>
        <span class="tower-stats">⚔️${def.damage} · 📡${def.range} · [${roleLbl}]</span>
        <span class="tower-stats">🔫 ${def.maxAmmo} balas</span>
      </div>`;
    btn.addEventListener("click", () => selectTower(type, idx));
    list.appendChild(btn);
  });
  selectTower(currentMap.towerTypes[0], 0);
}

function selectTower(type, idx) {
  Audio.playClick();
  selectedType = type;
  document
    .querySelectorAll(".tower-btn")
    .forEach((b) => b.classList.remove("selected"));
  document.getElementById("btn-tower-" + idx)?.classList.add("selected");
  const def = TOWER_DEFS[type];
  if (def)
    document.getElementById("map-hint").textContent =
      `🏰 ${def.label}: ${def.desc}`;
}

// ── Validación ────────────────────────────────────────────
function isValidPlacement(x, y) {
  for (let i = 0; i < resolvedPath.length - 1; i++) {
    const A = resolvedPath[i],
      B = resolvedPath[i + 1];
    if (distPointToSegment(x, y, A.x, A.y, B.x, B.y) < MIN_DIST_PATH)
      return false;
  }
  for (const t of game.towers)
    if (Math.hypot(x - t.x, y - t.y) < MIN_DIST_TOWER) return false;
  return true;
}

function distPointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function onMapClick(e) {
  if (!game || !selectedType || paused) return;
  const rect = document.getElementById("map").getBoundingClientRect();
  const x = e.clientX - rect.left,
    y = e.clientY - rect.top;

  if (game.towerStack.size() >= game.maxTowers) {
    hud.showLimitError(x, y);
    hud.log(`⛔ Límite: máx. ${game.maxTowers} torres en este mapa.`, "bad");
    return;
  }
  if (!isValidPlacement(x, y)) {
    hud.showPlacementError(x, y);
    hud.log("❌ Posición inválida: muy cerca del camino u otra torre.", "bad");
    return;
  }

  const tower = new Tower(selectedType, x, y);
  // Guardar porcentaje para reposicionamiento responsive
  const mapEl = document.getElementById("map");
  tower.xPct = x / mapEl.offsetWidth;
  tower.yPct = y / mapEl.offsetHeight;

  game.placeTower(tower);
  renderTower(tower);
  Audio.playPlace();
  hud.log(
    `🏰 ${tower.label} · 🔫${tower.ammo} · Torres: ${game.towerStack.size()}/${game.maxTowers}`,
    "good",
  );
  hud.updateAmmo(game.towers);
  hud.update(game);
}

// ── Undo / Redo ───────────────────────────────────────────
function undoTower() {
  const t = game.undo();
  if (t) {
    document.getElementById("tower-" + t.id)?.remove();
    document.getElementById("ring-" + t.id)?.remove();
    Audio.playUndo();
    hud.log(
      `↩️ ${t.label} eliminado · Torres: ${game.towerStack.size()}/${game.maxTowers}`,
      "bad",
    );
    hud.updateAmmo(game.towers);
    hud.update(game);
  } else hud.log("⚠️ Nada que deshacer.", "info");
}

function redoTower() {
  if (game.towerStack.size() >= game.maxTowers) {
    hud.log(`⛔ Límite de ${game.maxTowers} torres alcanzado.`, "bad");
    return;
  }
  const t = game.redo();
  if (t) {
    renderTower(t);
    Audio.playPlace();
    hud.log(
      `↪️ ${t.label} restaurado · Torres: ${game.towerStack.size()}/${game.maxTowers}`,
      "good",
    );
    hud.updateAmmo(game.towers);
    hud.update(game);
  } else hud.log("⚠️ Nada que rehacer.", "info");
}

// ── Render de torre ───────────────────────────────────────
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
  div.title = `${tower.label}\n${tower.desc}\n⚔️${tower.damage}  📡${tower.range}  🔫${tower.ammo}/${tower.maxAmmo}`;

  const img = document.createElement("img");
  img.src = tower.img;
  img.className = "tower-svg-img";
  img.alt = tower.label;
  img.onerror = () => {
    img.style.display = "none";
    div.style.fontSize = "22px";
    div.prepend(document.createTextNode(tower.projectile));
  };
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

// ── Oleadas ───────────────────────────────────────────────
function sendWave() {
  if (!game || paused) return;
  if (game.waveActive) {
    hud.log("⚠️ ¡Oleada en curso!", "bad");
    return;
  }
  if (game.waveQueue.isEmpty()) {
    hud.log("🎉 ¡Todas las oleadas enviadas!", "info");
    return;
  }
  const wave = game.spawnNextWave();
  Audio.playWave();
  hud.log(
    `🌊 Oleada ${wave.number}/${game.waveList.length}: ${wave.count} Cozies · HP ${wave.hp}${wave.hasBoss ? " 👹 BOSS!" : ""}`,
    "bad",
  );
  hud.update(game);
}

// ── Pausa ─────────────────────────────────────────────────
function togglePause() {
  if (!game) return;
  Audio.playClick();
  paused = !paused;
  if (paused) {
    clearInterval(gameInterval);
    showPauseOverlay();
  } else {
    gameInterval = setInterval(tick, 33);
    hidePauseOverlay();
  }
}

function showPauseOverlay() {
  const el = document.getElementById("pause-overlay");
  if (el) el.style.display = "flex";
}

function hidePauseOverlay() {
  const el = document.getElementById("pause-overlay");
  if (el) el.style.display = "none";
}

// ── Game Loop ─────────────────────────────────────────────
function tick() {
  if (!game || paused) return;
  const { killed, escaped, hits, depletedTowers } = game.tick(resolvedPath);

  hits.forEach((h) => {
    hud.spawnProjectile(h.towerX, h.towerY, h.x, h.y, h.projectile, h.color);
    hud.showFloatingText(
      h.x,
      h.y - 18,
      `-${h.damage}`,
      h.isSlowed ? "#93c5fd" : "#facc15",
    );
    Audio.playHit();
  });

  killed.forEach((cozy) => {
    hud.spawnExplosion(cozy.x, cozy.y, cozy.isBoss);
    hud.showFloatingText(
      cozy.x,
      cozy.y - 28,
      cozy.isBoss ? "+100💀" : "+10",
      "#4ade80",
    );
    cozy.isBoss ? Audio.playBossExp() : Audio.playExplosion();
  });

  depletedTowers.forEach((t) => {
    hud.removeTower(t.id);
    hud.log(`💨 ${t.label} agotada — desapareció del mapa.`, "info");
  });

  escaped.forEach(({ cozy, dmg }) => {
    hud.showFloatingText(
      castlePos.x,
      castlePos.y - 30,
      `-${dmg} HP`,
      "#f87171",
    );
    hud.shakeCastle();
    Audio.playCastle();
  });

  renderEnemies();
  hud.update(game);
  hud.updateAmmo(game.towers);
  if (killed.length > 0) hud.flashTowers(game.towers);

  if (game.gameOver) {
    clearInterval(gameInterval);
    Audio.stopBGM();
    Audio.playDefeat();
    hud.showEndScreen(false, game);
    return;
  }
  if (
    game.waveQueue.isEmpty() &&
    !game.waveActive &&
    game.enemyQueue.isEmpty() &&
    game.currentWave > 0
  ) {
    clearInterval(gameInterval);
    Audio.stopBGM();
    Audio.playVictory();
    hud.showEndScreen(true, game);
  }
}

// ── Render de enemigos ────────────────────────────────────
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
    img.src = IMG_ENEMY(cozy.type);
    img.className = "cozy-img";
    img.onerror = () => (img.style.display = "none");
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

// ── Menú ──────────────────────────────────────────────────
function goToMenu() {
  clearInterval(gameInterval);
  Audio.stopBGM();
  Audio.playClick();
  Audio.startMenuBGM();
  game = null;
  paused = false;
  hidePauseOverlay();
  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.style.backgroundImage = "";
  mapEl.innerHTML =
    '<svg id="path-svg" width="100%" height="100%" style="position:absolute;top:0;left:0;pointer-events:none;z-index:1;"></svg>';
  menu.show();
}
