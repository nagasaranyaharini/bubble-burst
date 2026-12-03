/**
 * Buuble Burst — Initial Application & Engine Architecture
 *
 * Designed as a scalable foundation for a 5-level 2D HTML5 Canvas arcade game.
 * Gameplay systems and level mechanics will be added in subsequent phases.
 */

(function () {
  "use strict";

  /**
   * Immutable core configuration and visual tokens shared across the engine.
   */
  const CONFIG = Object.freeze({
    TITLE: "Buuble Burst",
    TOTAL_LEVELS: 5,
    LOGICAL_WIDTH: 480,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    COLORS: Object.freeze({
      bgTop: "#091024",
      bgBottom: "#060914",
      gridLine: "rgba(148, 163, 184, 0.06)",
      cyan: "#22d3ee",
      cyanSoft: "rgba(34, 211, 238, 0.16)",
      purple: "#a855f7",
      purpleSoft: "rgba(168, 85, 247, 0.16)",
      textPrimary: "#f1f5f9",
      textSecondary: "#94a3b8",
      surfaceBorder: "rgba(148, 163, 184, 0.18)"
    })
  });

  /**
   * High-level lifecycle states. Future phases can extend or transition between these.
   */
  const GameState = Object.freeze({
    BOOT: "boot",
    READY: "ready"
  });

  /**
   * Scalable 5-level registry.
   * Each entry serves as the contract for future level configuration data.
   */
  const LEVEL_CATALOG = Object.freeze([
    Object.freeze({ id: 1, name: "Level 1", resourcePath: "assets/resources/level-1.json" }),
    Object.freeze({ id: 2, name: "Level 2", resourcePath: "assets/resources/level-2.json" }),
    Object.freeze({ id: 3, name: "Level 3", resourcePath: "assets/resources/level-3.json" }),
    Object.freeze({ id: 4, name: "Level 4", resourcePath: "assets/resources/level-4.json" }),
    Object.freeze({ id: 5, name: "Level 5", resourcePath: "assets/resources/level-5.json" })
  ]);

  /**
   * Manages loading and caching of images, audio, and external level resources
   * located inside the `assets/` directory.
   */
  class AssetManager {
    constructor() {
      this.images = new Map();
      this.sounds = new Map();
      this.resources = new Map();
    }

    /**
     * Registers or retrieves cached image assets in future phases.
     * @param {string} key
     * @returns {HTMLImageElement | undefined}
     */
    getImage(key) {
      return this.images.get(key);
    }

    /**
     * Retrieves cached audio assets in future phases.
     * @param {string} key
     * @returns {HTMLAudioElement | undefined}
     */
    getSound(key) {
      return this.sounds.get(key);
    }

    /**
     * Retrieves cached JSON/data resources in future phases.
     * @param {string} key
     * @returns {unknown}
     */
    getResource(key) {
      return this.resources.get(key);
    }
  }

  /**
   * Coordinates the 5-level structure without embedding level-specific gameplay logic.
   */
  class LevelManager {
    /**
     * @param {readonly object[]} levels
     */
    constructor(levels) {
      this.levels = levels;
      this.currentIndex = 0;
    }

    get totalLevels() {
      return this.levels.length;
    }

    get currentLevel() {
      return this.levels[this.currentIndex] || null;
    }

    /**
     * Selects a level by 1-based level number.
     * @param {number} levelNumber
     * @returns {boolean}
     */
    selectLevel(levelNumber) {
      const targetIndex = levelNumber - 1;
      if (targetIndex < 0 || targetIndex >= this.levels.length) {
        return false;
      }
      this.currentIndex = targetIndex;
      return true;
    }

    hasNextLevel() {
      return this.currentIndex < this.levels.length - 1;
    }
  }

  /**
   * Base scene contract. Future scenes (Title, Gameplay, LevelSelect, Results)
   * can extend this class and plug directly into the engine.
   */
  class BaseScene {
    /**
     * @param {GameEngine} engine
     */
    constructor(engine) {
      this.engine = engine;
    }

    enter() {}
    exit() {}
    /** @param {number} _dt */
    update(_dt) {}
    /** @param {CanvasRenderingContext2D} _ctx */
    render(_ctx) {}
  }

  /**
   * Initial placeholder scene verifying canvas setup, DPI scaling, and visual theme.
   */
  class StandbyScene extends BaseScene {
    constructor(engine) {
      super(engine);
      this.elapsed = 0;
    }

    /**
     * @param {number} dt
     */
    update(dt) {
      this.elapsed += dt;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = CONFIG;

      this.drawBackdrop(ctx, w, h, COLORS);
      this.drawSubtleGrid(ctx, w, h, COLORS.gridLine);
      this.drawCenterEmblem(ctx, w, h, COLORS);
    }

    drawBackdrop(ctx, w, h, colors) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, colors.bgTop);
      bg.addColorStop(1, colors.bgBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cyanGlow = ctx.createRadialGradient(w * 0.25, h * 0.22, 10, w * 0.25, h * 0.22, 240);
      cyanGlow.addColorStop(0, colors.cyanSoft);
      cyanGlow.addColorStop(1, "transparent");
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, w, h);

      const purpleGlow = ctx.createRadialGradient(w * 0.78, h * 0.78, 10, w * 0.78, h * 0.78, 260);
      purpleGlow.addColorStop(0, colors.purpleSoft);
      purpleGlow.addColorStop(1, "transparent");
      ctx.fillStyle = purpleGlow;
      ctx.fillRect(0, 0, w, h);
    }

    drawSubtleGrid(ctx, w, h, strokeColor) {
      const step = 40;
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = step; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }

      ctx.stroke();
      ctx.restore();
    }

    drawCenterEmblem(ctx, w, h, colors) {
      const cx = w / 2;
      const cy = h / 2;
      const pulse = 1 + Math.sin(this.elapsed * 2) * 0.03;

      ctx.save();
      ctx.translate(cx, cy);

      // Ambient outer ring
      ctx.beginPath();
      ctx.arc(0, -24, 68 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Secondary accent ring
      ctx.beginPath();
      ctx.arc(0, -24, 52, 0, Math.PI * 2);
      const ringGradient = ctx.createLinearGradient(-52, -76, 52, 28);
      ringGradient.addColorStop(0, colors.cyan);
      ringGradient.addColorStop(1, colors.purple);
      ctx.strokeStyle = ringGradient;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Minimal emblem core
      const orbGradient = ctx.createRadialGradient(-10, -34, 4, 0, -24, 34);
      orbGradient.addColorStop(0, "rgba(34, 211, 238, 0.65)");
      orbGradient.addColorStop(0.6, "rgba(168, 85, 247, 0.28)");
      orbGradient.addColorStop(1, "rgba(17, 26, 51, 0.1)");
      ctx.fillStyle = orbGradient;
      ctx.beginPath();
      ctx.arc(0, -24, 34, 0, Math.PI * 2);
      ctx.fill();

      // Title
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 28px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = colors.textPrimary;
      ctx.fillText(CONFIG.TITLE, 0, 74);

      // Architecture status subtitle
      ctx.font = '500 13px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = colors.textSecondary;
      ctx.fillText(
        `Canvas Ready • ${this.engine.levels.totalLevels}-Level Architecture`,
        0,
        106
      );

      // Minimal 5-level slot indicators
      const dotSpacing = 20;
      const totalWidth = (CONFIG.TOTAL_LEVELS - 1) * dotSpacing;
      for (let i = 0; i < CONFIG.TOTAL_LEVELS; i++) {
        const dx = -totalWidth / 2 + i * dotSpacing;
        const dy = 138;
        ctx.beginPath();
        ctx.arc(dx, dy, 4, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? colors.cyan : "rgba(148, 163, 184, 0.28)";
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * Core game engine managing canvas scaling, scenes, assets, levels, and frame loop.
   */
  class GameEngine {
    /**
     * @param {HTMLCanvasElement} canvas
     */
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      if (!this.ctx) {
        throw new Error("2D rendering context is unavailable.");
      }

      this.state = GameState.BOOT;
      this.assets = new AssetManager();
      this.levels = new LevelManager(LEVEL_CATALOG);
      this.scenes = new Map();
      this.activeScene = null;

      this.rafId = null;
      this.lastTimestamp = 0;

      this.handleResize = this.resize.bind(this);
      this.handleFrame = this.tick.bind(this);
    }

    /**
     * Registers a named scene for modular state transitions.
     * @param {string} name
     * @param {BaseScene} scene
     */
    registerScene(name, scene) {
      this.scenes.set(name, scene);
    }

    /**
     * Switches to a registered scene by name.
     * @param {string} name
     */
    setScene(name) {
      const nextScene = this.scenes.get(name);
      if (!nextScene) {
        throw new Error(`Scene "${name}" is not registered.`);
      }

      if (this.activeScene) {
        this.activeScene.exit();
      }

      this.activeScene = nextScene;
      this.activeScene.enter();
    }

    /**
     * Configures crisp high-DPI canvas scaling mapped to logical coordinates.
     */
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = CONFIG.LOGICAL_WIDTH * dpr;
      this.canvas.height = CONFIG.LOGICAL_HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /**
     * Initializes scenes, viewport listeners, and starts the render loop.
     */
    start() {
      this.registerScene(GameState.READY, new StandbyScene(this));
      this.resize();
      window.addEventListener("resize", this.handleResize);

      this.state = GameState.READY;
      this.setScene(GameState.READY);

      this.lastTimestamp = performance.now();
      this.rafId = window.requestAnimationFrame(this.handleFrame);
    }

    /**
     * Stops the animation loop and detaches listeners cleanly.
     */
    stop() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener("resize", this.handleResize);
    }

    /**
     * Main animation frame callback.
     * @param {number} timestamp
     */
    tick(timestamp) {
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DELTA_SECONDS);
      this.lastTimestamp = timestamp;

      if (this.activeScene) {
        this.activeScene.update(dt);
        this.activeScene.render(this.ctx);
      }

      this.rafId = window.requestAnimationFrame(this.handleFrame);
    }
  }

  /**
   * Application bootstrap.
   */
  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      console.error("Buuble Burst: Could not locate #game-canvas element.");
      return;
    }

    const engine = new GameEngine(canvas);
    engine.start();

    // Expose read-only reference for debugging and future phase inspection
    window.BuubleBurst = Object.freeze({
      config: CONFIG,
      engine
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
