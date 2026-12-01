/**
 * BlueDot — Offline Multi-Scale Object Removal / Inpainting Engine
 * Works on both fast preview resolutions and full 42.4 MP master canvases
 * by solving harmonic pyramid diffusion + boundary micro-texture synthesis
 * inside a tight bounding box around each painted stroke.
 */
(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function rasterizeStrokeMask(w, h, bx, by, bw, bh, stroke) {
    const mask = new Uint8Array(bw * bh);
    const pts = stroke.points || [];
    if (!pts.length) return mask;

    const minDim = Math.min(w, h);
    const radiusPx = Math.max(4, (stroke.radiusNorm || 0.035) * minDim);
    const rSq = radiusPx * radiusPx;

    function stampCircle(cx, cy) {
      const x0 = Math.max(0, Math.floor(cx - radiusPx));
      const x1 = Math.min(bw - 1, Math.ceil(cx + radiusPx));
      const y0 = Math.max(0, Math.floor(cy - radiusPx));
      const y1 = Math.min(bh - 1, Math.ceil(cy + radiusPx));
      for (let py = y0; py <= y1; py++) {
        const dy = py - cy;
        const row = py * bw;
        for (let px = x0; px <= x1; px++) {
          const dx = px - cx;
          if (dx * dx + dy * dy <= rSq) {
            mask[row + px] = 1;
          }
        }
      }
    }

    for (let i = 0; i < pts.length; i++) {
      const p0x = pts[i][0] * w - bx;
      const p0y = pts[i][1] * h - by;
      stampCircle(p0x, p0y);

      if (i + 1 < pts.length) {
        const p1x = pts[i + 1][0] * w - bx;
        const p1y = pts[i + 1][1] * h - by;
        const dist = Math.hypot(p1x - p0x, p1y - p0y);
        const step = Math.max(1.5, radiusPx * 0.35);
        const steps = Math.min(240, Math.ceil(dist / step));
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          stampCircle(p0x + (p1x - p0x) * t, p0y + (p1y - p0y) * t);
        }
      }
    }
    return mask;
  }

  function buildPyramidLevel(rgb, mask, w, h) {
    const nw = Math.max(2, Math.floor(w / 2));
    const nh = Math.max(2, Math.floor(h / 2));
    const nRgb = new Float32Array(nw * nh * 3);
    const nMask = new Uint8Array(nw * nh);

    for (let y = 0; y < nh; y++) {
      const sy0 = Math.min(h - 1, y * 2);
      const sy1 = Math.min(h - 1, sy0 + 1);
      for (let x = 0; x < nw; x++) {
        const sx0 = Math.min(w - 1, x * 2);
        const sx1 = Math.min(w - 1, sx0 + 1);
        const ids = [
          sy0 * w + sx0,
          sy0 * w + sx1,
          sy1 * w + sx0,
          sy1 * w + sx1
        ];
        let kr = 0, kg = 0, kb = 0, kCnt = 0;
        let ar = 0, ag = 0, ab = 0;
        for (let k = 0; k < 4; k++) {
          const idx = ids[k];
          const p3 = idx * 3;
          ar += rgb[p3];
          ag += rgb[p3 + 1];
          ab += rgb[p3 + 2];
          if (mask[idx] === 0) {
            kr += rgb[p3];
            kg += rgb[p3 + 1];
            kb += rgb[p3 + 2];
            kCnt++;
          }
        }
        const di = y * nw + x;
        const d3 = di * 3;
        if (kCnt > 0) {
          nMask[di] = 0;
          nRgb[d3] = kr / kCnt;
          nRgb[d3 + 1] = kg / kCnt;
          nRgb[d3 + 2] = kb / kCnt;
        } else {
          nMask[di] = 1;
          nRgb[d3] = ar * 0.25;
          nRgb[d3 + 1] = ag * 0.25;
          nRgb[d3 + 2] = ab * 0.25;
        }
      }
    }
    return { rgb: nRgb, mask: nMask, w: nw, h: nh };
  }

  function diffuseLevel(rgb, mask, w, h, iterations) {
    const tmp = new Float32Array(rgb.length);
    for (let iter = 0; iter < iterations; iter++) {
      tmp.set(rgb);
      for (let y = 0; y < h; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y + 1 < h ? y + 1 : h - 1;
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const idx = row + x;
          if (mask[idx] === 0) continue;
          const xm = x > 0 ? x - 1 : 0;
          const xp = x + 1 < w ? x + 1 : w - 1;

          const iL = row + xm;
          const iR = row + xp;
          const iU = ym * w + x;
          const iD = yp * w + x;
          const iUL = ym * w + xm;
          const iUR = ym * w + xp;
          const iDL = yp * w + xm;
          const iDR = yp * w + xp;

          const p3 = idx * 3;
          // 8-neighbor weighted Jacobi step favoring cardinal axes (4*cardinal + 1*diag) / 20
          for (let c = 0; c < 3; c++) {
            rgb[p3 + c] = (
              4.0 * (tmp[iL * 3 + c] + tmp[iR * 3 + c] + tmp[iU * 3 + c] + tmp[iD * 3 + c]) +
              (tmp[iUL * 3 + c] + tmp[iUR * 3 + c] + tmp[iDL * 3 + c] + tmp[iDR * 3 + c])
            ) * 0.05;
          }
        }
      }
    }
  }

  function initializeCoarseFromKnown(rgb, mask, w, h) {
    // Seed masked pixels from global mean of known border pixels first
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] === 0) {
        sr += rgb[i * 3];
        sg += rgb[i * 3 + 1];
        sb += rgb[i * 3 + 2];
        cnt++;
      }
    }
    if (cnt === 0) return;
    const mr = sr / cnt;
    const mg = sg / cnt;
    const mb = sb / cnt;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] === 1) {
        rgb[i * 3] = mr;
        rgb[i * 3 + 1] = mg;
        rgb[i * 3 + 2] = mb;
      }
    }
    // Propagate strongly from known edges at coarsest level
    diffuseLevel(rgb, mask, w, h, 30);
  }

  function upsampleIntoMasked(coarseRgb, cw, ch, fineRgb, fineMask, fw, fh) {
    const sxScale = cw / fw;
    const syScale = ch / fh;
    for (let y = 0; y < fh; y++) {
      const cy = clamp(y * syScale - 0.5, 0, ch - 1.001);
      const y0 = Math.floor(cy);
      const y1 = Math.min(ch - 1, y0 + 1);
      const ty = cy - y0;
      const row = y * fw;

      for (let x = 0; x < fw; x++) {
        const idx = row + x;
        if (fineMask[idx] === 0) continue;
        const cx = clamp(x * sxScale - 0.5, 0, cw - 1.001);
        const x0 = Math.floor(cx);
        const x1 = Math.min(cw - 1, x0 + 1);
        const tx = cx - x0;

        const i00 = (y0 * cw + x0) * 3;
        const i10 = (y0 * cw + x1) * 3;
        const i01 = (y1 * cw + x0) * 3;
        const i11 = (y1 * cw + x1) * 3;
        const out3 = idx * 3;

        for (let c = 0; c < 3; c++) {
          const top = coarseRgb[i00 + c] * (1.0 - tx) + coarseRgb[i10 + c] * tx;
          const bot = coarseRgb[i01 + c] * (1.0 - tx) + coarseRgb[i11 + c] * tx;
          fineRgb[out3 + c] = top * (1.0 - ty) + bot * ty;
        }
      }
    }
  }

  function synthesizeBoundaryTexture(rgb, origRgb, mask, w, h) {
    // Collect high-frequency residual samples from known pixels just outside the mask
    const residualsR = [];
    const residualsG = [];
    const residualsB = [];

    for (let y = 1; y < h - 1; y += 2) {
      const row = y * w;
      for (let x = 1; x < w - 1; x += 2) {
        const idx = row + x;
        if (mask[idx] === 1) continue;
        // Sample clean ring pixels inside patch
        const iL = idx - 1, iR = idx + 1, iU = idx - w, iD = idx + w;
        if (mask[iL] || mask[iR] || mask[iU] || mask[iD]) continue;
        const p3 = idx * 3;
        const br = (origRgb[iL * 3] + origRgb[iR * 3] + origRgb[iU * 3] + origRgb[iD * 3]) * 0.25;
        const bg = (origRgb[iL * 3 + 1] + origRgb[iR * 3 + 1] + origRgb[iU * 3 + 1] + origRgb[iD * 3 + 1]) * 0.25;
        const bb = (origRgb[iL * 3 + 2] + origRgb[iR * 3 + 2] + origRgb[iU * 3 + 2] + origRgb[iD * 3 + 2]) * 0.25;
        const dr = origRgb[p3] - br;
        const dg = origRgb[p3 + 1] - bg;
        const db = origRgb[p3 + 2] - bb;
        // Skip strong edge jumps so we synthesize fine grain/surface texture without cloning seams
        if (Math.abs(dr) + Math.abs(dg) + Math.abs(db) < 38) {
          residualsR.push(dr);
          residualsG.push(dg);
          residualsB.push(db);
        }
      }
    }

    const rCount = residualsR.length;
    if (rCount < 8) return;

    // Deterministic spatial hash lookup for natural micro-texture & feathered 2px border blend
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        const idx = row + x;
        if (mask[idx] === 0) continue;
        const hVal = (((x * 374761393) ^ (y * 668265263)) >>> 0) % rCount;
        const p3 = idx * 3;
        rgb[p3]     = clamp(rgb[p3]     + residualsR[hVal] * 0.72, 0, 255);
        rgb[p3 + 1] = clamp(rgb[p3 + 1] + residualsG[hVal] * 0.72, 0, 255);
        rgb[p3 + 2] = clamp(rgb[p3 + 2] + residualsB[hVal] * 0.72, 0, 255);
      }
    }
  }

  function solveSingleStrokeInpaint(ctx, w, h, stroke) {
    const pts = stroke.points || [];
    if (!pts.length) return;

    const minDim = Math.min(w, h);
    const radiusPx = Math.max(4, (stroke.radiusNorm || 0.035) * minDim);
    const margin = Math.max(28, Math.round(radiusPx * 2.1));

    let minU = 1.0, maxU = 0.0, minV = 1.0, maxV = 0.0;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] < minU) minU = pts[i][0];
      if (pts[i][0] > maxU) maxU = pts[i][0];
      if (pts[i][1] < minV) minV = pts[i][1];
      if (pts[i][1] > maxV) maxV = pts[i][1];
    }

    const bx = Math.max(0, Math.floor(minU * w - margin));
    const by = Math.max(0, Math.floor(minV * h - margin));
    const bx2 = Math.min(w, Math.ceil(maxU * w + margin));
    const by2 = Math.min(h, Math.ceil(maxV * h + margin));
    const bw = Math.max(4, bx2 - bx);
    const bh = Math.max(4, by2 - by);

    const imgData = ctx.getImageData(bx, by, bw, bh);
    const data = imgData.data;
    const mask = rasterizeStrokeMask(w, h, bx, by, bw, bh, stroke);

    const total = bw * bh;
    const baseRgb = new Float32Array(total * 3);
    const origRgb = new Float32Array(total * 3);
    for (let i = 0, p = 0; i < total; i++, p += 4) {
      baseRgb[i * 3]     = data[p];
      baseRgb[i * 3 + 1] = data[p + 1];
      baseRgb[i * 3 + 2] = data[p + 2];
    }
    origRgb.set(baseRgb);

    // Build 4-level Gaussian/Harmonic Pyramid
    const levels = [{ rgb: baseRgb, mask, w: bw, h: bh }];
    while (levels.length < 5) {
      const top = levels[levels.length - 1];
      if (top.w <= 8 || top.h <= 8) break;
      levels.push(buildPyramidLevel(top.rgb, top.mask, top.w, top.h));
    }

    // Solve coarsest -> finest
    const coarsest = levels[levels.length - 1];
    initializeCoarseFromKnown(coarsest.rgb, coarsest.mask, coarsest.w, coarsest.h);

    for (let l = levels.length - 2; l >= 0; l--) {
      const coarse = levels[l + 1];
      const fine = levels[l];
      upsampleIntoMasked(coarse.rgb, coarse.w, coarse.h, fine.rgb, fine.mask, fine.w, fine.h);
      const iters = l === 0 ? 12 : (l === 1 ? 16 : 22);
      diffuseLevel(fine.rgb, fine.mask, fine.w, fine.h, iters);
    }

    // Re-inject boundary micro-texture so repaired surface blends invisibly into real grain/sky/stone
    synthesizeBoundaryTexture(baseRgb, origRgb, mask, bw, bh);

    // Write back with 1px anti-aliased edge feathering
    for (let y = 0; y < bh; y++) {
      const row = y * bw;
      for (let x = 0; x < bw; x++) {
        const idx = row + x;
        if (mask[idx] === 0) continue;
        let alpha = 1.0;
        if (x > 0 && x + 1 < bw && y > 0 && y + 1 < bh) {
          const nKnown =
            (mask[idx - 1] === 0 ? 1 : 0) +
            (mask[idx + 1] === 0 ? 1 : 0) +
            (mask[idx - bw] === 0 ? 1 : 0) +
            (mask[idx + bw] === 0 ? 1 : 0);
          if (nKnown > 0) alpha = 0.72;
        }
        const p = idx * 4;
        const i3 = idx * 3;
        data[p]     = clamp(Math.round(origRgb[i3] * (1.0 - alpha) + baseRgb[i3] * alpha), 0, 255);
        data[p + 1] = clamp(Math.round(origRgb[i3 + 1] * (1.0 - alpha) + baseRgb[i3 + 1] * alpha), 0, 255);
        data[p + 2] = clamp(Math.round(origRgb[i3 + 2] * (1.0 - alpha) + baseRgb[i3 + 2] * alpha), 0, 255);
      }
    }

    ctx.putImageData(imgData, bx, by);
  }

  /**
   * Applies non-destructive object removal strokes onto a clean canvas clone (or in-place canvas).
   * @param {HTMLImageElement|HTMLCanvasElement} source
   * @param {Array} strokes - [{ points: [[u, v], ...], radiusNorm: 0.035 }]
   * @param {Object} [options] - { inPlace: boolean }
   * @returns {HTMLCanvasElement}
   */
  function applyEraseStrokes(source, strokes, options) {
    const opts = options || {};
    const w = source.naturalWidth || source.width;
    const h = source.naturalHeight || source.height;
    let workCanvas;
    let ctx;

    if (opts.inPlace && source instanceof HTMLCanvasElement) {
      workCanvas = source;
      ctx = workCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
    } else {
      workCanvas = document.createElement('canvas');
      workCanvas.width = w;
      workCanvas.height = h;
      ctx = workCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      ctx.drawImage(source, 0, 0, w, h);
    }

    if (Array.isArray(strokes) && strokes.length > 0) {
      for (let i = 0; i < strokes.length; i++) {
        solveSingleStrokeInpaint(ctx, w, h, strokes[i]);
      }
    }
    return workCanvas;
  }

  global.BlueDotInpaint = {
    applyEraseStrokes
  };
})(window);
