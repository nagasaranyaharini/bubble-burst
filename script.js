/**
 * Bubble Burst — Application, Screen Navigation & HTML5 Canvas Game Scene
 *
 * Phase 03: Responsive HTML5 Canvas game stage with dark navy gradient,
 * cyan/purple lighting, decorative stars, coordinate scaling, HUD bindings,
 * and modular rendering layers ready for future bubble sprites and physics.
 */

(function () {
  "use strict";

  /**
   * Immutable core configuration and visual tokens shared across the engine.
   */
  const CONFIG = Object.freeze({
    TITLE: "Bubble Burst",
    VERSION: "0.3.0",
    TOTAL_LEVELS: 5,
    DEFAULT_LIVES: 3,
    LOGICAL_WIDTH: 480,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    TRANSITION_MS: 320,
    STAR_COUNT: 56,
    GLOW_ORB_COUNT: 5,
    COLORS: Object.freeze({
      bgTop: "#060b1c",
      bgMid: "#0b142d",
      bgBottom: "#050914",
      gridLine: "rgba(148, 163, 184, 0.045)",
      cyan: "#22d3ee",
      cyanSoft: "rgba(34, 211, 238, 0.16)",
      softBlue: "#60a5fa",
      softBlueSoft: "rgba(96, 165, 250, 0.12)",
      purple: "#a855f7",
      purpleSoft: "rgba(168, 85, 247, 0.16)",
      pink: "#ec4899",
      textPrimary: "#f8fafc",
      textSecondary: "#94a3b8",
      surfaceBorder: "rgba(148, 163, 184, 0.18)"
    })
  });

  /**
   * High-level lifecycle states. Future phases can extend or transition between these.
   */
  const GameState = Object.freeze({
    BOOT: "boot",
    LANDING: "landing",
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

    get currentLevelNumber() {
      return this.currentIndex + 1;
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
   * Normalizes mouse and touch pointer events into logical canvas coordinates
   * (`0..LOGICAL_WIDTH`, `0..LOGICAL_HEIGHT`) regardless of CSS scaling or DPR.
   */
  class InputManager {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {number} logicalWidth
     * @param {number} logicalHeight
     */
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.pointer = {
        x: logicalWidth / 2,
        y: logicalHeight / 2,
        active: false,
        down: false
      };

      this.isBound = false;
      this.onPointerMove = this.handlePointerMove.bind(this);
      this.onPointerDown = this.handlePointerDown.bind(this);
      this.onPointerUp = this.handlePointerUp.bind(this);
      this.onPointerLeave = this.handlePointerLeave.bind(this);
    }

    /**
     * Maps client viewport coordinates to logical canvas coordinates.
     * @param {number} clientX
     * @param {number} clientY
     * @returns {{ x: number, y: number } | null}
     */
    clientToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }

      const scaleX = this.logicalWidth / rect.width;
      const scaleY = this.logicalHeight / rect.height;

      const x = Math.min(Math.max((clientX - rect.left) * scaleX, 0), this.logicalWidth);
      const y = Math.min(Math.max((clientY - rect.top) * scaleY, 0), this.logicalHeight);

      return { x, y };
    }

    /**
     * Extracts client coordinates from mouse, pointer, or touch events.
     * @param {PointerEvent | MouseEvent | TouchEvent} event
     * @returns {{ x: number, y: number } | null}
     */
    getEventLogicalPoint(event) {
      if ("clientX" in event && typeof event.clientX === "number") {
        return this.clientToLogical(event.clientX, event.clientY);
      }
      if ("touches" in event && event.touches.length > 0) {
        const touch = event.touches[0];
        return this.clientToLogical(touch.clientX, touch.clientY);
      }
      return null;
    }

    attach() {
      if (this.isBound) {
        return;
      }
      this.canvas.addEventListener("pointermove", this.onPointerMove);
      this.canvas.addEventListener("pointerdown", this.onPointerDown);
      window.addEventListener("pointerup", this.onPointerUp);
      this.canvas.addEventListener("pointercancel", this.onPointerLeave);
      this.canvas.addEventListener("pointerleave", this.onPointerLeave);
      this.isBound = true;
    }

    detach() {
      if (!this.isBound) {
        return;
      }
      this.canvas.removeEventListener("pointermove", this.onPointerMove);
      this.canvas.removeEventListener("pointerdown", this.onPointerDown);
      window.removeEventListener("pointerup", this.onPointerUp);
      this.canvas.removeEventListener("pointercancel", this.onPointerLeave);
      this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
      this.pointer.active = false;
      this.pointer.down = false;
      this.isBound = false;
    }

    handlePointerMove(event) {
      const pt = this.getEventLogicalPoint(event);
      if (pt) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.active = true;
      }
    }

    handlePointerDown(event) {
      const pt = this.getEventLogicalPoint(event);
      if (pt) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.active = true;
        this.pointer.down = true;
      }
    }

    handlePointerUp() {
      this.pointer.down = false;
    }

    handlePointerLeave() {
      this.pointer.active = false;
      this.pointer.down = false;
    }
  }

  /**
   * Manages the HUD DOM elements (Score, Level, Lives, Next Bubble).
   * Initialized with Phase 03 placeholder state and ready for future gameplay updates.
   */
  class HUDManager {
    /**
     * @param {object} elements
     * @param {HTMLElement | null} elements.scoreEl
     * @param {HTMLElement | null} elements.levelEl
     * @param {HTMLElement | null} elements.livesEl
     * @param {HTMLElement | null} elements.nextBubbleEl
     */
    constructor({ scoreEl, levelEl, livesEl, nextBubbleEl }) {
      this.scoreEl = scoreEl;
      this.levelEl = levelEl;
      this.livesEl = livesEl;
      this.nextBubbleEl = nextBubbleEl;
    }

    /**
     * @param {number} score
     */
    setScore(score) {
      if (this.scoreEl) {
        this.scoreEl.textContent = String(score);
      }
    }

    /**
     * @param {number} levelNumber
     * @param {number} totalLevels
     */
    setLevel(levelNumber, totalLevels) {
      if (this.levelEl) {
        this.levelEl.textContent = `${levelNumber} / ${totalLevels}`;
      }
    }

    /**
     * @param {number} lives
     */
    setLives(lives) {
      if (!this.livesEl) {
        return;
      }
      const pips = this.livesEl.querySelectorAll(".life-pip");
      pips.forEach((pip, index) => {
        pip.classList.toggle("is-active", index < lives);
      });
      this.livesEl.setAttribute("aria-label", `${lives} Lives`);
    }

    /**
     * @param {string | number | null} label
     */
    setNextBubble(label) {
      if (!this.nextBubbleEl) {
        return;
      }
      const textEl = this.nextBubbleEl.querySelector(".next-bubble-placeholder");
      if (textEl) {
        textEl.textContent = label === null || label === undefined ? "--" : String(label);
      }
    }

    reset() {
      this.setScore(0);
      this.setLevel(1, CONFIG.TOTAL_LEVELS);
      this.setLives(CONFIG.DEFAULT_LIVES);
      this.setNextBubble(null);
    }
  }

  /**
   * Renders the animated dark navy backdrop, ambient cyan/purple lighting,
   * soft floating bokeh orbs, and twinkling starfield.
   * Separated so game entities can layer cleanly on top.
   */
  class BackdropRenderer {
    /**
     * @param {number} width
     * @param {number} height
     */
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.elapsed = 0;
      this.stars = this.createStars(CONFIG.STAR_COUNT);
      this.glowOrbs = this.createGlowOrbs(CONFIG.GLOW_ORB_COUNT);
    }

    /**
     * Deterministic pseudo-random helper for consistent star/orb placement.
     * @param {number} seed
     * @returns {number}
     */
    seededValue(seed) {
      const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return raw - Math.floor(raw);
    }

    createStars(count) {
      const palette = [
        "rgba(248, 250, 252, 1)",
        "rgba(186, 230, 253, 1)",
        "rgba(34, 211, 238, 0.95)",
        "rgba(216, 180, 254, 0.95)"
      ];

      const stars = [];
      for (let i = 0; i < count; i++) {
        const s1 = this.seededValue(i * 4 + 1);
        const s2 = this.seededValue(i * 4 + 2);
        const s3 = this.seededValue(i * 4 + 3);
        const s4 = this.seededValue(i * 4 + 4);

        stars.push({
          x: 16 + s1 * (this.width - 32),
          y: 16 + s2 * (this.height - 32),
          radius: 0.75 + s3 * 1.65,
          baseAlpha: 0.18 + s4 * 0.52,
          twinkleSpeed: 1.1 + s3 * 2.2,
          phase: s1 * Math.PI * 2,
          color: palette[i % palette.length],
          hasCrossFlare: i % 9 === 0
        });
      }
      return stars;
    }

    createGlowOrbs(count) {
      const colors = [
        "rgba(34, 211, 238, 0.08)",
        "rgba(168, 85, 247, 0.08)",
        "rgba(96, 165, 250, 0.07)",
        "rgba(236, 72, 153, 0.055)"
      ];

      const orbs = [];
      for (let i = 0; i < count; i++) {
        const s1 = this.seededValue(i * 7 + 11);
        const s2 = this.seededValue(i * 7 + 13);
        const s3 = this.seededValue(i * 7 + 17);

        orbs.push({
          baseX: 60 + s1 * (this.width - 120),
          baseY: 70 + s2 * (this.height - 140),
          radius: 56 + s3 * 64,
          driftX: 12 + s2 * 14,
          driftY: 10 + s1 * 16,
          speed: 0.35 + s3 * 0.25,
          phase: s1 * Math.PI * 2,
          color: colors[i % colors.length]
        });
      }
      return orbs;
    }

    /**
     * @param {number} dt
     */
    update(dt) {
      this.elapsed += dt;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} reducedMotion
     */
    render(ctx, reducedMotion) {
      const w = this.width;
      const h = this.height;
      const colors = CONFIG.COLORS;
      const t = reducedMotion ? 0 : this.elapsed;

      // 1. Base dark navy vertical gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, colors.bgTop);
      bg.addColorStop(0.55, colors.bgMid);
      bg.addColorStop(1, colors.bgBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Ambient cyan & purple radial lighting
      const cyanPulse = 1 + Math.sin(t * 0.7) * 0.06;
      const cyanGlow = ctx.createRadialGradient(
        w * 0.2,
        h * 0.18,
        12,
        w * 0.2,
        h * 0.18,
        270 * cyanPulse
      );
      cyanGlow.addColorStop(0, colors.cyanSoft);
      cyanGlow.addColorStop(0.55, "rgba(34, 211, 238, 0.05)");
      cyanGlow.addColorStop(1, "transparent");
      ctx.fillStyle = cyanGlow;
      ctx.fillRect(0, 0, w, h);

      const purplePulse = 1 + Math.cos(t * 0.6) * 0.06;
      const purpleGlow = ctx.createRadialGradient(
        w * 0.82,
        h * 0.8,
        12,
        w * 0.82,
        h * 0.8,
        290 * purplePulse
      );
      purpleGlow.addColorStop(0, colors.purpleSoft);
      purpleGlow.addColorStop(0.55, "rgba(168, 85, 247, 0.05)");
      purpleGlow.addColorStop(1, "transparent");
      ctx.fillStyle = purpleGlow;
      ctx.fillRect(0, 0, w, h);

      const centerGlow = ctx.createRadialGradient(w * 0.5, h * 0.48, 8, w * 0.5, h * 0.48, 220);
      centerGlow.addColorStop(0, colors.softBlueSoft);
      centerGlow.addColorStop(1, "transparent");
      ctx.fillStyle = centerGlow;
      ctx.fillRect(0, 0, w, h);

      // 3. Soft drifting background light orbs
      this.renderGlowOrbs(ctx, t);

      // 4. Subtle arcade coordinate grid
      this.renderSubtleGrid(ctx, w, h, colors.gridLine);

      // 5. Decorative twinkling stars
      this.renderStars(ctx, t);
    }

    renderGlowOrbs(ctx, t) {
      for (let i = 0; i < this.glowOrbs.length; i++) {
        const orb = this.glowOrbs[i];
        const x = orb.baseX + Math.sin(t * orb.speed + orb.phase) * orb.driftX;
        const y = orb.baseY + Math.cos(t * orb.speed * 0.85 + orb.phase) * orb.driftY;

        const grad = ctx.createRadialGradient(x, y, 0, x, y, orb.radius);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, "transparent");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, orb.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderSubtleGrid(ctx, w, h, strokeColor) {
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

    renderStars(ctx, t) {
      ctx.save();
      for (let i = 0; i < this.stars.length; i++) {
        const star = this.stars[i];
        const twinkle = 0.55 + 0.45 * Math.sin(t * star.twinkleSpeed + star.phase);
        const alpha = star.baseAlpha * twinkle;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fill();

        if (star.hasCrossFlare) {
          const flareLen = star.radius * 3.4;
          ctx.strokeStyle = star.color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(star.x - flareLen, star.y);
          ctx.lineTo(star.x + flareLen, star.y);
          ctx.moveTo(star.x, star.y - flareLen);
          ctx.lineTo(star.x, star.y + flareLen);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  /**
   * Base scene contract. Future scenes (Gameplay, LevelComplete, GameOver)
   * extend this class and plug directly into the engine.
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
   * Phase 03 HTML5 Canvas Game Scene.
   * Establishes layered rendering (Backdrop -> Entities -> Stage Guide) so future
   * bubble sprites, movement, and collision detection can be plugged in cleanly.
   */
  class GameStageScene extends BaseScene {
    /**
     * @param {GameEngine} engine
     */
    constructor(engine) {
      super(engine);
      this.elapsed = 0;
      this.backdrop = new BackdropRenderer(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      // Reserved entity container for future phases (bubble sprites & particle bursts)
      this.entities = [];
    }

    enter() {
      this.engine.hud.reset();
    }

    /**
     * @param {number} dt
     */
    update(dt) {
      this.elapsed += dt;
      this.backdrop.update(dt);
      this.updateEntities(dt);
    }

    /**
     * Hook for future bubble movement and collision updates.
     * @param {number} _dt
     */
    updateEntities(_dt) {
      // Intentionally empty in Phase 03 (no bubble gameplay yet).
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const reducedMotion = this.engine.prefersReducedMotion;

      // Layer 1: Background gradient, lighting, soft orbs, grid, and stars
      this.backdrop.render(ctx, reducedMotion);

      // Layer 2: Reserved Gameplay Entity Layer (future bubble sprites & effects)
      this.renderEntities(ctx);

      // Layer 3: Subtle stage frame & placeholder readiness centerpiece
      this.renderStagePlaceholder(ctx, reducedMotion);
    }

    /**
     * Hook for future bubble sprite and burst effect rendering.
     * @param {CanvasRenderingContext2D} _ctx
     */
    renderEntities(_ctx) {
      // Intentionally empty in Phase 03 (no bubble gameplay yet).
    }

    /**
     * Renders subtle inner stage framing and readiness emblem without gameplay.
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} reducedMotion
     */
    renderStagePlaceholder(ctx, reducedMotion) {
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = CONFIG;
      const cx = w / 2;
      const cy = h / 2;
      const pulse = reducedMotion ? 1 : 1 + Math.sin(this.elapsed * 1.8) * 0.03;

      ctx.save();

      // Subtle inner playfield vignette frame
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      ctx.strokeRect(18.5, 18.5, w - 37, h - 37);

      ctx.translate(cx, cy);

      // Ambient outer ring
      ctx.beginPath();
      ctx.arc(0, -26, 72 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Gradient accent ring
      ctx.beginPath();
      ctx.arc(0, -26, 54, 0, Math.PI * 2);
      const ringGradient = ctx.createLinearGradient(-54, -80, 54, 28);
      ringGradient.addColorStop(0, colorsWithAlpha(COLORS.cyan, 0.9));
      ringGradient.addColorStop(0.5, colorsWithAlpha(COLORS.softBlue, 0.85));
      ringGradient.addColorStop(1, colorsWithAlpha(COLORS.purple, 0.9));
      ctx.strokeStyle = ringGradient;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Glossy translucent center orb
      const orbGradient = ctx.createRadialGradient(-12, -38, 4, 0, -26, 36);
      orbGradient.addColorStop(0, "rgba(165, 243, 252, 0.72)");
      orbGradient.addColorStop(0.45, "rgba(34, 211, 238, 0.32)");
      orbGradient.addColorStop(0.8, "rgba(168, 85, 247, 0.24)");
      orbGradient.addColorStop(1, "rgba(17, 26, 51, 0.06)");
      ctx.fillStyle = orbGradient;
      ctx.beginPath();
      ctx.arc(0, -26, 36, 0, Math.PI * 2);
      ctx.fill();

      // Specular highlight inside center orb
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.ellipse(-11, -39, 9, 5, -0.45, 0, Math.PI * 2);
      ctx.fill();

      // Stage Title
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '700 24px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText("GAME STAGE READY", 0, 74);

      // Subtitle referencing the 5-level architecture
      ctx.font = '500 13px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.textSecondary;
      ctx.fillText(
        `Level ${this.engine.levels.currentLevelNumber} of ${this.engine.levels.totalLevels} \u2022 Canvas Initialized`,
        0,
        104
      );

      // 5-level slot indicators
      const dotSpacing = 22;
      const totalWidth = (CONFIG.TOTAL_LEVELS - 1) * dotSpacing;
      for (let i = 0; i < CONFIG.TOTAL_LEVELS; i++) {
        const dx = -totalWidth / 2 + i * dotSpacing;
        const dy = 136;
        const isCurrent = i === this.engine.levels.currentIndex;

        ctx.beginPath();
        ctx.arc(dx, dy, isCurrent ? 5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? COLORS.cyan : "rgba(148, 163, 184, 0.28)";
        ctx.fill();
      }

      ctx.restore();
    }
  }

  /**
   * Helper to turn a 6-digit hex color into rgba().
   * @param {string} hex
   * @param {number} alpha
   * @returns {string}
   */
  function colorsWithAlpha(hex, alpha) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Core game engine managing canvas resolution, coordinate scaling, scenes,
   * assets, levels, HUD bindings, and the requestAnimationFrame() loop.
   */
  class GameEngine {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {HUDManager} hud
     */
    constructor(canvas, hud) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      if (!this.ctx) {
        throw new Error("2D rendering context is unavailable.");
      }

      this.state = GameState.BOOT;
      this.assets = new AssetManager();
      this.levels = new LevelManager(LEVEL_CATALOG);
      this.hud = hud;
      this.input = new InputManager(canvas, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      this.scenes = new Map();
      this.activeScene = null;

      this.initialized = false;
      this.rafId = null;
      this.lastTimestamp = 0;
      this.dpr = 1;

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.handleResize = this.resize.bind(this);
      this.handleFrame = this.tick.bind(this);
    }

    get prefersReducedMotion() {
      return this.reducedMotionQuery.matches;
    }

    /**
     * Registers default scenes once during engine initialization.
     */
    init() {
      if (this.initialized) {
        return;
      }
      this.registerScene(GameState.READY, new GameStageScene(this));
      this.setScene(GameState.READY);
      this.initialized = true;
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
     * Configures crisp high-DPI canvas backing resolution mapped to logical coordinates.
     */
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;

      const targetWidth = Math.round(CONFIG.LOGICAL_WIDTH * dpr);
      const targetHeight = Math.round(CONFIG.LOGICAL_HEIGHT * dpr);

      if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
        this.canvas.width = targetWidth;
        this.canvas.height = targetHeight;
      }

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (this.activeScene) {
        this.activeScene.render(this.ctx);
      }
    }

    /**
     * Starts or resumes the render loop, input listeners, and resize handling.
     */
    start() {
      this.init();
      this.resize();
      this.input.attach();

      if (this.rafId === null) {
        window.addEventListener("resize", this.handleResize);
        this.state = GameState.READY;
        this.lastTimestamp = performance.now();
        this.rafId = window.requestAnimationFrame(this.handleFrame);
      }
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
      this.input.detach();
      this.state = GameState.LANDING;
    }

    /**
     * Main requestAnimationFrame() callback.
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
   * Coordinates UI screen transitions between the Landing Screen and Game Screen.
   */
  class ScreenController {
    /**
     * @param {object} options
     * @param {HTMLElement} options.landingScreen
     * @param {HTMLElement} options.gameScreen
     * @param {HTMLButtonElement} options.playButton
     * @param {HTMLButtonElement | null} options.backButton
     * @param {GameEngine} options.engine
     */
    constructor({ landingScreen, gameScreen, playButton, backButton, engine }) {
      this.landingScreen = landingScreen;
      this.gameScreen = gameScreen;
      this.playButton = playButton;
      this.backButton = backButton;
      this.engine = engine;

      this.currentScreen = "landing";
      this.isTransitioning = false;
      this.transitionTimer = null;

      this.onPlayClick = this.showGameScreen.bind(this);
      this.onBackClick = this.showLandingScreen.bind(this);
    }

    bindEvents() {
      this.playButton.addEventListener("click", this.onPlayClick);
      if (this.backButton) {
        this.backButton.addEventListener("click", this.onBackClick);
      }
    }

    /**
     * Transitions smoothly from the Landing Screen to the HTML5 Canvas Game Screen.
     */
    showGameScreen() {
      if (this.currentScreen === "game" || this.isTransitioning) {
        return;
      }

      this.transitionTo(this.landingScreen, this.gameScreen, "game", () => {
        this.engine.start();
      });
    }

    /**
     * Transitions smoothly from the Game Screen back to the Landing Screen.
     */
    showLandingScreen() {
      if (this.currentScreen === "landing" || this.isTransitioning) {
        return;
      }

      this.engine.stop();
      this.transitionTo(this.gameScreen, this.landingScreen, "landing");
    }

    /**
     * Handles accessible fade transitions between two separate UI sections.
     * @param {HTMLElement} outgoing
     * @param {HTMLElement} incoming
     * @param {"landing" | "game"} targetName
     * @param {() => void} [onReveal]
     */
    transitionTo(outgoing, incoming, targetName, onReveal) {
      this.isTransitioning = true;
      window.clearTimeout(this.transitionTimer);

      const delay = this.engine.prefersReducedMotion ? 0 : CONFIG.TRANSITION_MS;

      outgoing.classList.remove("is-active");

      this.transitionTimer = window.setTimeout(() => {
        outgoing.hidden = true;
        incoming.hidden = false;

        if (onReveal) {
          onReveal();
        }

        // Force layout before adding active class so CSS transition triggers reliably.
        void incoming.offsetWidth;
        incoming.classList.add("is-active");

        this.currentScreen = targetName;
        this.isTransitioning = false;
      }, delay);
    }
  }

  /**
   * Application bootstrap.
   */
  function bootstrap() {
    const landingScreen = document.getElementById("landing-screen");
    const gameScreen = document.getElementById("game-screen");
    const playButton = document.getElementById("play-now-btn");
    const backButton = document.getElementById("back-to-home-btn");
    const canvas = document.getElementById("game-canvas");

    if (
      !(landingScreen instanceof HTMLElement) ||
      !(gameScreen instanceof HTMLElement) ||
      !(playButton instanceof HTMLButtonElement) ||
      !(canvas instanceof HTMLCanvasElement)
    ) {
      console.error("Bubble Burst: Missing required UI section or canvas elements.");
      return;
    }

    const hud = new HUDManager({
      scoreEl: document.getElementById("hud-score"),
      levelEl: document.getElementById("hud-level"),
      livesEl: document.getElementById("hud-lives"),
      nextBubbleEl: document.getElementById("hud-next-bubble")
    });
    hud.reset();

    const engine = new GameEngine(canvas, hud);
    engine.init();
    engine.state = GameState.LANDING;

    const screens = new ScreenController({
      landingScreen,
      gameScreen,
      playButton,
      backButton: backButton instanceof HTMLButtonElement ? backButton : null,
      engine
    });
    screens.bindEvents();

    // Expose read-only reference for debugging and future phase inspection
    window.BubbleBurst = Object.freeze({
      config: CONFIG,
      engine,
      hud,
      screens
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
