// Renders the fortune as a 1080×1920 PNG (Instagram Story size)

const W = 1080;
const H = 1920;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function sparkle(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.lineTo(0, -size);
    ctx.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function renderFortuneCard(fortune, displayName) {
  await document.fonts.load('80px Chicle');
  await document.fonts.load('60px Yellowtail');
  await document.fonts.load('600 40px Quicksand');

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#EE4D9B');
  bg.addColorStop(1, '#C2266E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Cream card panel
  const pad = 70;
  ctx.save();
  roundRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 60);
  ctx.fillStyle = '#FFF4E3';
  ctx.shadowColor = 'rgba(122, 27, 78, 0.45)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, pad + 22, pad + 22, W - (pad + 22) * 2, H - (pad + 22) * 2, 44);
  ctx.strokeStyle = '#F2C879';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';

  // Header
  ctx.fillStyle = '#C2266E';
  ctx.font = '96px Chicle';
  ctx.fillText('POP ORACLE', W / 2, 260);
  ctx.font = '64px Yellowtail';
  ctx.fillStyle = '#EE4D9B';
  ctx.fillText('has spoken', W / 2, 340);

  sparkle(ctx, 180, 250, 16, '#F2C879');
  sparkle(ctx, 900, 230, 20, '#F2C879');
  sparkle(ctx, 850, 330, 12, '#EE4D9B');

  // Aura orb
  const orbY = 620;
  const orbR = 190;
  const glow = ctx.createRadialGradient(W / 2, orbY, 20, W / 2, orbY, orbR + 90);
  glow.addColorStop(0, fortune.auraColorA);
  glow.addColorStop(0.55, fortune.auraColorB);
  glow.addColorStop(1, 'rgba(255,244,227,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(W / 2, orbY, orbR + 90, 0, Math.PI * 2);
  ctx.fill();

  const orb = ctx.createRadialGradient(W / 2 - 60, orbY - 60, 30, W / 2, orbY, orbR);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.4, fortune.auraColorA);
  orb.addColorStop(1, fortune.auraColorB);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(W / 2, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Aura name inside/below orb
  ctx.fillStyle = '#7A1B4E';
  ctx.font = '600 36px Quicksand';
  ctx.fillText(`${displayName}'s aura is`, W / 2, orbY + orbR + 90);
  ctx.fillStyle = '#C2266E';
  ctx.font = '84px Chicle';
  const nameLines = wrapText(ctx, fortune.auraName.toUpperCase(), W - 260);
  let y = orbY + orbR + 185;
  for (const line of nameLines) {
    ctx.fillText(line, W / 2, y);
    y += 92;
  }

  // Reading
  ctx.fillStyle = '#7A1B4E';
  ctx.font = '500 40px Quicksand';
  y += 30;
  for (const line of wrapText(ctx, fortune.reading, W - 300)) {
    ctx.fillText(line, W / 2, y);
    y += 56;
  }

  // Divider
  y += 24;
  ctx.strokeStyle = '#F2C879';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 140, y);
  ctx.lineTo(W / 2 + 140, y);
  ctx.stroke();
  sparkle(ctx, W / 2, y, 14, '#EE4D9B');
  y += 76;

  // Lucky track
  ctx.fillStyle = '#EE4D9B';
  ctx.font = '700 32px Quicksand';
  ctx.fillText('LUCKY TRACK', W / 2, y);
  y += 52;
  ctx.fillStyle = '#7A1B4E';
  ctx.font = '600 40px Quicksand';
  for (const line of wrapText(ctx, fortune.luckyTrack, W - 300)) {
    ctx.fillText(line, W / 2, y);
    y += 54;
  }

  // Affirmation
  y += 40;
  ctx.fillStyle = '#C2266E';
  ctx.font = '58px Yellowtail';
  for (const line of wrapText(ctx, fortune.affirmation, W - 320)) {
    ctx.fillText(line, W / 2, y);
    y += 72;
  }

  // Footer
  ctx.fillStyle = '#EE4D9B';
  ctx.font = '700 30px Quicksand';
  ctx.fillText('♡ pop oracle speaks ♡', W / 2, H - 150);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
