export class Cozy {
  constructor(type, hp, speed = 1) {
    this.type = type;
    this.maxHealth = hp;
    this.health = hp;
    this.speed = speed; // píxeles por tick
    this.pathIndex = 0; // waypoint actual
    this.progress = 0; // 0..1 entre waypoint actual y siguiente
    this.x = 0;
    this.y = 0;
    this.alive = true;
    this.reachedEnd = false;
    this.id = Math.random().toString(36).slice(2);
  }

  takeDamage(damage) {
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) this.alive = false;
  }

  healthPercent() {
    return this.health / this.maxHealth;
  }

  /**
   * Mueve el Cozy a lo largo del path interpolando entre waypoints.
   * Retorna true si llegó al final.
   */
  advance(path) {
    if (this.reachedEnd) return true;

    let distLeft = this.speed;

    while (distLeft > 0) {
      if (this.pathIndex >= path.length - 1) {
        this.reachedEnd = true;
        return true;
      }

      const from = path[this.pathIndex];
      const to = path[this.pathIndex + 1];
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const segLen = Math.sqrt(dx * dx + dy * dy);

      // cuánto queda de este segmento
      const remaining = segLen * (1 - this.progress);

      if (distLeft >= remaining) {
        // avanzar al siguiente waypoint
        distLeft -= remaining;
        this.pathIndex++;
        this.progress = 0;
        this.x = path[this.pathIndex].x;
        this.y = path[this.pathIndex].y;
      } else {
        // avanzar parcialmente dentro del segmento
        this.progress += distLeft / segLen;
        this.x = from.x + dx * this.progress;
        this.y = from.y + dy * this.progress;
        distLeft = 0;
      }
    }

    return false;
  }
}
