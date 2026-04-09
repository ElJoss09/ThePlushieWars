import { CircularQueue } from "./structures/CircularQueue.js";
import { Stack } from "./structures/Stack.js";

export class Game {
  constructor() {
    this.enemyQueue = new CircularQueue();
    this.towerStack = new Stack();
    this.redoStack = new Stack();
    this.playerHealth = 100;
  }

  spawnEnemy(enemy) {
    this.enemyQueue.enqueue(enemy);
  }

  addTower(tower) {
    this.towerStack.push(tower);
  }

  undo() {
    let tower = this.towerStack.pop();
    if (tower) this.redoStack.push(tower);
  }

  redo() {
    let tower = this.redoStack.pop();
    if (tower) this.towerStack.push(tower);
  }

  update() {
    this.enemyQueue.process((enemy) => {
      enemy.move();

      // Simulación simple de daño
      this.towerStack.items.forEach(tower => {
        tower.attack(enemy);
      });

      if (enemy.position > 10) {
        this.playerHealth -= 10;
      }
    });
  }
}