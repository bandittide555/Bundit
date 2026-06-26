/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { sounds } from '../utils/audio';
import {
  PlayerState,
  PlayerStats,
  EnemyDummy,
  SlimeEnemy,
  GameParticle,
  MagicCircleEffect,
  BossEnemy,
  FallingFireball
} from '../types';

// Constants
const MAP_SIZE = 50;
const BOUNDARY = MAP_SIZE / 2;
const PLAYER_SPEED = 6.5;

interface GameCanvasProps {
  stats: PlayerStats;
  onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  isPaused: boolean;
  gameStarted: boolean;
  onGameOver: () => void;
  onGameVictory?: () => void;
}

// ---------------------------------------------------------
// Individual Particle Component
// Animate positions using direct ref manipulation in useFrame
// ---------------------------------------------------------
interface ParticleProps {
  data: GameParticle;
  onComplete: (id: string) => void;
}

const Particle: React.FC<ParticleProps> = ({ data, onComplete }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const lifeRef = useRef(1.0);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    // Decrement life
    lifeRef.current -= delta / data.maxLife;
    if (lifeRef.current <= 0) {
      onComplete(data.id);
      return;
    }

    // Update position
    meshRef.current.position.x += data.vx * delta;
    meshRef.current.position.y += data.vy * delta;
    meshRef.current.position.z += data.vz * delta;

    // Apply gravity to hit sparks and walk dust (not to healing bubbles)
    if (data.color !== '#10b981' && data.color !== '#10b981') {
      data.vy -= 12 * delta; // Gravity downward
    } else {
      // Healing circles rise and float gently
      data.vx += Math.sin(state.clock.getElapsedTime() * 10 + data.id.charCodeAt(0)) * 0.2 * delta;
    }

    // Scale and opacity based on life
    const currentScale = lifeRef.current * data.size;
    meshRef.current.scale.setScalar(Math.max(0.01, currentScale));

    const material = meshRef.current.material as THREE.MeshBasicMaterial;
    if (material) {
      material.opacity = lifeRef.current;
    }
  });

  return (
    <mesh ref={meshRef} position={[data.x, data.y, data.z]}>
      {data.color === '#10b981' ? (
        <sphereGeometry args={[0.3, 4, 4]} />
      ) : (
        <boxGeometry args={[1, 1, 1]} />
      )}
      <meshBasicMaterial color={data.color} transparent opacity={1.0} depthWrite={false} />
    </mesh>
  );
};

// ---------------------------------------------------------
// Magic Healing Circle under player
// ---------------------------------------------------------
interface MagicCircleProps {
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  active: boolean;
}

const MagicCircle: React.FC<MagicCircleProps> = ({ playerPosRef, active }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!meshRef.current || !playerPosRef.current) return;

    // Follow player smoothly on ground
    meshRef.current.position.set(
      playerPosRef.current.x,
      0.02,
      playerPosRef.current.z
    );

    if (active) {
      // Spin and scale up-down
      meshRef.current.rotation.z += delta * 3;
      const targetScale = 2.4 + Math.sin(state.clock.getElapsedTime() * 8) * 0.2;
      meshRef.current.scale.set(targetScale, targetScale, 1);
      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0.7, 0.1);
    } else {
      meshRef.current.scale.set(0, 0, 0);
      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0.0, 0.2);
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <ringGeometry args={[0.7, 1.0, 32]} />
      <meshBasicMaterial color="#10b981" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

// ---------------------------------------------------------
// Arena Boundaries & Fences
// ---------------------------------------------------------
const Fence: React.FC = () => {
  const fenceElements = useMemo(() => {
    const posts: React.ReactNode[] = [];
    const step = 4; // space between fence posts

    // Generate boundary coordinates
    for (let i = -BOUNDARY; i <= BOUNDARY; i += step) {
      // North Boundary
      posts.push(
        <mesh key={`p-n-${i}`} position={[i, 0.8, -BOUNDARY]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.15, 1.6, 8]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
      );
      // South Boundary
      posts.push(
        <mesh key={`p-s-${i}`} position={[i, 0.8, BOUNDARY]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.15, 1.6, 8]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
      );
      // West Boundary
      posts.push(
        <mesh key={`p-w-${i}`} position={[-BOUNDARY, 0.8, i]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.15, 1.6, 8]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
      );
      // East Boundary
      posts.push(
        <mesh key={`p-e-${i}`} position={[BOUNDARY, 0.8, i]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.15, 1.6, 8]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
      );
    }

    return (
      <group>
        {posts}
        {/* Rail Lines */}
        <mesh position={[0, 1.0, -BOUNDARY]} castShadow>
          <boxGeometry args={[MAP_SIZE, 0.1, 0.15]} />
          <meshStandardMaterial color="#4a3b32" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.0, BOUNDARY]} castShadow>
          <boxGeometry args={[MAP_SIZE, 0.1, 0.15]} />
          <meshStandardMaterial color="#4a3b32" roughness={0.9} />
        </mesh>
        <mesh position={[-BOUNDARY, 1.0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[MAP_SIZE, 0.1, 0.15]} />
          <meshStandardMaterial color="#4a3b32" roughness={0.9} />
        </mesh>
        <mesh position={[BOUNDARY, 1.0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[MAP_SIZE, 0.1, 0.15]} />
          <meshStandardMaterial color="#4a3b32" roughness={0.9} />
        </mesh>
      </group>
    );
  }, []);

  return <>{fenceElements}</>;
};

// ---------------------------------------------------------
// Ground Component
// ---------------------------------------------------------
interface GroundProps {
  textureUrl: string;
}

const Ground: React.FC<GroundProps> = ({ textureUrl }) => {
  const groundTex = useTexture(textureUrl);

  useEffect(() => {
    if (groundTex) {
      groundTex.wrapS = THREE.RepeatWrapping;
      groundTex.wrapT = THREE.RepeatWrapping;
      groundTex.repeat.set(16, 16); // small tiling as requested
      groundTex.needsUpdate = true;
    }
  }, [groundTex]);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[MAP_SIZE, MAP_SIZE]} />
      <meshStandardMaterial map={groundTex} roughness={0.8} metalness={0.15} />
    </mesh>
  );
};

// ---------------------------------------------------------
// Main Game Controller & Logic Component
// ---------------------------------------------------------
interface ControllerProps {
  stats: PlayerStats;
  onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  isPaused: boolean;
  gameStarted: boolean;
  onGameOver: () => void;
  spawnParticles: (x: number, y: number, z: number, count: number, color: string) => void;
  playerPosRef: React.MutableRefObject<THREE.Vector3 | null>;
  activeMagicCircle: boolean;
  setActiveMagicCircle: (active: boolean) => void;
  dummies: EnemyDummy[];
  setDummies: React.Dispatch<React.SetStateAction<EnemyDummy[]>>;
  slimes: SlimeEnemy[];
  setSlimes: React.Dispatch<React.SetStateAction<SlimeEnemy[]>>;
  boss: BossEnemy | null;
  setBoss: React.Dispatch<React.SetStateAction<BossEnemy | null>>;
  onSlimeDefeated: (count: number) => void;
  setWarpGateActive: (active: boolean) => void;
}

const GameController: React.FC<ControllerProps> = ({
  stats,
  onStatsUpdate,
  isPaused,
  gameStarted,
  onGameOver,
  spawnParticles,
  playerPosRef,
  activeMagicCircle,
  setActiveMagicCircle,
  dummies,
  setDummies,
  slimes,
  setSlimes,
  boss,
  setBoss,
  onSlimeDefeated,
  setWarpGateActive
}) => {
  const { camera } = useThree();

  // Player state refs for maximum performance in frame loops
  const playerStateRef = useRef<PlayerState>(PlayerState.IDLE);
  const playerDirRef = useRef<THREE.Vector2>(new THREE.Vector2(0, 1)); // Facing vector
  const facingRightRef = useRef<boolean>(true);
  const actionLockTimer = useRef<number>(0);
  const frameTime = useRef<number>(0);
  const frameIndex = useRef<number>(0);
  const footstepTimer = useRef<number>(0);
  const danceTickTimer = useRef<number>(0);
  const hitFlashTimer = useRef<number>(0);

  // Keyboard controls
  const keys = useRef({
    w: false, a: false, s: false, d: false,
    ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
    p: false, o: false
  });

  // Track player stats inside refs too for quick updates inside requestAnimationFrame
  const playerHP = useRef(stats.hp);
  const playerMaxHP = useRef(stats.maxHp);
  const playerMana = useRef(stats.mana);
  const playerInvulnTimer = useRef(0);

  // Sync state values to refs on change
  useEffect(() => {
    playerHP.current = stats.hp;
    playerMaxHP.current = stats.maxHp;
    playerMana.current = stats.mana;
  }, [stats.hp, stats.maxHp, stats.mana]);

  // Texture loading
  const spriteSheet = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png');
  const playerTexture = useMemo(() => {
    const t = spriteSheet.clone();
    t.repeat.set(0.25, 0.25);
    t.needsUpdate = true;
    return t;
  }, [spriteSheet]);

  const playerMeshRef = useRef<THREE.Mesh>(null);
  const playerGroupRef = useRef<THREE.Group>(null);

  // Key Event listeners
  useEffect(() => {
    if (!gameStarted || isPaused) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.current.w = true;
      if (k === 's' || e.key === 'ArrowDown') keys.current.s = true;
      if (k === 'a' || e.key === 'ArrowLeft') keys.current.a = true;
      if (k === 'd' || e.key === 'ArrowRight') keys.current.d = true;
      if (k === 'p') keys.current.p = true;
      if (k === 'o') keys.current.o = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') keys.current.w = false;
      if (k === 's' || e.key === 'ArrowDown') keys.current.s = false;
      if (k === 'a' || e.key === 'ArrowLeft') keys.current.a = false;
      if (k === 'd' || e.key === 'ArrowRight') keys.current.d = false;
      if (k === 'p') keys.current.p = false;
      if (k === 'o') keys.current.o = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameStarted, isPaused]);

  // Frame Loop logic
  useFrame((state, delta) => {
    if (!gameStarted || isPaused) return;
    if (!playerGroupRef.current || !playerMeshRef.current || !playerPosRef.current) return;

    // 1. Invulnerability timer
    if (playerInvulnTimer.current > 0) {
      playerInvulnTimer.current -= delta;
      if (playerInvulnTimer.current <= 0) {
        onStatsUpdate({ isHit: false });
      }
    }

    // 2. Action Lock Timer (for punch/dance)
    if (actionLockTimer.current > 0) {
      actionLockTimer.current -= delta;
      
      // If we are dancing, trigger ticks of healing and particles
      if (playerStateRef.current === PlayerState.DANCE) {
        danceTickTimer.current += delta;
        if (danceTickTimer.current >= 0.25) {
          danceTickTimer.current = 0;
          // Heal player
          const newHp = Math.min(playerMaxHP.current, playerHP.current + 3);
          playerHP.current = newHp;
          
          // Gain mana
          const newMana = Math.min(100, playerMana.current + 5);
          playerMana.current = newMana;
          
          onStatsUpdate({ hp: newHp, mana: newMana });

          // Rise green sparkles
          spawnParticles(
            playerPosRef.current.x + (Math.random() - 0.5) * 1.5,
            0.1,
            playerPosRef.current.z + (Math.random() - 0.5) * 1.5,
            3,
            '#10b981'
          );
        }
      }

      // Transition out of locked animations
      if (actionLockTimer.current <= 0) {
        playerStateRef.current = PlayerState.IDLE;
        setActiveMagicCircle(false);
      }
    }

    // 3. Movement input calculation (only if not locked in action)
    let dx = 0;
    let dz = 0;

    if (actionLockTimer.current <= 0) {
      if (keys.current.w || keys.current.ArrowUp) dz -= 1;
      if (keys.current.s || keys.current.ArrowDown) dz += 1;
      if (keys.current.a || keys.current.ArrowLeft) dx -= 1;
      if (keys.current.d || keys.current.ArrowRight) dx += 1;

      // 8-directional normalize
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len > 0) {
        dx /= len;
        dz /= len;
        playerStateRef.current = PlayerState.WALK;
        
        // Save direction
        playerDirRef.current.set(dx, dz);
        
        // Determine horizontal flip
        if (dx < 0) facingRightRef.current = false;
        else if (dx > 0) facingRightRef.current = true;
      } else {
        playerStateRef.current = PlayerState.IDLE;
      }
    }

    // 4. Handle attack or dance activations
    if (actionLockTimer.current <= 0) {
      if (keys.current.p) {
        // ACTIVATE ATTACK
        playerStateRef.current = PlayerState.ATTACK;
        actionLockTimer.current = 0.4; // 0.4s animation lock
        frameIndex.current = 0;
        frameTime.current = 0;
        sounds.playHit();

        // Punch Effect Particles
        const punchX = playerPosRef.current.x + playerDirRef.current.x * 1.5;
        const punchZ = playerPosRef.current.z + playerDirRef.current.y * 1.5;
        spawnParticles(punchX, 1.2, punchZ, 6, '#eab308'); // Golden stars

        // Hit Detection against Dummies and Slimes
        let hitSomething = false;

        // Check training dummies
        setDummies((prevDummies) =>
          prevDummies.map((dummy) => {
            const dist = Math.sqrt(
              Math.pow(dummy.x - punchX, 2) + Math.pow(dummy.z - punchZ, 2)
            );
            // Close proximity hit
            if (dist < 1.8) {
              hitSomething = true;
              const newHp = Math.max(0, dummy.hp - 25);
              spawnParticles(dummy.x, 1.2, dummy.z, 12, '#f87171'); // Red splash sparks
              
              if (newHp === 0) {
                // Smashed dummy!
                sounds.playKill();
                onStatsUpdate({ score: stats.score + 15 });
                spawnParticles(dummy.x, 1.2, dummy.z, 20, '#fca5a5');
                // Auto restore dummy HP after delay
                setTimeout(() => {
                  setDummies((current) =>
                    current.map((d) => (d.id === dummy.id ? { ...d, hp: 100 } : d))
                  );
                }, 2000);
              } else {
                sounds.playHit();
              }
              
              return {
                ...dummy,
                hp: newHp,
                isHit: true,
                hitTimer: 0.2,
                scaleY: 0.7 // recoil squish
              };
            }
            return dummy;
          })
        );

        // Check slimes
        setSlimes((prevSlimes) => {
          let slimeKilledCount = 0;
          const updatedSlimes = prevSlimes.map((slime) => {
            // If enemy is already in the dying process, do not hit again
            if (slime.isDying) return slime;

            const dist = Math.sqrt(
              Math.pow(slime.x - punchX, 2) + Math.pow(slime.z - punchZ, 2)
            );
            
            if (dist < 2.0) {
              hitSomething = true;
              const hits = (slime.hitsReceived ?? 0) + 1;

              if (hits === 1) {
                // First hit: Knockback away from player
                sounds.playHit();
                const kdx = slime.x - playerPosRef.current.x;
                const kdz = slime.z - playerPosRef.current.z;
                const klen = Math.sqrt(kdx * kdx + kdz * kdz) || 1;
                
                spawnParticles(slime.x, 0.5, slime.z, 12, '#38bdf8'); // Sky blue sparks

                return {
                  ...slime,
                  hp: 50,
                  isHit: true,
                  hitTimer: 0.25,
                  hitsReceived: 1,
                  knockbackX: (kdx / klen) * 14.5,
                  knockbackZ: (kdz / klen) * 14.5,
                  knockbackTimer: 0.35
                };
              } else {
                // Second hit: Fly out/death sequence
                slimeKilledCount += 1;
                sounds.playKill();
                spawnParticles(slime.x, 0.5, slime.z, 28, '#00d2ff'); // Huge cyan splash
                spawnParticles(slime.x, 0.5, slime.z, 10, '#fbbf24'); // Gold highlights

                return {
                  ...slime,
                  hp: 0,
                  isHit: true,
                  hitTimer: 0.1,
                  hitsReceived: 2,
                  isDying: true,
                  deathTimer: 0.0
                };
              }
            }
            return slime;
          });

          if (slimeKilledCount > 0) {
            onStatsUpdate({ score: stats.score + 10 * slimeKilledCount });
            onSlimeDefeated(slimeKilledCount);
          }

          // Keep slimes that are alive OR currently performing their death animation
          return updatedSlimes.filter((slime) => slime.hp > 0 || slime.isDying);
        });

        // Check Boss damage
        if (boss && boss.state !== 'defeated') {
          const bossDist = Math.sqrt(
            Math.pow(boss.x - punchX, 2) + Math.pow(boss.z - punchZ, 2)
          );
          if (bossDist < 2.5) {
            hitSomething = true;
            const newBossHp = Math.max(0, boss.hp - 15);
            sounds.playHit();
            spawnParticles(boss.x, 1.3, boss.z, 22, '#f59e0b'); // amber sparkles on boss hit
            
            if (newBossHp === 0) {
              sounds.playKill();
              spawnParticles(boss.x, 1.3, boss.z, 40, '#f59e0b');
              spawnParticles(boss.x, 1.3, boss.z, 25, '#ef4444');
              
              // Add a big score bonus for defeating the boss!
              onStatsUpdate({ score: stats.score + 250 });

              setBoss((prev) => prev ? {
                ...prev,
                hp: 0,
                state: 'defeated',
                isHit: true,
                hitTimer: 0.15
              } : null);
              
              setWarpGateActive(true);
            } else {
              setBoss((prev) => prev ? {
                ...prev,
                hp: newBossHp,
                isHit: true,
                hitTimer: 0.25
              } : null);
            }
          }
        }

        if (!hitSomething) {
          sounds.playMiss();
        }

      } else if (keys.current.o) {
        // ACTIVATE DANCE
        if (playerMana.current >= 15) {
          playerStateRef.current = PlayerState.DANCE;
          actionLockTimer.current = 1.6; // 1.6s long duration
          frameIndex.current = 0;
          frameTime.current = 0;
          danceTickTimer.current = 0;
          sounds.playDance();
          setActiveMagicCircle(true);
          
          // Cost 15 Mana
          const newMana = Math.max(0, playerMana.current - 15);
          onStatsUpdate({ mana: newMana });

          // Burst circles
          spawnParticles(
            playerPosRef.current.x,
            0.1,
            playerPosRef.current.z,
            15,
            '#10b981'
          );
        } else {
          // No mana, play mini buzz sound
          sounds.playMiss();
        }
      }
    }

    // 5. Apply movement & bound clamps
    if (playerStateRef.current === PlayerState.WALK) {
      playerPosRef.current.x += dx * PLAYER_SPEED * delta;
      playerPosRef.current.z += dz * PLAYER_SPEED * delta;

      // Bound checks
      playerPosRef.current.x = THREE.MathUtils.clamp(
        playerPosRef.current.x,
        -BOUNDARY + 1.2,
        BOUNDARY - 1.2
      );
      playerPosRef.current.z = THREE.MathUtils.clamp(
        playerPosRef.current.z,
        -BOUNDARY + 1.2,
        BOUNDARY - 1.2
      );

      // Footstep sound
      footstepTimer.current += delta;
      if (footstepTimer.current >= 0.28) {
        footstepTimer.current = 0;
        sounds.playWalk();
        // Spawn dirt particles behind feet
        spawnParticles(
          playerPosRef.current.x - playerDirRef.current.x * 0.6,
          0.05,
          playerPosRef.current.z - playerDirRef.current.y * 0.6,
          2,
          '#b5a595'
        );
      }
    }

    // Update physical coordinate of player model group
    playerGroupRef.current.position.set(
      playerPosRef.current.x,
      0, // stays on ground
      playerPosRef.current.z
    );

    // 6. Camera Follow (Smooth Lerp)
    const targetCamX = playerPosRef.current.x;
    const targetCamY = playerPosRef.current.y + 11;
    const targetCamZ = playerPosRef.current.z + 14;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, 0.08);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, 0.08);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, 0.08);
    camera.lookAt(playerPosRef.current.x, playerPosRef.current.y + 0.8, playerPosRef.current.z);

    // 7. Sprite sheet coordinate animation
    frameTime.current += delta;
    const fps = playerStateRef.current === PlayerState.WALK ? 8 : (playerStateRef.current === PlayerState.DANCE ? 7 : 5);
    const frameDur = 1 / fps;

    if (frameTime.current >= frameDur) {
      frameTime.current = 0;
      frameIndex.current = (frameIndex.current + 1) % 4;
    }

    // Set correct row and col UV offsets
    const col = frameIndex.current;
    const row = playerStateRef.current; // Enum maps: 0=Idle, 1=Walk, 2=Attack, 3=Dance
    playerTexture.offset.x = col * 0.25;
    playerTexture.offset.y = (3 - row) * 0.25;

    // Apply scaling flipping
    playerMeshRef.current.scale.x = facingRightRef.current ? 3.0 : -3.0;

    // Handle character hit damage flash
    if (stats.isHit) {
      hitFlashTimer.current += delta * 12;
      const val = Math.abs(Math.sin(hitFlashTimer.current));
      (playerMeshRef.current.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 1.0 - val * 0.6, 1.0 - val * 0.6);
    } else {
      (playerMeshRef.current.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 1.0, 1.0);
    }
  });

  return (
    <group ref={playerGroupRef}>
      {/* Visual Circle Shadow underneath */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0, 0.65, 16]} />
        <meshBasicMaterial color="#0b0f19" transparent opacity={0.4} depthWrite={false} />
      </mesh>

      {/* Billboarded 2D Player Mesh */}
      <Billboard follow={true} lockX={false} lockY={false} lockZ={false}>
        <mesh ref={playerMeshRef} position={[0, 1.4, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={playerTexture}
            transparent={true}
            depthWrite={true}
            alphaTest={0.05}
          />
        </mesh>
      </Billboard>
    </group>
  );
};

// ---------------------------------------------------------
// Training Dummy (Interactive Target)
// ---------------------------------------------------------
interface DummyMeshProps {
  data: EnemyDummy;
  setDummies: React.Dispatch<React.SetStateAction<EnemyDummy[]>>;
}

const TrainingDummy: React.FC<DummyMeshProps> = ({ data, setDummies }) => {
  const groupRef = useRef<THREE.Group>(null);
  const targetMeshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!groupRef.current || !targetMeshRef.current) return;

    if (data.isHit && data.hitTimer > 0) {
      const remaining = data.hitTimer - delta;
      
      // Wobble rotation
      groupRef.current.rotation.z = Math.sin(remaining * 40) * 0.25;
      groupRef.current.rotation.x = Math.sin(remaining * 30) * 0.15;

      // Squish scale recoil
      const targetScaleY = THREE.MathUtils.lerp(groupRef.current.scale.y, 1.0, 0.1);
      groupRef.current.scale.set(1 / Math.sqrt(targetScaleY), targetScaleY, 1 / Math.sqrt(targetScaleY));

      const mat = targetMeshRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.color.setHex(0xff3333); // flash red
      }

      if (remaining <= 0) {
        setDummies((prev) =>
          prev.map((d) => (d.id === data.id ? { ...d, isHit: false, hitTimer: 0, scaleY: 1.0 } : d))
        );
      } else {
        setDummies((prev) =>
          prev.map((d) => (d.id === data.id ? { ...d, hitTimer: remaining } : d))
        );
      }
    } else {
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, 0.1);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, 0.1);
      groupRef.current.scale.set(1, 1, 1);

      if (targetMeshRef.current) {
        const mat = targetMeshRef.current.material as THREE.MeshStandardMaterial;
        if (mat) {
          if (data.hp === 0) {
            mat.color.setHex(0x555555); // gray out when dead
          } else {
            mat.color.setHex(0xe11d48); // nice rose/red color
          }
        }
      }
    }
  });

  return (
    <group ref={groupRef} position={[data.x, 0, data.z]}>
      {/* Flat base shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0, 0.8, 16]} />
        <meshBasicMaterial color="#0b0f19" transparent opacity={0.4} depthWrite={false} />
      </mesh>

      {/* Wooden Base */}
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.8, 0.3, 12]} />
        <meshStandardMaterial color="#402a1e" roughness={0.8} />
      </mesh>

      {/* Main Wood Post */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.16, 2.0, 8]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>

      {/* Leather/Cloth Punching Target */}
      <mesh ref={targetMeshRef} position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 1.1, 12]} />
        <meshStandardMaterial color="#e11d48" roughness={0.6} metalness={0.1} />
      </mesh>

      {/* White Ring Pattern on Dummy */}
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.39, 0.39, 0.15, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Mini target indicator */}
      {data.hp > 0 && (
        <mesh position={[0, 2.4, 0]}>
          <boxGeometry args={[0.15, 0.15, 0.15]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}

      {/* Dummy Health Bar */}
      {data.hp < 100 && data.hp > 0 && (
        <Billboard position={[0, 2.7, 0]}>
          <mesh>
            <planeGeometry args={[1.2, 0.15]} />
            <meshBasicMaterial color="#1e293b" />
          </mesh>
          <mesh position={[-0.6 + (data.hp / 100) * 0.6, 0, 0.01]}>
            <planeGeometry args={[(data.hp / 100) * 1.2, 0.1]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </Billboard>
      )}
    </group>
  );
};

// ---------------------------------------------------------
// Squash-and-Stretch 3D Slime Enemy
// Chases player, deals damage, squashes procedurally
// ---------------------------------------------------------
// ---------------------------------------------------------
// Interactive Grass Component
// Randomly scattered, squishes flat under the player's feet
// and smoothly springs back when the player leaves
// ---------------------------------------------------------
interface GrassProps {
  x: number;
  z: number;
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  scale: number;
}

const InteractiveGrass: React.FC<GrassProps> = ({ x, z, playerPosRef, scale }) => {
  const grassSheet = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/grass_2_kjkske.png');
  const groupRef = useRef<THREE.Group>(null);
  const currentScaleY = useRef<number>(1.0);

  useFrame((state, delta) => {
    if (!groupRef.current || !playerPosRef.current) return;

    const dx = playerPosRef.current.x - x;
    const dz = playerPosRef.current.z - z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    // If player is close, squish it flat! Otherwise spring back
    const targetScaleY = dist < 0.85 ? 0.12 : 1.0;
    
    // Smooth interpolation for spring-back effect
    currentScaleY.current = THREE.MathUtils.lerp(currentScaleY.current, targetScaleY, 0.15);

    // Apply scaling on the parent group so it rotates/scales from ground pivot
    groupRef.current.scale.set(scale, currentScaleY.current * scale, scale);
  });

  return (
    <group ref={groupRef} position={[x, 0, z]}>
      <Billboard follow={true}>
        {/* Offset position relative to group's y=0 ground level so pivot is at the base */}
        <mesh position={[0, 0.42, 0]}>
          <planeGeometry args={[0.85, 0.85]} />
          <meshBasicMaterial
            map={grassSheet}
            transparent={true}
            depthWrite={true}
            alphaTest={0.05}
          />
        </mesh>
      </Billboard>
    </group>
  );
};

// ---------------------------------------------------------
// WarpGate / Ending Portal
// ---------------------------------------------------------
interface WarpGateProps {
  active: boolean;
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  onEnter: () => void;
}

const WarpGate: React.FC<WarpGateProps> = ({ active, playerPosRef, onEnter }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const portalRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!active) return;
    if (ringRef.current) {
      ringRef.current.rotation.z += 1.5 * delta;
    }
    if (portalRef.current) {
      portalRef.current.rotation.y += 2.0 * delta;
    }

    // Trigger game completion ending when player reaches the Warp Gate
    if (playerPosRef.current) {
      const dist = Math.sqrt(
        Math.pow(playerPosRef.current.x - 0, 2) + Math.pow(playerPosRef.current.z - (-6), 2)
      );
      if (dist < 1.35) {
        onEnter();
      }
    }
  });

  if (!active) return null;

  return (
    <group position={[0, 0, -6]}>
      {/* Outer base ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} ref={ringRef}>
        <ringGeometry args={[0.8, 1.4, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Floating neon gateway torus */}
      <mesh position={[0, 1.3, 0]} ref={portalRef}>
        <torusGeometry args={[1.2, 0.12, 16, 100]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.9} />
      </mesh>

      {/* Vertical light beam cylinder */}
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[1.0, 1.0, 2.6, 16, 1, true]} />
        <meshBasicMaterial color="#0284c7" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Glowing center sphere */}
      <mesh position={[0, 1.3, 0]}>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
      </mesh>

      {/* Floating billboard tag */}
      <Billboard position={[0, 3.2, 0]}>
        <mesh>
          <planeGeometry args={[1.65, 0.48]} />
          <meshBasicMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[1.5, 0.35]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>
      </Billboard>
    </group>
  );
};

// ---------------------------------------------------------
// Falling Fireball from Sky
// ---------------------------------------------------------
interface FireballProps {
  data: FallingFireball;
  isPaused: boolean;
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  playerInvulnTimer: React.MutableRefObject<number>;
  spawnParticles: (x: number, y: number, z: number, count: number, color: string) => void;
  onExplode: (id: string) => void;
  playerHP: number;
}

const Fireball: React.FC<FireballProps> = ({
  data,
  isPaused,
  playerPosRef,
  onStatsUpdate,
  playerInvulnTimer,
  spawnParticles,
  onExplode,
  playerHP,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const currentY = useRef<number>(10);
  const elapsed = useRef<number>(0);

  useFrame((state, delta) => {
    if (isPaused) return;

    elapsed.current += delta;
    currentY.current -= 5.5 * delta;

    if (meshRef.current) {
      meshRef.current.position.y = currentY.current;
      meshRef.current.rotation.x += 3.5 * delta;
      meshRef.current.rotation.z += 2.5 * delta;
    }

    if (currentY.current <= 0) {
      // Explode and trigger impact!
      sounds.playKill(); // Explosion audio trigger
      spawnParticles(data.targetX, 0.25, data.targetZ, 18, '#f97316'); // Fire flame colors
      spawnParticles(data.targetX, 0.25, data.targetZ, 10, '#facc15'); // Gold highlights

      // Check damage check
      if (playerPosRef.current) {
        const dx = playerPosRef.current.x - data.targetX;
        const dz = playerPosRef.current.z - data.targetZ;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 1.45 && playerInvulnTimer.current <= 0) {
          playerInvulnTimer.current = 1.0; // 1s invuln
          sounds.playHurt();
          onStatsUpdate({
            hp: Math.max(0, playerHP - 22),
            isHit: true
          });
        }
      }

      onExplode(data.id);
    }
  });

  return (
    <group position={[data.targetX, 0, data.targetZ]}>
      {/* Ground Warning marker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0, 1.2, 24]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.65} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <circleGeometry args={[1.2, 24]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.18 + Math.sin(elapsed.current * 10) * 0.06} depthWrite={false} />
      </mesh>

      {/* Flying orange sphere */}
      <mesh ref={meshRef} position={[0, 10, 0]} castShadow>
        <sphereGeometry args={[0.38, 16, 16]} />
        <meshBasicMaterial color="#f97316" />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------
// 2.5D Sprite-based Boss Enemy
// ---------------------------------------------------------
interface BossProps {
  data: BossEnemy;
  isPaused: boolean;
  setBoss: React.Dispatch<React.SetStateAction<BossEnemy | null>>;
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  onLaunchFireball: (bx: number, bz: number) => void;
  spawnParticles: (x: number, y: number, z: number, count: number, color: string) => void;
}

const Boss: React.FC<BossProps> = ({
  data,
  isPaused,
  setBoss,
  playerPosRef,
  onLaunchFireball,
  spawnParticles,
}) => {
  const bossSheet = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/boss_pblkge.png');
  const bossTexture = useMemo(() => {
    const t = bossSheet.clone();
    t.repeat.set(0.5, 0.5); // 2x2 sprite layout
    t.needsUpdate = true;
    return t;
  }, [bossSheet]);

  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (isPaused) return;
    if (!groupRef.current || !meshRef.current || !playerPosRef.current) return;

    if (data.state === 'defeated') {
      // Defeated spinning spin sequence
      meshRef.current.rotation.z += 8 * delta;
      meshRef.current.position.y += 3.5 * delta;
      
      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        const pulse = Math.sin(state.clock.getElapsedTime() * 45) > 0;
        mat.color.setRGB(pulse ? 10.0 : 1.0, pulse ? 10.0 : 1.0, pulse ? 10.0 : 1.0);
      }
      return;
    }

    // Gentle hover bobbing
    const nextBob = data.bobTimer + delta * 2.5;
    const hoverY = 2.0 + Math.sin(nextBob) * 0.45;
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, hoverY, 0.1);

    let nextState = data.state;
    let nextStateTimer = data.stateTimer - delta;
    let currentX = groupRef.current.position.x;
    let currentZ = groupRef.current.position.z;
    let tX = data.targetX;
    let tZ = data.targetZ;
    let fLeft = data.facingLeft;
    let pulseScale = 1.0;

    if (nextState === 'idle') {
      const dx = playerPosRef.current.x - currentX;
      fLeft = dx < 0;

      if (nextStateTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.45) {
          nextState = 'dashing';
          nextStateTimer = 1.8;
          // Pick a random spot in boundaries
          tX = (Math.random() - 0.5) * (MAP_SIZE - 12);
          tZ = (Math.random() - 0.5) * (MAP_SIZE - 12);
        } else {
          nextState = 'preparing';
          nextStateTimer = 1.6;
        }
      }
    } else if (nextState === 'dashing') {
      currentX = THREE.MathUtils.lerp(currentX, tX, 4 * delta);
      currentZ = THREE.MathUtils.lerp(currentZ, tZ, 4 * delta);

      const dx = tX - currentX;
      fLeft = dx < 0;

      if (nextStateTimer <= 0 || Math.sqrt(Math.pow(tX - currentX, 2) + Math.pow(tZ - currentZ, 2)) < 0.8) {
        nextState = 'idle';
        nextStateTimer = 1.2 + Math.random() * 1.5;
      }
    } else if (nextState === 'preparing') {
      // Step expansion and contraction scale cues
      pulseScale = 1.0 + Math.sin(state.clock.getElapsedTime() * 20) * 0.18;
      const dx = playerPosRef.current.x - currentX;
      fLeft = dx < 0;

      if (nextStateTimer <= 0) {
        onLaunchFireball(currentX, currentZ);
        nextState = 'idle';
        nextStateTimer = 2.0 + Math.random() * 1.0;
      }
    }

    groupRef.current.position.x = currentX;
    groupRef.current.position.z = currentZ;

    // Apply scaling
    meshRef.current.scale.set(
      (fLeft ? 2.5 : -2.5) * (nextState === 'preparing' ? 1.0 / Math.sqrt(pulseScale) : 1.0),
      2.5 * pulseScale,
      2.5
    );

    // Frame coordination: Row 0 standard (0, 1), Row 1 attack (2, 3)
    const animFrame = Math.floor(state.clock.getElapsedTime() * 6) % 2;
    const colIdx = animFrame;
    const rowIdx = (nextState === 'preparing') ? 1 : 0;

    bossTexture.offset.x = colIdx * 0.5;
    bossTexture.offset.y = (1 - rowIdx) * 0.5;

    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    if (mat) {
      if (data.isHit && data.hitTimer > 0) {
        mat.color.setRGB(10.0, 10.0, 10.0); // flash white on damage
        const rem = data.hitTimer - delta;
        setBoss((prev) => prev ? { ...prev, isHit: rem > 0, hitTimer: rem } : null);
      } else if (nextState === 'preparing') {
        const pulseRed = Math.sin(state.clock.getElapsedTime() * 35) > 0;
        mat.color.setRGB(1.0, pulseRed ? 0.2 : 0.8, pulseRed ? 0.2 : 0.8);
      } else {
        mat.color.setRGB(1.0, 1.0, 1.0);
      }
    }

    setBoss((prev) => prev ? {
      ...prev,
      x: currentX,
      z: currentZ,
      state: nextState,
      stateTimer: nextStateTimer,
      targetX: tX,
      targetZ: tZ,
      facingLeft: fLeft,
      bobTimer: nextBob
    } : null);
  });

  return (
    <group ref={groupRef} position={[data.x, data.y, data.z]}>
      {/* Ground projection shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -data.y + 0.02, 0]}>
        <ringGeometry args={[0, 1.1, 16]} />
        <meshBasicMaterial color="#0b0f19" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Boss plane mesh */}
      <Billboard follow={true}>
        <mesh ref={meshRef} position={[0, 0, 0]}>
          <planeGeometry args={[1.0, 1.0]} />
          <meshBasicMaterial
            map={bossTexture}
            transparent={true}
            depthWrite={true}
            alphaTest={0.05}
          />
        </mesh>
      </Billboard>

      {/* Boss Health Bar indicator */}
      <Billboard position={[0, 1.8, 0]}>
        <mesh>
          <planeGeometry args={[2.0, 0.18]} />
          <meshBasicMaterial color="#111827" />
        </mesh>
        <mesh position={[-1.0 + (data.hp / data.maxHp) * 1.0, 0, 0.01]}>
          <planeGeometry args={[(data.hp / data.maxHp) * 2.0, 0.12]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
      </Billboard>
    </group>
  );
};

// ---------------------------------------------------------
// 2.5D Sprite-based Enemy Character
// Chases player, attacks with red flashing, suffers 2-hit knockback,
// and flies off spinning and flashing white on defeat
// ---------------------------------------------------------
interface SlimeProps {
  data: SlimeEnemy;
  stats: PlayerStats;
  playerPosRef: React.RefObject<THREE.Vector3 | null>;
  onStatsUpdate: (stats: Partial<PlayerStats>) => void;
  setSlimes: React.Dispatch<React.SetStateAction<SlimeEnemy[]>>;
  spawnParticles: (x: number, y: number, z: number, count: number, color: string) => void;
  isPaused: boolean;
  playerInvulnTimer: React.MutableRefObject<number>;
}

const Slime: React.FC<SlimeProps> = ({
  data,
  stats,
  playerPosRef,
  onStatsUpdate,
  setSlimes,
  spawnParticles,
  isPaused,
  playerInvulnTimer
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const movementTimer = useRef<number>(Math.random() * 10);

  // Load the 4x2 enemy sprite sheet
  const enemySheet = useTexture('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439979/enemy_mp1zhh.png');
  const enemyTexture = useMemo(() => {
    const t = enemySheet.clone();
    t.repeat.set(0.25, 0.5); // 4 columns, 2 rows (0.25 x 0.5)
    t.needsUpdate = true;
    return t;
  }, [enemySheet]);

  useFrame((state, delta) => {
    if (isPaused) return;
    if (!groupRef.current || !meshRef.current || !playerPosRef.current) return;

    // 1. Handle death spin and blow out sequence (fatal 2nd hit)
    if (data.isDying) {
      const elapsed = (data.deathTimer || 0) + delta;
      
      // Fly upwards and out of screen bounds
      meshRef.current.position.y += 11.5 * delta;
      meshRef.current.rotation.z += 16 * delta; // rapid spin
      meshRef.current.scale.multiplyScalar(0.96); // shrink out
      
      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        // Flash bright white-glow
        const flash = Math.sin(elapsed * 45) > 0;
        if (flash) {
          mat.color.setRGB(10.0, 10.0, 10.0);
        } else {
          mat.color.setRGB(1.0, 1.0, 1.0);
        }
      }

      if (elapsed >= 0.7) {
        // Completely remove the enemy from state
        setSlimes((prev) => prev.filter((s) => s.id !== data.id));
      } else {
        setSlimes((prev) =>
          prev.map((s) => (s.id === data.id ? { ...s, deathTimer: elapsed } : s))
        );
      }
      return;
    }

    // 2. Handle knockback physics (1st hit recoil)
    if (data.knockbackTimer && data.knockbackTimer > 0) {
      const remaining = data.knockbackTimer - delta;
      
      const kx = data.knockbackX || 0;
      const kz = data.knockbackZ || 0;
      
      // Travel backwards and decay speed
      groupRef.current.position.x += kx * delta;
      groupRef.current.position.z += kz * delta;

      // Bound clamp
      groupRef.current.position.x = THREE.MathUtils.clamp(groupRef.current.position.x, -BOUNDARY + 1, BOUNDARY - 1);
      groupRef.current.position.z = THREE.MathUtils.clamp(groupRef.current.position.z, -BOUNDARY + 1, BOUNDARY - 1);

      setSlimes((prev) =>
        prev.map((s) =>
          s.id === data.id
            ? {
                ...s,
                x: groupRef.current!.position.x,
                z: groupRef.current!.position.z,
                knockbackTimer: remaining,
                knockbackX: kx * 0.9,
                knockbackZ: kz * 0.9
              }
            : s
        )
      );

      // Flash pure white during knockback
      const mat = meshRef.current.material as THREE.MeshBasicMaterial;
      if (mat) {
        mat.color.setRGB(10.0, 10.0, 10.0);
      }
      return;
    }

    // 3. Regular pathfinding and chasing toward player
    const dx = playerPosRef.current.x - groupRef.current.position.x;
    const dz = playerPosRef.current.z - groupRef.current.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    let isMoving = false;
    let localFacingLeft = data.facingLeft ?? true;

    if (dist < 18 && dist > 0.85) {
      const dirX = dx / dist;
      const dirZ = dz / dist;
      groupRef.current.position.x += dirX * data.speed * delta;
      groupRef.current.position.z += dirZ * data.speed * delta;
      isMoving = true;

      // Flip sprite texture based on X movement vector (default is facing left)
      if (dirX < -0.05) {
        localFacingLeft = true; // face left
      } else if (dirX > 0.05) {
        localFacingLeft = false; // face right
      }
    }

    // Border bounds clamp
    groupRef.current.position.x = THREE.MathUtils.clamp(groupRef.current.position.x, -BOUNDARY + 1, BOUNDARY - 1);
    groupRef.current.position.z = THREE.MathUtils.clamp(groupRef.current.position.z, -BOUNDARY + 1, BOUNDARY - 1);

    // Save state update
    setSlimes((prev) =>
      prev.map((s) =>
        s.id === data.id
          ? { 
              ...s, 
              x: groupRef.current!.position.x, 
              z: groupRef.current!.position.z,
              facingLeft: localFacingLeft
            }
          : s
      )
    );

    // 4. Sprite Sheet Frame Coordination
    movementTimer.current += delta;
    const animFPS = isMoving ? 8 : 4;
    const colIndex = Math.floor(movementTimer.current * animFPS) % 4;
    const rowIndex = isMoving ? 1 : 0; // Row 0 = Standing, Row 1 = Walking

    enemyTexture.offset.x = colIndex * 0.25;
    enemyTexture.offset.y = (1 - rowIndex) * 0.5;

    // Apply facing left vs right flipping scale
    meshRef.current.scale.x = localFacingLeft ? 1.4 : -1.4;
    meshRef.current.scale.y = 1.4;

    // 5. Handle standard rendering materials color flashing
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    if (mat) {
      if (data.isHit && data.hitTimer > 0) {
        // Standard recoil hit flashing (white flash)
        mat.color.setRGB(10.0, 10.0, 10.0);
        const rem = data.hitTimer - delta;
        setSlimes((prev) =>
          prev.map((s) => (s.id === data.id ? { ...s, hitTimer: rem <= 0 ? 0 : rem, isHit: rem > 0 } : s))
        );
      } else if (data.isAttacking && data.attackTimer && data.attackTimer > 0) {
        // Red color flashing during attack triggers
        const pulse = Math.sin(state.clock.elapsedTime * 30) > 0;
        if (pulse) {
          mat.color.setRGB(1.0, 0.1, 0.1); // rich cherry red
        } else {
          mat.color.setRGB(1.0, 0.5, 0.5);
        }
        const aRem = data.attackTimer - delta;
        setSlimes((prev) =>
          prev.map((s) => (s.id === data.id ? { ...s, attackTimer: aRem <= 0 ? 0 : aRem, isAttacking: aRem > 0 } : s))
        );
      } else {
        // Reset to full color texture maps
        mat.color.setRGB(1.0, 1.0, 1.0);
      }
    }

    // 6. Contact Melee Damage to Player
    if (dist < 1.1 && playerInvulnTimer.current <= 0) {
      // Trigger enemy red flashing attack state
      setSlimes((prev) =>
        prev.map((s) => (s.id === data.id ? { ...s, isAttacking: true, attackTimer: 0.45 } : s))
      );

      // Trigger Damage Player
      playerInvulnTimer.current = 1.0;
      sounds.playHurt();
      const newHp = Math.max(0, stats.hp - 10);
      onStatsUpdate({ hp: newHp, isHit: true });
      spawnParticles(playerPosRef.current.x, 1.2, playerPosRef.current.z, 10, '#ef4444');
    }
  });

  return (
    <group ref={groupRef} position={[data.x, 0, data.z]}>
      {/* Flat base shadow on ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0, 0.52, 12]} />
        <meshBasicMaterial color="#0b0f19" transparent opacity={0.35} depthWrite={false} />
      </mesh>

      {/* 2D Billboarded Enemy Mesh */}
      <Billboard follow={true}>
        <mesh ref={meshRef} position={[0, 0.65, 0]}>
          <planeGeometry args={[1.0, 1.0]} />
          <meshBasicMaterial
            map={enemyTexture}
            transparent={true}
            depthWrite={true}
            alphaTest={0.05}
          />
        </mesh>
      </Billboard>

      {/* Enemy Health Bar (Only show if hit and not dead/dying) */}
      {data.hp < data.maxHp && !data.isDying && (
        <Billboard position={[0, 1.35, 0]}>
          <mesh>
            <planeGeometry args={[0.85, 0.11]} />
            <meshBasicMaterial color="#1e293b" />
          </mesh>
          <mesh position={[-0.425 + (data.hp / data.maxHp) * 0.425, 0, 0.01]}>
            <planeGeometry args={[(data.hp / data.maxHp) * 0.85, 0.07]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </Billboard>
      )}
    </group>
  );
};

// ---------------------------------------------------------
// Main Canvas Wrapper
// ---------------------------------------------------------
export const GameCanvas: React.FC<GameCanvasProps> = ({
  stats,
  onStatsUpdate,
  isPaused,
  gameStarted,
  onGameOver,
  onGameVictory
}) => {
  // Particles List
  const [particles, setParticles] = useState<GameParticle[]>([]);

  // Magic Circle Active State
  const [activeMagicCircle, setActiveMagicCircle] = useState(false);

  // Boss & Warp & Fireball state variables
  const [slimesKilled, setSlimesKilled] = useState<number>(0);
  const [boss, setBoss] = useState<BossEnemy | null>(null);
  const [fireballs, setFireballs] = useState<FallingFireball[]>([]);
  const [warpGateActive, setWarpGateActive] = useState<boolean>(false);

  // Entities List
  const [dummies, setDummies] = useState<EnemyDummy[]>([
    { id: 'd1', x: -10, z: -10, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd2', x: 10, z: -10, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd3', x: -12, z: 12, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd4', x: 12, z: 12, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd5', x: 0, z: -18, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd6', x: -20, z: 0, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd7', x: 20, z: 0, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 },
    { id: 'd8', x: 0, z: 18, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, scaleY: 1.0 }
  ]);

  const [slimes, setSlimes] = useState<SlimeEnemy[]>([
    { id: 's1', x: -15, z: -5, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, speed: 2.1, jumpTimer: 0, jumpHeight: 0 },
    { id: 's2', x: 15, z: 5, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, speed: 2.4, jumpTimer: 0, jumpHeight: 0 },
    { id: 's3', x: -5, z: 15, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, speed: 1.8, jumpTimer: 0, jumpHeight: 0 },
    { id: 's4', x: 5, z: -15, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, speed: 2.2, jumpTimer: 0, jumpHeight: 0 },
    { id: 's5', x: 18, z: -18, hp: 100, maxHp: 100, isHit: false, hitTimer: 0, speed: 2.0, jumpTimer: 0, jumpHeight: 0 }
  ]);

  // Coordinate tracking for other systems to follow smoothly
  const playerPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const playerInvulnTimer = useRef<number>(0);

  // Particles generator
  const spawnParticles = useCallback((x: number, y: number, z: number, count: number, color: string) => {
    const newParticles: GameParticle[] = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.2;
      newParticles.push({
        id: `${Date.now()}-${Math.random()}`,
        x,
        y,
        z,
        vx: Math.cos(angle) * speed,
        vy: color === '#10b981' ? (1.5 + Math.random() * 2.5) : (3.0 + Math.random() * 5.0), // upward velocity
        vz: Math.sin(angle) * speed,
        color,
        size: color === '#10b981' ? (0.05 + Math.random() * 0.08) : (0.12 + Math.random() * 0.18),
        life: 1.0,
        maxLife: color === '#10b981' ? (0.8 + Math.random() * 0.6) : (0.4 + Math.random() * 0.4),
      });
    }
    setParticles((prev) => [...prev, ...newParticles].slice(-75)); // clamp for smooth rendering
  }, []);

  const handleParticleComplete = useCallback((id: string) => {
    setParticles((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleFireballExplode = useCallback((id: string) => {
    setFireballs((prev) => prev.filter((fb) => fb.id !== id));
  }, []);

  const handleBossLaunchFireball = useCallback((bx: number, bz: number) => {
    const count = 1 + Math.floor(Math.random() * 2);
    const newFbs: FallingFireball[] = [];
    const playerX = playerPosRef.current ? playerPosRef.current.x : 0;
    const playerZ = playerPosRef.current ? playerPosRef.current.z : 0;

    for (let i = 0; i < count; i++) {
      const tX = playerX + (Math.random() - 0.5) * 5.5;
      const tZ = playerZ + (Math.random() - 0.5) * 5.5;
      newFbs.push({
        id: `fb-${Date.now()}-${Math.random()}-${i}`,
        x: bx,
        z: bz,
        y: 12,
        targetX: tX,
        targetZ: tZ,
        speedY: 5.5,
        warningDuration: 1.5,
        elapsed: 0
      });
    }
    setFireballs((prev) => [...prev, ...newFbs]);
  }, []);

  // Periodic random slime spawning from all directions (perimeter) every 1-3 seconds
  useEffect(() => {
    if (!gameStarted || isPaused) return;

    // Do not spawn regular slimes if warp gate is active (victory path)
    if (warpGateActive) return;

    let spawnTimeout: NodeJS.Timeout;

    const tickAndSpawn = () => {
      // Determine a spawn position on the map boundary (perimeter)
      const edge = Math.floor(Math.random() * 4);
      let sx = 0;
      let sz = 0;
      const offset = (Math.random() - 0.5) * (MAP_SIZE - 4);

      if (edge === 0) { // Top edge
        sx = offset;
        sz = -BOUNDARY + 2;
      } else if (edge === 1) { // Bottom edge
        sx = offset;
        sz = BOUNDARY - 2;
      } else if (edge === 2) { // Left edge
        sx = -BOUNDARY + 2;
        sz = offset;
      } else { // Right edge
        sx = BOUNDARY - 2;
        sz = offset;
      }

      // Limit concurrent slimes to 15 to prevent rendering lag
      setSlimes((prev) => {
        if (prev.length >= 15) return prev;

        const newSlime: SlimeEnemy = {
          id: `slime-spawned-${Date.now()}-${Math.random()}`,
          x: sx,
          z: sz,
          hp: 100,
          maxHp: 100,
          isHit: false,
          hitTimer: 0,
          speed: 1.8 + Math.random() * 1.2,
          jumpTimer: 0,
          jumpHeight: 0
        };
        return [...prev, newSlime];
      });

      // Schedule next spawn in 1-3 seconds
      const nextDelay = 1000 + Math.random() * 2000; // 1 to 3 seconds
      spawnTimeout = setTimeout(tickAndSpawn, nextDelay);
    };

    // Start the spawning chain
    const initialDelay = 1000 + Math.random() * 2000;
    spawnTimeout = setTimeout(tickAndSpawn, initialDelay);

    return () => clearTimeout(spawnTimeout);
  }, [gameStarted, isPaused, warpGateActive]);

  // Trigger Boss Spawning when 10+ slimes are killed
  useEffect(() => {
    if (slimesKilled >= 10 && !boss && !warpGateActive && gameStarted) {
      // Spawn Boss near the top center area
      const newBoss: BossEnemy = {
        id: 'boss-arena',
        x: 0,
        z: -12,
        y: 2.5,
        hp: 120, // 120 Max HP
        maxHp: 120,
        state: 'idle',
        stateTimer: 2.0,
        targetX: 0,
        targetZ: -12,
        isHit: false,
        hitTimer: 0,
        scalePulse: 1.0,
        facingLeft: true,
        bobTimer: 0
      };
      setBoss(newBoss);
    }
  }, [slimesKilled, boss, warpGateActive, gameStarted]);

  // Monitor Player Death
  useEffect(() => {
    if (stats.hp <= 0 && gameStarted) {
      onGameOver();
    }
  }, [stats.hp, gameStarted]);

  // Custom visual decor props: Floating low-poly rocks and trees in the arena
  const landscapeDecor = useMemo(() => {
    const items = [];
    const seedPoints = [
      { x: -14, z: 5, r: 1.5, type: 'rock' },
      { x: 16, z: -12, r: 1.2, type: 'rock' },
      { x: -5, z: -14, r: 1.8, type: 'rock' },
      { x: 8, z: 15, r: 1.4, type: 'rock' },
      { x: -18, z: -15, r: 2.2, type: 'tree' },
      { x: 18, z: 18, r: 2.0, type: 'tree' },
    ];

    for (let i = 0; i < seedPoints.length; i++) {
      const p = seedPoints[i];
      if (p.type === 'rock') {
        items.push(
          <mesh key={`rock-${i}`} position={[p.x, 0.4, p.z]} castShadow receiveShadow>
            <dodecahedronGeometry args={[p.r]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
        );
      } else {
        items.push(
          <group key={`tree-${i}`} position={[p.x, 0, p.z]}>
            <mesh position={[0, 0.8, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.28, 1.6, 6]} />
              <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.3, 0]} castShadow>
              <coneGeometry args={[1.4, 2.2, 5]} />
              <meshStandardMaterial color="#065f46" roughness={0.85} />
            </mesh>
          </group>
        );
      }
    }
    return items;
  }, []);

  // Random static positions for the interactive grass patches
  const grassDecor = useMemo(() => {
    const list = [];
    for (let i = 0; i < 50; i++) {
      // Deterministic pseudo-random generation based on index to avoid layout jumps
      const gx = (Math.sin(i * 927.41) * 0.5 + 0.5) * (MAP_SIZE - 4) - (MAP_SIZE / 2 - 2);
      const gz = (Math.cos(i * 382.89) * 0.5 + 0.5) * (MAP_SIZE - 4) - (MAP_SIZE / 2 - 2);
      
      // Do not spawn immediately on the player's starting location at center 0,0
      const startDist = Math.sqrt(gx * gx + gz * gz);
      if (startDist > 3.0) {
        list.push({
          id: `grass-${i}`,
          x: gx,
          z: gz,
          scale: 0.85 + Math.abs(Math.sin(i)) * 0.4
        });
      }
    }
    return list;
  }, []);

  return (
    <div className="w-full h-full relative" id="threejs-canvas-container">
      <Canvas
        shadows
        camera={{ position: [0, 11, 14], fov: 46 }}
        gl={{ antialias: true }}
      >
        {/* Sky Background Color & Fog */}
        <color attach="background" args={['#0c101a']} />
        <fog attach="fog" args={['#0c101a', 15, 33]} />

        {/* Ambient & Directional Lights */}
        <ambientLight intensity={1.4} color="#e0f2fe" />
        <directionalLight
          position={[15, 24, 10]}
          intensity={1.8}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-far={60}
          shadow-camera-left={-26}
          shadow-camera-right={26}
          shadow-camera-top={26}
          shadow-camera-bottom={-26}
          color="#fef08a"
        />

        {/* Textured Ground */}
        <Ground textureUrl="https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png" />

        {/* Boundary Fence walls */}
        <Fence />

        {/* Forest / Rocky Decor */}
        {landscapeDecor}

        {/* Interactive Grass Patches */}
        {grassDecor.map((g) => (
          <InteractiveGrass
            key={g.id}
            x={g.x}
            z={g.z}
            scale={g.scale}
            playerPosRef={playerPosRef}
          />
        ))}

        {/* Magic Glowing Circle effect under player */}
        <MagicCircle playerPosRef={playerPosRef} active={activeMagicCircle} />

        {/* Game Controller to handle Keyboard movement & Sprite sheet parsing */}
        <GameController
          stats={stats}
          onStatsUpdate={onStatsUpdate}
          isPaused={isPaused}
          gameStarted={gameStarted}
          onGameOver={onGameOver}
          spawnParticles={spawnParticles}
          playerPosRef={playerPosRef}
          activeMagicCircle={activeMagicCircle}
          setActiveMagicCircle={setActiveMagicCircle}
          dummies={dummies}
          setDummies={setDummies}
          slimes={slimes}
          setSlimes={setSlimes}
          boss={boss}
          setBoss={setBoss}
          onSlimeDefeated={(count) => setSlimesKilled((prev) => prev + count)}
          setWarpGateActive={setWarpGateActive}
        />

        {/* Warp Gate Ending Portal */}
        <WarpGate
          active={warpGateActive}
          playerPosRef={playerPosRef}
          onEnter={onGameVictory || (() => {})}
        />

        {/* Boss Enemy */}
        {boss && (
          <Boss
            data={boss}
            isPaused={isPaused}
            setBoss={setBoss}
            playerPosRef={playerPosRef}
            onLaunchFireball={handleBossLaunchFireball}
            spawnParticles={spawnParticles}
          />
        )}

        {/* Falling Fireballs list */}
        {fireballs.map((fb) => (
          <Fireball
            key={fb.id}
            data={fb}
            isPaused={isPaused}
            playerPosRef={playerPosRef}
            onStatsUpdate={onStatsUpdate}
            playerInvulnTimer={playerInvulnTimer}
            spawnParticles={spawnParticles}
            onExplode={handleFireballExplode}
            playerHP={stats.hp}
          />
        ))}

        {/* Training Dummies list */}
        {dummies.map((dummy) => (
          <TrainingDummy key={dummy.id} data={dummy} setDummies={setDummies} />
        ))}

        {/* Squishy Slime enemies list */}
        {slimes.map((slime) => (
          <Slime
            key={slime.id}
            data={slime}
            stats={stats}
            playerPosRef={playerPosRef}
            onStatsUpdate={onStatsUpdate}
            setSlimes={setSlimes}
            spawnParticles={spawnParticles}
            isPaused={isPaused}
            playerInvulnTimer={playerInvulnTimer}
          />
        ))}

        {/* Particles rendering */}
        {particles.map((p) => (
          <Particle key={p.id} data={p} onComplete={handleParticleComplete} />
        ))}
      </Canvas>
    </div>
  );
};
