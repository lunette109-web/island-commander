import {
  drawOceanBackground,
  drawIsland,
  drawShip,
  drawSelectionIndicator,
  drawWaypointMarker,
} from './Visuals.js';

/**
 * Single-screen 2D strategy arena with ocean backdrop, islands, ships,
 * selection indicators, and water wake effects.
 */
export class IslandScene {
  constructor() {
    this.time = 0;
    this.wasPointerDown = false;

    this.islands = [
      { id: 'home-base', x: 230, y: 520, radius: 74, owner: 'player', hasFort: true },
      { id: 'west-outpost', x: 250, y: 190, radius: 48, owner: 'player', hasFort: false },
      { id: 'central-atoll', x: 640, y: 360, radius: 66, owner: 'neutral', hasFort: true },
      { id: 'north-shoal', x: 620, y: 135, radius: 42, owner: 'neutral', hasFort: false },
      { id: 'south-cay', x: 700, y: 585, radius: 45, owner: 'neutral', hasFort: false },
      { id: 'enemy-citadel', x: 1040, y: 210, radius: 76, owner: 'enemy', hasFort: true },
      { id: 'east-bastion', x: 1010, y: 530, radius: 52, owner: 'enemy', hasFort: false },
    ];

    // Player's limited fleet (4 ships) + enemy patrol
    this.ships = [
      { id: 'flagship', x: 350, y: 470, angle: -0.4, speed: 210, hp: 140, maxHp: 140, owner: 'player', target: null },
      { id: 'frigate-1', x: 310, y: 560, angle: -0.2, speed: 230, hp: 100, maxHp: 100, owner: 'player', target: null },
      { id: 'frigate-2', x: 400, y: 550, angle: -0.5, speed: 230, hp: 100, maxHp: 100, owner: 'player', target: null },
      { id: 'scout-1', x: 350, y: 260, angle: 0.1, speed: 275, hp: 75, maxHp: 75, owner: 'player', target: null },
      { id: 'raider-1', x: 920, y: 220, angle: 2.6, speed: 170, hp: 110, maxHp: 110, owner: 'enemy', target: null },
    ];

    this.selectedShip = this.ships[0];
    this.wakes = [];
  }

  /**
   * @param {number} dt
   * @param {import('../engine/InputManager.js').InputManager} input
   */
  update(dt, input) {
    this.time += dt;

    // Handle pointer click/tap for ship selection or waypoint order
    if (input.pointer.isDown && !this.wasPointerDown) {
      const clickedShip = this.ships.find(
        (s) => s.owner === 'player' && Math.hypot(s.x - input.pointer.x, s.y - input.pointer.y) <= 26
      );
      if (clickedShip) {
        this.selectedShip = clickedShip;
      } else if (this.selectedShip) {
        this.selectedShip.target = { x: input.pointer.x, y: input.pointer.y };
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

    // Update ships moving toward waypoints
    for (const ship of this.ships) {
      if (ship.target) {
        const dx = ship.target.x - ship.x;
        const dy = ship.target.y - ship.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          ship.target = null;
        } else {
          const step = Math.min(ship.speed * dt, dist);
          ship.x += (dx / dist) * step;
          ship.y += (dy / dist) * step;
          ship.angle = Math.atan2(dy, dx);
          this._spawnWake(ship);
        }
      }

      // Clamp ships inside the 1280x720 arena
      ship.x = Math.max(24, Math.min(1256, ship.x));
      ship.y = Math.max(24, Math.min(696, ship.y));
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

    // Waypoint & selection indicator
    if (this.selectedShip) {
      if (this.selectedShip.target) {
        drawWaypointMarker(ctx, this.selectedShip.target.x, this.selectedShip.target.y, this.time);
      }
      drawSelectionIndicator(ctx, this.selectedShip.x, this.selectedShip.y, 26, this.time);
    }

    // Ships
    for (const ship of this.ships) {
      drawShip(ctx, ship);
    }

    if (isPaused) {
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
