import { getDiscPresetById, type DiscRenderConfig } from './discCatalog';

/**
 * Deterministic PRNG (Mulberry32) so scratches and silkscreen grain
 * stay rock-stable while dragging sliders (zero flickering).
 */
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImageCached(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imageCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

/**
 * Draws text curved cleanly along a circular arc.
 */
function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  letterSpacingRad: number,
  invertBottom = false,
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = Array.from(text);
  const totalSpan = (chars.length - 1) * letterSpacingRad;
  const start = startAngle - totalSpan / 2;

  for (let i = 0; i < chars.length; i++) {
    const angle = invertBottom
      ? startAngle + totalSpan / 2 - i * letterSpacingRad
      : start + i * letterSpacingRad;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle + (invertBottom ? -Math.PI / 2 : Math.PI / 2));
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draws a crisp classic "COMPACT disc DIGITAL AUDIO" vector emblem on Canvas.
 */
function drawCompactDiscLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.fillText('COMPACT', 10, -14);

  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('disc', 0, 4);

  ctx.font = '700 7.5px "JetBrains Mono", monospace';
  ctx.fillText('DIGITAL AUDIO', 0, 14);
  ctx.restore();
}

/**
 * Samples average pixel luminance in a small region so retro printed typography
 * automatically picks dark ink on light artwork or ivory ink on dark artwork.
 */
function sampleRegionLuminance(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sampleSize: number,
): number {
  try {
    const half = Math.max(2, Math.floor(sampleSize / 2));
    const sx = Math.max(0, Math.floor(x - half));
    const sy = Math.max(0, Math.floor(y - half));
    const sw = Math.min(ctx.canvas.width - sx, half * 2);
    const sh = Math.min(ctx.canvas.height - sy, half * 2);
    if (sw <= 0 || sh <= 0) return 128;

    const { data } = ctx.getImageData(sx, sy, sw, sh);
    let total = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 16) {
      if (data[i + 3] > 60) {
        total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        count++;
      }
    }
    return count > 0 ? total / count : 128;
  } catch {
    return 128;
  }
}

/**
 * Generates an offscreen tileable fine paper/silkscreen noise pattern.
 */
let cachedGrainCanvas: HTMLCanvasElement | null = null;
function getGrainPatternCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const gctx = c.getContext('2d');
  if (gctx) {
    const imgData = gctx.createImageData(160, 160);
    const rng = createRng(91247);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = Math.floor(rng() * 255);
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v;
      imgData.data[i + 3] = 255;
    }
    gctx.putImageData(imgData, 0, 0);
  }
  cachedGrainCanvas = c;
  return c;
}

/**
 * Production HTML5 Canvas CD Compositor.
 * - Live interactive preview: pass targetSize = 512 (60fps)
 * - Lossless download export: pass targetSize = 2048 (crisp RGBA transparent PNG)
 *
 * Strictly preserves:
 * - Outer radius = 48.2% of canvas width (matches all 12 normalized preset PNGs)
 * - Inner polycarbonate hub = 35% of outer radius
 * - Punched spindle hole = 13.0% of outer radius (true alpha = 0)
 */
export async function renderDiscToCanvas(
  canvas: HTMLCanvasElement,
  config: DiscRenderConfig,
  targetSize = 512,
): Promise<void> {
  if (canvas.width !== targetSize || canvas.height !== targetSize) {
    canvas.width = targetSize;
    canvas.height = targetSize;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const size = targetSize;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.482;
  const printableOuterR = outerR * 0.962;
  const hubOuterR = outerR * 0.352;
  const mirrorBandR = outerR * 0.305;
  const clampRingR = outerR * 0.218;
  const spindleHoleR = outerR * 0.132;
  const pxScale = size / 512;

  ctx.clearRect(0, 0, size, size);

  const isCustomCover = config.mode === 'custom' && Boolean(config.customImageUrl);

  // ==========================================================
  // LAYER 1: BASE DISC / USER ARTWORK
  // ==========================================================
  if (!isCustomCover) {
    const preset = getDiscPresetById(config.mode === 'blank' ? 'blank' : config.presetId);
    try {
      const img = await loadImageCached(preset.src);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      ctx.restore();
    } catch {
      // Fallback metallic base if image temporarily unavailable
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = preset.accentHex;
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Custom Cover Mode: Outer clear polycarbonate disc base + masked user artwork
    // 1a. Outer glossy polycarbonate lip
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    const lipGrad = ctx.createLinearGradient(0, 0, size, size);
    lipGrad.addColorStop(0, '#eef1f5');
    lipGrad.addColorStop(0.28, '#9ea5b0');
    lipGrad.addColorStop(0.55, '#e2e6ec');
    lipGrad.addColorStop(0.82, '#5c6370');
    lipGrad.addColorStop(1, '#cfd5de');
    ctx.fillStyle = lipGrad;
    ctx.fill();

    // Inner dark metallic rim under printable area
    ctx.beginPath();
    ctx.arc(cx, cy, printableOuterR + 1.5 * pxScale, 0, Math.PI * 2);
    ctx.fillStyle = '#18181b';
    ctx.fill();
    ctx.restore();

    // 1b. User artwork clipped strictly to printable annulus (hubOuterR .. printableOuterR)
    try {
      const userImg = await loadImageCached(config.customImageUrl!);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, printableOuterR, 0, Math.PI * 2, false);
      ctx.arc(cx, cy, hubOuterR, 0, Math.PI * 2, true);
      ctx.clip('evenodd');

      // Aspect-ratio cover fit
      const coverDiameter = printableOuterR * 2;
      const baseScale = Math.max(coverDiameter / userImg.width, coverDiameter / userImg.height);
      const finalScale = baseScale * Math.max(0.5, config.zoom);
      const drawW = userImg.width * finalScale;
      const drawH = userImg.height * finalScale;

      ctx.translate(cx + config.panX * outerR * 0.75, cy + config.panY * outerR * 0.75);
      ctx.rotate((config.rotation * Math.PI) / 180);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(userImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    } catch {
      // Ignore broken upload preview
    }
  }

  // ==========================================================
  // LAYER 2: SILKSCREEN MATTE / INK HALFTONE GRAIN
  // Applied strictly over printable artwork annulus (outer rim & inner hub stay glossy)
  // ==========================================================
  if (config.silkscreenMatte > 0) {
    const matteAlpha = (config.silkscreenMatte / 100) * (isCustomCover ? 0.24 : 0.16);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, printableOuterR, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, hubOuterR, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    // Subtle matte ink lift (slightly lifts deep blacks like printed silkscreen ink)
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(244, 240, 232, ${matteAlpha * 0.42})`;
    ctx.fillRect(0, 0, size, size);

    // Fine ink grain overlay
    const pattern = ctx.createPattern(getGrainPatternCanvas(), 'repeat');
    if (pattern) {
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = matteAlpha;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, size, size);
    }
    ctx.restore();
  }

  // ==========================================================
  // LAYER 3: FINE MICRO-SCRATCHES, CONCENTRIC WEAR & DUST
  // ==========================================================
  if (config.scratches > 0) {
    const wearFactor = config.scratches / 100;
    const rng = createRng(40821);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR * 0.99, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, spindleHoleR * 1.04, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    // Concentric fine reading-track hairline arcs
    ctx.globalCompositeOperation = 'screen';
    const arcCount = Math.round(14 + wearFactor * 36);
    for (let i = 0; i < arcCount; i++) {
      const r = hubOuterR + rng() * (printableOuterR - hubOuterR);
      const start = rng() * Math.PI * 2;
      const span = 0.08 + rng() * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + span);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.04 + rng() * 0.14) * wearFactor})`;
      ctx.lineWidth = (0.35 + rng() * 0.65) * pxScale;
      ctx.stroke();
    }

    // Random subtle hairline surface scuffs
    const lineCount = Math.round(12 + wearFactor * 34);
    for (let i = 0; i < lineCount; i++) {
      const angle = rng() * Math.PI * 2;
      const dist = hubOuterR * 1.05 + rng() * (printableOuterR - hubOuterR * 1.15);
      const x1 = cx + Math.cos(angle) * dist;
      const y1 = cy + Math.sin(angle) * dist;
      const dir = rng() * Math.PI * 2;
      const len = (10 + rng() * 44) * pxScale;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(
        x1 + Math.cos(dir + 0.25) * (len * 0.5),
        y1 + Math.sin(dir + 0.25) * (len * 0.5),
        x1 + Math.cos(dir) * len,
        y1 + Math.sin(dir) * len,
      );
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.05 + rng() * 0.18) * wearFactor})`;
      ctx.lineWidth = (0.3 + rng() * 0.55) * pxScale;
      ctx.stroke();
    }

    // Fine dust specks
    const dustCount = Math.round(18 + wearFactor * 55);
    for (let i = 0; i < dustCount; i++) {
      const a = rng() * Math.PI * 2;
      const d = hubOuterR * 0.8 + rng() * (outerR * 0.96 - hubOuterR * 0.8);
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(a) * d,
        cy + Math.sin(a) * d,
        (0.4 + rng() * 0.95) * pxScale,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.08 + rng() * 0.24) * wearFactor})`;
      ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================
  // LAYER 4: RETRO METADATA & TYPOGRAPHY OVERLAY (Custom Cover Mode)
  // ==========================================================
  if (isCustomCover && config.showRetroMetadata) {
    const labelX = cx + outerR * 0.62;
    const labelY = cy + outerR * 0.04;
    const lum = sampleRegionLuminance(ctx, labelX, labelY, 44 * pxScale);
    const inkColor = lum > 132 ? 'rgba(18, 18, 20, 0.86)' : 'rgba(246, 244, 238, 0.9)';
    const mutedInk = lum > 132 ? 'rgba(18, 18, 20, 0.68)' : 'rgba(246, 244, 238, 0.72)';

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, printableOuterR, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, hubOuterR, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    // Classic Compact Disc logo + stack
    drawCompactDiscLogo(ctx, labelX, labelY - 22 * pxScale, 0.85 * pxScale, inkColor);

    ctx.textAlign = 'center';
    ctx.fillStyle = inkColor;
    ctx.font = `700 ${Math.round(9.5 * pxScale)}px "Vazirmatn", system-ui, sans-serif`;
    const cleanTitle = (config.catalogTitle || 'PROMPT VAULT').trim().slice(0, 22).toUpperCase();
    ctx.fillText(cleanTitle, labelX, labelY + 8 * pxScale);

    ctx.fillStyle = mutedInk;
    ctx.font = `500 ${Math.round(7.2 * pxScale)}px "JetBrains Mono", monospace`;
    ctx.fillText('STEREO • 44.1kHz / 16-BIT', labelX, labelY + 20 * pxScale);
    ctx.fillText(
      `CAT: ${(config.catalogNo || 'PV-001').toUpperCase()} • LOCAL VAULT`,
      labelX,
      labelY + 30 * pxScale,
    );

    // Bottom curved rim legal micro-text
    const rimLum = sampleRegionLuminance(ctx, cx, cy + printableOuterR * 0.93, 28 * pxScale);
    ctx.fillStyle = rimLum > 132 ? 'rgba(18, 18, 20, 0.72)' : 'rgba(246, 244, 238, 0.78)';
    ctx.font = `600 ${Math.round(6.6 * pxScale)}px "JetBrains Mono", monospace`;
    drawCurvedText(
      ctx,
      'ALL RIGHTS RESERVED • PRESSED IN PROMPT VAULT • LOCAL-FIRST ARCHIVE',
      cx,
      cy,
      printableOuterR * 0.945,
      Math.PI / 2,
      0.0235,
      true,
    );
    ctx.restore();
  }

  // ==========================================================
  // LAYER 5: INNER POLYCARBONATE HUB RING & LASER MATRIX (Custom Cover Mode)
  // ==========================================================
  if (isCustomCover) {
    ctx.save();

    // Metallic reflective mirror band (hubOuterR .. mirrorBandR)
    const mirrorGrad = ctx.createConicGradient(-0.6, cx, cy);
    mirrorGrad.addColorStop(0, '#c6cbd3');
    mirrorGrad.addColorStop(0.14, '#ffffff');
    mirrorGrad.addColorStop(0.28, '#667080');
    mirrorGrad.addColorStop(0.45, '#e5e9f0');
    mirrorGrad.addColorStop(0.62, '#8b95a5');
    mirrorGrad.addColorStop(0.78, '#ffffff');
    mirrorGrad.addColorStop(0.92, '#717988');
    mirrorGrad.addColorStop(1, '#c6cbd3');

    ctx.beginPath();
    ctx.arc(cx, cy, hubOuterR, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, mirrorBandR, 0, Math.PI * 2, true);
    ctx.fillStyle = mirrorGrad;
    ctx.fill('evenodd');

    // Clear smoked polycarbonate clamping body (mirrorBandR .. spindleHoleR)
    const polyGrad = ctx.createRadialGradient(
      cx - clampRingR * 0.3,
      cy - clampRingR * 0.3,
      spindleHoleR,
      cx,
      cy,
      mirrorBandR,
    );
    polyGrad.addColorStop(0, 'rgba(235, 238, 242, 0.92)');
    polyGrad.addColorStop(0.55, 'rgba(205, 210, 218, 0.84)');
    polyGrad.addColorStop(0.85, 'rgba(130, 136, 148, 0.88)');
    polyGrad.addColorStop(1, 'rgba(34, 36, 42, 0.92)');

    ctx.beginPath();
    ctx.arc(cx, cy, mirrorBandR, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, spindleHoleR, 0, Math.PI * 2, true);
    ctx.fillStyle = polyGrad;
    ctx.fill('evenodd');

    // Concentric polycarbonate bevel ridges
    const rings: Array<{ r: number; stroke: string; w: number }> = [
      { r: hubOuterR, stroke: 'rgba(15, 16, 20, 0.52)', w: 1.4 },
      { r: hubOuterR - 1.5 * pxScale, stroke: 'rgba(255, 255, 255, 0.65)', w: 0.9 },
      { r: mirrorBandR, stroke: 'rgba(15, 16, 20, 0.65)', w: 1.5 },
      { r: clampRingR, stroke: 'rgba(255, 255, 255, 0.72)', w: 1.2 },
      { r: clampRingR - 2.2 * pxScale, stroke: 'rgba(20, 22, 28, 0.35)', w: 1.0 },
      { r: spindleHoleR + 3 * pxScale, stroke: 'rgba(255, 255, 255, 0.6)', w: 1.1 },
    ];
    for (const ring of rings) {
      ctx.beginPath();
      ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
      ctx.strokeStyle = ring.stroke;
      ctx.lineWidth = ring.w * pxScale;
      ctx.stroke();
    }

    // Laser-etched circular matrix text inside mirror band
    ctx.fillStyle = 'rgba(24, 24, 28, 0.65)';
    ctx.font = `600 ${Math.round(5.6 * pxScale)}px "JetBrains Mono", monospace`;
    drawCurvedText(
      ctx,
      `IFPI L120 • ${(config.catalogNo || 'PV-001').toUpperCase()} • PROMPT VAULT`,
      cx,
      cy,
      (hubOuterR + mirrorBandR) / 2,
      -Math.PI / 2,
      0.068,
      false,
    );
    ctx.restore();
  }

  // ==========================================================
  // LAYER 6: OPTICAL POLYCARBONATE SPECULAR SHEEN SWEEP
  // ==========================================================
  if (config.sheen > 0) {
    const sheenAlpha = (config.sheen / 100) * (isCustomCover ? 0.38 : 0.22);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2, false);
    ctx.arc(cx, cy, spindleHoleR, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    const sweep = ctx.createConicGradient(-0.8, cx, cy);
    sweep.addColorStop(0, `rgba(255, 255, 255, ${sheenAlpha * 0.85})`);
    sweep.addColorStop(0.11, 'rgba(255, 255, 255, 0)');
    sweep.addColorStop(0.38, 'rgba(255, 255, 255, 0)');
    sweep.addColorStop(0.5, `rgba(255, 255, 255, ${sheenAlpha * 0.72})`);
    sweep.addColorStop(0.62, 'rgba(255, 255, 255, 0)');
    sweep.addColorStop(0.88, 'rgba(255, 255, 255, 0)');
    sweep.addColorStop(1, `rgba(255, 255, 255, ${sheenAlpha * 0.85})`);

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = sweep;
    ctx.fillRect(0, 0, size, size);

    // Subtle crisp polycarbonate rim highlight
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 0.8 * pxScale, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2 * pxScale;
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================
  // LAYER 7: TRUE ALPHA TRANSPARENCY PUNCH-OUT (OUTER + SPINDLE HOLE)
  // ==========================================================
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';

  // Punch outer outside-circle cleanly
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2, true);
  ctx.fill('evenodd');

  // Punch exact center spindle hole cleanly (alpha = 0)
  ctx.beginPath();
  ctx.arc(cx, cy, spindleHoleR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a lossless 2048x2048 transparent PNG download of the customized disc.
 */
export async function exportDiscHighResPng(
  config: DiscRenderConfig,
  filename = 'prompt-vault-disc.png',
): Promise<void> {
  const offscreen = document.createElement('canvas');
  await renderDiscToCanvas(offscreen, config, 2048);

  return new Promise((resolve, reject) => {
    offscreen.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode transparent PNG'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      resolve();
    }, 'image/png');
  });
}

/**
 * Generates a lightweight 512x512 WebP/PNG data URL to press directly into a Vault Category.
 */
export async function bakeDiscDataUrl(config: DiscRenderConfig): Promise<string> {
  const offscreen = document.createElement('canvas');
  await renderDiscToCanvas(offscreen, config, 512);
  const webp = offscreen.toDataURL('image/webp', 0.9);
  if (webp.startsWith('data:image/webp')) return webp;
  return offscreen.toDataURL('image/png');
}
