function loadImage(src) {
  return new Promise((resolve, reject) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Stitch the 600x480 top & bottom sketches seamlessly into a 600x960 artwork
 * inside a 680x1260 poster PNG with title, player names, and date.
 */
export async function generatePoster({
  topImageData,
  bottomImageData,
  prompt,
  topPlayerName,
  bottomPlayerName,
  dateStr,
  mode,
}) {
  const posterWidth = 680;
  const posterHeight = 1260;
  const artX = 40;
  const artY = 148;
  const artWidth = 600;
  const halfHeight = 480;
  const artHeight = halfHeight * 2; // 960

  const canvas = document.createElement('canvas');
  canvas.width = posterWidth;
  canvas.height = posterHeight;
  const ctx = canvas.getContext('2d');

  // Warm paper poster background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, posterWidth, posterHeight);

  // Subtle decorative header badge
  ctx.fillStyle = '#FFF1EB';
  drawRoundedRect(ctx, 40, 32, 168, 34, 17);
  ctx.fill();

  ctx.fillStyle = '#E85D3F';
  ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DuoPlay · 盲画拼接', 40 + 84, 49);

  // Mode tag on top right
  ctx.fillStyle = '#F1F5F9';
  drawRoundedRect(ctx, posterWidth - 40 - 110, 32, 110, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(mode === 'relay' ? '接力盲画' : '同步盲画', posterWidth - 40 - 55, 49);

  // Theme title
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const safePrompt = prompt || '灵魂大作';
  ctx.fillText(`《${safePrompt}》`, posterWidth / 2, 106, posterWidth - 80);

  // Pure white art frame background (ensures visibility in dark-mode galleries)
  ctx.save();
  drawRoundedRect(ctx, artX, artY, artWidth, artHeight, 20);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(artX, artY, artWidth, artHeight);

  const [topImg, bottomImg] = await Promise.all([
    loadImage(topImageData),
    loadImage(bottomImageData),
  ]);

  if (topImg) {
    ctx.drawImage(topImg, artX, artY, artWidth, halfHeight);
  }
  if (bottomImg) {
    ctx.drawImage(bottomImg, artX, artY + halfHeight, artWidth, halfHeight);
  }
  ctx.restore();

  // Crisp subtle border around composite drawing
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, artX, artY, artWidth, artHeight, 20);
  ctx.stroke();

  // Footer attribution card
  const footerY = artY + artHeight + 28;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 40, footerY, posterWidth - 80, 96, 18);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 19px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`上半身画手：${topPlayerName || '神秘玩家'}`, 64, footerY + 33, 350);
  ctx.fillText(`下半身画手：${bottomPlayerName || '神秘玩家'}`, 64, footerY + 65, 350);

  // Date & watermark on right side of footer
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '16px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(dateStr || new Date().toLocaleDateString('zh-CN'), posterWidth - 64, footerY + 34);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('双人异地联机创作', posterWidth - 64, footerY + 66);

  return canvas.toDataURL('image/png');
}
