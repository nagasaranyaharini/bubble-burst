class Bubble {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.radius = options.radius;
    this.speed = options.speed;
    this.driftPhase = options.driftPhase;
    this.driftAmplitude = options.driftAmplitude;
    this.color = options.color;
    this.value = options.value;
  }

  update(dt, canvasWidth) {
    this.y -= this.speed * dt;
    this.driftPhase += dt * 1.8;
    this.x += Math.sin(this.driftPhase) * this.driftAmplitude * dt;
    this.clampToCanvas(canvasWidth);
  }

  clampToCanvas(canvasWidth) {
    const minX = this.radius;
    const maxX = Math.max(this.radius, canvasWidth - this.radius);
    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;
  }

  containsPoint(x, y) {
    const dx = x - this.x;
    const dy = y - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  draw(ctx) {
    ctx.save();

    // Soft outer glow
    ctx.shadowColor = this.color;
    ctx.shadowBlur = Math.max(10, this.radius * 0.45);

    // Main spherical gradient body
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    const gradient = ctx.createRadialGradient(
      this.x - this.radius * 0.32,
      this.y - this.radius * 0.32,
      this.radius * 0.08,
      this.x,
      this.y,
      this.radius
    );
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.92)");
    gradient.addColorStop(0.28, this.color);
    gradient.addColorStop(0.82, this.color);
    gradient.addColorStop(1, "rgba(10, 18, 44, 0.65)");
    ctx.fillStyle = gradient;
    ctx.fill();

    // Crisp rim
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.stroke();

    // Glossy top-left highlight
    ctx.beginPath();
    ctx.ellipse(
      this.x - this.radius * 0.3,
      this.y - this.radius * 0.32,
      this.radius * 0.24,
      this.radius * 0.14,
      -Math.PI / 4,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.fill();

    // Secondary bottom-right sheen
    ctx.beginPath();
    ctx.arc(
      this.x + this.radius * 0.28,
      this.y + this.radius * 0.3,
      this.radius * 0.1,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.fill();

    // Centered number label
    const fontSize = Math.max(13, Math.round(this.radius * 0.62));
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(6, 12, 30, 0.45)";
    ctx.fillText(String(this.value), this.x, this.y + 1.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(this.value), this.x, this.y);

    ctx.restore();
  }
}

window.Bubble = Bubble;
