export class CircularQueue {
  constructor() {
    this.items = [];
  }

  enqueue(element) {
    this.items.push(element);
  }

  process(callback) {
    let size = this.items.length;

    for (let i = 0; i < size; i++) {
      let element = this.items.shift();
      callback(element);

      if (element.hp > 0) {
        this.items.push(element);
      }
    }
  }
}