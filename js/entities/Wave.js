/**
 * Wave - Oleada de enemigos
 * Lista secuencial de oleadas (WAVE_DEFINITIONS) con dificultad creciente.
 * Cada mapa tiene su tema de enemigos (lava / forest / galaxy / candy).
 */
import { Cozy } from "./Cozy.js";

export const GAME_SPEED_MULTIPLIER = 0.6; // calibrado para ~30 FPS

/** Tipos de Cozy por tema de mapa (lista secuencial) */
const ENEMY_TYPES = {
  lava: ["lava_slime", "lava_leafy", "lava_astral", "lava_gummy"],
  forest: ["forest_slime", "forest_leafy", "forest_astral", "forest_gummy"],
  galaxy: ["galaxy_slime", "galaxy_leafy", "galaxy_astral", "galaxy_gummy"],
  candy: ["candy_slime", "candy_leafy", "candy_astral", "candy_gummy"],
};

/** Boss final por mapa */
const BOSS_TYPE = {
  lava: "lava_boss",
  forest: "forest_boss",
  galaxy: "galaxy_boss",
  candy: "candy_boss",
};

/**
 * Lista secuencial de oleadas predefinidas.
 * wave 1 →  3 Cozies, HP  60, speed 11
 * wave 2 →  5 Cozies, HP  90, speed 13
 * wave 3 →  7 Cozies, HP 130, speed 15
 * wave 4 →  9 Cozies, HP 180, speed 17
 * wave 5 → 11 Cozies, HP 240, speed 20
 * wave 6 → 14 Cozies, HP 320, speed 23 + BOSS FINAL
 */
export const WAVE_DEFINITIONS = [
  { number: 1, count: 3, hp: 60, speed: 11, boss: false },
  { number: 2, count: 5, hp: 90, speed: 13, boss: false },
  { number: 3, count: 7, hp: 130, speed: 15, boss: false },
  { number: 4, count: 9, hp: 180, speed: 17, boss: false },
  { number: 5, count: 11, hp: 240, speed: 20, boss: false },
  { number: 6, count: 14, hp: 320, speed: 23, boss: true },
];

export class Wave {
  constructor(definition, theme = "lava") {
    this.number = definition.number;
    this.count = definition.count;
    this.hp = definition.hp;
    this.speed = definition.speed;
    this.hasBoss = definition.boss;
    this.theme = theme;
    this.enemies = this._generate();
  }

  _generate() {
    const types = ENEMY_TYPES[this.theme] || ENEMY_TYPES.lava;
    const enemies = [];

    for (let i = 0; i < this.count; i++) {
      const type = types[i % types.length];
      const finalSpeed = this.speed * GAME_SPEED_MULTIPLIER;
      enemies.push(new Cozy(type, this.hp, finalSpeed, false));
    }

    if (this.hasBoss) {
      const bossType = BOSS_TYPE[this.theme] || "lava_boss";
      const bossSpeed = this.speed * GAME_SPEED_MULTIPLIER * 0.7;
      enemies.push(new Cozy(bossType, this.hp * 5, bossSpeed, true));
    }
    return enemies;
  }
}
