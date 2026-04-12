/**
 * Cozy - Entidad enemiga (nomenclatura obligatoria según el enunciado)
 * Sigue un path predefinido con interpolación suave pixel a pixel.
 * Puede recibir efecto de ralentización (slow) de torres tipo 'slow'.
 */
export class Cozy {
  constructor(type, hp, speed = 7, isBoss = false) {
    this.type = type;
    this.isBoss = isBoss;
    this.maxHealth = hp;
    this.health = hp;
    this.baseSpeed = speed; // velocidad original (px/tick)
    this.currentSpeed = speed; // velocidad actual (reducida por slow)
    this.slowTimer = 0; // ticks restantes de efecto slow
    this.pathIndex = 0; // índice del waypoint actual
    this.progress = 0; // 0..1 dentro del segmento actual
    this.x = 0;
    this.y = 0;
    this.alive = true;
    this.reachedEnd = false;
    this.id = Math.random().toString(36).slice(2);
    this._spawnDelay = 0; // ticks hasta que aparece en pantalla
  }

  /** Aplica efecto slow: reduce velocidad por N ticks */
  applySlow(factor, duration) {
    this.currentSpeed = this.baseSpeed * factor;
    this.slowTimer = duration;
  }

  /** Descuenta un tick del slow y restaura velocidad al expirar */
  tickSlow() {
    if (this.slowTimer > 0) {
      this.slowTimer--;
      if (this.slowTimer === 0) {
        this.currentSpeed = this.baseSpeed;
      }
    }
  }

  isSlowed() {
    return this.slowTimer > 0;
  }

  takeDamage(damage) {
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) this.alive = false;
  }

  healthPercent() {
    return this.health / this.maxHealth;
  }

  /**
   * Avanza por el path usando interpolación suave (px/tick).
   * Retorna true si llegó al final del camino.
   */
  advance(path) {
    if (this.reachedEnd) return true;

    let distLeft = this.currentSpeed;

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
      if (segLen === 0) {
        this.pathIndex++;
        continue;
      }

      const remaining = segLen * (1 - this.progress);

      if (distLeft >= remaining) {
        distLeft -= remaining;
        this.pathIndex++;
        this.progress = 0;
        this.x = path[this.pathIndex].x;
        this.y = path[this.pathIndex].y;
      } else {
        this.progress += distLeft / segLen;
        this.x = from.x + dx * this.progress;
        this.y = from.y + dy * this.progress;
        distLeft = 0;
      }
    }
    return false;
  }
}
