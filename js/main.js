document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const container = document.getElementById("canvas-container");

  const game = new window.BubbleBurstGame({
    canvas,
    container,
    config: window.BubbleBurstConfig,
    ui: {
      score: document.getElementById("score"),
      level: document.getElementById("level"),
      popped: document.getElementById("popped"),
      toggleBtn: document.getElementById("toggle-btn"),
      resumeBtn: document.getElementById("resume-btn"),
      resetBtn: document.getElementById("reset-btn"),
      pauseOverlay: document.getElementById("pause-overlay")
    }
  });

  game.init();
});
