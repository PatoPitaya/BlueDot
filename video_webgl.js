/**
 * BlueDot Video Engine — WebGL 1.0 / GLSL ES 1.00 GPU Engine for Sony A7R III
 * Unified inside BlueDot.
 *
 * Features:
 * - Strict WebGL 1.0 / GLSL ES 1.00 compatibility (iOS Safari & Android Chrome)
 * - 12 Cinematic 3D LUT (64x64x64 @ 512x512 atlas) presets including Acros B&N
 * - Sony A7R III Input Color Space Transform (Auto/PP Off, Sony HLG PP10, Sony S-Log2/Cine4)
 * - Triangular-PDF dithering in GLSL ES 1.00 before 8-bit quantization (zero banding in 8-bit 4:2:0)
 * - Spatial GPU masks: 3D Subject Pop vs. cool background, Sky/Foreground drama, Orton glow,
 *   Radial warm spotlight, CineStill 800T halation, IBIS soft 6% crop, and animated film grain (u_time)
 * - Fast video frame AI Auto Balance analyzer + live 12-preset thumbnail renderer
 */
(function (global) {
  'use strict';

  const LUT_SIZE = 64;
  const ATLAS_TILES = 8;
  const ATLAS_DIM = LUT_SIZE * ATLAS_TILES; // 512

  const VIDEO_PRESETS = [
    ...(global.BlueDotEngine?.quickLooks || []),
    {
      id: 'tide-matte',
      name: 'Tide Matte',
      shortName: 'Tide Matte',
      slug: 'TideMatte',
      color: '#8FA395',
      grain: 0.024,
      halation: 0.08,
      halationTint: [1.0, 0.74, 0.34],
      defaultSpatial: { subjectPop: 0.20, skyDrama: 0.25, foregroundAnchor: 0.20, ortonGlow: 0.10, radialLight: 0.0 }
    },
    {
      id: 'apex-3d',
      name: 'Apex 3D',
      shortName: 'Apex 3D',
      slug: 'Apex3D',
      color: '#8AB4C8',
      grain: 0.018,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.75, skyDrama: 0.20, foregroundAnchor: 0.25, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'mist-glow',
      name: 'Mist Glow',
      shortName: 'Mist Glow',
      slug: 'MistGlow',
      color: '#D8C8B4',
      grain: 0.020,
      halation: 0.10,
      halationTint: [1.0, 0.64, 0.26],
      defaultSpatial: { subjectPop: 0.20, skyDrama: 0.60, foregroundAnchor: 0.40, ortonGlow: 0.55, radialLight: 0.0 }
    },
    {
      id: 'solar-halo',
      name: 'Solar Halo',
      shortName: 'Solar Halo',
      slug: 'SolarHalo',
      color: '#E0A354',
      grain: 0.020,
      halation: 0.14,
      halationTint: [1.0, 0.68, 0.30],
      defaultSpatial: { subjectPop: 0.35, skyDrama: 0.30, foregroundAnchor: 0.25, ortonGlow: 0.22, radialLight: 0.65 }
    },
    {
      id: 'classic-chrome',
      name: 'Classic Chrome',
      shortName: 'Classic Chrome',
      slug: 'ClassicChrome',
      color: '#7A8F99',
      grain: 0.020,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'classic-neg',
      name: 'Classic Neg',
      shortName: 'Classic Neg',
      slug: 'ClassicNeg',
      color: '#4E7A68',
      grain: 0.028,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'velvia',
      name: 'Velvia',
      shortName: 'Velvia',
      slug: 'Velvia',
      color: '#2E8B57',
      grain: 0.014,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'nostalgic-neg',
      name: 'Nostalgic Neg',
      shortName: 'Nostalgic',
      slug: 'NostalgicNeg',
      color: '#C48A47',
      grain: 0.024,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'portra-400',
      name: 'Portra 400',
      shortName: 'Portra 400',
      slug: 'Portra400',
      color: '#D9A773',
      grain: 0.024,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'cinestill-800t',
      name: 'CineStill 800T',
      shortName: 'CineStill 800T',
      slug: 'CineStill800T',
      color: '#D9483B',
      grain: 0.032,
      halation: 0.68,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'cinema-2383',
      name: 'Cinema 2383',
      shortName: 'Cinema 2383',
      slug: 'Cinema2383',
      color: '#2D9FA8',
      grain: 0.020,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'vintage-70s',
      name: 'Vintage 70s',
      shortName: 'Vintage 70s',
      slug: 'Vintage70s',
      color: '#D49B4B',
      grain: 0.032,
      halation: 0.06,
      halationTint: [1.0, 0.62, 0.24],
      defaultSpatial: { subjectPop: 0.0, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'cyberpunk',
      name: 'Cyberpunk',
      shortName: 'Cyberpunk',
      slug: 'Cyberpunk',
      color: '#C84BC4',
      grain: 0.022,
      halation: 0.28,
      halationTint: [1.0, 0.20, 0.65],
      defaultSpatial: { subjectPop: 0.15, skyDrama: 0.0, foregroundAnchor: 0.0, ortonGlow: 0.0, radialLight: 0.0 }
    },
    {
      id: 'gta-vice',
      name: 'GTA Vice',
      shortName: 'GTA Vice',
      slug: 'GTAVice',
      color: '#F2798F',
      grain: 0.020,
      halation: 0.18,
      halationTint: [1.0, 0.45, 0.55],
      defaultSpatial: { subjectPop: 0.10, skyDrama: 0.15, foregroundAnchor: 0.0, ortonGlow: 0.12, radialLight: 0.0 }
    },
    {
      id: 'acros-bw',
      name: 'Acros B&N',
      shortName: 'Acros B&N',
      slug: 'AcrosBN',
      color: '#B8B8BC',
      grain: 0.030,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      defaultSpatial: { subjectPop: 0.15, skyDrama: 0.20, foregroundAnchor: 0.15, ortonGlow: 0.0, radialLight: 0.0 }
    }
  ];

  const LUT_CACHE = {};

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  /**
   * Mathematically synthesizes Fujifilm ACROS B&W silver-halide 64^3 LUT (512x512 atlas).
   * Orthochromatic panchromatic response: luminous greens/skins, deep sky contrast,
   * velvety shadow roll-off and rich highlight shoulder.
   */
  function generateAcrosLUTData() {
    const data = new Uint8Array(ATLAS_DIM * ATLAS_DIM * 4);
    const inv63 = 1.0 / 63.0;

    for (let b = 0; b < LUT_SIZE; b++) {
      const tileX = b % ATLAS_TILES;
      const tileY = (b / ATLAS_TILES) | 0;
      const baseX = tileX * LUT_SIZE;
      const baseY = tileY * LUT_SIZE;
      const fb = b * inv63;

      for (let g = 0; g < LUT_SIZE; g++) {
        const fg = g * inv63;
        const rowOffset = (baseY + g) * ATLAS_DIM + baseX;

        for (let r = 0; r < LUT_SIZE; r++) {
          const fr = r * inv63;
          // Fujifilm Acros orthochromatic sensitivity + subtle red filter sky depth
          const skyFactor = clamp(fb - Math.max(fr, fg), 0.0, 1.0);
          let lum = clamp(0.325 * fr + 0.575 * fg + 0.100 * fb - 0.11 * skyFactor, 0.0, 1.0);

          // Rich silver-halide S-curve with velvety toe and smooth highlight shoulder
          const sCurve = lum * lum * (3.0 - 2.0 * lum);
          lum = lum * 0.34 + sCurve * 0.66;
          // Crisp deep blacks (1.03 contrast pivot) + smooth highlight roll
          lum = clamp((lum - 0.45) * 1.12 + 0.45, 0.0, 1.0);
          lum = lum * 0.96 + smoothstep(0.0, 1.0, lum) * 0.04;
          const out = clamp(lum * 0.988 + 0.008, 0.0, 1.0);

          // Ultra-subtle selenium / neutral silver warmth in mid-shadows
          const midWeight = clamp(1.0 - Math.abs(out - 0.35) * 2.2, 0.0, 1.0);
          const rr = clamp(out + 0.006 * midWeight, 0.0, 1.0);
          const gg = clamp(out + 0.002 * midWeight, 0.0, 1.0);
          const bb = clamp(out - 0.005 * midWeight, 0.0, 1.0);

          const idx = (rowOffset + r) * 4;
          data[idx]     = (rr * 255.0 + 0.5) | 0;
          data[idx + 1] = (gg * 255.0 + 0.5) | 0;
          data[idx + 2] = (bb * 255.0 + 0.5) | 0;
          data[idx + 3] = 255;
        }
      }
    }
    return data;
  }

  function buildVideoLUTData(presetId) {
    const key = presetId || 'tide-matte';
    if (LUT_CACHE[key]) return LUT_CACHE[key];
    let data;
    if (key === 'acros-bw') {
      data = generateAcrosLUTData();
    } else if (global.BlueDotEngine && typeof global.BlueDotEngine.generateLUTData === 'function') {
      data = global.BlueDotEngine.generateLUTData(key);
    } else {
      data = generateAcrosLUTData();
    }
    LUT_CACHE[key] = data;
    return data;
  }

  // ---------- Format Crop, Zoom, Rotation & IBIS UV Math ----------

  const VIDEO_FORMAT_RATIOS = {
    'orig': null,
    '16:9': 16.0 / 9.0,
    '9:16': 9.0 / 16.0,
    '4:5':  4.0 / 5.0,
    '5:4':  5.0 / 4.0,
    '1:1':  1.0
  };

  function computeVideoCropUV(srcW, srcH, formatId, panX, panY, zoom, rotateDeg, angleDeg, ibisEnabled) {
    const vw = Math.max(1, srcW || 1920);
    const vh = Math.max(1, srcH || 1080);

    // Normalize discrete 90° steps and fine straighten angle
    const rotStep = (((Math.round((rotateDeg || 0) / 90) % 4) + 4) % 4) * 90;
    const fineAng = clamp(typeof angleDeg === 'number' ? angleDeg : 0.0, -15.0, 15.0);
    const totalRad = ((rotStep + fineAng) * Math.PI) / 180.0;
    const cosR = Math.cos(totalRad);
    const sinR = Math.sin(totalRad);
    const ca = Math.abs(cosR);
    const sa = Math.abs(sinR);

    const swapDims = rotStep === 90 || rotStep === 270;
    const rotW = swapDims ? vh : vw;
    const rotH = swapDims ? vw : vh;
    const rotRatio = rotW / rotH;
    const targetRatio = VIDEO_FORMAT_RATIOS[formatId];

    let baseW = rotW;
    let baseH = rotH;
    if (targetRatio) {
      if (rotRatio > targetRatio) {
        baseH = rotH;
        baseW = rotH * targetRatio;
      } else {
        baseW = rotW;
        baseH = rotW / targetRatio;
      }
    }

    // Auto-inscribed scale so rotated rectangle stays 100% inside [0..vw, 0..vh]
    const sFit = Math.max(
      (baseW * ca + baseH * sa) / vw,
      (baseW * sa + baseH * ca) / vh,
      1.0
    );
    const z = clamp(typeof zoom === 'number' ? zoom : 1.0, 1.0, 3.0);
    const ibisScale = ibisEnabled ? 1.06 : 1.0;
    const totalScale = sFit * z * ibisScale;

    const effW = baseW / totalScale;
    const effH = baseH / totalScale;

    const boundW = effW * ca + effH * sa;
    const boundH = effW * sa + effH * ca;
    const maxPanX = Math.max(0.0, (vw - boundW) * 0.5);
    const maxPanY = Math.max(0.0, (vh - boundH) * 0.5);

    const px = clamp(typeof panX === 'number' ? panX : 0.0, -1.0, 1.0);
    const py = clamp(typeof panY === 'number' ? panY : 0.0, -1.0, 1.0);
    const cx = vw * 0.5 + px * maxPanX;
    const cy = vh * 0.5 + py * maxPanY;

    const uvAxisX = [(effW * cosR) / vw, (-effW * sinR) / vh];
    const uvAxisY = [(effH * sinR) / vw, (effH * cosR) / vh];

    return {
      uvCenter: [cx / vw, cy / vh],
      uvAxisX,
      uvAxisY,
      uvScale: [Math.hypot(uvAxisX[0], uvAxisX[1]), Math.hypot(uvAxisY[0], uvAxisY[1])],
      cosR,
      sinR,
      maxPanX,
      maxPanY,
      canPanX: maxPanX > 2.0,
      canPanY: maxPanY > 2.0,
      canPan: maxPanX > 2.0 || maxPanY > 2.0,
      outRatio: targetRatio || rotRatio,
      effW: Math.max(2, Math.round(effW)),
      effH: Math.max(2, Math.round(effH))
    };
  }

  // ---------- WebGL 1.0 / GLSL ES 1.00 Shaders ----------

  const VIDEO_VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_texCoord;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
      v_texCoord = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    }
  `;

  const VIDEO_FRAG_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    uniform sampler2D u_video;
    uniform sampler2D u_lut;
    uniform sampler2D u_lut2;
    uniform float u_blendStrength;
    uniform vec2 u_texSize;
    uniform vec2 u_uvCenter;
    uniform vec2 u_uvAxisX;
    uniform vec2 u_uvAxisY;

    uniform float u_camProfile;
    uniform float u_intensity;
    uniform float u_compareOriginal;

    // Shared manual color controls (photo/video tonal parity)
    uniform float u_manualExposure;
    uniform float u_manualContrast;
    uniform float u_manualShadow;
    uniform float u_manualHighlight;
    uniform float u_manualBlacks;
    uniform float u_manualWarmth;
    uniform float u_manualTint;
    uniform float u_manualSaturation;

    // IA Auto Balance
    uniform float u_autoEnabled;
    uniform float u_autoExp;
    uniform float u_autoShadow;
    uniform float u_autoHi;
    uniform vec3 u_autoWb;

    // Spatial & Optical Masks
    uniform float u_subjectPop;
    uniform float u_skyDrama;
    uniform float u_foregroundAnchor;
    uniform float u_ortonGlow;
    uniform float u_radialLight;
    uniform float u_fxHdr;
    uniform float u_editorialMode;
    uniform float u_fxDream;
    uniform float u_fxGlow;
    uniform float u_sharpStrength;
    uniform float u_denoise;

    // Halation, Grain & Animated Dithering
    uniform float u_halation;
    uniform vec3 u_halationTint;
    uniform float u_grain;
    uniform float u_time;

    varying vec2 v_texCoord;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec2 mapFrameUV(vec2 uv) {
      vec2 rel = uv - vec2(0.5);
      return clamp(u_uvCenter + rel.x * u_uvAxisX + rel.y * u_uvAxisY, vec2(0.001), vec2(0.999));
    }

    vec3 huePreservingShoulder(vec3 lin, float knee, float gain) {
      float peak = max(lin.r, max(lin.g, lin.b));
      if (peak <= 0.0001) return vec3(0.0);
      float mappedPeak = (peak / (peak + knee)) * gain;
      return clamp(lin * (mappedPeak / peak), 0.0, 1.0);
    }

    // Sony A7R III Input Color Space Transform (CST)
    // profile 0: Auto / PP Off (Rec.709 passthrough)
    // profile 1: Sony HLG (PP10 BT.2100 -> Rec.709 hue-preserving roll-off)
    // profile 2: Sony S-Log2 / Cine4 (S-Log2 inverse -> S-Gamut normalize -> Rec.709)
    vec3 applyCameraCST(vec3 rgb, float profile) {
      if (profile < 0.5) {
        return rgb;
      }

      if (profile < 1.5) {
        // Sony HLG (PP10): ITU-R BT.2100 inverse OETF
        vec3 loLin = (rgb * rgb) / 3.0;
        vec3 hiLin = (exp((max(rgb, vec3(0.5)) - vec3(0.55991073)) / 0.17883277) + vec3(0.28466892)) / 12.0;
        vec3 hlgLin = mix(loLin, hiLin, step(vec3(0.5), rgb));

        // Gentle Rec.2020 -> Rec.709 chroma compression
        mat3 rec2020To709 = mat3(
           1.320, -0.250, -0.070,
          -0.110,  1.160, -0.050,
          -0.015, -0.085,  1.100
        );
        vec3 lin709 = max(rec2020To709 * hlgLin * 1.18, vec3(0.0));
        // Hue-preserving highlight roll-off + Rec.709 display gamma (protects vivid LEDs & neon)
        vec3 mapped = huePreservingShoulder(lin709, 0.28, 1.24);
        return pow(mapped, vec3(1.0 / 2.2));
      }

      // Sony S-Log2 / Cine4 inverse curve
      vec3 slogLo = (rgb - vec3(0.03000122)) / 3.538813;
      vec3 slogHi = (pow(vec3(10.0), (max(rgb, vec3(0.03000122)) - vec3(0.646596)) / 0.432699) - vec3(0.037584)) * 0.9;
      vec3 linSlog = max(mix(slogLo, slogHi, step(vec3(0.03000122), rgb)), vec3(0.0));

      // S-Gamut -> Rec.709 balanced chroma transform + middle-gray anchor
      mat3 sGamutTo709 = mat3(
         1.260, -0.190, -0.070,
        -0.100,  1.180, -0.080,
         0.010, -0.120,  1.110
      );
      vec3 lin = max(sGamutTo709 * (linSlog * 1.42), vec3(0.0));
      vec3 toneMapped = huePreservingShoulder(lin, 0.32, 1.28);
      vec3 srgb = pow(toneMapped, vec3(1.0 / 2.22));
      // Subtle toe anchor so S-Log2 blacks sit cleanly without haze
      float lum = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
      float blackLift = smoothstep(0.0, 0.25, lum);
      return clamp(srgb * mix(0.88, 1.0, blackLift), 0.0, 1.0);
    }

    vec3 applyVideoAutoBalance(vec3 rgb) {
      if (u_autoEnabled < 0.5) return rgb;
      vec3 c = clamp(rgb * u_autoWb, 0.0, 1.0);

      if (abs(u_autoExp) > 0.005) {
        vec3 lin = pow(c, vec3(1.85));
        float gain = pow(2.0, u_autoExp);
        float lumLin = dot(lin, vec3(0.2126, 0.7152, 0.0722));
        float peak = max(lin.r, max(lin.g, lin.b));
        float protect = 1.0 - smoothstep(0.46, 0.95, max(lumLin, peak * 0.90)) * 0.78;
        float exposureGain = u_autoExp > 0.0 ? min(mix(1.0, gain, protect), 1.0 / max(peak, 0.001)) : gain;
        vec3 boosted = lin * exposureGain;
        c = clamp(pow(boosted, vec3(1.0 / 1.85)), 0.0, 1.0);
      }

      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      if (u_autoShadow > 0.005) {
        float shadowBand = 1.0 - smoothstep(0.04, 0.54, lum);
        float guard = smoothstep(0.004, 0.032, lum);
        float peak = max(c.r, max(c.g, c.b));
        float lift = u_autoShadow * shadowBand * guard * (1.0 - smoothstep(0.68, 0.99, peak));
        float targetLum = lum + lift * (0.24 * (1.0 - lum));
        c = clamp(c * min(targetLum / max(lum, 0.002), 2.4), 0.0, 1.0);
      }

      if (u_autoHi > 0.005) {
        float lumNow = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float hiMask = smoothstep(0.64, 0.99, max(lumNow, max(c.r, max(c.g, c.b)) * 0.90));
        c = clamp(c * (1.0 - u_autoHi * 0.14 * hiMask), 0.0, 1.0);
      }
      return c;
    }

    vec3 applyVideoManualTone(vec3 rgb) {
      vec3 lin = pow(max(rgb, vec3(0.0)), vec3(2.2));
      lin *= pow(2.0, u_manualExposure);
      vec3 c = clamp(pow(max(lin, vec3(0.0)), vec3(1.0 / 2.2)), 0.0, 1.0);

      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += vec3((lum - 0.5) * (u_manualContrast - 1.0));
      float shadows = pow(1.0 - clamp(lum, 0.0, 1.0), 2.0);
      c += vec3(u_manualShadow * 0.22 * shadows);
      float highlights = smoothstep(0.58, 1.0, lum);
      c -= vec3(u_manualHighlight * 0.16 * highlights);

      c.r += u_manualWarmth * 0.065;
      c.b -= u_manualWarmth * 0.065;
      c.r += u_manualTint * 0.018;
      c.g -= u_manualTint * 0.045;
      c.b += u_manualTint * 0.018;
      float adjustedLum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(adjustedLum), c, u_manualSaturation);
      if (u_manualBlacks < 0.0) {
        c *= 1.0 + u_manualBlacks * 2.4 * (1.0 - smoothstep(0.03, 0.55, adjustedLum));
      } else {
        c += (1.0 - c) * u_manualBlacks;
      }
      return clamp(c, 0.0, 1.0);
    }

    vec3 sampleLUTSlice(sampler2D lut, vec3 c, float sliceIdx) {
      float tx = mod(sliceIdx, 8.0);
      float ty = floor(sliceIdx / 8.0);
      vec2 base = vec2(tx * 64.0, ty * 64.0);
      vec2 px = base + vec2(0.5) + c.rg * 63.0;
      return texture2D(lut, px / 512.0).rgb;
    }

    vec3 sampleLUT64(sampler2D lut, vec3 col) {
      vec3 c = clamp(col, 0.0, 1.0);
      float bScaled = c.b * 63.0;
      float b0 = floor(bScaled);
      float b1 = min(b0 + 1.0, 63.0);
      float f = bScaled - b0;
      return mix(sampleLUTSlice(lut, c, b0), sampleLUTSlice(lut, c, b1), f);
    }

    // Fast approximate display-space sample for neighbor blur taps (avoids 25x exp/pow CST calls per pixel)
    vec3 fastTapDisplay(vec3 raw, float profile) {
      if (profile < 0.5) return raw;
      if (profile < 1.5) return clamp(pow(max(raw, vec3(0.001)), vec3(0.85)) * 1.12, 0.0, 1.0);
      return clamp((raw - 0.025) * 1.32, 0.0, 1.0);
    }

    vec3 applySpatialMasks(vec3 graded, vec2 screenUV, vec2 frameUV) {
      vec3 col = graded;
      vec2 uvScale = vec2(length(u_uvAxisX), length(u_uvAxisY));
      vec2 stepUV = (vec2(3.5) / max(u_texSize, vec2(64.0))) * uvScale;

      // 1. Subject Pop 3D vs Cool Background
      if (u_subjectPop > 0.005) {
        vec3 n1 = fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2( stepUV.x, 0.0), 0.001, 0.999)).rgb, u_camProfile);
        vec3 n2 = fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(-stepUV.x, 0.0), 0.001, 0.999)).rgb, u_camProfile);
        vec3 n3 = fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(0.0,  stepUV.y), 0.001, 0.999)).rgb, u_camProfile);
        vec3 n4 = fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(0.0, -stepUV.y), 0.001, 0.999)).rgb, u_camProfile);
        float avgL = dot((n1 + n2 + n3 + n4) * 0.25, vec3(0.2126, 0.7152, 0.0722));
        float curL = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float hiFreq = clamp(abs(curL - avgL) * 7.5, 0.0, 1.0);

        vec2 d = (screenUV - vec2(0.5, 0.48)) * vec2(1.0, 0.86);
        float radialMask = 1.0 - smoothstep(0.14, 0.62, length(d));
        float mask = clamp(radialMask * (0.72 + 0.40 * hiFreq), 0.0, 1.0);
        float bgMask = 1.0 - mask;

        float micro = clamp((curL - avgL) * (1.25 * u_subjectPop), -0.14, 0.18);
        vec3 subj = clamp(col + vec3(micro), 0.0, 1.0);
        float specMask = smoothstep(0.55, 0.92, curL) * hiFreq;
        subj = clamp(subj * (1.0 + u_subjectPop * 0.10 * specMask) + vec3(0.012, 0.005, -0.008) * u_subjectPop, 0.0, 1.0);

        vec3 bg = col * mix(1.0, 0.78, u_subjectPop);
        float shWeight = 1.0 - smoothstep(0.06, 0.52, curL);
        bg = clamp(bg + vec3(-0.016, 0.006, 0.024) * u_subjectPop * shWeight, 0.0, 1.0);
        col = mix(bg, subj, mask + (1.0 - u_subjectPop) * bgMask * 0.15);
      }

      // 2. Sky Drama & Foreground Anchor
      if (u_skyDrama > 0.005 || u_foregroundAnchor > 0.005) {
        float lumaNow = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float skyGrad = 1.0 - smoothstep(0.0, 0.46, screenUV.y);
        float skyWeight = skyGrad * smoothstep(0.32, 0.85, lumaNow) * u_skyDrama;
        col = clamp(col * (1.0 - skyWeight * 0.24) + vec3(-0.008, 0.002, 0.014) * skyWeight, 0.0, 1.0);

        float fgGrad = smoothstep(0.56, 1.0, screenUV.y);
        float fgWeight = fgGrad * u_foregroundAnchor;
        col = mix(col, clamp((col - 0.36) * (1.0 + 0.22 * fgWeight) + 0.34, 0.0, 1.0), fgWeight * 0.85);
      }

      // 3. Orton Glow (8-tap radial Gaussian bloom on highlights while keeping deep blacks)
      if (u_ortonGlow > 0.005) {
        vec2 ortonRad = (vec2(10.0) / max(u_texSize, vec2(64.0))) * uvScale;
        vec3 bloom = vec3(0.0);
        const float GOLDEN = 2.39996323;
        for (int i = 0; i < 8; i++) {
          float fi = float(i);
          float nr = 0.45 + 0.55 * sqrt((fi + 0.5) / 8.0);
          float ang = fi * GOLDEN;
          vec2 off = vec2(cos(ang), sin(ang)) * (nr * ortonRad);
          vec3 s = fastTapDisplay(texture2D(u_video, clamp(frameUV + off, 0.001, 0.999)).rgb, u_camProfile);
          float sl = dot(s, vec3(0.2126, 0.7152, 0.0722));
          float wHi = smoothstep(0.58, 0.96, sl);
          bloom += s * wHi;
        }
        bloom /= 8.0;
        float curLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float deepProtect = smoothstep(0.08, 0.32, curLum);
        float maxC = max(col.r, max(col.g, col.b));
        float minC = min(col.r, min(col.g, col.b));
        float sat = maxC > 0.02 ? (maxC - minC) / maxC : 0.0;
        float neonGuard = 1.0 - smoothstep(0.45, 0.85, sat) * 0.56;
        float peakGuard = 1.0 - smoothstep(0.84, 0.99, maxC) * 0.44;
        vec3 screened = 1.0 - (1.0 - col) * (1.0 - bloom * (0.80 * neonGuard * peakGuard));
        vec3 softGlow = col + bloom * vec3(1.04, 1.0, 0.94) * (0.28 * neonGuard);
        col = mix(col, mix(softGlow, screened, 0.52 * peakGuard), u_ortonGlow * 0.68 * deepProtect * neonGuard);
      }

      // 4. Radial Warm Spotlight & Organic Vignette (Solar Halo)
      if (u_radialLight > 0.005) {
        vec2 delta = (screenUV - vec2(0.5, 0.44)) * vec2(0.95, 1.15);
        float r = length(delta);
        float spot = 1.0 - smoothstep(0.10, 0.68, r);
        float periph = smoothstep(0.38, 0.95, r);
        vec3 warmLift = clamp(col * (1.0 + 0.20 * spot * u_radialLight) + vec3(0.025, 0.012, -0.010) * spot * u_radialLight, 0.0, 1.0);
        col = clamp(warmLift * (1.0 - periph * 0.26 * u_radialLight), 0.0, 1.0);
      }

      return col;
    }

    vec3 computeHalation(vec2 frameUV) {
      if (u_halation <= 0.005) return vec3(0.0);
      vec2 uvScale = vec2(length(u_uvAxisX), length(u_uvAxisY));
      vec2 rad = (vec2(8.0) / max(u_texSize, vec2(64.0))) * uvScale;
      float acc = 0.0;
      const float GOLDEN = 2.39996323;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * rad * (0.45 + 0.55 * (fi / 7.0));
        vec3 s = texture2D(u_video, clamp(frameUV + off, 0.001, 0.999)).rgb;
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
        acc += max(l - 0.78, 0.0) / 0.22;
      }
      return u_halationTint * clamp((acc / 8.0) * u_halation * 0.58, 0.0, 0.42);
    }

    vec3 applyVideoHdr(vec3 col, vec2 frameUV, float amount) {
      vec2 uvScale = vec2(length(u_uvAxisX), length(u_uvAxisY));
      vec2 stepUV = (vec2(6.0) / max(u_texSize, vec2(64.0))) * uvScale;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      float avgL = 0.25 * (
        dot(fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2( stepUV.x, 0.0), 0.001, 0.999)).rgb, u_camProfile), REC709) +
        dot(fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(-stepUV.x, 0.0), 0.001, 0.999)).rgb, u_camProfile), REC709) +
        dot(fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(0.0,  stepUV.y), 0.001, 0.999)).rgb, u_camProfile), REC709) +
        dot(fastTapDisplay(texture2D(u_video, clamp(frameUV + vec2(0.0, -stepUV.y), 0.001, 0.999)).rgb, u_camProfile), REC709)
      );
      float lum = dot(col, REC709);
      float sh = (1.0 - smoothstep(0.10, 0.56, lum)) * smoothstep(0.025, 0.15, lum) * 0.075;
      float hi = smoothstep(0.68, 0.98, lum) * 0.055;
      float sourceLum = dot(fastTapDisplay(texture2D(u_video, frameUV).rgb, u_camProfile), REC709);
      float det = clamp((sourceLum - avgL) * 0.22, -0.028, 0.028) * smoothstep(0.10, 0.30, lum);
      float targetLum = clamp(lum + (sh - hi + det) * amount, 0.0, 1.0);
      float headroom = 1.0 / max(max(col.r, max(col.g, col.b)), 0.01);
      return col * min(headroom, clamp(targetLum / max(lum, 0.002), 0.87, 1.24));
    }

    vec3 applyVideoEditorialGrade(vec3 col, vec2 uv) {
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      if (u_editorialMode < 1.5) {
        float subject = 1.0 - smoothstep(0.12, 0.52, length((uv - vec2(0.5, 0.47)) * vec2(1.0, 0.86)));
        float foreground = smoothstep(0.52, 0.97, uv.y) * (1.0 - subject);
        float mid = smoothstep(0.04, 0.27, lum) * (1.0 - smoothstep(0.60, 0.96, lum));
        vec3 graded = col * (1.0 + subject * mid * 0.14 - foreground * 0.17);
        graded *= mix(vec3(0.93, 1.0, 1.04), vec3(1.03, 1.0, 0.97), subject);
        return clamp(graded, 0.0, 1.0);
      }

      float top = 1.0 - smoothstep(0.24, 0.73, uv.y);
      float sky = top * smoothstep(0.13, 0.58, lum);
      float horizonDelta = (uv.y - 0.40) * 5.0;
      float horizon = exp(-horizonDelta * horizonDelta);
      vec3 dusk = col + (1.0 - col) * vec3(0.14, 0.045, 0.12) * sky;
      dusk = mix(dusk, dusk * vec3(0.92, 0.95, 1.09), 0.4 * top * (1.0 - horizon));
      dusk += (1.0 - dusk) * vec3(0.13, 0.05, 0.005) * sky * horizon;
      return clamp(dusk, 0.0, 1.0);
    }

    vec3 applyVideoDreamGlow(vec3 col, vec2 frameUV, float amount) {
      vec2 uvScale = vec2(length(u_uvAxisX), length(u_uvAxisY));
      vec2 radUV = (vec2(14.0) / max(u_texSize, vec2(64.0))) * uvScale;
      const float GOLDEN = 2.39996323;
      vec3 mist = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * radUV * (0.45 + 0.55 * (fi / 7.0));
        mist += fastTapDisplay(texture2D(u_video, clamp(frameUV + off, 0.001, 0.999)).rgb, u_camProfile);
      }
      mist /= 8.0;
      vec3 pastel = mist * vec3(1.05, 1.01, 0.96) + vec3(0.020, 0.012, 0.016);
      vec3 screened = 1.0 - (1.0 - col) * (1.0 - pastel * 0.48);
      return clamp(mix(col, screened, amount * 0.85), 0.0, 1.0);
    }

    void main() {
      vec2 frameUV = mapFrameUV(v_texCoord);
      vec3 rawTex = texture2D(u_video, frameUV).rgb;

      if (u_compareOriginal > 0.5) {
        gl_FragColor = vec4(rawTex, 1.0);
        return;
      }

      // 1. Sony A7R III Input CST (HLG / S-Log2 -> display space)
      float detail = 0.0;
      if (u_denoise > 0.005 || u_sharpStrength > 0.005) {
        vec2 px = 1.0 / u_texSize;
        vec3 avg = (texture2D(u_video, frameUV + vec2(px.x, 0.0)).rgb +
                    texture2D(u_video, frameUV - vec2(px.x, 0.0)).rgb +
                    texture2D(u_video, frameUV + vec2(0.0, px.y)).rgb +
                    texture2D(u_video, frameUV - vec2(0.0, px.y)).rgb) * 0.25;
        vec3 delta = rawTex - avg;
        float noiseMask = 1.0 - smoothstep(0.025, 0.11, length(delta));
        rawTex = mix(rawTex, avg, u_denoise * noiseMask * 0.68);
        detail = clamp(dot(delta, vec3(0.2126, 0.7152, 0.0722)), -0.07, 0.07);
        detail *= (1.0 - u_denoise * noiseMask * 0.7);
      }
      vec3 baseCol = applyCameraCST(rawTex, u_camProfile);

      // 2. IA Auto Balance
      baseCol = applyVideoAutoBalance(baseCol);

      // 3. 3D LUT 64^3 Grading
      vec3 graded = baseCol;
      if (u_intensity > 0.005) graded = mix(baseCol, sampleLUT64(u_lut, baseCol), u_intensity);
      if (u_blendStrength > 0.005) graded = mix(graded, sampleLUT64(u_lut2, baseCol), u_blendStrength);
      graded = applyVideoManualTone(graded);
      graded = clamp(graded + detail * u_sharpStrength, 0.0, 1.0);

      // 4. Spatial Masks (Subject Pop, Sky Drama, Orton, Radial Light) + HDR / Dream Glow
      graded = applySpatialMasks(graded, v_texCoord, frameUV);
      if (u_editorialMode > 0.5) graded = applyVideoEditorialGrade(graded, frameUV);
      if (u_fxHdr > 0.005) {
        graded = applyVideoHdr(graded, frameUV, clamp(u_fxHdr, 0.0, 1.0));
      }
      if (u_fxDream > 0.005 || u_fxGlow > 0.005) {
        float hi = smoothstep(0.35, 0.95, dot(graded, vec3(0.2126, 0.7152, 0.0722)));
        graded = applyVideoDreamGlow(graded, frameUV, min(1.0, u_fxDream + 0.55 * hi * u_fxGlow));
      }

      // 5. Halation (CineStill 800T / Solar Halo)
      vec3 halo = computeHalation(frameUV);
      graded = 1.0 - (1.0 - graded) * (1.0 - halo);

      // Hue-preserving soft highlight knee before grain & dithering
      float mxOut = max(graded.r, max(graded.g, graded.b));
      float mxBase = max(baseCol.r, max(baseCol.g, baseCol.b));
      if (mxOut > max(0.86, mxBase)) {
        float overOut = (mxOut - 0.86) / 0.14;
        float kneeOut = max(mxBase, 0.86 + 0.14 * overOut / (1.0 + 0.18 * overOut));
        graded = clamp(graded * (kneeOut / max(mxOut, 0.001)), 0.0, 1.0);
      }

      // 6. Animated Film Grain (u_time)
      if (u_grain > 0.001) {
        vec2 seed = gl_FragCoord.xy + vec2(fract(u_time) * 193.7, fract(u_time * 1.37) * 241.3);
        float g1 = hash12(seed);
        float g2 = hash12(seed + vec2(23.1, 41.7));
        float noise = (g1 + g2 - 1.0);
        float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
        float grainWeight = (1.0 - abs(luma - 0.46) * 0.85) * u_grain * 0.85;
        graded = clamp(graded + vec3(noise * grainWeight), 0.0, 1.0);
      }

      // 7. Triangular-PDF Dithering to eliminate 8-bit 4:2:0 banding in skies & shadows
      float d1 = hash12(gl_FragCoord.xy + fract(u_time * 1.13) * 37.0);
      float d2 = hash12(gl_FragCoord.xy + vec2(17.13, 31.71) - fract(u_time * 0.91) * 29.0);
      float triDither = (d1 + d2 - 1.0) / 255.0;
      graded = clamp(graded + vec3(triDither), 0.0, 1.0);

      gl_FragColor = vec4(graded, 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || 'Shader compile error';
      gl.deleteShader(sh);
      throw new Error(log);
    }
    return sh;
  }

  function createProgram(gl, vSrc, fSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'Program link error';
      gl.deleteProgram(prog);
      throw new Error(log);
    }
    return prog;
  }

  class BlueDotVideoEngine {
    constructor(canvas, engineOpts) {
      this.canvas = canvas;
      this.preserveDrawingBuffer = !!(engineOpts && engineOpts.preserveDrawingBuffer);
      this.gl = null;
      this.program = null;
      this.quadBuffer = null;
      this.videoTexture = null;
      this.uploadCanvas = null;
      this.lutTextures = {};
      this.uniforms = {};
      this.maxTextureSize = 2048;
      this.presetMap = {};
      VIDEO_PRESETS.forEach((p) => {
        this.presetMap[p.id] = p;
      });
      this.scratchCanvas = null;
      this.scratchCtx = null;
      this._thumbCanvas = null;
      this._thumbEngine = null;

      this._onContextLost = (e) => {
        e.preventDefault();
        this.gl = null;
        this.program = null;
        this.videoTexture = null;
        this.lutTextures = {};
      };
      this._onContextRestored = () => {
        try {
          this._initGL();
        } catch (_) {}
      };
      this.canvas.addEventListener('webglcontextlost', this._onContextLost, false);
      this.canvas.addEventListener('webglcontextrestored', this._onContextRestored, false);

      this._initGL();
    }

    _initGL() {
      const opts = {
        alpha: false,
        depth: false,
        stencil: false,
        antialias: false,
        preserveDrawingBuffer: this.preserveDrawingBuffer,
        powerPreference: 'high-performance'
      };
      const gl = this.canvas.getContext('webgl', opts) || this.canvas.getContext('experimental-webgl', opts);
      if (!gl) {
        throw new Error('WebGL 1.0 no está disponible en este dispositivo.');
      }
      this.gl = gl;
      this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;

      const program = createProgram(gl, VIDEO_VERT_SRC, VIDEO_FRAG_SRC);
      this.program = program;
      gl.useProgram(program);

      const quad = new Float32Array([
        -1, -1,  1, -1, -1,  1,
        -1,  1,  1, -1,  1,  1
      ]);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
      const posLoc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      this.quadBuffer = buf;

      this.uniforms = {
        video:            gl.getUniformLocation(program, 'u_video'),
        lut:              gl.getUniformLocation(program, 'u_lut'),
        lut2:             gl.getUniformLocation(program, 'u_lut2'),
        blendStrength:    gl.getUniformLocation(program, 'u_blendStrength'),
        texSize:          gl.getUniformLocation(program, 'u_texSize'),
        uvCenter:         gl.getUniformLocation(program, 'u_uvCenter'),
        uvAxisX:          gl.getUniformLocation(program, 'u_uvAxisX'),
        uvAxisY:          gl.getUniformLocation(program, 'u_uvAxisY'),
        camProfile:       gl.getUniformLocation(program, 'u_camProfile'),
        intensity:        gl.getUniformLocation(program, 'u_intensity'),
        compareOriginal:  gl.getUniformLocation(program, 'u_compareOriginal'),
        manualExposure:   gl.getUniformLocation(program, 'u_manualExposure'),
        manualContrast:   gl.getUniformLocation(program, 'u_manualContrast'),
        manualShadow:     gl.getUniformLocation(program, 'u_manualShadow'),
        manualHighlight:  gl.getUniformLocation(program, 'u_manualHighlight'),
        manualBlacks:     gl.getUniformLocation(program, 'u_manualBlacks'),
        manualWarmth:     gl.getUniformLocation(program, 'u_manualWarmth'),
        manualTint:       gl.getUniformLocation(program, 'u_manualTint'),
        manualSaturation: gl.getUniformLocation(program, 'u_manualSaturation'),
        autoEnabled:      gl.getUniformLocation(program, 'u_autoEnabled'),
        autoExp:          gl.getUniformLocation(program, 'u_autoExp'),
        autoShadow:       gl.getUniformLocation(program, 'u_autoShadow'),
        autoHi:           gl.getUniformLocation(program, 'u_autoHi'),
        autoWb:           gl.getUniformLocation(program, 'u_autoWb'),
        subjectPop:       gl.getUniformLocation(program, 'u_subjectPop'),
        skyDrama:         gl.getUniformLocation(program, 'u_skyDrama'),
        foregroundAnchor: gl.getUniformLocation(program, 'u_foregroundAnchor'),
        ortonGlow:        gl.getUniformLocation(program, 'u_ortonGlow'),
        radialLight:      gl.getUniformLocation(program, 'u_radialLight'),
        fxHdr:            gl.getUniformLocation(program, 'u_fxHdr'),
        fxDream:          gl.getUniformLocation(program, 'u_fxDream'),
        fxGlow:           gl.getUniformLocation(program, 'u_fxGlow'),
        sharpStrength:    gl.getUniformLocation(program, 'u_sharpStrength'),
        denoise:          gl.getUniformLocation(program, 'u_denoise'),
        editorialMode:    gl.getUniformLocation(program, 'u_editorialMode'),
        halation:         gl.getUniformLocation(program, 'u_halation'),
        halationTint:     gl.getUniformLocation(program, 'u_halationTint'),
        grain:            gl.getUniformLocation(program, 'u_grain'),
        time:             gl.getUniformLocation(program, 'u_time')
      };

      gl.uniform1i(this.uniforms.video, 0);
      gl.uniform1i(this.uniforms.lut, 1);
      gl.uniform1i(this.uniforms.lut2, 2);

      this.videoTexture = this._createTexture();
      this.lutTextures = {};
    }

    _createTexture() {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    }

    _ensureLutTexture(presetId) {
      const id = this.presetMap[presetId] ? presetId : VIDEO_PRESETS[0].id;
      if (this.lutTextures[id]) return this.lutTextures[id];
      const gl = this.gl;
      const data = buildVideoLUTData(id);
      // Crear el LUT en TEXTURE1. Si se creara en la unidad activa (TEXTURE0),
      // sustituiría temporalmente la textura del vídeo y el primer frame del
      // preset mostraría el atlas del LUT en vez de la imagen.
      gl.activeTexture(gl.TEXTURE1);
      const tex = this._createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ATLAS_DIM, ATLAS_DIM, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      this.lutTextures[id] = tex;
      return tex;
    }

    resetVideoTexture() {
      if (!this.gl) return;
      if (this.videoTexture) {
        this.gl.deleteTexture(this.videoTexture);
      }
      this.videoTexture = this._createTexture();
    }

    /**
     * Quick CPU histogram + white-balance inspection of the current video frame
     * so "✦ IA Auto Balance" adapts cleanly to dark scenes, backlit skies, or log footage.
     */
    analyzeVideoFrame(videoEl) {
      const fallback = { exposure: 0, shadowLift: 0, hiRec: 0, wb: [1, 1, 1], label: 'Balanceado' };
      if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth) return fallback;

      if (!this.scratchCanvas) {
        this.scratchCanvas = document.createElement('canvas');
        this.scratchCtx = this.scratchCanvas.getContext('2d', { willReadFrequently: true });
      }
      const maxD = 160;
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const scale = Math.min(1.0, maxD / Math.max(vw, vh));
      const sw = Math.max(16, Math.round(vw * scale));
      const sh = Math.max(16, Math.round(vh * scale));
      this.scratchCanvas.width = sw;
      this.scratchCanvas.height = sh;
      this.scratchCtx.drawImage(videoEl, 0, 0, sw, sh);

      let pixels;
      try {
        pixels = this.scratchCtx.getImageData(0, 0, sw, sh).data;
      } catch (_) {
        return fallback;
      }

      const bins = new Uint32Array(64);
      let total = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumL = 0;
      let brightCount = 0;
      let darkCount = 0;
      let neutralCount = 0;

      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        bins[Math.min(63, (lum * 0.249) | 0)]++;
        sumL += lum;
        const peak = Math.max(r, g, b);
        if (peak > 218) brightCount++;
        if (lum < 48) darkCount++;
        if (lum > 72 && peak < 235 && peak - Math.min(r, g, b) < 26) {
          sumR += r;
          sumG += g;
          sumB += b;
          neutralCount++;
        }
        total++;
      }

      if (!total) return fallback;
      const meanL = (sumL / total) / 255.0;
      const darkRatio = darkCount / total;
      const brightRatio = brightCount / total;

      let p50 = 0.5;
      let cum = 0;
      for (let k = 0; k < 64; k++) {
        cum += bins[k];
        if (cum >= total * 0.5) {
          p50 = (k + 0.5) / 64.0;
          break;
        }
      }

      const night = darkRatio > 0.42;
      let exposure = clamp((0.46 - p50) * 0.72, -0.25, night ? 0.14 : 0.30);
      if (brightRatio > 0.14 && exposure > 0.0) {
        exposure *= 0.45;
      }
      const shadowLift = night ? 0.13 : clamp((darkRatio - 0.10) * 0.75, 0, 0.27);
      const hiRec = clamp(brightRatio * 1.16, 0, 0.38);

      let wb = [1, 1, 1];
      if (!night && neutralCount >= total * 0.08) {
        const gray = (sumR + sumG + sumB) / 3;
        wb = [sumR, sumG, sumB].map((channel) => clamp(1 + (gray / channel - 1) * 0.30, 0.96, 1.04));
      }

      let label = 'Balanceado';
      if (night) label = 'Nocturna / Sombras';
      else if (brightRatio > 0.18) label = 'Contraluz / Cielo';
      else if (meanL > 0.62) label = 'Luz Intensa';

      return { exposure, shadowLift, hiRec, wb, label };
    }

    /**
     * Renders current frame of HTMLVideoElement (or Canvas) into this.canvas using WebGL 1.0.
     * Supports rotation, straighten angle, zoom, 2D pan, and dynamic export dimensions.
     */
    render(sourceEl, opts) {
      if (!this.gl || !this.program || !sourceEl) return false;
      const isVideo = typeof sourceEl.readyState === 'number';
      if (isVideo && sourceEl.readyState < 2) return false;
      const vw = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
      const vh = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
      if (!vw || !vh) return false;

      const options = opts || {};
      const format = options.format || 'orig';
      const panX = typeof options.panX === 'number' ? options.panX : 0.0;
      const panY = typeof options.panY === 'number' ? options.panY : 0.0;
      const zoom = typeof options.zoom === 'number' ? options.zoom : 1.0;
      const rotateDeg = typeof options.rotateDeg === 'number' ? options.rotateDeg : 0;
      const angle = typeof options.angle === 'number' ? options.angle : 0.0;
      const ibisEnabled = !!options.ibisEnabled;
      const crop = computeVideoCropUV(vw, vh, format, panX, panY, zoom, rotateDeg, angle, ibisEnabled);

      let targetW = options.targetWidth || 0;
      let targetH = options.targetHeight || 0;
      if (!targetW || !targetH) {
        const cap = Math.min(this.maxTextureSize || 2048, options.maxPreviewEdge || 1440);
        const ratio = crop.outRatio;
        const baseLong = Math.max(vw, vh);
        if (ratio >= 1.0) {
          targetW = Math.min(baseLong, cap);
          targetH = Math.max(2, Math.round(targetW / ratio));
        } else {
          targetH = Math.min(baseLong, cap);
          targetW = Math.max(2, Math.round(targetH * ratio));
        }
      }

      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }

      const gl = this.gl;
      gl.viewport(0, 0, targetW, targetH);
      gl.useProgram(this.program);

      if (!this.videoTexture) {
        this.videoTexture = this._createTexture();
      }
      const uploadCap = Math.min(this.maxTextureSize, options.previewUploadEdge || this.maxTextureSize);
      const uploadScale = Math.min(1, uploadCap / Math.max(vw, vh));
      const useStaging = !options.reuseTexture && (uploadScale < 1 || (isVideo && options.stageVideoFrame));
      let uploadSource = sourceEl;
      let textureWidth = vw;
      let textureHeight = vh;
      if (useStaging) {
        textureWidth = Math.max(1, Math.round(vw * uploadScale));
        textureHeight = Math.max(1, Math.round(vh * uploadScale));
        if (!this.uploadCanvas) this.uploadCanvas = document.createElement('canvas');
        const staging = this.uploadCanvas;
        if (staging.width !== textureWidth || staging.height !== textureHeight) {
          staging.width = textureWidth;
          staging.height = textureHeight;
        }
        const ctx = staging.getContext('2d', { alpha: false });
        if (!ctx) return false;
        ctx.drawImage(sourceEl, 0, 0, textureWidth, textureHeight);
        uploadSource = staging;
      }
      if (!options.reuseTexture) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, uploadSource);
      } else {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
      }

      const preset = this.presetMap[options.presetId] || VIDEO_PRESETS[0];
      const lutTex = this._ensureLutTexture(preset.id);
      const preset2 = this.presetMap[options.preset2Id];
      const secondLut = preset2 ? this._ensureLutTexture(preset2.id) : lutTex;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, lutTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, secondLut);
      gl.uniform1f(this.uniforms.blendStrength, preset2 ? clamp(options.blendStrength || 0, 0, 1) : 0);

      gl.uniform2f(this.uniforms.texSize, textureWidth, textureHeight);
      gl.uniform2f(this.uniforms.uvCenter, crop.uvCenter[0], crop.uvCenter[1]);
      gl.uniform2f(this.uniforms.uvAxisX, crop.uvAxisX[0], crop.uvAxisX[1]);
      gl.uniform2f(this.uniforms.uvAxisY, crop.uvAxisY[0], crop.uvAxisY[1]);

      const camMap = { 'auto': 0.0, 'hlg': 1.0, 'slog2': 2.0 };
      const camVal = typeof options.camProfile === 'number'
        ? options.camProfile
        : (camMap[options.camProfile] || 0.0);
      gl.uniform1f(this.uniforms.camProfile, camVal);

      const intensity = typeof options.intensity === 'number' ? clamp(options.intensity, 0.0, 1.0) : 1.0;
      gl.uniform1f(this.uniforms.intensity, intensity);
      gl.uniform1f(this.uniforms.compareOriginal, options.compareOriginal ? 1.0 : 0.0);
      gl.uniform1f(this.uniforms.manualExposure, clamp(typeof options.exposure === 'number' ? options.exposure : 0.0, -2.0, 2.0));
      gl.uniform1f(this.uniforms.manualContrast, clamp(typeof options.contrast === 'number' ? options.contrast : 1.0, 0.6, 1.5));
      gl.uniform1f(this.uniforms.manualShadow, clamp(typeof options.shadowLift === 'number' ? options.shadowLift : 0.0, 0.0, 1.0));
      gl.uniform1f(this.uniforms.manualHighlight, clamp(typeof options.highlightRecover === 'number' ? options.highlightRecover : 0.0, 0.0, 1.0));
      gl.uniform1f(this.uniforms.manualBlacks, clamp(options.toneBlack || 0, -0.3, 0.3));
      gl.uniform1f(this.uniforms.manualWarmth, clamp(typeof options.warmth === 'number' ? options.warmth : 0.0, -1.0, 1.0));
      gl.uniform1f(this.uniforms.manualTint, clamp(typeof options.tint === 'number' ? options.tint : 0.0, -1.0, 1.0));
      gl.uniform1f(this.uniforms.manualSaturation, clamp(typeof options.colorSat === 'number' ? options.colorSat : 1.0, 0.0, 1.8));

      const aiOn = !!options.aiAutoEnabled;
      const aiData = options.aiProfile || { exposure: 0.08, shadowLift: 0.25, hiRec: 0.28, wb: [1.0, 1.0, 1.0] };
      gl.uniform1f(this.uniforms.autoEnabled, aiOn ? 1.0 : 0.0);
      gl.uniform1f(this.uniforms.autoExp, aiData.exposure || 0.0);
      gl.uniform1f(this.uniforms.autoShadow, aiData.shadowLift || 0.0);
      gl.uniform1f(this.uniforms.autoHi, aiData.hiRec || 0.0);
      const wb = aiData.wb || [1.0, 1.0, 1.0];
      gl.uniform3f(this.uniforms.autoWb, wb[0], wb[1], wb[2]);

      const spatial = preset.defaultSpatial || {};
      const subjectPop = typeof options.subjectPop === 'number' ? options.subjectPop : (spatial.subjectPop || 0.0);
      const skyDrama = typeof options.skyDrama === 'number' ? options.skyDrama : (spatial.skyDrama || 0.0);
      const fgAnchor = typeof options.foregroundAnchor === 'number' ? options.foregroundAnchor : (spatial.foregroundAnchor || 0.0);
      const ortonGlow = typeof options.ortonGlow === 'number' ? options.ortonGlow : (spatial.ortonGlow || 0.0);
      const radialLight = typeof options.radialLight === 'number' ? options.radialLight : (spatial.radialLight || 0.0);

      gl.uniform1f(this.uniforms.subjectPop, clamp(subjectPop, 0.0, 1.0));
      gl.uniform1f(this.uniforms.skyDrama, clamp(skyDrama, 0.0, 1.0));
      gl.uniform1f(this.uniforms.foregroundAnchor, clamp(fgAnchor, 0.0, 1.0));
      gl.uniform1f(this.uniforms.ortonGlow, clamp(ortonGlow, 0.0, 1.0));
      gl.uniform1f(this.uniforms.radialLight, clamp(radialLight, 0.0, 1.0));
      gl.uniform1f(this.uniforms.fxHdr, clamp(typeof options.fxHdr === 'number' ? options.fxHdr : 0.0, 0.0, 1.0));
      gl.uniform1f(this.uniforms.editorialMode, options.editorialMode || 0);
      gl.uniform1f(this.uniforms.fxDream, clamp(typeof options.fxDream === 'number' ? options.fxDream : 0.0, 0.0, 1.0));
      gl.uniform1f(this.uniforms.fxGlow, clamp(options.fxGlow || 0, 0, 1));
      gl.uniform1f(this.uniforms.sharpStrength, clamp(options.sharpStrength || 0, 0, 1));
      gl.uniform1f(this.uniforms.denoise, clamp(options.denoise || 0, 0, 1));

      gl.uniform1f(this.uniforms.halation, (preset.halation || 0.0) * intensity);
      const hTint = preset.halationTint || [1.0, 0.28, 0.05];
      gl.uniform3f(this.uniforms.halationTint, hTint[0], hTint[1], hTint[2]);
      gl.uniform1f(this.uniforms.grain, Math.min(0.14, (preset.grain || 0.0) * intensity + (options.fxGrain || 0) * 0.08));
      gl.uniform1f(this.uniforms.time, typeof options.time === 'number' ? options.time : (performance.now() * 0.001));

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return !options.verifyFrame || gl.getError() === gl.NO_ERROR;
    }

    /**
     * Renders live miniature previews for all presets over a downscaled snapshot
     * of the current video frame (1 texture upload instead of 15×4K uploads).
     */
    renderPresetThumbnails(videoEl, thumbSize, baseOpts) {
      const results = {};
      if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth) return results;

      const dim = thumbSize || 88;
      if (!this._thumbCanvas) {
        this._thumbCanvas = document.createElement('canvas');
        this._thumbCanvas.width = dim;
        this._thumbCanvas.height = dim;
      }
      if (!this._thumbEngine) {
        try {
          this._thumbEngine = new BlueDotVideoEngine(this._thumbCanvas, { preserveDrawingBuffer: true });
        } catch (_) {
          return results;
        }
      }

      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      const snapScale = Math.min(1.0, 180 / Math.max(vw, vh));
      const sw = Math.max(16, Math.round(vw * snapScale));
      const sh = Math.max(16, Math.round(vh * snapScale));
      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = sw;
      snapCanvas.height = sh;

      try {
        const sCtx = snapCanvas.getContext('2d', { alpha: false });
        sCtx.drawImage(videoEl, 0, 0, sw, sh);

        const rotDeg = (baseOpts && typeof baseOpts.rotateDeg === 'number') ? baseOpts.rotateDeg : 0;
        for (let i = 0; i < VIDEO_PRESETS.length; i++) {
          const p = VIDEO_PRESETS[i];
          const spatial = p.defaultSpatial || {};
          this._thumbEngine.render(snapCanvas, {
            presetId: p.id,
            camProfile: (baseOpts && baseOpts.camProfile) || 'auto',
            format: '1:1',
            panX: 0.0,
            panY: 0.0,
            zoom: 1.0,
            rotateDeg: rotDeg,
            angle: 0.0,
            exposure: (baseOpts && baseOpts.exposure) || 0.0,
            contrast: typeof (baseOpts && baseOpts.contrast) === 'number' ? baseOpts.contrast : 1.0,
            shadowLift: (baseOpts && baseOpts.shadowLift) || 0.0,
            highlightRecover: (baseOpts && baseOpts.highlightRecover) || 0.0,
            warmth: (baseOpts && baseOpts.warmth) || 0.0,
            tint: (baseOpts && baseOpts.tint) || 0.0,
            colorSat: typeof (baseOpts && baseOpts.colorSat) === 'number' ? baseOpts.colorSat : 1.0,
            ibisEnabled: false,
            intensity: 1.0,
            aiAutoEnabled: !!(baseOpts && baseOpts.aiAutoEnabled),
            aiProfile: baseOpts && baseOpts.aiProfile,
            subjectPop: spatial.subjectPop || 0.0,
            skyDrama: spatial.skyDrama || 0.0,
            foregroundAnchor: spatial.foregroundAnchor || 0.0,
            ortonGlow: spatial.ortonGlow || 0.0,
            radialLight: spatial.radialLight || 0.0,
            targetWidth: dim,
            targetHeight: dim,
            reuseTexture: i > 0,
            time: 0.5
          });
          results[p.id] = this._thumbCanvas.toDataURL('image/jpeg', 0.78);
        }
      } catch (_) {
        // Fallback: return partial/empty map so solid colors remain cleanly visible
      } finally {
        snapCanvas.width = 0;
        snapCanvas.height = 0;
      }
      return results;
    }

    dispose() {
      if (this.uploadCanvas) {
        this.uploadCanvas.width = 0;
        this.uploadCanvas.height = 0;
        this.uploadCanvas = null;
      }
      if (this._thumbEngine) {
        this._thumbEngine.dispose();
        this._thumbEngine = null;
      }
      if (this._thumbCanvas) {
        this._thumbCanvas.width = 0;
        this._thumbCanvas.height = 0;
        this._thumbCanvas = null;
      }
      this.canvas.removeEventListener('webglcontextlost', this._onContextLost, false);
      this.canvas.removeEventListener('webglcontextrestored', this._onContextRestored, false);
      const gl = this.gl;
      if (gl) {
        if (this.videoTexture) {
          gl.deleteTexture(this.videoTexture);
          this.videoTexture = null;
        }
        Object.keys(this.lutTextures).forEach((k) => {
          gl.deleteTexture(this.lutTextures[k]);
        });
        this.lutTextures = {};
        if (this.quadBuffer) {
          gl.deleteBuffer(this.quadBuffer);
          this.quadBuffer = null;
        }
        if (this.program) {
          gl.deleteProgram(this.program);
          this.program = null;
        }
      }
      this.gl = null;
      if (this.scratchCanvas) {
        this.scratchCanvas.width = 0;
        this.scratchCanvas.height = 0;
        this.scratchCanvas = null;
        this.scratchCtx = null;
      }
    }
  }

  BlueDotVideoEngine.computeVideoCropUV = computeVideoCropUV;
  global.VIDEO_PRESETS = VIDEO_PRESETS;
  global.BlueDotVideoEngine = BlueDotVideoEngine;
})(window);
