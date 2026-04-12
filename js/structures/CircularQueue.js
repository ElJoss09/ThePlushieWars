/**
 * Cola Circular
 * Usada para actualizar el estado (HP, slow) de cada Cozy
 * en cada quantum de tiempo. Los Cozies muertos se desencolan.
 */
export class CircularQueue {
  constructor() {
    this.items = [];
  }

  enqueue(e) {
    this.items.push(e);
  }

  dequeue() {
    return this.items.shift();
  }

  /** Retorna el primer elemento sin extraerlo */
  peek() {
    return this.isEmpty() ? null : this.items[0];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  size() {
    return this.items.length;
  }

  /**
   * Procesa una ronda completa (quantum de tiempo).
   * Cada elemento es visitado una vez:
   *  - callback(item) => true  → se desencola (HP=0 o llegó al final)
   *  - callback(item) => false → circula de vuelta al final
   */
  processRound(callback) {
    const size = this.items.length;
    for (let i = 0; i < size; i++) {
      const enemy = this.items.shift();
      const remove = callback(enemy);
      if (!remove) this.items.push(enemy);
    }
  }
}
