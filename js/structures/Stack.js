/**
 * Pila (LIFO)
 * Usada para el historial de colocación de torres (undo/redo).
 * - towerStack: torres colocadas → undo hace pop
 * - redoStack:  torres deshechas → redo hace pop y vuelve a towerStack
 */
export class Stack {
  constructor() {
    this.items = [];
  }

  push(e) {
    this.items.push(e);
  }

  pop() {
    return this.items.pop();
  }

  peek() {
    return this.items[this.items.length - 1];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  size() {
    return this.items.length;
  }

  /** Retorna copia del array para iterar sin mutar la pila */
  toArray() {
    return [...this.items];
  }
}
