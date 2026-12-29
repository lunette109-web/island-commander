/**
 * Single-screen 2D game arena (1280x720 virtual space) with ocean backdrop,
 * island terrain, boundary clamping, and desktop + mobile controls.
 */
export class IslandScene {
  constructor() {
    this.time = 0;
    this.arenaRadius = 260;
    this.player = {
      x: 640,
      y: 360,
      radius: 18,
      speed: 260,
    };
  }

  onEnter(engine) {
    this.player.x = engine.renderer.width / 2;
    this.player.y = engine.renderer.height / 2;
  }

  /**
   * @param {number} dt
   * @param {import('../engine/InputManager.js').InputManager} input
   */
  update(dt, input) {
    this.time += dt;

    let dx = 0;
    let dy = 0;
    if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) dy -= 1;
    if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) dy += 1;
    if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) dx -= 1;
    if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.hypot(dx, dy);
      this.player.x += (dx / length) * this.player.speed * dt;
      this.player.y += (dy / length) * this.player.speed * dt;
    } else if (input.pointer.isDown) {
      // Touch / mouse drag movement toward pointer in virtual arena coordinates
      const pdx = input.pointer.x - this.player.x;
      const pdy = input.pointer.y - this.player.y;
      const dist = Math.hypot(pdx, pdy);
      if (dist > 6) {
        this.player.x += (pdx / dist) * this.player.speed * dt;
        this.player.y += (pdy / dist) * this.player.speed * dt;
      }
    }

    // Clamp player inside the island arena
    const cx = 640;
    const cy = 360;
    const maxDist = this.arenaRadius - this.player.radius;
    const offsetX = this.player.x - cx;
    const offsetY = this.player.y - cy;
    const distFromCenter = Math.hypot(offsetX, offsetY);
    if (distFromCenter > maxDist) {
      this.player.x = cx + (offsetX / distFromCenter) * maxDist;
      this.player.y = cy + (offsetY / distFromCenter) * maxDist;
    }
  }

  /**
   * @param {import('../engine/Renderer.js').Renderer} renderer
   * @param {boolean} isPaused
   */
  render(renderer, isPaused) {
    const { width, height, ctx } = renderer;
    const cx = width / 2;
    const cy = height / 2;

    // Deep ocean background
    renderer.clear('#0c2d48');

    // Subtle ocean grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const gridSize = 64;
    ctx.beginPath();
    for (let x = gridSize; x < width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = gridSize; y < height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Animated shallow-water shoreline ring
    const pulse = Math.sin(this.time * 2) * 8;
    renderer.drawCircle(cx, cy, this.arenaRadius + 45 + pulse, 'rgba(20, 93, 160, 0.45)');

    // Sandy beach & lush island arena
    renderer.drawCircle(cx, cy, this.arenaRadius + 18, '#e6c280', '#d4a373', 4);
    renderer.drawCircle(cx, cy, this.arenaRadius, '#2d6a4f', '#1b4332', 3);

    // Arena border ring
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, width - 4, height - 4);

    // Commander unit
    renderer.drawCircle(
      this.player.x,
      this.player.y,
      this.player.radius,
      '#38bdf8',
      '#f8fafc',
      3
    );

    if (isPaused) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(0, 0, width, height);
      renderer.drawText('PAUSED', cx, cy, {
        font: 'bold 42px system-ui, sans-serif',
        align: 'center',
        baseline: 'middle',
      });
    }
  }
}
