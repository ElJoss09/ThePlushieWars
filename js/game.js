import { CircularQueue } from "./structures/CircularQueue.js";
import { Queue } from "./structures/Queue.js";
import { Stack } from "./structures/Stack.js";
import { Wave, WAVE_DEFINITIONS } from "./entities/Wave.js";

export class Game {
  constructor() {
    // Cola circular: actualiza HP de cada Cozy cada quantum de tiempo
    this.enemyQueue = new CircularQueue();

    // Cola: gestiona el orden de oleadas
    this.waveQueue = new Queue();

    // Pila historial: undo de torres
    this.towerStack = new Stack();

    // Pila redo: rehacer torres
    this.redoStack = new Stack();

    // Lista secuencial de oleadas precargadas desde WAVE_DEFINITIONS
    this.waveList = WAVE_DEFINITIONS.map((def) => new Wave(def));

    this.playerHealth = 100;
    this.score = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.gameOver = false;

    // Encolar todas las oleadas en orden
    this.waveList.forEach((w) => this.waveQueue.enqueue(w));
  }

  spawnNextWave() {
    if (this.waveQueue.isEmpty()) return null;
    const wave = this.waveQueue.dequeue();
    this.currentWave = wave.number;
    // Encolar con retraso escalonado para que aparezcan de a uno
    wave.enemies.forEach((c, i) => {
      c._spawnDelay = i * 3; // cada 3 ticks aparece uno nuevo
      this.enemyQueue.enqueue(c);
    });
    this.waveActive = true;
    return wave;
  }

  // --- Pila undo/redo ---
  placeTower(tower) {
    this.towerStack.push(tower);
    while (!this.redoStack.isEmpty()) this.redoStack.pop();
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

  /**
   * Un tick del juego.
   * Usa la cola circular para procesar a cada Cozy:
   *   - Lo mueve a lo largo del path real con interpolación suave
   *   - Aplica daño de todas las torres en rango
   *   - Lo desencola si HP=0 o llegó al final
   */
  tick(path) {
    if (this.gameOver) return { killed: 0, escaped: 0 };

    let killed = 0,
      escaped = 0;
    const towers = this.towers;

    this.enemyQueue.processRound((cozy) => {
      // Retraso de aparición escalonada
      if (cozy._spawnDelay > 0) {
        cozy._spawnDelay--;
        return false;
      }

      // Mover por el path real (interpolación por píxeles)
      const reachedEnd = cozy.advance(path);

      if (reachedEnd) {
        this.playerHealth = Math.max(0, this.playerHealth - 15);
        escaped++;
        if (this.playerHealth <= 0) this.gameOver = true;
        return true; // dequeue
      }

      // Torres atacan si el Cozy está en rango
      for (const t of towers) {
        if (t.canReach(cozy)) {
          cozy.takeDamage(t.damage);
        }
      }

      // Si HP llegó a 0, desencolar (especificación: dequeue when HP=0)
      if (!cozy.alive) {
        this.score += 10;
        killed++;
        return true; // dequeue
      }

      return false; // sigue vivo, circula de vuelta
    });

    if (this.enemyQueue.isEmpty()) this.waveActive = false;
    return { killed, escaped };
  }
}
