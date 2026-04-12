/**
 * GameMap - Mapa del juego
 * Lista secuencial de mapas disponibles (MAP_LIST).
 * Cada mapa define:
 *  - path: waypoints en porcentaje (xPct, yPct) → convertidos a px en main.js
 *  - towerTypes: las 3 torres disponibles en este mapa
 *  - enemyTheme: el tema de Cozies que aparecen
 */
export class GameMap {
  constructor(name, cssClass, path, towerTypes, enemyTheme) {
    this.name = name;
    this.cssClass = cssClass;
    this.path = path;
    this.towerTypes = towerTypes;
    this.enemyTheme = enemyTheme;
  }
}

/** Lista secuencial de mapas (Sequential List requerida por el doc) */
export const MAP_LIST = ["Lava", "Forest", "Galaxy", "Candy"];

export const MAPS = {
  Lava: new GameMap(
    "Tierra de Lava",
    "map-lava",
    [
      { xPct: 0, yPct: 62 },
      { xPct: 18, yPct: 62 },
      { xPct: 18, yPct: 22 },
      { xPct: 38, yPct: 22 },
      { xPct: 38, yPct: 78 },
      { xPct: 62, yPct: 78 },
      { xPct: 62, yPct: 38 },
      { xPct: 82, yPct: 38 },
      { xPct: 82, yPct: 62 },
      { xPct: 100, yPct: 62 },
    ],
    ["lava_basic", "lava_slow", "lava_area"],
    "lava",
  ),

  Forest: new GameMap(
    "Bosque Plushie",
    "map-forest",
    [
      { xPct: 0, yPct: 25 },
      { xPct: 30, yPct: 25 },
      { xPct: 30, yPct: 75 },
      { xPct: 60, yPct: 75 },
      { xPct: 60, yPct: 25 },
      { xPct: 100, yPct: 25 },
    ],
    ["forest_basic", "forest_slow", "forest_area"],
    "forest",
  ),

  Galaxy: new GameMap(
    "Carrera Galáctica",
    "map-galaxy",
    [
      { xPct: 0, yPct: 80 },
      { xPct: 22, yPct: 80 },
      { xPct: 22, yPct: 20 },
      { xPct: 48, yPct: 20 },
      { xPct: 48, yPct: 60 },
      { xPct: 75, yPct: 60 },
      { xPct: 75, yPct: 20 },
      { xPct: 100, yPct: 20 },
    ],
    ["galaxy_basic", "galaxy_slow", "galaxy_area"],
    "galaxy",
  ),

  Candy: new GameMap(
    "Reino de Dulces",
    "map-candy",
    [
      { xPct: 0, yPct: 18 },
      { xPct: 28, yPct: 18 },
      { xPct: 28, yPct: 50 },
      { xPct: 58, yPct: 50 },
      { xPct: 58, yPct: 82 },
      { xPct: 100, yPct: 82 },
    ],
    ["candy_basic", "candy_slow", "candy_area"],
    "candy",
  ),
};
