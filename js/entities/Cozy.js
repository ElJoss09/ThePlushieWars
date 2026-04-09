export class Cozy {
  constructor(type, hp, speed = 1) {
    this.type      = type;
    this.maxHealth = hp;
    this.health    = hp;
    this.speed     = speed;
    this.pathIndex = 0;
    this.x         = 0;
    this.y         = 0;
    this.alive     = true;
    this.reachedEnd = false;
    this.id        = Math.random().toString(36).slice(2);
  }

  setPos(x, y) { this.x = x; this.y = y; }

  takeDamage(damage) {
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) this.alive = false;
  }

  healthPercent() { return this.health / this.maxHealth; }

  advance(path) {
    for (let s = 0; s < this.speed; s++) {
      if (this.pathIndex < path.length - 1) {
        this.pathIndex++;
        const wp = path[this.pathIndex];
        this.x = wp.x;
        this.y = wp.y;
      } else {
        this.reachedEnd = true;
        return true;
      }
    }
    return false;
  }
}