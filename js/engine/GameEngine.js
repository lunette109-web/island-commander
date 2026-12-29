/**
 * Core 2D game loop, timing, resize handling, and scene management.
 */
export class GameEngine {
  /**
   * @param {Object} options
   * @param {import('./Renderer.js').Renderer} options.renderer
   * @param {import('./InputManager.js').InputManager} options.input
   * @param {(fps: number) => void} [options.onFpsUpdate]
   */
  constructor({ renderer, input, onFpsUpdate }) {
    this.renderer = renderer;
    this.input = input;
    this.onFpsUpdate = onFpsUpdate ?? null;

    this.currentScene = null;
    this.isRunning = false;
    this.isPaused = false;

    this._rafId = null;
    this._lastTime = 0;
    this._fpsTimer = 0;
    this._frameCount = 0;
    this.fps = 0;

    this._loop = this._loop.bind(this);
    this._handleResize = this._handleResize.bind(this);
  }

  /**
   * Set and initialize the active scene.
   * @param {Object} scene
   */
  setScene(scene) {
    if (this.currentScene && typeof this.currentScene.onExit === 'function') {
      this.currentScene.onExit();
    }
    this.currentScene = scene;
    if (this.currentScene && typeof this.currentScene.onEnter === 'function') {
      this.currentScene.onEnter(this);
    }
  }

  /**
   * Start the game loop and attach window resize listener.
   */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this._handleResize();
    window.addEventListener('resize', this._handleResize);

    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Stop the game loop and detach listeners.
   */
  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    window.removeEventListener('resize', this._handleResize);
  }

  togglePause() {
    this.isPaused = !this.isPaused;
  }

  _handleResize() {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    if (this.currentScene && typeof this.currentScene.onResize === 'function') {
      this.currentScene.onResize(this.renderer.width, this.renderer.height);
    }
  }

  /**
   * @param {number} timestamp
   */
  _loop(timestamp) {
    if (!this.isRunning) return;

    // Clamp dt to 50ms to prevent huge jumps when tab is backgrounded
    const dt = Math.min((timestamp - this._lastTime) / 1000, 0.05);
    this._lastTime = timestamp;

    this._updateFps(dt);

    if (this.input.wasKeyJustPressed('KeyP')) {
      this.togglePause();
    }

    if (!this.isPaused && this.currentScene && typeof this.currentScene.update === 'function') {
      this.currentScene.update(dt, this.input);
    }

    if (this.currentScene && typeof this.currentScene.render === 'function') {
      this.renderer.beginFrame();
      this.currentScene.render(this.renderer, this.isPaused);
    }

    this.input.endFrame();
    this._rafId = requestAnimationFrame(this._loop);
  }

  /**
   * @param {number} dt
   */
  _updateFps(dt) {
    this._fpsTimer += dt;
    this._frameCount += 1;
    if (this._fpsTimer >= 0.5) {
      this.fps = Math.round(this._frameCount / this._fpsTimer);
      this._fpsTimer = 0;
      this._frameCount = 0;
      if (this.onFpsUpdate) {
        this.onFpsUpdate(this.fps);
      }
    }
  }
}
