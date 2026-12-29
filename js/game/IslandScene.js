import {
  drawOceanBackground,
  drawIsland,
  drawShip,
  drawSelectionIndicator,
  drawWaypointMarker,
  drawProjectile,
  drawHazard,
} from './Visuals.js';

/**
 * Single-screen 2D strategy arena with ocean backdrop, islands, ships,
 * selection indicators, and water wake effects.
 */
export class IslandScene {
  constructor(sound = null) {
    this.sound = sound;
    this.loadLevel(1);
  }

  resetLevel1() {
    this.loadLevel(1);
  }

  loadLevel(levelNumber = 1) {
    this.time = 0;
    this.level = levelNumber;
    this.score = 0;
    this.gameStatus = 'playing'; // 'playing' | 'won' | 'lost'
    this.tutorialStep = -1;
    this.wasPointerDown = false;

    if (levelNumber === 2) {
      this.timeRemaining = 210;
      this.islands = [
        { id: 'home-base', x: 200, y: 500, radius: 68, owner: 'player', hasFort: true },
        { id: 'west-outpost', x: 220, y: 190, radius: 46, owner: 'player', hasFort: false },
        { id: 'central-atoll', x: 640, y: 360, radius: 64, owner: 'neutral', hasFort: true },
        { id: 'north-shoal', x: 620, y: 135, radius: 42, owner: 'neutral', hasFort: false },
        { id: 'south-cay', x: 680, y: 585, radius: 44, owner: 'neutral', hasFort: false },
        { id: 'east-bastion', x: 1030, y: 530, radius: 54, owner: 'enemy', hasFort: true },
        { id: 'enemy-citadel', x: 1050, y: 200, radius: 74, owner: 'enemy', hasFort: true },
      ];
      this.maxFleetSize = 4;
      this.reserveFleet = [
        { id: 'frigate-2', speed: 230, hp: 100, maxHp: 100 },
        { id: 'scout-1', speed: 275, hp: 75, maxHp: 75 },
      ];
      this.ships = [
        { id: 'flagship', x: 320, y: 460, angle: -0.3, speed: 210, hp: 140, maxHp: 140, owner: 'player', target: null, fireCooldown: 0 },
        { id: 'frigate-1', x: 310, y: 550, angle: -0.2, speed: 230, hp: 100, maxHp: 100, owner: 'player', target: null, fireCooldown: 0 },
        { id: 'raider-1', x: 930, y: 200, angle: 3.0, speed: 175, hp: 115, maxHp: 115, owner: 'enemy', homeIslandId: 'enemy-citadel', target: null, fireCooldown: 0 },
        { id: 'raider-2', x: 950, y: 270, angle: 2.9, speed: 175, hp: 105, maxHp: 105, owner: 'enemy', homeIslandId: 'enemy-citadel', target: null, fireCooldown: 0 },
        { id: 'raider-3', x: 920, y: 520, angle: 3.1, speed: 175, hp: 110, maxHp: 110, owner: 'enemy', homeIslandId: 'east-bastion', target: null, fireCooldown: 0 },
        { id: 'raider-4', x: 1080, y: 360, angle: 3.0, speed: 185, hp: 95, maxHp: 95, owner: 'enemy', homeIslandId: 'east-bastion', target: null, fireCooldown: 0 },
      ];
      this.hazards = [
        { x: 430, y: 360, radius: 58, type: 'storm' },
        { x: 830, y: 210, radius: 52, type: 'minefield' },
        { x: 830, y: 510, radius: 52, type: 'minefield' },
        { x: 440, y: 180, radius: 48, type: 'storm' },
      ];
    } else {
      this.timeRemaining = 180;
      this.islands = [
        { id: 'home-base', x: 240, y: 360, radius: 68, owner: 'player', hasFort: true },
        { id: 'central-atoll', x: 560, y: 260, radius: 56, owner: 'neutral', hasFort: false },
        { id: 'north-shoal', x: 640, y: 500, radius: 48, owner: 'neutral', hasFort: false },
        { id: 'enemy-citadel', x: 1020, y: 360, radius: 68, owner: 'enemy', hasFort: true },
      ];
      this.maxFleetSize = 3;
      this.reserveFleet = [
        { id: 'scout-1', speed: 275, hp: 75, maxHp: 75 },
      ];
      this.ships = [
        { id: 'flagship', x: 350, y: 330, angle: 0, speed: 210, hp: 140, maxHp: 140, owner: 'player', target: null, fireCooldown: 0 },
        { id: 'frigate-1', x: 350, y: 410, angle: 0, speed: 230, hp: 100, maxHp: 100, owner: 'player', target: null, fireCooldown: 0 },
        { id: 'raider-1', x: 910, y: 300, angle: 3.1, speed: 165, hp: 105, maxHp: 105, owner: 'enemy', homeIslandId: 'enemy-citadel', target: null, fireCooldown: 0 },
        { id: 'raider-2', x: 910, y: 420, angle: 3.1, speed: 165, hp: 95, maxHp: 95, owner: 'enemy', homeIslandId: 'enemy-citadel', target: null, fireCooldown: 0 },
      ];
      this.hazards = [
        { x: 410, y: 490, radius: 56, type: 'storm' },
        { x: 790, y: 240, radius: 48, type: 'minefield' },
      ];
    }

    this.selectedShip = this.ships[0];
    this.selectedIsland = null;
    this.wakes = [];
    this.projectiles = [];
    this.tapRipples = [];
    this.explosions = [];
    this.damageTexts = [];
  }

  /**
   * @param {number} dt
   * @param {import('../engine/InputManager.js').InputManager} input
   */
  update(dt, input) {
    if (this.gameStatus !== 'playing') return;
    this.time += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    // Handle pointer click/tap for ship selection, island selection, or waypoint order
    if (input.pointer.isDown && !this.wasPointerDown) {
      const px = input.pointer.x;
      const py = input.pointer.y;
      this.tapRipples.push({ x: px, y: py, radius: 6, life: 0.35, maxLife: 0.35 });

      const clickedShip = this.ships.find(
        (s) => s.owner === 'player' && Math.hypot(s.x - px, s.y - py) <= 28
      );
      const clickedIsland = this.islands.find(
        (isl) => Math.hypot(isl.x - px, isl.y - py) <= isl.radius + 10
      );

      if (clickedShip) {
        this.selectedShip = clickedShip;
        this.selectedIsland = null;
        if (this.sound) this.sound.playSelect();
      } else if (clickedIsland) {
        this.selectedIsland = clickedIsland;
        this.selectedShip = null;
        if (this.sound) this.sound.playSelect();
      } else if (this.selectedShip) {
        this.selectedShip.target = {
          x: Math.max(24, Math.min(1256, px)),
          y: Math.max(24, Math.min(696, py)),
        };
        if (this.sound) this.sound.playMove();
      }
    }
    this.wasPointerDown = input.pointer.isDown;

    // Keyboard movement for the selected ship
    if (this.selectedShip) {
      let dx = 0;
      let dy = 0;
      if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) dy -= 1;
      if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) dy += 1;
      if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) dx -= 1;
      if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) dx += 1;

      if (dx !== 0 || dy !== 0) {
        this.selectedShip.target = null;
        const len = Math.hypot(dx, dy);
        const vx = (dx / len) * this.selectedShip.speed * dt;
        const vy = (dy / len) * this.selectedShip.speed * dt;
        this.selectedShip.x += vx;
        this.selectedShip.y += vy;
        this.selectedShip.angle = Math.atan2(vy, vx);
        this._spawnWake(this.selectedShip);
      }
    }

    // Update enemy AI & ship movement
    for (const ship of this.ships) {
      ship.fireCooldown = Math.max(0, ship.fireCooldown - dt);

      if (ship.owner === 'enemy') {
        this._updateEnemyAI(ship);
      }

      if (ship.target) {
        const dx = ship.target.x - ship.x;
        const dy = ship.target.y - ship.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          ship.target = null;
          this.hazards = [
        { x: 430, y: 360, radius: 58, type: 'storm' },
        { x: 830, y: 210, radius: 52, type: 'minefield' },
        { x: 830, y: 510, radius: 52, type: 'minefield' },
        { x: 440, y: 180, radius: 48, type: 'storm' },
      ];
    } else {
          const desiredAngle = Math.atan2(dy, dx);
          ship.angle = this._rotateToward(ship.angle, desiredAngle, 6.5 * dt);
          const speedMult = this._getHazardSpeedMultiplier(ship);
          const step = Math.min(ship.speed * speedMult * dt, dist);
          ship.x += (dx / dist) * step;
          ship.y += (dy / dist) * step;
          this._spawnWake(ship);
        }
      }

      // Keep ships outside island landmasses
      for (const island of this.islands) {
        const ix = ship.x - island.x;
        const iy = ship.y - island.y;
        const dist = Math.hypot(ix, iy);
        const minDist = island.radius + 20;
        if (dist > 0 && dist < minDist) {
          ship.x = island.x + (ix / dist) * minDist;
          ship.y = island.y + (iy / dist) * minDist;
        }
      }

      // Clamp ships inside the 1280x720 playable arena
      ship.x = Math.max(24, Math.min(1256, ship.x));
      ship.y = Math.max(24, Math.min(696, ship.y));

      // Auto-fire at nearest opposing ship within range
      this._tryAutoFire(ship);

      // Apply hazard damage
      for (const hazard of this.hazards) {
        if (Math.hypot(ship.x - hazard.x, ship.y - hazard.y) <= hazard.radius) {
          const dps = hazard.type === 'minefield' ? 14 : 6;
          ship.hp -= dps * dt;
        }
      }
    }

    // Update projectiles & check hits
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let hit = false;
      for (const ship of this.ships) {
        if (ship.owner !== p.owner && Math.hypot(ship.x - p.x, ship.y - p.y) <= 18) {
          ship.hp -= p.damage;
          this.explosions.push({ x: p.x, y: p.y, radius: 6, maxRadius: 22, life: 0.3, maxLife: 0.3, color: p.owner === 'player' ? '#7dd3fc' : '#fca5a5' });
          this.damageTexts.push({ x: ship.x, y: ship.y - 26, text: `-${p.damage}`, life: 0.7, maxLife: 0.7, color: '#fef08a' });
          if (ship.hp <= 0) {
            if (ship.owner === 'enemy') this.score += 100;
            this.explosions.push({ x: ship.x, y: ship.y, radius: 10, maxRadius: 42, life: 0.5, maxLife: 0.5, color: '#fb923c' });
          }
          hit = true;
          break;
        }
      }

      if (hit || p.life <= 0) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update island capture progress & fort defense
    this._updateIslandCapture(dt);
    this._updateIslandDefense(dt);

    // Update explosions & floating damage numbers
    for (let i = this.explosions.length - 1; i >= 0; i -= 1) {
      const e = this.explosions[i];
      e.life -= dt;
      e.radius += ((e.maxRadius - e.radius) * 8) * dt;
      if (e.life <= 0) this.explosions.splice(i, 1);
    }
    for (let i = this.damageTexts.length - 1; i >= 0; i -= 1) {
      const d = this.damageTexts[i];
      d.life -= dt;
      d.y -= 24 * dt;
      if (d.life <= 0) this.damageTexts.splice(i, 1);
    }

    // Remove destroyed ships
    this.ships = this.ships.filter((s) => s.hp > 0);
    if (this.selectedShip && !this.ships.includes(this.selectedShip)) {
      this.selectedShip = this.ships.find((s) => s.owner === 'player') || null;
    }

    // Check win / lose conditions
    const allCaptured = this.islands.every((isl) => isl.owner === 'player');
    const playerShipsLeft = this.ships.some((s) => s.owner === 'player') || this.reserveFleet.length > 0;
    if (allCaptured) {
      const timeBonus = Math.ceil(this.timeRemaining) * 5;
      const survivingShips = this.ships.filter((s) => s.owner === 'player').length;
      const fleetBonus = survivingShips * 100;
      this.score += timeBonus + fleetBonus;
      this.gameStatus = 'won';
    } else if (this.timeRemaining <= 0 || !playerShipsLeft) {
      this.gameStatus = 'lost';
    }

    // Update wake particles
    for (let i = this.wakes.length - 1; i >= 0; i -= 1) {
      const w = this.wakes[i];
      w.life -= dt;
      w.radius += 14 * dt;
      if (w.life <= 0) {
        this.wakes.splice(i, 1);
      }
    }

    // Update tap/click ripples
    for (let i = this.tapRipples.length - 1; i >= 0; i -= 1) {
      const r = this.tapRipples[i];
      r.life -= dt;
      r.radius += 48 * dt;
      if (r.life <= 0) {
        this.tapRipples.splice(i, 1);
      }
    }
  }

  _updateIslandDefense(dt) {
    for (const island of this.islands) {
      if (!island.hasFort || island.owner === 'neutral') continue;
      island.fireCooldown = Math.max(0, (island.fireCooldown || 0) - dt);
      if (island.fireCooldown > 0) continue;

      const defenseRange = island.radius + 140;
      const target = this.ships.find(
        (s) => s.owner !== island.owner && Math.hypot(s.x - island.x, s.y - island.y) <= defenseRange
      );
      if (!target) continue;

      const angle = Math.atan2(target.y - island.y, target.x - island.x);
      this.projectiles.push({
        x: island.x + Math.cos(angle) * 20,
        y: island.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * 340,
        vy: Math.sin(angle) * 340,
        owner: island.owner,
        damage: 12,
        life: 0.75,
      });
      island.fireCooldown = 1.4;
    }
  }

  _updateIslandCapture(dt) {
    for (const island of this.islands) {
      if (island.captureProgress === undefined) {
        island.captureProgress = 0;
        island.capturingOwner = null;
      }

      const captureRange = island.radius + 75;
      let playerCount = 0;
      let enemyCount = 0;

      for (const ship of this.ships) {
        if (Math.hypot(ship.x - island.x, ship.y - island.y) <= captureRange) {
          if (ship.owner === 'player') playerCount += 1;
          else if (ship.owner === 'enemy') enemyCount += 1;
        }
      }

      if (playerCount > 0 && enemyCount === 0 && island.owner !== 'player') {
        if (island.capturingOwner !== 'player') {
          island.capturingOwner = 'player';
          island.captureProgress = 0;
        }
        island.captureProgress = Math.min(100, island.captureProgress + 28 * playerCount * dt);
        if (island.captureProgress >= 100) {
          island.owner = 'player';
          island.captureProgress = 0;
          island.capturingOwner = null;
          this.score += 250;
          this.explosions.push({ x: island.x, y: island.y, radius: island.radius, maxRadius: island.radius + 55, life: 0.6, maxLife: 0.6, color: '#38bdf8' });
          if (this.sound) this.sound.playCapture();
        }
      } else if (enemyCount > 0 && playerCount === 0 && island.owner !== 'enemy') {
        if (island.capturingOwner !== 'enemy') {
          island.capturingOwner = 'enemy';
          island.captureProgress = 0;
        }
        island.captureProgress = Math.min(100, island.captureProgress + 25 * enemyCount * dt);
        if (island.captureProgress >= 100) {
          island.owner = 'enemy';
          island.captureProgress = 0;
          island.capturingOwner = null;
        }
      } else if (playerCount === 0 && enemyCount === 0 && island.captureProgress > 0) {
        island.captureProgress = Math.max(0, island.captureProgress - 15 * dt);
        if (island.captureProgress === 0) {
          island.capturingOwner = null;
        }
      }
    }
  }

  _updateEnemyAI(enemy) {
    const home = this.islands.find((isl) => isl.id === enemy.homeIslandId);
    const playerShips = this.ships.filter((s) => s.owner === 'player');
    if (playerShips.length === 0) return;

    // Level 2: Prioritize defending any enemy island currently under capture
    if (this.level >= 2) {
      const threatenedIsland = this.islands.find(
        (isl) => isl.owner === 'enemy' && isl.capturingOwner === 'player' && isl.captureProgress > 10
      );
      if (threatenedIsland) {
        const distToThreat = Math.hypot(threatenedIsland.x - enemy.x, threatenedIsland.y - enemy.y);
        if (distToThreat <= 420) {
          enemy.target = { x: threatenedIsland.x, y: threatenedIsland.y };
          return;
        }
      }
    }

    // Find nearest player ship
    let nearest = null;
    let nearestDist = Infinity;
    for (const p of playerShips) {
      const d = Math.hypot(p.x - enemy.x, p.y - enemy.y);
      const dHome = home ? Math.hypot(p.x - home.x, p.y - home.y) : Infinity;
      const threatDist = Math.min(d, dHome);
      if (threatDist < nearestDist) {
        nearestDist = threatDist;
        nearest = p;
      }
    }

    const aggroRange = this.level >= 2 ? 260 : 220;
    const engageDist = 115;

    if (nearest && nearestDist <= aggroRange) {
      const distToPlayer = Math.hypot(nearest.x - enemy.x, nearest.y - enemy.y);
      if (distToPlayer > engageDist) {
        enemy.target = { x: nearest.x, y: nearest.y };
      } else {
        enemy.target = null;
        enemy.angle = Math.atan2(nearest.y - enemy.y, nearest.x - enemy.x);
      }
    } else if (home) {
      // Patrol around home island
      const orbitAngle = this.time * 0.55 + (enemy.id === 'raider-3' || enemy.id === 'raider-4' ? Math.PI : 0);
      const orbitRadius = home.radius + 55;
      enemy.target = {
        x: home.x + Math.cos(orbitAngle) * orbitRadius,
        y: home.y + Math.sin(orbitAngle) * orbitRadius,
      };
    }
  }

  _tryAutoFire(ship) {
    if (ship.fireCooldown > 0) return;
    const attackRange = 160;
    const target = this.ships.find(
      (other) => other.owner !== ship.owner && Math.hypot(other.x - ship.x, other.y - ship.y) <= attackRange
    );
    if (!target) return;

    const angle = Math.atan2(target.y - ship.y, target.x - ship.x);
    const projSpeed = 380;
    this.projectiles.push({
      x: ship.x + Math.cos(angle) * 18,
      y: ship.y + Math.sin(angle) * 18,
      vx: Math.cos(angle) * projSpeed,
      vy: Math.sin(angle) * projSpeed,
      owner: ship.owner,
      damage: 14,
      life: 0.7,
    });
    ship.fireCooldown = ship.owner === 'player' ? 0.75 : 0.95;
    if (this.sound) this.sound.playCannon();
  }

  getHudState() {
    const fleet = this.getFleetStatus();
    const enemyFleet = this.ships.filter((s) => s.owner === 'enemy').length;
    const capturedIslands = this.islands.filter((isl) => isl.owner === 'player').length;
    const remainingIslands = this.islands.length - capturedIslands;
    return {
      level: this.level,
      timeRemaining: this.timeRemaining,
      score: this.score,
      playerFleet: fleet.active,
      maxFleet: fleet.max,
      reserveFleet: fleet.reserve,
      enemyFleet,
      capturedIslands,
      remainingIslands,
      canDeploy: fleet.canDeploy,
    };
  }

  getFleetStatus() {
    const active = this.ships.filter((s) => s.owner === 'player').length;
    const reserve = this.reserveFleet.length;
    const hasPlayerIsland = this.selectedIsland && this.selectedIsland.owner === 'player';
    return {
      active,
      max: this.maxFleetSize,
      reserve,
      canDeploy: active < this.maxFleetSize && reserve > 0 && Boolean(hasPlayerIsland),
    };
  }

  deployReserveShip() {
    const status = this.getFleetStatus();
    if (!status.canDeploy) return false;

    const template = this.reserveFleet.shift();
    const island = this.selectedIsland;
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = island.radius + 32;

    const newShip = {
      ...template,
      x: Math.max(24, Math.min(1256, island.x + Math.cos(spawnAngle) * spawnDist)),
      y: Math.max(24, Math.min(696, island.y + Math.sin(spawnAngle) * spawnDist)),
      angle: spawnAngle,
      owner: 'player',
      target: null,
      fireCooldown: 0,
    };

    this.ships.push(newShip);
    this.selectedShip = newShip;
    this.selectedIsland = null;
    return true;
  }

  _getHazardSpeedMultiplier(ship) {
    for (const hazard of this.hazards) {
      if (hazard.type === 'storm' && Math.hypot(ship.x - hazard.x, ship.y - hazard.y) <= hazard.radius) {
        return 0.55;
      }
    }
    return 1;
  }

  _rotateToward(current, target, maxDelta) {
    let diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= maxDelta) return target;
    return current + Math.sign(diff) * maxDelta;
  }

  _renderTutorialGuide(ctx) {
    if (this.tutorialStep < 0) return;
    let target = null;
    if (this.tutorialStep === 0) target = this.ships.find((s) => s.owner === 'player');
    else if (this.tutorialStep === 1 || this.tutorialStep === 4) target = this.islands.find((i) => i.owner === 'player');
    else if (this.tutorialStep === 2) target = { x: 480, y: 360, radius: 24 };
    else if (this.tutorialStep === 3) target = this.islands.find((i) => i.owner === 'neutral');
    else if (this.tutorialStep === 5) target = this.islands.find((i) => i.owner === 'enemy');

    if (!target) return;
    const pulse = 1 + Math.sin(this.time * 5) * 0.12;
    const r = ((target.radius || 22) + 26) * pulse;
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _spawnWake(ship) {
    if (Math.random() > 0.35) return;
    this.wakes.push({
      x: ship.x - Math.cos(ship.angle) * 16,
      y: ship.y - Math.sin(ship.angle) * 16,
      radius: 4,
      life: 0.65,
      maxLife: 0.65,
    });
  }

  /**
   * @param {import('../engine/Renderer.js').Renderer} renderer
   * @param {boolean} isPaused
   */
  render(renderer, isPaused) {
    const { width, height, ctx } = renderer;

    drawOceanBackground(ctx, width, height, this.time);

    // Ocean hazards (storms & minefields)
    for (const hazard of this.hazards) {
      drawHazard(ctx, hazard, this.time);
    }

    // Water wake particles
    for (const w of this.wakes) {
      const alpha = Math.max(0, w.life / w.maxLife) * 0.45;
      ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Islands
    for (const island of this.islands) {
      drawIsland(ctx, island, this.time);
    }

    // Selected island indicator
    if (this.selectedIsland) {
      const isl = this.selectedIsland;
      const colorMap = { player: '#38bdf8', enemy: '#f87171', neutral: '#cbd5e1' };
      const label = `${isl.id.toUpperCase()} (${isl.owner.toUpperCase()})`;
      drawSelectionIndicator(
        ctx,
        isl.x,
        isl.y,
        isl.radius + 22,
        this.time,
        colorMap[isl.owner] || '#cbd5e1',
        label
      );
    }

    // Waypoint & selected ship indicator
    if (this.selectedShip) {
      if (this.selectedShip.target) {
        drawWaypointMarker(ctx, this.selectedShip.target.x, this.selectedShip.target.y, this.time);
      }
      const shipLabel = `${this.selectedShip.id.toUpperCase()} (${this.selectedShip.hp}/${this.selectedShip.maxHp})`;
      drawSelectionIndicator(ctx, this.selectedShip.x, this.selectedShip.y, 26, this.time, '#38bdf8', shipLabel);
    }

    // Tap / click ripples
    for (const r of this.tapRipples) {
      const alpha = Math.max(0, r.life / r.maxLife) * 0.65;
      ctx.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Visual guidance ring for active tutorial step
    this._renderTutorialGuide(ctx);

    // Ships
    for (const ship of this.ships) {
      drawShip(ctx, ship);
    }

    // Projectiles
    for (const proj of this.projectiles) {
      drawProjectile(ctx, proj);
    }

    // Impact & destruction explosions
    for (const e of this.explosions) {
      const alpha = Math.max(0, e.life / e.maxLife) * 0.8;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating damage numbers
    for (const d of this.damageTexts) {
      const alpha = Math.max(0, d.life / d.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      renderer.drawText(d.text, d.x, d.y, {
        color: d.color,
        font: 'bold 13px system-ui, sans-serif',
        align: 'center',
        baseline: 'bottom',
      });
      ctx.restore();
    }

    if (this.gameStatus !== 'playing') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.fillRect(0, 0, width, height);
      const title = this.gameStatus === 'won' ? 'VICTORY! LEVEL 1 COMPLETE' : 'DEFEAT';
      const color = this.gameStatus === 'won' ? '#38bdf8' : '#f87171';
      renderer.drawText(title, width / 2, height / 2 - 16, {
        color,
        font: 'bold 40px system-ui, sans-serif',
        align: 'center',
        baseline: 'middle',
      });
      renderer.drawText(`Final Score: ${this.score}`, width / 2, height / 2 + 28, {
        color: '#f8fafc',
        font: '20px system-ui, sans-serif',
        align: 'center',
        baseline: 'middle',
      });
    } else if (isPaused) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(0, 0, width, height);
      renderer.drawText('PAUSED', width / 2, height / 2, {
        font: 'bold 42px system-ui, sans-serif',
        align: 'center',
        baseline: 'middle',
      });
    }
  }
}
