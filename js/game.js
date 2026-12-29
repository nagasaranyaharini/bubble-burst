class BubbleBurstGame {
  constructor(options) {
    this.canvas = options.canvas;
    this.container = options.container;
    this.ctx = this.canvas.getContext("2d");
    this.config = options.config;
    this.ui = options.ui;

    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.bubbles = [];
    this.particles = [];
    this.rings = [];
    this.ambientDots = [];
    this.feedbackMessages = [];
    this.audio = options.audio || (window.BubbleBurstAudio ? new window.BubbleBurstAudio() : null);
    this.sceneTime = 0;
    this.score = 0;
    this.popped = 0;
    this.level = 1;
    this.unlockedLevel = 1;
    this.completedLevels = new Set();
    this.lives = this.config.initialLives;
    this.levelSequence = [];
    this.sequenceIndex = 0;
    this.targetNumber = 1;
    this.started = false;
    this.running = false;
    this.lastTime = 0;
    this.spawnTimer = 0;
    this.rafId = null;
    this.resizeObserver = null;
    this.lastTouchTime = 0;

    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.loop = this.loop.bind(this);
  }

  init() {
    this.handleResize();
    window.addEventListener("resize", this.handleResize);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.container);
    }
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("touchstart", this.handleTouchStart, { passive: false });

    if (this.ui.muteBtn && this.audio) {
      this.ui.muteBtn.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.ui.muteBtn.textContent = muted ? "Muted" : "Sound On";
        this.ui.muteBtn.setAttribute("aria-pressed", String(muted));
      });
    }
    this.ui.playBtn.addEventListener("click", () => {
      if (this.audio) {
        this.audio.playClick();
        this.audio.startMusic();
      }
      this.startGame(1);
    });
    this.ui.levelsBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLevelSelect();
    });
    this.ui.levelsBackBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLanding();
    });
    this.ui.menuBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLanding();
    });
    this.ui.pauseMenuBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLanding();
    });
    this.ui.retryBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.startGame(this.level);
    });
    if (this.ui.gameoverLevelsBtn) {
      this.ui.gameoverLevelsBtn.addEventListener("click", () => {
        if (this.audio) this.audio.playClick();
        this.showLevelSelect();
      });
    }
    this.ui.gameoverMenuBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLanding();
    });
    this.ui.victoryRetryBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.startGame(1);
    });
    if (this.ui.victoryLevelsBtn) {
      this.ui.victoryLevelsBtn.addEventListener("click", () => {
        if (this.audio) this.audio.playClick();
        this.showLevelSelect();
      });
    }
    this.ui.victoryMenuBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.showLanding();
    });
    this.ui.toggleBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.togglePause();
    });
    this.ui.resumeBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.setRunning(true);
    });
    this.ui.resetBtn.addEventListener("click", () => {
      if (this.audio) this.audio.playClick();
      this.reset();
    });

    this.initAmbientDots();
    this.loadProgress();
    this.seedBubbles(this.getLevelSettings(1).bubbles);
    this.updateHUD();
    this.showLanding();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  saveProgress() {
    try {
      const payload = {
        unlockedLevel: this.unlockedLevel,
        completedLevels: Array.from(this.completedLevels)
      };
      window.localStorage.setItem("bubbleBurstProgress", JSON.stringify(payload));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  loadProgress() {
    try {
      const raw = window.localStorage.getItem("bubbleBurstProgress");
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.unlockedLevel === "number" && data.unlockedLevel >= 1) {
        this.unlockedLevel = Math.min(5, Math.floor(data.unlockedLevel));
      }
      if (Array.isArray(data.completedLevels)) {
        this.completedLevels = new Set(
          data.completedLevels.filter((n) => typeof n === "number" && n >= 1 && n <= 5)
        );
      }
    } catch (_) {
      // Ignore malformed or inaccessible storage
    }
  }

  initAmbientDots() {
    this.ambientDots = [];
    const count = 28;
    for (let i = 0; i < count; i += 1) {
      this.ambientDots.push({
        x: Math.random(),
        y: Math.random(),
        radius: this.randomBetween(1.5, 4),
        speed: this.randomBetween(0.008, 0.025),
        alpha: this.randomBetween(0.12, 0.35),
        hue: Math.random() > 0.5 ? "34, 211, 238" : "139, 92, 246"
      });
    }
  }

  getLevelSettings(level) {
    const levels = this.config.levels || [];
    const found = levels.find((item) => item.level === level);
    if (found) {
      return found;
    }
    return {
      level,
      bubbles: Math.min(this.config.maxBubbles, this.config.bubblesPerLevel + (level - 1)),
      speedMultiplier: 1 + (level - 1) * 0.25
    };
  }

  startGame(levelNumber = 1) {
    const safeLevel = Math.max(1, Math.min(levelNumber, this.unlockedLevel));
    this.started = true;
    this.bubbles = [];
    this.particles = [];
    this.rings = [];
    this.feedbackMessages = [];
    this.score = 0;
    this.popped = 0;
    this.level = safeLevel;
    this.lives = this.config.initialLives;
    this.levelSequence = [];
    this.sequenceIndex = 0;
    this.targetNumber = 1;
    this.spawnTimer = 0;
    const levelSettings = this.getLevelSettings(safeLevel);
    this.levelSequence = Array.isArray(levelSettings.sequence)
      ? levelSettings.sequence.slice()
      : [];
    this.sequenceIndex = 0;
    this.seedBubbles(levelSettings.bubbles, this.levelSequence);
    this.syncTargetNumber();
    this.updateHUD();
    this.ui.landingOverlay.classList.add("hidden");
    this.ui.levelSelectOverlay.classList.add("hidden");
    this.ui.gameoverOverlay.classList.add("hidden");
    this.ui.victoryOverlay.classList.add("hidden");
    this.ui.toggleBtn.disabled = false;
    this.setRunning(true);
  }

  showLevelSelect() {
    this.started = false;
    this.running = false;
    this.renderLevelSelect();
    this.ui.landingOverlay.classList.add("hidden");
    this.ui.pauseOverlay.classList.add("hidden");
    this.ui.gameoverOverlay.classList.add("hidden");
    this.ui.victoryOverlay.classList.add("hidden");
    this.ui.levelSelectOverlay.classList.remove("hidden");
    this.ui.toggleBtn.textContent = "Pause";
    this.ui.toggleBtn.disabled = true;
  }

  renderLevelSelect() {
    const grid = this.ui.levelGrid;
    grid.innerHTML = "";
    const levels = (this.config.levels || []).slice(0, 5);
    for (const item of levels) {
      const isCompleted = this.completedLevels.has(item.level);
      const isUnlocked = item.level <= this.unlockedLevel;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-card";
      if (isCompleted) {
        btn.classList.add("completed");
      } else if (!isUnlocked) {
        btn.classList.add("locked");
      }
      btn.disabled = !isUnlocked;

      const statusText = isCompleted ? "Done" : isUnlocked ? "Play" : "Locked";
      btn.innerHTML = `<span class="level-num">${item.level}</span><span class="level-status">${statusText}</span>`;

      if (isUnlocked) {
        btn.addEventListener("click", () => this.startGame(item.level));
      }
      grid.appendChild(btn);
    }
  }

  showLanding() {
    this.started = false;
    this.running = false;
    this.ui.landingOverlay.classList.remove("hidden");
    this.ui.levelSelectOverlay.classList.add("hidden");
    this.ui.pauseOverlay.classList.add("hidden");
    this.ui.gameoverOverlay.classList.add("hidden");
    this.ui.victoryOverlay.classList.add("hidden");
    this.ui.toggleBtn.textContent = "Pause";
    this.ui.toggleBtn.disabled = true;
  }

  triggerVictory() {
    this.started = false;
    this.running = false;
    this.ui.victoryScore.textContent = String(this.score);
    this.ui.victoryPopped.textContent = String(this.popped);
    if (this.ui.victoryCompleted) {
      this.ui.victoryCompleted.textContent = String(this.completedLevels.size);
    }
    this.ui.victoryOverlay.classList.remove("hidden");
    this.ui.pauseOverlay.classList.add("hidden");
    this.ui.gameoverOverlay.classList.add("hidden");
    this.ui.toggleBtn.textContent = "Pause";
    this.ui.toggleBtn.disabled = true;
  }

  triggerGameOver() {
    this.started = false;
    this.running = false;
    this.ui.finalScore.textContent = String(this.score);
    this.ui.finalLevel.textContent = String(this.level);
    if (this.ui.finalCompleted) {
      this.ui.finalCompleted.textContent = String(this.completedLevels.size);
    }
    this.ui.gameoverOverlay.classList.remove("hidden");
    this.ui.pauseOverlay.classList.add("hidden");
    this.ui.toggleBtn.textContent = "Pause";
    this.ui.toggleBtn.disabled = true;
  }

  handleResize() {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    for (const bubble of this.bubbles) {
      bubble.clampToCanvas(this.width, this.height);
    }
  }

  seedBubbles(count, sequence = null) {
    if (Array.isArray(sequence) && sequence.length > 0) {
      for (const value of sequence) {
        this.spawnBubble(true, value);
      }
      return;
    }
    for (let i = 1; i <= count; i += 1) {
      this.spawnBubble(true, i);
    }
  }

  spawnBubble(randomY = false, forcedValue = null) {
    if (this.bubbles.length >= this.config.maxBubbles) {
      return;
    }

    const radius = this.randomBetween(this.config.minRadius, this.config.maxRadius);
    const x = this.randomBetween(radius, Math.max(radius, this.width - radius));
    const y = randomY
      ? this.randomBetween(radius, Math.max(radius, this.height - radius))
      : Math.max(radius, this.height - radius);
    const levelSettings = this.getLevelSettings(this.level);
    const speedBoost = levelSettings.speedMultiplier;
    const speed = this.randomBetween(this.config.minSpeed, this.config.maxSpeed) * speedBoost;
    const color = this.config.palette[Math.floor(Math.random() * this.config.palette.length)];

    const value = forcedValue !== null ? forcedValue : Math.floor(this.randomBetween(1, 10));
    const vx = this.randomBetween(-20, 20) * speedBoost;
    const vy = -speed;
    const driftFrequency = this.randomBetween(1.1, 2.4) * Math.min(1.8, 1 + (this.level - 1) * 0.12);
    const driftAmplitude = this.randomBetween(8, 24) * Math.min(1.6, 1 + (this.level - 1) * 0.1);

    this.bubbles.push(
      new window.Bubble({
        x,
        y,
        radius,
        vx,
        vy,
        speed,
        driftPhase: Math.random() * Math.PI * 2,
        driftFrequency,
        driftAmplitude,
        color,
        value
      })
    );
  }

  getCanvasCoordinates(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? this.width / rect.width : 1;
    const scaleY = rect.height > 0 ? this.height / rect.height : 1;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  handlePointerDown(event) {
    if (!this.running) {
      return;
    }

    // Ignore duplicate pointer events triggered right after a touch event
    if (event.pointerType === "mouse" && performance.now() - this.lastTouchTime < 350) {
      return;
    }
    if (event.pointerType === "touch") {
      this.lastTouchTime = performance.now();
    }

    const pos = this.getCanvasCoordinates(event.clientX, event.clientY);
    this.tryPopAt(pos.x, pos.y);
  }

  handleTouchStart(event) {
    if (!this.running) {
      return;
    }
    event.preventDefault();
    this.lastTouchTime = performance.now();

    for (const touch of event.changedTouches) {
      const pos = this.getCanvasCoordinates(touch.clientX, touch.clientY);
      this.tryPopAt(pos.x, pos.y);
    }
  }

  syncTargetNumber() {
    if (this.levelSequence.length > 0 && this.sequenceIndex < this.levelSequence.length) {
      this.targetNumber = this.levelSequence[this.sequenceIndex];
      return;
    }
    if (this.bubbles.length === 0) {
      this.targetNumber = 0;
      return;
    }
    this.targetNumber = this.bubbles[0].value;
  }

  tryPopAt(x, y) {
    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = this.bubbles[i];
      if (bubble.containsPoint(x, y)) {
        if (bubble.value === this.targetNumber) {
          this.popBubble(i);
        } else {
          if (this.audio) this.audio.playWrong();
          this.lives = Math.max(0, this.lives - 1);
          bubble.errorFlash = 0.55;
          this.spawnFeedback(
            bubble.x,
            bubble.y - bubble.radius - 10,
            `-1 Life! Tap #${this.targetNumber}`,
            "#f87171"
          );
          this.updateHUD();
          if (this.lives === 0) {
            this.triggerGameOver();
          }
        }
        break;
      }
    }
  }

  spawnFeedback(x, y, text, color) {
    this.feedbackMessages.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9
    });
  }

  popBubble(index) {
    const [bubble] = this.bubbles.splice(index, 1);
    if (this.audio) this.audio.playPop();
    this.score += this.config.pointsPerBubble;
    this.popped += 1;
    this.sequenceIndex += 1;

    this.spawnBurst(bubble.x, bubble.y, bubble.color, bubble.radius);
    this.rings.push({
      x: bubble.x,
      y: bubble.y,
      radius: bubble.radius,
      maxRadius: bubble.radius * 2.1,
      color: bubble.color,
      life: 0.35,
      maxLife: 0.35
    });
    this.spawnFeedback(bubble.x, bubble.y - bubble.radius - 8, `+${this.config.pointsPerBubble}`, "#22d3ee");

    if (this.bubbles.length === 0) {
      if (this.audio) this.audio.playLevelComplete();
      this.score += this.config.levelBonusPoints;
      this.completedLevels.add(this.level);
      const maxLevel = Math.min(5, (this.config.levels || []).length || 5);
      if (this.level < maxLevel && this.level + 1 > this.unlockedLevel) {
        this.unlockedLevel = this.level + 1;
      }
      this.saveProgress();
      if (this.level >= maxLevel) {
        this.updateHUD();
        this.triggerVictory();
        return;
      }
      this.level += 1;
      const nextSettings = this.getLevelSettings(this.level);
      this.levelSequence = Array.isArray(nextSettings.sequence)
        ? nextSettings.sequence.slice()
        : [];
      this.sequenceIndex = 0;
      this.seedBubbles(nextSettings.bubbles, this.levelSequence);
      this.spawnFeedback(
        this.width * 0.5,
        this.height * 0.45,
        `Level ${this.level} Unlocked! +${this.config.levelBonusPoints} Bonus`,
        "#c4b5fd"
      );
    }

    this.syncTargetNumber();
    this.updateHUD();
  }

  spawnBurst(x, y, color, radius) {
    const count = 10;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = this.randomBetween(50, 150);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: this.randomBetween(2, Math.max(3, radius * 0.14)),
        life: 0.45,
        maxLife: 0.45,
        color
      });
    }
  }

  togglePause() {
    if (!this.started) {
      return;
    }
    this.setRunning(!this.running);
  }

  setRunning(nextRunning) {
    if (!this.started) {
      return;
    }
    this.running = nextRunning;
    this.ui.toggleBtn.textContent = this.running ? "Pause" : "Resume";
    this.ui.pauseOverlay.classList.toggle("hidden", this.running);
    if (this.running) {
      this.lastTime = performance.now();
    }
  }

  reset() {
    this.startGame();
  }

  updateHUD() {
    if (this.ui.target) {
      this.ui.target.textContent = String(this.targetNumber);
    }
    if (this.ui.lives) {
      const hearts = "\u2665".repeat(this.lives);
      this.ui.lives.textContent = this.lives > 0 ? hearts : "0";
      this.ui.lives.setAttribute("aria-label", `${this.lives} lives remaining`);
    }
    this.ui.score.textContent = String(this.score);
    this.ui.level.textContent = String(this.level);
    this.ui.popped.textContent = String(this.popped);
  }

  update(dt) {
    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = this.bubbles[i];
      bubble.update(dt, this.width, this.height);
      if (bubble.errorFlash > 0) {
        bubble.errorFlash = Math.max(0, bubble.errorFlash - dt);
      }
    }

    // Resolve circular bubble-to-bubble collisions
    for (let i = 0; i < this.bubbles.length; i += 1) {
      for (let j = i + 1; j < this.bubbles.length; j += 1) {
        const a = this.bubbles[i];
        const b = this.bubbles[j];
        if (window.Bubble.resolveCollision(a, b)) {
          a.clampToCanvas(this.width, this.height);
          b.clampToCanvas(this.width, this.height);
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.feedbackMessages.length - 1; i >= 0; i -= 1) {
      const msg = this.feedbackMessages[i];
      msg.life -= dt;
      msg.y -= 36 * dt;
      if (msg.life <= 0) {
        this.feedbackMessages.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.life -= dt;
      const progress = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = r.maxRadius * (0.45 + 0.55 * progress);
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  renderBackground(ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, "#0d1b3d");
    bg.addColorStop(0.55, "#08122b");
    bg.addColorStop(1, "#050a1a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    const pulse = Math.sin(this.sceneTime * 0.6) * 18;
    const purpleGlow = ctx.createRadialGradient(
      this.width * 0.22 + pulse,
      this.height * 0.2,
      10,
      this.width * 0.22 + pulse,
      this.height * 0.2,
      Math.max(this.width, this.height) * 0.55
    );
    purpleGlow.addColorStop(0, "rgba(139, 92, 246, 0.22)");
    purpleGlow.addColorStop(1, "rgba(139, 92, 246, 0)");
    ctx.fillStyle = purpleGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    const cyanGlow = ctx.createRadialGradient(
      this.width * 0.78 - pulse,
      this.height * 0.75,
      10,
      this.width * 0.78 - pulse,
      this.height * 0.75,
      Math.max(this.width, this.height) * 0.5
    );
    cyanGlow.addColorStop(0, "rgba(34, 211, 238, 0.16)");
    cyanGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    for (const dot of this.ambientDots) {
      const px = dot.x * this.width;
      const py = dot.y * this.height;
      ctx.beginPath();
      ctx.arc(px, py, dot.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${dot.hue}, ${dot.alpha})`;
      ctx.fill();
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.renderBackground(ctx);

    for (const bubble of this.bubbles) {
      bubble.draw(ctx, bubble.value === this.targetNumber);
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = r.color;
      ctx.stroke();
      ctx.restore();
    }

    for (const msg of this.feedbackMessages) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, msg.life / msg.maxLife);
      ctx.font = '700 16px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = msg.color;
      ctx.fillText(msg.text, msg.x, msg.y);
      ctx.restore();
    }
  }

  loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.sceneTime += dt;

    for (const dot of this.ambientDots) {
      dot.y -= dot.speed * dt;
      if (dot.y < -0.02) {
        dot.y = 1.02;
        dot.x = Math.random();
      }
    }

    if (this.running) {
      this.update(dt);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  }

  randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }
}

window.BubbleBurstGame = BubbleBurstGame;
