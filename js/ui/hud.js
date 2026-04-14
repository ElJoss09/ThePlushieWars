/**
 * HUD - Heads Up Display
 * Responsabilidad: todos los elementos visuales durante el juego.
 */
export class HUD {
  update(game) {
    const hp = game.playerHealth;
    const hpEl = document.getElementById("health");
    hpEl.textContent = hp;
    hpEl.style.color = hp > 60 ? "#4ade80" : hp > 30 ? "#facc15" : "#f87171";

    document.getElementById("wave").textContent = game.currentWave || "-";
    document.getElementById("score").textContent = game.score;
    document.getElementById("cozy-count").textContent = game.enemyQueue.size();

    const remEl = document.getElementById("waves-left");
    if (remEl)
      remEl.textContent =
        game.wavesRemaining() > 0 ? game.wavesRemaining() : "🏆";

    const towEl = document.getElementById("tower-count");
    if (towEl)
      towEl.textContent = `${game.towerStack.size()}/${game.maxTowers}`;

    // Barra y HP del castillo
    const castleHpEl = document.getElementById("castle-hp-value");
    const castleFill = document.getElementById("castle-hp-fill");
    if (castleHpEl) castleHpEl.textContent = game.castleHealth;
    if (castleFill) {
      const pct = game.castleHealth;
      castleFill.style.width = pct + "%";
      castleFill.style.background =
        pct > 60 ? "#4ade80" : pct > 30 ? "#facc15" : "#f87171";
    }

    // Límite de torres: resaltar botón si está lleno
    const towerPanel = document.getElementById("tower-panel");
    if (towerPanel) {
      towerPanel.classList.toggle(
        "tower-limit-reached",
        game.towerStack.size() >= game.maxTowers,
      );
    }
  }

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

  // Animación de torre desapareciendo (ammo = 0)
  removeTower(towerId) {
    const el = document.getElementById("tower-" + towerId);
    const ring = document.getElementById("ring-" + towerId);
    if (el) {
      el.classList.add("tower-dying");
      setTimeout(() => {
        el.remove();
        ring?.remove();
      }, 600);
    }
  }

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

  spawnExplosion(x, y, isBoss = false) {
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

  showFloatingText(x, y, text, color = "#fff") {
    const mapEl = document.getElementById("map");
    const el = document.createElement("div");
    el.className = "floating-text";
    el.textContent = text;
    el.style.cssText = `left:${x}px;top:${y}px;color:${color};`;
    mapEl.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  showPlacementError(x, y) {
    const mapEl = document.getElementById("map");
    const el = document.createElement("div");
    el.className = "placement-error";
    el.textContent = "✗";
    el.style.cssText = `left:${x}px;top:${y}px;`;
    mapEl.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }

  showLimitError(x, y) {
    const mapEl = document.getElementById("map");
    const el = document.createElement("div");
    el.className = "placement-error limit-error";
    el.textContent = "⛔";
    el.style.cssText = `left:${x}px;top:${y}px;`;
    mapEl.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  shakeCastle() {
    const mapEl = document.getElementById("map");
    mapEl.classList.remove("castle-shake");
    void mapEl.offsetWidth;
    mapEl.classList.add("castle-shake");
    // Flash rojo en el castillo del HUD
    const castleEl = document.getElementById("castle-hud");
    if (castleEl) {
      castleEl.classList.add("castle-hit");
      setTimeout(() => castleEl.classList.remove("castle-hit"), 400);
    }
    setTimeout(() => mapEl.classList.remove("castle-shake"), 500);
  }

  log(msg, type = "info") {
    const logEl = document.getElementById("event-log");
    if (!logEl) return;
    const entry = document.createElement("div");
    entry.className = "log-entry " + type;
    entry.textContent = msg;
    logEl.prepend(entry);
    while (logEl.children.length > 30) logEl.lastChild.remove();
  }

  showEndScreen(win, game) {
    document.getElementById("overlay-icon").textContent = win ? "🎉" : "💀";
    document.getElementById("overlay-title").textContent = win
      ? "¡Ganaste!"
      : "¡Juego Terminado!";
    document.getElementById("overlay-msg").textContent = win
      ? "¡Base defendida!"
      : "¡Los Cozies llegaron a tu base!";
    document.getElementById("overlay-score").textContent = game.score;
    const statsEl = document.getElementById("overlay-stats");
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-row"><span>🌊 Oleadas completadas</span><strong>${game.currentWave}/${game.waveList.length}</strong></div>
        <div class="stat-row"><span>💥 Cozies eliminados</span><strong>${game.totalKilled}</strong></div>
        <div class="stat-row"><span>🏰 Torres colocadas</span><strong>${game.towersPlaced}</strong></div>
        <div class="stat-row"><span>🏯 Vida del castillo</span><strong>${game.castleHealth}/100</strong></div>
        <div class="stat-row"><span>❤️ Vida restante</span><strong>${game.playerHealth}</strong></div>
      `;
    }
    document.getElementById("game-over-overlay").style.display = "flex";
  }

  hideEndScreen() {
    document.getElementById("game-over-overlay").style.display = "none";
  }
}
