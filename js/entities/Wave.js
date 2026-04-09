import { Cozy } from './Cozy.js';

const COZY_TYPES = ['slime', 'leafy', 'astral', 'gummy'];

export class Wave {
  constructor(number) {
    this.number  = number;
    this.enemies = [];
    this._generate();
  }

  _generate() {
    const count = 3 + this.number * 2;
    const hp    = 60 + this.number * 25;
    const speed = 1 + Math.floor(this.number / 3);
    for (let i = 0; i < count; i++) {
      const type = COZY_TYPES[i % COZY_TYPES.length];
      this.enemies.push(new Cozy(type, hp, speed));
    }
  }
}