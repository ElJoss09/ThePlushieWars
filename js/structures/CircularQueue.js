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
  size() {
    return this.items.length;
  }
  isEmpty() {
    return this.items.length === 0;
  }
  peek() {
    // Retorna el primer elemento sin extraerlo, o null si está vacía
    return this.isEmpty() ? null : this.items[0];
  }
  processRound(callback) {
    const size = this.items.length;
    for (let i = 0; i < size; i++) {
      const enemy = this.items.shift();
      const remove = callback(enemy);
      if (!remove) this.items.push(enemy);
    }
  }
}
