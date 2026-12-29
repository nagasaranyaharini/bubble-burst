class Bubble {
  constructor(options) {
    this.x = options.x;
    this.y = options.y;
    this.radius = options.radius;
    this.vx = options.vx || 0;
    this.vy = options.vy || -options.speed;
    this.speed = options.speed;
    this.driftPhase = options.driftPhase;
    this.driftFrequency = options.driftFrequency || 1.6;
    this.driftAmplitude = options.driftAmplitude;
    this.color = options.color;
    this.value = options.value;
    this.errorFlash = 0;
  }

  update(dt, canvasWidth, canvasHeight) {
    this.driftPhase += dt * this.driftFrequency;
    const sway = Math.sin(this.driftPhase) * this.driftAmplitude;
    this.x += (this.vx + sway) * dt;
    this.y += this.vy * dt;

    // Left and right wall collisions (accounting for radius)
    if (this.x - this.radius <= 0) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
    } else if (this.x + this.radius >= canvasWidth) {
      this.x = Math.max(this.radius, canvasWidth - this.radius);
      this.vx = -Math.abs(this.vx);
    }

    // Top and bottom wall collisions (accounting for radius)
    if (canvasHeight > 0) {
      if (this.y - this.radius <= 0) {
        this.y = this.radius;
        this.vy = Math.abs(this.vy);
      } else if (this.y + this.radius >= canvasHeight) {
        this.y = Math.max(this.radius, canvasHeight - this.radius);
        this.vy = -Math.abs(this.vy);
      }
    }
  }

  clampToCanvas(canvasWidth, canvasHeight) {
    const minX = this.radius;
    const maxX = Math.max(this.radius, canvasWidth - this.radius);
    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;

    if (canvasHeight > 0) {
      const minY = this.radius;
      const maxY = Math.max(this.radius, canvasHeight - this.radius);
      if (this.y < minY) this.y = minY;
      if (this.y > maxY) this.y = maxY;
    }
  }

  containsPoint(x, y) {
    const dx = x - this.x;
    const dy = y - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  intersects(other) {
    const dx = other.x - this.x;
    const dy = other.y - this.y;
    const minDist = this.radius + other.radius;
    return dx * dx + dy * dy < minDist * minDist;
  }

  static resolveCollision(a, b) {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let dist = Math.hypot(dx, dy);
    const minDist = a.radius + b.radius;

    if (dist >= minDist) {
      return false;
    }

    // Avoid division by zero if two centers coincide
    if (dist === 0) {
      dx = 1;
      dy = 0;
      dist = 1;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = (minDist - dist) * 0.5;

    // Separate overlapping bubbles
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    b.x += nx * overlap;
    b.y += ny * overlap;

    // Exchange velocity along the collision normal
    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velAlongNormal = rvx * nx + rvy * ny;

    if (velAlongNormal < 0) {
      const impulse = velAlongNormal;
      a.vx += impulse * nx;
      a.vy += impulse * ny;
      b.vx -= impulse * nx;
      b.vy -= impulse * ny;
    }

    return true;
  }

  draw(ctx, isTarget = false) {
    ctx.save();

    if (this.errorFlash > 0) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(248, 113, 113, ${Math.min(1, this.errorFlash * 2)})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else if (isTarget) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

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
