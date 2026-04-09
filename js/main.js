import { Game } from "./game.js";
import { Cozy } from "./entities/Cozy.js";
import { Tower } from "./entities/Tower.js";

// 🎮 Instancia del juego
let game = new Game();

// 🌊 Variables de control
let currentWave = 0;
let gameInterval = null;

// 🗺️ Mapas (lista secuencial)
const mapList = ["Lava", "Forest", "Galaxy", "Candy"];

// ==============================
// 🎯 INICIAR JUEGO
// ==============================
window.startGame = function(mapName) {
  console.log("Map selected:", mapName);

  // Reset juego
  game = new Game();
  currentWave = 0;

  // UI
  document.getElementById("menu").style.display = "none";
  document.getElementById("game").style.display = "block";

  startWave();
  startLoop();
};

// ==============================
// 🌊 OLEADAS
// ==============================
function startWave() {
  currentWave++;

  console.log("Starting wave:", currentWave);

  // Generar enemigos según dificultad
  let enemies = [];

  for (let i = 0; i < currentWave + 2; i++) {
    let hp = 50 + (currentWave * 20);

    // Tipos según mapa/onda
    let type = getEnemyType(currentWave);

    enemies.push(new Cozy(type, hp));
  }

  // Encolar enemigos
  enemies.forEach(enemy => game.spawnEnemy(enemy));
}

// ==============================
// 👾 TIPOS DE ENEMIGOS (tu temática)
// ==============================
function getEnemyType(wave) {
  if (wave < 3) return "Slime-Roll";
  if (wave < 5) return "Leafy Guardian";
  if (wave < 7) return "Astral Blob";
  return "Gummy Knight";
}

// ==============================
// 🧠 GAME LOOP (LO MÁS IMPORTANTE)
// ==============================
function startLoop() {
  if (gameInterval) clearInterval(gameInterval);

  gameInterval = setInterval(() => {
    game.update();
    updateUI();
    checkGameState();
  }, 1000); // cada 1 segundo
}

// ==============================
// 🖥️ ACTUALIZAR UI
// ==============================
function updateUI() {
  document.getElementById("health").textContent = game.playerHealth;
}

// ==============================
// ⚠️ ESTADO DEL JUEGO
// ==============================
function checkGameState() {
  if (game.playerHealth <= 0) {
    alert("Game Over 💀");
    clearInterval(gameInterval);
  }

  // Si no hay enemigos → siguiente wave
  if (game.enemyQueue.items.length === 0) {
    startWave();
  }
}

// ==============================
// 🏰 TORRES
// ==============================
window.addTower = function() {
  let tower = new Tower("Star Shooter", 20, 3);

  game.addTower(tower);

  console.log("Tower added");
};

// ==============================
// 🔄 UNDO / REDO
// ==============================
window.undo = function() {
  game.undo();
  console.log("Undo tower");
};

window.redo = function() {
  game.redo();
  console.log("Redo tower");
};