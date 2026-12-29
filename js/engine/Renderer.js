/**
 * 2D Canvas rendering wrapper with HiDPI support and drawing helpers.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Failed to initialize 2D rendering context.');
    }

    this.width = 0;
    this.height = 0;
    this.dpr = 1;
  }

  /**
   * Resize the canvas backing store for crisp HiDPI rendering.
   * @param {number} width
   * @param {number} height
   */
  resize(width, height) {
    this.dpr = window.devicePixelRatio || 1;
    this.width = width;
    this.height = height;

    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Clear the entire viewport with a solid color.
   * @param {string} [color='#0f172a']
   */
  clear(color = '#0f172a') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.width, this.height);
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
