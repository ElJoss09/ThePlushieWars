export class Tower {
  constructor(type, damage, range) {
    this.type = type;
    this.damage = damage;
    this.range = range;
  }

  attack(enemy) {
    enemy.takeDamage(this.damage);
  }
}