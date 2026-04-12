/**
 * Game - Lógica central del juego
 *
 * Estructuras de datos utilizadas:
 *  - CircularQueue (enemyQueue): actualiza el estado de cada Cozy
 *    en cada quantum de tiempo. Los Cozies con HP=0 se desencolan.
 *  - Queue (waveQueue): gestiona el orden FIFO de las oleadas.
 *  - Stack (towerStack): historial de colocación de torres → undo.
 *  - Stack (redoStack): torres deshechas → redo.
 *  - Array (waveList): lista secuencial de oleadas precargadas.
 */
import { CircularQueue } from "./structures/CircularQueue.js";
import { Queue } from "./structures/Queue.js";
import { Stack } from "./structures/Stack.js";
import { Wave, WAVE_DEFINITIONS } from "./entities/Wave.js";

export class Game {
  constructor(enemyTheme = "lava") {
    // Cola circular: procesa cada Cozy por quantum de tiempo
    this.enemyQueue = new CircularQueue();

    // Cola FIFO: gestiona el orden de las oleadas
    this.waveQueue = new Queue();

    // Pila de historial: SOLO acciones de colocación de torres
    this.towerStack = new Stack();

    // Pila de rehacer: torres deshechas que pueden recolocarse
    this.redoStack = new Stack();

    // Lista secuencial de todas las oleadas precargadas
    this.waveList = WAVE_DEFINITIONS.map((def) => new Wave(def, enemyTheme));

    this.enemyTheme = enemyTheme;
    this.playerHealth = 100;
    this.score = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.gameOver = false;
    this.totalKilled = 0;
    this.towersPlaced = 0;

    // Encolar todas las oleadas en orden
    this.waveList.forEach((w) => this.waveQueue.enqueue(w));
  }

  // ── Oleadas ─────────────────────────────────────────────────
  spawnNextWave() {
    if (this.waveQueue.isEmpty()) return null;
    const wave = this.waveQueue.dequeue();
    this.currentWave = wave.number;
    // Escalonar aparición: cada Cozy aparece 5 ticks después del anterior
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
  /**
   * Coloca una torre: push a towerStack, limpia redoStack.
   * Limpiar redo garantiza que una nueva acción invalida el historial de rehacer.
   */
  placeTower(tower) {
    this.towerStack.push(tower);
    while (!this.redoStack.isEmpty()) this.redoStack.pop();
    this.towersPlaced++;
    return true;
  }

  /**
   * Undo: pop de towerStack → push a redoStack.
   * Solo afecta colocaciones, nunca ataques ni movimiento.
   */
  undo() {
    const t = this.towerStack.pop();
    if (t) {
      this.redoStack.push(t);
      this.towersPlaced--;
    }
    return t;
  }

  /**
   * Redo: pop de redoStack → push a towerStack.
   */
  redo() {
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

  // ── Tick principal (~30 FPS) ──────────────────────────────
  /**
   * Un quantum de tiempo:
   * 1. Torres atacan a los Cozies en rango (priorizan el más avanzado)
   * 2. Cola circular procesa cada Cozy:
   *    a. Actualiza slowTimer
   *    b. Avanza por el path
   *    c. Si llegó al final → resta vida al jugador, dequeue
   *    d. Si HP=0 → suma puntos, dequeue (especificación del enunciado)
   *    e. Si sigue vivo → circula de vuelta al final de la cola
   */
  tick(path) {
    if (this.gameOver) return { killed: [], escaped: [], hits: [] };

    const killed = [],
      escaped = [],
      hits = [];

    // Solo los Cozies ya visibles y vivos pueden ser atacados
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
    });

    // Fase 2: cola circular actualiza cada Cozy (quantum de tiempo)
    this.enemyQueue.processRound((cozy) => {
      // El peek() de la cola muestra el siguiente en ser procesado
      if (cozy._spawnDelay > 0) {
        cozy._spawnDelay--;
        return false;
      }

      cozy.tickSlow(); // actualizar efecto slow
      const reachedEnd = cozy.advance(path); // mover por el path

      if (reachedEnd) {
        const dmg = cozy.isBoss ? 40 : 15;
        this.playerHealth = Math.max(0, this.playerHealth - dmg);
        escaped.push({ cozy, dmg });
        if (this.playerHealth <= 0) this.gameOver = true;
        return true; // dequeue: llegó al final
      }

      if (!cozy.alive) {
        this.score += cozy.isBoss ? 100 : 10;
        this.totalKilled++;
        killed.push(cozy);
        return true; // dequeue: HP = 0
      }

      return false; // sigue vivo → circula
    });

    if (this.enemyQueue.isEmpty()) this.waveActive = false;
    return { killed, escaped, hits };
  }
}
