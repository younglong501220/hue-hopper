import { COLORS, CANVAS_WIDTH } from './constants';
import type { IObstacle, IPlayer, IStar, IColorSwitcher } from '../types';

export class RingObstacle implements IObstacle {
  public x: number;
  public y: number;
  public radius: number;
  public thickness: number;
  public angle: number;
  public speed: number;

  constructor(y: number, speedMultiplier: number = 1) {
    this.x = CANVAS_WIDTH / 2;
    this.y = y;
    this.radius = 82;
    this.thickness = 18;
    this.angle = Math.random() * Math.PI * 2;
    const dir = Math.random() > 0.5 ? 1 : -1;
    this.speed = dir * (0.02 + Math.random() * 0.012) * speedMultiplier;
  }

  public update() {
    this.angle += this.speed;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    ctx.save();
    ctx.translate(this.x, this.y - cameraY);
    ctx.rotate(this.angle);

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      ctx.lineWidth = this.thickness;
      ctx.strokeStyle = COLORS[i];
      ctx.lineCap = 'butt';
      ctx.stroke();
    }
    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    const dist = Math.hypot(p.x - this.x, p.y - this.y);
    const inner = this.radius - this.thickness / 2 - p.radius;
    const outer = this.radius + this.thickness / 2 + p.radius;

    if (dist >= inner && dist <= outer) {
      let angle = Math.atan2(p.y - this.y, p.x - this.x) - this.angle;
      angle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

      const segmentIndex = Math.floor(angle / (Math.PI / 2)) % 4;
      if (segmentIndex !== p.colorIndex) {
        return true;
      }
    }
    return false;
  }
}

export class DoubleRingObstacle implements IObstacle {
  public x: number;
  public y: number;
  public outerRadius: number;
  public innerRadius: number;
  public thickness: number;
  public outerAngle: number;
  public innerAngle: number;
  public outerSpeed: number;
  public innerSpeed: number;

  constructor(y: number, speedMultiplier: number = 1) {
    this.x = CANVAS_WIDTH / 2;
    this.y = y;
    this.outerRadius = 95;
    this.innerRadius = 65;
    this.thickness = 16;
    this.outerAngle = 0;
    this.innerAngle = Math.PI / 4;
    const dir = Math.random() > 0.5 ? 1 : -1;
    this.outerSpeed = dir * 0.02 * speedMultiplier;
    this.innerSpeed = -dir * 0.024 * speedMultiplier;
  }

  public update() {
    this.outerAngle += this.outerSpeed;
    this.innerAngle += this.innerSpeed;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    ctx.save();
    ctx.translate(this.x, this.y - cameraY);

    // Outer ring
    ctx.save();
    ctx.rotate(this.outerAngle);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, this.outerRadius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      ctx.lineWidth = this.thickness;
      ctx.strokeStyle = COLORS[i];
      ctx.stroke();
    }
    ctx.restore();

    // Inner ring (counter rotating)
    ctx.save();
    ctx.rotate(this.innerAngle);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, this.innerRadius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      ctx.lineWidth = this.thickness;
      ctx.strokeStyle = COLORS[i];
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    const dist = Math.hypot(p.x - this.x, p.y - this.y);

    // Check outer ring
    const outerInner = this.outerRadius - this.thickness / 2 - p.radius;
    const outerOuter = this.outerRadius + this.thickness / 2 + p.radius;
    if (dist >= outerInner && dist <= outerOuter) {
      let angle = Math.atan2(p.y - this.y, p.x - this.x) - this.outerAngle;
      angle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const segmentIndex = Math.floor(angle / (Math.PI / 2)) % 4;
      if (segmentIndex !== p.colorIndex) return true;
    }

    // Check inner ring
    const innerInner = this.innerRadius - this.thickness / 2 - p.radius;
    const innerOuter = this.innerRadius + this.thickness / 2 + p.radius;
    if (dist >= innerInner && dist <= innerOuter) {
      let angle = Math.atan2(p.y - this.y, p.x - this.x) - this.innerAngle;
      angle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const segmentIndex = Math.floor(angle / (Math.PI / 2)) % 4;
      if (segmentIndex !== p.colorIndex) return true;
    }

    return false;
  }
}

export class CrossObstacle implements IObstacle {
  public x: number;
  public y: number;
  public armLength: number;
  public thickness: number;
  public angle: number;
  public speed: number;

  constructor(y: number, speedMultiplier: number = 1) {
    this.x = CANVAS_WIDTH / 2;
    this.y = y;
    this.armLength = 88;
    this.thickness = 16;
    this.angle = Math.random() * Math.PI * 2;
    const dir = Math.random() > 0.5 ? 1 : -1;
    this.speed = dir * (0.022 + Math.random() * 0.008) * speedMultiplier;
  }

  public update() {
    this.angle += this.speed;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    ctx.save();
    ctx.translate(this.x, this.y - cameraY);
    ctx.rotate(this.angle);

    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = COLORS[i];
      ctx.fillRect(-this.thickness / 2, 0, this.thickness, this.armLength);
      ctx.beginPath();
      ctx.arc(0, this.armLength, this.thickness / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    for (let i = 0; i < 4; i++) {
      const armAngle = this.angle + (i * Math.PI) / 2;
      const dx = p.x - this.x;
      const dy = p.y - this.y;
      const rx = dx * Math.cos(-armAngle) - dy * Math.sin(-armAngle);
      const ry = dx * Math.sin(-armAngle) + dy * Math.cos(-armAngle);

      if (
        ry >= -p.radius &&
        ry <= this.armLength + p.radius &&
        Math.abs(rx) <= this.thickness / 2 + p.radius
      ) {
        if (i !== p.colorIndex) return true;
      }
    }
    return false;
  }
}

export class SquareObstacle implements IObstacle {
  public x: number;
  public y: number;
  public size: number;
  public thickness: number;
  public angle: number;
  public speed: number;

  constructor(y: number, speedMultiplier: number = 1) {
    this.x = CANVAS_WIDTH / 2;
    this.y = y;
    this.size = 135;
    this.thickness = 16;
    this.angle = 0;
    const dir = Math.random() > 0.5 ? 1 : -1;
    this.speed = dir * 0.018 * speedMultiplier;
  }

  public update() {
    this.angle += this.speed;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    ctx.save();
    ctx.translate(this.x, this.y - cameraY);
    ctx.rotate(this.angle);

    const half = this.size / 2;
    // 4 edges: Top (0), Right (1), Bottom (2), Left (3)
    // Edge 0: Top
    ctx.fillStyle = COLORS[0];
    ctx.fillRect(-half, -half - this.thickness / 2, this.size, this.thickness);
    // Edge 1: Right
    ctx.fillStyle = COLORS[1];
    ctx.fillRect(half - this.thickness / 2, -half, this.thickness, this.size);
    // Edge 2: Bottom
    ctx.fillStyle = COLORS[2];
    ctx.fillRect(-half, half - this.thickness / 2, this.size, this.thickness);
    // Edge 3: Left
    ctx.fillStyle = COLORS[3];
    ctx.fillRect(-half - this.thickness / 2, -half, this.thickness, this.size);

    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    // Rotate to square coordinate system
    const rx = dx * Math.cos(-this.angle) - dy * Math.sin(-this.angle);
    const ry = dx * Math.sin(-this.angle) + dy * Math.cos(-this.angle);

    const half = this.size / 2;
    const t = this.thickness;
    const pr = p.radius;

    // Edge 0: Top (y around -half)
    if (
      ry >= -half - t / 2 - pr &&
      ry <= -half + t / 2 + pr &&
      rx >= -half - pr &&
      rx <= half + pr
    ) {
      if (p.colorIndex !== 0) return true;
    }

    // Edge 1: Right (x around +half)
    if (
      rx >= half - t / 2 - pr &&
      rx <= half + t / 2 + pr &&
      ry >= -half - pr &&
      ry <= half + pr
    ) {
      if (p.colorIndex !== 1) return true;
    }

    // Edge 2: Bottom (y around +half)
    if (
      ry >= half - t / 2 - pr &&
      ry <= half + t / 2 + pr &&
      rx >= -half - pr &&
      rx <= half + pr
    ) {
      if (p.colorIndex !== 2) return true;
    }

    // Edge 3: Left (x around -half)
    if (
      rx >= -half - t / 2 - pr &&
      rx <= -half + t / 2 + pr &&
      ry >= -half - pr &&
      ry <= half + pr
    ) {
      if (p.colorIndex !== 3) return true;
    }

    return false;
  }
}

export class Star implements IStar {
  public x: number;
  public y: number;
  public size: number;
  public collected: boolean = false;
  private pulse: number = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.size = 13;
  }

  public update() {
    this.pulse += 0.06;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    if (this.collected) return;
    const scale = 1 + Math.sin(this.pulse) * 0.15;
    const curSize = this.size * scale;

    ctx.save();
    ctx.translate(this.x, this.y - cameraY);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 14;

    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const outerAngle = ((18 + i * 72) * Math.PI) / 180;
      const innerAngle = ((54 + i * 72) * Math.PI) / 180;
      if (i === 0) {
        ctx.moveTo(Math.cos(outerAngle) * curSize, -Math.sin(outerAngle) * curSize);
      } else {
        ctx.lineTo(Math.cos(outerAngle) * curSize, -Math.sin(outerAngle) * curSize);
      }
      ctx.lineTo(Math.cos(innerAngle) * (curSize * 0.48), -Math.sin(innerAngle) * (curSize * 0.48));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    if (!this.collected && Math.hypot(p.x - this.x, p.y - this.y) < this.size + p.radius + 2) {
      this.collected = true;
      return true;
    }
    return false;
  }
}

export class ColorSwitcher implements IColorSwitcher {
  public x: number;
  public y: number;
  public radius: number;
  public collected: boolean = false;
  private rotation: number = 0;
  private pulse: number = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.radius = 16;
  }

  public update() {
    this.rotation += 0.035;
    this.pulse += 0.05;
  }

  public draw(ctx: CanvasRenderingContext2D, cameraY: number) {
    if (this.collected) return;
    const scale = 1 + Math.sin(this.pulse) * 0.1;
    const currentRadius = this.radius * scale;

    ctx.save();
    ctx.translate(this.x, this.y - cameraY);
    ctx.rotate(this.rotation);

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, currentRadius, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
      ctx.closePath();
      ctx.fillStyle = COLORS[i];
      ctx.fill();
    }

    // Inner subtle glow center ring
    ctx.beginPath();
    ctx.arc(0, 0, currentRadius * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#1e272e';
    ctx.fill();

    ctx.restore();
  }

  public checkCollision(p: IPlayer): boolean {
    if (!this.collected && Math.hypot(p.x - this.x, p.y - this.y) < this.radius + p.radius + 2) {
      this.collected = true;
      return true;
    }
    return false;
  }
}
