import { CircularQueue } from "./structures/CircularQueue.js";
import { Queue } from "./structures/Queue.js";
import { Stack } from "./structures/Stack.js";
import { Wave, WAVE_DEFINITIONS } from "./entities/Wave.js";

export class Game {
  constructor(enemyTheme = "lava") {
    this.enemyQueue = new CircularQueue();
    this.waveQueue = new Queue();
    this.towerStack = new Stack();
    this.redoStack = new Stack();
    this.enemyTheme = enemyTheme;
    this.waveList = WAVE_DEFINITIONS.map((def) => new Wave(def, enemyTheme));

    this.playerHealth = 100;
    this.score = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.gameOver = false;

    this.waveList.forEach((w) => this.waveQueue.enqueue(w));
  }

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

  // Pila undo/redo — SOLO para colocación de torres
  placeTower(tower) {
    this.towerStack.push(tower);
    while (!this.redoStack.isEmpty()) this.redoStack.pop();
    return true;
  }

  undo() {
    const t = this.towerStack.pop();
    if (t) this.redoStack.push(t);
    return t;
  }

  redo() {
    const t = this.redoStack.pop();
    if (t) this.towerStack.push(t);
    return t;
  }

  get towers() {
    return this.towerStack.toArray();
  }

  tick(path) {
    if (this.gameOver) return { killed: [], escaped: [], hits: [] };

    const killed = [],
      escaped = [],
      hits = [];
    const liveEnemies = this.enemyQueue.items.filter(
      (c) => c._spawnDelay <= 0 && c.alive,
    );

    // Torres atacan siempre (sin fase de placement)
    this.towers.forEach((tower) => {
      const result = tower.attack(liveEnemies);
      if (result)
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
    });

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
        escaped.push({ cozy, dmg });
        if (this.playerHealth <= 0) this.gameOver = true;
        return true;
      }
      if (!cozy.alive) {
        this.score += cozy.isBoss ? 100 : 10;
        killed.push(cozy);
        return true;
      }
      return false;
    });

    if (this.enemyQueue.isEmpty()) this.waveActive = false;
    return { killed, escaped, hits };
  }
}
