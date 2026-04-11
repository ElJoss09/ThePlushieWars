/**
 * Menu - Interfaz del menú principal
 * Responsabilidad: construir y controlar la pantalla de selección de mapa.
 * - Generar dinámicamente los botones de mapas desde MAP_LIST
 * - Poblar la tabla de oleadas desde WAVE_DEFINITIONS
 * - Mostrar / ocultar la pantalla de selección
 * - Manejar la transición al juego
 */
import { MAPS, MAP_LIST } from "../entities/Map.js";
import { WAVE_DEFINITIONS } from "../entities/Wave.js";

const MAP_ICONS = { Lava: "🌋", Forest: "🌲", Galaxy: "🌌", Candy: "🍬" };
const MAP_DESC = {
  Lava: "Desafíos de fuego",
  Forest: "Entre los árboles",
  Galaxy: "Invasores cósmicos",
  Candy: "Peligrosamente dulce",
};

export class Menu {
  /**
   * @param {Function} onMapSelected - callback(mapName) cuando el jugador elige un mapa
   */
  constructor(onMapSelected) {
    this._onMapSelected = onMapSelected;
  }

  // ── Inicializar el menú al cargar el DOM ──────────────────
  init() {
    this._buildMapGrid();
    this._buildWaveTable();
  }

  // ── Mostrar pantalla de selección ─────────────────────────
  show() {
    document.getElementById("map-selection").style.display = "flex";
    document.getElementById("game-container").style.display = "none";
    document.getElementById("game-over-overlay").style.display = "none";
  }

  // ── Ocultar pantalla de selección (al iniciar juego) ──────
  hide() {
    document.getElementById("map-selection").style.display = "none";
    document.getElementById("game-container").style.display = "flex";
  }

  // ── Construir botones de mapa ─────────────────────────────
  _buildMapGrid() {
    const grid = document.getElementById("map-grid");
    grid.innerHTML = ""; // limpiar por si se reconstruye

    MAP_LIST.forEach((name) => {
      const map = MAPS[name];
      const btn = document.createElement("button");
      btn.className = `map-btn ${name.toLowerCase()}-btn`;
      btn.innerHTML = `
        <span class="map-icon">${MAP_ICONS[name]}</span>
        <span class="map-name">${map.name}</span>
        <span class="map-desc">${MAP_DESC[name]}</span>`;
      btn.addEventListener("click", () => this._onMapSelected(name));
      grid.appendChild(btn);
    });
  }

  // ── Construir tabla de oleadas ────────────────────────────
  _buildWaveTable() {
    const tbody = document.getElementById("wave-preview");
    tbody.innerHTML = "";

    WAVE_DEFINITIONS.forEach((def) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${def.number}</td>
        <td>${def.count}${def.boss ? " + 👹" : ""}</td>
        <td>${def.hp}</td>
        <td>${def.speed} px/t</td>`;
      tbody.appendChild(tr);
    });
  }
}
