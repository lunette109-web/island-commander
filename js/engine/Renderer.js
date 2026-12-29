/**
 * 2D Canvas rendering wrapper with fixed virtual arena dimensions,
 * responsive uniform scaling, HiDPI support, and drawing helpers.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {number} [virtualWidth=1280]
   * @param {number} [virtualHeight=720]
   */
  constructor(canvas, virtualWidth = 1280, virtualHeight = 720) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to initialize 2D rendering context.');
    }

    this.virtualWidth = virtualWidth;
    this.virtualHeight = virtualHeight;

    // Viewport dimensions in CSS pixels
    this.viewportWidth = 0;
    this.viewportHeight = 0;

    // Uniform scale & letterbox/pillarbox offset
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = 1;
  }

  get width() {
    return this.virtualWidth;
  }

  get height() {
    return this.virtualHeight;
  }

  /**
   * Resize the canvas backing store and compute responsive arena scaling.
   * @param {number} viewportWidth
   * @param {number} viewportHeight
   */
  resize(viewportWidth, viewportHeight) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;

    this.canvas.width = Math.floor(viewportWidth * this.dpr);
    this.canvas.height = Math.floor(viewportHeight * this.dpr);

    const scaleX = viewportWidth / this.virtualWidth;
    const scaleY = viewportHeight / this.virtualHeight;
    this.scale = Math.min(scaleX, scaleY);

    this.offsetX = (viewportWidth - this.virtualWidth * this.scale) / 2;
    this.offsetY = (viewportHeight - this.virtualHeight * this.scale) / 2;
  }

  /**
   * Prepare frame: clear full viewport (letterbox) and apply arena transform.
   * @param {string} [letterboxColor='#07111e']
   */
  beginFrame(letterboxColor = '#07111e') {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = letterboxColor;
    ctx.fillRect(0, 0, this.viewportWidth, this.viewportHeight);

    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // Clip rendering to the virtual arena bounds
    ctx.beginPath();
    ctx.rect(0, 0, this.virtualWidth, this.virtualHeight);
    ctx.clip();
  }

  /**
   * Convert client/screen coordinates into virtual arena coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    return {
      x: (cssX - this.offsetX) / this.scale,
      y: (cssY - this.offsetY) / this.scale,
    };
  }

  /**
   * Clear the virtual arena with a solid color.
   * @param {string} [color='#0f172a']
   */
  clear(color = '#0f172a') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.virtualWidth, this.virtualHeight);
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} radius
   * @param {string} fillStyle
   * @param {string} [strokeStyle]
   * @param {number} [lineWidth=2]
   */
  drawCircle(x, y, radius, fillStyle, strokeStyle = null, lineWidth = 2) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = strokeStyle;
      ctx.stroke();
    }
  }

  /**
   * @param {string} text
   * @param {number} x
   * @param {number} y
   * @param {Object} [options]
   */
  drawText(text, x, y, {
    color = '#f8fafc',
    font = '16px system-ui, sans-serif',
    align = 'left',
    baseline = 'top',
  } = {}) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
  }
}
