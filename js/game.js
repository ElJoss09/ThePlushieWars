/**
 * Game - Lógica central del juego
 *
 * Estructuras de datos:
 *  - CircularQueue (enemyQueue): actualiza HP de cada Cozy por quantum de tiempo
 *  - Queue (waveQueue): orden FIFO de las oleadas
 *  - Stack (towerStack): historial de colocación → undo/redo
 *  - Stack (redoStack): torres deshechas → redo
 *  - Array (waveList): lista secuencial de oleadas precargadas
 */
import { CircularQueue } from "./structures/CircularQueue.js";
import { Queue } from "./structures/Queue.js";
import { Stack } from "./structures/Stack.js";
import { Wave, WAVE_DEFINITIONS } from "./entities/Wave.js";

export class Game {
  constructor(enemyTheme = "lava", maxTowers = 6) {
    this.enemyQueue = new CircularQueue();
    this.waveQueue = new Queue();
    this.towerStack = new Stack();
    this.redoStack = new Stack();
    this.waveList = WAVE_DEFINITIONS.map((def) => new Wave(def, enemyTheme));

    this.enemyTheme = enemyTheme;
    this.maxTowers = maxTowers; // límite de torres activas
    this.playerHealth = 100;
    this.castleHealth = 100; // HP del castillo (se reduce cuando pasan enemigos)
    this.score = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.gameOver = false;
    this.totalKilled = 0;
    this.towersPlaced = 0;

    this.waveList.forEach((w) => this.waveQueue.enqueue(w));
  }

  // ── Oleadas ──────────────────────────────────────────────
  spawnNextWave() {
    if (this.waveQueue.isEmpty()) return null;
    const wave = this.waveQueue.dequeue();
    this.currentWave = wave.number;
    wave.enemies.forEach((c, i) => {
      c._spawnDelay = i * 5;
      this.enemyQueue.enqueue(c);
    });
    this.waveActive = true;
    return wave;
  }

  wavesRemaining() {
    return this.waveQueue.size();
  }

  // ── Torres: pila undo/redo ────────────────────────────────
  placeTower(tower) {
    // Verificar límite de torres activas
    if (this.towerStack.size() >= this.maxTowers) return false;
    this.towerStack.push(tower);
    while (!this.redoStack.isEmpty()) this.redoStack.pop();
    this.towersPlaced++;
    return true;
  }

  undo() {
    const t = this.towerStack.pop();
    if (t) {
      this.redoStack.push(t);
      this.towersPlaced--;
    }
    return t;
  }

  redo() {
    if (this.towerStack.size() >= this.maxTowers) return null;
    const t = this.redoStack.pop();
    if (t) {
      this.towerStack.push(t);
      this.towersPlaced++;
    }
    return t;
  }

  get towers() {
    return this.towerStack.toArray();
  }

  // ── Tick principal ────────────────────────────────────────
  tick(path) {
    if (this.gameOver)
      return { killed: [], escaped: [], hits: [], depletedTowers: [] };

    const killed = [],
      escaped = [],
      hits = [],
      depletedTowers = [];
    const liveEnemies = this.enemyQueue.items.filter(
      (c) => c._spawnDelay <= 0 && c.alive,
    );

    // Fase 1: torres disparan
    this.towers.forEach((tower) => {
      const result = tower.attack(liveEnemies);
      if (result) {
        result.forEach(({ enemy, damage }) =>
          hits.push({
            x: enemy.x,
            y: enemy.y,
            damage,
            isSlowed: tower.role === "slow",
            towerX: tower.x,
            towerY: tower.y,
            projectile: tower.projectile,
            color: tower.color,
          }),
        );
      }
      // Torre agotada → registrar para eliminarla del DOM
      if (tower.depleted) depletedTowers.push(tower);
    });

    // Eliminar torres agotadas de la pila
    if (depletedTowers.length > 0) {
      const remaining = this.towerStack.items.filter((t) => !t.depleted);
      this.towerStack.items = remaining;
    }

    // Fase 2: cola circular procesa cada Cozy
    this.enemyQueue.processRound((cozy) => {
      if (cozy._spawnDelay > 0) {
        cozy._spawnDelay--;
        return false;
      }
      cozy.tickSlow();
      const reachedEnd = cozy.advance(path);
      if (reachedEnd) {
        const dmg = cozy.isBoss ? 40 : 15;
        this.playerHealth = Math.max(0, this.playerHealth - dmg);
        // También reduce la vida del castillo
        this.castleHealth = Math.max(0, this.castleHealth - dmg);
        escaped.push({ cozy, dmg });
        if (this.playerHealth <= 0) this.gameOver = true;
        return true;
      }
      if (!cozy.alive) {
        this.score += cozy.isBoss ? 100 : 10;
        this.totalKilled++;
        killed.push(cozy);
        return true;
      }
      return false;
    });

    if (this.enemyQueue.isEmpty()) this.waveActive = false;
    return { killed, escaped, hits, depletedTowers };
  }
}
