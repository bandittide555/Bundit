/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Heart, Flame, Shield, ArrowLeft, Trophy } from 'lucide-react';
import { PlayerStats } from '../types';
import { sounds } from '../utils/audio';

interface HUDProps {
  stats: PlayerStats;
  isMuted: boolean;
  onToggleMute: () => void;
  onRestart: () => void;
  onExit: () => void;
  isGameOver: boolean;
  isGameVictory?: boolean;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  isMuted,
  onToggleMute,
  onRestart,
  onExit,
  isGameOver,
  isGameVictory = false
}) => {
  // Local state to trace when keys are pressed to light up HUD skills
  const [activeKeys, setActiveKeys] = useState<{ p: boolean; o: boolean }>({ p: false, o: false });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'p') setActiveKeys((prev) => ({ ...prev, p: true }));
      if (k === 'o') setActiveKeys((prev) => ({ ...prev, o: true }));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'p') setActiveKeys((prev) => ({ ...prev, p: false }));
      if (k === 'o') setActiveKeys((prev) => ({ ...prev, o: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleMuteClick = () => {
    onToggleMute();
    sounds.playClick();
  };

  const handleRestartClick = () => {
    sounds.playClick();
    onRestart();
  };

  const handleExitClick = () => {
    sounds.playClick();
    onExit();
  };

  // Percentages for stats
  const hpPercent = Math.max(0, Math.min(100, (stats.hp / stats.maxHp) * 100));
  const manaPercent = Math.max(0, Math.min(100, (stats.mana / stats.maxMana) * 100));

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 select-none font-sans" id="hud-root">
      {/* 1. TOP BAR HUD (Player Stats + Minimap + Menu Controls) */}
      <div className="w-full flex items-start justify-between gap-6">
        {/* Left Side: Geometric Avatar & HP/MP Bars */}
        <div className="flex space-x-6 items-center bg-slate-950/85 border-2 border-slate-700/60 p-4 rounded-2xl shadow-2xl backdrop-blur-md pointer-events-auto">
          {/* Avatar circle from Geometric Balance */}
          <div className="w-20 h-20 bg-slate-900 border-2 border-slate-400 rounded-full flex items-center justify-center shadow-lg cursor-pointer overflow-hidden relative group shrink-0">
            {/* Health damage feedback ping */}
            <div className={`absolute inset-0 rounded-full bg-red-600/30 transition-opacity duration-150 ${stats.isHit ? 'opacity-100 animate-pulse' : 'opacity-0'}`} />
            
            {/* rotate-45 block */}
            <div className="w-12 h-12 bg-blue-400 rounded-sm rotate-45 overflow-hidden flex items-center justify-center shadow-md border border-blue-300">
              {/* rotated back for player sprite face to be upright */}
              <div className="rotate-[-45deg] scale-[1.9] translate-y-1">
                <div 
                  className="w-12 h-12"
                  style={{
                    backgroundImage: 'url("https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png")',
                    backgroundSize: '400% 400%',
                    backgroundPosition: '0% 100%',
                    imageRendering: 'pixelated',
                  }}
                />
              </div>
            </div>
            
            <div className="absolute bottom-0 inset-x-0 bg-black/70 text-[9px] font-bold text-slate-300 py-0.5 text-center tracking-wider">
              KNIGHT
            </div>
          </div>

          {/* HP/MP Bars */}
          <div className="flex flex-col justify-center space-y-2.5">
            {/* HP Bar */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] font-black tracking-widest text-red-400 uppercase leading-none">
                <span className="flex items-center gap-1">
                  <Heart className="w-3 h-3 fill-red-500 text-red-500 animate-pulse" /> 
                  HP {Math.round(stats.hp)}%
                </span>
                <span className="font-mono text-[9px] text-slate-400">{Math.round(stats.hp)}/{stats.maxHp}</span>
              </div>
              <div className="w-64 h-6 bg-slate-800 rounded-full border border-slate-600 overflow-hidden shadow-inner p-0.5">
                <div 
                  className="h-full bg-gradient-to-r from-red-600 to-red-400 border-r border-red-300 rounded-full transition-all duration-150 shadow-[0_0_12px_rgba(239,68,68,0.3)]"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>

            {/* MP Bar */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] font-black tracking-widest text-blue-400 uppercase leading-none">
                <span className="flex items-center gap-1">
                  <Flame className="w-3 h-3 fill-blue-500 text-blue-500" /> 
                  MP {Math.round(stats.mana)}%
                </span>
                <span className="font-mono text-[9px] text-slate-400">{Math.round(stats.mana)}/{stats.maxMana}</span>
              </div>
              <div className="w-56 h-4 bg-slate-800 rounded-full border border-slate-600 overflow-hidden shadow-inner p-0.5">
                <div 
                  className="h-full bg-gradient-to-r from-blue-600 to-blue-400 border-r border-blue-300 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                  style={{ width: `${manaPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Score, Minimap Mockup, and Top Utilities */}
        <div className="flex items-start space-x-4 pointer-events-auto">
          {/* Score, Sound, Exit Layout */}
          <div className="flex flex-col space-y-2 text-right">
            {/* Score Badge */}
            <div className="flex items-center gap-3 bg-slate-950/85 border-2 border-slate-700/60 px-4 py-2.5 rounded-xl shadow-xl backdrop-blur-md">
              <Trophy className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
              <div className="text-left">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">SCORE</div>
                <div className="text-lg font-black text-amber-300 leading-none mt-1 font-mono">{stats.score}</div>
              </div>
            </div>

            {/* Utilities Buttons bar */}
            <div className="flex justify-end gap-2">
              <button
                onClick={handleMuteClick}
                className="p-3 bg-slate-950/85 border-2 border-slate-700/60 rounded-xl hover:bg-slate-900 hover:border-slate-500 transition-colors text-slate-300 hover:text-white shadow-lg backdrop-blur-md cursor-pointer"
                title={isMuted ? "Unmute Sound" : "Mute Sound"}
                id="hud-mute-btn"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>

              <button
                onClick={handleExitClick}
                className="p-3 bg-slate-950/85 border-2 border-slate-700/60 rounded-xl hover:bg-slate-900 hover:border-slate-500 transition-colors text-slate-300 hover:text-white shadow-lg backdrop-blur-md cursor-pointer"
                title="Return to Menu"
                id="hud-exit-btn"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Minimap Mockup from Geometric Balance */}
          <div className="w-40 h-40 bg-slate-900/85 border-2 border-slate-400 rounded-xl overflow-hidden shadow-xl p-2 flex flex-col justify-between">
            <div className="w-full h-[104px] bg-emerald-950/30 relative rounded-lg border border-slate-800 overflow-hidden">
              {/* Dynamic representations of entities */}
              {/* Center point: Player */}
              <div className="absolute top-1/2 left-1/2 w-2.5 h-2.5 bg-blue-400 rounded-full ring-4 ring-blue-400/20 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
              
              {/* Red points for surrounding slime threats */}
              <div className="absolute top-1/4 right-1/3 w-2 h-2 bg-red-500 rounded-sm shadow-[0_0_6px_rgba(239,68,68,0.8)] animate-pulse" />
              <div className="absolute bottom-1/3 left-1/4 w-2 h-2 bg-red-500 rounded-sm shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
              <div className="absolute bottom-1/4 right-1/4 w-1.5 h-1.5 bg-yellow-400 rounded-full" />
              
              {/* Map grid aesthetic lines */}
              <div className="absolute inset-0 opacity-10 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:10px_10px]" />
            </div>
            <div className="text-[9px] font-mono font-bold text-slate-400 tracking-wider text-center border-t border-slate-800 pt-1">
              ARENA RADAR
            </div>
          </div>
        </div>
      </div>

      {/* 2. BOTTOM BAR HUD (Hotkeys and Skills from Geometric Balance Layout) */}
      <div className="flex flex-col items-center space-y-4">
        {/* Input Tooltip */}
        <div className="bg-black/80 px-6 py-2 rounded-lg border border-white/10 text-slate-300 text-xs italic tracking-wide pointer-events-auto">
          Use <strong className="text-white">WASD</strong> to move &middot; <strong className="text-orange-400">P</strong> to Attack &middot; <strong className="text-purple-400">O</strong> to Dance
        </div>

        {/* Dynamic geometric hotkeys and skill indicators */}
        <div className="flex space-x-4 pointer-events-auto items-center bg-slate-950/85 border-2 border-slate-700/60 p-3 rounded-2xl shadow-2xl backdrop-blur-md">
          {/* Attack action */}
          <div className="group relative">
             <div className={`w-16 h-16 border-2 rounded-lg flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all ${
               activeKeys.p 
                 ? 'bg-orange-500 border-orange-400 text-white scale-95 shadow-[0_0_15px_rgba(249,115,22,0.6)]'
                 : 'bg-slate-900 border-orange-500/50 text-orange-400 hover:bg-slate-800'
             }`}>
               <span className="text-2xl font-black">P</span>
               <span className="text-[9px] font-mono uppercase opacity-80 font-bold">Attack</span>
             </div>
             <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 px-2 py-1 text-[10px] rounded border border-white/10 opacity-0 group-hover:opacity-100 uppercase whitespace-nowrap tracking-widest font-bold">Punch Slime</div>
          </div>

          {/* Dance action */}
          <div className="group relative">
             <div className={`w-16 h-16 border-2 rounded-lg flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all ${
               stats.mana < 15 ? 'bg-slate-900/40 border-slate-950 text-slate-600 cursor-not-allowed opacity-50' :
               activeKeys.o 
                 ? 'bg-purple-500 border-purple-400 text-white scale-95 shadow-[0_0_15px_rgba(168,85,247,0.6)]'
                 : 'bg-slate-900 border-purple-500/50 text-purple-400 hover:bg-slate-800'
             }`}>
               <span className="text-2xl font-black">O</span>
               <span className="text-[9px] font-mono uppercase opacity-80 font-bold">15 MP</span>
             </div>
             <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 px-2 py-1 text-[10px] rounded border border-white/10 opacity-0 group-hover:opacity-100 uppercase whitespace-nowrap tracking-widest font-bold">Healing Dance</div>
          </div>

          {/* Dividing Bar */}
          <div className="w-1 bg-white/15 h-16 rounded-full" />

          {/* Locked / Upcoming Slot 1 */}
          <div className="w-16 h-16 bg-slate-900/50 border-2 border-white/5 rounded-lg flex flex-col items-center justify-center grayscale text-white/20 select-none">
            <span className="text-lg font-bold">1</span>
            <span className="text-[8px] uppercase tracking-widest opacity-60">Locked</span>
          </div>

          {/* Locked / Upcoming Slot 2 */}
          <div className="w-16 h-16 bg-slate-900/50 border-2 border-white/5 rounded-lg flex flex-col items-center justify-center grayscale text-white/20 select-none">
            <span className="text-lg font-bold">2</span>
            <span className="text-[8px] uppercase tracking-widest opacity-60">Locked</span>
          </div>
        </div>
      </div>

      {/* 3. GAME OVER OVERLAY SCREEN */}
      {isGameOver && (
        <div 
          className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-white pointer-events-auto backdrop-blur-md"
          id="gameover-overlay"
        >
          <div className="max-w-md w-full bg-slate-900 border-2 border-slate-700/80 rounded-3xl p-8 text-center space-y-6 shadow-2xl animate-fade-in">
            <div className="inline-flex p-4 rounded-full bg-red-500/10 border-2 border-red-500/30 text-red-500">
              <Shield className="w-10 h-10 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h2 className="text-4xl font-black uppercase tracking-wider text-red-500 italic">
                WASTED!
              </h2>
              <p className="text-slate-400 text-sm">
                The slimes overwhelmed you. Better luck next time!
              </p>
            </div>

            {/* Results score card */}
            <div className="bg-slate-950 border-2 border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-400 fill-amber-400" />
                <span className="text-slate-400 font-bold text-xs uppercase tracking-widest">Final Score</span>
              </div>
              <span className="text-2xl font-black text-amber-300 font-mono">{stats.score}</span>
            </div>

            {/* Buttons row */}
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleRestartClick}
                className="w-full py-3.5 bg-white text-black hover:bg-slate-200 active:scale-98 transition-all font-bold text-sm uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
                id="restart-game-btn"
              >
                <RotateCcw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={handleExitClick}
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 hover:text-white active:scale-98 transition-all font-bold text-sm uppercase tracking-wider border-2 border-slate-700 text-slate-300 flex items-center justify-center gap-2 cursor-pointer"
                id="gameover-exit-btn"
              >
                Exit Arena
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. GAME VICTORY / ENDING OVERLAY SCREEN */}
      {isGameVictory && (
        <div 
          className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-white pointer-events-auto backdrop-blur-md"
          id="victory-overlay"
        >
          <div className="max-w-md w-full bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-8 text-center space-y-6 shadow-[0_0_50px_rgba(245,158,11,0.2)] animate-fade-in">
            <div className="inline-flex p-4 rounded-full bg-amber-500/10 border-2 border-amber-500/30 text-amber-500">
              <Trophy className="w-12 h-12 animate-bounce text-amber-400 fill-amber-400" />
            </div>

            <div className="space-y-2">
              <h2 className="text-4xl font-black uppercase tracking-wider text-amber-400 italic">
                QUEST COMPLETE!
              </h2>
              <p className="text-slate-300 text-sm font-medium leading-relaxed">
                You have defeated the mighty Boss and entered the Warp Gate! The arena is successfully secured.
              </p>
            </div>

            {/* Results score card */}
            <div className="bg-slate-950 border-2 border-amber-500/20 rounded-2xl p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Flame className="w-6 h-6 text-orange-500" />
                <div className="text-left">
                  <div className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">Final Score</div>
                  <div className="text-xs text-slate-500">Slimes & Boss Cleared</div>
                </div>
              </div>
              <span className="text-3xl font-black text-amber-300 font-mono">{stats.score}</span>
            </div>

            {/* Buttons row */}
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handleRestartClick}
                className="w-full py-3.5 bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-98 transition-all font-extrabold text-sm uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
                id="victory-restart-btn"
              >
                <RotateCcw className="w-4 h-4 text-slate-950" />
                Play Again
              </button>
              <button
                onClick={handleExitClick}
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 hover:text-white active:scale-98 transition-all font-bold text-sm uppercase tracking-wider border-2 border-slate-700 text-slate-300 flex items-center justify-center gap-2 cursor-pointer"
                id="victory-exit-btn"
              >
                Exit Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
