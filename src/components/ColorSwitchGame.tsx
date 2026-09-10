import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Sparkles,
  Info,
  X,
} from 'lucide-react';
import { GameEngine } from '../game/engine';
import { GameState, type ColorIndex } from '../types';
import { sound } from '../audio';
import { COLORS, COLOR_NAMES, CANVAS_WIDTH, CANVAS_HEIGHT } from '../game/constants';

export const ColorSwitchGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [playerColor, setPlayerColor] = useState<ColorIndex>(0);
  const [hasStartedJump, setHasStartedJump] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);

  // Initialize GameEngine
  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new GameEngine(canvasRef.current);
    engineRef.current = engine;

    engine.onStateChange = (state) => {
      setGameState(state);
    };

    engine.onScoreChange = (curScore, bestScore) => {
      setScore(curScore);
      setHighScore(bestScore);
    };

    engine.onPlayerColorChange = (colIdx) => {
      setPlayerColor(colIdx);
    };

    engine.onStartedJumpChange = (hasStarted) => {
      setHasStartedJump(hasStarted);
    };

    // Sync initial states
    setHighScore(engine.highScore);
    setPlayerColor(engine.player.colorIndex);
    setHasStartedJump(engine.hasStartedJump);

    engine.start();

    // Keyboard events
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        engine.handleInput();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (engine.state === GameState.PLAYING || engine.state === GameState.PAUSED) {
          e.preventDefault();
          engine.togglePause();
        }
      } else if (e.code === 'KeyR') {
        engine.restart();
      } else if (e.code === 'KeyM') {
        const nextMute = !sound.toggleMute();
        setIsMuted(!nextMute);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      engine.stop();
    };
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    // Only handle if clicking canvas area and not a UI button
    if (e.target === canvasRef.current) {
      e.preventDefault();
      engineRef.current?.handleInput();
    }
  }, []);

  const handleToggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const enabled = sound.toggleMute();
    setIsMuted(!enabled);
  };

  const handleTogglePause = (e: React.MouseEvent) => {
    e.stopPropagation();
    engineRef.current?.togglePause();
  };

  const handleRestart = (e: React.MouseEvent) => {
    e.stopPropagation();
    engineRef.current?.restart();
  };

  const currentColorHex = COLORS[playerColor];
  const isNewRecord = score > 0 && score === highScore;

  return (
    <div
      id="game-viewport"
      className="relative flex flex-col items-center justify-center min-h-screen bg-[#101318] text-white p-2 sm:p-4 select-none touch-none overflow-hidden"
    >
      {/* Game Outer Shell */}
      <div
        id="game-container"
        className="relative w-full max-w-[440px] aspect-[400/650] max-h-[85vh] bg-[#1e272e] rounded-2xl shadow-2xl shadow-black/80 overflow-hidden border border-white/10 flex flex-col items-center justify-center"
      >
        {/* Canvas Layer */}
        <canvas
          id="gameCanvas"
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          className="w-full h-full block cursor-pointer"
        />

        {/* Top Control Bar HUD */}
        <div
          id="hud-top-bar"
          className="absolute top-0 left-0 right-0 p-3.5 flex items-center justify-between z-20 pointer-events-none"
        >
          {/* Active Player Color Indicator & High Score */}
          <div className="flex items-center gap-2">
            {gameState === GameState.PLAYING && (
              <div
                id="hud-color-pill"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs font-semibold"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block shadow-sm"
                  style={{
                    backgroundColor: currentColorHex,
                    boxShadow: `0 0 8px ${currentColorHex}`,
                  }}
                />
                <span className="text-white/80">{COLOR_NAMES[playerColor]}</span>
              </div>
            )}

            <div
              id="hud-high-score"
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs text-amber-300 font-medium"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>{highScore}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              id="btn-toggle-info"
              onClick={() => setShowHowToPlay(true)}
              aria-label="遊戲規則"
              className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 active:scale-95 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all"
            >
              <Info className="w-4 h-4" />
            </button>

            <button
              id="btn-toggle-sound"
              onClick={handleToggleSound}
              aria-label={isMuted ? '開啟音效' : '靜音'}
              className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 active:scale-95 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </button>

            {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
              <button
                id="btn-toggle-pause"
                onClick={handleTogglePause}
                aria-label={gameState === GameState.PAUSED ? '繼續' : '暫停'}
                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 active:scale-95 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all"
              >
                {gameState === GameState.PAUSED ? (
                  <Play className="w-4 h-4 text-cyan-400" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              id="btn-restart-action"
              onClick={handleRestart}
              aria-label="重新開始"
              className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 active:scale-95 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-all"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* OVERLAY: MENU STATE */}
        {gameState === GameState.MENU && (
          <div
            id="overlay-menu"
            onClick={() => engineRef.current?.handleInput()}
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-between p-6 z-10 cursor-pointer"
          >
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              {/* Animated Glowing Title */}
              <div className="flex items-center gap-1.5 text-3xl sm:text-4xl font-black tracking-wider uppercase mb-1">
                <span className="text-[#ff007f] drop-shadow-[0_0_12px_#ff007f]">COLOR</span>
                <span className="text-[#00f0ff] drop-shadow-[0_0_12px_#00f0ff]">SWITCH</span>
              </div>
              <p className="text-sm font-semibold tracking-widest text-[#ffe600] uppercase mb-8">
                色彩大作戰
              </p>

              {/* Pulsing Play Orb */}
              <div
                id="btn-start-game"
                className="relative w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-transform hover:scale-105 active:scale-95 group shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #ff007f, #9d00ff)',
                  boxShadow: '0 0 25px rgba(255, 0, 127, 0.4)',
                }}
              >
                <div className="w-16 h-16 rounded-full bg-[#1e272e] flex items-center justify-center">
                  <Play className="w-8 h-8 text-white translate-x-0.5" />
                </div>
              </div>

              <div className="text-base font-bold text-white tracking-wide animate-pulse mb-2">
                點擊螢幕或按【空白鍵】開始
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-white/70">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>歷史最佳紀錄：{highScore} 分</span>
              </div>
            </div>

            <div className="text-center text-xs text-white/40 pb-2">
              穿透同色邊界 • 收集星星與變色球
            </div>
          </div>
        )}

        {/* OVERLAY: PAUSED STATE */}
        {gameState === GameState.PAUSED && (
          <div
            id="overlay-paused"
            className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-30"
          >
            <div className="w-full max-w-xs text-center flex flex-col items-center">
              <h2 className="text-2xl font-bold text-white mb-2 tracking-wide">遊戲暫停</h2>
              <p className="text-sm text-white/60 mb-6">當前得分：{score} 分</p>

              <div className="flex flex-col gap-3 w-full">
                <button
                  id="btn-resume-game"
                  onClick={handleTogglePause}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#00f0ff] to-[#00b4d8] text-black font-bold text-sm tracking-wide shadow-lg shadow-cyan-500/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" />
                  繼續遊玩
                </button>

                <button
                  id="btn-restart-from-pause"
                  onClick={handleRestart}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm tracking-wide active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  重新開始
                </button>
              </div>
            </div>
          </div>
        )}

        {/* OVERLAY: GAMEOVER STATE */}
        {gameState === GameState.GAMEOVER && (
          <div
            id="overlay-gameover"
            onClick={() => engineRef.current?.handleInput()}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-30 cursor-pointer animate-fade-in"
          >
            <div
              className="w-full max-w-xs text-center flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-bold tracking-widest text-[#ff007f] uppercase mb-1">
                GAME OVER
              </div>
              <h2 className="text-3xl font-extrabold text-white mb-4 tracking-tight">遊戲結束</h2>

              {isNewRecord && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold mb-4 animate-bounce">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>突破個人最佳紀錄！</span>
                </div>
              )}

              {/* Score Box */}
              <div className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 mb-6 backdrop-blur-sm flex justify-around">
                <div>
                  <div className="text-xs text-white/50 mb-1">本次得分</div>
                  <div className="text-3xl font-black text-cyan-400">{score}</div>
                </div>
                <div className="w-px bg-white/10" />
                <div>
                  <div className="text-xs text-white/50 mb-1">歷史最高</div>
                  <div className="text-3xl font-black text-amber-400">{highScore}</div>
                </div>
              </div>

              {/* Restart Button */}
              <button
                id="btn-play-again"
                onClick={() => engineRef.current?.handleInput()}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#ff007f] to-[#9d00ff] text-white font-bold text-sm tracking-wide shadow-lg shadow-pink-500/30 active:scale-95 transition-all flex items-center justify-center gap-2 mb-3"
              >
                <RotateCcw className="w-4 h-4" />
                點擊畫面重新開始
              </button>
              <div className="text-xs text-white/40">或直接按鍵盤【空白鍵】</div>
            </div>
          </div>
        )}

        {/* HOW TO PLAY MODAL */}
        {showHowToPlay && (
          <div
            id="modal-how-to-play"
            className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-40"
          >
            <div className="w-full max-w-xs bg-[#171e24] border border-white/10 rounded-2xl p-5 relative text-left">
              <button
                id="btn-close-how-to-play"
                onClick={() => setShowHowToPlay(false)}
                className="absolute top-4 right-4 text-white/60 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-400" />
                遊戲玩法說明
              </h3>

              <div className="space-y-3 text-xs text-white/80 leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    <strong>跳躍控制</strong>：點擊螢幕、按鍵盤<strong>【空白鍵】</strong>
                    使球克服重力向上跳躍。
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-pink-500/20 text-pink-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    <strong>顏色匹配</strong>：球<strong>只能穿透與自己相同顏色</strong>
                    的障礙物線段，碰到其他顏色即遊戲結束！
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    <strong>收集星星</strong>：每個障礙物中心有發光星星，收集可獲得 +1 分。
                  </span>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    4
                  </span>
                  <span>
                    <strong>變色球</strong>：吃到彩色多色球後，球會隨機變換為新的顏色！
                  </span>
                </div>
              </div>

              <button
                id="btn-dismiss-how-to-play"
                onClick={() => setShowHowToPlay(false)}
                className="w-full mt-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs tracking-wider"
              >
                我知道了，開始挑戰
              </button>
            </div>
          </div>
        )}

        {/* READY PROMPT: Waiting for first jump */}
        {gameState === GameState.PLAYING && !hasStartedJump && (
          <div
            id="prompt-first-jump"
            className="absolute bottom-28 flex flex-col items-center pointer-events-none z-20 animate-bounce"
          >
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-cyan-400/40 text-xs font-bold text-cyan-300 shadow-lg shadow-cyan-500/25">
              <span>按【空白鍵】或【點擊螢幕】投出第 1 球</span>
            </div>
          </div>
        )}

        {/* Bottom Permanent Hint Banner */}
        <div className="absolute bottom-2.5 left-0 right-0 text-center pointer-events-none z-10">
          <span className="text-[12px] text-white/50 font-medium tracking-wide">
            {gameState === GameState.PLAYING && !hasStartedJump
              ? '🎯 準備就緒：再按一次【空白鍵】或【點擊螢幕】投出第 1 球'
              : '點擊螢幕或按【空白鍵】跳躍'}
          </span>
        </div>
      </div>

      {/* Footer subtle attribution / shortcuts */}
      <div className="mt-3 text-center text-xs text-white/40 hidden sm:flex items-center gap-4">
        <span>空白鍵: 跳躍</span>
        <span>•</span>
        <span>P / Esc: 暫停</span>
        <span>•</span>
        <span>R: 重新開始</span>
        <span>•</span>
        <span>M: 靜音切換</span>
      </div>
    </div>
  );
};
