/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum PlayerState {
  IDLE = 0,
  WALK = 1,
  ATTACK = 2,
  DANCE = 3,
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  score: number;
  isHit: boolean;
  hitTimer: number;
}

export interface EnemyDummy {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  isHit: boolean;
  hitTimer: number;
  scaleY: number; // For hit recoil animation
}

export interface SlimeEnemy {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  isHit: boolean;
  hitTimer: number;
  speed: number;
  jumpTimer: number; // Slimes jump up and down!
  jumpHeight: number;
  
  // Custom properties for 2.5D Sprite Enemy
  hitsReceived?: number; // Tracks 0, 1, 2 hits
  knockbackX?: number; // knockback velocity x
  knockbackZ?: number; // knockback velocity z
  knockbackTimer?: number; // duration of knockback movement
  isDying?: boolean; // flying out/vanishing state
  deathTimer?: number; // dying elapsed timer
  isAttacking?: boolean; // attack color flashing indicator
  attackTimer?: number; // attack action duration
  facingLeft?: boolean; // sprite mirror state
}

export interface BossEnemy {
  id: string;
  x: number;
  z: number;
  y: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'dashing' | 'preparing' | 'defeated';
  stateTimer: number;
  targetX: number;
  targetZ: number;
  isHit: boolean;
  hitTimer: number;
  scalePulse: number;
  facingLeft: boolean;
  bobTimer: number;
}

export interface FallingFireball {
  id: string;
  x: number;
  z: number;
  y: number;
  targetX: number;
  targetZ: number;
  speedY: number;
  warningDuration: number;
  elapsed: number;
}

export interface GameParticle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number; // 1 to 0 countdown
  maxLife: number;
}

export interface MagicCircleEffect {
  x: number;
  z: number;
  scale: number;
  opacity: number;
  active: boolean;
}
