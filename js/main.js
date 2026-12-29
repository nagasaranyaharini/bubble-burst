document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const container = document.getElementById("canvas-container");

  const game = new window.BubbleBurstGame({
    canvas,
    container,
    config: window.BubbleBurstConfig,
    ui: {
      target: document.getElementById("target"),
      lives: document.getElementById("lives"),
      score: document.getElementById("score"),
      level: document.getElementById("level"),
      popped: document.getElementById("popped"),
      playBtn: document.getElementById("play-btn"),
      levelsBtn: document.getElementById("levels-btn"),
      levelsBackBtn: document.getElementById("levels-back-btn"),
      levelSelectOverlay: document.getElementById("level-select-overlay"),
      levelGrid: document.getElementById("level-grid"),
      muteBtn: document.getElementById("mute-btn"),
      menuBtn: document.getElementById("menu-btn"),
      pauseMenuBtn: document.getElementById("pause-menu-btn"),
      retryBtn: document.getElementById("retry-btn"),
      gameoverLevelsBtn: document.getElementById("gameover-levels-btn"),
      gameoverMenuBtn: document.getElementById("gameover-menu-btn"),
      toggleBtn: document.getElementById("toggle-btn"),
      resumeBtn: document.getElementById("resume-btn"),
      resetBtn: document.getElementById("reset-btn"),
      landingOverlay: document.getElementById("landing-overlay"),
      pauseOverlay: document.getElementById("pause-overlay"),
      gameoverOverlay: document.getElementById("gameover-overlay"),
      finalScore: document.getElementById("final-score"),
      finalLevel: document.getElementById("final-level"),
      finalCompleted: document.getElementById("final-completed"),
      victoryOverlay: document.getElementById("victory-overlay"),
      victoryScore: document.getElementById("victory-score"),
      victoryCompleted: document.getElementById("victory-completed"),
      victoryPopped: document.getElementById("victory-popped"),
      victoryRetryBtn: document.getElementById("victory-retry-btn"),
      victoryLevelsBtn: document.getElementById("victory-levels-btn"),
      victoryMenuBtn: document.getElementById("victory-menu-btn")
    }
  });

  game.init();
});
