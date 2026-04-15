/**
 * Tutorial - Overlay de introducción al juego
 * 4 pasos que explican las mecánicas principales.
 * Se muestra la primera vez que se inicia un mapa.
 */
export class Tutorial {
  constructor() {
    this.currentStep = 0;
    this.steps = [
      {
        icon: "🧸",
        title: "¡Bienvenido a The Plushie Wars!",
        text: "Tu misión es proteger el castillo (🏰) de las invasiones de los Cozies. Si llegan al castillo, perderás vida.",
      },
      {
        icon: "🏰",
        title: "Construir Defensas",
        text: "Selecciona una torre en el panel izquierdo y haz clic en el mapa para colocarla. No puedes ponerlas encima del camino ni muy juntas.",
      },
      {
        icon: "↩️",
        title: "Historial — Undo / Redo",
        text: "Si te equivocas, usa Deshacer (↩️) o Rehacer (↪️). Al colocar una nueva torre, el historial de rehacer se limpia automáticamente.",
      },
      {
        icon: "🌊",
        title: "Enviar Oleadas",
        text: '¡Cuando tus defensas estén listas, presiona "Enviar Oleada"! Hay 6 oleadas con dificultad creciente. La última trae un BOSS 👹.',
      },
    ];

    this._overlay = document.getElementById("tutorial-overlay");
    this._title = document.getElementById("tut-title");
    this._icon = document.getElementById("tut-icon");
    this._text = document.getElementById("tut-text");
    this._dots = document.getElementById("tut-dots");
    this._btnPrev = document.getElementById("tut-btn-prev");
    this._btnNext = document.getElementById("tut-btn-next");
  }

  show() {
    this.currentStep = 0;
    if (this._overlay) {
      this._overlay.style.display = "flex";
      this._render();
    }
  }

  hide() {
    if (this._overlay) this._overlay.style.display = "none";
  }

  next() {
    if (this.currentStep < this.steps.length - 1) {
      this.currentStep++;
      this._render();
    } else {
      this.hide();
    }
  }

  prev() {
    if (this.currentStep > 0) {
      this.currentStep--;
      this._render();
    }
  }

  _render() {
    const step = this.steps[this.currentStep];
    if (this._title) this._title.textContent = step.title;
    if (this._icon) this._icon.textContent = step.icon;
    if (this._text) this._text.textContent = step.text;

    // Puntos de paginación
    if (this._dots) {
      this._dots.innerHTML = "";
      this.steps.forEach((_, i) => {
        const dot = document.createElement("div");
        dot.className = "tut-dot" + (i === this.currentStep ? " active" : "");
        this._dots.appendChild(dot);
      });
    }

    if (this._btnPrev)
      this._btnPrev.style.visibility =
        this.currentStep === 0 ? "hidden" : "visible";
    if (this._btnNext)
      this._btnNext.textContent =
        this.currentStep === this.steps.length - 1
          ? "¡A Jugar! 🎮"
          : "Siguiente →";
  }
}
