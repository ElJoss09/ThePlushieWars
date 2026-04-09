const TOWER_DEFS = {
  basic: { emoji: '⭐', damage: 25, range: 3, label: 'Lanzador Estelar' },
  slow:  { emoji: '❄️', damage: 15, range: 4, label: 'Cono Helado'      },
  area:  { emoji: '💣', damage: 45, range: 2, label: 'Cañón Esponjoso'  },
};

export class Tower {
  constructor(type, x, y) {
    const def     = TOWER_DEFS[type] || TOWER_DEFS.basic;
    this.type     = type;
    this.emoji    = def.emoji;
    this.damage   = def.damage;
    this.range    = def.range;
    this.label    = def.label;
    this.x        = x;
    this.y        = y;
    this.id       = Math.random().toString(36).slice(2);
  }

  rangeRadius() { return this.range * 55; }

  canReach(enemy) {
    const dx = this.x - enemy.x;
    const dy = this.y - enemy.y;
    return Math.sqrt(dx*dx + dy*dy) <= this.rangeRadius();
  }

  attackAll(enemies) {
    let hit = false;
    for (const e of enemies) {
      if (e.alive && this.canReach(e)) {
        e.takeDamage(this.damage);
        hit = true;
        if (this.type !== 'area') break;
      }
    }
    return hit;
  }
}