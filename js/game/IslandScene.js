/**
 * Initial playable scene demonstrating the 2D rendering environment,
 * ocean/island backdrop, and controllable commander unit.
 */
export class IslandScene {
  constructor() {
    this.time = 0;
    this.player = {
      x: 0,
      y: 0,
      radius: 16,
      speed: 240,
    };
  }

  onEnter(engine) {
    this.player.x = engine.renderer.width / 2;
    this.player.y = engine.renderer.height / 2;
  }

  onResize(width, height) {
    if (this.player.x === 0 && this.player.y === 0) {
      this.player.x = width / 2;
      this.player.y = height / 2;
    }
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
    }
  }

  /**
   * @param {import('../engine/Renderer.js').Renderer} renderer
   * @param {boolean} isPaused
   */
  render(renderer, isPaused) {
    const { width, height } = renderer;
    const cx = width / 2;
    const cy = height / 2;

    // Deep ocean background
    renderer.clear('#0c2d48');

    // Subtle animated shoreline / shallow water ring
    const pulse = Math.sin(this.time * 2) * 6;
    renderer.drawCircle(cx, cy, 220 + pulse, 'rgba(20, 93, 160, 0.45)');

    // Sandy beach & lush island center
    renderer.drawCircle(cx, cy, 185, '#e6c280', '#d4a373', 4);
    renderer.drawCircle(cx, cy, 145, '#2d6a4f', '#1b4332', 3);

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
      renderer.ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      renderer.ctx.fillRect(0, 0, width, height);
      renderer.drawText('PAUSED', cx, cy, {
        font: 'bold 36px system-ui, sans-serif',
        align: 'center',
        baseline: 'middle',
      });
    }
  }
}
