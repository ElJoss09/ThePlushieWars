export class GameMap {
  constructor(name, cssClass, path) {
    this.name = name;
    this.cssClass = cssClass;
    this.path = path; // array de {xPct, yPct} — lista secuencial de waypoints
  }
}

/**
 * Lista secuencial de mapas (Sequential List requerida por el doc).
 * Cada entrada: nombre display, clase CSS, array de waypoints en porcentaje.
 */
export const MAP_LIST = ["Lava", "Forest", "Galaxy", "Candy"];

export const MAPS = {
  Lava: new GameMap("Tierra de Lava", "map-lava", [
    { xPct: 2, yPct: 50 },
    { xPct: 20, yPct: 50 },
    { xPct: 20, yPct: 20 },
    { xPct: 50, yPct: 20 },
    { xPct: 50, yPct: 80 },
    { xPct: 80, yPct: 80 },
    { xPct: 80, yPct: 50 },
    { xPct: 98, yPct: 50 },
  ]),
  Forest: new GameMap("Bosque Plushie", "map-forest", [
    { xPct: 2, yPct: 30 },
    { xPct: 35, yPct: 30 },
    { xPct: 35, yPct: 70 },
    { xPct: 65, yPct: 70 },
    { xPct: 65, yPct: 30 },
    { xPct: 98, yPct: 30 },
  ]),
  Galaxy: new GameMap("Carrera Galáctica", "map-galaxy", [
    { xPct: 2, yPct: 80 },
    { xPct: 25, yPct: 80 },
    { xPct: 25, yPct: 20 },
    { xPct: 50, yPct: 20 },
    { xPct: 50, yPct: 60 },
    { xPct: 75, yPct: 60 },
    { xPct: 75, yPct: 20 },
    { xPct: 98, yPct: 20 },
  ]),
  Candy: new GameMap("Reino de Dulces", "map-candy", [
    { xPct: 2, yPct: 20 },
    { xPct: 30, yPct: 20 },
    { xPct: 30, yPct: 50 },
    { xPct: 60, yPct: 50 },
    { xPct: 60, yPct: 80 },
    { xPct: 98, yPct: 80 },
  ]),
};
