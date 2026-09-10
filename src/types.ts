export type ColorIndex = 0 | 1 | 2 | 3;

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAMEOVER = 'GAMEOVER',
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  alpha: number;
  life: number;
  gravity?: number;
}

export interface GameObject {
  x: number;
  y: number;
  draw: (ctx: CanvasRenderingContext2D, cameraY: number) => void;
  update?: () => void;
}

export interface IObstacle extends GameObject {
  y: number;
  checkCollision: (player: IPlayer) => boolean;
}

export interface IStar extends GameObject {
  y: number;
  size: number;
  collected: boolean;
  checkCollision: (player: IPlayer) => boolean;
}

export interface IColorSwitcher extends GameObject {
  y: number;
  radius: number;
  collected: boolean;
  checkCollision: (player: IPlayer) => boolean;
}

export interface IPlayer {
  x: number;
  y: number;
  radius: number;
  colorIndex: ColorIndex;
  vy: number;
  gravity: number;
  jumpStrength: number;
  reset: () => void;
  jump: () => void;
  update: () => void;
  draw: (ctx: CanvasRenderingContext2D, cameraY: number) => void;
}
