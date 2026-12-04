/**
 * Bubble Burst — Application, Screen Navigation & HTML5 Canvas Game Scene
 *
 * Phase 06: Reusable wall collision detection system with radius-aware
 * 4-edge reflection, anti-sticking clamping, and responsive resize handling.
 */

(function () {
  "use strict";

  /**
   * Immutable core configuration and visual tokens shared across the engine.
   */
  const CONFIG = Object.freeze({
    TITLE: "Bubble Burst",
    VERSION: "0.6.0",
    TOTAL_LEVELS: 5,
    DEFAULT_LIVES: 3,
    LOGICAL_WIDTH: 480,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    TRANSITION_MS: 320,
    STAR_COUNT: 56,
    GLOW_ORB_COUNT: 5,
    STAGE_PADDING: 22,
    BUBBLE_COUNT: 5,
    BUBBLE_RADIUS: 38,
    BUBBLE_SAFE_MARGIN: 30,
    BUBBLE_MIN_GAP: 26,
    BUBBLE_BASE_SPEEDS: Object.freeze([62, 74, 86, 98, 110]),
    BUBBLE_BASE_ANGLES_DEG: Object.freeze([32, 128, 218, 312, 68]),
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
   * Five distinct vibrant glossy color themes for numbered bubbles 1 through 5.
   */
  const BUBBLE_PALETTES = Object.freeze([
    Object.freeze({
      name: "cyan",
      light: "#a5f3fc",
      base: "#06b6d4",
      deep: "#0e7490",
      edge: "#083344",
      rim: "rgba(165, 243, 252, 0.65)",
      glow: "rgba(34, 211, 238, 0.34)"
    }),
    Object.freeze({
      name: "blue",
      light: "#bfdbfe",
      base: "#3b82f6",
      deep: "#1d4ed8",
      edge: "#172554",
      rim: "rgba(191, 219, 254, 0.65)",
      glow: "rgba(96, 165, 250, 0.34)"
    }),
    Object.freeze({
      name: "purple",
      light: "#e9d5ff",
      base: "#9333ea",
      deep: "#6b21a8",
      edge: "#3b0764",
      rim: "rgba(233, 213, 255, 0.65)",
      glow: "rgba(168, 85, 247, 0.36)"
    }),
    Object.freeze({
      name: "pink",
      light: "#fbcfe8",
      base: "#ec4899",
      deep: "#be185d",
      edge: "#500724",
      rim: "rgba(251, 207, 232, 0.65)",
      glow: "rgba(236, 72, 153, 0.34)"
    }),
    Object.freeze({
      name: "amber",
      light: "#fef08a",
      base: "#f59e0b",
      deep: "#b45309",
      edge: "#451a03",
      rim: "rgba(254, 240, 138, 0.65)",
      glow: "rgba(245, 158, 11, 0.32)"
    })
  ]);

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
    /** @param {number} _width @param {number} _height */
    onResize(_width, _height) {}
    /** @param {number} _dt */
    update(_dt) {}
    /** @param {CanvasRenderingContext2D} _ctx */
    render(_ctx) {}
  }

  /**
   * Reusable boundary collision detector and resolver for circular entities.
   * Kept completely separate from rendering and entity drawing code.
   */
  class WallCollisionSystem {
    /**
     * @param {{ left: number, top: number, right: number, bottom: number }} bounds
     */
    constructor(bounds) {
      this.bounds = {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom
      };
    }

    /**
     * Updates active collision bounds (e.g., after viewport or canvas resize).
     * @param {{ left: number, top: number, right: number, bottom: number }} bounds
     */
    setBounds(bounds) {
      this.bounds.left = bounds.left;
      this.bounds.top = bounds.top;
      this.bounds.right = bounds.right;
      this.bounds.bottom = bounds.bottom;
    }

    /**
     * Detects and resolves collisions against left, right, top, and bottom edges
     * using each entity's radius. Reverses the colliding axis velocity cleanly
     * without shaking, clipping, or getting stuck at edges.
     * @param {Bubble} entity
     * @returns {{ hitLeft: boolean, hitRight: boolean, hitTop: boolean, hitBottom: boolean, collided: boolean }}
     */
    resolveEntity(entity) {
      const result = {
        hitLeft: false,
        hitRight: false,
        hitTop: false,
        hitBottom: false,
        collided: false
      };

      if (!entity || !entity.active || entity.popped) {
        return result;
      }

      const r = entity.radius;
      const minX = this.bounds.left + r;
      const maxX = this.bounds.right - r;
      const minY = this.bounds.top + r;
      const maxY = this.bounds.bottom - r;

      if (minX >= maxX) {
        entity.x = (this.bounds.left + this.bounds.right) / 2;
      } else if (entity.x < minX || (entity.x === minX && entity.vx < 0)) {
        const overshoot = Math.max(0, minX - entity.x);
        entity.x = Math.min(minX + overshoot, maxX);
        entity.vx = entity.vx === 0 ? 24 : Math.abs(entity.vx);
        result.hitLeft = true;
      } else if (entity.x > maxX || (entity.x === maxX && entity.vx > 0)) {
        const overshoot = Math.max(0, entity.x - maxX);
        entity.x = Math.max(maxX - overshoot, minX);
        entity.vx = entity.vx === 0 ? -24 : -Math.abs(entity.vx);
        result.hitRight = true;
      }

      if (minY >= maxY) {
        entity.y = (this.bounds.top + this.bounds.bottom) / 2;
      } else if (entity.y < minY || (entity.y === minY && entity.vy < 0)) {
        const overshoot = Math.max(0, minY - entity.y);
        entity.y = Math.min(minY + overshoot, maxY);
        entity.vy = entity.vy === 0 ? 24 : Math.abs(entity.vy);
        result.hitTop = true;
      } else if (entity.y > maxY || (entity.y === maxY && entity.vy > 0)) {
        const overshoot = Math.max(0, entity.y - maxY);
        entity.y = Math.max(maxY - overshoot, minY);
        entity.vy = entity.vy === 0 ? -24 : -Math.abs(entity.vy);
        result.hitBottom = true;
      }

      result.collided = result.hitLeft || result.hitRight || result.hitTop || result.hitBottom;
      return result;
    }

    /**
     * Resolves boundary collisions for all active circular entities.
     * @param {Bubble[]} entities
     */
    resolveAll(entities) {
      for (let i = 0; i < entities.length; i++) {
        this.resolveEntity(entities[i]);
      }
    }
  }

  /**
   * Reusable glossy numbered Bubble entity.
   * Integrates smooth continuous movement and boundary reflection inside update()
   * while keeping collision/popping hooks ready for future phases.
   */
  class Bubble {
    /**
     * @param {object} options
     * @param {number} options.number - Display number (1..5)
     * @param {number} options.x - Center X in logical canvas coordinates
     * @param {number} options.y - Center Y in logical canvas coordinates
     * @param {number} [options.vx=0] - Horizontal velocity (logical px/s)
     * @param {number} [options.vy=0] - Vertical velocity (logical px/s)
     * @param {number} [options.radius]
     * @param {object} [options.palette]
     */
    constructor({ number, x, y, vx = 0, vy = 0, radius = CONFIG.BUBBLE_RADIUS, palette }) {
      this.number = number;
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.radius = radius;
      this.palette = palette || BUBBLE_PALETTES[(number - 1) % BUBBLE_PALETTES.length];

      // Reserved properties for future collision and popping phases
      this.scale = 1;
      this.alpha = 1;
      this.active = true;
      this.popped = false;
      this.elapsed = 0;
      this.glowPhase = (number - 1) * 1.1;
    }

    /**
     * Point-in-circle hit test prepared for future pointer/touch popping.
     * @param {number} px
     * @param {number} py
     * @returns {boolean}
     */
    containsPoint(px, py) {
      const dx = px - this.x;
      const dy = py - this.y;
      return dx * dx + dy * dy <= this.radius * this.radius;
    }

    /**
     * Circle-circle overlap test used for safe placement and future collisions.
     * @param {Bubble} other
     * @param {number} [padding]
     * @returns {boolean}
     */
    intersects(other, padding = 0) {
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const minDist = this.radius + other.radius + padding;
      return dx * dx + dy * dy < minDist * minDist;
    }

    /**
     * Advances bubble position smoothly using delta time.
     * Boundary collision detection is handled separately by WallCollisionSystem.
     * @param {number} dt
     */
    update(dt) {
      if (!this.active || this.popped) {
        return;
      }
      this.elapsed += dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
    }

    /**
     * Renders the glossy gradient sphere, highlights, shadow/glow, and centered number.
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} [reducedMotion=false]
     */
    draw(ctx, reducedMotion = false) {
      if (!this.active || this.popped || this.alpha <= 0) {
        return;
      }

      const r = this.radius;
      const glowScale = reducedMotion
        ? 1.46
        : 1.44 + Math.sin(this.elapsed * 2 + this.glowPhase) * 0.05;

      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.scale(this.scale, this.scale);
      ctx.globalAlpha = this.alpha;

      // 1. Subtle outer ambient glow
      const haloRadius = r * glowScale;
      const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, haloRadius);
      halo.addColorStop(0, this.palette.glow);
      halo.addColorStop(1, "transparent");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Soft drop shadow + spherical 3D gradient fill
      ctx.save();
      ctx.shadowColor = "rgba(2, 6, 23, 0.6)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;

      const bodyGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.08, 0, 0, r);
      bodyGrad.addColorStop(0, this.palette.light);
      bodyGrad.addColorStop(0.28, this.palette.base);
      bodyGrad.addColorStop(0.84, this.palette.deep);
      bodyGrad.addColorStop(1, this.palette.edge);

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 3. Luminous glass rim border
      ctx.strokeStyle = this.palette.rim;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.8, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Lower-right subtle internal reflection arc
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, Math.PI * 0.14, Math.PI * 0.42);
      ctx.stroke();

      // 5. Top-left glossy specular highlight + secondary glint
      ctx.fillStyle = "rgba(255, 255, 255, 0.54)";
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.35, r * 0.3, r * 0.15, -0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
      ctx.beginPath();
      ctx.arc(-r * 0.08, -r * 0.56, r * 0.075, 0, Math.PI * 2);
      ctx.fill();

      // 6. Crisp centered number
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 ${Math.round(r * 0.84)}px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif`;
      ctx.shadowColor = "rgba(4, 8, 20, 0.65)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(this.number), 0, 1);

      ctx.restore();
    }
  }

  /**
   * Generates numbered bubbles positioned randomly within safe canvas boundaries
   * with guaranteed non-overlapping spacing.
   */
  class BubbleSpawner {
    /**
     * @param {number} canvasWidth
     * @param {number} canvasHeight
     */
    constructor(canvasWidth, canvasHeight) {
      this.canvasWidth = canvasWidth;
      this.canvasHeight = canvasHeight;
    }

    /**
     * Generates an independent speed and non-axial direction for each bubble.
     * @param {number} index
     * @returns {{ vx: number, vy: number }}
     */
    createVelocity(index) {
      const baseSpeed = CONFIG.BUBBLE_BASE_SPEEDS[index % CONFIG.BUBBLE_BASE_SPEEDS.length];
      const speed = baseSpeed + (Math.random() * 10 - 5);
      const baseAngleDeg =
        CONFIG.BUBBLE_BASE_ANGLES_DEG[index % CONFIG.BUBBLE_BASE_ANGLES_DEG.length];
      const angleRad = ((baseAngleDeg + (Math.random() * 24 - 12)) * Math.PI) / 180;

      let vx = Math.cos(angleRad) * speed;
      let vy = Math.sin(angleRad) * speed;

      // Ensure clear motion along both axes so bubbles never crawl straight on one axis
      const minAxisSpeed = 24;
      if (Math.abs(vx) < minAxisSpeed) {
        vx = (vx >= 0 ? 1 : -1) * minAxisSpeed;
      }
      if (Math.abs(vy) < minAxisSpeed) {
        vy = (vy >= 0 ? 1 : -1) * minAxisSpeed;
      }

      return { vx, vy };
    }

    /**
     * Spawns `count` bubbles numbered `1..count` without overlaps.
     * @param {number} [count=CONFIG.BUBBLE_COUNT]
     * @returns {Bubble[]}
     */
    spawnNumberedBubbles(count = CONFIG.BUBBLE_COUNT) {
      const radius = CONFIG.BUBBLE_RADIUS;
      const safeInset = CONFIG.BUBBLE_SAFE_MARGIN + radius;
      const minX = safeInset;
      const maxX = this.canvasWidth - safeInset;
      const minY = safeInset;
      const maxY = this.canvasHeight - safeInset;
      const minDistance = radius * 2 + CONFIG.BUBBLE_MIN_GAP;
      const maxAttemptsPerBubble = 250;

      const bubbles = [];

      for (let i = 0; i < count; i++) {
        const number = i + 1;
        const { vx, vy } = this.createVelocity(i);
        let placed = null;

        for (let attempt = 0; attempt < maxAttemptsPerBubble; attempt++) {
          const candidateX = minX + Math.random() * (maxX - minX);
          const candidateY = minY + Math.random() * (maxY - minY);

          if (!this.overlapsAny(candidateX, candidateY, bubbles, minDistance)) {
            placed = new Bubble({
              number,
              x: candidateX,
              y: candidateY,
              vx,
              vy,
              radius,
              palette: BUBBLE_PALETTES[i % BUBBLE_PALETTES.length]
            });
            break;
          }
        }

        if (!placed) {
          placed = this.findFallbackSlot(number, i, count, bubbles, {
            minX,
            maxX,
            minY,
            maxY,
            radius,
            minDistance,
            vx,
            vy
          });
        }

        bubbles.push(placed);
      }

      return bubbles;
    }

    overlapsAny(x, y, existing, minDistance) {
      const minDistSq = minDistance * minDistance;
      for (let i = 0; i < existing.length; i++) {
        const dx = x - existing[i].x;
        const dy = y - existing[i].y;
        if (dx * dx + dy * dy < minDistSq) {
          return true;
        }
      }
      return false;
    }

    findFallbackSlot(number, index, total, existing, bounds) {
      const { minX, maxX, minY, maxY, radius, minDistance, vx, vy } = bounds;
      const rows = Math.max(2, Math.ceil(total / 2));
      const cols = 2;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const fx = minX + ((c + 0.5) / cols) * (maxX - minX);
          const fy = minY + ((r + 0.5) / rows) * (maxY - minY);
          if (!this.overlapsAny(fx, fy, existing, minDistance)) {
            return new Bubble({
              number,
              x: fx,
              y: fy,
              vx,
              vy,
              radius,
              palette: BUBBLE_PALETTES[index % BUBBLE_PALETTES.length]
            });
          }
        }
      }

      return new Bubble({
        number,
        x: (minX + maxX) / 2,
        y: (minY + maxY) / 2,
        vx,
        vy,
        radius,
        palette: BUBBLE_PALETTES[index % BUBBLE_PALETTES.length]
      });
    }
  }

  /**
   * Phase 06 HTML5 Canvas Game Scene.
   * Separates backdrop, bubble movement, wall collision resolution, and rendering cleanly.
   */
  class GameStageScene extends BaseScene {
    /**
     * @param {GameEngine} engine
     */
    constructor(engine) {
      super(engine);
      this.elapsed = 0;
      this.backdrop = new BackdropRenderer(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      this.spawner = new BubbleSpawner(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      this.playBounds = this.createBounds(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      this.wallCollider = new WallCollisionSystem(this.playBounds);
      this.bubbles = [];
    }

    createBounds(width, height) {
      return {
        left: CONFIG.STAGE_PADDING,
        top: CONFIG.STAGE_PADDING,
        right: width - CONFIG.STAGE_PADDING,
        bottom: height - CONFIG.STAGE_PADDING
      };
    }

    enter() {
      this.engine.hud.reset();
      this.bubbles = this.spawner.spawnNumberedBubbles(CONFIG.BUBBLE_COUNT);
      this.wallCollider.resolveAll(this.bubbles);
    }

    /**
     * Keeps wall collision boundaries synchronized on responsive resize.
     * @param {number} width
     * @param {number} height
     */
    onResize(width, height) {
      this.playBounds = this.createBounds(width, height);
      this.wallCollider.setBounds(this.playBounds);
      this.wallCollider.resolveAll(this.bubbles);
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
     * Updates continuous bubble movement and delegates boundary bounce resolution
     * to the separate WallCollisionSystem.
     * @param {number} dt
     */
    updateEntities(dt) {
      for (let i = 0; i < this.bubbles.length; i++) {
        this.bubbles[i].update(dt);
      }
      this.wallCollider.resolveAll(this.bubbles);
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const reducedMotion = this.engine.prefersReducedMotion;

      // Layer 1: Background gradient, lighting, soft orbs, grid, and stars
      this.backdrop.render(ctx, reducedMotion);

      // Layer 2: Subtle inner stage boundary frame
      this.renderStageFrame(ctx);

      // Layer 3: Numbered Bubble Sprites (kept separate from main engine loop)
      this.renderEntities(ctx, reducedMotion);
    }

    /**
     * Renders all active bubble sprites cleanly using each bubble's draw() method.
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} reducedMotion
     */
    renderEntities(ctx, reducedMotion) {
      for (let i = 0; i < this.bubbles.length; i++) {
        this.bubbles[i].draw(ctx, reducedMotion);
      }
    }

    /**
     * Renders subtle inner stage framing without obstructing bubble visibility.
     * @param {CanvasRenderingContext2D} ctx
     */
    renderStageFrame(ctx) {
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h } = CONFIG;
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.1)";
      ctx.lineWidth = 1;
      ctx.strokeRect(18.5, 18.5, w - 37, h - 37);
      ctx.restore();
    }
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
      this.resizeObserver = null;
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
        this.activeScene.onResize(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
        this.activeScene.render(this.ctx);
      }
    }

    /**
     * Starts or resumes the render loop, input listeners, and resize handling.
     */
    start() {
      this.init();
      this.setScene(GameState.READY);
      this.resize();
      this.input.attach();

      if (this.rafId === null) {
        window.addEventListener("resize", this.handleResize);
        if (typeof ResizeObserver === "function" && !this.resizeObserver) {
          this.resizeObserver = new ResizeObserver(this.handleResize);
          this.resizeObserver.observe(this.canvas);
        }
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
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      }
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
      Bubble,
      WallCollisionSystem,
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
