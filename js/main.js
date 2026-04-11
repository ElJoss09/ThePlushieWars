/**
 * main.js - Controlador principal del juego
 * Responsabilidad: coordinar Game, HUD y Menu. Manejar el loop de juego,
 * colocación de torres y comunicación entre módulos.
 */
import { Game } from "./game.js";
import { Tower, TOWER_DEFS } from "./entities/Tower.js";
import { MAPS } from "./entities/Map.js";
import { HUD } from "./ui/hud.js";
import { Menu } from "./ui/menu.js";

// ── Rutas de imágenes ────────────────────────────────────────
// IMPORTANTE: las rutas son relativas al index.html (raíz del proyecto)
const IMG_ENEMY = (type) => `assets/images/enemies/${type}.svg`;
const IMG_MAP = (name) => `assets/images/maps/${name.toLowerCase()}.svg`;

// ── Constantes de validación de colocación ───────────────────
const MIN_DIST_PATH = 42; // px mínimo desde cualquier segmento del camino
const MIN_DIST_TOWER = 52; // px mínimo entre torres

// ── Estado global del juego ──────────────────────────────────
let game = null;
let currentMap = null;
let selectedType = null;
let gameInterval = null;
let resolvedPath = [];
let castlePos = { x: 0, y: 0 };

// ── Instancias de UI ─────────────────────────────────────────
const hud = new HUD();
const menu = new Menu(startGame); // Menu llama a startGame cuando el usuario elige

// ── Exponer funciones globales para botones inline del HTML ──
window.selectTower = selectTower;
window.undo = undoTower;
window.redo = redoTower;
window.startNextWave = sendWave;
window.goToMenu = goToMenu;

// ── Inicializar cuando el DOM esté listo ─────────────────────
window.addEventListener("DOMContentLoaded", () => {
  menu.init(); // Menu construye la cuadrícula y la tabla de oleadas
});

// ── Iniciar juego ─────────────────────────────────────────────
function startGame(mapName) {
  currentMap = MAPS[mapName] || MAPS.Lava;
  game = new Game(currentMap.enemyTheme);

  menu.hide();
  hud.hideEndScreen();

  // Aplicar fondo SVG del mapa
  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.style.backgroundImage = `url(${IMG_MAP(mapName)})`;
  mapEl.style.backgroundSize = "cover";
  mapEl.style.backgroundPosition = "center";

  // Calcular path y dibujar marcadores
  resolvePathPixels();
  drawPathMarkers();

  // Construir panel de torres acorde al mapa
  buildTowerPanel();

  // Registrar click en el mapa para colocar torres
  // Eliminar listener previo para evitar duplicados
  mapEl.removeEventListener("click", onMapClick);
  mapEl.addEventListener("click", onMapClick);

  // Iniciar loop ~30 FPS
  clearInterval(gameInterval);
  gameInterval = setInterval(tick, 33);

  hud.log(
    "🎮 " + currentMap.name + " — Coloca torres y envía oleadas.",
    "info",
  );
  hud.update(game);
}

// ── Path en píxeles reales ────────────────────────────────────
function resolvePathPixels() {
  const mapEl = document.getElementById("map");
  const W = mapEl.offsetWidth;
  const H = mapEl.offsetHeight;
  resolvedPath = currentMap.path.map((p) => ({
    x: (p.xPct / 100) * W,
    y: (p.yPct / 100) * H,
  }));
  castlePos = resolvedPath[resolvedPath.length - 1];
}

function drawPathMarkers() {
  const svg = document.getElementById("path-svg");
  svg.innerHTML = "";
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

// ── Panel de torres (dinámico por mapa) ───────────────────────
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

    // RUTA CORRECTA: relativa a index.html
    btn.innerHTML = `
      <img src="${def.img}" class="tower-btn-img" alt="${def.label}"
           onerror="this.style.display='none'">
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
  selectedType = type;
  document
    .querySelectorAll(".tower-btn")
    .forEach((b) => b.classList.remove("selected"));
  document.getElementById("btn-tower-" + idx)?.classList.add("selected");
}

// ── Validación de colocación ──────────────────────────────────
/**
 * isValidPlacement(x, y)
 * Retorna false si:
 *  1. El punto está a menos de MIN_DIST_PATH px de cualquier segmento del camino
 *  2. El punto está a menos de MIN_DIST_TOWER px de cualquier torre existente
 */
function isValidPlacement(x, y) {
  for (let i = 0; i < resolvedPath.length - 1; i++) {
    const A = resolvedPath[i],
      B = resolvedPath[i + 1];
    if (distPointToSegment(x, y, A.x, A.y, B.x, B.y) < MIN_DIST_PATH)
      return false;
  }
  for (const t of game.towers) {
    if (Math.hypot(x - t.x, y - t.y) < MIN_DIST_TOWER) return false;
  }
  return true;
}

function distPointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function onMapClick(e) {
  if (!game || !selectedType) return;
  const rect = document.getElementById("map").getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (!isValidPlacement(x, y)) {
    hud.showPlacementError(x, y);
    hud.log("❌ Muy cerca del camino u otra torre.", "bad");
    return;
  }

  const tower = new Tower(selectedType, x, y);
  game.placeTower(tower);
  renderTower(tower);
  hud.log(`🏰 ${tower.label} · 🔫${tower.ammo}`, "good");
  hud.updateAmmo(game.towers);
}

// ── Undo / Redo (solo colocación) ────────────────────────────
function undoTower() {
  const t = game.undo();
  if (t) {
    document.getElementById("tower-" + t.id)?.remove();
    document.getElementById("ring-" + t.id)?.remove();
    hud.log(`↩️ ${t.label} eliminado`, "bad");
    hud.updateAmmo(game.towers);
  } else {
    hud.log("⚠️ Nada que deshacer.", "info");
  }
}

function redoTower() {
  const t = game.redo();
  if (t) {
    renderTower(t);
    hud.log(`↪️ ${t.label} restaurado`, "good");
    hud.updateAmmo(game.towers);
  } else {
    hud.log("⚠️ Nada que rehacer.", "info");
  }
}

// ── Render de torre en el mapa ────────────────────────────────
function renderTower(tower) {
  const mapEl = document.getElementById("map");
  const r = tower.rangeRadius();

  // Anillo de rango
  const ring = document.createElement("div");
  ring.className = "tower-range-ring";
  ring.id = "ring-" + tower.id;
  ring.style.cssText = `width:${r * 2}px;height:${r * 2}px;left:${tower.x}px;top:${tower.y}px;border-color:${tower.color}55;`;
  mapEl.appendChild(ring);

  // Elemento de la torre
  const div = document.createElement("div");
  div.className = "tower";
  div.id = "tower-" + tower.id;
  div.style.cssText = `left:${tower.x}px;top:${tower.y}px;`;
  div.title = `${tower.label}\n⚔️${tower.damage}  📡${tower.range}  🔫${tower.ammo}`;

  // Imagen SVG de la torre — RUTA correcta relativa a index.html
  const img = document.createElement("img");
  img.src = tower.img; // ya definida correctamente en Tower.js
  img.className = "tower-svg-img";
  img.alt = tower.label;
  img.onerror = () => {
    img.style.display = "none";
    div.textContent = tower.projectile;
  };
  div.appendChild(img);

  // Barra de munición
  const bar = document.createElement("div");
  bar.className = "tower-ammo-bar";
  const fill = document.createElement("div");
  fill.className = "tower-ammo-fill";
  fill.style.cssText = "width:100%;background:#4ade80;";
  bar.appendChild(fill);
  div.appendChild(bar);

  mapEl.appendChild(div);
}

// ── Enviar oleada ─────────────────────────────────────────────
function sendWave() {
  if (!game) return;
  if (game.waveActive) {
    hud.log("⚠️ ¡Oleada en curso!", "bad");
    return;
  }
  if (game.waveQueue.isEmpty()) {
    hud.log("🎉 ¡Todas las oleadas enviadas!", "info");
    return;
  }
  const wave = game.spawnNextWave();
  hud.log(
    `🌊 Oleada ${wave.number}: ${wave.count} enemigos · HP ${wave.hp}${wave.hasBoss ? " 👹 BOSS!" : ""}`,
    "bad",
  );
  hud.update(game);
}

// ── Game Loop ─────────────────────────────────────────────────
function tick() {
  if (!game) return;

  const { killed, escaped, hits } = game.tick(resolvedPath);

  // Proyectiles y texto de daño
  hits.forEach((h) => {
    hud.spawnProjectile(h.towerX, h.towerY, h.x, h.y, h.projectile, h.color);
    hud.showFloatingText(
      h.x,
      h.y - 18,
      `-${h.damage}`,
      h.isSlowed ? "#93c5fd" : "#facc15",
    );
  });

  // Explosiones al matar
  killed.forEach((cozy) => {
    hud.spawnExplosion(cozy.x, cozy.y, cozy.isBoss);
    hud.showFloatingText(
      cozy.x,
      cozy.y - 28,
      cozy.isBoss ? "+100💀" : "+10",
      "#4ade80",
    );
  });

  // Daño al castillo
  escaped.forEach(({ cozy, dmg }) => {
    hud.showFloatingText(
      castlePos.x,
      castlePos.y - 28,
      `-${dmg} HP`,
      "#f87171",
    );
    hud.shakeCastle();
  });

  renderEnemies();
  hud.update(game);
  hud.updateAmmo(game.towers);
  if (killed.length > 0) hud.flashTowers(game.towers);

  // Verificar fin de juego
  if (game.gameOver) {
    clearInterval(gameInterval);
    hud.showEndScreen(false, game.score);
    return;
  }
  if (
    game.waveQueue.isEmpty() &&
    !game.waveActive &&
    game.enemyQueue.isEmpty() &&
    game.currentWave > 0
  ) {
    clearInterval(gameInterval);
    hud.showEndScreen(true, game.score);
  }
}

// ── Render de enemigos ────────────────────────────────────────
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

    // Imagen SVG del enemigo — RUTA correcta relativa a index.html
    const img = document.createElement("img");
    img.src = IMG_ENEMY(cozy.type);
    img.className = "cozy-img";
    img.alt = cozy.type;
    img.onerror = () => {
      img.style.display = "none";
    };
    div.appendChild(img);

    // Barra de HP
    const hpBar = document.createElement("div");
    hpBar.className = "cozy-hp-bar";
    const fill = document.createElement("div");
    const pct = cozy.healthPercent();
    fill.className =
      "cozy-hp-fill" + (pct < 0.3 ? " low" : pct < 0.6 ? " medium" : "");
    fill.style.width = pct * 100 + "%";
    hpBar.appendChild(fill);
    div.appendChild(hpBar);

    // Icono de slow
    if (cozy.isSlowed()) {
      const si = document.createElement("div");
      si.className = "slow-icon";
      si.textContent = "❄️";
      div.appendChild(si);
    }

    mapEl.appendChild(div);
  }
}

// ── Ir al menú ───────────────────────────────────────────────
function goToMenu() {
  clearInterval(gameInterval);
  game = null;

  // Limpiar mapa
  const mapEl = document.getElementById("map");
  mapEl.className = "";
  mapEl.style.backgroundImage = "";
  mapEl.innerHTML =
    '<svg id="path-svg" width="100%" height="100%" style="position:absolute;top:0;left:0;pointer-events:none;z-index:1;"></svg>';

  menu.show();
}
