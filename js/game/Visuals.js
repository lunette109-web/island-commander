/**
 * Strategy-game visual rendering helpers for ocean, islands, ships,
 * selection indicators, and water/particle effects.
 */

/**
 * Draw the layered ocean background with depth gradient, tactical grid, and animated waves.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width
 * @param {number} height
 * @param {number} time
 */
export function drawOceanBackground(ctx, width, height, time) {
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    80,
    width * 0.5,
    height * 0.5,
    width * 0.75
  );
  grad.addColorStop(0, '#0f3b5f');
  grad.addColorStop(1, '#071d33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle nautical grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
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

  // Animated ocean swell lines
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 7; row += 1) {
    const baseY = 70 + row * 105;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 32) {
      const y = baseY + Math.sin(x * 0.015 + time * 1.1 + row) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

const OWNER_STYLES = {
  player: {
    ringColor: 'rgba(56, 189, 248, 0.75)',
    reefColor: 'rgba(56, 189, 248, 0.22)',
    beaconColor: '#38bdf8',
    fortBorder: '#e0f2fe',
    dashed: false,
  },
  enemy: {
    ringColor: 'rgba(248, 113, 113, 0.75)',
    reefColor: 'rgba(248, 113, 113, 0.22)',
    beaconColor: '#f87171',
    fortBorder: '#fee2e2',
    dashed: false,
  },
  neutral: {
    ringColor: 'rgba(148, 163, 184, 0.55)',
    reefColor: 'rgba(20, 184, 166, 0.18)',
    beaconColor: '#94a3b8',
    fortBorder: '#cbd5e1',
    dashed: true,
  },
};

/**
 * Draw a stylized strategy-game island with reef, beach, foliage, and ownership indicators.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} island
 * @param {number} time
 */
export function drawIsland(ctx, island, time) {
  const { x, y, radius, hasFort, owner = 'neutral' } = island;
  const style = OWNER_STYLES[owner] || OWNER_STYLES.neutral;
  const pulse = Math.sin(time * 2 + x * 0.01) * 4;

  // Shallow reef tinted by ownership
  ctx.beginPath();
  ctx.arc(x, y, radius + 24 + pulse, 0, Math.PI * 2);
  ctx.fillStyle = style.reefColor;
  ctx.fill();

  // Ownership territory ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius + 15, 0, Math.PI * 2);
  ctx.strokeStyle = style.ringColor;
  ctx.lineWidth = 2.5;
  if (style.dashed) {
    ctx.setLineDash([6, 5]);
  }
  ctx.stroke();
  ctx.restore();

  // Capture progress arc
  if (island.captureProgress > 0 && island.capturingOwner) {
    const progressRatio = Math.min(1, island.captureProgress / 100);
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * progressRatio;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius + 20, startAngle, endAngle);
    ctx.strokeStyle = island.capturingOwner === 'player' ? '#38bdf8' : '#f87171';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Sandy beach
  ctx.beginPath();
  ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#e6c280';
  ctx.fill();
  ctx.strokeStyle = '#c89d54';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lush island interior
  ctx.beginPath();
  ctx.arc(x, y, radius - 8, 0, Math.PI * 2);
  ctx.fillStyle = '#2d6a4f';
  ctx.fill();
  ctx.strokeStyle = '#1b4332';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stylized palm/foliage clusters
  const treeOffsets = [
    { dx: -radius * 0.35, dy: -radius * 0.25, r: radius * 0.22 },
    { dx: radius * 0.3, dy: radius * 0.22, r: radius * 0.2 },
    { dx: -radius * 0.2, dy: radius * 0.35, r: radius * 0.18 },
  ];
  for (const t of treeOffsets) {
    ctx.beginPath();
    ctx.arc(x + t.dx, y + t.dy, t.r, 0, Math.PI * 2);
    ctx.fillStyle = '#40916c';
    ctx.fill();
  }

  // Command fort / ownership beacon
  if (hasFort) {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = style.fortBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(x - 13, y - 13, 26, 26);
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(x, y, hasFort ? 7 : 6, 0, Math.PI * 2);
  ctx.fillStyle = style.beaconColor;
  ctx.fill();
  ctx.strokeStyle = style.fortBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/**
 * Draw a top-down strategy-game ship with health bar.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} ship
 */
export function drawShip(ctx, ship) {
  const { x, y, angle, owner = 'player', hp = 100, maxHp = 100 } = ship;
  const hullColor = owner === 'player' ? '#38bdf8' : '#f87171';
  const trimColor = owner === 'player' ? '#e0f2fe' : '#fee2e2';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft water shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 4, 20, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ship hull (pointed bow)
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(6, -9);
  ctx.lineTo(-16, -7);
  ctx.lineTo(-18, 0);
  ctx.lineTo(-16, 7);
  ctx.lineTo(6, 9);
  ctx.closePath();
  ctx.fillStyle = hullColor;
  ctx.fill();
  ctx.strokeStyle = trimColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Deck & bridge
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-8, -4, 12, 8);
  ctx.fillStyle = trimColor;
  ctx.fillRect(-3, -2.5, 5, 5);

  ctx.restore();

  // Health bar above ship
  const barWidth = 34;
  const barHeight = 4;
  const barX = x - barWidth / 2;
  const barY = y - 24;
  const ratio = Math.max(0, Math.min(1, hp / maxHp));

  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);

  let hpColor = '#22c55e';
  if (ratio <= 0.3) hpColor = '#ef4444';
  else if (ratio <= 0.6) hpColor = '#f59e0b';

  ctx.fillStyle = hpColor;
  ctx.fillRect(barX, barY, barWidth * ratio, barHeight);
}

/**
 * Draw a tactical selection indicator around a ship or island.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 * @param {number} time
 * @param {string} [color='#38bdf8']
 * @param {string} [label]
 */
export function drawSelectionIndicator(ctx, x, y, radius, time, color = '#38bdf8', label = null) {
  ctx.save();
  ctx.translate(x, y);

  // Rotating dashed ring
  ctx.save();
  ctx.rotate(time * 0.9);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Tactical corner brackets
  const b = radius + 6;
  const len = 8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(-b, -b + len);
  ctx.lineTo(-b, -b);
  ctx.lineTo(-b + len, -b);
  // Top-right
  ctx.moveTo(b - len, -b);
  ctx.lineTo(b, -b);
  ctx.lineTo(b, -b + len);
  // Bottom-right
  ctx.moveTo(b, b - len);
  ctx.lineTo(b, b);
  ctx.lineTo(b - len, b);
  // Bottom-left
  ctx.moveTo(-b + len, b);
  ctx.lineTo(-b, b);
  ctx.lineTo(-b, b - len);
  ctx.stroke();

  if (label) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, 0, -radius - 10);
  }

  ctx.restore();
}

/**
 * Draw a movement waypoint marker.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} time
 */
export function drawWaypointMarker(ctx, x, y, time) {
  const pulse = 1 + Math.sin(time * 6) * 0.15;
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 10 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a cannon projectile.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} proj
 */
export function drawProjectile(ctx, proj) {
  const color = proj.owner === 'player' ? '#7dd3fc' : '#fca5a5';
  const glow = proj.owner === 'player' ? '#0284c7' : '#dc2626';

  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw an ocean hazard zone (storm vortex or sea minefield).
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} hazard
 * @param {number} time
 */
export function drawHazard(ctx, hazard, time) {
  const { x, y, radius, type } = hazard;
  ctx.save();
  ctx.translate(x, y);

  if (type === 'storm') {
    ctx.fillStyle = 'rgba(14, 116, 144, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(time * 1.4);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-time * 2.2);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Minefield
    ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Floating mines
    const mines = [
      { dx: -radius * 0.4, dy: -radius * 0.25 },
      { dx: radius * 0.35, dy: -radius * 0.3 },
      { dx: 0, dy: radius * 0.38 },
    ];
    for (const m of mines) {
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(m.dx, m.dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
