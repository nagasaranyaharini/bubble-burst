/**
 * Bubble Burst — Application, Screen Navigation & HTML5 Canvas Game Scene
 *
 * Phase 20: Final Testing, Optimization & UI Polish — 5 playable levels,
 * cached static backdrop layer, blur-safe touch/pointer input, responsive scaling,
 * Web Audio SFX & music controls, and separated persistent progress.
 */

(function () {
  "use strict";

  /**
   * Immutable core configuration and visual tokens shared across the engine.
   */
  const CONFIG = Object.freeze({
    TITLE: "Bubble Burst",
    VERSION: "0.20.0",
    STORAGE_KEY: "bubble_burst_progress_v1",
    AUDIO_STORAGE_KEY: "bubble_burst_audio_v1",
    TOTAL_LEVELS: 5,
    DEFAULT_LIVES: 3,
    POINTS_PER_POP: 10,
    SEQUENCE_BONUS: 50,
    LOGICAL_WIDTH: 480,
    LOGICAL_HEIGHT: 720,
    MAX_DELTA_SECONDS: 0.05,
    TRANSITION_MS: 320,
    LEVEL_COMPLETION_DELAY_MS: 450,
    STAR_COUNT: 56,
    GLOW_ORB_COUNT: 5,
    STAGE_PADDING: 22,
    BUBBLE_COUNT: 5,
    BUBBLE_RADIUS: 38,
    BUBBLE_SAFE_MARGIN: 30,
    BUBBLE_MIN_GAP: 26,
    BUBBLE_BASE_SPEEDS: Object.freeze([42, 46, 50, 54, 58]),
    BUBBLE_BASE_ANGLES_DEG: Object.freeze([28, 126, 216, 308, 66, 154, 248, 336, 14, 196]),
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
    }),
    Object.freeze({
      name: "emerald",
      light: "#a7f3d0",
      base: "#10b981",
      deep: "#047857",
      edge: "#022c22",
      rim: "rgba(167, 243, 208, 0.65)",
      glow: "rgba(16, 185, 129, 0.34)"
    }),
    Object.freeze({
      name: "lime",
      light: "#d9f99d",
      base: "#84cc16",
      deep: "#4d7c0f",
      edge: "#1a2e05",
      rim: "rgba(217, 249, 157, 0.68)",
      glow: "rgba(132, 204, 22, 0.34)"
    }),
    Object.freeze({
      name: "indigo",
      light: "#c7d2fe",
      base: "#6366f1",
      deep: "#4338ca",
      edge: "#1e1b4b",
      rim: "rgba(199, 210, 254, 0.68)",
      glow: "rgba(99, 102, 241, 0.36)"
    }),
    Object.freeze({
      name: "coral",
      light: "#fed7aa",
      base: "#f97316",
      deep: "#c2410c",
      edge: "#431407",
      rim: "rgba(254, 215, 170, 0.68)",
      glow: "rgba(249, 115, 22, 0.36)"
    }),
    Object.freeze({
      name: "fuchsia",
      light: "#f5d0fe",
      base: "#d946ef",
      deep: "#a21caf",
      edge: "#4a044e",
      rim: "rgba(245, 208, 254, 0.7)",
      glow: "rgba(217, 70, 239, 0.38)"
    })
  ]);

  /**
   * High-level lifecycle states. Future phases can extend or transition between these.
   */
  const GameState = Object.freeze({
    BOOT: "boot",
    LANDING: "landing",
    READY: "ready",
    PLAYING: "playing",
    LEVEL_COMPLETE: "level_complete",
    VICTORY: "victory",
    GAME_OVER: "game_over"
  });

  /**
   * Scalable 5-level registry.
   * Contains all 5 playable levels (Levels 1 through 5) with escalating speeds,
   * bubble counts, and movement patterns.
   */
  const LEVEL_CATALOG = Object.freeze([
    Object.freeze({
      id: 1,
      name: "Level 1",
      subtitle: "Gentle Drift",
      difficulty: "Beginner",
      implemented: true,
      bubbleCount: 5,
      bubbleRadius: 38,
      baseSpeeds: Object.freeze([42, 46, 50, 54, 58]),
      speedJitter: 6,
      angleJitterDeg: 18,
      movementPattern: "linear",
      resourcePath: "assets/resources/level-1.json"
    }),
    Object.freeze({
      id: 2,
      name: "Level 2",
      subtitle: "Rising Currents",
      difficulty: "Easy",
      implemented: true,
      bubbleCount: 6,
      bubbleRadius: 36,
      baseSpeeds: Object.freeze([66, 74, 84, 92, 102, 112]),
      speedJitter: 14,
      angleJitterDeg: 32,
      movementPattern: "linear",
      resourcePath: "assets/resources/level-2.json"
    }),
    Object.freeze({
      id: 3,
      name: "Level 3",
      subtitle: "Neon Vortex",
      difficulty: "Medium",
      implemented: true,
      bubbleCount: 7,
      bubbleRadius: 34,
      baseSpeeds: Object.freeze([94, 104, 114, 124, 134, 144, 154]),
      speedJitter: 18,
      angleJitterDeg: 40,
      movementPattern: "mixed",
      resourcePath: "assets/resources/level-3.json"
    }),
    Object.freeze({
      id: 4,
      name: "Level 4",
      subtitle: "Hyper Surge",
      difficulty: "Hard",
      implemented: true,
      bubbleCount: 8,
      bubbleRadius: 32,
      baseSpeeds: Object.freeze([122, 132, 142, 152, 162, 172, 182, 192]),
      speedJitter: 22,
      angleJitterDeg: 48,
      movementPattern: "dynamic",
      resourcePath: "assets/resources/level-4.json"
    }),
    Object.freeze({
      id: 5,
      name: "Level 5",
      subtitle: "Apex Finale",
      difficulty: "Master",
      implemented: true,
      bubbleCount: 10,
      bubbleRadius: 28,
      baseSpeeds: Object.freeze([148, 158, 168, 178, 188, 198, 208, 218, 228, 238]),
      speedJitter: 24,
      angleJitterDeg: 56,
      movementPattern: "apex",
      resourcePath: "assets/resources/level-5.json"
    })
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
   * Centralized Web Audio API sound effects & looping arcade music manager.
   * Respects browser autoplay restrictions, throttles rapid overlapping triggers,
   * persists SFX/Music mute toggles, and cleans up nodes cleanly after playback.
   */
  class AudioManager {
    /**
     * @param {string} [storageKey=CONFIG.AUDIO_STORAGE_KEY]
     */
    constructor(storageKey = CONFIG.AUDIO_STORAGE_KEY) {
      this.storageKey = storageKey;
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.musicFilter = null;

      this.sfxMuted = false;
      this.musicMuted = false;
      this.unlocked = false;
      this.musicWanted = false;

      this.musicIntervalId = null;
      this.musicStep = 0;
      this.nextMusicTime = 0;
      this.lastSfxAt = new Map();
      this.toggleButtons = [];

      // C major / pentatonic space-arcade loop (Hz)
      this.melodyPattern = Object.freeze([
        261.63, 329.63, 392.0, 493.88,
        440.0, 392.0, 329.63, 293.66,
        261.63, 329.63, 392.0, 523.25,
        493.88, 392.0, 329.63, 293.66
      ]);
      this.bassPattern = Object.freeze([
        130.81, 0, 130.81, 0,
        110.0, 0, 110.0, 0,
        87.31, 0, 87.31, 0,
        98.0, 0, 98.0, 0
      ]);

      this.loadSettings();
      this.bindLifecycleHandlers();
    }

    loadSettings() {
      try {
        if (!window.localStorage) {
          return;
        }
        const raw = window.localStorage.getItem(this.storageKey);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          this.sfxMuted = Boolean(parsed.sfxMuted);
          this.musicMuted = Boolean(parsed.musicMuted);
        }
      } catch (_err) {
        // Ignore storage restrictions cleanly.
      }
    }

    saveSettings() {
      try {
        if (!window.localStorage) {
          return;
        }
        window.localStorage.setItem(
          this.storageKey,
          JSON.stringify({
            sfxMuted: this.sfxMuted,
            musicMuted: this.musicMuted
          })
        );
      } catch (_err) {
        // Ignore storage restrictions cleanly.
      }
    }

    bindLifecycleHandlers() {
      this.onFirstGesture = () => {
        this.unlock();
      };
      document.addEventListener("pointerdown", this.onFirstGesture, { passive: true });
      document.addEventListener("keydown", this.onFirstGesture, { passive: true });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.pauseMusicScheduler();
        } else if (this.unlocked && this.musicWanted && !this.musicMuted) {
          if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
          }
          this.startMusicScheduler();
        }
      });

      // Delegated UI button click sound across interactive controls
      document.addEventListener("click", (event) => {
        const target = event.target instanceof Element ? event.target.closest("button") : null;
        if (!target || target.disabled) {
          return;
        }
        this.unlock();
        if (target.dataset && target.dataset.audioToggle) {
          return;
        }
        if (target.classList.contains("level-card") && target.classList.contains("is-locked")) {
          this.playWrongBubble();
          return;
        }
        this.playButtonClick();
      });
    }

    /**
     * Initializes AudioContext lazily inside a user gesture to satisfy autoplay rules.
     * @returns {AudioContext | null}
     */
    ensureContext() {
      if (this.ctx) {
        return this.ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (typeof AudioCtx !== "function") {
        return null;
      }

      try {
        const ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.85, ctx.currentTime);

        const sfxGain = ctx.createGain();
        sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : 0.72, ctx.currentTime);

        const musicFilter = ctx.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.frequency.setValueAtTime(1350, ctx.currentTime);
        musicFilter.Q.setValueAtTime(0.7, ctx.currentTime);

        const musicGain = ctx.createGain();
        musicGain.gain.setValueAtTime(this.musicMuted ? 0 : 0.18, ctx.currentTime);

        sfxGain.connect(compressor);
        musicFilter.connect(musicGain);
        musicGain.connect(compressor);
        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);

        this.ctx = ctx;
        this.compressor = compressor;
        this.masterGain = masterGain;
        this.sfxGain = sfxGain;
        this.musicFilter = musicFilter;
        this.musicGain = musicGain;
        return ctx;
      } catch (_err) {
        return null;
      }
    }

    /**
     * Unlocks and resumes audio safely during a user gesture.
     */
    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) {
        return;
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      this.unlocked = true;
      if (this.musicWanted && !this.musicMuted && !document.hidden) {
        this.startMusicScheduler();
      }
    }

    /**
     * Checks per-sound cooldown throttling to avoid overlapping audio glitches.
     * @param {string} key
     * @param {number} [minIntervalMs=45]
     * @returns {boolean}
     */
    canPlaySfx(key, minIntervalMs = 45) {
      if (this.sfxMuted) {
        return false;
      }
      const now = performance.now();
      const prev = this.lastSfxAt.get(key) || 0;
      if (now - prev < minIntervalMs) {
        return false;
      }
      this.lastSfxAt.set(key, now);
      return true;
    }

    /**
     * Schedules a single clean Web Audio tone that stops and frees automatically.
     * @param {object} opts
     */
    scheduleTone({
      type = "sine",
      freqStart = 440,
      freqEnd = freqStart,
      startOffset = 0,
      duration = 0.14,
      gain = 0.2,
      destination = null,
      lowpassHz = 0
    }) {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== "running") {
        return;
      }

      const targetDest = destination || this.sfxGain;
      if (!targetDest) {
        return;
      }

      const startTime = ctx.currentTime + Math.max(0, startOffset);
      const stopTime = startTime + Math.max(0.03, duration);

      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;

      osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), stopTime);
      }

      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(Math.max(0.001, gain), startTime + Math.min(0.014, duration * 0.25));
      env.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      if (lowpassHz > 0) {
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(lowpassHz, startTime);
        osc.connect(filter);
        filter.connect(env);
      } else {
        osc.connect(env);
      }

      env.connect(targetDest);
      osc.start(startTime);
      osc.stop(stopTime + 0.02);
    }

    playButtonClick() {
      this.unlock();
      if (!this.canPlaySfx("click", 45)) {
        return;
      }
      this.scheduleTone({
        type: "triangle",
        freqStart: 880,
        freqEnd: 560,
        duration: 0.055,
        gain: 0.14
      });
    }

    /**
     * Crisp rising bubbly pop scaled musically by popped sequence number.
     * @param {number} [bubbleNumber=1]
     */
    playBubblePop(bubbleNumber = 1) {
      this.unlock();
      if (!this.canPlaySfx("pop", 35)) {
        return;
      }
      const step = Math.max(0, Math.min(bubbleNumber - 1, 9));
      const baseFreq = 410 + step * 44;

      // Primary bubble pop sweep
      this.scheduleTone({
        type: "sine",
        freqStart: baseFreq,
        freqEnd: baseFreq * 1.55,
        duration: 0.11,
        gain: 0.24
      });

      // Bright crystalline sparkle harmonic
      this.scheduleTone({
        type: "triangle",
        freqStart: baseFreq * 1.85,
        freqEnd: baseFreq * 2.25,
        startOffset: 0.022,
        duration: 0.085,
        gain: 0.11
      });
    }

    playWrongBubble() {
      this.unlock();
      if (!this.canPlaySfx("wrong", 75)) {
        return;
      }
      this.scheduleTone({
        type: "sawtooth",
        freqStart: 225,
        freqEnd: 138,
        duration: 0.13,
        gain: 0.16,
        lowpassHz: 760
      });
      this.scheduleTone({
        type: "triangle",
        freqStart: 168,
        freqEnd: 112,
        startOffset: 0.075,
        duration: 0.16,
        gain: 0.19,
        lowpassHz: 680
      });
    }

    playLevelComplete() {
      this.unlock();
      if (!this.canPlaySfx("levelComplete", 180)) {
        return;
      }
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        this.scheduleTone({
          type: idx === notes.length - 1 ? "triangle" : "sine",
          freqStart: freq,
          freqEnd: freq,
          startOffset: idx * 0.085,
          duration: idx === notes.length - 1 ? 0.34 : 0.18,
          gain: 0.18
        });
      });
    }

    playGameOver() {
      this.unlock();
      if (!this.canPlaySfx("gameOver", 250)) {
        return;
      }
      const notes = [392.0, 349.23, 311.13, 261.63];
      notes.forEach((freq, idx) => {
        this.scheduleTone({
          type: "triangle",
          freqStart: freq,
          freqEnd: freq * 0.96,
          startOffset: idx * 0.13,
          duration: idx === notes.length - 1 ? 0.42 : 0.22,
          gain: 0.18,
          lowpassHz: 950
        });
      });
    }

    playFinalVictory() {
      this.unlock();
      if (!this.canPlaySfx("victory", 300)) {
        return;
      }
      const fanfare = [
        { freq: 523.25, at: 0, dur: 0.16, gain: 0.18 },
        { freq: 659.25, at: 0.09, dur: 0.16, gain: 0.18 },
        { freq: 783.99, at: 0.18, dur: 0.18, gain: 0.19 },
        { freq: 1046.5, at: 0.28, dur: 0.26, gain: 0.21 },
        { freq: 783.99, at: 0.44, dur: 0.16, gain: 0.16 },
        { freq: 1318.5, at: 0.54, dur: 0.48, gain: 0.22 }
      ];
      fanfare.forEach((note) => {
        this.scheduleTone({
          type: "triangle",
          freqStart: note.freq,
          freqEnd: note.freq,
          startOffset: note.at,
          duration: note.dur,
          gain: note.gain
        });
      });
    }

    /**
     * Enables or disables background arcade music loop.
     * @param {boolean} active
     */
    setMusicActive(active) {
      this.musicWanted = Boolean(active);
      if (this.musicWanted && this.unlocked && !this.musicMuted && !document.hidden) {
        this.startMusicScheduler();
      } else {
        this.pauseMusicScheduler();
      }
    }

    startMusicScheduler() {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== "running" || this.musicMuted || document.hidden) {
        return;
      }
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.04);
      }
      if (this.musicIntervalId !== null) {
        return;
      }
      this.nextMusicTime = ctx.currentTime + 0.05;
      this.musicIntervalId = window.setInterval(() => {
        this.pumpMusicQueue();
      }, 110);
    }

    pauseMusicScheduler() {
      if (this.musicIntervalId !== null) {
        window.clearInterval(this.musicIntervalId);
        this.musicIntervalId = null;
      }
      if (this.ctx && this.musicGain) {
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
      }
    }

    pumpMusicQueue() {
      if (!this.ctx || this.ctx.state !== "running" || this.musicMuted || !this.musicWanted || document.hidden) {
        return;
      }
      const stepDuration = 0.27;
      const horizon = this.ctx.currentTime + 0.18;
      if (this.nextMusicTime < this.ctx.currentTime) {
        this.nextMusicTime = this.ctx.currentTime + 0.03;
      }

      while (this.nextMusicTime < horizon) {
        const idx = this.musicStep % this.melodyPattern.length;
        const melodyFreq = this.melodyPattern[idx];
        const bassFreq = this.bassPattern[idx];
        const offset = Math.max(0, this.nextMusicTime - this.ctx.currentTime);

        if (melodyFreq > 0) {
          this.scheduleTone({
            type: "sine",
            freqStart: melodyFreq,
            freqEnd: melodyFreq,
            startOffset: offset,
            duration: 0.21,
            gain: 0.13,
            destination: this.musicFilter
          });
        }

        if (bassFreq > 0) {
          this.scheduleTone({
            type: "triangle",
            freqStart: bassFreq,
            freqEnd: bassFreq,
            startOffset: offset,
            duration: 0.36,
            gain: 0.15,
            destination: this.musicFilter
          });
        }

        this.musicStep = (this.musicStep + 1) % this.melodyPattern.length;
        this.nextMusicTime += stepDuration;
      }
    }

    toggleSfx() {
      this.unlock();
      this.sfxMuted = !this.sfxMuted;
      if (this.ctx && this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxMuted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      }
      this.saveSettings();
      this.syncToggleButtons();
      if (!this.sfxMuted) {
        this.playButtonClick();
      }
      return !this.sfxMuted;
    }

    toggleMusic() {
      this.unlock();
      this.musicMuted = !this.musicMuted;
      this.saveSettings();
      this.syncToggleButtons();
      if (this.musicMuted) {
        this.pauseMusicScheduler();
      } else {
        this.musicWanted = true;
        this.startMusicScheduler();
      }
      if (!this.sfxMuted) {
        this.playButtonClick();
      }
      return !this.musicMuted;
    }

    /**
     * Binds and synchronizes all mute/unmute toggle buttons across screens.
     */
    bindToggleButtons() {
      this.toggleButtons = Array.from(document.querySelectorAll("[data-audio-toggle]"));
      this.toggleButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const kind = btn.dataset.audioToggle;
          if (kind === "sfx") {
            this.toggleSfx();
          } else if (kind === "music") {
            this.toggleMusic();
          }
        });
      });
      this.syncToggleButtons();
    }

    syncToggleButtons() {
      this.toggleButtons.forEach((btn) => {
        const kind = btn.dataset.audioToggle;
        const isMuted = kind === "sfx" ? this.sfxMuted : this.musicMuted;
        const iconEl = btn.querySelector(".audio-btn-icon");

        btn.classList.toggle("is-muted", isMuted);
        btn.setAttribute("aria-pressed", String(!isMuted));

        if (kind === "sfx") {
          btn.setAttribute("aria-label", isMuted ? "Unmute sound effects" : "Mute sound effects");
          if (iconEl) {
            iconEl.textContent = isMuted ? "🔇" : "🔊";
          }
        } else {
          btn.setAttribute("aria-label", isMuted ? "Unmute background music" : "Mute background music");
          if (iconEl) {
            iconEl.textContent = isMuted ? "🔇" : "🎵";
          }
        }
      });
    }
  }

  /**
   * Safe wrapper around localStorage for saving and restoring player progression.
   */
  class ProgressStorage {
    /**
     * @param {string} [storageKey=CONFIG.STORAGE_KEY]
     */
    constructor(storageKey = CONFIG.STORAGE_KEY) {
      this.storageKey = storageKey;
    }

    /**
     * @returns {Record<string, unknown> | null}
     */
    load() {
      try {
        if (!window.localStorage) {
          return null;
        }
        const raw = window.localStorage.getItem(this.storageKey);
        if (!raw) {
          return null;
        }
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch (_err) {
        return null;
      }
    }

    /**
     * @param {Record<string, unknown>} payload
     */
    save(payload) {
      try {
        if (!window.localStorage) {
          return;
        }
        window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      } catch (_err) {
        // Ignore quota/private-mode storage restrictions cleanly.
      }
    }

    clear() {
      try {
        if (!window.localStorage) {
          return;
        }
        window.localStorage.removeItem(this.storageKey);
      } catch (_err) {
        // Ignore storage restrictions cleanly.
      }
    }
  }

  /**
   * Coordinates the 5-level structure, active selection, unlock state, and completion status.
   */
  class LevelManager {
    /**
     * @param {readonly object[]} levels
     */
    constructor(levels) {
      this.levels = levels;
      this.currentIndex = 0;
      this.unlockedLevels = new Set([1]);
      this.completedLevels = new Set();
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
     * Unlocks a 1-based level number (1..5).
     * @param {number} levelNumber
     * @returns {boolean}
     */
    unlockLevel(levelNumber) {
      if (levelNumber < 1 || levelNumber > this.levels.length) {
        return false;
      }
      this.unlockedLevels.add(levelNumber);
      return true;
    }

    /**
     * Marks a 1-based level number as completed.
     * @param {number} levelNumber
     * @returns {boolean}
     */
    markLevelCompleted(levelNumber) {
      if (levelNumber < 1 || levelNumber > this.levels.length) {
        return false;
      }
      this.unlockedLevels.add(levelNumber);
      this.completedLevels.add(levelNumber);
      return true;
    }

    /**
     * @param {number} levelNumber
     * @returns {boolean}
     */
    isLevelUnlocked(levelNumber) {
      return this.unlockedLevels.has(levelNumber);
    }

    /**
     * @param {number} levelNumber
     * @returns {boolean}
     */
    isLevelCompleted(levelNumber) {
      return this.completedLevels.has(levelNumber);
    }

    /**
     * @param {number} levelNumber
     * @returns {"completed" | "unlocked" | "locked"}
     */
    getLevelStatus(levelNumber) {
      if (this.isLevelCompleted(levelNumber)) {
        return "completed";
      }
      if (this.isLevelUnlocked(levelNumber)) {
        return "unlocked";
      }
      return "locked";
    }

    getCompletedCount() {
      return this.completedLevels.size;
    }

    /**
     * Returns true only when every playable level (1..5) is completed.
     * @returns {boolean}
     */
    areAllLevelsCompleted() {
      return this.completedLevels.size >= this.levels.length;
    }

    /**
     * Returns the lowest unlocked uncompleted level (or the highest unlocked level).
     * @returns {number}
     */
    getNextPlayableLevel() {
      for (let i = 1; i <= this.levels.length; i++) {
        if (this.isLevelUnlocked(i) && !this.isLevelCompleted(i)) {
          return i;
        }
      }
      let highestUnlocked = 1;
      for (let i = 1; i <= this.levels.length; i++) {
        if (this.isLevelUnlocked(i)) {
          highestUnlocked = i;
        }
      }
      return highestUnlocked;
    }

    /**
     * Selects an unlocked level by 1-based level number.
     * @param {number} levelNumber
     * @returns {boolean}
     */
    selectLevel(levelNumber) {
      const targetIndex = levelNumber - 1;
      if (targetIndex < 0 || targetIndex >= this.levels.length) {
        return false;
      }
      if (!this.isLevelUnlocked(levelNumber)) {
        return false;
      }
      this.currentIndex = targetIndex;
      return true;
    }

    hasNextLevel() {
      return this.currentIndex < this.levels.length - 1;
    }

    /**
     * @returns {{ currentLevelNumber: number, unlockedLevels: number[], completedLevels: number[] }}
     */
    exportState() {
      return {
        currentLevelNumber: this.currentLevelNumber,
        unlockedLevels: Array.from(this.unlockedLevels).sort((a, b) => a - b),
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b)
      };
    }

    /**
     * @param {Record<string, unknown>} data
     */
    importState(data) {
      this.resetProgress();
      if (!data || typeof data !== "object") {
        return;
      }
      if (Array.isArray(data.unlockedLevels)) {
        data.unlockedLevels.forEach((lvl) => {
          const n = Number(lvl);
          if (Number.isInteger(n) && n >= 1 && n <= this.levels.length) {
            this.unlockedLevels.add(n);
          }
        });
      }
      if (Array.isArray(data.completedLevels)) {
        data.completedLevels.forEach((lvl) => {
          const n = Number(lvl);
          if (Number.isInteger(n) && n >= 1 && n <= this.levels.length) {
            this.completedLevels.add(n);
            this.unlockedLevels.add(n);
          }
        });
      }
      const nextCurr = Number(data.currentLevelNumber);
      if (Number.isInteger(nextCurr) && this.isLevelUnlocked(nextCurr)) {
        this.currentIndex = nextCurr - 1;
      } else {
        this.currentIndex = this.getNextPlayableLevel() - 1;
      }
    }

    /**
     * Exports persistent unlock and completion progress separately from transient run state.
     * @returns {{ unlockedLevels: number[], completedLevels: number[] }}
     */
    exportSavedProgress() {
      return {
        unlockedLevels: Array.from(this.unlockedLevels).sort((a, b) => a - b),
        completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b)
      };
    }

    /**
     * Restores persistent unlock and completion progress without carrying transient run state.
     * @param {Record<string, unknown>} data
     */
    importSavedProgress(data) {
      this.importState(data);
      this.currentIndex = this.getNextPlayableLevel() - 1;
    }

    /**
     * Resets level selection, unlocks, and completions back to Level 1.
     */
    resetProgress() {
      this.currentIndex = 0;
      this.unlockedLevels = new Set([1]);
      this.completedLevels = new Set();
    }
  }

  /**
   * Tracks required popping order (1 -> 2 -> 3 -> 4 -> 5) and level-completion
   * locking, structured to support all 5 playable levels.
   */
  class SequenceManager {
    /**
     * @param {number} [totalLevels=CONFIG.TOTAL_LEVELS]
     * @param {number} [sequenceLength=CONFIG.BUBBLE_COUNT]
     */
    constructor(totalLevels = CONFIG.TOTAL_LEVELS, sequenceLength = CONFIG.BUBBLE_COUNT) {
      this.totalLevels = totalLevels;
      this.sequenceLength = sequenceLength;
      this.currentLevel = 1;
      this.expectedNumber = 1;
      this.poppedNumbers = [];
      this.completed = false;
      this.locked = false;
    }

    /**
     * Resets sequence tracking for a given 1-based level (1..5).
     * @param {number} [levelNumber=1]
     */
    reset(levelNumber = 1) {
      const clampedLevel = Math.min(Math.max(levelNumber, 1), this.totalLevels);
      this.currentLevel = clampedLevel;
      this.expectedNumber = 1;
      this.poppedNumbers = [];
      this.completed = false;
      this.locked = false;
    }

    get nextExpectedNumber() {
      return this.completed ? null : this.expectedNumber;
    }

    lock() {
      this.locked = true;
    }

    /**
     * Validates a tap against the required numerical sequence.
     * @param {Bubble} bubble
     * @returns {{ accepted: boolean, expected: number | null, poppedNumber: number, completed: boolean }}
     */
    attemptPop(bubble) {
      if (this.locked || this.completed || !bubble || !bubble.active || bubble.popped) {
        return {
          accepted: false,
          expected: this.nextExpectedNumber,
          poppedNumber: bubble ? bubble.number : 0,
          completed: this.completed
        };
      }

      if (bubble.number !== this.expectedNumber) {
        return {
          accepted: false,
          expected: this.expectedNumber,
          poppedNumber: bubble.number,
          completed: false
        };
      }

      this.poppedNumbers.push(bubble.number);
      if (this.expectedNumber >= this.sequenceLength) {
        this.completed = true;
        this.locked = true;
      } else {
        this.expectedNumber += 1;
      }

      return {
        accepted: true,
        expected: this.nextExpectedNumber,
        poppedNumber: bubble.number,
        completed: this.completed
      };
    }
  }

  /**
   * Centralized score management system prepared for 5 playable levels.
   * Awards 10 points per valid pop and +50 bonus upon completing a 5-bubble sequence,
   * prevents duplicate scoring per pop, preserves score across levels, and resets
   * only when starting a completely new game.
   */
  class ScoreManager {
    /**
     * @param {object} [options]
     * @param {number} [options.pointsPerPop=CONFIG.POINTS_PER_POP]
     * @param {number} [options.sequenceBonus=CONFIG.SEQUENCE_BONUS]
     * @param {number} [options.totalLevels=CONFIG.TOTAL_LEVELS]
     */
    constructor({
      pointsPerPop = CONFIG.POINTS_PER_POP,
      sequenceBonus = CONFIG.SEQUENCE_BONUS,
      totalLevels = CONFIG.TOTAL_LEVELS
    } = {}) {
      this.pointsPerPop = pointsPerPop;
      this.sequenceBonus = sequenceBonus;
      this.totalLevels = totalLevels;

      this.score = 0;
      this.highestScore = 0;
      this.runBaselineBest = 0;
      this.newRecordAchieved = false;
      this.levelScores = new Map();
      this.awardedPops = new Set();
      this.awardedBonuses = new Set();
    }

    get currentScore() {
      return this.score;
    }

    get bestScore() {
      return Math.max(this.highestScore, this.score);
    }

    get hasNewRecord() {
      return this.newRecordAchieved;
    }

    /**
     * Snapshots the saved high score at the start of a run to detect new records accurately.
     */
    setRunBaseline() {
      this.runBaselineBest = this.highestScore;
      this.newRecordAchieved = false;
    }

    /**
     * Updates stored highest score from current run score.
     * @returns {number}
     */
    updateHighScore() {
      if (this.score > this.highestScore) {
        this.highestScore = this.score;
      }
      return this.highestScore;
    }

    /**
     * Clears previous points/deduplication keys for a level before replaying it
     * so replaying yields fresh pop feedback without infinite score stacking,
     * while preserving `highestScore`.
     * @param {number} levelNumber
     */
    prepareLevelForPlay(levelNumber) {
      const clampedLevel = Math.min(Math.max(levelNumber, 1), this.totalLevels);
      const priorLevelPoints = this.getLevelScore(clampedLevel);
      if (priorLevelPoints > 0) {
        this.score = Math.max(0, this.score - priorLevelPoints);
        this.levelScores.delete(clampedLevel);
      }

      const prefix = `${clampedLevel}:`;
      for (const popKey of Array.from(this.awardedPops)) {
        if (popKey.startsWith(prefix)) {
          this.awardedPops.delete(popKey);
        }
      }
      this.awardedBonuses.delete(clampedLevel);
    }

    /**
     * Returns points earned in a specific 1-based level (1..5).
     * @param {number} levelNumber
     * @returns {number}
     */
    getLevelScore(levelNumber) {
      return this.levelScores.get(levelNumber) || 0;
    }

    /**
     * Awards 10 points for a valid pop and +50 bonus when the level sequence completes.
     * Deduplicates by `(levelNumber, bubbleNumber)` so one pop cannot score twice.
     * @param {object} params
     * @param {number} params.levelNumber
     * @param {number} params.bubbleNumber
     * @param {boolean} params.sequenceCompleted
     * @returns {{ awarded: number, popPoints: number, bonusPoints: number, totalScore: number }}
     */
    awardCorrectPop({ levelNumber, bubbleNumber, sequenceCompleted }) {
      const clampedLevel = Math.min(Math.max(levelNumber, 1), this.totalLevels);
      const popKey = `${clampedLevel}:${bubbleNumber}`;

      if (this.awardedPops.has(popKey)) {
        return {
          awarded: 0,
          popPoints: 0,
          bonusPoints: 0,
          totalScore: this.score
        };
      }

      this.awardedPops.add(popKey);
      const popPoints = this.pointsPerPop;
      let bonusPoints = 0;

      if (sequenceCompleted && !this.awardedBonuses.has(clampedLevel)) {
        this.awardedBonuses.add(clampedLevel);
        bonusPoints = this.sequenceBonus;
      }

      const awarded = popPoints + bonusPoints;
      this.score += awarded;
      this.levelScores.set(clampedLevel, this.getLevelScore(clampedLevel) + awarded);
      if (this.score > this.runBaselineBest) {
        this.newRecordAchieved = true;
      }
      this.updateHighScore();

      return {
        awarded,
        popPoints,
        bonusPoints,
        totalScore: this.score
      };
    }

    /**
     * @returns {{ score: number, highestScore: number, levelScores: Array<[number, number]> }}
     */
    exportState() {
      return {
        score: this.score,
        highestScore: this.bestScore,
        levelScores: Array.from(this.levelScores.entries())
      };
    }

    /**
     * @param {Record<string, unknown>} data
     */
    importState(data) {
      this.resetAll();
      if (!data || typeof data !== "object") {
        return;
      }
      if (Number.isFinite(data.score) && Number(data.score) >= 0) {
        this.score = Number(data.score);
      }
      if (Number.isFinite(data.highestScore) && Number(data.highestScore) >= 0) {
        this.highestScore = Math.max(this.score, Number(data.highestScore));
      } else {
        this.highestScore = this.score;
      }
      if (Array.isArray(data.levelScores)) {
        data.levelScores.forEach((entry) => {
          if (Array.isArray(entry) && entry.length === 2) {
            const lvl = Number(entry[0]);
            const pts = Number(entry[1]);
            if (Number.isInteger(lvl) && lvl >= 1 && lvl <= this.totalLevels && Number.isFinite(pts) && pts >= 0) {
              this.levelScores.set(lvl, pts);
            }
          }
        });
      }
    }

    /**
     * Exports only persistent best score separately from current-run score.
     * @returns {{ highestScore: number }}
     */
    exportSavedProgress() {
      return {
        highestScore: this.bestScore
      };
    }

    /**
     * Restores persistent highestScore while keeping current-run score isolated at 0.
     * @param {Record<string, unknown>} data
     */
    importSavedProgress(data) {
      this.resetAll();
      if (data && typeof data === "object" && Number.isFinite(data.highestScore) && Number(data.highestScore) >= 0) {
        this.highestScore = Number(data.highestScore);
      }
      this.setRunBaseline();
    }

    /**
     * Resets current run score while preserving highestScore.
     */
    reset() {
      this.score = 0;
      this.levelScores.clear();
      this.awardedPops.clear();
      this.awardedBonuses.clear();
      this.setRunBaseline();
    }

    /**
     * Resets all score state including highestScore when explicitly confirmed by player.
     */
    resetAll() {
      this.reset();
      this.highestScore = 0;
    }
  }

  /**
   * Centralized lives and mistake tracking system.
   * Starts each new game with 3 lives, deducts 1 life per incorrect bubble
   * selection (never on missed clicks outside bubbles), and triggers Game Over at 0.
   */
  class LivesManager {
    /**
     * @param {object} [options]
     * @param {number} [options.maxLives=CONFIG.DEFAULT_LIVES]
     */
    constructor({ maxLives = CONFIG.DEFAULT_LIVES } = {}) {
      this.maxLives = maxLives;
      this.remainingLives = maxLives;
      this.mistakes = 0;
      this.mistakeLog = [];
    }

    get currentLives() {
      return this.remainingLives;
    }

    get mistakeCount() {
      return this.mistakes;
    }

    get isGameOver() {
      return this.remainingLives <= 0;
    }

    /**
     * Records an incorrect bubble selection, reducing remaining lives by 1.
     * @param {object} [details]
     * @param {number} [details.levelNumber]
     * @param {number | null} [details.expectedNumber]
     * @param {number} [details.selectedNumber]
     * @returns {{ remainingLives: number, mistakes: number, gameOver: boolean }}
     */
    recordMistake(details = {}) {
      if (this.remainingLives > 0) {
        this.remainingLives -= 1;
      }
      this.mistakes += 1;
      this.mistakeLog.push({
        levelNumber: details.levelNumber || 1,
        expectedNumber: details.expectedNumber ?? null,
        selectedNumber: details.selectedNumber ?? 0
      });

      return {
        remainingLives: this.remainingLives,
        mistakes: this.mistakes,
        gameOver: this.isGameOver
      };
    }

    /**
     * Resets lives and mistake tracking when starting a new game.
     */
    reset() {
      this.remainingLives = this.maxLives;
      this.mistakes = 0;
      this.mistakeLog = [];
    }
  }

  /**
   * Normalizes mouse and touch pointer events into logical canvas coordinates
   * (`0..LOGICAL_WIDTH`, `0..LOGICAL_HEIGHT`) regardless of CSS scaling or DPR.
   * Prevents accidental page scrolling and guards against duplicate touch triggers.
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

      this.handlers = {
        onTap: null,
        onMove: null,
        onLeave: null
      };

      this.isBound = false;
      this.activePointerId = null;
      this.lastTouchEndTime = 0;
      this.supportsPointerEvents = typeof window.PointerEvent === "function";

      this.onPointerMove = this.handlePointerMove.bind(this);
      this.onPointerDown = this.handlePointerDown.bind(this);
      this.onPointerUp = this.handlePointerUp.bind(this);
      this.onPointerLeave = this.handlePointerLeave.bind(this);
      this.onWindowBlur = this.handleWindowBlur.bind(this);
      this.onTouchPrevent = this.preventTouchDefault.bind(this);
      this.onLegacyMouseDown = this.handleLegacyMouseDown.bind(this);
      this.onLegacyMouseMove = this.handleLegacyMouseMove.bind(this);
      this.onLegacyMouseUp = this.handleLegacyMouseUp.bind(this);
      this.onLegacyTouchStart = this.handleLegacyTouchStart.bind(this);
      this.onLegacyTouchMove = this.handleLegacyTouchMove.bind(this);
      this.onLegacyTouchEnd = this.handleLegacyTouchEnd.bind(this);
    }

    /**
     * Registers reusable interaction callbacks for the active scene.
     * @param {{ onTap?: Function | null, onMove?: Function | null, onLeave?: Function | null }} handlers
     */
    setHandlers({ onTap = null, onMove = null, onLeave = null } = {}) {
      this.handlers.onTap = onTap;
      this.handlers.onMove = onMove;
      this.handlers.onLeave = onLeave;
    }

    clearHandlers() {
      this.handlers.onTap = null;
      this.handlers.onMove = null;
      this.handlers.onLeave = null;
    }

    /**
     * Maps client viewport coordinates to logical canvas coordinates.
     * @param {number} clientX
     * @param {number} clientY
     * @returns {{ x: number, y: number, inside: boolean } | null}
     */
    clientToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }

      const scaleX = this.logicalWidth / rect.width;
      const scaleY = this.logicalHeight / rect.height;

      const rawX = (clientX - rect.left) * scaleX;
      const rawY = (clientY - rect.top) * scaleY;
      const inside =
        rawX >= 0 && rawX <= this.logicalWidth && rawY >= 0 && rawY <= this.logicalHeight;

      return {
        x: Math.min(Math.max(rawX, 0), this.logicalWidth),
        y: Math.min(Math.max(rawY, 0), this.logicalHeight),
        inside
      };
    }

    /**
     * Extracts logical coordinates from Pointer, Mouse, or Touch events.
     * @param {PointerEvent | MouseEvent | TouchEvent} event
     * @returns {{ x: number, y: number, inside: boolean } | null}
     */
    getEventLogicalPoint(event) {
      if ("clientX" in event && typeof event.clientX === "number") {
        return this.clientToLogical(event.clientX, event.clientY);
      }
      if ("changedTouches" in event && event.changedTouches.length > 0) {
        const touch = event.changedTouches[0];
        return this.clientToLogical(touch.clientX, touch.clientY);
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

      if (this.supportsPointerEvents) {
        this.canvas.addEventListener("pointermove", this.onPointerMove);
        this.canvas.addEventListener("pointerdown", this.onPointerDown);
        window.addEventListener("pointerup", this.onPointerUp);
        window.addEventListener("pointercancel", this.onPointerUp);
        this.canvas.addEventListener("pointerleave", this.onPointerLeave);
        // Prevent accidental page scrolling or delayed synthetic mouse events on touchscreens
        this.canvas.addEventListener("touchstart", this.onTouchPrevent, { passive: false });
        this.canvas.addEventListener("touchmove", this.onTouchPrevent, { passive: false });
      } else {
        this.canvas.addEventListener("mousemove", this.onLegacyMouseMove);
        this.canvas.addEventListener("mousedown", this.onLegacyMouseDown);
        window.addEventListener("mouseup", this.onLegacyMouseUp);
        this.canvas.addEventListener("mouseleave", this.onPointerLeave);
        this.canvas.addEventListener("touchstart", this.onLegacyTouchStart, { passive: false });
        this.canvas.addEventListener("touchmove", this.onLegacyTouchMove, { passive: false });
        window.addEventListener("touchend", this.onLegacyTouchEnd);
        window.addEventListener("touchcancel", this.onLegacyTouchEnd);
      }
      window.addEventListener("blur", this.onWindowBlur);

      this.isBound = true;
    }

    detach() {
      if (!this.isBound) {
        return;
      }

      if (this.supportsPointerEvents) {
        this.canvas.removeEventListener("pointermove", this.onPointerMove);
        this.canvas.removeEventListener("pointerdown", this.onPointerDown);
        window.removeEventListener("pointerup", this.onPointerUp);
        window.removeEventListener("pointercancel", this.onPointerUp);
        this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
        this.canvas.removeEventListener("touchstart", this.onTouchPrevent);
        this.canvas.removeEventListener("touchmove", this.onTouchPrevent);
      } else {
        this.canvas.removeEventListener("mousemove", this.onLegacyMouseMove);
        this.canvas.removeEventListener("mousedown", this.onLegacyMouseDown);
        window.removeEventListener("mouseup", this.onLegacyMouseUp);
        this.canvas.removeEventListener("mouseleave", this.onPointerLeave);
        this.canvas.removeEventListener("touchstart", this.onLegacyTouchStart);
        this.canvas.removeEventListener("touchmove", this.onLegacyTouchMove);
        window.removeEventListener("touchend", this.onLegacyTouchEnd);
        window.removeEventListener("touchcancel", this.onLegacyTouchEnd);
      }
      window.removeEventListener("blur", this.onWindowBlur);

      this.activePointerId = null;
      this.pointer.active = false;
      this.pointer.down = false;
      this.isBound = false;
    }

    handleWindowBlur() {
      this.activePointerId = null;
      this.pointer.active = false;
      this.pointer.down = false;
      if (this.handlers.onLeave) {
        this.handlers.onLeave();
      }
    }

    preventTouchDefault(event) {
      if (event.cancelable) {
        event.preventDefault();
      }
    }

    handlePointerMove(event) {
      if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
        return;
      }
      const pt = this.getEventLogicalPoint(event);
      if (pt) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.active = pt.inside;
        if (this.handlers.onMove) {
          this.handlers.onMove(pt, event.pointerType || "mouse");
        }
      }
    }

    handlePointerDown(event) {
      if (event.isPrimary === false) {
        return;
      }
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      // Prevent multi-touch or overlapping touch interactions from double-firing
      if (this.activePointerId !== null) {
        return;
      }

      const pt = this.getEventLogicalPoint(event);
      if (!pt || !pt.inside) {
        return;
      }

      this.activePointerId = event.pointerId;
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.active = true;
      this.pointer.down = true;

      if (this.handlers.onTap) {
        this.handlers.onTap(pt, event.pointerType || "mouse");
      }
    }

    handlePointerUp(event) {
      if (this.activePointerId !== null && event.pointerId !== this.activePointerId) {
        return;
      }
      this.activePointerId = null;
      this.pointer.down = false;
    }

    handlePointerLeave() {
      this.pointer.active = false;
      this.pointer.down = false;
      if (this.handlers.onLeave) {
        this.handlers.onLeave();
      }
    }

    handleLegacyMouseMove(event) {
      const pt = this.getEventLogicalPoint(event);
      if (pt) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.active = pt.inside;
        if (this.handlers.onMove) {
          this.handlers.onMove(pt, "mouse");
        }
      }
    }

    handleLegacyMouseDown(event) {
      if (event.button !== 0 || performance.now() - this.lastTouchEndTime < 600) {
        return;
      }
      const pt = this.getEventLogicalPoint(event);
      if (pt && pt.inside) {
        this.pointer.x = pt.x;
        this.pointer.y = pt.y;
        this.pointer.active = true;
        this.pointer.down = true;
        if (this.handlers.onTap) {
          this.handlers.onTap(pt, "mouse");
        }
      }
    }

    handleLegacyMouseUp() {
      this.pointer.down = false;
    }

    handleLegacyTouchStart(event) {
      this.preventTouchDefault(event);
      if (this.activePointerId !== null || event.touches.length > 1) {
        return;
      }
      const touch = event.changedTouches[0];
      if (!touch) {
        return;
      }
      const pt = this.clientToLogical(touch.clientX, touch.clientY);
      if (!pt || !pt.inside) {
        return;
      }

      this.activePointerId = touch.identifier;
      this.pointer.x = pt.x;
      this.pointer.y = pt.y;
      this.pointer.active = true;
      this.pointer.down = true;

      if (this.handlers.onTap) {
        this.handlers.onTap(pt, "touch");
      }
    }

    handleLegacyTouchMove(event) {
      this.preventTouchDefault(event);
    }

    handleLegacyTouchEnd(event) {
      const touches = event.changedTouches;
      for (let i = 0; i < touches.length; i++) {
        if (touches[i].identifier === this.activePointerId) {
          this.activePointerId = null;
          this.pointer.down = false;
          this.lastTouchEndTime = performance.now();
          break;
        }
      }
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
     * @param {HTMLElement | null} [elements.scoreDeltaEl=null]
     * @param {HTMLElement | null} elements.levelEl
     * @param {HTMLElement | null} elements.livesEl
     * @param {HTMLElement | null} elements.nextBubbleEl
     */
    constructor({ scoreEl, scoreDeltaEl = null, levelEl, livesEl, nextBubbleEl }) {
      this.scoreEl = scoreEl;
      this.scoreDeltaEl = scoreDeltaEl;
      this.scoreCardEl = scoreEl ? scoreEl.closest(".hud-item--score") : null;
      this.levelEl = levelEl;
      this.livesEl = livesEl;
      this.livesCardEl = livesEl ? livesEl.closest(".hud-item--lives") : null;
      this.nextBubbleEl = nextBubbleEl;
      this.scoreAnimTimer = null;
      this.livesAnimTimer = null;
    }

    /**
     * Updates the HUD score and optionally triggers a subtle increase animation + delta badge.
     * @param {number} score
     * @param {boolean} [animate=false]
     * @param {number} [delta=0]
     */
    setScore(score, animate = false, delta = 0) {
      if (!this.scoreEl) {
        return;
      }

      this.scoreEl.textContent = String(score);

      if (animate) {
        this.scoreEl.classList.remove("is-bumped");
        void this.scoreEl.offsetWidth;
        this.scoreEl.classList.add("is-bumped");

        if (this.scoreDeltaEl && delta > 0) {
          this.scoreDeltaEl.textContent = `+${delta}`;
          this.scoreDeltaEl.classList.remove("is-popping");
          void this.scoreDeltaEl.offsetWidth;
          this.scoreDeltaEl.classList.add("is-popping");
        }

        if (this.scoreCardEl) {
          this.scoreCardEl.classList.add("is-scoring");
          window.clearTimeout(this.scoreAnimTimer);
          this.scoreAnimTimer = window.setTimeout(() => {
            if (this.scoreCardEl) {
              this.scoreCardEl.classList.remove("is-scoring");
            }
          }, 420);
        }
      } else {
        this.scoreEl.classList.remove("is-bumped");
        if (this.scoreDeltaEl) {
          this.scoreDeltaEl.classList.remove("is-popping");
          this.scoreDeltaEl.textContent = "";
        }
        if (this.scoreCardEl) {
          this.scoreCardEl.classList.remove("is-scoring");
        }
      }
    }

    /**
     * Displays the active level name in the HUD while preserving 5-level metadata.
     * @param {number} levelNumber
     * @param {number} totalLevels
     * @param {string} [levelName]
     */
    setLevel(levelNumber, totalLevels, levelName) {
      if (this.levelEl) {
        this.levelEl.textContent = levelName || `Level ${levelNumber}`;
        this.levelEl.setAttribute("aria-label", `Level ${levelNumber} of ${totalLevels}`);
        this.levelEl.title = `Level ${levelNumber} of ${totalLevels}`;
      }
    }

    /**
     * Updates the HUD heart icons and animates a heart loss when a mistake occurs.
     * @param {number} lives
     * @param {boolean} [animateLoss=false]
     */
    setLives(lives, animateLoss = false) {
      if (!this.livesEl) {
        return;
      }

      const hearts = this.livesEl.querySelectorAll(".life-heart");
      hearts.forEach((heart, index) => {
        const shouldBeActive = index < lives;
        const wasActive = heart.classList.contains("is-active");

        if (animateLoss && wasActive && !shouldBeActive) {
          heart.classList.remove("is-losing");
          void heart.offsetWidth;
          heart.classList.add("is-losing");
        } else if (shouldBeActive) {
          heart.classList.remove("is-losing");
        }

        heart.classList.toggle("is-active", shouldBeActive);
      });

      if (animateLoss && this.livesCardEl) {
        this.livesCardEl.classList.add("is-damaged");
        window.clearTimeout(this.livesAnimTimer);
        this.livesAnimTimer = window.setTimeout(() => {
          if (this.livesCardEl) {
            this.livesCardEl.classList.remove("is-damaged");
          }
        }, 480);
      } else if (!animateLoss && this.livesCardEl) {
        this.livesCardEl.classList.remove("is-damaged");
      }

      this.livesEl.setAttribute("aria-label", `${lives} ${lives === 1 ? "Life" : "Lives"}`);
    }

    /**
     * Displays the next required bubble number (or completion check) in the HUD.
     * @param {string | number | null} label
     */
    setNextBubble(label) {
      if (!this.nextBubbleEl) {
        return;
      }
      const textEl = this.nextBubbleEl.querySelector(".next-bubble-placeholder");
      this.nextBubbleEl.classList.remove("is-active", "is-complete");

      if (typeof label === "number") {
        const palette = BUBBLE_PALETTES[(label - 1) % BUBBLE_PALETTES.length];
        this.nextBubbleEl.style.setProperty("--next-light", palette.light);
        this.nextBubbleEl.style.setProperty("--next-base", palette.base);
        this.nextBubbleEl.style.setProperty("--next-deep", palette.deep);
        this.nextBubbleEl.style.setProperty("--next-rim", palette.rim);
        this.nextBubbleEl.style.setProperty("--next-glow", palette.glow);
        this.nextBubbleEl.classList.add("is-active");
        this.nextBubbleEl.setAttribute("aria-label", `Next Bubble ${label}`);
        if (textEl) {
          textEl.textContent = String(label);
        }
        return;
      }

      this.nextBubbleEl.style.removeProperty("--next-light");
      this.nextBubbleEl.style.removeProperty("--next-base");
      this.nextBubbleEl.style.removeProperty("--next-deep");
      this.nextBubbleEl.style.removeProperty("--next-rim");
      this.nextBubbleEl.style.removeProperty("--next-glow");

      if (label === "✓") {
        this.nextBubbleEl.classList.add("is-complete");
        this.nextBubbleEl.setAttribute("aria-label", "All Bubbles Popped");
      } else {
        this.nextBubbleEl.setAttribute("aria-label", "Next Bubble Placeholder");
      }

      if (textEl) {
        textEl.textContent = label === null || label === undefined ? "--" : String(label);
      }
    }

    reset() {
      this.setScore(0, false);
      this.setLevel(1, CONFIG.TOTAL_LEVELS, "Level 1");
      this.setLives(CONFIG.DEFAULT_LIVES, false);
      this.setNextBubble(null);
    }
  }

  /**
   * Manages the Level Complete overlay card and Continue button transitions,
   * preventing repeated clicks during level transition states.
   */
  class LevelCompleteModal {
    /**
     * @param {object} elements
     * @param {HTMLElement | null} elements.overlayEl
     * @param {HTMLElement | null} elements.badgeEl
     * @param {HTMLElement | null} elements.titleEl
     * @param {HTMLElement | null} elements.summaryEl
     * @param {HTMLElement | null} elements.scoreEl
     * @param {HTMLElement | null} elements.livesEl
     * @param {HTMLElement | null} elements.dotsEl
     * @param {HTMLButtonElement | null} elements.continueBtn
     * @param {HTMLElement | null} elements.noteEl
     */
    constructor({
      overlayEl,
      badgeEl,
      titleEl,
      summaryEl,
      scoreEl,
      livesEl,
      dotsEl,
      continueBtn,
      noteEl
    }) {
      this.overlayEl = overlayEl;
      this.badgeEl = badgeEl;
      this.titleEl = titleEl;
      this.summaryEl = summaryEl;
      this.scoreEl = scoreEl;
      this.livesEl = livesEl;
      this.dotsEl = dotsEl;
      this.continueBtn = continueBtn;
      this.noteEl = noteEl;

      this.transitionLocked = false;
      this.onContinueHandler = null;
      this.handleContinueClick = this.onContinueClicked.bind(this);
    }

    /**
     * @param {() => void} handler
     */
    bindContinue(handler) {
      this.onContinueHandler = handler;
      if (this.continueBtn) {
        this.continueBtn.addEventListener("click", this.handleContinueClick);
      }
    }

    onContinueClicked() {
      if (this.transitionLocked) {
        return;
      }
      this.transitionLocked = true;
      if (this.continueBtn) {
        this.continueBtn.disabled = true;
      }
      if (this.onContinueHandler) {
        this.onContinueHandler();
      }
    }

    /**
     * Displays the Level Complete card populated with level results.
     * @param {object} data
     * @param {number} data.levelNumber
     * @param {number} data.totalLevels
     * @param {string} data.levelName
     * @param {number} data.bubbleCount
     * @param {number} data.score
     * @param {number} data.lives
     * @param {boolean} data.hasNextLevel
     */
    show({ levelNumber, totalLevels, levelName, bubbleCount, score, lives, hasNextLevel }) {
      if (!this.overlayEl) {
        return;
      }

      const isFinalLevel = !hasNextLevel;
      this.overlayEl.classList.toggle("is-final-level", isFinalLevel);

      if (this.badgeEl) {
        this.badgeEl.textContent = isFinalLevel
          ? `FINAL LEVEL ${levelNumber} OF ${totalLevels}`
          : `LEVEL ${levelNumber} OF ${totalLevels}`;
      }
      if (this.titleEl) {
        this.titleEl.textContent = isFinalLevel
          ? "All 5 Levels Conquered!"
          : `${levelName} Complete!`;
      }
      if (this.summaryEl) {
        const count = bubbleCount || CONFIG.BUBBLE_COUNT;
        this.summaryEl.textContent = isFinalLevel
          ? `All ${count} final-stage bubbles popped in order \u2022 +${CONFIG.SEQUENCE_BONUS} Victory Bonus!`
          : `All ${count} bubbles popped in order \u2022 +${CONFIG.SEQUENCE_BONUS} Bonus!`;
      }
      if (this.scoreEl) {
        this.scoreEl.textContent = String(score);
      }
      if (this.livesEl) {
        this.livesEl.textContent = String(lives);
      }
      if (this.dotsEl) {
        const dots = this.dotsEl.querySelectorAll(".level-dot");
        dots.forEach((dot, index) => {
          dot.classList.toggle("is-done", index < levelNumber);
        });
      }

      this.transitionLocked = false;
      if (this.continueBtn) {
        this.continueBtn.disabled = false;
        this.continueBtn.textContent = hasNextLevel
          ? `Continue to Level ${levelNumber + 1}`
          : "Finish & Claim Victory";
      }
      if (this.noteEl) {
        this.noteEl.textContent = "";
      }

      this.overlayEl.hidden = false;
      void this.overlayEl.offsetWidth;
      this.overlayEl.classList.add("is-visible");
    }

    /**
     * Locks the Continue button and displays transition readiness feedback.
     * @param {string} buttonLabel
     * @param {string} noteText
     */
    setTransitioningState(buttonLabel, noteText) {
      this.transitionLocked = true;
      if (this.continueBtn) {
        this.continueBtn.disabled = true;
        this.continueBtn.textContent = buttonLabel;
      }
      if (this.noteEl) {
        this.noteEl.textContent = noteText;
      }
    }

    hide() {
      if (!this.overlayEl) {
        return;
      }
      this.overlayEl.classList.remove("is-visible", "is-final-level");
      this.overlayEl.hidden = true;
      this.transitionLocked = false;
      if (this.continueBtn) {
        this.continueBtn.disabled = false;
      }
      if (this.noteEl) {
        this.noteEl.textContent = "";
      }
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
      this.staticLayerCanvas = this.createStaticLayer();
    }

    /**
     * Pre-renders the static base gradient and subtle coordinate grid once to
     * minimize per-frame Canvas gradient/stroke work across desktop and mobile.
     * @returns {HTMLCanvasElement | null}
     */
    createStaticLayer() {
      if (typeof document === "undefined" || typeof document.createElement !== "function") {
        return null;
      }
      const offscreen = document.createElement("canvas");
      offscreen.width = this.width;
      offscreen.height = this.height;
      const octx = offscreen.getContext("2d");
      if (!octx) {
        return null;
      }

      const colors = CONFIG.COLORS;
      const bg = octx.createLinearGradient(0, 0, 0, this.height);
      bg.addColorStop(0, colors.bgTop);
      bg.addColorStop(0.55, colors.bgMid);
      bg.addColorStop(1, colors.bgBottom);
      octx.fillStyle = bg;
      octx.fillRect(0, 0, this.width, this.height);

      this.renderSubtleGrid(octx, this.width, this.height, colors.gridLine);
      return offscreen;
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

      // 1. Pre-rendered dark navy gradient + subtle arcade coordinate grid
      if (this.staticLayerCanvas) {
        ctx.drawImage(this.staticLayerCanvas, 0, 0, w, h);
      } else {
        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, colors.bgTop);
        bg.addColorStop(0.55, colors.bgMid);
        bg.addColorStop(1, colors.bgBottom);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        this.renderSubtleGrid(ctx, w, h, colors.gridLine);
      }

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

      // 4. Decorative twinkling stars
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
   * Reusable circle-based collision detector between pointer coordinates and
   * circular bubble sprites. Kept separate from rendering and movement logic,
   * and prepared for future ordered popping mechanics.
   */
  class SpriteCollisionSystem {
    /**
     * Computes Euclidean distance between two points.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @returns {number}
     */
    distance(x1, y1, x2, y2) {
      return Math.hypot(x2 - x1, y2 - y1);
    }

    /**
     * Checks whether `(px, py)` lies inside circle `(cx, cy, radius)` using
     * fast AABB rejection before squared-distance evaluation.
     * @param {number} px
     * @param {number} py
     * @param {number} cx
     * @param {number} cy
     * @param {number} radius
     * @returns {boolean}
     */
    isPointInCircle(px, py, cx, cy, radius) {
      const dx = px - cx;
      const dy = py - cy;
      if (Math.abs(dx) > radius || Math.abs(dy) > radius) {
        return false;
      }
      return dx * dx + dy * dy <= radius * radius;
    }

    /**
     * Finds the single topmost active sprite whose circle contains `(px, py)`.
     * Reverse iteration (`length - 1` -> `0`) guarantees overlapping bubbles
     * resolve consistently to the visually topmost sprite.
     * @param {number} px
     * @param {number} py
     * @param {Bubble[]} sprites
     * @returns {{ bubble: Bubble, index: number, distanceSq: number, distance: number } | null}
     */
    findTopmostHit(px, py, sprites) {
      for (let i = sprites.length - 1; i >= 0; i--) {
        const sprite = sprites[i];
        if (!sprite || !sprite.active || sprite.popped) {
          continue;
        }

        const r = sprite.radius;
        const dx = px - sprite.x;
        const dy = py - sprite.y;

        if (Math.abs(dx) > r || Math.abs(dy) > r) {
          continue;
        }

        const distSq = dx * dx + dy * dy;
        if (distSq <= r * r) {
          return {
            bubble: sprite,
            index: i,
            distanceSq: distSq,
            distance: Math.sqrt(distSq)
          };
        }
      }

      return null;
    }

    /**
     * Returns all active sprites containing `(px, py)` in topmost-first order.
     * @param {number} px
     * @param {number} py
     * @param {Bubble[]} sprites
     * @returns {Array<{ bubble: Bubble, index: number, distanceSq: number, distance: number }>}
     */
    findAllHits(px, py, sprites) {
      const hits = [];
      for (let i = sprites.length - 1; i >= 0; i--) {
        const sprite = sprites[i];
        if (!sprite || !sprite.active || sprite.popped) {
          continue;
        }

        const r = sprite.radius;
        const dx = px - sprite.x;
        const dy = py - sprite.y;
        if (Math.abs(dx) > r || Math.abs(dy) > r) {
          continue;
        }

        const distSq = dx * dx + dy * dy;
        if (distSq <= r * r) {
          hits.push({
            bubble: sprite,
            index: i,
            distanceSq: distSq,
            distance: Math.sqrt(distSq)
          });
        }
      }
      return hits;
    }

    /**
     * Selection hook prepared for future ordered popping mechanics.
     * Resolves the topmost colliding bubble and annotates whether it matches
     * `expectedNumber` without performing sequence enforcement or popping yet.
     * @param {number} px
     * @param {number} py
     * @param {Bubble[]} sprites
     * @param {number | null} [expectedNumber=null]
     * @returns {{ bubble: Bubble, index: number, distanceSq: number, distance: number, matchesExpected: boolean } | null}
     */
    detectSelection(px, py, sprites, expectedNumber = null) {
      const hit = this.findTopmostHit(px, py, sprites);
      if (!hit) {
        return null;
      }
      return {
        bubble: hit.bubble,
        index: hit.index,
        distanceSq: hit.distanceSq,
        distance: hit.distance,
        matchesExpected: expectedNumber === null ? true : hit.bubble.number === expectedNumber
      };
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
     * @param {number} [options.turnRate=0] - Optional angular wave turn rate (rad/s)
     * @param {number} [options.turnFreq=0] - Optional wave oscillation frequency (rad/s)
     * @param {number} [options.turnPhase=0] - Optional wave phase offset
     * @param {number} [options.radius]
     * @param {object} [options.palette]
     */
    constructor({
      number,
      x,
      y,
      vx = 0,
      vy = 0,
      turnRate = 0,
      turnFreq = 0,
      turnPhase = 0,
      speedPulseAmp = 0,
      speedPulseFreq = 0,
      radius = CONFIG.BUBBLE_RADIUS,
      palette
    }) {
      this.number = number;
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.turnRate = turnRate;
      this.turnFreq = turnFreq;
      this.turnPhase = turnPhase;
      this.speedPulseAmp = speedPulseAmp;
      this.speedPulseFreq = speedPulseFreq;
      this.radius = radius;
      this.palette = palette || BUBBLE_PALETTES[(number - 1) % BUBBLE_PALETTES.length];

      // Interaction & sequence feedback state
      this.isSelected = false;
      this.isHovered = false;
      this.tapFeedbackTimer = 0;
      this.tapFeedbackDuration = 0.34;
      this.warningTimer = 0;
      this.warningDuration = 0.46;

      // Entity lifecycle & animation properties
      this.scale = 1;
      this.alpha = 1;
      this.active = true;
      this.popped = false;
      this.elapsed = 0;
      this.glowPhase = (number - 1) * 1.1;
    }

    /**
     * Marks or clears selection state for subtle highlight feedback.
     * @param {boolean} selected
     */
    setSelected(selected) {
      this.isSelected = Boolean(selected);
    }

    /**
     * Marks or clears pointer hover state.
     * @param {boolean} hovered
     */
    setHovered(hovered) {
      this.isHovered = Boolean(hovered);
    }

    /**
     * Triggers a smooth click/touch pulse and ripple around the bubble.
     */
    triggerTapFeedback() {
      this.tapFeedbackTimer = this.tapFeedbackDuration;
    }

    /**
     * Triggers a visual warning shake and rose highlight when popped out of order.
     */
    triggerWarningFeedback() {
      this.warningTimer = this.warningDuration;
      this.isSelected = false;
    }

    /**
     * Marks the bubble as popped and removes it from active interaction/rendering.
     */
    markPopped() {
      this.popped = true;
      this.active = false;
      this.isSelected = false;
      this.isHovered = false;
    }

    /**
     * Advances bubble position and smooth hover/selection/warning feedback state.
     * Boundary collision detection is handled separately by WallCollisionSystem.
     * @param {number} dt
     */
    update(dt) {
      if (!this.active || this.popped) {
        return;
      }
      this.elapsed += dt;

      if (this.turnRate !== 0) {
        const angleDelta =
          Math.cos(this.elapsed * this.turnFreq + this.turnPhase) * this.turnRate * dt;
        const cosA = Math.cos(angleDelta);
        const sinA = Math.sin(angleDelta);
        const nextVx = this.vx * cosA - this.vy * sinA;
        const nextVy = this.vx * sinA + this.vy * cosA;
        this.vx = nextVx;
        this.vy = nextVy;
      }

      const speedFactor =
        this.speedPulseAmp > 0
          ? 1 + Math.sin(this.elapsed * this.speedPulseFreq + this.turnPhase) * this.speedPulseAmp
          : 1;

      this.x += this.vx * speedFactor * dt;
      this.y += this.vy * speedFactor * dt;

      if (this.tapFeedbackTimer > 0) {
        this.tapFeedbackTimer = Math.max(0, this.tapFeedbackTimer - dt);
      }

      if (this.warningTimer > 0) {
        this.warningTimer = Math.max(0, this.warningTimer - dt);
      }

      const targetScale = this.isSelected ? 1.05 : this.isHovered ? 1.025 : 1;
      this.scale += (targetScale - this.scale) * Math.min(1, dt * 14);
    }

    /**
     * Renders the glossy gradient sphere, highlights, selection/warning halo,
     * shadow/glow, and centered number.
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

      let tapScaleOffset = 0;
      let tapProgress = 0;
      if (this.tapFeedbackTimer > 0) {
        tapProgress = 1 - this.tapFeedbackTimer / this.tapFeedbackDuration;
        if (!reducedMotion) {
          tapScaleOffset = Math.sin(tapProgress * Math.PI) * 0.09;
        }
      }

      let warnProgress = 0;
      let shakeOffsetX = 0;
      if (this.warningTimer > 0) {
        warnProgress = 1 - this.warningTimer / this.warningDuration;
        if (!reducedMotion) {
          shakeOffsetX = Math.sin(warnProgress * Math.PI * 6) * 6.5 * (1 - warnProgress);
        }
      }

      const effectiveScale = (reducedMotion ? (this.isSelected ? 1.04 : 1) : this.scale) + tapScaleOffset;

      ctx.save();
      ctx.translate(this.x + shakeOffsetX, this.y);
      ctx.scale(effectiveScale, effectiveScale);
      ctx.globalAlpha = this.alpha;

      // 1. Subtle outer ambient glow (boosted subtly when selected)
      const haloRadius = r * (this.isSelected ? glowScale + 0.18 : glowScale);
      const halo = ctx.createRadialGradient(0, 0, r * 0.65, 0, 0, haloRadius);
      halo.addColorStop(0, this.warningTimer > 0 ? "rgba(244, 63, 94, 0.36)" : this.palette.glow);
      halo.addColorStop(1, "transparent");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // 1b. Expanding tap/click feedback ring
      if (this.tapFeedbackTimer > 0) {
        const ringRadius = r * (0.95 + tapProgress * 0.6);
        ctx.save();
        ctx.strokeStyle = this.palette.rim;
        ctx.globalAlpha = (1 - tapProgress) * 0.72;
        ctx.lineWidth = 2.4 * (1 - tapProgress * 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 1c. Warning ring for incorrect selection or subtle selection/hover ring
      if (this.warningTimer > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 113, 133, ${(1 - warnProgress * 0.65) * 0.92})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = "rgba(244, 63, 94, 0.7)";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (this.isSelected) {
        const selectionPulse = reducedMotion ? 0 : Math.sin(this.elapsed * 4) * 1.2;
        ctx.save();
        ctx.strokeStyle = "rgba(248, 250, 252, 0.82)";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = this.palette.light;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, r + 5.5 + selectionPulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (this.isHovered) {
        ctx.save();
        ctx.strokeStyle = "rgba(248, 250, 252, 0.34)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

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
     * @param {readonly number[]} [baseSpeeds=CONFIG.BUBBLE_BASE_SPEEDS]
     * @param {number} [speedJitter=6]
     * @param {number} [angleJitterDeg=24]
     * @returns {{ vx: number, vy: number }}
     */
    createVelocity(
      index,
      baseSpeeds = CONFIG.BUBBLE_BASE_SPEEDS,
      speedJitter = 6,
      angleJitterDeg = 24
    ) {
      const baseSpeed = baseSpeeds[index % baseSpeeds.length];
      const speed = baseSpeed + (Math.random() * speedJitter - speedJitter / 2);
      const baseAngleDeg =
        CONFIG.BUBBLE_BASE_ANGLES_DEG[index % CONFIG.BUBBLE_BASE_ANGLES_DEG.length];
      const angleRad =
        ((baseAngleDeg + (Math.random() * angleJitterDeg - angleJitterDeg / 2)) * Math.PI) / 180;

      let vx = Math.cos(angleRad) * speed;
      let vy = Math.sin(angleRad) * speed;

      // Ensure clear motion along both axes
      const minAxisSpeed = 18;
      if (Math.abs(vx) < minAxisSpeed) {
        vx = (vx >= 0 ? 1 : -1) * minAxisSpeed;
      }
      if (Math.abs(vy) < minAxisSpeed) {
        vy = (vy >= 0 ? 1 : -1) * minAxisSpeed;
      }

      return { vx, vy };
    }

    /**
     * Generates movement pattern parameters (linear, wave, mixed, or dynamic surge) per bubble.
     * @param {number} index
     * @param {string} [movementPattern="linear"]
     * @returns {{ turnRate: number, turnFreq: number, turnPhase: number, speedPulseAmp: number, speedPulseFreq: number }}
     */
    createMotionPattern(index, movementPattern = "linear") {
      if (movementPattern === "apex") {
        const directionSign = index % 2 === 0 ? 1 : -1;
        return {
          turnRate: directionSign * (1.65 + (index % 5) * 0.2),
          turnFreq: 2.3 + (index % 4) * 0.35,
          turnPhase: index * 0.78,
          speedPulseAmp: 0.14 + (index % 3) * 0.04,
          speedPulseFreq: 2.4 + (index % 4) * 0.35
        };
      }
      if (movementPattern === "dynamic") {
        const directionSign = index % 2 === 0 ? 1 : -1;
        return {
          turnRate: directionSign * (1.35 + (index % 4) * 0.25),
          turnFreq: 2.0 + (index % 4) * 0.32,
          turnPhase: index * 0.9,
          speedPulseAmp: index % 2 === 1 ? 0.16 : 0.1,
          speedPulseFreq: 2.1 + (index % 3) * 0.45
        };
      }
      if (movementPattern === "mixed" && index % 2 === 0) {
        return {
          turnRate: 1.1 + (index % 3) * 0.28,
          turnFreq: 1.65 + (index % 4) * 0.35,
          turnPhase: index * 1.15,
          speedPulseAmp: 0,
          speedPulseFreq: 0
        };
      }
      if (movementPattern === "wave") {
        return {
          turnRate: 1.25 + (index % 3) * 0.25,
          turnFreq: 1.8 + (index % 3) * 0.3,
          turnPhase: index * 0.95,
          speedPulseAmp: 0,
          speedPulseFreq: 0
        };
      }
      return {
        turnRate: 0,
        turnFreq: 0,
        turnPhase: 0,
        speedPulseAmp: 0,
        speedPulseFreq: 0
      };
    }

    /**
     * Spawns `count` bubbles numbered `1..count` without overlaps.
     * @param {number} [count=CONFIG.BUBBLE_COUNT]
     * @param {object} [options]
     * @param {number} [options.radius=CONFIG.BUBBLE_RADIUS]
     * @param {readonly number[]} [options.baseSpeeds=CONFIG.BUBBLE_BASE_SPEEDS]
     * @param {number} [options.speedJitter=6]
     * @param {number} [options.angleJitterDeg=24]
     * @param {string} [options.movementPattern="linear"]
     * @returns {Bubble[]}
     */
    spawnNumberedBubbles(count = CONFIG.BUBBLE_COUNT, options = {}) {
      const radius = options.radius || CONFIG.BUBBLE_RADIUS;
      const baseSpeeds = options.baseSpeeds || CONFIG.BUBBLE_BASE_SPEEDS;
      const speedJitter = options.speedJitter ?? 6;
      const angleJitterDeg = options.angleJitterDeg ?? 24;
      const movementPattern = options.movementPattern || "linear";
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
        const { vx, vy } = this.createVelocity(i, baseSpeeds, speedJitter, angleJitterDeg);
        const motion = this.createMotionPattern(i, movementPattern);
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
              turnRate: motion.turnRate,
              turnFreq: motion.turnFreq,
              turnPhase: motion.turnPhase,
              speedPulseAmp: motion.speedPulseAmp,
              speedPulseFreq: motion.speedPulseFreq,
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
            vy,
            motion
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
      const { minX, maxX, minY, maxY, radius, minDistance, vx, vy, motion } = bounds;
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
              turnRate: motion ? motion.turnRate : 0,
              turnFreq: motion ? motion.turnFreq : 0,
              turnPhase: motion ? motion.turnPhase : 0,
              speedPulseAmp: motion ? motion.speedPulseAmp : 0,
              speedPulseFreq: motion ? motion.speedPulseFreq : 0,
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
        turnRate: motion ? motion.turnRate : 0,
        turnFreq: motion ? motion.turnFreq : 0,
        turnPhase: motion ? motion.turnPhase : 0,
        speedPulseAmp: motion ? motion.speedPulseAmp : 0,
        speedPulseFreq: motion ? motion.speedPulseFreq : 0,
        radius,
        palette: BUBBLE_PALETTES[index % BUBBLE_PALETTES.length]
      });
    }
  }

  /**
   * Phase 09 HTML5 Canvas Game Scene.
   * Enforces the 1 -> 2 -> 3 -> 4 -> 5 popping sequence with positive burst
   * animations, incorrect-selection warnings, HUD next-bubble updates, and
   * click-locked level-completion state prepared for 5 levels.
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
      this.spriteCollider = new SpriteCollisionSystem();
      this.sequence = new SequenceManager(CONFIG.TOTAL_LEVELS, CONFIG.BUBBLE_COUNT);

      this.bubbles = [];
      this.selectedBubble = null;
      this.lastPointerType = "mouse";
      this.tapRipples = [];
      this.popBursts = [];
      this.statusBanner = null;
      this.screenFlash = null;
      this.stageShakeTime = 0;
      this.levelTransition = null;
      this.levelCompleteState = { active: false, elapsed: 0 };
      this.completionDelayTimer = null;
      this.gameOverDelayTimer = null;
      this.gameOverState = {
        active: false,
        elapsed: 0,
        finalScore: 0,
        finalLevel: 1,
        mistakes: 0
      };

      this.onCanvasTap = this.handlePointerTap.bind(this);
      this.onCanvasMove = this.handlePointerMove.bind(this);
      this.onCanvasLeave = this.handlePointerLeave.bind(this);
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
      window.clearTimeout(this.completionDelayTimer);
      window.clearTimeout(this.gameOverDelayTimer);
      this.completionDelayTimer = null;
      this.gameOverDelayTimer = null;
      if (this.engine.levelModal) {
        this.engine.levelModal.hide();
      }

      const levelConfig = this.engine.levels.currentLevel || LEVEL_CATALOG[0];
      const levelNumber = levelConfig.id || this.engine.levels.currentLevelNumber;
      const bubbleCount = levelConfig.bubbleCount || CONFIG.BUBBLE_COUNT;

      this.sequence = new SequenceManager(CONFIG.TOTAL_LEVELS, bubbleCount);
      this.sequence.reset(levelNumber);

      // Preserve existing score & lives across levels; reset happens only on startNewGame()
      this.engine.hud.setScore(this.engine.score.currentScore, false);
      this.engine.hud.setLevel(levelNumber, this.sequence.totalLevels, levelConfig.name);
      this.engine.hud.setLives(this.engine.lives.currentLives, false);
      this.engine.hud.setNextBubble(this.sequence.nextExpectedNumber);

      this.selectedBubble = null;
      this.lastPointerType = "mouse";
      this.tapRipples = [];
      this.popBursts = [];
      this.statusBanner = null;
      this.screenFlash = null;
      this.stageShakeTime = 0;
      this.levelTransition = {
        levelNumber,
        title: levelConfig.name,
        subtitle: levelConfig.subtitle || "",
        age: 0,
        duration: this.engine.prefersReducedMotion ? 0.35 : 1.05
      };
      this.levelCompleteState = { active: false, elapsed: 0 };
      this.gameOverState = {
        active: false,
        elapsed: 0,
        finalScore: this.engine.score.currentScore,
        finalLevel: levelNumber,
        mistakes: this.engine.lives.mistakeCount
      };

      this.bubbles = this.spawner.spawnNumberedBubbles(bubbleCount, {
        radius: levelConfig.bubbleRadius || CONFIG.BUBBLE_RADIUS,
        baseSpeeds: levelConfig.baseSpeeds || CONFIG.BUBBLE_BASE_SPEEDS,
        speedJitter: levelConfig.speedJitter ?? 6,
        angleJitterDeg: levelConfig.angleJitterDeg ?? 24,
        movementPattern: levelConfig.movementPattern || "linear"
      });
      this.wallCollider.resolveAll(this.bubbles);
      this.engine.state = GameState.PLAYING;

      this.showStatusBanner(
        `${levelConfig.name} \u2022 Pop bubbles 1 to ${bubbleCount} in order!`,
        "positive",
        2.2
      );

      this.engine.input.setHandlers({
        onTap: this.onCanvasTap,
        onMove: this.onCanvasMove,
        onLeave: this.onCanvasLeave
      });
    }

    exit() {
      window.clearTimeout(this.completionDelayTimer);
      window.clearTimeout(this.gameOverDelayTimer);
      this.completionDelayTimer = null;
      this.gameOverDelayTimer = null;
      if (this.engine.levelModal) {
        this.engine.levelModal.hide();
      }
      this.engine.input.clearHandlers();
      this.handlePointerLeave();
      this.clearSelection();
      this.tapRipples = [];
      this.popBursts = [];
      this.statusBanner = null;
      this.screenFlash = null;
      this.stageShakeTime = 0;
      this.levelTransition = null;
      this.levelCompleteState = { active: false, elapsed: 0 };
      this.gameOverState = {
        active: false,
        elapsed: 0,
        finalScore: 0,
        finalLevel: 1,
        mistakes: 0
      };
    }

    /**
     * Returns the topmost active bubble containing logical point `(x, y)`
     * via the separate SpriteCollisionSystem.
     * @param {number} x
     * @param {number} y
     * @returns {Bubble | null}
     */
    findBubbleAt(x, y) {
      const hit = this.spriteCollider.findTopmostHit(x, y, this.bubbles);
      return hit ? hit.bubble : null;
    }

    clearSelection() {
      if (this.selectedBubble) {
        this.selectedBubble.setSelected(false);
        this.selectedBubble = null;
      }
    }

    /**
     * Spawns multi-layered pop particles (droplet orbs, micro-rings, sparks),
     * dual expanding shockwave rings, and floating points label on correct pop.
     * @param {Bubble} bubble
     * @param {number} [awardedPoints=CONFIG.POINTS_PER_POP]
     * @param {number} [bonusPoints=0]
     */
    spawnPopBurst(bubble, awardedPoints = CONFIG.POINTS_PER_POP, bonusPoints = 0) {
      const particles = [];
      const count = bonusPoints > 0 ? 26 : 18;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.36 - 0.18);
        const speed = (bonusPoints > 0 ? 90 : 75) + Math.random() * 115;
        const kind = i % 5 === 0 ? "ring" : i % 3 === 0 ? "spark" : "orb";
        const color =
          i % 3 === 0
            ? "#ffffff"
            : i % 2 === 0
            ? bubble.palette.light
            : bubble.palette.base;
        particles.push({
          x: bubble.x,
          y: bubble.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 12,
          radius: kind === "ring" ? 3.2 + Math.random() * 2.8 : 2.2 + Math.random() * 3.6,
          kind,
          color
        });
      }

      const label =
        bonusPoints > 0
          ? `+${awardedPoints} (+${bonusPoints} Bonus!)`
          : `+${awardedPoints}`;

      this.popBursts.push({
        x: bubble.x,
        y: bubble.y,
        label,
        ringColor: bubble.palette.rim,
        glowColor: bubble.palette.glow,
        startRadius: bubble.radius * 0.72,
        endRadius: bubble.radius * (bonusPoints > 0 ? 2.6 : 2.25),
        age: 0,
        duration: bonusPoints > 0 ? 0.85 : 0.62,
        particles
      });
    }

    triggerWrongFeedbackEffects() {
      this.screenFlash = {
        age: 0,
        duration: 0.34
      };
      if (!this.engine.prefersReducedMotion) {
        this.stageShakeTime = 0.26;
      }
      if (typeof this.engine.triggerStageErrorFeedback === "function") {
        this.engine.triggerStageErrorFeedback();
      }
    }

    /**
     * Displays a temporary status or warning message banner on the canvas.
     * @param {string} text
     * @param {"warning" | "positive"} type
     * @param {number} [duration=1.5]
     */
    showStatusBanner(text, type, duration = 1.5) {
      this.statusBanner = {
        text,
        type,
        age: 0,
        duration
      };
    }

    /**
     * Transitions the stage into the locked level-completion state after all 5 pops
     * and presents the polished Level Complete screen with a Continue button.
     */
    triggerLevelComplete() {
      this.sequence.lock();
      this.handlePointerLeave();
      this.clearSelection();
      this.statusBanner = null;
      this.engine.state = GameState.LEVEL_COMPLETE;
      this.levelCompleteState = { active: true, elapsed: 0 };

      const levelConfig = this.engine.levels.currentLevel || LEVEL_CATALOG[0];
      const completedLevelNumber = levelConfig.id || this.sequence.currentLevel;

      this.engine.levels.markLevelCompleted(completedLevelNumber);
      if (completedLevelNumber < CONFIG.TOTAL_LEVELS) {
        this.engine.levels.unlockLevel(completedLevelNumber + 1);
      }
      this.engine.score.updateHighScore();
      this.engine.saveProgress();

      if (this.engine.audio) {
        if (!this.engine.levels.hasNextLevel() && this.engine.levels.areAllLevelsCompleted()) {
          this.engine.audio.playFinalVictory();
        } else {
          this.engine.audio.playLevelComplete();
        }
      }

      const delay = this.engine.prefersReducedMotion ? 0 : CONFIG.LEVEL_COMPLETION_DELAY_MS;

      window.clearTimeout(this.completionDelayTimer);
      this.completionDelayTimer = window.setTimeout(() => {
        if (!this.levelCompleteState.active || this.engine.state !== GameState.LEVEL_COMPLETE) {
          return;
        }
        if (this.engine.levelModal) {
          this.engine.levelModal.show({
            levelNumber: this.sequence.currentLevel,
            totalLevels: this.sequence.totalLevels,
            levelName: levelConfig.name,
            bubbleCount: this.sequence.sequenceLength,
            score: this.engine.score.currentScore,
            lives: this.engine.lives.currentLives,
            hasNextLevel: this.engine.levels.hasNextLevel()
          });
        }
      }, delay);
    }

    /**
     * Transitions the stage into the locked Game Over state when lives reach zero,
     * preserving the player's current score and level information.
     */
    triggerGameOver() {
      this.sequence.lock();
      this.handlePointerLeave();
      this.clearSelection();
      this.statusBanner = null;
      this.engine.state = GameState.GAME_OVER;
      this.engine.saveProgress();
      if (this.engine.audio) {
        this.engine.audio.setMusicActive(false);
        this.engine.audio.playGameOver();
      }
      const failedLevel = this.sequence.currentLevel;
      this.gameOverState = {
        active: true,
        elapsed: 0,
        finalScore: this.engine.score.currentScore,
        finalLevel: failedLevel,
        mistakes: this.engine.lives.mistakeCount
      };

      const delay = this.engine.prefersReducedMotion ? 0 : 620;
      window.clearTimeout(this.gameOverDelayTimer);
      this.gameOverDelayTimer = window.setTimeout(() => {
        if (!this.gameOverState.active || this.engine.state !== GameState.GAME_OVER) {
          return;
        }
        this.engine.notifyGameOver(failedLevel);
      }, delay);
    }

    /**
     * Spawns a brief pointer feedback ripple at logical coordinates `(x, y)`.
     * @param {number} x
     * @param {number} y
     * @param {string} color
     */
    spawnTapRipple(x, y, color) {
      this.tapRipples.push({
        x,
        y,
        color,
        age: 0,
        duration: 0.36,
        maxRadius: 28
      });
    }

    /**
     * Reusable click/touch handler enforcing the 1 -> 2 -> 3 -> 4 -> 5 popping order.
     * Prevents additional clicks during level-completion transitions.
     * @param {{ x: number, y: number, inside: boolean }} point
     */
    handlePointerTap(point) {
      if (
        !point ||
        !point.inside ||
        this.engine.state !== GameState.PLAYING ||
        this.sequence.locked ||
        this.sequence.completed ||
        this.engine.lives.isGameOver ||
        this.gameOverState.active
      ) {
        return;
      }

      const selection = this.spriteCollider.detectSelection(
        point.x,
        point.y,
        this.bubbles,
        this.sequence.expectedNumber
      );

      // Missed clicks outside bubble boundaries never reduce lives
      if (!selection) {
        this.clearSelection();
        return;
      }

      const hitBubble = selection.bubble;
      const result = this.sequence.attemptPop(hitBubble);

      if (result.accepted) {
        const scoreResult = this.engine.score.awardCorrectPop({
          levelNumber: this.sequence.currentLevel,
          bubbleNumber: result.poppedNumber,
          sequenceCompleted: result.completed
        });

        if (this.engine.audio) {
          this.engine.audio.playBubblePop(result.poppedNumber);
        }

        this.spawnPopBurst(hitBubble, scoreResult.awarded, scoreResult.bonusPoints);
        this.spawnTapRipple(point.x, point.y, hitBubble.palette.rim);
        hitBubble.markPopped();
        this.bubbles = this.bubbles.filter((bubble) => !bubble.popped && bubble.active);
        this.clearSelection();

        if (scoreResult.awarded > 0) {
          this.engine.hud.setScore(scoreResult.totalScore, true, scoreResult.awarded);
        }

        if (result.completed) {
          this.engine.hud.setNextBubble("✓");
          this.triggerLevelComplete();
        } else {
          this.engine.hud.setNextBubble(result.expected);
          this.showStatusBanner(`+${scoreResult.awarded} pts \u2022 Pop #${result.expected} next`, "positive", 0.95);
        }
      } else {
        hitBubble.triggerWarningFeedback();
        this.triggerWrongFeedbackEffects();
        const lifeOutcome = this.engine.lives.recordMistake({
          levelNumber: this.sequence.currentLevel,
          expectedNumber: result.expected,
          selectedNumber: hitBubble.number
        });
        this.engine.hud.setLives(lifeOutcome.remainingLives, true);

        if (lifeOutcome.gameOver) {
          this.triggerGameOver();
        } else {
          if (this.engine.audio) {
            this.engine.audio.playWrongBubble();
          }
          const lifeWord = lifeOutcome.remainingLives === 1 ? "life" : "lives";
          this.showStatusBanner(
            `Wrong bubble! Pop #${result.expected} next \u2022 ${lifeOutcome.remainingLives} ${lifeWord} left`,
            "warning",
            1.6
          );
        }
      }
    }

    /**
     * Synchronizes hover state using live sprite positions and pointer coordinates.
     * @param {number} x
     * @param {number} y
     */
    refreshPointerHover(x, y) {
      if (this.sequence.locked || this.sequence.completed) {
        this.handlePointerLeave();
        return;
      }

      const hovered = this.findBubbleAt(x, y);
      for (let i = 0; i < this.bubbles.length; i++) {
        this.bubbles[i].setHovered(this.bubbles[i] === hovered);
      }
      this.engine.canvas.classList.toggle("is-hovering-bubble", hovered !== null);
    }

    /**
     * Reusable hover detection handler for pointer feedback.
     * @param {{ x: number, y: number, inside: boolean }} point
     * @param {string} pointerType
     */
    handlePointerMove(point, pointerType) {
      this.lastPointerType = pointerType || "mouse";
      if (
        !point ||
        !point.inside ||
        this.lastPointerType === "touch" ||
        this.sequence.locked ||
        this.sequence.completed
      ) {
        this.handlePointerLeave();
        return;
      }

      this.refreshPointerHover(point.x, point.y);
    }

    handlePointerLeave() {
      for (let i = 0; i < this.bubbles.length; i++) {
        this.bubbles[i].setHovered(false);
      }
      this.engine.canvas.classList.remove("is-hovering-bubble");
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

      if (!this.gameOverState.active) {
        this.updateEntities(dt);
      }
      this.updateTapRipples(dt);
      this.updatePopBursts(dt);
      this.updateStatusBanner(dt);
      this.updateVisualFeedback(dt);

      if (this.levelCompleteState.active) {
        this.levelCompleteState.elapsed += dt;
      }
      if (this.gameOverState.active) {
        this.gameOverState.elapsed += dt;
      }
    }

    updateVisualFeedback(dt) {
      if (this.stageShakeTime > 0) {
        this.stageShakeTime = Math.max(0, this.stageShakeTime - dt);
      }
      if (this.screenFlash) {
        this.screenFlash.age += dt;
        if (this.screenFlash.age >= this.screenFlash.duration) {
          this.screenFlash = null;
        }
      }
      if (this.levelTransition) {
        this.levelTransition.age += dt;
        if (this.levelTransition.age >= this.levelTransition.duration) {
          this.levelTransition = null;
        }
      }
    }

    /**
     * Updates continuous bubble movement, resolves wall collisions, and keeps
     * pointer hover collision accurate as bubbles glide beneath a stationary cursor.
     * @param {number} dt
     */
    updateEntities(dt) {
      for (let i = 0; i < this.bubbles.length; i++) {
        this.bubbles[i].update(dt);
      }
      this.wallCollider.resolveAll(this.bubbles);

      if (
        this.engine.input.pointer.active &&
        this.lastPointerType !== "touch" &&
        !this.sequence.locked
      ) {
        this.refreshPointerHover(this.engine.input.pointer.x, this.engine.input.pointer.y);
      }
    }

    updateTapRipples(dt) {
      for (let i = this.tapRipples.length - 1; i >= 0; i--) {
        const ripple = this.tapRipples[i];
        ripple.age += dt;
        if (ripple.age >= ripple.duration) {
          this.tapRipples.splice(i, 1);
        }
      }
    }

    updatePopBursts(dt) {
      for (let i = this.popBursts.length - 1; i >= 0; i--) {
        const burst = this.popBursts[i];
        burst.age += dt;
        for (let j = 0; j < burst.particles.length; j++) {
          const p = burst.particles[j];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.max(0, 1 - dt * 3.2);
          p.vy *= Math.max(0, 1 - dt * 3.2);
        }
        if (burst.age >= burst.duration) {
          this.popBursts.splice(i, 1);
        }
      }
    }

    updateStatusBanner(dt) {
      if (!this.statusBanner) {
        return;
      }
      this.statusBanner.age += dt;
      if (this.statusBanner.age >= this.statusBanner.duration) {
        this.statusBanner = null;
      }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
      const reducedMotion = this.engine.prefersReducedMotion;
      const isShaking = !reducedMotion && this.stageShakeTime > 0;

      ctx.save();
      if (isShaking) {
        const decay = this.stageShakeTime / 0.26;
        const offsetX = Math.sin(this.elapsed * 95) * 3.2 * decay;
        const offsetY = Math.cos(this.elapsed * 82) * 1.8 * decay;
        ctx.translate(offsetX, offsetY);
      }

      // Layer 1: Background gradient, lighting, soft orbs, grid, and stars
      this.backdrop.render(ctx, reducedMotion);

      // Layer 2: Subtle inner stage boundary frame
      this.renderStageFrame(ctx);

      // Layer 3: Active Moving Bubble Sprites
      this.renderEntities(ctx, reducedMotion);

      // Layer 4: Positive pop bursts, coordinate ripples, error screen flash & level transition
      this.renderPopBursts(ctx, reducedMotion);
      this.renderTapRipples(ctx, reducedMotion);
      this.renderScreenFlash(ctx);
      this.renderStatusBanner(ctx, reducedMotion);
      this.renderLevelTransition(ctx, reducedMotion);
      ctx.restore();

      // Layer 5: Game Over overlay (Level Complete is rendered via interactive #level-complete-overlay)
      if (this.gameOverState.active) {
        this.renderGameOverOverlay(ctx, reducedMotion);
      }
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

    renderPopBursts(ctx, reducedMotion) {
      if (this.popBursts.length === 0) {
        return;
      }

      ctx.save();
      for (let i = 0; i < this.popBursts.length; i++) {
        const burst = this.popBursts[i];
        const progress = Math.min(burst.age / burst.duration, 1);
        const alpha = 1 - progress;

        // Soft ambient flash glow at pop center
        const flashRadius = burst.startRadius + (burst.endRadius - burst.startRadius) * progress;
        const flashGrad = ctx.createRadialGradient(
          burst.x,
          burst.y,
          0,
          burst.x,
          burst.y,
          flashRadius
        );
        flashGrad.addColorStop(0, burst.glowColor);
        flashGrad.addColorStop(1, "transparent");
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(burst.x, burst.y, flashRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dual expanding shockwave rings
        const ringEase = 1 - Math.pow(1 - progress, 2);
        const ringRadius = burst.startRadius + (burst.endRadius - burst.startRadius) * ringEase;
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = burst.ringColor;
        ctx.lineWidth = 3 * (1 - progress * 0.6);
        ctx.beginPath();
        ctx.arc(burst.x, burst.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.45;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5 * (1 - progress * 0.5);
        ctx.beginPath();
        ctx.arc(burst.x, burst.y, ringRadius * 0.76, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Droplet orbs, micro-rings, and star sparks
        if (!reducedMotion) {
          for (let j = 0; j < burst.particles.length; j++) {
            const p = burst.particles[j];
            const size = p.radius * (1 - progress * 0.42);
            ctx.save();
            ctx.globalAlpha = alpha * 0.92;
            if (p.kind === "ring") {
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.arc(p.x, p.y, Math.max(1.2, size), 0, Math.PI * 2);
              ctx.stroke();
            } else if (p.kind === "spark") {
              ctx.fillStyle = p.color;
              ctx.translate(p.x, p.y);
              ctx.rotate(progress * Math.PI * 1.5 + j);
              const s = Math.max(1.4, size);
              ctx.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
            } else {
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, Math.max(1, size), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        }

        // Positive floating callout
        const floatY = burst.y - (reducedMotion ? 0 : progress * 24);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = '700 14px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
        ctx.shadowColor = "rgba(4, 8, 20, 0.8)";
        ctx.shadowBlur = 8;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(burst.label, burst.x, floatY);
        ctx.restore();
      }
      ctx.restore();
    }

    renderTapRipples(ctx, reducedMotion) {
      if (reducedMotion || this.tapRipples.length === 0) {
        return;
      }

      ctx.save();
      for (let i = 0; i < this.tapRipples.length; i++) {
        const ripple = this.tapRipples[i];
        const progress = Math.min(ripple.age / ripple.duration, 1);
        const radius = 6 + progress * ripple.maxRadius;

        ctx.globalAlpha = (1 - progress) * 0.7;
        ctx.strokeStyle = ripple.color;
        ctx.lineWidth = 2 * (1 - progress * 0.5);
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderScreenFlash(ctx) {
      if (!this.screenFlash) {
        return;
      }
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h } = CONFIG;
      const progress = Math.min(this.screenFlash.age / this.screenFlash.duration, 1);
      const alpha = (1 - progress) * 0.34;

      ctx.save();
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, h * 0.72);
      grad.addColorStop(0, "rgba(244, 63, 94, 0)");
      grad.addColorStop(1, `rgba(244, 63, 94, ${alpha.toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    renderLevelTransition(ctx, reducedMotion) {
      if (!this.levelTransition) {
        return;
      }
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h } = CONFIG;
      const { levelNumber, title, subtitle, age, duration } = this.levelTransition;
      const p = Math.min(age / duration, 1);
      const fadeIn = Math.min(p / 0.2, 1);
      const fadeOut = Math.min((1 - p) / 0.35, 1);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

      ctx.save();

      // Radial cyan/purple stage portal sweep
      if (!reducedMotion) {
        const sweepRadius = 60 + p * Math.hypot(w, h) * 0.65;
        ctx.globalAlpha = (1 - p) * 0.24;
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 3 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, sweepRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Centered level intro glass ribbon
      const cardW = Math.min(w - 72, 290);
      const cardH = 68;
      const slideY = reducedMotion ? 0 : (1 - fadeIn) * 14 - (1 - fadeOut) * 10;
      const cx = w / 2;
      const cy = h * 0.2 + slideY;

      ctx.globalAlpha = alpha;
      this.traceRoundedRect(ctx, cx - cardW / 2, cy - cardH / 2, cardW, cardH, 18);
      ctx.fillStyle = "rgba(9, 17, 40, 0.84)";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "rgba(34, 211, 238, 0.56)";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '800 17px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`LEVEL ${levelNumber}`, cx, cy - 11);

      ctx.font = '600 12px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "#67e8f9";
      ctx.fillText(subtitle || title, cx, cy + 12);

      ctx.restore();
    }

    renderStatusBanner(ctx, reducedMotion) {
      if (!this.statusBanner) {
        return;
      }

      const { text, type, age, duration } = this.statusBanner;
      const fadeIn = Math.min(age / 0.12, 1);
      const fadeOut = Math.min((duration - age) / 0.25, 1);
      const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

      const isWarning = type === "warning";
      const shakeX =
        isWarning && !reducedMotion && age < 0.35
          ? Math.sin((age / 0.35) * Math.PI * 5) * 5 * (1 - age / 0.35)
          : 0;

      const boxW = Math.min(CONFIG.LOGICAL_WIDTH - 64, 340);
      const boxH = 40;
      const cx = CONFIG.LOGICAL_WIDTH / 2 + shakeX;
      const cy = 54 + (reducedMotion ? 0 : (1 - fadeIn) * -6);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Pill container
      const x = cx - boxW / 2;
      const y = cy - boxH / 2;
      const r = boxH / 2;
      this.traceRoundedRect(ctx, x, y, boxW, boxH, r);
      ctx.fillStyle = isWarning ? "rgba(69, 10, 26, 0.88)" : "rgba(8, 47, 73, 0.84)";
      ctx.fill();

      ctx.lineWidth = 1.4;
      ctx.strokeStyle = isWarning ? "rgba(251, 113, 133, 0.72)" : "rgba(34, 211, 238, 0.58)";
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '600 13px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = isWarning ? "#fecdd3" : "#cffafe";
      ctx.fillText(text, cx, cy + 0.5);

      ctx.restore();
    }

    /**
     * Renders the Game Over overlay card when lives reach zero, preserving
     * current score and level progress.
     * @param {CanvasRenderingContext2D} ctx
     * @param {boolean} reducedMotion
     */
    renderGameOverOverlay(ctx, reducedMotion) {
      const { LOGICAL_WIDTH: w, LOGICAL_HEIGHT: h, COLORS } = CONFIG;
      const fade = reducedMotion ? 1 : Math.min(this.gameOverState.elapsed / 0.32, 1);

      ctx.save();
      ctx.globalAlpha = fade;

      ctx.fillStyle = "rgba(5, 9, 20, 0.74)";
      ctx.fillRect(19, 19, w - 38, h - 38);

      const cardW = 340;
      const cardH = 232;
      const cardX = (w - cardW) / 2;
      const cardY = (h - cardH) / 2;

      ctx.save();
      ctx.shadowColor = "rgba(2, 6, 23, 0.8)";
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 12;

      this.traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
      ctx.fillStyle = "rgba(15, 22, 46, 0.94)";
      ctx.fill();
      ctx.restore();

      const borderGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
      borderGrad.addColorStop(0, "rgba(251, 113, 133, 0.78)");
      borderGrad.addColorStop(0.5, "rgba(168, 85, 247, 0.62)");
      borderGrad.addColorStop(1, "rgba(34, 211, 238, 0.68)");
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 2;
      this.traceRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Preserved level badge
      ctx.font = '700 11px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "#fda4af";
      ctx.fillText(
        `LEVEL ${this.gameOverState.finalLevel} OF ${CONFIG.TOTAL_LEVELS}`,
        w / 2,
        cardY + 42
      );

      // Game Over heading
      ctx.font = '800 28px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.textPrimary;
      ctx.fillText("GAME OVER", w / 2, cardY + 86);

      // Preserved score readout
      ctx.font = '700 16px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.cyan;
      ctx.fillText(`Final Score: ${this.gameOverState.finalScore}`, w / 2, cardY + 124);

      // Mistakes summary
      ctx.font = '500 13px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = COLORS.textSecondary;
      ctx.fillText(
        `Out of lives after ${this.gameOverState.mistakes} mistakes`,
        w / 2,
        cardY + 154
      );

      // Guidance note
      ctx.font = '500 12px "Plus Jakarta Sans", "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.fillText("Use Back to Levels to replay or restart", w / 2, cardY + 194);

      ctx.restore();
    }

    /**
     * Cross-browser rounded rectangle path helper.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} width
     * @param {number} height
     * @param {number} radius
     */
    traceRoundedRect(ctx, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + width, y, x + width, y + height, r);
      ctx.arcTo(x + width, y + height, x, y + height, r);
      ctx.arcTo(x, y + height, x, y, r);
      ctx.arcTo(x, y, x + width, y, r);
      ctx.closePath();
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
     * @param {LevelCompleteModal | null} [levelModal=null]
     * @param {AudioManager | null} [audio=null]
     */
    constructor(canvas, hud, levelModal = null, audio = null) {
      this.canvas = canvas;
      this.canvasFrameEl = canvas.closest(".canvas-frame");
      this.ctx = canvas.getContext("2d");

      if (!this.ctx) {
        throw new Error("2D rendering context is unavailable.");
      }

      this.state = GameState.BOOT;
      this.assets = new AssetManager();
      this.storage = new ProgressStorage();
      this.audio = audio || new AudioManager();
      this.levels = new LevelManager(LEVEL_CATALOG);
      this.score = new ScoreManager({
        pointsPerPop: CONFIG.POINTS_PER_POP,
        sequenceBonus: CONFIG.SEQUENCE_BONUS,
        totalLevels: CONFIG.TOTAL_LEVELS
      });
      this.lives = new LivesManager({
        maxLives: CONFIG.DEFAULT_LIVES
      });
      this.hud = hud;
      this.levelModal = levelModal;
      this.onProgressChange = null;
      this.onGameOverCallback = null;
      this.onVictoryCallback = null;
      this.frameErrorTimer = null;
      this.input = new InputManager(canvas, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
      this.scenes = new Map();
      this.activeScene = null;

      this.initialized = false;
      this.isTransitioningLevel = false;
      this.rafId = null;
      this.lastTimestamp = 0;
      this.dpr = 1;

      this.reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.resizeObserver = null;
      this.handleResize = this.resize.bind(this);
      this.handleFrame = this.tick.bind(this);

      this.loadProgress();
    }

    /**
     * Loads saved progression (unlocked/completed levels & highestScore) from localStorage
     * while keeping transient current-run state isolated and fresh at 0 score / 3 lives.
     */
    loadProgress() {
      const saved = this.storage.load();
      if (!saved) {
        this.score.setRunBaseline();
        return;
      }

      if (saved.savedProgress && typeof saved.savedProgress === "object") {
        this.levels.importSavedProgress(saved.savedProgress);
        this.score.importSavedProgress(saved.savedProgress);
      } else {
        if (saved.levels && typeof saved.levels === "object") {
          this.levels.importSavedProgress(saved.levels);
        }
        if (saved.score && typeof saved.score === "object") {
          this.score.importSavedProgress(saved.score);
        }
      }

      this.lives.reset();
    }

    /**
     * Persists only long-term unlocked/completed levels and highest score,
     * keeping transient current-run score, lives, and pop keys separate.
     */
    saveProgress() {
      this.score.updateHighScore();
      const levelProgress = this.levels.exportSavedProgress();
      const scoreProgress = this.score.exportSavedProgress();
      this.storage.save({
        savedProgress: {
          unlockedLevels: levelProgress.unlockedLevels,
          completedLevels: levelProgress.completedLevels,
          highestScore: scoreProgress.highestScore
        }
      });
      if (typeof this.onProgressChange === "function") {
        this.onProgressChange();
      }
    }

    /**
     * Builds a snapshot summary for Game Over or Final Victory screens.
     * @param {number} [levelNumber=this.levels.currentLevelNumber]
     */
    getResultSummary(levelNumber = this.levels.currentLevelNumber) {
      return {
        finalScore: this.score.currentScore,
        completedLevels: this.levels.getCompletedCount(),
        totalLevels: this.levels.totalLevels,
        highestScore: this.score.bestScore,
        levelNumber,
        isNewRecord: this.score.hasNewRecord && this.score.currentScore > 0
      };
    }

    /**
     * @param {number} levelNumber
     */
    notifyGameOver(levelNumber) {
      if (typeof this.onGameOverCallback === "function") {
        this.onGameOverCallback(this.getResultSummary(levelNumber));
      }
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
     * Starts a completely new game from Level 1 with fresh run score (0), lives (3),
     * and reset level unlock progress.
     */
    startNewGame() {
      this.isTransitioningLevel = false;
      if (this.levelModal) {
        this.levelModal.hide();
      }
      this.levels.resetProgress();
      this.score.reset();
      this.lives.reset();
      this.hud.reset();
      this.saveProgress();
      this.start();
    }

    /**
     * Launches an unlocked level while preserving overall progression and scores.
     * Restores 3 lives only if the player previously reached Game Over.
     * @param {number} levelNumber
     * @returns {boolean}
     */
    playLevel(levelNumber) {
      if (!this.levels.isLevelUnlocked(levelNumber)) {
        return false;
      }
      this.isTransitioningLevel = false;
      if (this.levelModal) {
        this.levelModal.hide();
      }
      this.levels.selectLevel(levelNumber);
      this.score.prepareLevelForPlay(levelNumber);
      if (this.lives.isGameOver || this.lives.currentLives <= 0) {
        this.lives.reset();
      }
      this.hud.setScore(this.score.currentScore, false);
      this.hud.setLives(this.lives.currentLives, false);
      this.saveProgress();
      this.start();
      return true;
    }

    /**
     * Resets all progression, unlocks, completions, and scores (including highest score)
     * after explicit player confirmation.
     */
    resetAllProgress() {
      this.isTransitioningLevel = false;
      if (this.levelModal) {
        this.levelModal.hide();
      }
      this.levels.resetProgress();
      this.score.resetAll();
      this.lives.reset();
      this.hud.reset();
      this.storage.clear();
      if (typeof this.onProgressChange === "function") {
        this.onProgressChange();
      }
    }

    /**
     * Resets ONLY the current run (score = 0, lives = 3, Level 1) without erasing
     * saved highest score or unlocked/completed level progress.
     * @param {boolean} [autoStart=true]
     */
    restartCurrentRun(autoStart = true) {
      this.isTransitioningLevel = false;
      if (this.levelModal) {
        this.levelModal.hide();
      }
      this.levels.selectLevel(1);
      this.score.reset();
      this.lives.reset();
      this.hud.reset();
      if (autoStart) {
        this.start();
      }
    }

    /**
     * Replays a specific unlocked level after Game Over with 3 fresh lives
     * and cleared deduplication keys for that level to prevent duplicate scoring.
     * @param {number} [levelNumber=this.levels.currentLevelNumber]
     * @returns {boolean}
     */
    replayLevelClean(levelNumber = this.levels.currentLevelNumber) {
      if (!this.levels.isLevelUnlocked(levelNumber)) {
        return false;
      }
      this.lives.reset();
      return this.playLevel(levelNumber);
    }

    /**
     * Unlocks and transitions to the next level when Continue is clicked,
     * or opens Final Victory ONLY when all 5 levels are completed.
     */
    prepareNextLevel() {
      if (this.isTransitioningLevel || this.state !== GameState.LEVEL_COMPLETE) {
        return;
      }
      this.isTransitioningLevel = true;

      if (!this.levels.hasNextLevel()) {
        const allCompleted = this.levels.areAllLevelsCompleted();
        this.state = GameState.VICTORY;
        this.saveProgress();
        this.isTransitioningLevel = false;
        if (typeof this.onVictoryCallback === "function") {
          this.onVictoryCallback(this.getResultSummary(this.levels.currentLevelNumber), allCompleted);
          return;
        }
        if (this.levelModal) {
          this.levelModal.setTransitioningState(
            allCompleted ? "Victory Claimed!" : "Level 5 Complete!",
            allCompleted
              ? "All 5 levels conquered!"
              : "Complete all 5 levels to unlock Final Victory."
          );
        }
        return;
      }

      const nextLevelNumber = this.levels.currentLevelNumber + 1;
      const nextLevel = this.levels.levels[nextLevelNumber - 1];
      this.levels.unlockLevel(nextLevelNumber);

      if (nextLevel && nextLevel.implemented) {
        this.levels.selectLevel(nextLevelNumber);
        this.score.prepareLevelForPlay(nextLevelNumber);
        this.saveProgress();
        this.state = GameState.READY;
        this.setScene(GameState.READY);
        this.resize();
        this.isTransitioningLevel = false;
        return;
      }

      if (this.levelModal) {
        this.levelModal.setTransitioningState(
          `Level ${nextLevelNumber} Unlocked!`,
          `Level ${nextLevelNumber} is unlocked and ready to play.`
        );
      }
    }

    /**
     * Triggers subtle CSS frame shake and rose pulse on incorrect bubble selection.
     */
    triggerStageErrorFeedback() {
      if (!this.canvasFrameEl || this.prefersReducedMotion) {
        return;
      }
      this.canvasFrameEl.classList.remove("is-error-shake");
      void this.canvasFrameEl.offsetWidth;
      this.canvasFrameEl.classList.add("is-error-shake");
      window.clearTimeout(this.frameErrorTimer);
      this.frameErrorTimer = window.setTimeout(() => {
        if (this.canvasFrameEl) {
          this.canvasFrameEl.classList.remove("is-error-shake");
        }
      }, 340);
    }

    /**
     * Starts or resumes the render loop, input listeners, and resize handling.
     */
    start() {
      this.init();
      this.state = GameState.READY;
      this.setScene(GameState.READY);
      this.resize();
      this.input.attach();
      if (this.audio) {
        this.audio.setMusicActive(true);
      }

      if (this.rafId === null) {
        window.addEventListener("resize", this.handleResize);
        if (typeof ResizeObserver === "function" && !this.resizeObserver) {
          this.resizeObserver = new ResizeObserver(this.handleResize);
          this.resizeObserver.observe(this.canvas);
        }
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
      if (this.activeScene) {
        this.activeScene.exit();
        this.activeScene = null;
      }
      if (this.levelModal) {
        this.levelModal.hide();
      }
      this.isTransitioningLevel = false;
      this.input.detach();
      this.saveProgress();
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
   * Manages the 5-card Level Selection screen, progression summary,
   * Continue/Play actions, locked-level protection, and confirmed Restart Game dialog.
   */
  class LevelSelectController {
    /**
     * @param {object} options
     * @param {GameEngine} options.engine
     * @param {HTMLElement} options.cardsGridEl
     * @param {HTMLElement | null} options.bestScoreEl
     * @param {HTMLElement | null} options.currentScoreEl
     * @param {HTMLElement | null} options.progressValueEl
     * @param {HTMLElement | null} options.progressBarFillEl
     * @param {HTMLButtonElement | null} options.playSelectedBtn
     * @param {HTMLButtonElement | null} options.continueBtn
     * @param {HTMLButtonElement | null} options.backBtn
     * @param {HTMLButtonElement | null} options.restartBtn
     * @param {HTMLElement | null} options.confirmOverlayEl
     * @param {HTMLButtonElement | null} options.cancelRestartBtn
     * @param {HTMLButtonElement | null} options.confirmRestartBtn
     * @param {(levelNumber: number) => void} options.onPlayLevel
     * @param {() => void} options.onBackToLanding
     */
    constructor({
      engine,
      cardsGridEl,
      bestScoreEl,
      currentScoreEl,
      progressValueEl,
      progressBarFillEl,
      playSelectedBtn,
      continueBtn,
      backBtn,
      restartBtn,
      confirmOverlayEl,
      cancelRestartBtn,
      confirmRestartBtn,
      onPlayLevel,
      onBackToLanding
    }) {
      this.engine = engine;
      this.cardsGridEl = cardsGridEl;
      this.bestScoreEl = bestScoreEl;
      this.currentScoreEl = currentScoreEl;
      this.progressValueEl = progressValueEl;
      this.progressBarFillEl = progressBarFillEl;
      this.playSelectedBtn = playSelectedBtn;
      this.continueBtn = continueBtn;
      this.backBtn = backBtn;
      this.restartBtn = restartBtn;
      this.confirmOverlayEl = confirmOverlayEl;
      this.cancelRestartBtn = cancelRestartBtn;
      this.confirmRestartBtn = confirmRestartBtn;
      this.onPlayLevel = onPlayLevel;
      this.onBackToLanding = onBackToLanding;

      this.selectedLevelNumber = this.engine.levels.getNextPlayableLevel();
      this.confirmHideTimer = null;

      this.onEscapeKey = this.handleKeyDown.bind(this);
    }

    bindEvents() {
      if (this.playSelectedBtn) {
        this.playSelectedBtn.addEventListener("click", () => {
          if (this.engine.levels.isLevelUnlocked(this.selectedLevelNumber)) {
            this.onPlayLevel(this.selectedLevelNumber);
          }
        });
      }

      if (this.continueBtn) {
        this.continueBtn.addEventListener("click", () => {
          const targetLevel = this.engine.levels.getNextPlayableLevel();
          if (this.engine.levels.isLevelUnlocked(targetLevel)) {
            this.selectedLevelNumber = targetLevel;
            this.onPlayLevel(targetLevel);
          }
        });
      }

      if (this.backBtn) {
        this.backBtn.addEventListener("click", () => {
          this.closeConfirmModal();
          this.onBackToLanding();
        });
      }

      if (this.restartBtn) {
        this.restartBtn.addEventListener("click", () => {
          this.openConfirmModal();
        });
      }

      if (this.cancelRestartBtn) {
        this.cancelRestartBtn.addEventListener("click", () => {
          this.closeConfirmModal();
        });
      }

      if (this.confirmRestartBtn) {
        this.confirmRestartBtn.addEventListener("click", () => {
          this.engine.resetAllProgress();
          this.selectedLevelNumber = 1;
          this.closeConfirmModal();
          this.render();
        });
      }

      if (this.confirmOverlayEl) {
        this.confirmOverlayEl.addEventListener("click", (event) => {
          if (event.target === this.confirmOverlayEl) {
            this.closeConfirmModal();
          }
        });
      }

      document.addEventListener("keydown", this.onEscapeKey);
    }

    /**
     * @param {KeyboardEvent} event
     */
    handleKeyDown(event) {
      if (
        event.key === "Escape" &&
        this.confirmOverlayEl &&
        !this.confirmOverlayEl.hidden
      ) {
        this.closeConfirmModal();
      }
    }

    syncSelectedToActive() {
      const nextPlayable = this.engine.levels.getNextPlayableLevel();
      if (!this.engine.levels.isLevelUnlocked(this.selectedLevelNumber)) {
        this.selectedLevelNumber = nextPlayable;
      } else if (
        this.engine.levels.isLevelCompleted(this.selectedLevelNumber) &&
        !this.engine.levels.isLevelCompleted(nextPlayable)
      ) {
        this.selectedLevelNumber = nextPlayable;
      }
    }

    openConfirmModal() {
      if (!this.confirmOverlayEl) {
        return;
      }
      window.clearTimeout(this.confirmHideTimer);
      this.confirmOverlayEl.hidden = false;
      void this.confirmOverlayEl.offsetWidth;
      this.confirmOverlayEl.classList.add("is-visible");
    }

    closeConfirmModal() {
      if (!this.confirmOverlayEl || this.confirmOverlayEl.hidden) {
        return;
      }
      window.clearTimeout(this.confirmHideTimer);
      this.confirmOverlayEl.classList.remove("is-visible");
      const delay = this.engine.prefersReducedMotion ? 0 : 220;
      this.confirmHideTimer = window.setTimeout(() => {
        if (this.confirmOverlayEl) {
          this.confirmOverlayEl.hidden = true;
        }
      }, delay);
    }

    render() {
      const levels = this.engine.levels.levels;
      const totalLevels = this.engine.levels.totalLevels;
      const completedCount = this.engine.levels.getCompletedCount();

      if (!this.engine.levels.isLevelUnlocked(this.selectedLevelNumber)) {
        this.selectedLevelNumber = this.engine.levels.getNextPlayableLevel();
      }

      if (this.bestScoreEl) {
        this.bestScoreEl.textContent = String(this.engine.score.bestScore);
      }
      if (this.currentScoreEl) {
        this.currentScoreEl.textContent = String(this.engine.score.currentScore);
      }
      if (this.progressValueEl) {
        this.progressValueEl.textContent = `${completedCount} / ${totalLevels} Completed`;
      }
      if (this.progressBarFillEl) {
        const pct = totalLevels > 0 ? Math.round((completedCount / totalLevels) * 100) : 0;
        this.progressBarFillEl.style.width = `${pct}%`;
      }

      this.renderCards(levels);
      this.updateActionButtons(completedCount, totalLevels);
    }

    /**
     * @param {readonly object[]} levels
     */
    renderCards(levels) {
      if (!this.cardsGridEl) {
        return;
      }
      this.cardsGridEl.textContent = "";

      for (let i = 0; i < levels.length; i++) {
        const level = levels[i];
        const status = this.engine.levels.getLevelStatus(level.id);
        const isLocked = status === "locked";
        const isCompleted = status === "completed";
        const isSelected = !isLocked && this.selectedLevelNumber === level.id;

        const card = document.createElement("button");
        card.type = "button";
        card.className = `level-card is-${status}${isSelected ? " is-selected" : ""}`;
        card.dataset.levelId = String(level.id);
        card.setAttribute("aria-disabled", String(isLocked));
        card.setAttribute(
          "aria-label",
          `${level.name}: ${level.subtitle}, Difficulty ${level.difficulty}, Status ${status}`
        );

        const top = document.createElement("div");
        top.className = "level-card-top";

        const numBadge = document.createElement("span");
        numBadge.className = "level-card-num";
        numBadge.textContent = isCompleted ? "✓" : String(level.id);

        const statusPill = document.createElement("span");
        statusPill.className = `level-status-pill level-status-pill--${status}`;
        statusPill.textContent = isCompleted
          ? "Completed"
          : isLocked
          ? "Locked"
          : "Unlocked";

        top.appendChild(numBadge);
        top.appendChild(statusPill);

        const body = document.createElement("div");
        body.className = "level-card-body";

        const title = document.createElement("div");
        title.className = "level-card-title";
        title.textContent = `${level.name} · ${level.subtitle}`;

        const meta = document.createElement("div");
        meta.className = "level-card-meta";

        const diffLine = document.createElement("span");
        diffLine.className = "level-card-difficulty";
        diffLine.textContent = `Difficulty: ${level.difficulty}`;

        const countLine = document.createElement("span");
        countLine.textContent = `1 → ${level.bubbleCount} (${level.bubbleCount} Bubbles)`;

        meta.appendChild(diffLine);
        meta.appendChild(countLine);
        body.appendChild(title);
        body.appendChild(meta);

        const footer = document.createElement("div");
        footer.className = "level-card-footer";

        const actionLabel = document.createElement("span");
        actionLabel.textContent = isLocked
          ? `Complete Level ${level.id - 1}`
          : isCompleted
          ? "Replay Level"
          : "Ready to Play";

        const marker = document.createElement("span");
        marker.textContent = isLocked ? "🔒" : isSelected ? "Selected" : "Select →";

        footer.appendChild(actionLabel);
        footer.appendChild(marker);

        card.appendChild(top);
        card.appendChild(body);
        card.appendChild(footer);

        card.addEventListener("click", () => {
          if (isLocked) {
            card.classList.remove("is-locked-shake");
            void card.offsetWidth;
            card.classList.add("is-locked-shake");
            return;
          }
          this.selectedLevelNumber = level.id;
          this.render();
        });

        card.addEventListener("dblclick", () => {
          if (!isLocked) {
            this.selectedLevelNumber = level.id;
            this.onPlayLevel(level.id);
          }
        });

        this.cardsGridEl.appendChild(card);
      }
    }

    /**
     * @param {number} completedCount
     * @param {number} totalLevels
     */
    updateActionButtons(completedCount, totalLevels) {
      const selectedUnlocked = this.engine.levels.isLevelUnlocked(this.selectedLevelNumber);
      const selectedCompleted = this.engine.levels.isLevelCompleted(this.selectedLevelNumber);
      const nextPlayable = this.engine.levels.getNextPlayableLevel();

      if (this.playSelectedBtn) {
        this.playSelectedBtn.disabled = !selectedUnlocked;
        this.playSelectedBtn.textContent = selectedCompleted
          ? `Replay Level ${this.selectedLevelNumber}`
          : `Play Level ${this.selectedLevelNumber}`;
      }

      if (this.continueBtn) {
        this.continueBtn.disabled = !this.engine.levels.isLevelUnlocked(nextPlayable);
        if (completedCount >= totalLevels) {
          this.continueBtn.textContent = `Continue (Replay Level ${nextPlayable})`;
        } else {
          this.continueBtn.textContent = `Continue Level ${nextPlayable}`;
        }
      }
    }
  }

  /**
   * Celebratory particle renderer shown on the Final Victory screen.
   */
  class VictoryParticlesEffect {
    /**
     * @param {HTMLCanvasElement | null} canvas
     * @param {() => boolean} prefersReducedMotionFn
     */
    constructor(canvas, prefersReducedMotionFn) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext("2d") : null;
      this.prefersReducedMotionFn = prefersReducedMotionFn;
      this.particles = [];
      this.rafId = null;
      this.lastTime = 0;
      this.width = 0;
      this.height = 0;
      this.palette = Object.freeze(["#22d3ee", "#a855f7", "#ec4899", "#34d399", "#fbbf24", "#ffffff"]);

      this.handleResize = this.resize.bind(this);
      this.handleFrame = this.tick.bind(this);
    }

    resize() {
      if (!this.canvas || !this.ctx) {
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(window.innerWidth || 480, 320);
      const h = Math.max(window.innerHeight || 720, 480);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    seedParticles() {
      this.particles = [];
      const count = 48;
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: (Math.random() - 0.5) * 42,
          vy: -24 - Math.random() * 52,
          size: 3 + Math.random() * 5,
          kind: i % 3 === 0 ? "confetti" : i % 2 === 0 ? "bubble" : "spark",
          color: this.palette[i % this.palette.length],
          alpha: 0.45 + Math.random() * 0.45,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 3.6
        });
      }
    }

    start() {
      if (!this.canvas || !this.ctx) {
        return;
      }
      this.stop();
      this.resize();
      this.seedParticles();

      if (this.prefersReducedMotionFn()) {
        this.render();
        return;
      }

      window.addEventListener("resize", this.handleResize);
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame(this.handleFrame);
    }

    stop() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener("resize", this.handleResize);
      if (this.ctx && this.width > 0 && this.height > 0) {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }

    tick(timestamp) {
      const dt = Math.min(Math.max((timestamp - this.lastTime) / 1000, 0), 0.05);
      this.lastTime = timestamp;

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin += p.spinSpeed * dt;

        if (p.y < -20) {
          p.y = this.height + 18;
          p.x = Math.random() * this.width;
        }
        if (p.x < -20) {
          p.x = this.width + 18;
        } else if (p.x > this.width + 20) {
          p.x = -18;
        }
      }

      this.render();
      this.rafId = window.requestAnimationFrame(this.handleFrame);
    }

    render() {
      if (!this.ctx) {
        return;
      }
      this.ctx.clearRect(0, 0, this.width, this.height);
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        this.ctx.save();
        this.ctx.globalAlpha = p.alpha;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.spin);

        if (p.kind === "bubble") {
          this.ctx.strokeStyle = p.color;
          this.ctx.lineWidth = 1.6;
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          this.ctx.stroke();
        } else if (p.kind === "confetti") {
          this.ctx.fillStyle = p.color;
          this.ctx.fillRect(-p.size * 0.7, -p.size * 0.38, p.size * 1.4, p.size * 0.76);
        } else {
          this.ctx.fillStyle = p.color;
          this.ctx.beginPath();
          this.ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.restore();
      }
    }
  }

  /**
   * Controls Game Over and Final Victory screens, animated score counters,
   * celebration particles, and Play Again / Restart / Replay Levels / Home buttons.
   */
  class ResultScreenController {
    /**
     * @param {object} options
     */
    constructor({
      engine,
      gameOverEls,
      victoryEls,
      victoryParticles,
      onPlayAgainLevel,
      onRestartRunToGame,
      onRestartRunToLevels,
      onOpenLevels,
      onGoHome
    }) {
      this.engine = engine;
      this.gameOverEls = gameOverEls;
      this.victoryEls = victoryEls;
      this.victoryParticles = victoryParticles;
      this.onPlayAgainLevel = onPlayAgainLevel;
      this.onRestartRunToGame = onRestartRunToGame;
      this.onRestartRunToLevels = onRestartRunToLevels;
      this.onOpenLevels = onOpenLevels;
      this.onGoHome = onGoHome;

      this.lastFailedLevel = 1;
      this.counterRafs = [];
    }

    bindEvents() {
      const go = this.gameOverEls;
      if (go.playAgainBtn) {
        go.playAgainBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onPlayAgainLevel(this.lastFailedLevel);
        });
      }
      if (go.restartBtn) {
        go.restartBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onRestartRunToGame();
        });
      }
      if (go.levelsBtn) {
        go.levelsBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onOpenLevels();
        });
      }
      if (go.homeBtn) {
        go.homeBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onGoHome();
        });
      }

      const vic = this.victoryEls;
      if (vic.playAgainBtn) {
        vic.playAgainBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onRestartRunToGame();
        });
      }
      if (vic.restartBtn) {
        vic.restartBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onRestartRunToLevels();
        });
      }
      if (vic.levelsBtn) {
        vic.levelsBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onOpenLevels();
        });
      }
      if (vic.homeBtn) {
        vic.homeBtn.addEventListener("click", () => {
          this.stopAnimations();
          this.onGoHome();
        });
      }
    }

    stopAnimations() {
      for (let i = 0; i < this.counterRafs.length; i++) {
        window.cancelAnimationFrame(this.counterRafs[i]);
      }
      this.counterRafs = [];
      if (this.victoryParticles) {
        this.victoryParticles.stop();
      }
    }

    /**
     * Smooth ease-out count-up animation for result screen score readouts.
     * @param {HTMLElement | null} el
     * @param {number} target
     * @param {number} [durationMs=720]
     */
    animateCounter(el, target, durationMs = 720) {
      if (!el) {
        return;
      }
      const finalValue = Math.max(0, Math.round(Number(target) || 0));
      if (this.engine.prefersReducedMotion || finalValue === 0) {
        el.textContent = String(finalValue);
        return;
      }

      const start = performance.now();
      const step = (now) => {
        const t = Math.min((now - start) / durationMs, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(finalValue * eased));
        if (t < 1) {
          const id = window.requestAnimationFrame(step);
          this.counterRafs.push(id);
        }
      };
      const id = window.requestAnimationFrame(step);
      this.counterRafs.push(id);
    }

    /**
     * Populates and animates the Game Over screen summary.
     * @param {object} summary
     */
    prepareGameOver(summary) {
      this.stopAnimations();
      this.lastFailedLevel = summary.levelNumber || 1;
      const go = this.gameOverEls;

      if (go.messageEl) {
        go.messageEl.textContent = `Out of lives on Level ${this.lastFailedLevel}! Ready to try again or pick any unlocked level?`;
      }
      if (go.completedEl) {
        go.completedEl.textContent = `${summary.completedLevels} / ${summary.totalLevels}`;
      }
      if (go.newRecordEl) {
        go.newRecordEl.hidden = !summary.isNewRecord;
      }
      if (go.playAgainBtn) {
        go.playAgainBtn.textContent = `Play Again (Level ${this.lastFailedLevel})`;
      }

      this.animateCounter(go.finalScoreEl, summary.finalScore, 680);
      this.animateCounter(go.bestScoreEl, summary.highestScore, 760);
    }

    /**
     * Populates and animates the Final Victory screen + celebratory particles.
     * @param {object} summary
     */
    prepareVictory(summary) {
      this.stopAnimations();
      const vic = this.victoryEls;

      if (vic.messageEl) {
        vic.messageEl.textContent = summary.isNewRecord
          ? "Phenomenal run! You conquered all 5 levels and set a brand-new Highest Score!"
          : "Incredible focus! You conquered every bubble sequence across all 5 levels!";
      }
      if (vic.completedEl) {
        vic.completedEl.textContent = `${summary.completedLevels} / ${summary.totalLevels}`;
      }
      if (vic.newRecordEl) {
        vic.newRecordEl.hidden = !summary.isNewRecord;
      }

      this.animateCounter(vic.finalScoreEl, summary.finalScore, 800);
      this.animateCounter(vic.bestScoreEl, summary.highestScore, 880);

      if (this.victoryParticles) {
        this.victoryParticles.start();
      }
    }
  }

  /**
   * Coordinates UI screen transitions across Landing, Level Selection, Game,
   * Game Over, and Final Victory screens.
   */
  class ScreenController {
    /**
     * @param {object} options
     */
    constructor({
      landingScreen,
      levelSelectScreen,
      gameScreen,
      gameOverScreen,
      victoryScreen,
      playButton,
      backButton,
      engine,
      levelSelect,
      results
    }) {
      this.landingScreen = landingScreen;
      this.levelSelectScreen = levelSelectScreen;
      this.gameScreen = gameScreen;
      this.gameOverScreen = gameOverScreen;
      this.victoryScreen = victoryScreen;
      this.playButton = playButton;
      this.backButton = backButton;
      this.engine = engine;
      this.levelSelect = levelSelect;
      this.results = results;

      this.currentScreen = "landing";
      this.isTransitioning = false;
      this.transitionTimer = null;

      this.onPlayClick = this.showLevelSelectScreen.bind(this);
      this.onGameBackClick = this.showLevelSelectScreen.bind(this);
    }

    bindEvents() {
      this.playButton.addEventListener("click", this.onPlayClick);
      if (this.backButton) {
        this.backButton.addEventListener("click", this.onGameBackClick);
      }
    }

    /**
     * Returns the currently visible screen element by state name.
     * @returns {HTMLElement}
     */
    getScreenElement(screenName) {
      if (screenName === "game") {
        return this.gameScreen;
      }
      if (screenName === "levelSelect") {
        return this.levelSelectScreen;
      }
      if (screenName === "gameOver") {
        return this.gameOverScreen;
      }
      if (screenName === "victory") {
        return this.victoryScreen;
      }
      return this.landingScreen;
    }

    /**
     * Transitions smoothly to the Level Selection screen from any active screen.
     */
    showLevelSelectScreen() {
      if (this.currentScreen === "levelSelect" || this.isTransitioning) {
        return;
      }

      const outgoing = this.getScreenElement(this.currentScreen);
      if (this.currentScreen === "game") {
        this.engine.stop();
      }
      if (this.results) {
        this.results.stopAnimations();
      }
      if (this.engine.audio) {
        this.engine.audio.setMusicActive(true);
      }

      this.transitionTo(outgoing, this.levelSelectScreen, "levelSelect", () => {
        this.levelSelect.syncSelectedToActive();
        this.levelSelect.render();
      });
    }

    /**
     * Launches an unlocked level and transitions smoothly to the HTML5 Canvas Game Screen.
     * @param {number} [levelNumber]
     */
    startLevelInGameScreen(levelNumber = this.engine.levels.getNextPlayableLevel()) {
      if (
        this.currentScreen === "game" ||
        this.isTransitioning ||
        !this.engine.levels.isLevelUnlocked(levelNumber)
      ) {
        return;
      }

      if (this.results) {
        this.results.stopAnimations();
      }
      const outgoing = this.getScreenElement(this.currentScreen);
      this.transitionTo(outgoing, this.gameScreen, "game", () => {
        this.engine.playLevel(levelNumber);
      });
    }

    /**
     * Replays a level cleanly from Game Over with 3 fresh lives.
     * @param {number} levelNumber
     */
    playAgainFromGameOver(levelNumber) {
      if (this.isTransitioning) {
        return;
      }
      const outgoing = this.getScreenElement(this.currentScreen);
      this.transitionTo(outgoing, this.gameScreen, "game", () => {
        this.engine.replayLevelClean(levelNumber);
      });
    }

    /**
     * Resets the current run cleanly (score = 0, lives = 3, Level 1) without erasing
     * saved progress, and starts Level 1 or returns to Level Selection.
     * @param {boolean} [openLevelsScreen=false]
     */
    restartRunFromResult(openLevelsScreen = false) {
      if (this.isTransitioning) {
        return;
      }
      const outgoing = this.getScreenElement(this.currentScreen);
      if (openLevelsScreen) {
        this.engine.restartCurrentRun(false);
        if (this.engine.audio) {
          this.engine.audio.setMusicActive(true);
        }
        this.transitionTo(outgoing, this.levelSelectScreen, "levelSelect", () => {
          this.levelSelect.selectedLevelNumber = 1;
          this.levelSelect.render();
        });
      } else {
        this.transitionTo(outgoing, this.gameScreen, "game", () => {
          this.engine.restartCurrentRun(true);
        });
      }
    }

    /**
     * Transitions from Gameplay to the Game Over result screen.
     * @param {object} summary
     */
    showGameOverScreen(summary) {
      if (this.currentScreen === "gameOver" || this.isTransitioning || !this.gameOverScreen) {
        return;
      }
      const outgoing = this.getScreenElement(this.currentScreen);
      if (this.currentScreen === "game") {
        this.engine.stop();
      }
      this.transitionTo(outgoing, this.gameOverScreen, "gameOver", () => {
        if (this.results) {
          this.results.prepareGameOver(summary);
        }
      });
    }

    /**
     * Transitions from Gameplay to the Final Victory screen after all 5 levels complete.
     * @param {object} summary
     */
    showVictoryScreen(summary) {
      if (this.currentScreen === "victory" || this.isTransitioning || !this.victoryScreen) {
        return;
      }
      const outgoing = this.getScreenElement(this.currentScreen);
      if (this.currentScreen === "game") {
        this.engine.stop();
      }
      this.transitionTo(outgoing, this.victoryScreen, "victory", () => {
        if (this.results) {
          this.results.prepareVictory(summary);
        }
      });
    }

    /**
     * Transitions smoothly back to the Landing Screen while preserving saved progression.
     */
    showLandingScreen() {
      if (this.currentScreen === "landing" || this.isTransitioning) {
        return;
      }

      const outgoing = this.getScreenElement(this.currentScreen);
      if (this.currentScreen === "game") {
        this.engine.stop();
      }
      if (this.results) {
        this.results.stopAnimations();
      }
      if (this.engine.audio) {
        this.engine.audio.setMusicActive(false);
      }
      this.transitionTo(outgoing, this.landingScreen, "landing");
    }

    /**
     * Handles accessible fade transitions between two separate UI sections.
     * @param {HTMLElement} outgoing
     * @param {HTMLElement} incoming
     * @param {"landing" | "levelSelect" | "game" | "gameOver" | "victory"} targetName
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
    const levelSelectScreen = document.getElementById("level-select-screen");
    const gameScreen = document.getElementById("game-screen");
    const gameOverScreen = document.getElementById("game-over-screen");
    const victoryScreen = document.getElementById("victory-screen");
    const playButton = document.getElementById("play-now-btn");
    const backButton = document.getElementById("back-to-home-btn");
    const canvas = document.getElementById("game-canvas");

    const cardsGridEl = document.getElementById("level-cards-grid");

    if (
      !(landingScreen instanceof HTMLElement) ||
      !(levelSelectScreen instanceof HTMLElement) ||
      !(gameScreen instanceof HTMLElement) ||
      !(gameOverScreen instanceof HTMLElement) ||
      !(victoryScreen instanceof HTMLElement) ||
      !(playButton instanceof HTMLButtonElement) ||
      !(cardsGridEl instanceof HTMLElement) ||
      !(canvas instanceof HTMLCanvasElement)
    ) {
      console.error("Bubble Burst: Missing required UI section or canvas elements.");
      return;
    }

    const hud = new HUDManager({
      scoreEl: document.getElementById("hud-score"),
      scoreDeltaEl: document.getElementById("hud-score-delta"),
      levelEl: document.getElementById("hud-level"),
      livesEl: document.getElementById("hud-lives"),
      nextBubbleEl: document.getElementById("hud-next-bubble")
    });
    hud.reset();

    const audio = new AudioManager();
    audio.bindToggleButtons();

    const levelModal = new LevelCompleteModal({
      overlayEl: document.getElementById("level-complete-overlay"),
      badgeEl: document.getElementById("level-complete-badge"),
      titleEl: document.getElementById("level-complete-title"),
      summaryEl: document.getElementById("level-complete-summary"),
      scoreEl: document.getElementById("level-complete-score"),
      livesEl: document.getElementById("level-complete-lives"),
      dotsEl: document.getElementById("level-complete-dots"),
      continueBtn: document.getElementById("continue-btn"),
      noteEl: document.getElementById("level-complete-note")
    });

    const engine = new GameEngine(canvas, hud, levelModal, audio);
    levelModal.bindContinue(() => {
      engine.prepareNextLevel();
    });
    engine.init();
    engine.state = GameState.LANDING;

    let screens = null;

    const levelSelect = new LevelSelectController({
      engine,
      cardsGridEl,
      bestScoreEl: document.getElementById("best-score-value"),
      currentScoreEl: document.getElementById("current-score-value"),
      progressValueEl: document.getElementById("progress-value"),
      progressBarFillEl: document.getElementById("progress-bar-fill"),
      playSelectedBtn: document.getElementById("play-selected-btn"),
      continueBtn: document.getElementById("continue-progress-btn"),
      backBtn: document.getElementById("levels-back-btn"),
      restartBtn: document.getElementById("restart-game-btn"),
      confirmOverlayEl: document.getElementById("restart-confirm-overlay"),
      cancelRestartBtn: document.getElementById("cancel-restart-btn"),
      confirmRestartBtn: document.getElementById("confirm-restart-btn"),
      onPlayLevel: (levelNumber) => {
        if (screens) {
          screens.startLevelInGameScreen(levelNumber);
        }
      },
      onBackToLanding: () => {
        if (screens) {
          screens.showLandingScreen();
        }
      }
    });
    levelSelect.bindEvents();
    levelSelect.render();

    const victoryParticles = new VictoryParticlesEffect(
      document.getElementById("victory-particles-canvas"),
      () => engine.prefersReducedMotion
    );

    const results = new ResultScreenController({
      engine,
      gameOverEls: {
        messageEl: document.getElementById("gameover-message"),
        finalScoreEl: document.getElementById("gameover-final-score"),
        completedEl: document.getElementById("gameover-completed-levels"),
        bestScoreEl: document.getElementById("gameover-best-score"),
        newRecordEl: document.getElementById("gameover-new-record"),
        playAgainBtn: document.getElementById("gameover-play-again-btn"),
        restartBtn: document.getElementById("gameover-restart-btn"),
        levelsBtn: document.getElementById("gameover-levels-btn"),
        homeBtn: document.getElementById("gameover-home-btn")
      },
      victoryEls: {
        messageEl: document.getElementById("victory-message"),
        finalScoreEl: document.getElementById("victory-final-score"),
        completedEl: document.getElementById("victory-completed-levels"),
        bestScoreEl: document.getElementById("victory-best-score"),
        newRecordEl: document.getElementById("victory-new-record"),
        playAgainBtn: document.getElementById("victory-play-again-btn"),
        restartBtn: document.getElementById("victory-restart-btn"),
        levelsBtn: document.getElementById("victory-levels-btn"),
        homeBtn: document.getElementById("victory-home-btn")
      },
      victoryParticles,
      onPlayAgainLevel: (levelNumber) => {
        if (screens) {
          screens.playAgainFromGameOver(levelNumber);
        }
      },
      onRestartRunToGame: () => {
        if (screens) {
          screens.restartRunFromResult(false);
        }
      },
      onRestartRunToLevels: () => {
        if (screens) {
          screens.restartRunFromResult(true);
        }
      },
      onOpenLevels: () => {
        if (screens) {
          screens.showLevelSelectScreen();
        }
      },
      onGoHome: () => {
        if (screens) {
          screens.showLandingScreen();
        }
      }
    });
    results.bindEvents();

    engine.onProgressChange = () => {
      levelSelect.render();
    };
    engine.onGameOverCallback = (summary) => {
      if (screens) {
        screens.showGameOverScreen(summary);
      }
    };
    engine.onVictoryCallback = (summary, allCompleted) => {
      if (!screens) {
        return;
      }
      if (allCompleted) {
        screens.showVictoryScreen(summary);
      } else {
        screens.showLevelSelectScreen();
      }
    };

    screens = new ScreenController({
      landingScreen,
      levelSelectScreen,
      gameScreen,
      gameOverScreen,
      victoryScreen,
      playButton,
      backButton: backButton instanceof HTMLButtonElement ? backButton : null,
      engine,
      levelSelect,
      results
    });
    screens.bindEvents();

    // Expose read-only reference for debugging and future phase inspection
    window.BubbleBurst = Object.freeze({
      config: CONFIG,
      Bubble,
      AudioManager,
      InputManager,
      ProgressStorage,
      SequenceManager,
      ScoreManager,
      LivesManager,
      LevelSelectController,
      LevelCompleteModal,
      ResultScreenController,
      VictoryParticlesEffect,
      WallCollisionSystem,
      SpriteCollisionSystem,
      audio,
      engine,
      hud,
      levelModal,
      levelSelect,
      results,
      screens
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
