/**
 * Tracks keyboard and pointer input state per frame.
 */
export class InputManager {
  /**
   * @param {HTMLElement} targetElement
   * @param {(clientX: number, clientY: number) => { x: number, y: number }} [screenToWorld]
   */
  constructor(targetElement = window, screenToWorld = null) {
    this.targetElement = targetElement;
    this.screenToWorld = screenToWorld;
    this.keysDown = new Set();
    this.keysJustPressed = new Set();

    this.pointer = {
      x: 0,
      y: 0,
      isDown: false,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);

    this._attach();
  }

  _attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.targetElement.addEventListener('pointermove', this._onPointerMove);
    this.targetElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.targetElement.removeEventListener('pointermove', this._onPointerMove);
    this.targetElement.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
  }

  /**
   * @param {string} code - KeyboardEvent.code (e.g., 'KeyW', 'ArrowUp')
   * @returns {boolean}
   */
  isKeyDown(code) {
    return this.keysDown.has(code);
  }

  /**
   * @param {string} code
   * @returns {boolean}
   */
  wasKeyJustPressed(code) {
    return this.keysJustPressed.has(code);
  }

  endFrame() {
    this.keysJustPressed.clear();
  }

  _onKeyDown(e) {
    if (!this.keysDown.has(e.code)) {
      this.keysJustPressed.add(e.code);
    }
    this.keysDown.add(e.code);
  }

  _onKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _onPointerMove(e) {
    if (this.screenToWorld) {
      const world = this.screenToWorld(e.clientX, e.clientY);
      this.pointer.x = world.x;
      this.pointer.y = world.y;
    } else {
      const rect = this.targetElement.getBoundingClientRect();
      this.pointer.x = e.clientX - rect.left;
      this.pointer.y = e.clientY - rect.top;
    }
  }

  _onPointerDown(e) {
    this._onPointerMove(e);
    this.pointer.isDown = true;
  }

  _onPointerUp() {
    this.pointer.isDown = false;
  }
}
