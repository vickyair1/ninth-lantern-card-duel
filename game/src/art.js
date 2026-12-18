// Every pixel is drawn here: the felt, the lanterns, the cards.
// No images, no fonts fetched — system serif for the lettering.

import { suitById } from './cards.js';

export const W = 1280;
export const H = 720;
export const CARD_W = 96;
export const CARD_H = 138;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function suitGlyph(ctx, shape, cx, cy, size, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = colour;
  ctx.strokeStyle = colour;
  const s = size;
  if (shape === 'flame') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.6, s * 0.55, 0, s);
    ctx.bezierCurveTo(-s * 0.6, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.25);
    ctx.bezierCurveTo(s * 0.38, s * 0.15, s * 0.3, s * 0.6, 0, s * 0.82);
    ctx.bezierCurveTo(-s * 0.3, s * 0.6, -s * 0.38, s * 0.15, 0, -s * 0.25);
    ctx.fill();
  } else if (shape === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, -s * 0.05, s * 0.62, s * 0.6, 0, s);
    ctx.bezierCurveTo(-s * 0.62, s * 0.6, -s * 0.7, -s * 0.05, 0, -s);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath();
    ctx.ellipse(-s * 0.22, s * 0.28, s * 0.16, s * 0.3, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.85, -s * 0.35, s * 0.7, s * 0.65, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.65, -s * 0.85, -s * 0.35, 0, -s);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = Math.max(1.4, s * 0.09);
    ctx.strokeStyle = '#eaffef';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.8);
    ctx.quadraticCurveTo(s * 0.12, 0, 0, s * 0.85);
    ctx.stroke();
  } else { // crescent
    ctx.beginPath();
    ctx.arc(-s * 0.12, 0, s * 0.9, Math.PI * 0.38, Math.PI * 1.62, false);
    ctx.arc(s * 0.34, 0, s * 0.74, Math.PI * 1.52, Math.PI * 0.48, true);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(s * 0.55, -s * 0.55, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function lanternGlyph(ctx, cx, cy, size, glow) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size;
  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 2.6);
    halo.addColorStop(0, 'rgba(255,196,86,0.55)');
    halo.addColorStop(1, 'rgba(255,196,86,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, s * 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#8a5a1d';
  ctx.lineWidth = Math.max(2, s * 0.1);
  ctx.beginPath(); ctx.moveTo(0, -s * 1.25); ctx.lineTo(0, -s * 0.85); ctx.stroke();
  ctx.fillStyle = '#6e4514';
  roundRect(ctx, -s * 0.55, -s * 0.9, s * 1.1, s * 0.22, s * 0.08); ctx.fill();
  const body = ctx.createLinearGradient(0, -s * 0.7, 0, s * 0.85);
  body.addColorStop(0, '#ffe9a8');
  body.addColorStop(0.55, '#ffb84d');
  body.addColorStop(1, '#e07b1f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.05, s * 0.62, s * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,69,20,0.65)';
  ctx.lineWidth = Math.max(1.2, s * 0.055);
  for (const k of [-0.38, 0, 0.38]) {
    ctx.beginPath();
    ctx.ellipse(k * s * 0.62, s * 0.05, Math.abs(k) * s * 0.62 + 1, s * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.12, s * 0.2, s * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4514';
  roundRect(ctx, -s * 0.45, s * 0.8, s * 0.9, s * 0.2, s * 0.08); ctx.fill();
  ctx.restore();
}

export function drawBackdrop(ctx, time, mood) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mood === 'defeat' ? '#0b1026' : '#131a3a');
  sky.addColorStop(0.55, '#1d2447');
  sky.addColorStop(1, '#0d0f22');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stars, fixed by a tiny hash so they never swim
  ctx.fillStyle = 'rgba(255,246,220,0.8)';
  for (let i = 0; i < 130; i++) {
    const x = (i * 173.3) % W;
    const y = (i * 97.7) % 300;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.globalAlpha = tw * (1 - y / 340);
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;

  // distant rooftops and a water tower silhouette
  ctx.fillStyle = '#0a0d20';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  const roofs = [70, 130, 95, 170, 120, 210, 140, 180, 105, 155, 90, 175, 125, 200, 110, 150];
  let rx = 0;
  for (let i = 0; i < roofs.length; i++) {
    ctx.lineTo(rx, 470 - roofs[i] * 0.55);
    ctx.lineTo(rx + 46, 470 - roofs[i] * 0.55);
    ctx.lineTo(rx + 80, 470);
    rx += 80;
  }
  ctx.lineTo(W, 470); ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();

  // the great table: an ellipse of deep teal felt with a brass rim
  const felt = ctx.createRadialGradient(W / 2, 400, 80, W / 2, 430, 640);
  felt.addColorStop(0, '#1e5c52');
  felt.addColorStop(0.65, '#14423c');
  felt.addColorStop(1, '#0a2a27');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.ellipse(W / 2, 448, 620, 262, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(W / 2, 448, 620, 262, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,150,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(W / 2, 448, 596, 242, 0, 0, Math.PI * 2); ctx.stroke();
  // stitched centre ring where tricks are fought
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = 'rgba(255,226,160,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(W / 2, 392, 238, 104, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  // nine lanterns strung above the table; the ninth burns brightest
  ctx.strokeStyle = 'rgba(20,16,40,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 26);
  ctx.quadraticCurveTo(W / 2, 108, W + 10, 26);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = -10 + (W + 20) * t;
    const y = 26 + Math.sin(t * Math.PI) * 62 + Math.sin(time * 1.3 + i * 2.1) * 2.2;
    const ninth = i === 4;
    lanternGlyph(ctx, x, y + 26, ninth ? 21 : 13.5, true);
  }
}

export function drawCardFace(ctx, card, x, y, opts = {}) {
  const w = opts.w || CARD_W;
  const h = opts.h || CARD_H;
  const lift = opts.lift || 0;
  ctx.save();
  ctx.translate(x, y - lift);
  if (opts.angle) { ctx.translate(w / 2, h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); }
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.glow ? 26 : 12;
  ctx.shadowOffsetY = 5 + lift * 0.4;
  if (opts.glow) ctx.shadowColor = 'rgba(255,190,80,0.85)';

  const face = ctx.createLinearGradient(0, 0, w, h);
  if (card.wild) { face.addColorStop(0, '#fff6da'); face.addColorStop(1, '#f3d894'); }
  else { face.addColorStop(0, '#fdfaf2'); face.addColorStop(1, '#efe6d2'); }
  ctx.fillStyle = face;
  roundRect(ctx, 0, 0, w, h, 11); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  const suit = card.wild ? null : suitById(card.suit);
  const ink = card.wild ? '#9a6212' : suit.ink;
  ctx.strokeStyle = ink;
  ctx.lineWidth = opts.glow ? 3.4 : 2;
  roundRect(ctx, 3.5, 3.5, w - 7, h - 7, 9); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,70,40,0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, 7, 7, w - 14, h - 14, 7); ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = `700 ${Math.round(w * 0.3)}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(String(card.rank), 9, 6);
  ctx.save();
  ctx.translate(w - 9, h - 6); ctx.rotate(Math.PI);
  ctx.fillText(String(card.rank), 0, 0);
  ctx.restore();

  if (card.wild) {
    lanternGlyph(ctx, w / 2, h / 2 - 6, w * 0.3, true);
    ctx.fillStyle = '#8a5a1d';
    ctx.font = `700 ${Math.round(w * 0.115)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('NINTH', w / 2, h - w * 0.34);
    ctx.fillText('LANTERN', w / 2, h - w * 0.2);
    ctx.font = `italic ${Math.round(w * 0.1)}px Georgia, serif`;
    ctx.fillText('wild trump', w / 2, w * 0.34);
  } else {
    suitGlyph(ctx, suit.shape, w / 2, h / 2 - 8, w * 0.27, ink);
    ctx.fillStyle = suit.deep;
    ctx.font = `700 ${Math.round(w * 0.13)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(suit.name.toUpperCase(), w / 2, h - w * 0.3);
    // rank pips along the bottom edge, readable at a glance
    const pips = card.rank;
    const span = Math.min(w - 26, pips * 9);
    for (let i = 0; i < pips; i++) {
      const px = w / 2 - span / 2 + (pips === 1 ? span / 2 : (span * i) / (pips - 1));
      ctx.beginPath(); ctx.arc(px, h - 12, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = ink; ctx.fill();
    }
    suitGlyph(ctx, suit.shape, w - 17, 20, 8, ink);
    suitGlyph(ctx, suit.shape, 17, h - 24, 8, ink);
  }
  if (opts.dim) {
    ctx.fillStyle = 'rgba(16,18,38,0.45)';
    roundRect(ctx, 0, 0, w, h, 11); ctx.fill();
  }
  if (opts.trumpMark) {
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(w - 13, 13, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5c3a08';
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('T', w - 13, 13.5);
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, opts = {}) {
  const w = opts.w || CARD_W;
  const h = opts.h || CARD_H;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) { ctx.translate(w / 2, h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); }
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const back = ctx.createLinearGradient(0, 0, w, h);
  back.addColorStop(0, '#2c3568');
  back.addColorStop(1, '#171d42');
  ctx.fillStyle = back;
  roundRect(ctx, 0, 0, w, h, 11); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  roundRect(ctx, 4, 4, w - 8, h - 8, 9); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,77,0.4)';
  ctx.lineWidth = 1;
  for (let i = -4; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(i * 16, h - 6); ctx.lineTo(i * 16 + 44, 6); ctx.stroke();
  }
  lanternGlyph(ctx, w / 2, h / 2, w * 0.24, true);
  ctx.restore();
}

export function drawPanel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(24,28,58,0.96)');
  g.addColorStop(1, 'rgba(13,16,38,0.96)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,77,0.35)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 14); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#f4d98c';
    ctx.font = '700 25px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, x + w / 2, y + 36);
  }
  ctx.restore();
}

export function drawButton(ctx, x, y, w, h, label, opts = {}) {
  ctx.save();
  const hot = opts.hot;
  ctx.shadowColor = hot ? 'rgba(255,184,77,0.55)' : 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = hot ? 20 : 8;
  ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (opts.primary) { g.addColorStop(0, '#f2b64f'); g.addColorStop(1, '#c97e1e'); }
  else if (hot) { g.addColorStop(0, '#3d4785'); g.addColorStop(1, '#272f5e'); }
  else { g.addColorStop(0, '#2b3364'); g.addColorStop(1, '#1b2148'); }
  ctx.fillStyle = opts.disabled ? '#23263f' : g;
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.primary ? '#ffe1a0' : '#c9a24d';
  ctx.lineWidth = hot ? 2.4 : 1.5;
  roundRect(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#6d7194' : (opts.primary ? '#3d2703' : '#f6e7c3');
  ctx.font = `700 ${opts.font || 19}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  return { x, y, w, h };
}

export function text(ctx, str, x, y, size, colour, align = 'center', weight = '400', style = '') {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.font = `${style} ${weight} ${size}px Georgia, 'Times New Roman', serif`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export { suitGlyph, lanternGlyph };
