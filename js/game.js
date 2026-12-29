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
    this.ambientDots = [];
    this.sceneTime = 0;
    this.score = 0;
    this.popped = 0;
    this.level = 1;
    this.started = false;
    this.running = false;
    this.lastTime = 0;
    this.spawnTimer = 0;
    this.rafId = null;
    this.resizeObserver = null;

    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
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

    this.ui.playBtn.addEventListener("click", () => this.startGame());
    this.ui.menuBtn.addEventListener("click", () => this.showLanding());
    this.ui.pauseMenuBtn.addEventListener("click", () => this.showLanding());
    this.ui.toggleBtn.addEventListener("click", () => this.togglePause());
    this.ui.resumeBtn.addEventListener("click", () => this.setRunning(true));
    this.ui.resetBtn.addEventListener("click", () => this.reset());

    this.initAmbientDots();
    this.seedBubbles(6);
    this.updateHUD();
    this.showLanding();
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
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

  startGame() {
    this.started = true;
    this.bubbles = [];
    this.particles = [];
    this.score = 0;
    this.popped = 0;
    this.level = 1;
    this.spawnTimer = 0;
    this.seedBubbles(6);
    this.updateHUD();
    this.ui.landingOverlay.classList.add("hidden");
    this.ui.toggleBtn.disabled = false;
    this.setRunning(true);
  }

  showLanding() {
    this.started = false;
    this.running = false;
    this.ui.landingOverlay.classList.remove("hidden");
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
  }

  seedBubbles(count) {
    for (let i = 0; i < count; i += 1) {
      this.spawnBubble(true);
    }
  }

  spawnBubble(randomY = false) {
    if (this.bubbles.length >= this.config.maxBubbles) {
      return;
    }

    const radius = this.randomBetween(this.config.minRadius, this.config.maxRadius);
    const x = this.randomBetween(radius, Math.max(radius, this.width - radius));
    const y = randomY
      ? this.randomBetween(radius, Math.max(radius, this.height - radius))
      : this.height + radius + 4;
    const speedBoost = 1 + (this.level - 1) * 0.12;
    const speed = this.randomBetween(this.config.minSpeed, this.config.maxSpeed) * speedBoost;
    const color = this.config.palette[Math.floor(Math.random() * this.config.palette.length)];

    this.bubbles.push({
      x,
      y,
      radius,
      speed,
      driftPhase: Math.random() * Math.PI * 2,
      driftAmplitude: this.randomBetween(10, 26),
      color
    });
  }

  handlePointerDown(event) {
    if (!this.running) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = this.bubbles[i];
      const dx = x - bubble.x;
      const dy = y - bubble.y;
      if (dx * dx + dy * dy <= bubble.radius * bubble.radius) {
        this.popBubble(i);
        break;
      }
    }
  }

  popBubble(index) {
    const [bubble] = this.bubbles.splice(index, 1);
    const points = Math.max(10, Math.round((this.config.maxRadius - bubble.radius + 15) * 1.2));
    this.score += points;
    this.popped += 1;
    this.level = 1 + Math.floor(this.score / this.config.pointsPerLevel);

    this.spawnBurst(bubble.x, bubble.y, bubble.color, bubble.radius);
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
    this.ui.score.textContent = String(this.score);
    this.ui.level.textContent = String(this.level);
    this.ui.popped.textContent = String(this.popped);
  }

  update(dt) {
    this.spawnTimer += dt * 1000;
    const interval = Math.max(320, this.config.spawnIntervalMs - (this.level - 1) * 40);
    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      this.spawnBubble(false);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i -= 1) {
      const bubble = this.bubbles[i];
      bubble.y -= bubble.speed * dt;
      bubble.driftPhase += dt * 1.8;
      bubble.x += Math.sin(bubble.driftPhase) * bubble.driftAmplitude * dt;

      if (bubble.x < bubble.radius) bubble.x = bubble.radius;
      if (bubble.x > this.width - bubble.radius) bubble.x = this.width - bubble.radius;

      if (bubble.y + bubble.radius < -12) {
        this.bubbles.splice(i, 1);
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
      ctx.save();
      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);

      const gradient = ctx.createRadialGradient(
        bubble.x - bubble.radius * 0.35,
        bubble.y - bubble.radius * 0.35,
        bubble.radius * 0.1,
        bubble.x,
        bubble.y,
        bubble.radius
      );
      gradient.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      gradient.addColorStop(0.35, bubble.color);
      gradient.addColorStop(1, "rgba(255, 255, 255, 0.12)");

      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        bubble.x - bubble.radius * 0.32,
        bubble.y - bubble.radius * 0.32,
        bubble.radius * 0.16,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.fill();
      ctx.restore();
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
