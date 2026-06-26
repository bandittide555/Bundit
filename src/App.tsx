/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { MainMenu } from './components/MainMenu';
import { HUD } from './components/HUD';
import { PlayerStats } from './types';
import { sounds } from './utils/audio';
import { Sparkles, ShieldAlert, RotateCcw } from 'lucide-react';

const INITIAL_STATS: PlayerStats = {
  hp: 100,
  maxHp: 100,
  mana: 50,
  maxMana: 100,
  score: 0,
  isHit: false,
  hitTimer: 0
};

// Beautiful fallback loading screen for ThreeJS texture assets loading via Suspense
const LoadingScreen: React.FC = () => {
  return (
    <div 
      className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center"
      style={{
        backgroundImage: 'radial-gradient(circle at center, #111827 0%, #030712 100%)',
      }}
      id="loading-screen"
    >
      <div className="max-w-xs w-full flex flex-col items-center space-y-4">
        <div className="relative w-16 h-16 flex items-center justify-center mb-2">
          <Sparkles className="w-8 h-8 text-indigo-400 animate-pulse" />
          <div className="absolute inset-0 border-2 border-dashed border-indigo-500/20 rounded-full animate-spin [animation-duration:10s]" />
        </div>
        <h2 className="text-sm font-bold tracking-widest text-indigo-400 uppercase">
          Loading Arena Assets
        </h2>
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800 p-0.5">
          <div className="h-full bg-indigo-500 rounded-full animate-[loading_1.5s_ease-in-out_infinite]" />
        </div>
        <p className="text-xs text-slate-500">
          Preparing textures and materials...
        </p>
      </div>

      <style>{`
        @keyframes loading {
          0% { width: 10%; transform: translateX(-20%); }
          50% { width: 50%; transform: translateX(50%); }
          100% { width: 10%; transform: translateX(180%); }
        }
      `}</style>
    </div>
  );
};

export default function App() {
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [stats, setStats] = useState<PlayerStats>(INITIAL_STATS);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isGameVictory, setIsGameVictory] = useState<boolean>(false);

  // Apply mute state to soundManager
  useEffect(() => {
    sounds.setMuted(isMuted);
  }, [isMuted]);

  // Handle high frequency stats update from the 3D loop safely
  const handleStatsUpdate = (updatedFields: Partial<PlayerStats>) => {
    setStats((prev) => {
      const merged = { ...prev, ...updatedFields };
      
      // Auto trigger game over if HP hit 0
      if (merged.hp <= 0 && !isGameOver && !isGameVictory) {
        setIsGameOver(true);
      }
      return merged;
    });
  };

  const handleStartGame = () => {
    setStats(INITIAL_STATS);
    setIsGameOver(false);
    setIsGameVictory(false);
    setGameStarted(true);
    sounds.playClick();
  };

  const handleRestartGame = () => {
    setStats(INITIAL_STATS);
    setIsGameOver(false);
    setIsGameVictory(false);
    sounds.playKill();
  };

  const handleExitToMenu = () => {
    setGameStarted(false);
    setIsGameOver(false);
    setIsGameVictory(false);
    setStats(INITIAL_STATS);
    sounds.playClick();
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-slate-950 relative select-none">
      {!gameStarted ? (
        // Main Start Menu Screen
        <MainMenu 
          onPlay={handleStartGame} 
          isMuted={isMuted} 
          onToggleMute={handleToggleMute} 
        />
      ) : (
        // 3D ThreeJS Canvas & RPG World
        <div className="w-full h-full relative" id="game-arena-wrapper">
          <Suspense fallback={<LoadingScreen />}>
            <GameCanvas
              stats={stats}
              onStatsUpdate={handleStatsUpdate}
              isPaused={isGameOver || isGameVictory}
              gameStarted={gameStarted}
              onGameOver={() => setIsGameOver(true)}
              onGameVictory={() => setIsGameVictory(true)}
            />
          </Suspense>

          {/* 2D Overlay HUD & Controls & GameOver panels */}
          <HUD
            stats={stats}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            onRestart={handleRestartGame}
            onExit={handleExitToMenu}
            isGameOver={isGameOver}
            isGameVictory={isGameVictory}
          />
        </div>
      )}
    </div>
  );
}
