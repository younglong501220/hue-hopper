import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  COLORS,
  GRAVITY,
  JUMP_STRENGTH,
  PLAYER_RADIUS,
  SPACING_BETWEEN_OBSTACLES,
} from './constants';
import {
  RingObstacle,
  CrossObstacle,
  DoubleRingObstacle,
  SquareObstacle,
  Star,
  ColorSwitcher,
} from './obstacles';
import { sound } from '../audio';
import { GameState, type ColorIndex, type Particle, type IPlayer } from '../types';

export class GameEngine {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  public state: GameState = GameState.MENU;
  public score: number = 0;
  public highScore: number = 0;
  public cameraY: number = 0;
  public hasStartedJump: boolean = false;
  private hoverTime: number = 0;

  public player: IPlayer;
  public obstacles: (RingObstacle | CrossObstacle | DoubleRingObstacle | SquareObstacle)[] = [];
  public stars: Star[] = [];
  public switchers: ColorSwitcher[] = [];
  public particles: Particle[] = [];

  private nextSpawnY: number = 300;
  private animFrameId: number | null = null;
  private lastTime: number = 0;

  public onStateChange?: (state: GameState) => void;
  public onScoreChange?: (score: number, highScore: number) => void;
  public onPlayerColorChange?: (colorIndex: ColorIndex) => void;
  public onStartedJumpChange?: (hasStarted: boolean) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context not supported');
    }
    this.ctx = context;

    // Load High Score
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cs_highscore');
      if (saved) {
        this.highScore = parseInt(saved, 10) || 0;
      }
    }

    // Initialize Player
    this.player = {
      x: CANVAS_WIDTH / 2,
      y: 520,
      radius: PLAYER_RADIUS,
      colorIndex: 0 as ColorIndex,
      vy: 0,
      gravity: GRAVITY,
      jumpStrength: JUMP_STRENGTH,

      reset: () => {
        this.player.x = CANVAS_WIDTH / 2;
        this.player.y = 520;
        this.player.vy = 0;
        this.player.colorIndex = Math.floor(Math.random() * 4) as ColorIndex;
        this.onPlayerColorChange?.(this.player.colorIndex);
      },

      jump: () => {
        this.player.vy = this.player.jumpStrength;
        sound.jump();
        // Tiny jump burst particle at feet
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            x: this.player.x + (Math.random() - 0.5) * 12,
            y: this.player.y + this.player.radius,
            vx: (Math.random() - 0.5) * 2,
            vy: Math.random() * 2 + 1,
            color: COLORS[this.player.colorIndex],
            radius: Math.random() * 2.5 + 1,
            alpha: 0.8,
            life: 14,
          });
        }
      },

      update: () => {
        this.player.vy += this.player.gravity;
        this.player.y += this.player.vy;
      },

      draw: (ctx: CanvasRenderingContext2D, cameraY: number) => {
        const color = COLORS[this.player.colorIndex];
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y - cameraY, this.player.radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.fill();

        // Inner soft highlight
        ctx.beginPath();
        ctx.arc(
          this.player.x - 2.5,
          this.player.y - cameraY - 2.5,
          this.player.radius * 0.35,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fill();
        ctx.restore();
      },
    };

    this.initGame();
  }

  public initGame() {
    this.score = 0;
    this.cameraY = 0;
    this.obstacles = [];
    this.stars = [];
    this.switchers = [];
    this.particles = [];
    this.hasStartedJump = false;
    this.hoverTime = 0;
    this.player.reset();

    this.nextSpawnY = 300;
    for (let i = 0; i < 4; i++) {
      this.spawnObstaclePattern(this.nextSpawnY);
      this.nextSpawnY -= SPACING_BETWEEN_OBSTACLES;
    }

    this.onScoreChange?.(this.score, this.highScore);
    this.onStartedJumpChange?.(false);
  }

  private getSpeedMultiplier(): number {
    // Graceful speed scaling as score increases
    return Math.min(1.4, 1 + this.score * 0.025);
  }

  public spawnObstaclePattern(y: number) {
    const speedMult = this.getSpeedMultiplier();
    const rand = Math.random();

    // Select obstacle type based on score progression
    if (this.score >= 6 && rand > 0.72) {
      this.obstacles.push(new DoubleRingObstacle(y, speedMult));
    } else if (this.score >= 3 && rand > 0.45) {
      this.obstacles.push(new SquareObstacle(y, speedMult));
    } else if (rand > 0.25) {
      this.obstacles.push(new CrossObstacle(y, speedMult));
    } else {
      this.obstacles.push(new RingObstacle(y, speedMult));
    }

    // Star inside the obstacle
    this.stars.push(new Star(CANVAS_WIDTH / 2, y));

    // Color switcher between obstacles
    this.switchers.push(new ColorSwitcher(CANVAS_WIDTH / 2, y - SPACING_BETWEEN_OBSTACLES / 2));
  }

  public handleInput() {
    sound.init();

    if (this.state === GameState.MENU) {
      // Start the game, but DO NOT jump immediately!
      this.initGame();
      this.setState(GameState.PLAYING);
      // Wait for next key press or click to make the first jump
    } else if (this.state === GameState.PLAYING) {
      if (!this.hasStartedJump) {
        this.hasStartedJump = true;
        this.onStartedJumpChange?.(true);
      }
      this.player.jump();
    } else if (this.state === GameState.GAMEOVER) {
      // Return to ready state, wait for next key press to make first jump
      this.initGame();
      this.setState(GameState.PLAYING);
    }
  }

  public togglePause() {
    if (this.state === GameState.PLAYING) {
      this.setState(GameState.PAUSED);
    } else if (this.state === GameState.PAUSED) {
      this.setState(GameState.PLAYING);
    }
  }

  public restart() {
    sound.init();
    this.initGame();
    this.setState(GameState.PLAYING);
    // Ready state: ball sits at starting line, waiting for first jump
  }

  public setState(newState: GameState) {
    this.state = newState;
    this.onStateChange?.(newState);
  }

  public gameOver() {
    sound.gameOver();
    this.createExplosion(this.player.x, this.player.y, COLORS[this.player.colorIndex], 45);
    this.setState(GameState.GAMEOVER);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      if (typeof window !== 'undefined') {
        localStorage.setItem('cs_highscore', this.highScore.toString());
      }
    }
    this.onScoreChange?.(this.score, this.highScore);
  }

  public createExplosion(x: number, y: number, color: string, count: number = 35) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6.5 + 1.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        radius: Math.random() * 4 + 2,
        alpha: 1,
        life: Math.random() * 25 + 20,
        gravity: 0.12,
      });
    }
  }

  public createStarSparkles(x: number, y: number) {
    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4.5 + 1.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: Math.random() > 0.4 ? '#ffffff' : '#ffe600',
        radius: Math.random() * 3 + 1.5,
        alpha: 1,
        life: Math.random() * 20 + 15,
      });
    }
  }

  public update() {
    if (this.state === GameState.PLAYING) {
      if (this.hasStartedJump) {
        this.player.update();

        // Smooth camera follow as player moves upwards
        const targetCamY = this.player.y - 360;
        if (targetCamY < this.cameraY) {
          this.cameraY += (targetCamY - this.cameraY) * 0.15;
        }

        // Check fall off bottom of screen
        if (this.player.y - this.cameraY > CANVAS_HEIGHT) {
          this.gameOver();
          return;
        }
      } else {
        // Idle gentle float before the 1st jump
        this.hoverTime += 0.045;
        this.player.y = 520 + Math.sin(this.hoverTime) * 3;
        this.player.vy = 0;
      }

      // Update and check obstacles
      for (const obs of this.obstacles) {
        obs.update?.();
        if (this.hasStartedJump && obs.checkCollision(this.player)) {
          this.gameOver();
          return;
        }
      }

      // Check star pickup
      for (const star of this.stars) {
        star.update();
        if (this.hasStartedJump && star.checkCollision(this.player)) {
          this.score++;
          sound.star();
          this.createStarSparkles(star.x, star.y);
          if (this.score > this.highScore) {
            this.highScore = this.score;
            if (typeof window !== 'undefined') {
              localStorage.setItem('cs_highscore', this.highScore.toString());
            }
          }
          this.onScoreChange?.(this.score, this.highScore);
        }
      }

      // Check color switcher
      for (const sw of this.switchers) {
        sw.update();
        if (this.hasStartedJump && sw.checkCollision(this.player)) {
          sound.switchColor();
          // Pick a different color
          let nextColor: ColorIndex;
          do {
            nextColor = Math.floor(Math.random() * 4) as ColorIndex;
          } while (nextColor === this.player.colorIndex);

          this.player.colorIndex = nextColor;
          this.onPlayerColorChange?.(nextColor);

          // Emit colorful burst
          for (let i = 0; i < 16; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 3.5 + 1;
            this.particles.push({
              x: sw.x,
              y: sw.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              color: COLORS[i % 4],
              radius: Math.random() * 3 + 1.5,
              alpha: 1,
              life: 18,
            });
          }
        }
      }

      // Dynamically spawn new obstacle patterns ahead
      if (this.player.y < this.nextSpawnY + 700) {
        this.spawnObstaclePattern(this.nextSpawnY);
        this.nextSpawnY -= SPACING_BETWEEN_OBSTACLES;
      }

      // Prune far behind objects below camera
      this.obstacles = this.obstacles.filter((o) => o.y < this.cameraY + 800);
      this.stars = this.stars.filter((s) => s.y < this.cameraY + 800);
      this.switchers = this.switchers.filter((s) => s.y < this.cameraY + 800);
    } else if (this.state === GameState.MENU || this.state === GameState.GAMEOVER) {
      // Gentle idle animation for obstacles and switchers in background
      for (const obs of this.obstacles) {
        obs.update?.();
      }
      for (const star of this.stars) {
        star.update();
      }
      for (const sw of this.switchers) {
        sw.update();
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.gravity) {
        p.vy += p.gravity;
      }
      p.alpha -= 1 / p.life;
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  public draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw background subtle grid dots / ambient stars
    this.drawBackgroundGrid(ctx);

    // Draw obstacles, stars, switchers
    for (const obs of this.obstacles) obs.draw(ctx, this.cameraY);
    for (const star of this.stars) star.draw(ctx, this.cameraY);
    for (const sw of this.switchers) sw.draw(ctx, this.cameraY);

    // Draw particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y - this.cameraY, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Draw player
    if (this.state !== GameState.GAMEOVER) {
      this.player.draw(ctx, this.cameraY);

      // If waiting for the first jump, draw a gentle glowing pulsating target ring around the player
      if (this.state === GameState.PLAYING && !this.hasStartedJump) {
        ctx.save();
        const pulse = (Math.sin(this.hoverTime * 2) + 1) / 2;
        const ringRadius = this.player.radius + 8 + pulse * 6;
        ctx.strokeStyle = COLORS[this.player.colorIndex];
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.4 + pulse * 0.4;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y - this.cameraY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Small upward arrow above the player
        const arrowY = this.player.y - this.cameraY - ringRadius - 14 - pulse * 4;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.7 + pulse * 0.3;
        ctx.beginPath();
        ctx.moveTo(this.player.x, arrowY - 6);
        ctx.lineTo(this.player.x - 6, arrowY + 4);
        ctx.lineTo(this.player.x + 6, arrowY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // In-game score indicator on canvas (top left)
    if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.4)';
      ctx.shadowBlur = 8;
      ctx.fillText(`${this.score}`, 28, 56);
      ctx.restore();
    }
  }

  private drawBackgroundGrid(ctx: CanvasRenderingContext2D) {
    // Subtle animated / static background depth
    ctx.save();
    ctx.fillStyle = '#1e272e';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle ambient vertical glow streak
    const grad = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.01)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.01)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.restore();
  }

  public start() {
    const loop = (time: number) => {
      this.update();
      this.draw();
      this.lastTime = time;
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  public stop() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }
}
