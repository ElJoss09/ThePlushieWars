/**
 * HUD - Heads Up Display
 * Responsabilidad: actualizar todos los elementos visuales del juego en tiempo real.
 * - Barra de vida (con color dinámico)
 * - Oleada actual
 * - Puntuación
 * - Conteo de enemigos activos
 * - Registro de eventos (log)
 * - Barras de munición de torres
 * - Pantalla de fin de juego
 * - Efectos visuales: texto flotante, explosiones, proyectiles, vibración
 */
export class HUD {
  constructor() {
    this._logEl = document.getElementById("event-log");
  }

  // ── Stats del jugador ─────────────────────────────────────
  update(game) {
    const hp = game.playerHealth;
    const hpEl = document.getElementById("health");
    hpEl.textContent = hp;
    hpEl.style.color = hp > 60 ? "#4ade80" : hp > 30 ? "#facc15" : "#f87171";

    document.getElementById("wave").textContent = game.currentWave || "-";
    document.getElementById("score").textContent = game.score;
    document.getElementById("cozy-count").textContent = game.enemyQueue.size();
  }

  // ── Munición de torres ───────────────────────────────────
  updateAmmo(towers) {
    towers.forEach((t) => {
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

  // ── Flash de torres al disparar ──────────────────────────
  flashTowers(towers) {
    towers.forEach((t) => {
      if (t.ammo <= 0) return;
      const el = document.getElementById("tower-" + t.id);
      if (!el) return;
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    });
  }

  // ── Proyectil animado ─────────────────────────────────────
  spawnProjectile(fromX, fromY, toX, toY, emoji, color) {
    const mapEl = document.getElementById("map");
    const proj = document.createElement("div");
    proj.className = "projectile";
    proj.textContent = emoji;
    proj.style.cssText = `left:${fromX}px;top:${fromY}px;color:${color};`;
    mapEl.appendChild(proj);
    proj.animate(
      [
        { left: fromX + "px", top: fromY + "px", opacity: 1 },
        { left: toX + "px", top: toY + "px", opacity: 0.5 },
      ],
      { duration: 200, easing: "linear", fill: "forwards" },
    ).onfinish = () => proj.remove();
  }

  // ── Explosión de partículas ───────────────────────────────
  spawnExplosion(x, y, isBoss = false) {
    const mapEl = document.getElementById("map");
    const exp = document.createElement("div");
    exp.className = "explosion" + (isBoss ? " boss-explosion" : "");
    exp.style.cssText = `left:${x}px;top:${y}px;`;

    const count = isBoss ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const p = document.createElement("div");
      p.className = "exp-particle";
      exp.appendChild(p);
    }
    const center = document.createElement("div");
    center.className = "exp-center";
    center.textContent = isBoss ? "💥👹💥" : "💥";
    exp.appendChild(center);
    mapEl.appendChild(exp);
    setTimeout(() => exp.remove(), 800);
  }

  // ── Texto flotante tipo RPG ───────────────────────────────
  showFloatingText(x, y, text, color = "#fff") {
    const mapEl = document.getElementById("map");
    const el = document.createElement("div");
    el.className = "floating-text";
    el.textContent = text;
    el.style.cssText = `left:${x}px;top:${y}px;color:${color};`;
    mapEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  // ── Error de colocación ───────────────────────────────────
  showPlacementError(x, y) {
    const mapEl = document.getElementById("map");
    const el = document.createElement("div");
    el.className = "placement-error";
    el.textContent = "✗";
    el.style.cssText = `left:${x}px;top:${y}px;`;
    mapEl.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }

  // ── Vibración del castillo ────────────────────────────────
  shakeCastle() {
    const mapEl = document.getElementById("map");
    mapEl.classList.remove("castle-shake");
    void mapEl.offsetWidth;
    mapEl.classList.add("castle-shake");
    setTimeout(() => mapEl.classList.remove("castle-shake"), 500);
  }

  // ── Registro de eventos ───────────────────────────────────
  log(msg, type = "info") {
    const entry = document.createElement("div");
    entry.className = "log-entry " + type;
    entry.textContent = msg;
    this._logEl.prepend(entry);
    while (this._logEl.children.length > 30) this._logEl.lastChild.remove();
  }

  // ── Pantalla de fin de juego ──────────────────────────────
  showEndScreen(win, score) {
    document.getElementById("overlay-icon").textContent = win ? "🎉" : "💀";
    document.getElementById("overlay-title").textContent = win
      ? "¡Ganaste!"
      : "¡Juego Terminado!";
    document.getElementById("overlay-msg").textContent = win
      ? "¡Base defendida con éxito!"
      : "¡Los enemigos llegaron a tu base!";
    document.getElementById("overlay-score").textContent = score;
    document.getElementById("game-over-overlay").style.display = "flex";
  }

  // ── Ocultar pantalla de fin ───────────────────────────────
  hideEndScreen() {
    document.getElementById("game-over-overlay").style.display = "none";
  }
}
