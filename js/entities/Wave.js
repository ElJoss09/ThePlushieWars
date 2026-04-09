import { Cozy } from "./Cozy.js";

const COZY_TYPES = ["slime", "leafy", "astral", "gummy"];

/**
 * Lista secuencial de oleadas predefinidas (Sequential List requerida por el doc).
 * Cada oleada tiene: número, cantidad de enemigos, HP base y velocidad.
 *
 *  Oleada 1 → 3 enemigos, HP 50,  velocidad 30px/tick
 *  Oleada 2 → 5 enemigos, HP 80,  velocidad 35px/tick
 *  Oleada 3 → 7 enemigos, HP 120, velocidad 38px/tick
 *  Oleada 4 → 9 enemigos, HP 160, velocidad 42px/tick
 *  Oleada 5 → 11 enemigos, HP 220, velocidad 48px/tick
 *  Oleada 6 → 14 enemigos, HP 300, velocidad 55px/tick
 */
export const WAVE_DEFINITIONS = [
  { number: 1, count: 3, hp: 50, speed: 30 },
  { number: 2, count: 5, hp: 80, speed: 35 },
  { number: 3, count: 7, hp: 120, speed: 38 },
  { number: 4, count: 9, hp: 160, speed: 42 },
  { number: 5, count: 11, hp: 220, speed: 48 },
  { number: 6, count: 14, hp: 300, speed: 55 },
];

export class Wave {
  constructor(definition) {
    this.number = definition.number;
    this.count = definition.count;
    this.hp = definition.hp;
    this.speed = definition.speed;
    this.enemies = this._generate();
  }

  _generate() {
    const enemies = [];
    for (let i = 0; i < this.count; i++) {
      const type = COZY_TYPES[i % COZY_TYPES.length];
      enemies.push(new Cozy(type, this.hp, this.speed));
    }
    return enemies;
  }
}
