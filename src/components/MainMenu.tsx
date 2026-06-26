/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Play, Sword, Sparkles, Volume2, VolumeX, ShieldAlert } from 'lucide-react';
import { sounds } from '../utils/audio';

interface MainMenuProps {
  onPlay: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onPlay, isMuted, onToggleMute }) => {
  const handlePlayClick = () => {
    sounds.playClick();
    onPlay();
  };

  const handleMuteClick = () => {
    onToggleMute();
    sounds.playClick();
  };

  return (
    <div 
      className="absolute inset-0 bg-[#1a1a1a] flex flex-col items-center justify-center p-6 text-white overflow-y-auto"
      style={{
        backgroundImage: 'radial-gradient(circle at center, #1e293b 0%, #0f172a 100%)',
      }}
      id="main-menu-container"
    >
      {/* Sound Toggle top right */}
      <button
        onClick={handleMuteClick}
        className="absolute top-6 right-6 p-3 bg-slate-900/80 border border-slate-700 rounded-full hover:bg-slate-800 hover:border-slate-600 transition-all text-slate-300 hover:text-white pointer-events-auto"
        title={isMuted ? "Unmute Sound" : "Mute Sound"}
        id="menu-mute-btn"
      >
        {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
      </button>

      <div className="max-w-2xl w-full flex flex-col items-center text-center space-y-8">
        {/* Game Logo & Title */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold tracking-wider uppercase mb-1">
            <Sparkles className="w-3.5 h-3.5" /> ThreeJS Fibre Engine
          </div>
          <h1 className="text-6xl md:text-8xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400 leading-none">
            CHIBI ARENA
          </h1>
          <p className="text-slate-400 tracking-[0.25em] uppercase text-xs font-semibold">
            Eight-Directional Adventure Simulator
          </p>
          <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
            A real-time 2.5D action RPG. Fight waves of squashy slimes, train on interactive wobble-dummies, and cast magic healing dance spells.
          </p>
        </div>

        {/* Character Preview Decorative Card */}
        <div className="relative group w-36 h-36 bg-slate-950/70 rounded-2xl border-2 border-slate-600/60 flex items-center justify-center overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-indigo-500/5 group-hover:bg-indigo-500/10 transition-colors" />
          {/* Animated Retro Grid behind */}
          <div className="absolute inset-0 opacity-15 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:10px_10px]" />
          
          {/* Frame extract representation of character */}
          <div className="w-24 h-24 relative overflow-hidden flex items-center justify-center">
            <div 
              className="w-16 h-16 scale-[1.7]"
              style={{
                backgroundImage: 'url("https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png")',
                backgroundSize: '400% 400%',
                backgroundPosition: '0% 100%', // Idle face row, col 0
                imageRendering: 'pixelated',
              }}
            />
          </div>
          {/* Pulsing ring */}
          <div className="absolute inset-2 border border-dashed border-indigo-500/20 rounded-xl animate-spin [animation-duration:15s]" />
        </div>

        {/* Play Button */}
        <button
          onClick={handlePlayClick}
          className="px-12 py-4 bg-white text-black font-bold text-xl rounded-full hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(255,255,255,0.35)] transition-all flex items-center gap-3 cursor-pointer"
          id="play-game-btn"
        >
          <Play className="w-5 h-5 fill-black text-black" />
          PLAY GAME
        </button>

        {/* Controls Grid */}
        <div className="w-full bg-slate-900/80 border-2 border-slate-700/60 rounded-2xl p-6 text-left space-y-4 shadow-xl">
          <h2 className="text-slate-200 font-bold text-xs tracking-widest uppercase border-b border-slate-800 pb-2 flex items-center justify-between">
            <span>Game Controls</span>
            <span className="text-[10px] text-indigo-400 font-mono tracking-normal lowercase">8-way physics</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div className="flex items-start gap-3">
              <div className="flex flex-col gap-1 shrink-0 mt-0.5">
                <div className="flex gap-1 justify-center">
                  <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono shadow">W</kbd>
                </div>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono shadow">A</kbd>
                  <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono shadow">S</kbd>
                  <kbd className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono shadow">D</kbd>
                </div>
              </div>
              <div>
                <div className="font-bold text-slate-200">WASD / ARROWS</div>
                <div className="text-slate-400 mt-1 leading-normal">Walk in 8 directions. The camera follows you smoothly.</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5">
                <kbd className="px-2.5 py-1.5 bg-orange-500/10 border border-orange-500/30 rounded text-orange-400 font-mono shadow font-bold">P</kbd>
              </div>
              <div>
                <div className="font-bold text-slate-200 flex items-center gap-1">
                  <Sword className="w-3.5 h-3.5 text-orange-400" /> PUNCH ATTACK
                </div>
                <div className="text-slate-400 mt-1 leading-normal">Hit training dummies and chasing slimes to gain points and level up your score.</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5">
                <kbd className="px-2.5 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded text-purple-400 font-mono shadow font-bold">O</kbd>
              </div>
              <div>
                <div className="font-bold text-slate-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" /> MAGIC DANCE
                </div>
                <div className="text-slate-400 mt-1 leading-normal">Costs 15 Mana. Casts a sacred healing ring. Restores health & charges power.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Technical metadata display from Geometric Balance */}
        <div className="flex space-x-8 md:space-x-12 pt-4 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
          <span>v1.0.4-stable</span>
          <span>ThreeJS Fibre Engine</span>
          <span>Server: Asia-East</span>
        </div>
      </div>
    </div>
  );
};
