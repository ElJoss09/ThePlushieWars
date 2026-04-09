export class Cozy {
  constructor(type, hp) {
    this.type = type;
    this.hp = hp;
    this.position = 0;
  }

  move() {
    this.position++;
  }

  takeDamage(damage) {
    this.hp -= damage;
  }
}