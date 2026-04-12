/**
 * Tower - Torre defensiva
 * Cada tipo tiene imagen, proyectil y stats únicos por mapa.
 * Rutas de img relativas al index.html (raíz del proyecto).
 *
 * Roles:
 *  basic → disparo single-target al enemigo más avanzado
 *  slow  → disparo + efecto ralentización 40% por 2 segundos
 *  area  → golpea a TODOS los Cozies en rango simultáneamente
 */

export const TOWER_DEFS = {
  // ── LAVA ────────────────────────────────────────────────────
  lava_basic: {
    role: "basic",
    damage: 22,
    range: 2.4,
    label: "Cañón de Magma",
    maxAmmo: 30,
    fireRate: 5,
    img: "assets/images/towers/lava_basic.svg",
    projectile: "🔥",
    color: "#ff4400",
    desc: "Dispara bolas de magma al enemigo más avanzado.",
  },
  lava_slow: {
    role: "slow",
    damage: 12,
    range: 2.8,
    label: "Cañón de Hielo",
    maxAmmo: 20,
    fireRate: 7,
    img: "assets/images/towers/lava_slow.svg",
    projectile: "💧",
    color: "#4488ff",
    desc: "Ralentiza al objetivo un 40% por 2 segundos.",
  },
  lava_area: {
    role: "area",
    damage: 38,
    range: 2.0,
    label: "Volcán Explosivo",
    maxAmmo: 15,
    fireRate: 9,
    img: "assets/images/towers/lava_area.svg",
    projectile: "💥",
    color: "#ff8800",
    desc: "Explota dañando a TODOS los enemigos en rango.",
  },
  // ── BOSQUE ──────────────────────────────────────────────────
  forest_basic: {
    role: "basic",
    damage: 22,
    range: 2.4,
    label: "Árbol Arquero",
    maxAmmo: 30,
    fireRate: 5,
    img: "assets/images/towers/forest_basic.svg",
    projectile: "🍃",
    color: "#44cc00",
    desc: "Lanza hojas afiladas al enemigo más cercano al castillo.",
  },
  forest_slow: {
    role: "slow",
    damage: 12,
    range: 2.8,
    label: "Árbol de Hielo",
    maxAmmo: 20,
    fireRate: 7,
    img: "assets/images/towers/forest_slow.svg",
    projectile: "❄️",
    color: "#88ddff",
    desc: "Congela al objetivo reduciendo su velocidad.",
  },
  forest_area: {
    role: "area",
    damage: 38,
    range: 2.0,
    label: "Árbol Esporas",
    maxAmmo: 15,
    fireRate: 9,
    img: "assets/images/towers/forest_area.svg",
    projectile: "🌿",
    color: "#88ff44",
    desc: "Libera esporas venenosas que afectan a todos en rango.",
  },
  // ── GALAXIA ─────────────────────────────────────────────────
  galaxy_basic: {
    role: "basic",
    damage: 22,
    range: 2.4,
    label: "Torre Láser",
    maxAmmo: 30,
    fireRate: 5,
    img: "assets/images/towers/galaxy_basic.svg",
    projectile: "⚡",
    color: "#4444ff",
    desc: "Dispara un rayo láser de alta precisión.",
  },
  galaxy_slow: {
    role: "slow",
    damage: 12,
    range: 2.8,
    label: "Distorsionador",
    maxAmmo: 20,
    fireRate: 7,
    img: "assets/images/towers/galaxy_slow.svg",
    projectile: "🌀",
    color: "#aa44ff",
    desc: "Distorsiona el espacio-tiempo ralentizando al objetivo.",
  },
  galaxy_area: {
    role: "area",
    damage: 38,
    range: 2.0,
    label: "Satélite Plasma",
    maxAmmo: 15,
    fireRate: 9,
    img: "assets/images/towers/galaxy_area.svg",
    projectile: "🌟",
    color: "#00aaff",
    desc: "Descarga plasma ionizado en área.",
  },
  // ── DULCES ──────────────────────────────────────────────────
  candy_basic: {
    role: "basic",
    damage: 22,
    range: 2.4,
    label: "Torre Piruleta",
    maxAmmo: 30,
    fireRate: 5,
    img: "assets/images/towers/candy_basic.svg",
    projectile: "🍬",
    color: "#ff66aa",
    desc: "Lanza caramelos con sorprendente precisión.",
  },
  candy_slow: {
    role: "slow",
    damage: 12,
    range: 2.8,
    label: "Torre Gominola",
    maxAmmo: 20,
    fireRate: 7,
    img: "assets/images/towers/candy_slow.svg",
    projectile: "🍭",
    color: "#ffaaee",
    desc: "Pega al enemigo con gominola, ralentizándolo.",
  },
  candy_area: {
    role: "area",
    damage: 38,
    range: 2.0,
    label: "Torre Pastel",
    maxAmmo: 15,
    fireRate: 9,
    img: "assets/images/towers/candy_area.svg",
    projectile: "🎂",
    color: "#ff44aa",
    desc: "Explota en confeti dañando a todos en rango.",
  },
};

const SLOW_FACTOR = 0.6; // 40% de reducción de velocidad
const SLOW_DURATION = 60; // ~2 segundos a 30 FPS

export class Tower {
  constructor(type, x, y) {
    const def = TOWER_DEFS[type];
    if (!def) throw new Error(`Tipo de torre desconocido: ${type}`);
    this.type = type;
    this.role = def.role;
    this.damage = def.damage;
    this.range = def.range;
    this.label = def.label;
    this.desc = def.desc;
    this.img = def.img;
    this.projectile = def.projectile;
    this.color = def.color;
    this.maxAmmo = def.maxAmmo;
    this.ammo = def.maxAmmo;
    this.fireRate = def.fireRate;
    this.cooldown = 0;
    this.x = x;
    this.y = y;
    this.id = Math.random().toString(36).slice(2);
  }

  rangeRadius() {
    return this.range * 65;
  }

  canReach(enemy) {
    const dx = this.x - enemy.x;
    const dy = this.y - enemy.y;
    return Math.sqrt(dx * dx + dy * dy) <= this.rangeRadius();
  }

  /**
   * Intenta disparar. Retorna array de hits o null si no disparó.
   * Prioriza el Cozy más avanzado en el path (más peligroso).
   * Consume 1 bala y resetea cooldown.
   */
  attack(enemies) {
    if (this.ammo <= 0) return null; // sin munición
    if (this.cooldown > 0) {
      this.cooldown--;
      return null;
    } // en recarga

    const inRange = enemies
      .filter((e) => e.alive && this.canReach(e))
      .sort((a, b) => b.pathIndex - a.pathIndex || b.progress - a.progress);

    if (inRange.length === 0) return null;

    this.cooldown = this.fireRate;
    this.ammo--;
    const hits = [];

    if (this.role === "area") {
      inRange.forEach((e) => {
        e.takeDamage(this.damage);
        hits.push({ enemy: e, damage: this.damage });
      });
    } else if (this.role === "slow") {
      const t = inRange[0];
      t.takeDamage(this.damage);
      t.applySlow(SLOW_FACTOR, SLOW_DURATION);
      hits.push({ enemy: t, damage: this.damage });
    } else {
      const t = inRange[0];
      t.takeDamage(this.damage);
      hits.push({ enemy: t, damage: this.damage });
    }
    return hits;
  }
}
