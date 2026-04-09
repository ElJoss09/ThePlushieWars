import { CircularQueue } from './structures/CircularQueue.js';
import { Queue }         from './structures/Queue.js';
import { Stack }         from './structures/Stack.js';
import { Wave }          from './entities/Wave.js';

export class Game {
  constructor() {
    this.enemyQueue  = new CircularQueue();
    this.waveQueue   = new Queue();
    this.towerStack  = new Stack();
    this.redoStack   = new Stack();
    this.playerHealth = 100;
    this.score        = 0;
    this.currentWave  = 0;
    this.waveActive   = false;
    this.gameOver     = false;
    this._preloadWaves(6);
  }

  _preloadWaves(count) {
    for (let i = 1; i <= count; i++) this.waveQueue.enqueue(new Wave(i));
  }

  spawnNextWave() {
    if (this.waveQueue.isEmpty()) return null;
    const wave = this.waveQueue.dequeue();
    this.currentWave = wave.number;
    wave.enemies.forEach((c, i) => {
      c._spawnDelay = i;
      this.enemyQueue.enqueue(c);
    });
    this.waveActive = true;
    return wave;
  }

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

  get towers() { return this.towerStack.toArray(); }

  tick(path) {
    if (this.gameOver) return { killed: 0, escaped: 0 };

    let killed = 0, escaped = 0;
    const towers = this.towers;

    this.enemyQueue.processRound((cozy) => {
      if (cozy._spawnDelay > 0) { cozy._spawnDelay--; return false; }

      const reachedEnd = cozy.advance(path);

      if (reachedEnd) {
        this.playerHealth = Math.max(0, this.playerHealth - 15);
        escaped++;
        if (this.playerHealth <= 0) this.gameOver = true;
        return true;
      }

      for (const t of towers) {
        if (t.canReach(cozy)) cozy.takeDamage(t.damage);
      }

      if (!cozy.alive) {
        this.score += 10;
        killed++;
        return true;
      }

      return false;
    });

    if (this.enemyQueue.isEmpty()) this.waveActive = false;
    return { killed, escaped };
  }
}