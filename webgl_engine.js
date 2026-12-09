/**
 * BlueDot — WebGL 1.0 Real-Time Film, Dual-Blend, Crop/Straighten, Capas & 5-Genre AI Engine
 * 100% compatible with iOS Safari & Android Chrome.
 * Features:
 * - "IA Pro" 5-Genre Computational Photographer (Street, Portrait, Wildlife, Landscape, Sport)
 * - Dual-LUT Blending (combine any 2 of the 14 presets with 0–100% manual opacity)
 * - Manual Zoom (1.0x–3.0x), Straighten (-15°..+15° auto-inscribed), & 'original'/'4:5'/'5:4' Crops
 * - 14 BlueDot & Film Stocks (including Tide Matte, Apex 3D, Mist Glow, Solar Halo)
 * - Seamless tiled full-resolution export (JPEG 95%/100% & lossless Master PNG)
 */
(function (global) {
  'use strict';

  const LUT_SIZE = 64;
  const ATLAS_TILES = 8;
  const ATLAS_DIM = LUT_SIZE * ATLAS_TILES; // 512

  const QUICK_LOOKS = [
    { id: 'natural', name: 'Natural', shortName: 'Natural', slug: 'Natural', color: '#A3AAA1', grain: 0, halation: 0 },
    { id: 'film', name: 'Película', shortName: 'Película', slug: 'Film', color: '#698B80', grain: 0, halation: 0 },
    { id: 'matte', name: 'Mate', shortName: 'Mate', slug: 'Matte', color: '#AF9881', grain: 0, halation: 0 }
  ];
  const QUICK_LOOK_TONES = {
    natural: { contrast: 0.06, saturation: 1.015, toe: 0 },
    film: { contrast: 0.26, saturation: 0.92, toe: 0.005 },
    matte: { contrast: -0.22, saturation: 0.83, toe: 0.031 }
  };

  const FILM_PRESETS = [
    ...QUICK_LOOKS,
    {
      id: 'classic-chrome',
      name: 'Classic Chrome',
      shortName: 'Classic Chrome',
      slug: 'ClassicChrome',
      color: '#7A8F99',
      grain: 0.022,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 1.06
    },
    {
      id: 'classic-neg',
      name: 'Classic Neg',
      shortName: 'Classic Neg',
      slug: 'ClassicNeg',
      color: '#4E7A68',
      grain: 0.032,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 1.12
    },
    {
      id: 'velvia',
      name: 'Velvia',
      shortName: 'Velvia',
      slug: 'Velvia',
      color: '#2E8B57',
      grain: 0.016,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 1.18
    },
    {
      id: 'nostalgic-neg',
      name: 'Nostalgic Neg',
      shortName: 'Nostalgic Neg',
      slug: 'NostalgicNeg',
      color: '#C48A47',
      grain: 0.026,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 0.95
    },
    {
      id: 'portra-400',
      name: 'Portra 400',
      shortName: 'Portra 400',
      slug: 'Portra400',
      color: '#D9A773',
      grain: 0.026,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 0.92
    },
    {
      id: 'cinestill-800t',
      name: 'CineStill 800T',
      shortName: 'CineStill 800T',
      slug: 'CineStill800T',
      color: '#D9483B',
      grain: 0.036,
      halation: 0.65,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 1.10
    },
    {
      id: 'cinema-2383',
      name: 'Cinema 2383',
      shortName: 'Cinema 2383',
      slug: 'Cinema2383',
      color: '#2D9FA8',
      grain: 0.022,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 1.12
    },
    {
      id: 'vintage-70s',
      name: 'Vintage 70s',
      shortName: 'Vintage 70s',
      slug: 'Vintage70s',
      color: '#B87D4B',
      grain: 0.038,
      halation: 0.0,
      halationTint: [1.0, 0.28, 0.05],
      shadowSynergy: 0.96
    },
    {
      id: 'cyberpunk',
      name: 'Cyberpunk',
      shortName: 'Cyberpunk',
      slug: 'Cyberpunk',
      color: '#D938B8',
      grain: 0.030,
      halation: 0.52,
      halationTint: [1.0, 0.14, 0.58],
      shadowSynergy: 1.22
    },
    {
      id: 'gta-vice',
      name: 'GTA Vice',
      shortName: 'GTA Vice',
      slug: 'GTAVice',
      color: '#FF6B8B',
      grain: 0.018,
      halation: 0.24,
      halationTint: [1.0, 0.52, 0.18],
      shadowSynergy: 1.14
    },
    {
      id: 'tide-matte',
      name: 'Tide Matte',
      shortName: 'Tide Matte',
      slug: 'TideMatte',
      color: '#8FA395',
      grain: 0.028,
      halation: 0.08,
      halationTint: [1.0, 0.74, 0.34],
      shadowSynergy: 1.04,
      defaultSpatial: { subjectPop: 0.20, skyDrama: 0.15, foregroundAnchor: 0.15, ortonGlow: 0.0, radialLight: 0.15 }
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
      shadowSynergy: 1.12,
      defaultSpatial: { subjectPop: 0.75, skyDrama: 0.15, foregroundAnchor: 0.25, ortonGlow: 0.0, radialLight: 0.15 }
    },
    {
      id: 'mist-glow',
      name: 'Mist Glow',
      shortName: 'Mist Glow',
      slug: 'MistGlow',
      color: '#D8C8B4',
      grain: 0.020,
      halation: 0.10,
      halationTint: [1.0, 0.62, 0.26],
      shadowSynergy: 1.08,
      defaultSpatial: { subjectPop: 0.15, skyDrama: 0.60, foregroundAnchor: 0.40, ortonGlow: 0.55, radialLight: 0.10 }
    },
    {
      id: 'solar-halo',
      name: 'Solar Halo',
      shortName: 'Solar Halo',
      slug: 'SolarHalo',
      color: '#E0A14A',
      grain: 0.024,
      halation: 0.18,
      halationTint: [1.0, 0.68, 0.24],
      shadowSynergy: 1.02,
      defaultSpatial: { subjectPop: 0.30, skyDrama: 0.20, foregroundAnchor: 0.20, ortonGlow: 0.20, radialLight: 0.65 }
    }
  ];

  // BlueDot v13: extra cool-shadow / warm-highlight separation baked into each LUT.
  // Kept subtle on top of each stock's own split so blues/cyans stay clean and
  // amber/terracotta highlights do not collapse into pastel neutrals.
  const SPLIT_TONING = {
    'classic-chrome': { shadow: [-0.005, 0.002, 0.008], high: [0.008, 0.003, -0.005], strength: 1.00 },
    'classic-neg':    { shadow: [-0.008, 0.003, 0.012], high: [0.012, 0.005, -0.008], strength: 1.05 },
    'velvia':         { shadow: [-0.006, 0.002, 0.011], high: [0.009, 0.003, -0.006], strength: 1.10 },
    'nostalgic-neg':  { shadow: [-0.003, 0.003, 0.007], high: [0.013, 0.006, -0.008], strength: 0.95 },
    'portra-400':     { shadow: [-0.004, 0.002, 0.006], high: [0.008, 0.003, -0.004], strength: 0.85 },
    'cinestill-800t': { shadow: [-0.009, 0.005, 0.016], high: [0.013, 0.004, -0.009], strength: 1.10 },
    'cinema-2383':    { shadow: [-0.008, 0.005, 0.015], high: [0.010, 0.003, -0.008], strength: 1.05 },
    'vintage-70s':    { shadow: [-0.003, 0.003, 0.009], high: [0.013, 0.007, -0.009], strength: 0.90 },
    'cyberpunk':      { shadow: [-0.010, 0.003, 0.019], high: [0.014, 0.003, -0.010], strength: 1.15 },
    'gta-vice':       { shadow: [-0.008, 0.001, 0.015], high: [0.013, 0.004, -0.009], strength: 1.05 },
    'tide-matte':     { shadow: [-0.004, 0.003, 0.007], high: [0.009, 0.004, -0.004], strength: 0.90 },
    'apex-3d':        { shadow: [-0.006, 0.003, 0.012], high: [0.009, 0.003, -0.006], strength: 1.00 },
    'mist-glow':      { shadow: [-0.004, 0.003, 0.009], high: [0.010, 0.004, -0.006], strength: 0.95 },
    'solar-halo':     { shadow: [-0.004, 0.002, 0.009], high: [0.013, 0.006, -0.007], strength: 1.05 }
  };

  // BlueDot v13 automatic "clarity + highlight roll-off" per stock.
  const V13_LOOKS = {
    natural:          { clarity: 0, rolloff: 0 },
    film:             { clarity: 0, rolloff: 0 },
    matte:            { clarity: 0, rolloff: 0 },
    'classic-chrome': { clarity: 0.27, rolloff: 0.62 },
    'classic-neg':    { clarity: 0.30, rolloff: 0.66 },
    'velvia':         { clarity: 0.35, rolloff: 0.72 },
    'nostalgic-neg':  { clarity: 0.33, rolloff: 0.60 },
    'portra-400':     { clarity: 0.22, rolloff: 0.56 },
    'cinestill-800t': { clarity: 0.35, rolloff: 0.74 },
    'cinema-2383':    { clarity: 0.38, rolloff: 0.70 },
    'vintage-70s':    { clarity: 0.24, rolloff: 0.58 },
    'cyberpunk':      { clarity: 0.41, rolloff: 0.78 },
    'gta-vice':       { clarity: 0.33, rolloff: 0.70 },
    'tide-matte':     { clarity: 0.19, rolloff: 0.54 },
    'apex-3d':        { clarity: 0.43, rolloff: 0.68 },
    'mist-glow':      { clarity: 0.24, rolloff: 0.76 },
    'solar-halo':     { clarity: 0.27, rolloff: 0.82 }
  };

  // Strictly 'original', '4:5' (Vertical), '5:4' (Horizontal), '9:16' (Story)
  const CROP_RATIOS = {
    '4:5': 4.0 / 5.0,
    '5:4': 5.0 / 4.0,
    '9:16': 9.0 / 16.0
  };

  // ---------- Scalar Helpers ----------

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clamp01(v) {
    return v < 0.0 ? 0.0 : (v > 1.0 ? 1.0 : v);
  }

  function smoothstep(edge0, edge1, x) {
    let t = (x - edge0) / (edge1 - edge0);
    if (t < 0.0) t = 0.0;
    else if (t > 1.0) t = 1.0;
    return t * t * (3.0 - 2.0 * t);
  }

  function hueWeight(h, center, width) {
    let d = Math.abs(h - center);
    if (d > 180.0) d = 360.0 - d;
    if (d >= width) return 0.0;
    const t = d / width;
    return (1.0 - t * t) * (1.0 - t * t);
  }

  function filmCurve(x, blackLift, whiteClip, contrast, gamma, shoulder) {
    let v = clamp01(x);
    if (gamma !== 1.0) {
      v = Math.pow(v, gamma);
    }
    const pivot = 0.48;
    if (contrast !== 1.0) {
      if (v < pivot) {
        v = pivot * Math.pow(v / pivot, contrast);
      } else {
        v = 1.0 - (1.0 - pivot) * Math.pow((1.0 - v) / (1.0 - pivot), contrast);
      }
    }
    if (shoulder > 0.0 && v > 0.62) {
      const t = (v - 0.62) / 0.38;
      const compressed = t / (1.0 + shoulder * t * t);
      const norm = 1.0 / (1.0 + shoulder);
      v = 0.62 + 0.38 * (compressed / norm);
    }
    // BlueDot v13: only the matte look keeps intentionally lifted blacks.
    // Every other stock gets a cleaner toe so shadows read deep instead of veiled.
    const toeLift = blackLift >= 0.055 ? blackLift : blackLift * 0.28;
    return clamp01(toeLift + v * (whiteClip - toeLift));
  }

  let _h = 0, _s = 0, _l = 0;
  let _r = 0, _g = 0, _b = 0;

  function rgbToHsl(r, g, b) {
    const max = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const min = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const l = (max + min) * 0.5;
    let h = 0.0;
    let s = 0.0;
    const d = max - min;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2.0 - max - min) : d / (max + min);
      if (max === r) {
        h = (g - b) / d + (g < b ? 6.0 : 0.0);
      } else if (max === g) {
        h = (b - r) / d + 2.0;
      } else {
        h = (r - g) / d + 4.0;
      }
      h *= 60.0;
    }
    _h = h;
    _s = s;
    _l = l;
  }

  function hue2rgb(p, q, t) {
    if (t < 0.0) t += 1.0;
    if (t > 1.0) t -= 1.0;
    if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
    if (t < 0.5) return q;
    if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
    return p;
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360.0) + 360.0) % 360.0;
    s = clamp01(s);
    l = clamp01(l);
    if (s <= 1e-6) {
      _r = _g = _b = l;
      return;
    }
    const hn = h / 360.0;
    const q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
    const p = 2.0 * l - q;
    _r = hue2rgb(p, q, hn + 1.0 / 3.0);
    _g = hue2rgb(p, q, hn);
    _b = hue2rgb(p, q, hn - 1.0 / 3.0);
  }

  function evaluateFilmColor(presetId, ir, ig, ib) {
    const tone = QUICK_LOOK_TONES[presetId];
    if (tone) {
      rgbToHsl(ir, ig, ib);
      const { contrast, saturation, toe } = tone;
      const green = presetId === 'film' ? hueWeight(_h, 115, 64) : 0;
      const blue = presetId === 'film' ? hueWeight(_h, 218, 68) : 0;
      const mid = 4 * _l * (1 - _l);
      const lightness = _l + contrast * mid * (_l - 0.5) + toe * (1 - _l) ** 3;
      hslToRgb(_h + mid * (green * 6 - blue * 6),
        _s * (1 + mid * (saturation - 1 + green * 0.17 + blue * 0.14)), lightness);
      return;
    }
    let r = ir;
    let g = ig;
    let b = ib;

    let mr = r, mg = g, mb = b;
    if (presetId === 'classic-chrome') {
      mr = r * 1.045 - g * 0.030 - b * 0.015;
      mg = r * 0.025 + g * 0.945 + b * 0.030;
      mb = -r * 0.020 + g * 0.075 + b * 0.945;
    } else if (presetId === 'classic-neg') {
      mr = r * 1.080 - g * 0.055 - b * 0.025;
      mg = -r * 0.025 + g * 1.030 - b * 0.005;
      mb = -r * 0.040 + g * 0.085 + b * 0.955;
    } else if (presetId === 'velvia') {
      mr = r * 1.135 - g * 0.095 - b * 0.040;
      mg = -r * 0.060 + g * 1.115 - b * 0.055;
      mb = -r * 0.035 - g * 0.045 + b * 1.080;
    } else if (presetId === 'nostalgic-neg') {
      mr = r * 1.075 + g * 0.025 - b * 0.045;
      mg = r * 0.035 + g * 0.975 - b * 0.015;
      mb = -r * 0.045 + g * 0.045 + b * 0.915;
    } else if (presetId === 'portra-400') {
      mr = r * 1.045 + g * 0.015 - b * 0.030;
      mg = r * 0.018 + g * 1.005 - b * 0.012;
      mb = -r * 0.015 + g * 0.030 + b * 0.975;
    } else if (presetId === 'cinestill-800t') {
      mr = r * 1.030 - g * 0.045 - b * 0.020;
      mg = -r * 0.030 + g * 1.025 + b * 0.025;
      mb = -r * 0.045 + g * 0.065 + b * 1.060;
    } else if (presetId === 'cinema-2383') {
      mr = r * 1.095 - g * 0.045 - b * 0.035;
      mg = -r * 0.020 + g * 1.015 + b * 0.015;
      mb = -r * 0.055 + g * 0.095 + b * 0.960;
    } else if (presetId === 'vintage-70s') {
      mr = r * 1.035 + g * 0.045 - b * 0.040;
      mg = r * 0.045 + g * 0.945 + b * 0.010;
      mb = -r * 0.030 + g * 0.075 + b * 0.875;
    } else if (presetId === 'cyberpunk') {
      mr = r * 1.110 - g * 0.075 + b * 0.045;
      mg = -r * 0.060 + g * 0.985 + b * 0.075;
      mb = r * 0.040 - g * 0.020 + b * 1.125;
    } else if (presetId === 'gta-vice') {
      mr = r * 1.120 - g * 0.045 - b * 0.025;
      mg = r * 0.010 + g * 1.065 - b * 0.045;
      mb = -r * 0.025 + g * 0.075 + b * 1.010;
    } else if (presetId === 'tide-matte') {
      mr = r * 1.035 + g * 0.015 - b * 0.030;
      mg = -r * 0.010 + g * 0.995 + b * 0.025;
      mb = -r * 0.035 + g * 0.095 + b * 0.940;
    } else if (presetId === 'apex-3d') {
      mr = r * 1.085 - g * 0.045 - b * 0.020;
      mg = -r * 0.020 + g * 1.025 + b * 0.005;
      mb = -r * 0.045 + g * 0.085 + b * 0.980;
    } else if (presetId === 'mist-glow') {
      mr = r * 1.115 + g * 0.020 - b * 0.045;
      mg = r * 0.015 + g * 0.975 - b * 0.015;
      mb = -r * 0.040 + g * 0.065 + b * 0.935;
    } else if (presetId === 'solar-halo') {
      mr = r * 1.090 + g * 0.025 - b * 0.040;
      mg = r * 0.020 + g * 0.985 - b * 0.010;
      mb = -r * 0.050 + g * 0.080 + b * 0.975;
    }

    r = clamp01(mr);
    g = clamp01(mg);
    b = clamp01(mb);

    rgbToHsl(r, g, b);
    let h = _h;
    let s = _s;
    let l = _l;

    const wRed    = hueWeight(h, 0.0, 38.0);
    const wOrange = hueWeight(h, 30.0, 34.0);
    const wYellow = hueWeight(h, 58.0, 34.0);
    const wGreen  = hueWeight(h, 120.0, 52.0);
    const wCyan   = hueWeight(h, 192.0, 44.0);
    const wBlue   = hueWeight(h, 224.0, 46.0);
    const wMag    = hueWeight(h, 312.0, 46.0);

    const midBell = 4.0 * l * (1.0 - l);
    const chromaMask = s * midBell;

    if (presetId === 'classic-chrome') {
      h += wYellow * -7.0 + wGreen * 12.0 + wBlue * -14.0 + wRed * 4.0;
      s *= 0.84;
      s *= 1.0 + wRed * 0.14 + wOrange * 0.05 - wGreen * 0.24 - wCyan * 0.14 - wBlue * 0.16;
      l -= chromaMask * (0.055 + wRed * 0.095 + wBlue * 0.085 + wCyan * 0.050 + wGreen * 0.040);
    } else if (presetId === 'classic-neg') {
      h += wRed * 6.0 + wOrange * -3.0 + wYellow * -10.0 + wGreen * 18.0 + wBlue * -12.0;
      s *= 0.96;
      s *= 1.0 + wRed * 0.16 + wOrange * 0.06 - wGreen * 0.12 - wBlue * 0.12 + wYellow * 0.04;
      l -= chromaMask * (0.065 + wRed * 0.085 + wGreen * 0.090 + wBlue * 0.075);
    } else if (presetId === 'velvia') {
      h += wYellow * -8.0 + wGreen * 10.0 + wCyan * 8.0 + wBlue * 4.0 + wRed * -3.0;
      s *= 1.24;
      s *= 1.0 + wGreen * 0.16 + wBlue * 0.18 + wRed * 0.14 + wMag * 0.12 - wOrange * 0.08;
      l -= chromaMask * (0.095 + wGreen * 0.085 + wBlue * 0.105 + wRed * 0.075);
    } else if (presetId === 'nostalgic-neg') {
      h += wRed * 10.0 + wOrange * 4.0 + wYellow * -12.0 + wGreen * -14.0 + wBlue * -16.0;
      s *= 0.94;
      s *= 1.0 + wOrange * 0.14 + wYellow * 0.08 + wRed * 0.08 - wBlue * 0.24 - wCyan * 0.20 - wGreen * 0.12;
      l -= chromaMask * (0.045 + wRed * 0.065 + wBlue * 0.060);
      l += chromaMask * wOrange * 0.028;
    } else if (presetId === 'portra-400') {
      h += wRed * 7.0 + wOrange * 2.0 + wYellow * -6.0 + wGreen * 6.0 + wBlue * -8.0 + wMag * -8.0;
      s *= 0.95;
      s *= 1.0 + wOrange * 0.08 - wGreen * 0.14 - wBlue * 0.10 - wMag * 0.12;
      l -= chromaMask * (0.035 + wBlue * 0.040 + wGreen * 0.045);
      l += chromaMask * wOrange * 0.042;
    } else if (presetId === 'cinestill-800t') {
      h += wRed * 3.0 + wOrange * -4.0 + wYellow * -8.0 + wGreen * 22.0 + wCyan * -6.0 + wBlue * -10.0;
      s *= 1.04;
      s *= 1.0 + wRed * 0.18 + wOrange * 0.12 + wCyan * 0.16 + wBlue * 0.10 - wGreen * 0.16;
      l -= chromaMask * (0.055 + wBlue * 0.075 + wCyan * 0.055 + wRed * 0.045);
    } else if (presetId === 'cinema-2383') {
      h += wRed * 10.0 + wOrange * 3.0 + wYellow * -14.0 + wGreen * 26.0 + wCyan * -8.0 + wBlue * -20.0;
      s *= 1.02;
      s *= 1.0 + wOrange * 0.16 + wRed * 0.12 + wCyan * 0.14 - wGreen * 0.18 - wYellow * 0.10;
      l -= chromaMask * (0.065 + wBlue * 0.080 + wCyan * 0.050 + wRed * 0.055);
    } else if (presetId === 'vintage-70s') {
      h += wRed * 12.0 + wOrange * 6.0 + wYellow * -10.0 + wGreen * -16.0 + wBlue * -18.0;
      s *= 0.78;
      s *= 1.0 + wOrange * 0.14 + wRed * 0.08 - wBlue * 0.28 - wCyan * 0.24 - wGreen * 0.18;
      l -= chromaMask * (0.030 + wRed * 0.040 + wBlue * 0.045);
    } else if (presetId === 'cyberpunk') {
      h += wRed * -10.0 + wOrange * -12.0 + wGreen * 34.0 + wCyan * -12.0 + wBlue * 12.0 + wMag * 8.0;
      s *= 1.18;
      s *= 1.0 + wMag * 0.26 + wCyan * 0.24 + wBlue * 0.16 + wRed * 0.18 - wGreen * 0.26 - wYellow * 0.18;
      l -= chromaMask * (0.055 + wBlue * 0.070 + wMag * 0.040);
      l += chromaMask * (wCyan * 0.035 + wMag * 0.030);
    } else if (presetId === 'gta-vice') {
      h += wRed * -6.0 + wOrange * 5.0 + wYellow * -8.0 + wGreen * 8.0 + wBlue * -22.0 + wMag * -8.0;
      s *= 1.22;
      s *= 1.0 + wCyan * 0.20 + wOrange * 0.14 + wMag * 0.16 + wGreen * 0.10 - wYellow * 0.04;
      l -= chromaMask * (0.045 + wBlue * 0.050 + wRed * 0.040);
      l += chromaMask * (wOrange * 0.040 + wCyan * 0.025);
    } else if (presetId === 'tide-matte') {
      h += wRed * 5.0 + wOrange * 2.0 + wYellow * -12.0 + wGreen * -14.0 + wBlue * -24.0;
      s *= 0.86;
      s *= 1.0 + wOrange * 0.10 + wCyan * 0.18 - wGreen * 0.30 - wBlue * 0.08 - wYellow * 0.14;
      l -= chromaMask * (0.045 + wBlue * 0.060 + wGreen * 0.055);
      l += chromaMask * wOrange * 0.024;
    } else if (presetId === 'apex-3d') {
      h += wRed * 4.0 + wOrange * 2.0 + wYellow * -8.0 + wGreen * 12.0 + wCyan * -10.0 + wBlue * -18.0;
      s *= 1.05;
      s *= 1.0 + wOrange * 0.16 + wRed * 0.12 + wCyan * 0.10 - wGreen * 0.18 - wBlue * 0.14;
      l -= chromaMask * (0.070 + wBlue * 0.095 + wGreen * 0.070);
      l += chromaMask * wOrange * 0.030;
    } else if (presetId === 'mist-glow') {
      h += wRed * 8.0 + wOrange * -4.0 + wYellow * -16.0 + wGreen * 18.0 + wBlue * -14.0;
      s *= 1.12;
      s *= 1.0 + wOrange * 0.20 + wRed * 0.18 + wGreen * 0.08 - wBlue * 0.16 - wYellow * 0.08;
      l -= chromaMask * (0.080 + wRed * 0.085 + wGreen * 0.085 + wBlue * 0.080);
    } else if (presetId === 'solar-halo') {
      h += wRed * 9.0 + wOrange * 4.0 + wYellow * -10.0 + wGreen * 20.0 + wCyan * -12.0 + wBlue * -18.0;
      s *= 1.04;
      s *= 1.0 + wOrange * 0.22 + wYellow * 0.14 + wCyan * 0.16 - wGreen * 0.24 - wMag * 0.12;
      l -= chromaMask * (0.055 + wBlue * 0.080 + wCyan * 0.050);
      l += chromaMask * (wOrange * 0.040 + wYellow * 0.025);
    }

    hslToRgb(h, s, l);
    r = _r;
    g = _g;
    b = _b;

    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const shadowW = 1.0 - smoothstep(0.05, 0.52, lum);
    const highW   = smoothstep(0.42, 0.94, lum);

    if (presetId === 'classic-chrome') {
      r = filmCurve(r, 0.010, 0.978, 1.24, 1.03, 0.34);
      g = filmCurve(g, 0.012, 0.972, 1.23, 1.03, 0.35);
      b = filmCurve(b, 0.016, 0.956, 1.20, 1.04, 0.38);
      r += highW * 0.012 - shadowW * 0.008;
      g += highW * 0.006;
      b += shadowW * 0.012 - highW * 0.016;
    } else if (presetId === 'classic-neg') {
      r = filmCurve(r, 0.008, 0.985, 1.36, 1.02, 0.30);
      g = filmCurve(g, 0.022, 0.968, 1.28, 0.99, 0.34);
      b = filmCurve(b, 0.018, 0.942, 1.30, 1.05, 0.40);
      r += highW * 0.032 - shadowW * 0.028;
      g += shadowW * 0.024 + highW * 0.006;
      b += shadowW * 0.008 - highW * 0.026;
    } else if (presetId === 'velvia') {
      r = filmCurve(r, 0.002, 0.996, 1.38, 1.05, 0.18);
      g = filmCurve(g, 0.003, 0.992, 1.36, 1.04, 0.20);
      b = filmCurve(b, 0.006, 0.998, 1.34, 1.03, 0.16);
      r += highW * 0.008;
      b += shadowW * 0.010 + highW * 0.008;
    } else if (presetId === 'nostalgic-neg') {
      r = filmCurve(r, 0.032, 0.988, 1.12, 0.96, 0.36);
      g = filmCurve(g, 0.024, 0.962, 1.14, 1.01, 0.38);
      b = filmCurve(b, 0.018, 0.908, 1.15, 1.09, 0.42);
      r += shadowW * 0.014 + highW * 0.034;
      g += shadowW * 0.004 + highW * 0.014;
      b -= highW * 0.036 + shadowW * 0.004;
    } else if (presetId === 'portra-400') {
      r = filmCurve(r, 0.024, 0.990, 1.10, 0.95, 0.42);
      g = filmCurve(g, 0.022, 0.980, 1.11, 0.97, 0.42);
      b = filmCurve(b, 0.024, 0.962, 1.09, 1.01, 0.44);
      r += highW * 0.024 + shadowW * 0.004;
      g += highW * 0.012 + shadowW * 0.004;
      b += shadowW * 0.010 - highW * 0.018;
    } else if (presetId === 'cinestill-800t') {
      r = filmCurve(r, 0.012, 0.992, 1.28, 1.05, 0.24);
      g = filmCurve(g, 0.024, 0.976, 1.24, 1.00, 0.28);
      b = filmCurve(b, 0.038, 0.968, 1.18, 0.95, 0.32);
      r += highW * 0.036 - shadowW * 0.030;
      g += shadowW * 0.016 + highW * 0.004;
      b += shadowW * 0.044 - highW * 0.028;
    } else if (presetId === 'cinema-2383') {
      r = filmCurve(r, 0.012, 0.992, 1.34, 1.03, 0.26);
      g = filmCurve(g, 0.022, 0.974, 1.28, 1.01, 0.30);
      b = filmCurve(b, 0.030, 0.946, 1.24, 1.02, 0.36);
      r += highW * 0.034 - shadowW * 0.032;
      g += shadowW * 0.018 + highW * 0.008;
      b += shadowW * 0.034 - highW * 0.034;
    } else if (presetId === 'vintage-70s') {
      r = filmCurve(r, 0.052, 0.980, 1.04, 0.94, 0.42);
      g = filmCurve(g, 0.046, 0.950, 1.05, 1.00, 0.44);
      b = filmCurve(b, 0.036, 0.878, 1.06, 1.12, 0.48);
      r += shadowW * 0.022 + highW * 0.032;
      g += shadowW * 0.012 + highW * 0.014;
      b -= highW * 0.042;
    } else if (presetId === 'cyberpunk') {
      r = filmCurve(r, 0.016, 0.996, 1.34, 1.04, 0.20);
      g = filmCurve(g, 0.008, 0.972, 1.36, 1.06, 0.26);
      b = filmCurve(b, 0.048, 0.998, 1.24, 0.94, 0.22);
      r += shadowW * 0.014 + highW * 0.032;
      g -= shadowW * 0.016;
      b += shadowW * 0.056 + highW * 0.022;
    } else if (presetId === 'gta-vice') {
      r = filmCurve(r, 0.018, 0.996, 1.26, 0.96, 0.26);
      g = filmCurve(g, 0.014, 0.978, 1.24, 1.00, 0.30);
      b = filmCurve(b, 0.034, 0.958, 1.18, 0.98, 0.32);
      r += highW * 0.038 + shadowW * 0.008;
      g += highW * 0.012 - shadowW * 0.008;
      b += shadowW * 0.034 - highW * 0.022;
    } else if (presetId === 'tide-matte') {
      r = filmCurve(r, 0.058, 0.982, 1.18, 1.01, 0.36);
      g = filmCurve(g, 0.062, 0.974, 1.16, 1.00, 0.38);
      b = filmCurve(b, 0.068, 0.952, 1.14, 1.02, 0.40);
      r += highW * 0.030 - shadowW * 0.012;
      g += highW * 0.014 + shadowW * 0.008;
      b += shadowW * 0.022 - highW * 0.028;
    } else if (presetId === 'apex-3d') {
      r = filmCurve(r, 0.006, 0.994, 1.32, 1.02, 0.26);
      g = filmCurve(g, 0.010, 0.986, 1.30, 1.01, 0.28);
      b = filmCurve(b, 0.016, 0.968, 1.26, 1.02, 0.32);
      r += highW * 0.018 - shadowW * 0.024;
      g += highW * 0.006 + shadowW * 0.008;
      b += shadowW * 0.026 - highW * 0.018;
    } else if (presetId === 'mist-glow') {
      r = filmCurve(r, 0.010, 0.990, 1.30, 1.03, 0.28);
      g = filmCurve(g, 0.014, 0.972, 1.28, 1.02, 0.32);
      b = filmCurve(b, 0.020, 0.938, 1.24, 1.04, 0.38);
      r += highW * 0.026 - shadowW * 0.014;
      g += highW * 0.008;
      b += shadowW * 0.018 - highW * 0.028;
    } else if (presetId === 'solar-halo') {
      r = filmCurve(r, 0.012, 0.996, 1.24, 0.99, 0.32);
      g = filmCurve(g, 0.014, 0.980, 1.22, 1.01, 0.34);
      b = filmCurve(b, 0.024, 0.946, 1.18, 1.03, 0.38);
      r += highW * 0.042 - shadowW * 0.026;
      g += highW * 0.018 + shadowW * 0.006;
      b += shadowW * 0.036 - highW * 0.032;
    }

    // v13 split-tone reinforcement: cold blue/cyan shadows, warm amber/terracotta highs.
    const split = SPLIT_TONING[presetId];
    if (split) {
      const splitLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const shW = 1.0 - smoothstep(0.04, 0.44, splitLum);
      const hiW = smoothstep(0.52, 0.96, splitLum);
      const k = split.strength;
      r += split.shadow[0] * shW * k + split.high[0] * hiW * k;
      g += split.shadow[1] * shW * k + split.high[1] * hiW * k;
      b += split.shadow[2] * shW * k + split.high[2] * hiW * k;
    }

    _r = clamp01(r);
    _g = clamp01(g);
    _b = clamp01(b);
  }

  function generateLUTData(presetId) {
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
          evaluateFilmColor(presetId, fr, fg, fb);
          const idx = (rowOffset + r) * 4;
          data[idx]     = (_r * 255.0 + 0.5) | 0;
          data[idx + 1] = (_g * 255.0 + 0.5) | 0;
          data[idx + 2] = (_b * 255.0 + 0.5) | 0;
          data[idx + 3] = 255;
        }
      }
    }
    return data;
  }

  // ---------- Affine Crop, Zoom & Auto-Inscribed Straighten Math ----------

  function computeTransformState(fullW, fullH, cropMode, zoom, angleDeg, panOffset) {
    const targetRatio = CROP_RATIOS[cropMode];
    let baseW = fullW;
    let baseH = fullH;
    if (targetRatio) {
      if (fullW / fullH > targetRatio) {
        baseH = fullH;
        baseW = Math.min(fullW, Math.max(1, Math.round(fullH * targetRatio)));
      } else {
        baseW = fullW;
        baseH = Math.min(fullH, Math.max(1, Math.round(fullW / targetRatio)));
      }
    }

    const z = clamp(typeof zoom === 'number' ? zoom : 1.0, 1.0, 3.0);
    const ang = clamp(typeof angleDeg === 'number' ? angleDeg : 0.0, -15.0, 15.0);
    const rad = (ang * Math.PI) / 180.0;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const ca = Math.abs(cosA);
    const sa = Math.abs(sinA);

    // Minimum scale so rotated rectangle stays 100% inscribed inside [0..fullW, 0..fullH] (zero black corners)
    const sFit = Math.max(
      (baseW * ca + baseH * sa) / fullW,
      (baseW * sa + baseH * ca) / fullH,
      1.0
    );
    const totalScale = sFit * z;
    const effW = baseW / totalScale;
    const effH = baseH / totalScale;
    const outW = Math.max(16, Math.round(effW));
    const outH = Math.max(16, Math.round(effH));

    const boundW = effW * ca + effH * sa;
    const boundH = effW * sa + effH * ca;
    const maxPanX = Math.max(0.0, (fullW - boundW) * 0.5);
    const maxPanY = Math.max(0.0, (fullH - boundH) * 0.5);

    const px = clamp((panOffset && typeof panOffset.x === 'number') ? panOffset.x : 0.0, -1.0, 1.0);
    const py = clamp((panOffset && typeof panOffset.y === 'number') ? panOffset.y : 0.0, -1.0, 1.0);

    const cx = fullW * 0.5 + px * maxPanX;
    const cy = fullH * 0.5 + py * maxPanY;

    return {
      outW,
      outH,
      effW,
      effH,
      cx,
      cy,
      rad,
      cosA,
      sinA,
      sFit,
      totalScale,
      canPanX: maxPanX > 2.0,
      canPanY: maxPanY > 2.0,
      uvCenter: [cx / fullW, cy / fullH],
      uvAxisX: [(effW * cosA) / fullW, (effW * sinA) / fullH],
      uvAxisY: [(-effH * sinA) / fullW, (effH * cosA) / fullH]
    };
  }

  function computeCropRect(fullW, fullH, cropMode, cropOffset) {
    const st = computeTransformState(fullW, fullH, cropMode, 1.0, 0.0, cropOffset);
    return {
      sx: Math.max(0, Math.round(st.cx - st.effW * 0.5)),
      sy: Math.max(0, Math.round(st.cy - st.effH * 0.5)),
      sw: st.outW,
      sh: st.outH,
      canPanX: st.canPanX,
      canPanY: st.canPanY
    };
  }

  function computeSmartOffsetForCrop(fullW, fullH, cropMode, subjectX, subjectY, isPortrait) {
    const targetRatio = CROP_RATIOS[cropMode];
    if (!targetRatio || !fullW || !fullH) {
      return { x: 0.0, y: 0.0 };
    }
    const sx = typeof subjectX === 'number' ? subjectX : 0.5;
    const sy = typeof subjectY === 'number' ? subjectY : 0.5;
    const desiredCropY = isPortrait ? 0.40 : 0.50;

    let outX = 0.0;
    let outY = 0.0;
    if (fullW / fullH > targetRatio) {
      const rCrop = (fullH * targetRatio) / fullW;
      if (1.0 - rCrop > 0.015) {
        outX = clamp(2.0 * ((sx - rCrop * 0.5) / (1.0 - rCrop)) - 1.0, -0.90, 0.90);
      }
    } else {
      const rCrop = (fullW / targetRatio) / fullH;
      if (1.0 - rCrop > 0.015) {
        outY = clamp(2.0 * ((sy - rCrop * desiredCropY) / (1.0 - rCrop)) - 1.0, -0.90, 0.90);
      }
    }
    return { x: outX, y: outY };
  }

  // ---------- WebGL 1.0 Shaders ----------

  const VERTEX_SHADER_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_texCoord;
    void main() {
      gl_Position = vec4(a_pos, 0.0, 1.0);
      v_texCoord = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
    }
  `;

  const FRAGMENT_SHADER_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    uniform sampler2D u_image;
    uniform sampler2D u_lut;
    uniform sampler2D u_lut2;
    uniform float u_intensity;
    uniform float u_hasSecondLut;
    uniform float u_intensity2;
    uniform float u_compareOriginal;
    uniform float u_grain;
    uniform float u_halation;
    uniform vec3 u_halationTint;
    uniform float u_halation2;
    uniform vec3 u_halationTint2;
    uniform vec2 u_fullImageSize;
    uniform vec2 u_tileSize;

    // Affine Crop + Zoom + Straighten Sampling
    uniform vec2 u_uvCenter;
    uniform vec2 u_uvAxisX;
    uniform vec2 u_uvAxisY;
    uniform vec2 u_fullUvCenter;
    uniform vec2 u_fullUvAxisX;
    uniform vec2 u_fullUvAxisY;

    // "IA Pro" Senior Photographer Pre-LUT Optical Rescue
    uniform float u_aiExposure;
    uniform float u_aiShadowLift;
    uniform float u_aiHighlightRec;
    uniform float u_aiBlackPoint;
    uniform float u_aiLocalContrast;
    uniform vec3 u_aiWbGain;

    // "IA Dark" Chiaroscuro Photographer Pass (combinable with IA Luz)
    uniform float u_darkExposure;
    uniform float u_darkCrush;
    uniform float u_darkHighlightPop;
    uniform float u_darkLocalContrast;
    uniform float u_darkVignette;

    // "IA Pro" Subject-Aware Portrait & Wildlife Retouching
    uniform float u_portraitMode; // 0 = scene/street/landscape/sport, 1 = human portrait, 2 = wildlife
    uniform vec4 u_faceRect;
    uniform vec2 u_eyeLeft;
    uniform vec2 u_eyeRight;
    uniform vec4 u_mouthRect;

    // Noise Reduction, Anti-Motion-Blur Deconvolution & Paintable Super-Nitidez
    uniform sampler2D u_sharpMask;
    uniform float u_sharpStrength;
    uniform float u_deblurStrength;
    uniform vec2 u_motionDir;
    uniform float u_motionCoherence;
    uniform float u_hasPaintMask;
    uniform float u_aiAutoSharp;
    uniform float u_aiDenoise;
    uniform float u_showMaskTint;

    // Two-Image Fusion, Combinable Dual AI (Luz % + Dark %) & Color/B&W Control
    uniform sampler2D u_image2;
    uniform float u_fusionMode;
    uniform sampler2D u_editorialMask;
    uniform vec4 u_subjectLighting; // lift, highlight recovery, measured noise, automatic denoise
    uniform vec4 u_eyeEditLeft;
    uniform vec4 u_eyeEditRight;
    uniform float u_eyeStrength;
    uniform vec4 u_editorial; // style, strength, direction of light, sweep angle
    uniform float u_fusionAmount;
    uniform float u_aiLightStrength;
    uniform float u_aiDarkStrength;
    uniform float u_colorSat;

    // Spatial Editorial Masks & Pictorial Orton Effect
    uniform float u_subjectPop;
    uniform vec2 u_subjectCenter;
    uniform float u_skyDrama;
    uniform float u_foregroundAnchor;
    uniform float u_ortonGlow;
    uniform float u_radialLight;

    // Creative Photo Effects Suite (Glow, Motion Blur, HDR, Film, Grain, Dreaming, Gaussian, Double Exp)
    uniform float u_fxGlow;
    uniform float u_fxMotionBlur;
    uniform float u_fxMotionAngle;
    uniform float u_fxHdr;
    uniform float u_fxFilm;
    uniform float u_fxGrain;
    uniform float u_fxDream;
    uniform float u_fxGaussian;
    uniform float u_fxDoubleExp;

    // BlueDot v13 tone shaping: tile-safe local clarity + global highlight shoulder
    uniform float u_localClarity;
    uniform float u_highlightRolloff;

    // Manual tone: exposición/contraste, sombras/altas luces, WB, HSL selectivo,
    // curvas (punto negro/blanco/gamma) y espejo horizontal
    uniform float u_exposure;
    uniform float u_contrast;
    uniform float u_shadowLift;
    uniform float u_highlightRecover;
    uniform float u_warmth;
    uniform float u_tint;
    uniform float u_satWarm;
    uniform float u_satCool;
    uniform float u_toneBlack;
    uniform float u_toneWhite;
    uniform float u_toneGamma;
    uniform float u_flipH;

    varying vec2 v_texCoord;

    float sampleLocalLuma(vec2 uv) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float radPx = clamp(minDim * 0.012, 4.0, 48.0);
      vec2 radUV = vec2(radPx) / u_tileSize;

      float sum = 0.0;
      const float GOLDEN = 2.39996323;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float normR = sqrt((fi + 0.5) / 12.0);
        float angle = fi * GOLDEN;
        vec2 offset = vec2(cos(angle), sin(angle)) * (normR * radUV);
        vec3 s = texture2D(u_image, clamp(uv + offset, 0.001, 0.999)).rgb;
        sum += dot(s, vec3(0.2126, 0.7152, 0.0722));
      }
      return sum / 12.0;
    }

    vec3 applySeniorAI(vec3 rgb, vec2 uv) {
      vec3 c = clamp(rgb * u_aiWbGain, 0.0, 1.0);

      if (u_aiBlackPoint > 0.0001) {
        c = clamp((c - u_aiBlackPoint) / (1.0 - u_aiBlackPoint), 0.0, 1.0);
      }

      if (abs(u_aiExposure) > 0.005) {
        vec3 lin = pow(c, vec3(1.85));
        float gain = pow(2.0, u_aiExposure);
        float lumLin = dot(lin, vec3(0.2126, 0.7152, 0.0722));
        float peak = max(lin.r, max(lin.g, lin.b));
        float protect = 1.0 - smoothstep(0.45, 0.95, max(lumLin, peak * 0.90)) * 0.78;
        float exposureGain = u_aiExposure > 0.0 ? min(mix(1.0, gain, protect), 1.0 / max(peak, 0.001)) : gain;
        vec3 boosted = lin * exposureGain;
        c = clamp(pow(boosted, vec3(1.0 / 1.85)), 0.0, 1.0);
      }

      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float localLuma = sampleLocalLuma(uv);

      if (u_aiShadowLift > 0.005) {
        float refLuma = mix(luma, localLuma, 0.52);
        float shadowBand = 1.0 - smoothstep(0.03, 0.56, refLuma);
        float noiseFloorGuard = smoothstep(0.004, 0.034, max(luma, localLuma * 0.65));
        float peak = max(c.r, max(c.g, c.b));
        float liftStrength = u_aiShadowLift * shadowBand * noiseFloorGuard * (1.0 - smoothstep(0.68, 0.99, peak));

        float targetLuma = luma + liftStrength * (0.26 * (1.0 - luma)) * (0.38 + 0.62 * smoothstep(0.01, 0.28, luma));
        float ratio = targetLuma / max(luma, 0.0015);
        vec3 lifted = c * min(ratio, 2.85);

        float liftedLum = dot(lifted, vec3(0.2126, 0.7152, 0.0722));
        float chromaDamp = clamp(liftStrength * 0.14, 0.0, 0.18);
        c = clamp(mix(lifted, vec3(liftedLum), chromaDamp), 0.0, 1.0);
      }

      if (u_aiHighlightRec > 0.005) {
        float lumNow = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float hiMask = smoothstep(0.56, 0.99, lumNow);
        float compress = 1.0 - u_aiHighlightRec * 0.22 * hiMask;
        c = clamp(c * compress, 0.0, 1.0);
      }

      if (u_aiLocalContrast > 0.002) {
        float lumNow = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float detail = lumNow - localLuma;
        float midMask = smoothstep(0.04, 0.22, lumNow) * (1.0 - smoothstep(0.75, 0.98, lumNow));
        c = clamp(c + detail * (u_aiLocalContrast * midMask), 0.0, 1.0);
      }

      return c;
    }

    float skinProb(vec3 c) {
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      float cb = 0.5 - 0.168736 * c.r - 0.331264 * c.g + 0.5 * c.b;
      float cr = 0.5 + 0.5 * c.r - 0.418688 * c.g - 0.081312 * c.b;
      float cbW = smoothstep(0.28, 0.34, cb) * (1.0 - smoothstep(0.49, 0.55, cb));
      float crW = smoothstep(0.495, 0.535, cr) * (1.0 - smoothstep(0.67, 0.73, cr));
      float warmW = smoothstep(0.92, 1.08, c.r / max(c.b, 0.02));
      float lumW = smoothstep(0.05, 0.14, lum) * (1.0 - smoothstep(0.90, 0.99, lum));
      return cbW * crW * warmW * lumW;
    }

    vec3 bilateralSkin(vec2 uv, vec3 center) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float radPx = clamp(minDim * 0.0055, 2.0, 26.0);
      vec2 radUV = vec2(radPx) / u_tileSize;

      vec3 sum = center * 1.4;
      float wSum = 1.4;
      const float GOLDEN = 2.39996323;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float normR = sqrt((fi + 0.5) / 8.0);
        float angle = fi * GOLDEN;
        vec2 offset = vec2(cos(angle), sin(angle)) * (normR * radUV);
        vec3 s = texture2D(u_image, clamp(uv + offset, 0.001, 0.999)).rgb;
        float diff = length(s - center);
        float w = exp(-diff * diff * 26.0);
        sum += s * w;
        wSum += w;
      }
      return sum / wSum;
    }

    vec3 applyPortraitRetouch(vec3 col, vec2 imgUV, vec2 fullUV) {
      vec2 fd = (fullUV - u_faceRect.xy) / max(u_faceRect.zw, vec2(0.01));
      float headDist = length(fd);
      if (headDist > 1.65) {
        return col;
      }

      vec3 smoothC = bilateralSkin(imgUV, col);
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float smoothLum = dot(smoothC, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.02 ? (maxC - minC) / maxC : 0.0;

      // Wildlife / Animal Portrait: Fur/Feather Micro-Clarity & Eyes
      if (u_portraitMode > 1.5) {
        float subjectMask = 1.0 - smoothstep(0.65, 1.25, headDist);
        vec3 detail = col - smoothC;
        float midMask = smoothstep(0.05, 0.25, lum) * (1.0 - smoothstep(0.75, 0.98, lum));
        vec3 res = clamp(col + detail * (0.34 * subjectMask * midMask), 0.0, 1.0);
        res = clamp(res + subjectMask * midMask * 0.025, 0.0, 1.0);

        vec2 eRad = vec2(max(u_faceRect.z * 0.16, 0.022), max(u_faceRect.w * 0.14, 0.022));
        float dEL = length((fullUV - u_eyeLeft) / eRad);
        float dER = length((fullUV - u_eyeRight) / eRad);
        float eyeM = 1.0 - smoothstep(0.45, 1.05, min(dEL, dER));
        if (eyeM > 0.001) {
          float catchlight = smoothstep(0.48, 0.90, lum);
          res = clamp(res + detail * (0.38 * eyeM) + vec3(0.065) * (eyeM * catchlight), 0.0, 1.0);
        }
        return res;
      }

      // Human Portrait Retouch
      float rx = max(u_faceRect.z, 0.025);
      float ry = max(u_faceRect.w, 0.030);

      vec2 eyeRad = vec2(rx * 0.23, ry * 0.115);
      float dEyeL = length((fullUV - u_eyeLeft) / eyeRad);
      float dEyeR = length((fullUV - u_eyeRight) / eyeRad);
      float dEye = min(dEyeL, dEyeR);
      float eyeMask = 1.0 - smoothstep(0.55, 1.0, dEye);

      vec2 browRad = vec2(rx * 0.27, ry * 0.085);
      float dBrowL = length((fullUV - (u_eyeLeft + vec2(0.0, -ry * 0.20))) / browRad);
      float dBrowR = length((fullUV - (u_eyeRight + vec2(0.0, -ry * 0.20))) / browRad);
      float browMask = 1.0 - smoothstep(0.55, 1.0, min(dBrowL, dBrowR));
      float lashMask = smoothstep(0.72, 0.92, dEye) * (1.0 - smoothstep(0.92, 1.22, dEye));

      vec2 ojRad = vec2(rx * 0.23, ry * 0.105);
      float dOjL = length((fullUV - (u_eyeLeft + vec2(0.0, ry * 0.16))) / ojRad);
      float dOjR = length((fullUV - (u_eyeRight + vec2(0.0, ry * 0.16))) / ojRad);
      float ojeraMask = 1.0 - smoothstep(0.40, 1.0, min(dOjL, dOjR));

      vec2 mRad = max(u_mouthRect.zw, vec2(rx * 0.30, ry * 0.14));
      float dMouth = length((fullUV - u_mouthRect.xy) / mRad);
      float mouthMask = 1.0 - smoothstep(0.55, 1.0, dMouth);

      float sProb = skinProb(col);
      float faceMask = 1.0 - smoothstep(0.66, 1.08, headDist);
      float protectFeatures = clamp(max(eyeMask, max(browMask, max(lashMask, mouthMask))), 0.0, 1.0);

      vec3 res = col;

      float skinMask = faceMask * sProb * (1.0 - protectFeatures * 0.92);
      if (skinMask > 0.001) {
        float redSpot = max(0.0, (col.r - col.g) - (smoothC.r - smoothC.g) - 0.025);
        float darkSpot = max(0.0, (smoothLum - lum) - 0.036);
        float blemishW = clamp(redSpot * 9.5 + darkSpot * 7.5, 0.0, 0.85);
        float smoothAmt = clamp(0.30 + blemishW * 0.58, 0.0, 0.88) * skinMask;
        vec3 healed = mix(col, smoothC, smoothAmt);
        res = mix(res, healed + (col - smoothC) * (0.14 * (1.0 - blemishW) * skinMask), 1.0);
      }

      if (ojeraMask > 0.001) {
        float ojLum = dot(res, vec3(0.2126, 0.7152, 0.0722));
        float shadowPart = 1.0 - smoothstep(0.16, 0.58, ojLum);
        float ojStrength = ojeraMask * (0.40 + 0.60 * shadowPart);
        vec3 ojSmoothed = mix(res, smoothC, 0.34 * ojStrength);
        vec3 ojLifted = ojSmoothed + vec3(0.056, 0.048, 0.036) * (ojStrength * (1.0 - ojLum));
        res = clamp(ojLifted, 0.0, 1.0);
      }

      if (eyeMask > 0.001) {
        float scleraW = smoothstep(0.38, 0.72, lum) * (1.0 - smoothstep(0.10, 0.32, sat));
        vec3 eyeCol = res + vec3(0.055, 0.062, 0.072) * (eyeMask * scleraW * (1.0 - lum));
        vec3 irisDetail = (col - smoothC) * (0.30 * eyeMask * (1.0 - scleraW * 0.5));
        float sparkle = smoothstep(0.54, 0.92, lum) * 0.055 * eyeMask;
        res = clamp(eyeCol + irisDetail + vec3(sparkle), 0.0, 1.0);
      }

      float browLashMask = max(browMask, lashMask);
      if (browLashMask > 0.001) {
        float darkHair = (1.0 - smoothstep(0.18, 0.45, lum)) * (1.0 - sProb * 0.65);
        float blW = browLashMask * darkHair;
        vec3 defined = res * mix(1.0, 0.86, blW) + (col - smoothC) * (0.26 * blW);
        res = clamp(defined, 0.0, 1.0);
      }

      if (mouthMask > 0.001) {
        float teethW = smoothstep(0.42, 0.62, lum) * (1.0 - smoothstep(0.12, 0.30, col.r - col.b)) * (1.0 - smoothstep(0.24, 0.42, sat));
        float lipW = smoothstep(1.06, 1.24, col.r / max(col.g, 0.02)) * smoothstep(1.04, 1.22, col.r / max(col.b, 0.02));

        if (teethW > 0.001) {
          float tw = mouthMask * teethW;
          res = clamp(res + vec3(0.048, 0.056, 0.076) * (tw * (1.0 - lum * 0.65)), 0.0, 1.0);
        }
        if (lipW > 0.001) {
          float lw = mouthMask * lipW;
          vec3 lipSmooth = mix(res, smoothC, 0.24 * lw);
          lipSmooth += vec3(0.028, 0.006, 0.010) * lw + (col - smoothC) * (0.14 * lw);
          res = clamp(lipSmooth, 0.0, 1.0);
        }
      }

      float hairZone = smoothstep(0.76, 1.02, headDist) * (1.0 - smoothstep(1.26, 1.62, headDist));
      float hairMask = hairZone * (1.0 - sProb * 0.85) * (1.0 - smoothstep(0.55, 0.85, lum));
      if (hairMask > 0.001) {
        vec3 hairDetail = (col - smoothC) * (0.28 * hairMask);
        float gloss = mix(1.0, 0.94 + lum * 0.14, hairMask);
        res = clamp(res * gloss + hairDetail, 0.0, 1.0);
      }

      return res;
    }

    vec3 sampleLUT(sampler2D lutTex, vec3 color) {
      vec3 c = clamp(color, 0.0, 1.0);
      float blueColor = c.b * 63.0;
      float slice0 = floor(blueColor);
      float slice1 = min(63.0, slice0 + 1.0);
      float frac = blueColor - slice0;

      vec2 q0;
      q0.y = floor(slice0 / 8.0);
      q0.x = slice0 - q0.y * 8.0;

      vec2 q1;
      q1.y = floor(slice1 / 8.0);
      q1.x = slice1 - q1.y * 8.0;

      vec2 uv0;
      uv0.x = (q0.x * 64.0 + 0.5 + c.r * 63.0) / 512.0;
      uv0.y = (q0.y * 64.0 + 0.5 + c.g * 63.0) / 512.0;

      vec2 uv1;
      uv1.x = (q1.x * 64.0 + 0.5 + c.r * 63.0) / 512.0;
      uv1.y = (q1.y * 64.0 + 0.5 + c.g * 63.0) / 512.0;

      vec3 col0 = texture2D(lutTex, uv0).rgb;
      vec3 col1 = texture2D(lutTex, uv1).rgb;
      return mix(col0, col1, frac);
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float filmGrainNoise(vec2 coord) {
      vec2 i = floor(coord);
      vec2 f = fract(coord);
      float a = hash12(i);
      float b = hash12(i + vec2(1.0, 0.0));
      float c = hash12(i + vec2(0.0, 1.0));
      float d = hash12(i + vec2(1.0, 1.0));
      vec2 u = f * f * (3.0 - 2.0 * f);
      float smoothN = mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      float fineN = hash12(coord * 1.73 + 17.13);
      return (smoothN * 0.55 + fineN * 0.45 - 0.5) * 2.0;
    }

    vec3 computeHalation(vec2 uv, vec3 tint) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float maxRadPx = clamp(minDim * 0.018, 6.0, 112.0);
      vec2 radUV = vec2(maxRadPx) / u_tileSize;

      vec3 accumInner = vec3(0.0);
      vec3 accumOuter = vec3(0.0);

      const float GOLDEN = 2.39996323;
      for (int i = 0; i < 24; i++) {
        float fi = float(i);
        float normR = sqrt((fi + 0.5) / 24.0);
        float angle = fi * GOLDEN;
        vec2 offset = vec2(cos(angle), sin(angle)) * (normR * radUV);
        vec3 sCol = texture2D(u_image, clamp(uv + offset, 0.001, 0.999)).rgb;

        float luma = dot(sCol, vec3(0.299, 0.587, 0.114));
        float peak = max(luma, max(sCol.r, max(sCol.g, sCol.b)) * 0.92);
        float bright = smoothstep(0.75, 0.99, peak);
        bright = bright * bright;

        float wInner = exp(-normR * normR * 4.2);
        float wOuter = exp(-normR * normR * 1.35);

        accumInner += sCol * (bright * wInner);
        accumOuter += sCol * (bright * wOuter);
      }

      accumInner /= 9.5;
      accumOuter /= 14.5;

      float innerPower = dot(accumInner, vec3(0.45, 0.38, 0.17));
      float outerPower = dot(accumOuter, vec3(0.45, 0.38, 0.17));

      vec3 innerCol = tint;
      vec3 outerCol = clamp(vec3(tint.r, tint.g * 0.26, tint.b * 0.68), 0.0, 1.0);
      return innerCol * innerPower * 1.35
           + outerCol * outerPower * 1.10;
    }

    // Studio-grade 12-tap Multi-Scale YCbCr Bilateral Denoiser (chrominance blotches + shadow grain)
    vec3 applySmartDenoise(vec3 col, vec2 uv, float strength) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float rFinePx = clamp(minDim * 0.0014, 1.1, 4.5);
      float rWidePx = clamp(minDim * 0.0038, 2.4, 12.0);
      vec2 fineUV = vec2(rFinePx) / u_tileSize;
      vec2 wideUV = vec2(rWidePx) / u_tileSize;

      const vec3 LUM_W = vec3(0.299, 0.587, 0.114);
      float cY = dot(col, LUM_W);
      float cCb = col.b - cY;
      float cCr = col.r - cY;

      float shadowBoost = 1.0 - smoothstep(0.04, 0.36, cY);
      float sigY = mix(110.0, 38.0, clamp(strength * (0.75 + 0.35 * shadowBoost), 0.0, 1.0));
      float sigCY = mix(42.0, 14.0, strength);
      float sigCC = mix(36.0, 10.0, strength);

      float sumY = cY;
      float wYSum = 1.0;
      float sumCb = cCb;
      float sumCr = cCr;
      float wCSum = 1.0;

      const float GOLDEN = 2.39996323;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float normR = sqrt((fi + 0.5) / 12.0);
        float angle = fi * GOLDEN;
        vec2 dir = vec2(cos(angle), sin(angle));
        vec2 span = (i < 6) ? (dir * (normR * fineUV)) : (dir * (normR * wideUV));

        vec3 s = texture2D(u_image, clamp(uv + span, 0.001, 0.999)).rgb;
        float sY = dot(s, LUM_W);
        float sCb = s.b - sY;
        float sCr = s.r - sY;

        float dY = sY - cY;
        float dCb = sCb - cCb;
        float dCr = sCr - cCr;
        float dC2 = dCb * dCb + dCr * dCr;

        float spatialY = (i < 6) ? 1.0 : 0.45;
        float spatialC = (i < 6) ? 0.65 : 1.0;
        float wY = spatialY * exp(-(dY * dY * sigY + dC2 * (sigY * 0.35)));
        float wC = spatialC * exp(-(dY * dY * sigCY + dC2 * sigCC));

        sumY += sY * wY;
        wYSum += wY;
        sumCb += sCb * wC;
        sumCr += sCr * wC;
        wCSum += wC;
      }

      float filtY = sumY / wYSum;
      float filtCb = sumCb / wCSum;
      float filtCr = sumCr / wCSum;

      float newY = mix(cY, filtY, clamp(strength * (0.48 + 0.26 * shadowBoost), 0.0, 0.76));
      float newCb = mix(cCb, filtCb, clamp(strength * 0.96, 0.0, 0.97));
      float newCr = mix(cCr, filtCr, clamp(strength * 0.96, 0.0, 0.97));

      vec3 recon = vec3(
        newY + newCr,
        newY - 0.50937 * newCr - 0.19421 * newCb,
        newY + newCb
      );
      return clamp(recon, 0.0, 1.0);
    }

    // Blind Directional Motion-Blur Deconvolution + Richardson-Lucy & Anti-Ringing Shock Filter ("Anti-Movimiento")
    vec3 applyMotionDeblur(vec3 col, vec3 orig, vec2 uv, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      float origLum = dot(orig, REC709);

      // Estimate local gradient structure tensor to refine blur axis locally
      float gStepPx = clamp(minDim * 0.0018, 1.0, 4.0);
      vec2 gStepUV = vec2(gStepPx) / u_tileSize;
      float lR = dot(texture2D(u_image, clamp(uv + vec2(gStepUV.x, 0.0), 0.001, 0.999)).rgb, REC709);
      float lL = dot(texture2D(u_image, clamp(uv - vec2(gStepUV.x, 0.0), 0.001, 0.999)).rgb, REC709);
      float lU = dot(texture2D(u_image, clamp(uv + vec2(0.0, gStepUV.y), 0.001, 0.999)).rgb, REC709);
      float lD = dot(texture2D(u_image, clamp(uv - vec2(0.0, gStepUV.y), 0.001, 0.999)).rgb, REC709);

      float gx = lR - lL;
      float gy = lU - lD;
      float sxx = gx * gx;
      float syy = gy * gy;
      float sxy = gx * gy;
      float energy = sxx + syy;
      float aniso2 = (sxx - syy) * (sxx - syy) + 4.0 * sxy * sxy;

      vec2 blurDir = normalize(u_motionDir + vec2(1e-5, 0.0));
      if (energy > 0.0004 && aniso2 > 1e-8) {
        float cLoc = clamp(sqrt(aniso2) / (energy + 0.0005), 0.0, 1.0);
        float thetaLoc = 0.5 * atan(2.0 * sxy, sxx - syy) + 1.5707963;
        vec2 locDir = vec2(cos(thetaLoc), sin(thetaLoc));
        if (dot(locDir, blurDir) < 0.0) locDir = -locDir;
        float blendW = clamp(cLoc * (1.0 - u_motionCoherence * 0.55), 0.0, 0.78);
        blurDir = normalize(mix(blurDir, locDir, blendW) + vec2(1e-5, 0.0));
      }

      // Symmetric 8-tap 1D PSF sampling along blur axis
      float basePx = clamp(minDim * 0.0014, 1.0, 3.8) * (0.75 + 0.65 * amount);
      vec2 stepUV = blurDir * (basePx / u_tileSize);

      float lP1 = dot(texture2D(u_image, clamp(uv + stepUV * 1.0, 0.001, 0.999)).rgb, REC709);
      float lM1 = dot(texture2D(u_image, clamp(uv - stepUV * 1.0, 0.001, 0.999)).rgb, REC709);
      float lP2 = dot(texture2D(u_image, clamp(uv + stepUV * 2.0, 0.001, 0.999)).rgb, REC709);
      float lM2 = dot(texture2D(u_image, clamp(uv - stepUV * 2.0, 0.001, 0.999)).rgb, REC709);
      float lP3 = dot(texture2D(u_image, clamp(uv + stepUV * 3.0, 0.001, 0.999)).rgb, REC709);
      float lM3 = dot(texture2D(u_image, clamp(uv - stepUV * 3.0, 0.001, 0.999)).rgb, REC709);
      float lP4 = dot(texture2D(u_image, clamp(uv + stepUV * 4.0, 0.001, 0.999)).rgb, REC709);
      float lM4 = dot(texture2D(u_image, clamp(uv - stepUV * 4.0, 0.001, 0.999)).rgb, REC709);

      float minDir = min(origLum, min(min(lP1, lM1), min(lP2, lM2)));
      float maxDir = max(origLum, max(max(lP1, lM1), max(lP2, lM2)));

      float blurL = (origLum + 0.92 * (lP1 + lM1) + 0.72 * (lP2 + lM2) + 0.45 * (lP3 + lM3) + 0.22 * (lP4 + lM4)) / 5.62;
      float d1 = origLum - 0.5 * (lP1 + lM1);
      float d2 = origLum - 0.5 * (lP2 + lM2);
      float d3 = origLum - 0.5 * (lP3 + lM3);

      float rlDelta = origLum * clamp(origLum / max(blurL, 0.005) - 1.0, -0.55, 0.75);
      float gradPar = 0.5 * (lP1 - lM1);
      float curvPar = (lP1 + lM1) - 2.0 * origLum;
      float shock = -sign(curvPar) * abs(gradPar) * smoothstep(0.012, 0.08, abs(curvPar));

      float coringLo = mix(0.008, 0.024, u_aiDenoise);
      float edgeGate = smoothstep(coringLo, coringLo + 0.045, max(abs(origLum - blurL), abs(gradPar)));
      float toneGuard = smoothstep(0.025, 0.12, origLum) * (1.0 - smoothstep(0.88, 0.99, origLum) * 0.65);

      float rawDelta = (d1 * 0.95 + d2 * 0.65 + d3 * 0.35 + rlDelta * 0.55 + shock * 0.38) * (amount * 1.45);
      float targetOrig = clamp(origLum + rawDelta * edgeGate * toneGuard, max(0.0, minDir - 0.025), min(1.0, maxDir + 0.020));
      float scale = clamp(targetOrig / max(origLum, 0.002), 0.45, 2.15);
      return clamp(col * scale, 0.0, 1.0);
    }

    // 3-Band Illumination-Invariant Optical Acutance ("Súper-Nitidez")
    vec3 applySuperSharpen(vec3 col, vec3 orig, vec2 uv, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float r1 = clamp(minDim * 0.0010, 0.9, 2.8);
      float r2 = clamp(minDim * 0.0022, 1.8, 6.2);
      float r3 = clamp(minDim * 0.0050, 3.2, 14.0);
      vec2 step1 = vec2(r1) / u_tileSize;
      vec2 step2 = vec2(r2) / u_tileSize;
      vec2 step3 = vec2(r3) / u_tileSize;

      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      float origLum = dot(orig, REC709);
      float sum1 = 0.0;
      float sum2 = 0.0;
      float sum3 = 0.0;
      float minL = origLum;
      float maxL = origLum;

      for (int i = 0; i < 4; i++) {
        float a1 = float(i) * 1.5707963;
        float a2 = a1 + 0.7853982;
        float a3 = a1 + 0.3926991;

        vec2 d1Dir = vec2(cos(a1), sin(a1));
        vec2 d2Dir = vec2(cos(a2), sin(a2));
        vec2 d3Dir = vec2(cos(a3), sin(a3));

        float l1 = dot(texture2D(u_image, clamp(uv + d1Dir * step1, 0.001, 0.999)).rgb, REC709);
        float l2 = dot(texture2D(u_image, clamp(uv + d2Dir * step2, 0.001, 0.999)).rgb, REC709);
        float l3 = dot(texture2D(u_image, clamp(uv + d3Dir * step3, 0.001, 0.999)).rgb, REC709);

        sum1 += l1;
        sum2 += l2;
        sum3 += l3;
        minL = min(minL, min(l1, min(l2, l3)));
        maxL = max(maxL, max(l1, max(l2, l3)));
      }

      float dBand1 = origLum - (sum1 * 0.25);
      float dBand2 = origLum - (sum2 * 0.25);
      float dBand3 = origLum - (sum3 * 0.25);

      float coringLo = mix(0.007, 0.022, u_aiDenoise);
      float gate1 = smoothstep(coringLo, coringLo + 0.040, abs(dBand1));
      float gate2 = smoothstep(coringLo + 0.004, coringLo + 0.052, abs(dBand2));
      float gate3 = smoothstep(coringLo + 0.008, coringLo + 0.065, abs(dBand3));

      float toneGuard = smoothstep(0.02, 0.10, origLum) * (1.0 - smoothstep(0.88, 0.99, origLum) * 0.60);
      float boost = (dBand1 * gate1 * 1.25 + dBand2 * gate2 * 0.95 + dBand3 * gate3 * 0.55) * (amount * 1.55) * toneGuard;

      float targetOrig = clamp(origLum + boost, max(0.0, minL - 0.028), min(1.0, maxL + 0.020));
      float scale = clamp(targetOrig / max(origLum, 0.002), 0.50, 2.00);
      return clamp(col * scale, 0.0, 1.0);
    }

    vec3 lightDetectedSubject(vec3 col);

    vec3 gradeNaturalWildlife(vec3 color, vec3 original, vec2 uv, float subject) {
      const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lum = dot(original, luma);
      float mid = smoothstep(0.055, 0.21, lum) * (1.0 - smoothstep(0.65, 0.95, lum));
      vec2 px = vec2(clamp(min(u_fullImageSize.x, u_fullImageSize.y) * 0.001, 1.0, 3.0)) / u_tileSize;
      vec3 nearby = texture2D(u_image, clamp(uv + vec2(px.x, 0.0), 0.0, 1.0)).rgb
                  + texture2D(u_image, clamp(uv - vec2(px.x, 0.0), 0.0, 1.0)).rgb
                  + texture2D(u_image, clamp(uv + vec2(0.0, px.y), 0.0, 1.0)).rgb
                  + texture2D(u_image, clamp(uv - vec2(0.0, px.y), 0.0, 1.0)).rgb;
      float detail = dot(original - nearby * 0.25, luma);
      float threshold = mix(0.006, 0.023, u_subjectLighting.z);
      float textureDetail = sign(detail) * max(0.0, abs(detail) - threshold)
                          * (1.0 - smoothstep(0.045, 0.15, abs(detail)));
      vec3 foreground = lightDetectedSubject(color) + textureDetail * mid * (0.50 - 0.25 * u_subjectLighting.z);
      vec3 background = color * (1.0 - 0.11 * smoothstep(0.10, 0.58, lum));
      return clamp(mix(background, foreground, subject), 0.0, 1.0);
    }

    vec3 applyEditorialGrade(vec3 col, vec3 orig, vec2 uv, vec2 fullUV) {
      float style = u_editorial.x;
      float strength = u_editorial.y;
      const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lum = dot(col, luma);
      float subject = texture2D(u_editorialMask, fullUV).r;
      if (style > 4.5) {
        return mix(col, gradeNaturalWildlife(col, orig, uv, subject), strength);
      }

      if (style < 1.5) {
        float side = mix(fullUV.x, 1.0 - fullUV.x, u_editorial.z);
        float shade = smoothstep(0.17, 0.87, 0.53 * side + 0.58 * fullUV.y);
        float light = 1.0 - smoothstep(0.05, 0.68, length(fullUV - vec2(mix(0.0, 1.0, u_editorial.z), 0.05)));
        vec3 background = col * mix(vec3(0.79, 0.87, 0.87), vec3(0.98), 1.0 - shade);
        background += (1.0 - background) * vec3(0.22, 0.14, 0.047) * light * smoothstep(0.05, 0.42, lum);
        vec2 d = vec2(3.0) / u_tileSize;
        vec3 across = texture2D(u_image, clamp(uv + vec2(d.x, 0.0), 0.0, 1.0)).rgb +
                      texture2D(u_image, clamp(uv - vec2(d.x, 0.0), 0.0, 1.0)).rgb;
        vec3 down = texture2D(u_image, clamp(uv + vec2(0.0, d.y), 0.0, 1.0)).rgb +
                    texture2D(u_image, clamp(uv - vec2(0.0, d.y), 0.0, 1.0)).rgb;
        float detail = clamp(dot(orig - (across + down) * 0.25, luma), -0.07, 0.07);
        float mid = smoothstep(0.04, 0.23, lum) * (1.0 - smoothstep(0.63, 0.98, lum));
        vec3 focused = lightDetectedSubject(col) + detail * 0.42 * mid;
        focused = mix(vec3(dot(focused, luma)), focused, 1.0 + 0.13 * mid);
        return clamp(mix(col, mix(background, focused, subject), strength), 0.0, 1.0);
      }

      if (style < 2.5) {
        float span = min(320.0, min(u_fullImageSize.x, u_fullImageSize.y) * 0.055);
        vec2 dir = vec2(cos(u_editorial.w), sin(u_editorial.w)) * (span / u_tileSize);
        // Convert offsets in the current texture to coordinates in the original image.
        float det = u_uvAxisX.x * u_uvAxisY.y - u_uvAxisX.y * u_uvAxisY.x;
        vec2 axis = vec2(dir.x * u_uvAxisY.y - dir.y * u_uvAxisY.x,
                        u_uvAxisX.x * dir.y - u_uvAxisX.y * dir.x) / max(det, 0.000001);
        vec2 fullDir = axis.x * u_fullUvAxisX + axis.y * u_fullUvAxisY;
        vec3 sum = vec3(0.0);
        float weightSum = 0.0;
        for (int i = -6; i <= 6; i++) {
          float p = float(i) / 6.0;
          float weight = 1.0 - smoothstep(0.24, 0.76, texture2D(u_editorialMask, fullUV + fullDir * p).r);
          sum += texture2D(u_image, clamp(uv + dir * p, 0.0, 1.0)).rgb * weight;
          weightSum += weight;
        }
        vec3 blur = weightSum > 0.01 ? sum / weightSum : orig;
        vec3 background = clamp(col + (blur - orig) * 0.88, 0.0, 1.0);
        background = mix(background, vec3(dot(background, luma)), 0.47) * 0.93;
        float protect = smoothstep(0.22, 0.72, subject);
        return mix(col, background, strength * (1.0 - protect));
      }

      if (style < 3.5) {
        float top = 1.0 - smoothstep(0.24, 0.73, fullUV.y);
        float colorSky = smoothstep(0.0, 0.16, max(orig.b - orig.r, orig.r - orig.g));
        float sky = top * smoothstep(0.13, 0.58, lum) * (0.32 + 0.68 * colorSky);
        float horizonDelta = (fullUV.y - 0.40) * 5.0;
        float horizon = exp(-horizonDelta * horizonDelta);
        vec3 dusk = col + (1.0 - col) * vec3(0.20, 0.057, 0.15) * sky;
        dusk = mix(dusk, dusk * vec3(0.91, 0.94, 1.12), 0.47 * top * (1.0 - horizon));
        dusk += (1.0 - dusk) * vec3(0.17, 0.065, 0.008) * sky * horizon;
        float foreground = smoothstep(0.42, 0.88, fullUV.y) * smoothstep(0.04, 0.42, lum);
        dusk = mix(dusk, col * vec3(1.13, 1.035, 0.94), foreground * 0.66);
        return clamp(mix(col, dusk, strength), 0.0, 1.0);
      }

      return col;
    }

    // Two-Image Fusion for Motion + Sharp Subject & Double Exposures
    vec3 applyImageFusion(vec3 col1, vec2 imgUV, vec2 fullUV) {
      vec3 col2 = texture2D(u_image2, imgUV).rgb;
      float amt = clamp(u_fusionAmount, 0.0, 1.0);

      if (u_editorial.x > 3.5 && u_editorial.x < 4.5) {
        float shape = smoothstep(0.11, 0.82, texture2D(u_editorialMask, fullUV).r);
        float l2 = dot(col2, vec3(0.2126, 0.7152, 0.0722));
        vec3 warm = mix(col2 * vec3(1.10, 0.94, 0.74), col2, smoothstep(0.55, 0.95, l2) * 0.65);
        return 1.0 - (1.0 - col1) * (1.0 - clamp(warm, 0.0, 1.0) * (shape * amt * u_editorial.y));
      }

      if (u_fusionMode < 1.5) {
        // Mode 1: "Sujeto Nítido" — preserves crisp edges & painted mask from Photo 1 while blending motion trails from Photo 2
        vec2 stepUV = vec2(clamp(min(u_fullImageSize.x, u_fullImageSize.y) * 0.0025, 1.5, 6.0)) / u_tileSize;
        float e1 = length(texture2D(u_image, clamp(imgUV + vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb -
                          texture2D(u_image, clamp(imgUV - vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb) +
                   length(texture2D(u_image, clamp(imgUV + vec2(0.0, stepUV.y), 0.001, 0.999)).rgb -
                          texture2D(u_image, clamp(imgUV - vec2(0.0, stepUV.y), 0.001, 0.999)).rgb);
        float e2 = length(texture2D(u_image2, clamp(imgUV + vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb -
                          texture2D(u_image2, clamp(imgUV - vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb) +
                   length(texture2D(u_image2, clamp(imgUV + vec2(0.0, stepUV.y), 0.001, 0.999)).rgb -
                          texture2D(u_image2, clamp(imgUV - vec2(0.0, stepUV.y), 0.001, 0.999)).rgb);

        float sharpSubject = smoothstep(0.08, 0.34, e1 - e2 * 0.65);
        float paintedLock = texture2D(u_sharpMask, fullUV).r;
        float keepPrimary = clamp(max(sharpSubject * 0.85, paintedLock), 0.0, 0.96);

        float lum2 = dot(col2, vec3(0.2126, 0.7152, 0.0722));
        float motionWeight = amt * (1.0 - keepPrimary * 0.82);
        vec3 screenTrail = 1.0 - (1.0 - col1) * (1.0 - col2 * (motionWeight * 0.75));
        vec3 mixTrail = mix(col1, col2, motionWeight * 0.72);
        return mix(mixTrail, screenTrail, smoothstep(0.45, 0.92, lum2) * 0.65);
      } else if (u_fusionMode < 2.5) {
        // Mode 2: "Estelas" — Screen light-trail blend
        return 1.0 - (1.0 - col1) * (1.0 - col2 * amt);
      } else if (u_fusionMode < 3.5) {
        // Mode 3: "Suave" — Balanced double exposure
        return mix(col1, col2, amt * 0.85);
      } else {
        // Mode 4: "Oscuro" — Moody dark double exposure
        vec3 darkBlend = min(col1, col2) * 0.65 + (col1 * col2) * 0.35;
        return mix(col1, darkBlend, amt);
      }
    }

    // "IA Dark" Chiaroscuro Photographer Pass: deep velvet blacks, sculpted shadows & specular rim pop
    vec3 applyDarkAI(vec3 rgb, vec2 imgUV, vec2 fullUV) {
      vec3 wbG = mix(vec3(1.0), u_aiWbGain, 1.0 - clamp(u_aiLightStrength, 0.0, 1.0));
      vec3 c = clamp(rgb * wbG, 0.0, 1.0);

      // Controlled EV pull down in linear domain while preserving bright rim highlights
      vec3 lin = pow(c, vec3(1.85));
      float gain = pow(2.0, u_darkExposure);
      float lumLin = dot(lin, vec3(0.2126, 0.7152, 0.0722));
      float hiProtect = smoothstep(0.48, 0.95, lumLin) * 0.65;
      c = clamp(pow(lin * mix(gain, 1.0, hiProtect), vec3(1.0 / 1.85)), 0.0, 1.0);

      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float localLuma = sampleLocalLuma(imgUV);

      // Deep velvet shadow crush with subtle cool-obsidian toning
      float shadowBand = 1.0 - smoothstep(0.02, 0.50, luma);
      float crushAmt = u_darkCrush * shadowBand;
      float targetLuma = max(0.0, luma * (1.0 - crushAmt * 0.44));
      c = clamp(c * (targetLuma / max(luma, 0.0015)), 0.0, 1.0);

      float crushedLum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = clamp(mix(c, vec3(crushedLum * 0.94, crushedLum * 0.97, crushedLum * 1.05), crushAmt * 0.24), 0.0, 1.0);

      // Chiaroscuro micro-contrast (attenuated when paired with IA Luz to keep midtones halo-free) & rim separation
      float refLocal = mix(localLuma, crushedLum, clamp(u_aiLightStrength * 0.45, 0.0, 0.45));
      float detail = crushedLum - refLocal;
      float midMask = smoothstep(0.04, 0.24, crushedLum) * (1.0 - smoothstep(0.75, 0.98, crushedLum));
      c = clamp(c + detail * (u_darkLocalContrast * midMask), 0.0, 1.0);

      float rimMask = smoothstep(0.62, 0.98, crushedLum) * (1.0 - smoothstep(0.86, 0.99, crushedLum) * 0.65);
      c = clamp(c * (1.0 + u_darkHighlightPop * 0.09 * rimMask), 0.0, 1.0);

      // Subtle atmospheric dark vignette in full-frame UV space
      float dist = length(fullUV - 0.5) * 1.4142;
      float vig = 1.0 - smoothstep(0.42, 1.15, dist) * clamp(u_darkVignette, 0.0, 0.45);
      return clamp(c * vig, 0.0, 1.0);
    }

    vec3 lightDetectedSubject(vec3 col) {
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float lift = u_subjectLighting.x * smoothstep(0.025, 0.14, lum) * (1.0 - smoothstep(0.25, 0.78, lum));
      float recover = u_subjectLighting.y * smoothstep(0.64, 0.98, lum);
      return col * (1.0 + lift - recover);
    }

    float eyeWeight(vec2 pos, vec4 eye) {
      return (1.0 - smoothstep(0.35, 1.0, length((pos - eye.xy) / max(eye.zw, vec2(0.0001))))) * step(0.001, eye.z);
    }

    vec3 enhanceEyes(vec3 col, vec3 orig, vec2 uv, vec2 fullUV) {
      float weight = max(eyeWeight(fullUV, u_eyeEditLeft), eyeWeight(fullUV, u_eyeEditRight)) * u_eyeStrength;
      if (weight <= 0.001) return col;
      const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      vec2 d = vec2(1.5) / u_tileSize;
      vec3 neighbors = (texture2D(u_image, uv + vec2(d.x, 0.0)).rgb + texture2D(u_image, uv - vec2(d.x, 0.0)).rgb
                 + texture2D(u_image, uv + vec2(0.0, d.y)).rgb + texture2D(u_image, uv - vec2(0.0, d.y)).rgb) * 0.25;
      float lum = dot(col, luma);
      float iris = smoothstep(0.055, 0.24, lum) * (1.0 - smoothstep(0.60, 0.93, lum));
      float detail = clamp(dot(orig - neighbors, luma), -0.07, 0.07);
      vec3 tuned = col * (1.0 + 0.22 * iris) + detail * 0.55 * iris;
      return mix(col, tuned, weight);
    }

    // 1. Subject separation and detail
    vec3 applySubjectPop(vec3 col, vec3 orig, vec2 imgUV, vec2 fullUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float radPx = clamp(minDim * 0.0032, 2.0, 10.0);
      vec2 stepUV = vec2(radPx) / u_tileSize;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);

      float oLum = dot(orig, REC709);
      float l1 = dot(texture2D(u_image, clamp(imgUV + vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb, REC709);
      float l2 = dot(texture2D(u_image, clamp(imgUV - vec2(stepUV.x, 0.0), 0.001, 0.999)).rgb, REC709);
      float l3 = dot(texture2D(u_image, clamp(imgUV + vec2(0.0, stepUV.y), 0.001, 0.999)).rgb, REC709);
      float l4 = dot(texture2D(u_image, clamp(imgUV - vec2(0.0, stepUV.y), 0.001, 0.999)).rgb, REC709);

      float avgLoc = (l1 + l2 + l3 + l4) * 0.25;
      float detail = oLum - avgLoc;
      float hfEnergy = abs(l1 - l2) + abs(l3 - l4);
      float hfMask = smoothstep(0.025, 0.16, hfEnergy);

      float dist = length((fullUV - u_subjectCenter) * vec2(1.0, 0.86));
      float radialCore = 1.0 - smoothstep(0.18, 0.62, dist);
      float subjMask = clamp(radialCore * (0.62 + 0.38 * hfMask), 0.0, 1.0);
      if (u_subjectLighting.x >= 0.0) subjMask = texture2D(u_editorialMask, fullUV).r;

      // Subject: micro-contrast + subtle warm skin/plumage glow + specular catchlights
      float cLum = dot(col, REC709);
      float midMask = smoothstep(0.05, 0.25, cLum) * (1.0 - smoothstep(0.76, 0.98, cLum));
      vec3 subjCol = clamp(col + detail * (0.48 * amount * midMask), 0.0, 1.0);
      if (u_subjectLighting.x >= 0.0) subjCol = mix(subjCol, lightDetectedSubject(subjCol), clamp(amount * 3.0, 0.0, 1.0));
      subjCol = clamp(subjCol * mix(vec3(1.0), vec3(1.045, 1.015, 0.970), amount * 0.70), 0.0, 1.0);
      float catchlight = smoothstep(0.56, 0.92, cLum);
      subjCol = clamp(subjCol + vec3(0.085) * (catchlight * amount * (0.45 + 0.55 * hfMask)), 0.0, 1.0);

      // Background: gentle exposure separation & deep blue-teal shadow cooling
      vec3 bgCol = col * (1.0 - amount * 0.22);
      float bgShad = 1.0 - smoothstep(0.04, 0.48, cLum);
      bgCol = mix(bgCol, bgCol * vec3(0.84, 0.98, 1.12), bgShad * amount * 0.52);

      return clamp(mix(bgCol, subjCol, subjMask), 0.0, 1.0);
    }

    // 2. Vertical Sky Drama (top third) & Foreground Anchor (bottom third)
    vec3 applySkyForegroundGradient(vec3 col, vec2 fullUV, float skyAmt, float fgAmt) {
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 res = col;

      if (skyAmt > 0.005) {
        float skyMask = 1.0 - smoothstep(0.02, 0.48, fullUV.y);
        float hiRecovery = smoothstep(0.38, 0.96, lum);
        float skyScale = 1.0 - skyMask * skyAmt * (0.16 + 0.22 * hiRecovery);
        vec3 skyTinted = res * skyScale;
        skyTinted = mix(skyTinted, skyTinted * vec3(0.92, 0.99, 1.08), skyMask * skyAmt * 0.38);
        res = clamp(skyTinted, 0.0, 1.0);
      }

      if (fgAmt > 0.005) {
        float fgMask = smoothstep(0.54, 0.98, fullUV.y);
        float anchorDark = 1.0 - smoothstep(0.04, 0.55, lum);
        float fgFactor = fgMask * fgAmt;
        res *= (1.0 - fgFactor * (0.10 + 0.14 * anchorDark));
        float midWeight = smoothstep(0.10, 0.35, lum) * (1.0 - smoothstep(0.70, 0.96, lum));
        res = clamp((res - 0.42) * (1.0 + fgFactor * 0.24 * midWeight) + 0.42, 0.0, 1.0);
      }

      return clamp(res, 0.0, 1.0);
    }

    // 3. Pictorial Orton Glow (12-tap Gaussian highlight bloom in Screen/SoftLight while keeping deep blacks)
    vec3 applyOrtonGlow(vec3 col, vec2 imgUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float radPx = clamp(minDim * 0.015, 5.0, 56.0);
      vec2 radUV = vec2(radPx) / u_tileSize;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      const float GOLDEN = 2.39996323;

      vec3 bloom = vec3(0.0);
      float wSum = 0.001;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float normR = sqrt((fi + 0.5) / 12.0);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * (normR * radUV);
        vec3 s = texture2D(u_image, clamp(imgUV + off, 0.001, 0.999)).rgb;
        float sLum = dot(s, REC709);
        float hiW = smoothstep(0.54, 0.90, sLum);
        float gauss = exp(-normR * normR * 2.2) * hiW;
        bloom += s * gauss;
        wSum += gauss;
      }

      vec3 blurredHi = bloom / wSum;
      float cLum = dot(col, REC709);
      float blackProtect = smoothstep(0.03, 0.24, cLum);
      float hiPresence = smoothstep(0.45, 0.85, max(cLum, dot(blurredHi, REC709)));

      // Protect saturated LEDs, signage & sharp streetlamp starburst cores from washing out to white
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.02 ? (maxC - minC) / maxC : 0.0;
      float neonGuard = 1.0 - smoothstep(0.45, 0.85, sat) * 0.58;
      float peakGuard = 1.0 - smoothstep(0.84, 0.99, maxC) * 0.45;

      vec3 screened = 1.0 - (1.0 - col) * (1.0 - blurredHi * (0.76 * neonGuard * peakGuard));
      vec3 softL = mix(col, col * (0.88 + 0.32 * blurredHi * neonGuard), 0.68);
      vec3 ortonMix = mix(softL, screened, hiPresence * 0.62 * peakGuard);
      return clamp(mix(col, ortonMix, amount * blackProtect * neonGuard * 0.85), 0.0, 1.0);
    }

    // BlueDot v13: localized micro-contrast for stone/metal/architecture relief.
    // Samples a medium-frequency ring in tile space so exports stay seam-free.
    vec3 applyLocalClarity(vec3 col, vec2 uv, float amount) {
      if (amount <= 0.005) return col;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      // Small radius keeps this at micro-contrast level. A wider kernel reads as
      // embossed halos around windows, signs and silhouettes.
      float radPx = clamp(minDim * 0.0022, 1.5, 4.5);
      vec2 radUV = vec2(radPx) / u_tileSize;
      float sum = 0.0;
      float lo = 1.0;
      float hi = 0.0;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float ang = fi * 0.78539816;
        float ring = mod(fi, 2.0) < 0.5 ? 1.0 : 1.9;
        vec2 off = vec2(cos(ang), sin(ang)) * (ring * radUV);
        float s = dot(texture2D(u_image, clamp(uv + off, 0.001, 0.999)).rgb, REC709);
        sum += s;
        lo = min(lo, s);
        hi = max(hi, s);
      }
      float avg = sum / 8.0;
      float lum = dot(col, REC709);
      float detail = clamp(lum - avg, -0.07, 0.07);
      // Soften across violent luminance jumps, and never darken the rim around a
      // hot highlight (sun, LED sign, window) or brighten it around deep black.
      float rangeGuard = 1.0 - smoothstep(0.32, 0.62, hi - lo);
      float posGuard = 1.0 - smoothstep(0.03, 0.15, lo);
      float negGuard = 1.0 - smoothstep(0.80, 0.97, hi);
      float shaped = detail > 0.0 ? detail * posGuard : detail * negGuard;
      float midMask = smoothstep(0.045, 0.22, lum) * (1.0 - smoothstep(0.80, 0.98, lum));
      float boost = shaped * amount * midMask * rangeGuard;
      float target = clamp(lum + boost, 0.0, 1.0);
      return clamp(col * (target / max(lum, 0.0015)), 0.0, 1.0);
    }

    // Hue-preserving highlight shoulder (v13) so Velvia / IA Luz / Orton never
    // clip vivid LEDs, windows or signs into solid white. The cubic term keeps the
    // slope at 1.0 right after the 0.62 knee (no washed midtones) and concentrates
    // the compression near white, capping the channel luminance around 0.947.
    vec3 applyHighlightProtection(vec3 col, float amount) {
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      if (amount <= 0.002 || luma <= 0.62) return col;
      float t = clamp((luma - 0.62) / 0.38, 0.0, 1.0);
      float mapped = 0.62 + 0.38 * (t - 0.14 * t * t * t);
      vec3 rolled = col * (mapped / max(luma, 0.001));
      return clamp(mix(col, rolled, clamp(amount, 0.0, 1.0)), 0.0, 1.0);
    }

    // 5. Creative Effects Suite (HDR, Film, Motion Blur, Gaussian, Double Exposure, Pro-Mist Glow, Dreaming)
    vec3 applyHdrEffect(vec3 col, vec2 imgUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      vec2 radUV = vec2(clamp(minDim * 0.009, 4.0, 34.0)) / u_tileSize;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      const float GOLDEN = 2.39996323;
      float avgLum = 0.0;
      for (int i = 0; i < 8; i++) {
        float fi = float(i);
        float nr = 0.35 + 0.65 * sqrt((fi + 0.5) / 8.0);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * (nr * radUV);
        avgLum += dot(texture2D(u_image, clamp(imgUV + off, 0.001, 0.999)).rgb, REC709);
      }
      avgLum /= 8.0;
      float lum = dot(col, REC709);
      float shLift = (1.0 - smoothstep(0.10, 0.56, lum)) * smoothstep(0.025, 0.15, lum) * 0.075;
      float hiPull = smoothstep(0.68, 0.98, lum) * 0.055;
      float sourceLum = dot(texture2D(u_image, imgUV).rgb, REC709);
      float localDetail = clamp((sourceLum - avgLum) * 0.22, -0.028, 0.028) * smoothstep(0.10, 0.30, lum);
      float targetLum = clamp(lum + (shLift - hiPull + localDetail) * amount, 0.0, 1.0);
      float headroom = 1.0 / max(max(col.r, max(col.g, col.b)), 0.01);
      return col * min(headroom, clamp(targetLum / max(lum, 0.002), 0.87, 1.24));
    }

    vec3 applyFilmModeFx(vec3 col, float amount) {
      vec3 s = col * col * (3.0 - 2.0 * col);
      vec3 c = mix(col, s, amount * 0.42);
      // Organic 35mm matte toe + subtle cyan shadow / amber highlight split
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float sh = 1.0 - smoothstep(0.0, 0.40, lum);
      float hi = smoothstep(0.55, 0.98, lum);
      c = clamp(c * (1.0 - 0.025 * amount) + vec3(0.022 * amount), 0.0, 1.0);
      c += vec3(-0.012, 0.004, 0.014) * sh * amount;
      c += vec3(0.014, 0.006, -0.012) * hi * amount;
      return clamp(c, 0.0, 1.0);
    }

    vec3 applyMotionBlurFx(vec3 col, vec2 imgUV, vec2 fullUV, float amount, float angleRad) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      float maxSpanPx = clamp(minDim * 0.022, 6.0, 52.0) * amount;
      vec2 dir = vec2(cos(angleRad), sin(angleRad)) * (maxSpanPx / u_tileSize);
      vec3 acc = vec3(0.0);
      for (int i = -4; i <= 4; i++) {
        float fi = float(i) / 4.0;
        acc += texture2D(u_image, clamp(imgUV + dir * fi, 0.001, 0.999)).rgb;
      }
      vec3 blurred = acc / 9.0;
      float edgeProtect = 1.0;
      if (u_subjectPop > 0.1) {
        float dCenter = length((fullUV - u_subjectCenter) * vec2(1.0, 0.85));
        edgeProtect = mix(1.0, smoothstep(0.12, 0.55, dCenter), 0.65);
      }
      vec3 res = mix(col, mix(blurred, col, 0.14), clamp(amount * edgeProtect, 0.0, 0.95));
      return clamp(res, 0.0, 1.0);
    }

    vec3 applyGaussianBlurFx(vec3 col, vec2 imgUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      vec2 radUV = vec2(clamp(minDim * 0.016, 4.0, 48.0) * amount) / u_tileSize;
      const float GOLDEN = 2.39996323;
      vec3 sum = col * 1.4;
      float wSum = 1.4;
      for (int i = 0; i < 12; i++) {
        float fi = float(i);
        float nr = sqrt((fi + 0.5) / 12.0);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * (nr * radUV);
        float w = exp(-nr * nr * 1.6);
        sum += texture2D(u_image, clamp(imgUV + off, 0.001, 0.999)).rgb * w;
        wSum += w;
      }
      return clamp(mix(col, sum / wSum, clamp(amount * 1.05, 0.0, 1.0)), 0.0, 1.0);
    }

    vec3 applyGlowFx(vec3 col, vec2 imgUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      vec2 radUV = vec2(clamp(minDim * 0.017, 5.0, 56.0)) / u_tileSize;
      const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);
      const float GOLDEN = 2.39996323;
      vec3 bloom = vec3(0.0);
      float wSum = 0.0;
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float nr = 0.25 + 0.75 * sqrt((fi + 0.5) / 10.0);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * (nr * radUV);
        vec3 s = texture2D(u_image, clamp(imgUV + off, 0.001, 0.999)).rgb;
        float sl = dot(s, REC709);
        float weight = exp(-nr * nr * 1.7);
        bloom += s * smoothstep(0.68, 0.98, sl) * weight;
        wSum += weight;
      }
      vec3 glow = bloom / wSum;
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.02 ? (maxC - minC) / maxC : 0.0;
      float neonGuard = 1.0 - smoothstep(0.45, 0.85, sat) * 0.52;
      return col + (1.0 - col) * glow * (amount * 0.28 * neonGuard);
    }

    vec3 applyDreamingFx(vec3 col, vec2 imgUV, float amount) {
      float minDim = min(u_fullImageSize.x, u_fullImageSize.y);
      vec2 radUV = vec2(clamp(minDim * 0.022, 6.0, 62.0)) / u_tileSize;
      const float GOLDEN = 2.39996323;
      vec3 mist = vec3(0.0);
      for (int i = 0; i < 10; i++) {
        float fi = float(i);
        float nr = 0.30 + 0.70 * sqrt((fi + 0.5) / 10.0);
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * (nr * radUV);
        mist += texture2D(u_image, clamp(imgUV + off, 0.001, 0.999)).rgb;
      }
      mist /= 10.0;
      // Ethereal pastel veil + dreamy rose-cream highlight diffusion + gentle shadow lift
      vec3 pastelMist = mist * vec3(1.06, 1.01, 0.98) + vec3(0.025, 0.015, 0.020);
      vec3 screened = 1.0 - (1.0 - col) * (1.0 - pastelMist * 0.45);
      vec3 softened = mix(col, screened, 0.65);
      float luma = dot(softened, vec3(0.2126, 0.7152, 0.0722));
      softened = mix(softened, softened * 0.94 + vec3(0.032), (1.0 - smoothstep(0.0, 0.5, luma)) * 0.45);
      return clamp(mix(col, softened, amount * 0.92), 0.0, 1.0);
    }

    vec3 applySingleDoubleExposure(vec3 col, vec2 imgUV, float amount) {
      // Artistic self double-exposure when no 2nd image is attached in Fusion
      vec2 ghostUV = clamp((imgUV - vec2(0.5)) * 0.88 + vec2(0.535, 0.482), 0.001, 0.999);
      vec3 ghost = texture2D(u_image, ghostUV).rgb;
      float gLum = dot(ghost, vec3(0.2126, 0.7152, 0.0722));
      float cLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 screened = 1.0 - (1.0 - col) * (1.0 - ghost * (0.62 + 0.25 * smoothstep(0.25, 0.85, gLum)));
      vec3 shadowBlend = mix(col, (col + ghost) * 0.55, (1.0 - smoothstep(0.05, 0.60, cLum)) * 0.55);
      return clamp(mix(col, mix(shadowBlend, screened, 0.68), amount * 0.85), 0.0, 1.0);
    }

    // 4. Warm Directional Radial Spotlight + Organic Peripheral Vignette
    vec3 applyRadialLight(vec3 col, vec2 fullUV, float amount) {
      vec2 spotCenter = mix(u_subjectCenter, vec2(0.5, 0.36), 0.35);
      float dSpot = length((fullUV - spotCenter) * vec2(1.0, 0.82));
      float warmSpot = 1.0 - smoothstep(0.04, 0.62, dSpot);

      float dEdge = length(fullUV - 0.5) * 1.4142;
      float vig = smoothstep(0.42, 1.18, dEdge);

      vec3 lit = col * (1.0 + warmSpot * amount * 0.24);
      lit = mix(lit, lit * vec3(1.075, 1.020, 0.925), warmSpot * amount * 0.58);
      lit *= (1.0 - vig * amount * 0.34);
      return clamp(lit, 0.0, 1.0);
    }

    // Filmic Panchromatic B&W (0%) <-> Natural (100%) <-> Smart Vibrance (180%)
    vec3 applyColorControl(vec3 col, float colorSat) {
      float bw = dot(col, vec3(0.32, 0.56, 0.12));
      if (colorSat < 0.15) {
        // Subtle Acros-style tonal curve polish when entering monochrome
        float acros = smoothstep(0.0, 1.0, bw);
        bw = mix(bw, acros, (0.15 - colorSat) / 0.15 * 0.35);
      }
      if (colorSat <= 1.0) {
        return clamp(mix(vec3(bw), col, clamp(colorSat, 0.0, 1.0)), 0.0, 1.0);
      }
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.02 ? (maxC - minC) / maxC : 0.0;
      float vibrance = 1.0 + (colorSat - 1.0) * (1.0 - sat * 0.55);
      return clamp(mix(vec3(bw), col, vibrance), 0.0, 1.0);
    }

    vec3 applyManualTone(vec3 c) {
      if (abs(u_exposure) > 0.001) {
        c = clamp(c * pow(2.0, u_exposure), 0.0, 1.0);
      }
      if (abs(u_contrast - 1.0) > 0.001) {
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = clamp(mix(vec3(l), c, u_contrast), 0.0, 1.0);
      }
      if (u_shadowLift > 0.001 || u_highlightRecover > 0.001) {
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (u_shadowLift > 0.001) {
          c = clamp(c + vec3(u_shadowLift * 0.35 * pow(1.0 - l, 2.0)), 0.0, 1.0);
        }
        if (u_highlightRecover > 0.001) {
          float rec = u_highlightRecover * 0.25 * smoothstep(0.7, 1.0, l);
          c = clamp(c - vec3(rec), 0.0, 1.0);
        }
      }
      if (abs(u_warmth) > 0.001) {
        c.r = clamp(c.r + u_warmth * 0.07, 0.0, 1.0);
        c.b = clamp(c.b - u_warmth * 0.07, 0.0, 1.0);
      }
      if (abs(u_tint) > 0.001) {
        c.r = clamp(c.r + u_tint * 0.03, 0.0, 1.0);
        c.g = clamp(c.g - u_tint * 0.05, 0.0, 1.0);
        c.b = clamp(c.b + u_tint * 0.03, 0.0, 1.0);
      }
      if (abs(u_satWarm - 1.0) > 0.001 || abs(u_satCool - 1.0) > 0.001) {
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 gray = vec3(l);
        float warm = clamp((c.r - c.b) * 3.0, 0.0, 1.0);
        vec3 satW = clamp(mix(gray, c, u_satWarm), 0.0, 1.0);
        vec3 satC = clamp(mix(gray, c, u_satCool), 0.0, 1.0);
        c = mix(satC, satW, warm);
      }
      if (abs(u_toneBlack) > 0.0005 || abs(u_toneWhite - 1.0) > 0.001 || abs(u_toneGamma - 1.0) > 0.001) {
        vec3 g = pow(clamp(c, 0.0, 1.0), vec3(1.0 / max(u_toneGamma, 0.2)));
        c = clamp(mix(vec3(max(0.0, u_toneBlack)), vec3(u_toneWhite), g), 0.0, 1.0);
        if (u_toneBlack < 0.0) {
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c *= 1.0 + u_toneBlack * 2.4 * (1.0 - smoothstep(0.03, 0.55, l));
        }
      }
      return c;
    }

    void main() {
      vec2 d = v_texCoord - 0.5;
      if (u_flipH > 0.5) {
        d.x = -d.x; // Espejo horizontal (es seguro también en exportación por tiles)
      }
      vec2 imgUV = clamp(u_uvCenter + d.x * u_uvAxisX + d.y * u_uvAxisY, 0.0, 1.0);
      vec2 fullUV = clamp(u_fullUvCenter + d.x * u_fullUvAxisX + d.y * u_fullUvAxisY, 0.0, 1.0);

      vec3 orig = texture2D(u_image, imgUV).rgb;

      if (u_compareOriginal > 0.5) {
        gl_FragColor = vec4(orig, 1.0);
        return;
      }

      vec3 base = orig;
      if (u_fusionMode > 0.5 && u_fusionAmount > 0.005) {
        base = applyImageFusion(base, imgUV, fullUV);
      }

      float denoise = u_aiDenoise;
      if (u_editorial.x > 4.5 && u_editorial.y > 0.005) {
        float subject = texture2D(u_editorialMask, fullUV).r;
        float regional = u_subjectLighting.w * mix(1.0, 0.34, subject);
        denoise = mix(denoise, regional, u_editorial.y);
      }
      if (denoise > 0.01) {
        base = applySmartDenoise(base, imgUV, denoise);
      }

      // Combinable IA Luz + IA Dark passes
      float lightW = clamp(u_aiLightStrength, 0.0, 1.0);
      float darkW = clamp(u_aiDarkStrength, 0.0, 1.0);

      if (lightW > 0.005) {
        vec3 preLight = base;
        vec3 lightOut = applySeniorAI(preLight, imgUV);
        if (u_portraitMode > 0.5) {
          lightOut = applyPortraitRetouch(lightOut, imgUV, fullUV);
        }
        base = mix(preLight, lightOut, lightW);
      }

      if (darkW > 0.005) {
        vec3 preDark = base;
        vec3 darkOut = applyDarkAI(preDark, imgUV, fullUV);
        if (lightW <= 0.005 && u_portraitMode > 0.5) {
          darkOut = applyPortraitRetouch(darkOut, imgUV, fullUV);
        }
        base = mix(preDark, darkOut, darkW);
      }

      // Blind Motion-Blur Deconvolution (Anti-Movimiento) + 3-Band Super-Nitidez
      float paintedMask = texture2D(u_sharpMask, fullUV).r;
      float regionMask = u_hasPaintMask > 0.5 ? paintedMask : 1.0;
      float deblurAmt = clamp(regionMask * u_deblurStrength, 0.0, 1.0);
      if (deblurAmt > 0.01) {
        base = applyMotionDeblur(base, orig, imgUV, deblurAmt);
      }
      float aiAny = max(lightW, darkW);
      float sharpAmt = clamp(u_aiAutoSharp * aiAny + regionMask * u_sharpStrength, 0.0, 1.25);
      if (sharpAmt > 0.01) {
        base = applySuperSharpen(base, orig, imgUV, sharpAmt);
      }

      // Spatial Editorial Masks (Vertical Sky/Foreground + 3D Subject Pop)
      if (u_skyDrama > 0.005 || u_foregroundAnchor > 0.005) {
        base = applySkyForegroundGradient(base, fullUV, clamp(u_skyDrama, 0.0, 1.0), clamp(u_foregroundAnchor, 0.0, 1.0));
      }
      if (u_subjectPop > 0.005) {
        base = applySubjectPop(base, orig, imgUV, fullUV, clamp(u_subjectPop, 0.0, 1.0));
      }

      // Dual-LUT Grading with independent manual opacity
      vec3 g1 = sampleLUT(u_lut, base);
      vec3 graded = mix(base, g1, clamp(u_intensity, 0.0, 1.0));

      if (u_hasSecondLut > 0.5 && u_intensity2 > 0.001) {
        vec3 g2 = sampleLUT(u_lut2, base);
        graded = mix(graded, g2, clamp(u_intensity2, 0.0, 1.0));
      }

      // BlueDot v13: local clarity on the graded image before pictorial effects.
      if (u_localClarity > 0.005) {
        graded = applyLocalClarity(graded, imgUV, clamp(u_localClarity, 0.0, 1.0));
      }

      // Pictorial Orton Glow, Creative Effects Suite & Directional Radial Light
      if (u_fxHdr > 0.005) {
        graded = applyHdrEffect(graded, imgUV, clamp(u_fxHdr, 0.0, 1.0));
      }
      if (u_fxFilm > 0.005) {
        graded = applyFilmModeFx(graded, clamp(u_fxFilm, 0.0, 1.0));
      }
      if (u_fxMotionBlur > 0.005) {
        graded = applyMotionBlurFx(graded, imgUV, fullUV, clamp(u_fxMotionBlur, 0.0, 1.0), u_fxMotionAngle);
      }
      if (u_fxGaussian > 0.005) {
        graded = applyGaussianBlurFx(graded, imgUV, clamp(u_fxGaussian, 0.0, 1.0));
      }
      if (u_fxDoubleExp > 0.005 && u_fusionMode < 0.5) {
        graded = applySingleDoubleExposure(graded, imgUV, clamp(u_fxDoubleExp, 0.0, 1.0));
      }
      if (u_fxGlow > 0.005) {
        graded = applyGlowFx(graded, imgUV, clamp(u_fxGlow, 0.0, 1.0));
      }
      if (u_fxDream > 0.005) {
        graded = applyDreamingFx(graded, imgUV, clamp(u_fxDream, 0.0, 1.0));
      }
      if (u_ortonGlow > 0.005) {
        graded = applyOrtonGlow(graded, imgUV, clamp(u_ortonGlow, 0.0, 1.0));
      }
      if (u_radialLight > 0.005) {
        graded = applyRadialLight(graded, fullUV, clamp(u_radialLight, 0.0, 1.0));
      }
      if (u_editorial.x > 0.5 && (u_editorial.x < 3.5 || u_editorial.x > 4.5) && u_editorial.y > 0.005) {
        graded = applyEditorialGrade(graded, orig, imgUV, fullUV);
      }
      if (u_eyeStrength > 0.005) graded = enhanceEyes(graded, orig, imgUV, fullUV);

      // Halation (primary + optional secondary blend + Film mode halation accent)
      float h1 = u_halation * clamp(u_intensity, 0.0, 1.0);
      float h2 = (u_hasSecondLut > 0.5) ? (u_halation2 * clamp(u_intensity2, 0.0, 1.0)) : 0.0;
      float hFilm = u_fxFilm * 0.28;
      if (h1 > 0.001 || h2 > 0.001 || hFilm > 0.005) {
        float totalH = h1 + h2 + hFilm;
        vec3 blendedTint = (u_halationTint * h1 + u_halationTint2 * h2 + vec3(1.0, 0.34, 0.08) * hFilm) / max(totalH, 0.001);
        vec3 halo = computeHalation(imgUV, blendedTint) * min(totalH, 0.95);
        graded = 1.0 - (1.0 - graded) * (1.0 - clamp(halo, 0.0, 0.88));
      }

      // Manual Color / Panchromatic B&W Control
      if (abs(u_colorSat - 1.0) > 0.005) {
        graded = applyColorControl(graded, u_colorSat);
      }

      // Hue-preserving highlight roll-off before film grain
      graded = applyHighlightProtection(graded, clamp(u_highlightRolloff, 0.0, 1.0));

      float activeWeight = max(clamp(u_intensity, 0.0, 1.0), (u_hasSecondLut > 0.5 ? clamp(u_intensity2, 0.0, 1.0) : 0.0));
      float effectiveGrain = u_fxGrain >= 0.0 ? (u_fxGrain * 0.085) : (u_grain * activeWeight);
      if (effectiveGrain > 0.001) {
        vec2 fullPx = fullUV * u_fullImageSize;
        float maxDim = max(u_fullImageSize.x, u_fullImageSize.y);
        vec2 filmCoord = (fullPx / maxDim) * 1650.0;

        float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
        float grainMask = smoothstep(0.02, 0.28, luma) * (1.0 - smoothstep(0.68, 0.98, luma));
        float nLuma = filmGrainNoise(filmCoord);
        float nWarm = filmGrainNoise(filmCoord + vec2(37.2, 91.7));
        vec3 grainVec = vec3(
          nLuma * 0.85 + nWarm * 0.15,
          nLuma,
          nLuma * 0.85 - nWarm * 0.15
        );
        graded = clamp(graded + grainVec * (effectiveGrain * (0.35 + 0.85 * grainMask)), 0.0, 1.0);
      }

      if (u_showMaskTint > 0.01 && paintedMask > 0.01) {
        graded = mix(graded, vec3(0.92, 0.74, 0.42), paintedMask * u_showMaskTint * 0.48);
      }

      // Manual tone: exposición/contraste, sombras/altas luces, WB, HSL
      // selectivo, curvas (punto negro/blanco/gamma) y espejo horizontal
      bool manualToneActive =
        abs(u_exposure) > 0.001 || abs(u_contrast - 1.0) > 0.001 ||
        u_shadowLift > 0.001 || u_highlightRecover > 0.001 ||
        abs(u_warmth) > 0.001 || abs(u_tint) > 0.001 ||
        abs(u_satWarm - 1.0) > 0.001 || abs(u_satCool - 1.0) > 0.001 ||
        abs(u_toneBlack) > 0.0005 || abs(u_toneWhite - 1.0) > 0.001 ||
        abs(u_toneGamma - 1.0) > 0.001;
      if (manualToneActive) {
        graded = applyManualTone(graded);
      }

      gl_FragColor = vec4(graded, 1.0);
    }
  `;

  function createProgram(gl, vsSrc, fsSrc) {
    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error('Shader compile error: ' + err);
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const err = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error('Program link error: ' + err);
    }
    return prog;
  }

  function createGLPipeline(canvas, lutDataMap, preserveDrawingBuffer) {
    const opts = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: !!preserveDrawingBuffer,
      powerPreference: 'high-performance'
    };
    const gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
    if (!gl) {
      throw new Error('WebGL no está disponible en este dispositivo.');
    }

    const program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {
      image: gl.getUniformLocation(program, 'u_image'),
      lut: gl.getUniformLocation(program, 'u_lut'),
      lut2: gl.getUniformLocation(program, 'u_lut2'),
      intensity: gl.getUniformLocation(program, 'u_intensity'),
      hasSecondLut: gl.getUniformLocation(program, 'u_hasSecondLut'),
      intensity2: gl.getUniformLocation(program, 'u_intensity2'),
      compareOriginal: gl.getUniformLocation(program, 'u_compareOriginal'),
      grain: gl.getUniformLocation(program, 'u_grain'),
      halation: gl.getUniformLocation(program, 'u_halation'),
      halationTint: gl.getUniformLocation(program, 'u_halationTint'),
      halation2: gl.getUniformLocation(program, 'u_halation2'),
      halationTint2: gl.getUniformLocation(program, 'u_halationTint2'),
      fullImageSize: gl.getUniformLocation(program, 'u_fullImageSize'),
      tileSize: gl.getUniformLocation(program, 'u_tileSize'),
      uvCenter: gl.getUniformLocation(program, 'u_uvCenter'),
      uvAxisX: gl.getUniformLocation(program, 'u_uvAxisX'),
      uvAxisY: gl.getUniformLocation(program, 'u_uvAxisY'),
      fullUvCenter: gl.getUniformLocation(program, 'u_fullUvCenter'),
      fullUvAxisX: gl.getUniformLocation(program, 'u_fullUvAxisX'),
      fullUvAxisY: gl.getUniformLocation(program, 'u_fullUvAxisY'),
      aiExposure: gl.getUniformLocation(program, 'u_aiExposure'),
      aiShadowLift: gl.getUniformLocation(program, 'u_aiShadowLift'),
      aiHighlightRec: gl.getUniformLocation(program, 'u_aiHighlightRec'),
      aiBlackPoint: gl.getUniformLocation(program, 'u_aiBlackPoint'),
      aiLocalContrast: gl.getUniformLocation(program, 'u_aiLocalContrast'),
      aiWbGain: gl.getUniformLocation(program, 'u_aiWbGain'),
      darkExposure: gl.getUniformLocation(program, 'u_darkExposure'),
      darkCrush: gl.getUniformLocation(program, 'u_darkCrush'),
      darkHighlightPop: gl.getUniformLocation(program, 'u_darkHighlightPop'),
      darkLocalContrast: gl.getUniformLocation(program, 'u_darkLocalContrast'),
      darkVignette: gl.getUniformLocation(program, 'u_darkVignette'),
      portraitMode: gl.getUniformLocation(program, 'u_portraitMode'),
      faceRect: gl.getUniformLocation(program, 'u_faceRect'),
      eyeLeft: gl.getUniformLocation(program, 'u_eyeLeft'),
      eyeRight: gl.getUniformLocation(program, 'u_eyeRight'),
      mouthRect: gl.getUniformLocation(program, 'u_mouthRect'),
      sharpMask: gl.getUniformLocation(program, 'u_sharpMask'),
      sharpStrength: gl.getUniformLocation(program, 'u_sharpStrength'),
      deblurStrength: gl.getUniformLocation(program, 'u_deblurStrength'),
      motionDir: gl.getUniformLocation(program, 'u_motionDir'),
      motionCoherence: gl.getUniformLocation(program, 'u_motionCoherence'),
      hasPaintMask: gl.getUniformLocation(program, 'u_hasPaintMask'),
      aiAutoSharp: gl.getUniformLocation(program, 'u_aiAutoSharp'),
      aiDenoise: gl.getUniformLocation(program, 'u_aiDenoise'),
      showMaskTint: gl.getUniformLocation(program, 'u_showMaskTint'),
      image2: gl.getUniformLocation(program, 'u_image2'),
      fusionMode: gl.getUniformLocation(program, 'u_fusionMode'),
      editorialMask: gl.getUniformLocation(program, 'u_editorialMask'),
      subjectLighting: gl.getUniformLocation(program, 'u_subjectLighting'),
      eyeEditLeft: gl.getUniformLocation(program, 'u_eyeEditLeft'),
      eyeEditRight: gl.getUniformLocation(program, 'u_eyeEditRight'),
      eyeStrength: gl.getUniformLocation(program, 'u_eyeStrength'),
      editorial: gl.getUniformLocation(program, 'u_editorial'),
      fusionAmount: gl.getUniformLocation(program, 'u_fusionAmount'),
      aiLightStrength: gl.getUniformLocation(program, 'u_aiLightStrength'),
      aiDarkStrength: gl.getUniformLocation(program, 'u_aiDarkStrength'),
      colorSat: gl.getUniformLocation(program, 'u_colorSat'),
      subjectPop: gl.getUniformLocation(program, 'u_subjectPop'),
      subjectCenter: gl.getUniformLocation(program, 'u_subjectCenter'),
      skyDrama: gl.getUniformLocation(program, 'u_skyDrama'),
      foregroundAnchor: gl.getUniformLocation(program, 'u_foregroundAnchor'),
      ortonGlow: gl.getUniformLocation(program, 'u_ortonGlow'),
      radialLight: gl.getUniformLocation(program, 'u_radialLight'),
      fxGlow: gl.getUniformLocation(program, 'u_fxGlow'),
      fxMotionBlur: gl.getUniformLocation(program, 'u_fxMotionBlur'),
      fxMotionAngle: gl.getUniformLocation(program, 'u_fxMotionAngle'),
      fxHdr: gl.getUniformLocation(program, 'u_fxHdr'),
      fxFilm: gl.getUniformLocation(program, 'u_fxFilm'),
      fxGrain: gl.getUniformLocation(program, 'u_fxGrain'),
      fxDream: gl.getUniformLocation(program, 'u_fxDream'),
      fxGaussian: gl.getUniformLocation(program, 'u_fxGaussian'),
      fxDoubleExp: gl.getUniformLocation(program, 'u_fxDoubleExp'),
      localClarity: gl.getUniformLocation(program, 'u_localClarity'),
      highlightRolloff: gl.getUniformLocation(program, 'u_highlightRolloff'),
      exposure: gl.getUniformLocation(program, 'u_exposure'),
      contrast: gl.getUniformLocation(program, 'u_contrast'),
      shadowLift: gl.getUniformLocation(program, 'u_shadowLift'),
      highlightRecover: gl.getUniformLocation(program, 'u_highlightRecover'),
      warmth: gl.getUniformLocation(program, 'u_warmth'),
      tint: gl.getUniformLocation(program, 'u_tint'),
      satWarm: gl.getUniformLocation(program, 'u_satWarm'),
      satCool: gl.getUniformLocation(program, 'u_satCool'),
      toneBlack: gl.getUniformLocation(program, 'u_toneBlack'),
      toneWhite: gl.getUniformLocation(program, 'u_toneWhite'),
      toneGamma: gl.getUniformLocation(program, 'u_toneGamma'),
      flipH: gl.getUniformLocation(program, 'u_flipH')
    };

    gl.uniform1i(uniforms.image, 0);
    gl.uniform1i(uniforms.lut, 1);
    gl.uniform1i(uniforms.lut2, 2);
    gl.uniform1i(uniforms.sharpMask, 3);
    gl.uniform1i(uniforms.image2, 4);
    gl.uniform1i(uniforms.editorialMask, 5);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const lutTextures = {};
    for (const [id, lutData] of Object.entries(lutDataMap)) {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        ATLAS_DIM,
        ATLAS_DIM,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        lutData
      );
      lutTextures[id] = tex;
    }

    const imageTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, imageTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const maskTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, maskTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

    const image2Texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, image2Texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

    const editorialTexture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, editorialTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([0]));

    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;

    return {
      gl,
      program,
      posBuffer,
      uniforms,
      lutTextures,
      imageTexture,
      maskTexture,
      image2Texture,
      editorialTexture,
      maxTextureSize
    };
  }

  function resolveAIStrengths(optsOrMode, legacyStrength) {
    if (typeof optsOrMode === 'object' && optsOrMode !== null && !Array.isArray(optsOrMode)) {
      const opts = optsOrMode;
      if (typeof opts.aiLightStrength === 'number' || typeof opts.aiDarkStrength === 'number') {
        return {
          light: clamp(typeof opts.aiLightStrength === 'number' ? opts.aiLightStrength : 0.0, 0.0, 1.0),
          dark: clamp(typeof opts.aiDarkStrength === 'number' ? opts.aiDarkStrength : 0.0, 0.0, 1.0)
        };
      }
      const mode = opts.aiMode || (opts.aiEnabled === false ? 'off' : 'light');
      const str = typeof opts.aiStrength === 'number' ? clamp(opts.aiStrength, 0.0, 1.0) : 1.0;
      if (mode === 'dark') return { light: 0.0, dark: str };
      if (mode === 'light' || mode === true) return { light: str, dark: 0.0 };
      return { light: 0.0, dark: 0.0 };
    }
    if (typeof optsOrMode === 'number') {
      return {
        light: clamp(optsOrMode, 0.0, 1.0),
        dark: clamp(typeof legacyStrength === 'number' ? legacyStrength : 0.0, 0.0, 1.0)
      };
    }
    const str = typeof legacyStrength === 'number' ? clamp(legacyStrength, 0.0, 1.0) : 1.0;
    if (optsOrMode === 'dark') return { light: 0.0, dark: str };
    if (optsOrMode === 'light' || optsOrMode === true || optsOrMode === undefined) return { light: str, dark: 0.0 };
    return { light: 0.0, dark: 0.0 };
  }

  function applyAIUniforms(pipe, preset, aiProfile, aiLightStrength, aiDarkStrength) {
    const gl = pipe.gl;
    const u = pipe.uniforms;
    const { light, dark } = resolveAIStrengths(aiLightStrength, aiDarkStrength);

    gl.uniform1f(u.aiLightStrength, aiProfile ? light : 0.0);
    gl.uniform1f(u.aiDarkStrength, aiProfile ? dark : 0.0);

    if (!aiProfile || (light <= 0.005 && dark <= 0.005)) {
      gl.uniform1f(u.aiExposure, 0.0);
      gl.uniform1f(u.aiShadowLift, 0.0);
      gl.uniform1f(u.aiHighlightRec, 0.0);
      gl.uniform1f(u.aiBlackPoint, 0.0);
      gl.uniform1f(u.aiLocalContrast, 0.0);
      gl.uniform3f(u.aiWbGain, 1.0, 1.0, 1.0);
      gl.uniform1f(u.darkExposure, 0.0);
      gl.uniform1f(u.darkCrush, 0.0);
      gl.uniform1f(u.darkHighlightPop, 0.0);
      gl.uniform1f(u.darkLocalContrast, 0.0);
      gl.uniform1f(u.darkVignette, 0.0);
      gl.uniform1f(u.portraitMode, 0.0);
      gl.uniform4f(u.faceRect, 0.5, 0.5, 0.2, 0.2);
      gl.uniform2f(u.eyeLeft, 0.45, 0.45);
      gl.uniform2f(u.eyeRight, 0.55, 0.45);
      gl.uniform4f(u.mouthRect, 0.5, 0.6, 0.08, 0.04);
      return;
    }

    const synergy = preset && typeof preset.shadowSynergy === 'number' ? preset.shadowSynergy : 1.0;
    const effectiveLift = clamp(aiProfile.shadowLift * synergy, 0.0, 1.05);
    gl.uniform1f(u.aiExposure, aiProfile.exposure);
    gl.uniform1f(u.aiShadowLift, effectiveLift);
    gl.uniform1f(u.aiHighlightRec, aiProfile.highlightRec);
    gl.uniform1f(u.aiBlackPoint, aiProfile.blackPoint);
    gl.uniform1f(u.aiLocalContrast, aiProfile.localContrast);
    gl.uniform3f(u.aiWbGain, aiProfile.wbGain[0], aiProfile.wbGain[1], aiProfile.wbGain[2]);

    const dp = aiProfile.darkProfile;
    if (dp) {
      gl.uniform1f(u.darkExposure, dp.exposure);
      gl.uniform1f(u.darkCrush, dp.crush);
      gl.uniform1f(u.darkHighlightPop, dp.highlightPop);
      gl.uniform1f(u.darkLocalContrast, dp.localContrast);
      gl.uniform1f(u.darkVignette, dp.vignette);
    } else {
      gl.uniform1f(u.darkExposure, 0.0);
      gl.uniform1f(u.darkCrush, 0.0);
      gl.uniform1f(u.darkHighlightPop, 0.0);
      gl.uniform1f(u.darkLocalContrast, 0.0);
      gl.uniform1f(u.darkVignette, 0.0);
    }

    const pMode = aiProfile.portraitMode || 0;
    gl.uniform1f(u.portraitMode, pMode);
    if (pMode > 0 && aiProfile.faceRect) {
      gl.uniform4f(u.faceRect, aiProfile.faceRect[0], aiProfile.faceRect[1], aiProfile.faceRect[2], aiProfile.faceRect[3]);
      gl.uniform2f(u.eyeLeft, aiProfile.eyeLeft[0], aiProfile.eyeLeft[1]);
      gl.uniform2f(u.eyeRight, aiProfile.eyeRight[0], aiProfile.eyeRight[1]);
      gl.uniform4f(u.mouthRect, aiProfile.mouthRect[0], aiProfile.mouthRect[1], aiProfile.mouthRect[2], aiProfile.mouthRect[3]);
    } else {
      gl.uniform4f(u.faceRect, 0.5, 0.5, 0.2, 0.2);
      gl.uniform2f(u.eyeLeft, 0.45, 0.45);
      gl.uniform2f(u.eyeRight, 0.55, 0.45);
      gl.uniform4f(u.mouthRect, 0.5, 0.6, 0.08, 0.04);
    }
  }

  // BlueDot v13 look resolver: per-stock clarity + highlight shoulder, boosted
  // automatically when IA Luz/Dark is actually active, overridable via options.
  function resolveV13Look(preset, preset2, intensity2, opts, aiProfile, aiLightStrength, aiDarkStrength) {
    const base = (preset && V13_LOOKS[preset.id]) || { clarity: 0.30, rolloff: 0.65 };
    let clarity = base.clarity;
    let rolloff = base.rolloff;

    if (preset2) {
      const second = V13_LOOKS[preset2.id];
      if (second) {
        const mixWeight = clamp(typeof intensity2 === 'number' ? intensity2 : 0.0, 0.0, 1.0) * 0.5;
        clarity = clarity * (1.0 - mixWeight) + second.clarity * mixWeight;
        rolloff = rolloff * (1.0 - mixWeight) + second.rolloff * mixWeight;
      }
    }

    const aiWeight = Math.max(
      clamp(typeof aiLightStrength === 'number' ? aiLightStrength : 0.0, 0.0, 1.0),
      clamp(typeof aiDarkStrength === 'number' ? aiDarkStrength : 0.0, 0.0, 1.0)
    );
    if (aiProfile && aiWeight > 0.005) {
      clarity += 0.06 * aiWeight;
      const hi = clamp((aiProfile.highlightRec || 0.0) / 0.65, 0.0, 1.0);
      rolloff += 0.10 * aiWeight * hi;
    }

    if (opts) {
      if (typeof opts.localClarity === 'number') clarity = opts.localClarity;
      if (typeof opts.highlightRolloff === 'number') rolloff = opts.highlightRolloff;
    }

    return {
      clarity: clamp(clarity, 0.0, 1.0),
      rolloff: clamp(rolloff, 0.0, 1.0)
    };
  }

  function applyManualToneUniforms(pipe, opts) {
    const t = opts || {};
    const gl = pipe.gl;
    const u = pipe.uniforms;
    gl.uniform1f(u.exposure, typeof t.exposure === 'number' ? t.exposure : 0.0);
    gl.uniform1f(u.contrast, typeof t.contrast === 'number' ? t.contrast : 1.0);
    gl.uniform1f(u.shadowLift, typeof t.shadowLift === 'number' ? t.shadowLift : 0.0);
    gl.uniform1f(u.highlightRecover, typeof t.highlightRecover === 'number' ? t.highlightRecover : 0.0);
    gl.uniform1f(u.warmth, typeof t.warmth === 'number' ? t.warmth : 0.0);
    gl.uniform1f(u.tint, typeof t.tint === 'number' ? t.tint : 0.0);
    gl.uniform1f(u.satWarm, typeof t.satWarm === 'number' ? t.satWarm : 1.0);
    gl.uniform1f(u.satCool, typeof t.satCool === 'number' ? t.satCool : 1.0);
    gl.uniform1f(u.toneBlack, typeof t.toneBlack === 'number' ? t.toneBlack : 0.0);
    gl.uniform1f(u.toneWhite, typeof t.toneWhite === 'number' ? t.toneWhite : 1.0);
    gl.uniform1f(u.toneGamma, typeof t.toneGamma === 'number' ? t.toneGamma : 1.0);
    gl.uniform1f(u.flipH, t.flipH ? 1.0 : 0.0);
  }

  function applyLookUniforms(pipe, preset, preset2, intensity2, opts, aiProfile, aiLightStrength, aiDarkStrength) {
    const look = resolveV13Look(preset, preset2, intensity2, opts, aiProfile, aiLightStrength, aiDarkStrength);
    pipe.gl.uniform1f(pipe.uniforms.localClarity, look.clarity);
    pipe.gl.uniform1f(pipe.uniforms.highlightRolloff, look.rolloff);
    applyManualToneUniforms(pipe, opts);
    return look;
  }

  function buildEditorialMask(rgba, width, height, subject) {
    const scale = Math.min(1, 192 / Math.max(width, height));
    const w = Math.max(8, Math.round(width * scale));
    const h = Math.max(8, Math.round(height * scale));
    const size = w * h;
    const image = new Uint8Array(size * 3);
    const foreground = new Float32Array(size).fill(Infinity);
    const background = new Float32Array(size).fill(Infinity);
    const edgeX = new Float32Array(size);
    const edgeY = new Float32Array(size);
    const face = subject.portraitMode > 0;
    const cx = clamp(subject.subjectX, 0.01, 0.99);
    const cy = clamp(subject.subjectY + (face ? 0.08 : 0), 0.01, 0.99);
    const rx = clamp(subject.subjectWidth / 2 || (face ? subject.faceRect[2] * 0.99 : 0.24), 0.04, 0.46);
    const ry = clamp(subject.subjectHeight / 2 || (face ? subject.faceRect[3] * 1.3 : 0.34), 0.05, 0.46);
    let leftLight = 0;
    let rightLight = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const v = (y + 0.5) / h;
        const i = y * w + x;
        const src = (Math.floor(v * height) * width + Math.floor(u * width)) * 4;
        image[i * 3] = rgba[src];
        image[i * 3 + 1] = rgba[src + 1];
        image[i * 3 + 2] = rgba[src + 2];
        const distance = Math.hypot((u - cx) / rx, (v - cy) / ry);
        if (distance < (subject.narrowSeed ? 0.13 : 0.27)) foreground[i] = 0;
        if (distance > 1.28) background[i] = 0;
        if (v < 0.33) {
          const light = 0.2126 * rgba[src] + 0.7152 * rgba[src + 1] + 0.0722 * rgba[src + 2];
          if (u < 0.36) leftLight += light;
          if (u > 0.64) rightLight += light;
        }
      }
    }

    foreground[Math.floor(cy * h) * w + Math.floor(cx * w)] = 0;

    // Let seeds spread through similar colors while preserving strong boundaries.
    function edgeCost(i, neighbor) {
      const a = i * 3;
      const b = neighbor * 3;
      const difference = Math.abs(image[a] - image[b]) + Math.abs(image[a + 1] - image[b + 1]) +
        Math.abs(image[a + 2] - image[b + 2]);
      return 1 + difference * 0.085 + difference * difference * 0.0012;
    }
    for (let i = 0; i < size; i++) {
      if (i % w > 0) edgeX[i] = edgeCost(i, i - 1);
      if (i >= w) edgeY[i] = edgeCost(i, i - w);
    }
    function relax(i, neighbor, step) {
      foreground[i] = Math.min(foreground[i], foreground[neighbor] + step);
      background[i] = Math.min(background[i], background[neighbor] + step);
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (x > 0) relax(i, i - 1, edgeX[i]);
          if (y > 0) relax(i, i - w, edgeY[i]);
        }
      }
      for (let y = h - 1; y >= 0; y--) {
        for (let x = w - 1; x >= 0; x--) {
          const i = y * w + x;
          if (x < w - 1) relax(i, i + 1, edgeX[i + 1]);
          if (y < h - 1) relax(i, i + w, edgeY[i + w]);
        }
      }
    }

    const pixels = new Uint8Array(size);
    const sample = new Uint8Array(size * 4);
    let subjectLuma = 0, subjectBright = 0, weight = 0;
    for (let i = 0; i < size; i++) {
      const similarity = background[i] / Math.max(1, foreground[i] + background[i]);
      const t = clamp((similarity - 0.33) / 0.37, 0, 1);
      pixels[i] = Math.round(t * t * (3 - 2 * t) * 255);
      for (let c = 0; c < 3; c++) sample[i * 4 + c] = image[i * 3 + c];
      sample[i * 4 + 3] = 255;
      const lum = (0.2126 * image[i * 3] + 0.7152 * image[i * 3 + 1] + 0.0722 * image[i * 3 + 2]) / 255;
      const core = (pixels[i] / 255) ** 2;
      subjectLuma += lum * core;
      subjectBright += core * clamp((lum - 0.68) * 4, 0, 1);
      weight += core;
    }
    const average = subjectLuma / Math.max(weight, 0.001);
    return { width: w, height: h, pixels, sample, lightSide: rightLight > leftLight * 1.03 ? 1 : 0,
      lift: clamp((0.52 - average) * 0.9, 0, 0.37),
      recovery: clamp(subjectBright / Math.max(weight, 0.001) * 0.24, 0, 0.15) };
  }

  function refineSubjectFromVision(profile, vision) {
    const mask = profile.editorialMask;
    if (vision.hasSubject && mask?.sample && Number.isFinite(vision.focusX) && Number.isFinite(vision.focusY)) {
      profile.visionMask = buildEditorialMask(mask.sample, mask.width, mask.height, {
        subjectX: vision.focusX, subjectY: vision.focusY,
        subjectWidth: vision.subjectWidth, subjectHeight: vision.subjectHeight
      });
    }
    if (Array.isArray(vision.eyes)) profile.visionEyes = vision.eyes.slice(0, 2)
      .filter(e => e && [e.x, e.y, e.width, e.height].every(Number.isFinite)
        && e.x >= 0 && e.x <= 1 && e.y >= 0 && e.y <= 1 && e.width > 0 && e.height > 0)
      .map(e => [e.x, e.y, clamp(e.width * 0.60, 0.003, 0.085), clamp(e.height * 0.68, 0.003, 0.085)]);
  }

  const wildlifeMasks = new WeakMap();
  const defaultWildlifeSubjects = new WeakMap();

  function chooseWildlifeSubject(profile, view, point = null) {
    const { width, height, sample } = profile.editorialMask;
    const { left = 0, top = 0, right = 1, bottom = 1 } = view || {};
    const spanX = right - left, spanY = bottom - top;
    const pixel = (u, v) => (Math.min(height - 1, Math.max(0, Math.floor(v * height))) * width +
      Math.min(width - 1, Math.max(0, Math.floor(u * width)))) * 4;
    const delta = (a, b) => (Math.abs(sample[a] - sample[b]) + Math.abs(sample[a + 1] - sample[b + 1]) +
      Math.abs(sample[a + 2] - sample[b + 2])) / 765;
    const edge = [];
    for (let i = 0; i <= 8; i++) {
      const f = i / 8;
      edge.push(pixel(left + f * spanX, top), pixel(left + f * spanX, bottom),
        pixel(left, top + f * spanY), pixel(right, top + f * spanY));
    }
    const stepX = 3 / width, stepY = 3 / height;
    let subjectX = point?.x ?? (left + right) / 2;
    let subjectY = point?.y ?? (top + bottom) / 2;
    if (!point) {
      let highest = -1;
      for (let j = 1; j <= 13; j++) {
        for (let i = 1; i <= 13; i++) {
          const x = left + spanX * i / 14, y = top + spanY * j / 14;
          const p = pixel(x, y);
          let distinct = 1;
          for (const border of edge) distinct = Math.min(distinct, delta(p, border));
          const texture = (delta(pixel(x - stepX, y), pixel(x + stepX, y)) +
            delta(pixel(x, y - stepY), pixel(x, y + stepY))) * 0.5;
          // Favor texture separated from perimeter colors, but avoid seeding across a sharp edge.
          const centerBias = 1 - 0.85 * Math.hypot(i / 14 - 0.5, j / 14 - 0.5);
          const score = (distinct + Math.min(texture, 0.12) * 0.28) * centerBias
            - Math.max(0, texture - 0.16) * 0.3;
          if (score > highest) {
            highest = score;
            subjectX = x;
            subjectY = y;
          }
        }
      }
    }
    return { subjectX, subjectY,
      subjectWidth: clamp(spanX * 0.59, 0.08, 0.72),
      subjectHeight: clamp(spanY * 0.71, 0.10, 0.85), narrowSeed: true };
  }

  function maskForWildlifeSelection(profile, selection) {
    let cached = wildlifeMasks.get(selection);
    if (cached?.profile === profile) return cached.mask;
    const { sample, width, height } = profile.editorialMask;
    const mask = buildEditorialMask(sample, width, height, selection);
    wildlifeMasks.set(selection, { profile, mask });
    return mask;
  }

  function detectedWildlifeEyes(profile, mask, useVision) {
    const regions = useVision ? profile.visionEyes : profile.portraitMode === 2
      ? [profile.eyeLeft, profile.eyeRight].map(([x, y]) =>
        [x, y, profile.faceRect[2] * 0.18, profile.faceRect[3] * 0.13]) : null;
    return (regions || []).filter(([x, y]) => {
      const ix = Math.min(mask.width - 1, Math.floor(x * mask.width));
      const iy = Math.min(mask.height - 1, Math.floor(y * mask.height));
      return mask.pixels[iy * mask.width + ix] > 170;
    });
  }

  function applyEditorialUniforms(pipe, opts) {
    const p = opts.aiProfile;
    const mode = opts.editorialMode || 0;
    const wildlife = mode === 5;
    const useVision = !!((opts.useVisionMask || opts.sceneEdit?.useVisionMask) && p?.visionMask);
    let selection = wildlife ? opts.wildlifeSubject || opts.sceneEdit?.subjectSelection : null;
    if (wildlife && !selection && !useVision && p?.editorialMask?.sample && p.genre !== 'wildlife') {
      selection = defaultWildlifeSubjects.get(p);
      if (!selection) {
        selection = chooseWildlifeSubject(p);
        defaultWildlifeSubjects.set(p, selection);
      }
    }
    const mask = p?.editorialMask && selection ? maskForWildlifeSelection(p, selection)
      : (useVision ? p.visionMask : p?.editorialMask);
    const gl = pipe.gl;
    const maskedPop = !!mask && !!opts.sceneEdit && opts.subjectPop > 0.005;
    const autoDenoise = p?.autoDenoise || 0;
    const editedDenoise = Number.isFinite(opts.denoise) && Math.abs(opts.denoise - autoDenoise) > 0.006;
    const wildlifeDenoise = editedDenoise ? opts.denoise : Math.min(0.65, autoDenoise * 1.20);
    gl.uniform4f(pipe.uniforms.subjectLighting, mask && (maskedPop || mode === 1 || wildlife) ? mask.lift : -1,
      mask?.recovery || 0, p?.noiseScore || 0, clamp(wildlifeDenoise, 0, 1));
    const automaticEyes = wildlife && !opts.eyeRegions && mask;
    const eyes = opts.eyeRegions || (automaticEyes ? detectedWildlifeEyes(p, mask, useVision) : []);
    const eyeStrength = automaticEyes ? (opts.editorialStrength || 0) * 0.38 : opts.eyeStrength || 0;
    gl.uniform4fv(pipe.uniforms.eyeEditLeft, eyes[0] || [0, 0, 0, 0]);
    gl.uniform4fv(pipe.uniforms.eyeEditRight, eyes[1] || [0, 0, 0, 0]);
    gl.uniform1f(pipe.uniforms.eyeStrength, eyes.length ? clamp(eyeStrength, 0, 1) : 0);
    gl.uniform4f(pipe.uniforms.editorial, mask ? mode : 0, clamp(opts.editorialStrength || 0, 0, 1),
      mask ? mask.lightSide : 0, opts.fxMotionAngle || 0);
    if (!mask || (!mode && !maskedPop) || pipe.lastEditorialMask === mask) return;
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, pipe.editorialTexture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, mask.width, mask.height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, mask.pixels);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    pipe.lastEditorialMask = mask;
  }

  // ---------- 5-Genre Computer Vision Classifier & Creative Recipe Advisor ----------

  function detectGenreAndFeatures(imgData, lumaBuf, aw, ah, stats) {
    const G = 32;
    const cellSkin = new Float32Array(G * G);
    const cellEdge = new Float32Array(G * G);
    const cellCount = new Uint16Array(G * G);
    const edgeMap = new Float32Array(aw * ah);

    let upperLumaSum = 0.0, upperEdgeSum = 0.0, upperSkyPix = 0, upperPix = 0;
    let lowerLumaSum = 0.0, lowerNaturePix = 0, lowerPix = 0;
    let vividPix = 0;
    let edgeHorizSum = 0.0, edgeVertSum = 0.0;
    const total = aw * ah;

    for (let y = 1; y < ah - 1; y++) {
      const gyCell = Math.min(G - 1, (y * G / ah) | 0);
      const ny = y / ah;
      for (let x = 1; x < aw - 1; x++) {
        const idx = y * aw + x;
        const p = idx * 4;
        const r = imgData[p] / 255.0;
        const g = imgData[p + 1] / 255.0;
        const b = imgData[p + 2] / 255.0;
        const lum = lumaBuf[idx];

        const gx = Math.abs(lumaBuf[idx + 1] - lumaBuf[idx - 1]);
        const gy = Math.abs(lumaBuf[idx + aw] - lumaBuf[idx - aw]);
        const edge = gx + gy;
        edgeMap[idx] = edge;
        edgeVertSum += gx;
        edgeHorizSum += gy;

        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        const sat = maxC > 0.04 ? (maxC - minC) / maxC : 0.0;

        if (sat > 0.44 && lum > 0.16 && lum < 0.88) {
          vividPix++;
        }

        // Upper sky / horizon cues
        if (ny < 0.42) {
          upperPix++;
          upperLumaSum += lum;
          upperEdgeSum += edge;
          const isSkyCol =
            (b > r * 1.04 && lum > 0.24) || // blue/cyan sky
            (lum > 0.55 && sat < 0.22) ||   // overcast sky
            (r > b * 1.15 && lum > 0.38 && sat > 0.25); // golden sunset sky
          if (isSkyCol && edge < 0.09) upperSkyPix++;
        } else if (ny > 0.50) {
          lowerPix++;
          lowerLumaSum += lum;
          const isNatureCol = (g >= r * 0.96 && g >= b * 0.98) || (b > r * 1.05 && lum < 0.65);
          if (isNatureCol) lowerNaturePix++;
        }

        const cb = 0.5 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 0.5 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const isSkin =
          cb >= 0.30 && cb <= 0.515 &&
          cr >= 0.515 && cr <= 0.695 &&
          r > g * 1.03 &&
          r > b * 1.10 &&
          lum >= 0.07 && lum <= 0.94;

        const ci = gyCell * G + Math.min(G - 1, (x * G / aw) | 0);
        cellCount[ci]++;
        cellEdge[ci] += edge;
        if (isSkin) cellSkin[ci] += 1.0;
      }
    }

    for (let i = 0; i < G * G; i++) {
      const cnt = cellCount[i] || 1;
      cellSkin[i] /= cnt;
      cellEdge[i] /= cnt;
    }

    // 1. Analyze Skin Clusters (distinguish true close-up Portrait vs. small pedestrians in Street photos!)
    const visited = new Uint8Array(G * G);
    let bestFace = null;
    let bestFaceScore = 0.0;
    let bestFaceArea = 0.0;

    for (let sy = 0; sy < G; sy++) {
      for (let sx = 0; sx < G; sx++) {
        const start = sy * G + sx;
        if (visited[start] || cellSkin[start] < 0.36) continue;

        const queue = [start];
        visited[start] = 1;
        let qHead = 0;
        let minGX = sx, maxGX = sx, minGY = sy, maxGY = sy;
        let areaCells = 0;
        let sumEdge = 0.0;
        let sumSkin = 0.0;

        while (qHead < queue.length) {
          const cur = queue[qHead++];
          const cx = cur % G;
          const cy = (cur / G) | 0;
          areaCells++;
          sumEdge += cellEdge[cur];
          sumSkin += cellSkin[cur];
          if (cx < minGX) minGX = cx;
          if (cx > maxGX) maxGX = cx;
          if (cy < minGY) minGY = cy;
          if (cy > maxGY) maxGY = cy;

          const neighbors = [
            cx > 0 ? cur - 1 : -1,
            cx + 1 < G ? cur + 1 : -1,
            cy > 0 ? cur - G : -1,
            cy + 1 < G ? cur + G : -1
          ];
          for (let k = 0; k < 4; k++) {
            const nb = neighbors[k];
            if (nb >= 0 && !visited[nb] && cellSkin[nb] >= 0.30) {
              visited[nb] = 1;
              queue.push(nb);
            }
          }
        }

        const areaFrac = areaCells / (G * G);
        if (areaFrac < 0.010 || areaFrac > 0.65) continue;

        const avgEdge = sumEdge / areaCells;
        if (avgEdge < 0.036) continue;

        const boxW = (maxGX - minGX + 1) / G;
        const boxH = (maxGY - minGY + 1) / G;
        const aspect = boxW / Math.max(0.03, boxH);
        if (aspect < 0.40 || aspect > 2.2) continue;

        const centerX = ((minGX + maxGX + 1) * 0.5) / G;
        const centerY = ((minGY + maxGY + 1) * 0.5) / G;
        const centerDist = Math.hypot(centerX - 0.5, centerY - 0.45);
        const centerBias = 1.0 - Math.min(0.65, centerDist * 0.9);
        const score = areaFrac * (0.4 + avgEdge * 6.0) * (sumSkin / areaCells) * centerBias;

        if (score > bestFaceScore) {
          bestFaceScore = score;
          bestFaceArea = areaFrac;
          bestFace = {
            x0: minGX / G,
            y0: minGY / G,
            x1: (maxGX + 1) / G,
            y1: (maxGY + 1) / G,
            cx: centerX,
            cy: centerY,
            w: boxW,
            h: boxH
          };
        }
      }
    }

    // Strict close-up / medium-shot Portrait check (>= 6.5% skin face area & well-structured features)
    // Smaller figures (< 6.5%) are treated as candid people in Street / Sport photos!
    if (bestFace && bestFaceArea >= 0.065 && bestFaceScore > 0.022) {
      const px0 = clamp((bestFace.x0 * aw) | 0, 2, aw - 3);
      const px1 = clamp((bestFace.x1 * aw) | 0, px0 + 4, aw - 2);
      const py0 = clamp((bestFace.y0 * ah) | 0, 2, ah - 3);
      const py1 = clamp((bestFace.y1 * ah) | 0, py0 + 4, ah - 2);
      const pw = px1 - px0;
      const ph = py1 - py0;

      const eyeYStart = py0 + Math.round(ph * 0.20);
      const eyeYEnd = py0 + Math.round(ph * 0.54);
      const midX = px0 + Math.round(pw * 0.50);

      function findDarkFeature(xs, xe, ys, ye, defX, defY) {
        let bestS = -1.0;
        let bx = defX;
        let by = defY;
        for (let y = ys; y < ye; y++) {
          for (let x = xs; x < xe; x++) {
            const idx = y * aw + x;
            const val = (1.0 - lumaBuf[idx]) * 0.55 + edgeMap[idx] * 2.2;
            if (val > bestS) {
              bestS = val;
              bx = x / aw;
              by = y / ah;
            }
          }
        }
        return [bx, by];
      }

      const eyeL = findDarkFeature(
        px0 + Math.round(pw * 0.14), midX - Math.max(1, Math.round(pw * 0.04)),
        eyeYStart, eyeYEnd,
        bestFace.cx - bestFace.w * 0.20,
        bestFace.y0 + bestFace.h * 0.36
      );
      const eyeR = findDarkFeature(
        midX + Math.max(1, Math.round(pw * 0.04)), px1 - Math.round(pw * 0.14),
        eyeYStart, eyeYEnd,
        bestFace.cx + bestFace.w * 0.20,
        bestFace.y0 + bestFace.h * 0.36
      );

      const mYStart = py0 + Math.round(ph * 0.58);
      const mYEnd = py0 + Math.round(ph * 0.88);
      const mXStart = px0 + Math.round(pw * 0.24);
      const mXEnd = px1 - Math.round(pw * 0.24);
      let bestLipScore = -1.0;
      let mouthX = bestFace.cx;
      let mouthY = bestFace.y0 + bestFace.h * 0.72;
      for (let y = mYStart; y < mYEnd; y++) {
        for (let x = mXStart; x < mXEnd; x++) {
          const p = (y * aw + x) * 4;
          const r = imgData[p] / 255.0;
          const g = imgData[p + 1] / 255.0;
          const b = imgData[p + 2] / 255.0;
          const lipRed = (r - g) * 1.4 + (r - b) * 0.4 + edgeMap[y * aw + x] * 0.4;
          if (lipRed > bestLipScore) {
            bestLipScore = lipRed;
            mouthX = x / aw;
            mouthY = y / ah;
          }
        }
      }

      const rx = Math.max(bestFace.w * 0.58, 0.08);
      const ry = Math.max(bestFace.h * 0.60, 0.10);
      const eyeDistance = (eyeR[0] - eyeL[0]) / bestFace.w;
      const eyeMidY = (eyeL[1] + eyeR[1]) * 0.5;
      const eyeMidX = (eyeL[0] + eyeR[0]) * 0.5;
      const mouthDrop = (mouthY - eyeMidY) / bestFace.h;
      const faceShape = bestFace.w * aw / (bestFace.h * ah);
      function averageRedness(cx, cy, dx, dy) {
        let total = 0, count = 0;
        const x0 = Math.max(px0, Math.floor(cx - dx)), x1 = Math.min(px1, Math.ceil(cx + dx));
        const y0 = Math.max(py0, Math.floor(cy - dy)), y1 = Math.min(py1, Math.ceil(cy + dy));
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const p = (y * aw + x) * 4;
            total += (imgData[p] - imgData[p + 1]) / 255;
            count++;
          }
        }
        return total / Math.max(1, count);
      }
      const lipColor = averageRedness(mouthX * aw, mouthY * ah, pw * 0.09, ph * 0.026);
      const cheekColor = (averageRedness(px0 + pw * 0.23, py0 + ph * 0.57, pw * 0.11, ph * 0.095) +
        averageRedness(px0 + pw * 0.77, py0 + ph * 0.57, pw * 0.11, ph * 0.095)) * 0.5;
      let cheekTexture = 0, cheekSamples = 0;
      for (let y = py0 + Math.round(ph * 0.47); y < py0 + ph * 0.67; y++) {
        for (let x = px0 + Math.round(pw * 0.16); x < px0 + pw * 0.84; x++) {
          const rel = (x - px0) / pw;
          if (rel > 0.34 && rel < 0.66) continue;
          cheekTexture += Math.min(0.20, edgeMap[y * aw + x]);
          cheekSamples++;
        }
      }
      const smoothCheeks = cheekTexture / Math.max(1, cheekSamples) < 0.09;
      // Tan fur and wood often pass the skin color test. Require plausible eye and mouth geometry.
      if (eyeDistance >= 0.24 && eyeDistance <= 0.66 &&
          Math.abs(eyeL[1] - eyeR[1]) <= bestFace.h * 0.14 &&
          Math.abs(mouthX - eyeMidX) <= bestFace.w * 0.16 &&
          mouthDrop >= 0.23 && mouthDrop <= 0.47 &&
          faceShape >= 0.48 && faceShape <= 1.55 && bestLipScore > 0.16 && smoothCheeks &&
          lipColor - cheekColor > 0.023) {
        return {
          genre: 'portrait',
          genreLabel: 'Retrato',
          portraitMode: 1,
          faceRect: [bestFace.cx, bestFace.cy, rx, ry],
          eyeLeft: eyeL,
          eyeRight: eyeR,
          mouthRect: [mouthX, mouthY, rx * 0.32, ry * 0.14],
          subjectX: eyeMidX,
          subjectY: eyeMidY
        };
      }
      bestFace = null;
      bestFaceArea = 0;
    }

    // 2. Saliency & Foreground/Background Structure
    let innerEdgeSum = 0.0, innerCells = 0;
    let borderEdgeSum = 0.0, borderCells = 0;
    let salWeightSum = 0.0, salX = 0.0, salY = 0.0;
    let highSalCells = 0;
    let minAX = G, maxAX = 0, minAY = G, maxAY = 0;

    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        const ci = gy * G + gx;
        const e = cellEdge[ci];
        if (gx >= 4 && gx < G - 4 && gy >= 3 && gy < G - 3) {
          innerEdgeSum += e;
          innerCells++;
        } else {
          borderEdgeSum += e;
          borderCells++;
        }
        const nx = (gx + 0.5) / G;
        const ny = (gy + 0.5) / G;
        const cPrior = 1.0 - Math.min(1.0, Math.hypot(nx - 0.5, ny - 0.5) * 1.1) * 0.45;
        const w = (0.01 + e * 3.5) * cPrior;
        salWeightSum += w;
        salX += nx * w;
        salY += ny * w;
      }
    }

    const subjX = bestFace ? bestFace.cx : (salWeightSum > 0 ? salX / salWeightSum : 0.5);
    const subjY = bestFace ? bestFace.cy : (salWeightSum > 0 ? salY / salWeightSum : 0.5);

    const avgInner = innerEdgeSum / Math.max(1, innerCells);
    const avgBorder = borderEdgeSum / Math.max(1, borderCells);
    const fgThreshold = Math.max(0.065, avgInner * 1.15);

    for (let gy = 2; gy < G - 2; gy++) {
      for (let gx = 2; gx < G - 2; gx++) {
        if (cellEdge[gy * G + gx] >= fgThreshold) {
          highSalCells++;
          if (gx < minAX) minAX = gx;
          if (gx > maxAX) maxAX = gx;
          if (gy < minAY) minAY = gy;
          if (gy > maxAY) maxAY = gy;
        }
      }
    }

    const fgFrac = highSalCells / (G * G);
    const fgWidth = (maxAX - minAX + 1) / G;
    const upperSkyFrac = upperSkyPix / Math.max(1, upperPix);
    const upperMeanLuma = upperLumaSum / Math.max(1, upperPix);
    const upperMeanEdge = upperEdgeSum / Math.max(1, upperPix);
    const lowerMeanLuma = lowerLumaSum / Math.max(1, lowerPix);
    const lowerNatureFrac = lowerNaturePix / Math.max(1, lowerPix);
    const isSlowShutter = !!(stats.exif && stats.exif.exposureTime >= 0.25);

    const isFocusedSubject =
      !bestFace &&
      !isSlowShutter &&
      upperSkyFrac < 0.20 &&
      fgWidth <= 0.74 &&
      avgInner > Math.max(0.048, avgBorder * 1.50) &&
      fgFrac >= 0.04 && fgFrac <= 0.62 &&
      maxAX > minAX && maxAY > minAY;

    // 3. Wildlife Detection (focused textured animal subject + aligned bilateral eye spots)
    if (isFocusedSubject && (lowerNatureFrac > 0.16 || avgBorder < 0.042)) {
      const ax0 = clamp((minAX / G * aw) | 0, 2, aw - 3);
      const ax1 = clamp(((maxAX + 1) / G * aw) | 0, ax0 + 4, aw - 2);
      const ay0 = clamp((minAY / G * ah) | 0, 2, ah - 3);
      const ay1 = clamp(((maxAY + 1) / G * ah) | 0, ay0 + 4, ah - 2);
      const awBox = ax1 - ax0;
      const ahBox = ay1 - ay0;
      const aMidX = ax0 + Math.round(awBox * 0.5);
      const aEyeYEnd = ay0 + Math.round(ahBox * 0.58);

      let bestL = 0.0;
      let bestR = 0.0;
      let aEyeL = [(ax0 + awBox * 0.35) / aw, (ay0 + ahBox * 0.34) / ah];
      let aEyeR = [(ax0 + awBox * 0.65) / aw, (ay0 + ahBox * 0.34) / ah];

      for (let side = 0; side < 2; side++) {
        const xs = side === 0 ? ax0 + Math.round(awBox * 0.12) : aMidX;
        const xe = side === 0 ? aMidX : ax1 - Math.round(awBox * 0.12);
        let bestS = 0.0;
        let bx = side === 0 ? aEyeL[0] : aEyeR[0];
        let by = side === 0 ? aEyeL[1] : aEyeR[1];
        for (let y = ay0 + Math.round(ahBox * 0.14); y < aEyeYEnd; y++) {
          for (let x = xs; x < xe; x++) {
            const idx = y * aw + x;
            if (lumaBuf[idx] < 0.24 && edgeMap[idx] > 0.10) {
              const sc = (1.0 - lumaBuf[idx]) * 0.6 + edgeMap[idx] * 2.4;
              if (sc > bestS) {
                bestS = sc;
                bx = x / aw;
                by = y / ah;
              }
            }
          }
        }
        if (side === 0) {
          bestL = bestS;
          aEyeL = [bx, by];
        } else {
          bestR = bestS;
          aEyeR = [bx, by];
        }
      }

      const eyeSep = aEyeR[0] - aEyeL[0];
      const eyeLevelDiff = Math.abs(aEyeL[1] - aEyeR[1]);
      if (bestL > 0.56 && bestR > 0.56 && eyeLevelDiff < 0.08 && eyeSep >= 0.06 && eyeSep <= 0.36) {
        const acx = ((minAX + maxAX + 1) * 0.5) / G;
        const acy = ((minAY + maxAY + 1) * 0.5) / G;
        const arx = Math.max(((maxAX - minAX + 1) / G) * 0.55, 0.10);
        const ary = Math.max(((maxAY - minAY + 1) / G) * 0.55, 0.10);
        return {
          genre: 'wildlife',
          genreLabel: 'Wildlife',
          portraitMode: 2,
          faceRect: [acx, acy, arx, ary],
          eyeLeft: aEyeL,
          eyeRight: aEyeR,
          mouthRect: [acx, acy + ary * 0.35, arx * 0.2, ary * 0.1],
          subjectX: (aEyeL[0] + aEyeR[0]) * 0.5,
          subjectY: (aEyeL[1] + aEyeR[1]) * 0.5
        };
      }
    }

    // 4. Landscape vs Sport vs Street Classification
    const vividFrac = vividPix / total;
    const meanEdge = (edgeHorizSum + edgeVertSum) / total;
    const hasCandidPeople = !!bestFace && bestFaceArea < 0.065;

    // Landscape: prominent sky/horizon stratification + natural tones, no candid street figures
    const skyScore =
      (upperSkyFrac * 0.55) +
      (upperMeanLuma > lowerMeanLuma + 0.06 ? 0.22 : 0.0) +
      (upperMeanEdge < 0.075 ? 0.15 : 0.0) +
      (lowerNatureFrac > 0.34 ? 0.20 : 0.0);

    if (!hasCandidPeople && skyScore >= 0.54 && upperSkyFrac >= 0.36) {
      return {
        genre: 'landscape',
        genreLabel: 'Paisaje',
        portraitMode: 0,
        faceRect: [0.5, 0.5, 0.2, 0.2],
        eyeLeft: [0.45, 0.45],
        eyeRight: [0.55, 0.45],
        mouthRect: [0.5, 0.6, 0.08, 0.04],
        subjectX: subjX,
        subjectY: subjY
      };
    }

    // Sport: high dynamic edge energy + vivid action colors (jerseys/courts/motorsport/floodlights)
    if (vividFrac >= 0.13 && meanEdge >= 0.090 && lowerNatureFrac < 0.40 && !stats.isNight) {
      return {
        genre: 'sport',
        genreLabel: 'Sport',
        portraitMode: 0,
        faceRect: [0.5, 0.5, 0.2, 0.2],
        eyeLeft: [0.45, 0.45],
        eyeRight: [0.55, 0.45],
        mouthRect: [0.5, 0.6, 0.08, 0.04],
        subjectX: subjX,
        subjectY: subjY
      };
    }

    // Avoid calling every unclassified image a street scene.
    const urban = hasCandidPeople || (meanEdge > 0.065 && lowerNatureFrac < 0.4 &&
      Math.max(edgeVertSum, edgeHorizSum) > 1.18 * Math.min(edgeVertSum, edgeHorizSum));
    return {
      genre: urban ? 'street' : 'other',
      genreLabel: urban ? 'Street' : 'General',
      portraitMode: 0,
      faceRect: [0.5, 0.5, 0.2, 0.2],
      eyeLeft: [0.45, 0.45],
      eyeRight: [0.55, 0.45],
      mouthRect: [0.5, 0.6, 0.08, 0.04],
      subjectX: subjX,
      subjectY: subjY
    };
  }

  // Keep the subject and the lighting independent: a backlit animal is still wildlife.
  function buildSmartAutoRecipe(genre, sceneKey, stats, vision = null, idea = null) {
    const { p10, p50, p98, shadowFrac, chroma, noiseScore } = stats;
    const night = sceneKey === 'night';
    const contrast = p98 - p10;
    const harsh = clamp((contrast - 0.65) * 2.5, 0, 1);
    const shadows = clamp(shadowFrac + Math.max(0, 0.42 - p50), 0, 1);
    const highlights = clamp((p98 - 0.8) * 5, 0, 1);
    // Film, mix, subject separation, local contrast, saturation bias.
    const styles = {
      wildlife: ['apex-3d', 0.21, 0.21, 1.16, 0.025],
      portrait: ['portra-400', 0.24, 0.09, 0.58, -0.01],
      street: [night ? 'cinestill-800t' : 'classic-chrome', 0.28, 0, 1.08, -0.035],
      landscape: ['velvia', 0.19, 0, 1.04, 0.035],
      sport: ['cinema-2383', 0.23, 0.18, 1.2, 0.02],
      architecture: ['classic-neg', 0.17, 0, 1.18, -0.025],
      macro: ['apex-3d', 0.12, 0.14, 1.14, 0.01],
      food: ['portra-400', 0.13, 0.08, 0.94, 0.025],
      product: ['classic-chrome', 0.04, 0.06, 0.95, 0],
      other: ['classic-chrome', 0.08, 0, 0.9, 0]
    };
    const [film, mix, pop, detail, sat] = styles[genre] || styles.other;
    const value = (key, fallback, min, max) =>
      clamp(idea && Number.isFinite(idea[key]) ? idea[key] : fallback, min, max);
    const focal = vision ? vision.hasSubject === true : pop > 0;
    const sky = vision ? vision.hasSky === true : genre === 'landscape';
    const clean = 1 - noiseScore * 0.45;
    const light = 0.17 + shadows * 0.26 + highlights * 0.15 + (sceneKey === 'flat' ? 0.08 : 0);
    const vivid = clamp((chroma - 0.16) * 3, 0, 1);
    return {
      title: idea?.title, rationale: idea?.rationale,
      presetId: idea?.presetId || film,
      intensity: value('intensity', mix, 0, 0.65) * (1 - harsh * 0.22 - vivid * 0.18),
      aiLightStrength: value('aiLightStrength', light, 0, 0.55) * (night ? 0.72 : 1),
      colorSat: value('colorSat', 1 + sat, 0.88, 1.08) - vivid * 0.035,
      subjectPop: focal ? value('subjectPop', pop, 0, 0.25) * clean : 0,
      skyDrama: sky ? value('skyDrama', highlights * 0.19, 0, 0.23) : 0,
      foregroundAnchor: value('foregroundAnchor', genre === 'landscape' ? 0.09 : 0, 0, 0.17) * (1 - shadows),
      sceneEdit: {
        genre,
        useVisionMask: vision?.hasSubject === true,
        x: focal && Number.isFinite(vision?.focusX) ? clamp(vision.focusX, 0, 1) : null,
        y: focal && Number.isFinite(vision?.focusY) ? clamp(vision.focusY, 0, 1) : null,
        shadowGain: value('shadowGain', night ? 0.42 : 0.85 + shadows * 0.3, 0, 1.35) * clean,
        highlightGain: value('highlightGain', 0.84 + highlights * 0.4, 0, 1.35),
        detailGain: value('detailGain', detail, 0, genre === 'portrait' ? 0.8 : 1.35) * clean * (1 - harsh * 0.2)
      }
    };
  }

  // Keep the original analysis immutable for manual edits, undo and other layers.
  function profileForRender(opts) {
    const p = opts.aiProfile;
    const edit = opts.sceneEdit;
    if (!p || !edit) return p || null;
    const x = edit.x ?? p.subjectX;
    const y = edit.y ?? p.subjectY;
    const sameFace = edit.genre === p.genre && Math.hypot(x - p.subjectX, y - p.subjectY) < 0.18;
    return { ...p, subjectX: x, subjectY: y, portraitMode: sameFace ? p.portraitMode : 0,
      shadowLift: Math.min(0.85, p.shadowLift * edit.shadowGain),
      highlightRec: Math.min(0.75, p.highlightRec * edit.highlightGain),
      autoSharp: p.autoSharp * Math.min(0.55, edit.detailGain * 0.50),
      localContrast: Math.min(0.18, p.localContrast * edit.detailGain) };
  }

  function buildAiCreativeIdeas(genre, sceneKey, stats) {
    const isNight = sceneKey === 'night' || (stats && stats.p50 < 0.25);
    const isFlat = sceneKey === 'flat' || sceneKey === 'backlit';
    const ideas = [];

    if (genre === 'portrait') {
      ideas.push({
        label: 'Dreaming + Glow · Piel Etérea',
        rationale: 'IA Idea: Dreaming 55% + Pro-Mist Glow 38% + Relieve 3D suave en retrato.',
        fxDream: 0.55, fxGlow: 0.38, subjectPop: 0.45, ortonGlow: 0.15, fxFilm: 0.20, fxGrain: 0.22
      });
      ideas.push({
        label: '35mm Film + Grain · Portra Analógico',
        rationale: 'IA Idea: Modo Film 65% + Grain orgánico 38% estilo película media distancia.',
        fxFilm: 0.65, fxGrain: 0.38, fxGlow: 0.20, presetId: 'portra-400', intensity: 0.85
      });
      ideas.push({
        label: 'Gaussian + Glow · Luz de Estudio Suave',
        rationale: 'IA Idea: Desenfoque Gaussian suave 18% + Glow 48% + Relieve 3D.',
        fxGaussian: 0.18, fxGlow: 0.48, subjectPop: 0.50
      });
      ideas.push({
        label: 'Double Exposure · Retrato Artístico',
        rationale: 'IA Idea: Double Exposure 55% + Film 35% (o añade 2ª foto en Fusión).',
        fxDoubleExp: 0.55, fxFilm: 0.35, fxGrain: 0.25
      });
      return ideas;
    }

    if (genre === 'landscape' || isFlat) {
      ideas.push({
        label: 'HDR + Drama Cielo · Arquitectura/Paisaje',
        rationale: 'IA Idea: HDR 58% + Cielo dramático + detalle en sombras sin quemar luces.',
        fxHdr: 0.58, skyDrama: 0.55, foregroundAnchor: 0.35, ortonGlow: 0.15
      });
      ideas.push({
        label: 'Orton + Glow · Paisaje Pictórico',
        rationale: 'IA Idea: Resplandor Orton 55% + Glow 40% estilo editorial de montaña.',
        ortonGlow: 0.55, fxGlow: 0.40, fxFilm: 0.25, skyDrama: 0.45
      });
      ideas.push({
        label: 'Dreaming Dorado · Atmósfera Pastel',
        rationale: 'IA Idea: Dreaming 52% + Glow 35% + tonalidad suave de hora dorada.',
        fxDream: 0.52, fxGlow: 0.35, fxFilm: 0.25, fxGrain: 0.18
      });
      ideas.push({
        label: 'Analog 35mm + Grain · Velvia/Chrome',
        rationale: 'IA Idea: Modo Film 60% + Grain fino 32% para textura cinematográfica.',
        fxFilm: 0.60, fxGrain: 0.32, fxHdr: 0.25
      });
      return ideas;
    }

    if (genre === 'sport' || genre === 'wildlife') {
      ideas.push({
        label: 'HDR + Relieve 3D · Máximo Impacto',
        rationale: 'IA Idea: HDR 52% + Relieve 3D 68% para destacar sujeto y texturas.',
        fxHdr: 0.52, subjectPop: 0.68, foregroundAnchor: 0.30
      });
      ideas.push({
        label: 'Panning Motion Blur · Sensación de Velocidad',
        rationale: 'IA Idea: Motion Blur direccional 46% manteniendo nitidez central 3D.',
        fxMotionBlur: 0.46, fxMotionAngle: 0.0, subjectPop: 0.65
      });
      ideas.push({
        label: 'Cinema Film + Grain · Documental Deportivo',
        rationale: 'IA Idea: Modo Film 58% + Grain 40% + Glow sutil en luces.',
        fxFilm: 0.58, fxGrain: 0.40, fxGlow: 0.22
      });
      ideas.push({
        label: 'Double Exposure · Secuencia de Acción',
        rationale: 'IA Idea: Double Exposure 48% para estela artística de movimiento.',
        fxDoubleExp: 0.48, fxHdr: 0.30
      });
      return ideas;
    }

    // Street / Night / Urban
    if (isNight) {
      ideas.push({
        label: 'Pro-Mist Night Glow + Film',
        rationale: 'IA Idea Nocturna: Glow 52% sobre luces/neones + Film 48% + Grain 34%.',
        fxGlow: 0.52, fxFilm: 0.48, fxGrain: 0.34, ortonGlow: 0.18
      });
      ideas.push({
        label: 'Night HDR · Sombras y Rótulos',
        rationale: 'IA Idea Nocturna: HDR 45% respetando LEDs sin quemar + sombras limpias.',
        fxHdr: 0.45, fxGlow: 0.24, subjectPop: 0.35
      });
      ideas.push({
        label: 'Midnight Dreaming + Orton',
        rationale: 'IA Idea Nocturna: Dreaming 42% + Orton 35% para atmósfera onírica en lluvia/calle.',
        fxDream: 0.42, ortonGlow: 0.35, fxGlow: 0.30, fxGrain: 0.28
      });
      ideas.push({
        label: 'Street Panning Motion Blur',
        rationale: 'IA Idea Dinámica: Motion Blur 42% + Film 40% estilo barrido urbano.',
        fxMotionBlur: 0.42, fxMotionAngle: 0.08, fxFilm: 0.40, subjectPop: 0.45
      });
      return ideas;
    }

    ideas.push({
      label: 'Street Film + Grain + Glow',
      rationale: 'IA Idea Urbana: Film 62% + Grain 36% + Glow sutil 28% estilo reportaje.',
      fxFilm: 0.62, fxGrain: 0.36, fxGlow: 0.28, subjectPop: 0.32
    });
    ideas.push({
      label: 'Urban HDR · Contraste Editorial',
      rationale: 'IA Idea Urbana: HDR 50% con micro-detalle en fachadas y cielo equilibrado.',
      fxHdr: 0.50, skyDrama: 0.35, foregroundAnchor: 0.28
    });
    ideas.push({
      label: 'Motion Sweep · Barrido Callejero',
      rationale: 'IA Idea Dinámica: Motion Blur 40% + Relieve 3D en el protagonista.',
      fxMotionBlur: 0.40, fxMotionAngle: 0.0, subjectPop: 0.50
    });
    ideas.push({
      label: 'Urban Double Exposure + Dream',
      rationale: 'IA Idea Creativa: Double Exposure 52% + Dreaming 28% para capa urbana poética.',
      fxDoubleExp: 0.52, fxDream: 0.28, fxFilm: 0.30
    });
    return ideas;
  }

  function buildCreativeSuggestions(genre, sceneKey, stats, base) {
    const en = document.documentElement.lang === 'en';
    const labels = {
      wildlife: ['Textura natural', 'Natural texture', 'Conserva el detalle del animal y suaviza el fondo.', 'Keep animal detail with gentle background separation.'],
      portrait: ['Piel natural', 'Natural skin', 'Suaviza el contraste sin enfriar la piel.', 'Soften contrast while keeping skin warm.'],
      landscape: ['Profundidad', 'Depth', 'Equilibra el cielo y el primer plano.', 'Balance the sky and foreground.'],
      sport: ['Acción nítida', 'Crisp action', 'Separa al protagonista sin añadir movimiento.', 'Separate the subject without adding blur.'],
      street: ['Calle documental', 'Documentary street', 'Controla el color y conserva el contraste urbano.', 'Restrain color and preserve urban contrast.'],
      other: ['Color fiel', 'True color', 'Conserva los tonos originales con un ajuste suave.', 'Keep the original colors with a gentle correction.']
    };
    const label = labels[genre] || labels.other;
    const night = sceneKey === 'night';
    const bright = stats.p98 > 0.91;
    const first = buildSmartAutoRecipe(genre, sceneKey, stats, null, {
      title: label[en ? 1 : 0], rationale: label[en ? 3 : 2],
      intensity: 0.09, colorSat: 1, detailGain: genre === 'portrait' ? 0.42 : 1.22,
      subjectPop: 0.23, aiLightStrength: base.aiLightStrength * 0.8
    });
    const second = buildSmartAutoRecipe(genre, sceneKey, stats, null, {
      title: night ? (en ? 'Night atmosphere' : 'Ambiente nocturno')
        : bright ? (en ? 'Soft highlights' : 'Luces suaves') : (en ? 'Open shadows' : 'Sombras abiertas'),
      rationale: night ? (en ? 'Keep deep blacks and soften bright lights.' : 'Mantiene los negros profundos y suaviza las luces.')
        : bright ? (en ? 'Give priority to bright areas.' : 'Prioriza el detalle en las zonas luminosas.')
          : (en ? 'Lift darker areas with restrained contrast.' : 'Aclara las zonas oscuras con contraste moderado.'),
      presetId: night ? 'cinema-2383' : bright ? 'portra-400' : 'tide-matte',
      intensity: 0.34, aiLightStrength: 0.53, shadowGain: night ? 0.32 : bright ? 0.7 : 1.32,
      highlightGain: 1.32, detailGain: 0.75, colorSat: 0.96
    });
    return [first, second];
  }

  // ---------- Main Engine Class ----------

  function recreateTexture(gl, oldTex, unit) {
    if (oldTex) {
      gl.deleteTexture(oldTex);
    }
    const tex = gl.createTexture();
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  class BlueDotEngine {
    constructor(previewCanvas) {
      this.previewCanvas = previewCanvas;
      this.isReady = false;
      this.isContextLost = false;
      this.onContextLost = null;
      this.onContextRestored = null;
      this.lutDataMap = {};
      this.presetMap = {};

      for (let i = 0; i < FILM_PRESETS.length; i++) {
        const p = FILM_PRESETS[i];
        this.presetMap[p.id] = p;
        this.lutDataMap[p.id] = generateLUTData(p.id);
      }

      this.previewPipe = createGLPipeline(previewCanvas, this.lutDataMap, false);
      this.maxTextureSize = this.previewPipe.maxTextureSize;
      this.sourceWidth = 0;
      this.sourceHeight = 0;

      this._scratchCanvas = document.createElement('canvas');
      this._scratchCtx = this._scratchCanvas.getContext('2d', { alpha: false, willReadFrequently: true });

      this._thumbCanvas = document.createElement('canvas');
      this._thumbCanvas.width = 120;
      this._thumbCanvas.height = 120;
      this._thumbPipe = createGLPipeline(this._thumbCanvas, this.lutDataMap, true);

      previewCanvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.isContextLost = true;
        if (typeof this.onContextLost === 'function') this.onContextLost();
      });

      previewCanvas.addEventListener('webglcontextrestored', () => {
        try {
          this.previewPipe = createGLPipeline(this.previewCanvas, this.lutDataMap, false);
          this.maxTextureSize = this.previewPipe.maxTextureSize;
          this.isContextLost = false;
          if (typeof this.onContextRestored === 'function') this.onContextRestored();
        } catch (_) {}
      });

      this.isReady = true;
    }

    setContextCallbacks(onLost, onRestored) {
      this.onContextLost = onLost || null;
      this.onContextRestored = onRestored || null;
    }

    releasePreviewResources() {
      const pipe = this.previewPipe;
      if (pipe && pipe.gl && !this.isContextLost && !pipe.gl.isContextLost()) {
        const gl = pipe.gl;
        pipe.imageTexture = recreateTexture(gl, pipe.imageTexture, gl.TEXTURE0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        pipe.maskTexture = recreateTexture(gl, pipe.maskTexture, gl.TEXTURE3);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        pipe.image2Texture = recreateTexture(gl, pipe.image2Texture, gl.TEXTURE4);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      }
      this.sourceWidth = 0;
      this.sourceHeight = 0;
      this._scratchCanvas.width = 1;
      this._scratchCanvas.height = 1;
    }

    analyzePhoto(img, exif) {
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const maxDim = 256;

      let aw = natW;
      let ah = natH;
      if (aw > maxDim || ah > maxDim) {
        if (aw >= ah) {
          ah = Math.max(16, Math.round((ah * maxDim) / aw));
          aw = maxDim;
        } else {
          aw = Math.max(16, Math.round((aw * maxDim) / ah));
          ah = maxDim;
        }
      }

      this._scratchCanvas.width = aw;
      this._scratchCanvas.height = ah;
      this._scratchCtx.drawImage(img, 0, 0, aw, ah);
      const imgData = this._scratchCtx.getImageData(0, 0, aw, ah).data;
      this._scratchCanvas.width = 1;
      this._scratchCanvas.height = 1;

      const total = aw * ah;
      let hist = new Uint32Array(256);
      let lumaBuf = new Float32Array(total);

      let sumLuma = 0.0, sumChroma = 0.0;
      let shadowCount = 0;
      let veryDarkCount = 0;
      let brightCount = 0;
      let neutR = 0.0, neutG = 0.0, neutB = 0.0, neutCount = 0;

      for (let i = 0, p = 0; i < total; i++, p += 4) {
        const r = imgData[p] / 255.0;
        const g = imgData[p + 1] / 255.0;
        const b = imgData[p + 2] / 255.0;
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        lumaBuf[i] = lum;
        sumLuma += lum;

        const bin = clamp((lum * 255.0 + 0.5) | 0, 0, 255);
        hist[bin]++;

        if (lum < 0.22) shadowCount++;
        if (lum < 0.08) veryDarkCount++;
        if (lum > 0.88) brightCount++;

        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        sumChroma += maxC - minC;
        const sat = maxC > 0.05 ? (maxC - minC) / maxC : 1.0;
        if (lum > 0.16 && lum < 0.82 && sat < 0.24) {
          neutR += r;
          neutG += g;
          neutB += b;
          neutCount++;
        }
      }

      function percentile(q) {
        const target = total * q;
        let acc = 0;
        for (let b = 0; b < 256; b++) {
          acc += hist[b];
          if (acc >= target) return b / 255.0;
        }
        return 1.0;
      }

      const p02 = percentile(0.02);
      const p10 = percentile(0.10);
      const p25 = percentile(0.25);
      const p50 = percentile(0.50);
      const p95 = percentile(0.95);
      const p98 = percentile(0.98);

      const meanLuma = sumLuma / total;
      const shadowFrac = shadowCount / total;
      const veryDarkFrac = veryDarkCount / total;
      const brightFrac = brightCount / total;

      let sceneKey = 'balanced';
      let sceneLabel = 'Equilibrada';
      let shadowLift = 0.18;
      let exposure = 0.0;
      let highlightRec = 0.16;
      let blackPoint = 0.0;
      let localContrast = 0.07;

      const isNight = (p50 < 0.24 && shadowFrac > 0.46) || (meanLuma < 0.23 && veryDarkFrac > 0.25);
      const isBacklit = !isNight && (p95 - p10 > 0.65) && (p25 < 0.20) && (brightFrac > 0.06);
      const isUnder = !isNight && !isBacklit && (p50 < 0.34 && p95 < 0.78);
      const isOver = p50 > 0.68 || brightFrac > 0.28;
      const isFlat = !isNight && (p95 - p02 < 0.52) && p02 > 0.05;

      if (isNight) {
        sceneKey = 'night';
        sceneLabel = 'Noche';
        const darkness = clamp((0.28 - p50) / 0.24, 0.0, 1.0);
        shadowLift = clamp(0.58 + darkness * 0.34, 0.58, 0.92);
        exposure = clamp((0.24 - p50) * 1.15 - brightFrac * 0.65, 0.05, 0.40);
        highlightRec = clamp(0.34 + brightFrac * 1.4, 0.34, 0.66);
        blackPoint = 0.0;
        localContrast = 0.14;
      } else if (isBacklit) {
        sceneKey = 'backlit';
        sceneLabel = 'Contraluz';
        shadowLift = clamp(0.50 + (0.22 - p25) * 1.5, 0.48, 0.82);
        exposure = clamp((0.36 - p50) * 0.45, -0.05, 0.24);
        highlightRec = clamp(0.38 + brightFrac * 1.1, 0.38, 0.65);
        blackPoint = 0.0;
        localContrast = 0.11;
      } else if (isUnder) {
        sceneKey = 'underexposed';
        sceneLabel = 'Subexpuesta';
        shadowLift = clamp(0.42 + (0.35 - p50) * 1.2, 0.40, 0.78);
        exposure = clamp((0.40 - p50) * 1.35, 0.18, 0.66);
        highlightRec = 0.22;
        blackPoint = p02 > 0.04 ? Math.min(0.015, p02 * 0.3) : 0.0;
        localContrast = 0.10;
      } else if (isOver) {
        sceneKey = 'overexposed';
        sceneLabel = 'Altas luces';
        shadowLift = 0.10;
        exposure = clamp((0.52 - p50) * 0.9, -0.35, -0.06);
        highlightRec = clamp(0.42 + brightFrac * 0.8, 0.40, 0.65);
        blackPoint = clamp(p02 * 0.35, 0.0, 0.025);
        localContrast = 0.10;
      } else if (isFlat) {
        sceneKey = 'flat';
        sceneLabel = 'Contraste suave';
        shadowLift = clamp(0.24 + (0.28 - p25) * 0.8, 0.18, 0.45);
        exposure = clamp((0.46 - p50) * 0.5, -0.10, 0.18);
        highlightRec = 0.18;
        blackPoint = clamp((p02 - 0.02) * 0.45, 0.0, 0.032);
        localContrast = 0.14;
      } else {
        sceneKey = 'balanced';
        sceneLabel = 'Equilibrada';
        shadowLift = clamp(0.14 + Math.max(0.0, 0.28 - p25) * 1.25, 0.14, 0.48);
        exposure = clamp((0.46 - p50) * 0.35, -0.10, 0.16);
        highlightRec = clamp(0.14 + brightFrac * 0.9, 0.14, 0.42);
        blackPoint = p02 > 0.05 ? Math.min(0.018, (p02 - 0.03) * 0.35) : 0.0;
        localContrast = 0.08;
      }

      const subject = detectGenreAndFeatures(imgData, lumaBuf, aw, ah, { isNight, isOver, exif });

      // Genre-specific optical calibration
      if (subject.genre === 'portrait') {
        localContrast = Math.min(localContrast, 0.08);
        shadowLift = Math.max(shadowLift, 0.22);
      } else if (subject.genre === 'landscape') {
        highlightRec = Math.max(highlightRec, 0.28);
        localContrast = Math.max(localContrast, 0.12);
      } else if (subject.genre === 'sport') {
        localContrast = Math.max(localContrast, 0.14);
      }

      let wbGain = [1.0, 1.0, 1.0];
      if (neutCount / total >= 0.08) {
        const avgN = (neutR + neutG + neutB) / (3.0 * neutCount);
        const mr = neutR / neutCount;
        const mg = neutG / neutCount;
        const mb = neutB / neutCount;
        wbGain = [
          clamp(1.0 + (avgN / Math.max(mr, 0.05) - 1.0) * 0.35, 0.95, 1.05),
          clamp(1.0 + (avgN / Math.max(mg, 0.05) - 1.0) * 0.35, 0.95, 1.05),
          clamp(1.0 + (avgN / Math.max(mb, 0.05) - 1.0) * 0.35, 0.95, 1.05)
        ];
      }

      const liftPct = Math.round(shadowLift * 100);
      const genreUpper = subject.genreLabel.toUpperCase();

      // Noise & Sharpness / Motion-Blur Tensor Detection (Immerkaer patch noise + edge acutance + EXIF ISO/shutter)
      let smoothNoiseAcc = 0.0, smoothChromaAcc = 0.0, smoothSamples = 0;
      const edgeFine = [];
      const edgeCoarse = [];
      let gxTotal = 0.0, gyTotal = 0.0;
      let jxx = 0.0, jyy = 0.0, jxy = 0.0;

      for (let y = 2; y < ah - 2; y++) {
        for (let x = 2; x < aw - 2; x++) {
          const idx = y * aw + x;
          const p = idx * 4;
          const dxSigned = lumaBuf[idx + 1] - lumaBuf[idx - 1];
          const dySigned = lumaBuf[idx + aw] - lumaBuf[idx - aw];
          const g1 = Math.abs(dxSigned) + Math.abs(dySigned);
          const g3 = Math.abs(lumaBuf[idx + 2] - lumaBuf[idx - 2]) + Math.abs(lumaBuf[idx + aw * 2] - lumaBuf[idx - aw * 2]);
          gxTotal += Math.abs(dxSigned);
          gyTotal += Math.abs(dySigned);
          if (g1 > 0.04) {
            jxx += dxSigned * dxSigned;
            jyy += dySigned * dySigned;
            jxy += dxSigned * dySigned;
          }

          if (g3 < 0.075 && lumaBuf[idx] > 0.03 && lumaBuf[idx] < 0.90) {
            // Immerkaer-like 3x3 high-pass response on smooth regions
            const lap = Math.abs(
              4.0 * lumaBuf[idx] -
              2.0 * (lumaBuf[idx - 1] + lumaBuf[idx + 1] + lumaBuf[idx - aw] + lumaBuf[idx + aw]) +
              (lumaBuf[idx - aw - 1] + lumaBuf[idx - aw + 1] + lumaBuf[idx + aw - 1] + lumaBuf[idx + aw + 1])
            );
            const cDiff = Math.abs((imgData[p] - imgData[p + 2]) - (imgData[p + 4] - imgData[p + 6])) / 255.0;
            smoothNoiseAcc += lap;
            smoothChromaAcc += cDiff;
            smoothSamples++;
          } else if (g3 > 0.14) {
            edgeFine.push(g1);
            edgeCoarse.push(g3);
          }
        }
      }

      const rawNoise = smoothSamples > 25
        ? Math.max(0.0, (smoothNoiseAcc / smoothSamples) * 7.5 + (smoothChromaAcc / smoothSamples) * 5.5 - 0.06)
        : 0.10;
      const isoBoost = (exif && exif.iso >= 1600) ? clamp((Math.log2(exif.iso / 800)) * 0.16, 0.0, 0.45) : 0.0;
      let noiseScore = clamp(rawNoise + isoBoost, 0.0, 1.0);
      if (exif && exif.iso > 0 && exif.iso <= 400) {
        noiseScore = Math.min(noiseScore, 0.20);
      } else if (exif && exif.iso > 400 && exif.iso <= 1250) {
        noiseScore = Math.min(noiseScore, 0.42);
      }
      const noiseLabel = noiseScore >= 0.56 ? 'Alto' : (noiseScore >= 0.28 ? 'Moderado' : 'Bajo');
      const autoDenoise = noiseScore >= 0.28 ? clamp((noiseScore - 0.20) * 0.90, 0.0, 0.85) : 0.0;

      let acutanceRatio = 0.72;
      if (edgeFine.length >= 20) {
        let sumF = 0.0, sumC = 0.0;
        for (let k = 0; k < edgeFine.length; k++) {
          sumF += edgeFine[k];
          sumC += edgeCoarse[k];
        }
        acutanceRatio = sumF / Math.max(1e-4, sumC);
      }
      const dirRatio = Math.max(gxTotal, gyTotal) / Math.max(1e-4, Math.min(gxTotal, gyTotal));
      const motionPenalty = dirRatio > 1.38 ? clamp((dirRatio - 1.38) * 0.35, 0.0, 0.22) : 0.0;
      const slowShutterPenalty = (exif && exif.exposureTime >= 0.05) ? 0.16 : 0.0; // >= 1/20s
      const sharpnessScore = clamp((acutanceRatio - 0.38) / 0.58 - motionPenalty - slowShutterPenalty, 0.05, 1.0);
      const isMotionBlurred = sharpnessScore < 0.48 || slowShutterPenalty > 0.0;
      const sharpnessLabel = sharpnessScore >= 0.68 ? 'Nítida' : (sharpnessScore >= 0.44 ? 'Suave' : 'Movida');
      const autoSharp = sharpnessScore < 0.65 ? clamp((0.68 - sharpnessScore) * 0.55, 0.0, 0.32) : 0.0;
      const motionCoherence = clamp(Math.hypot(jxx - jyy, 2.0 * jxy) / Math.max(1e-5, jxx + jyy), 0.0, 1.0);
      const gradAngle = 0.5 * Math.atan2(2.0 * jxy, jxx - jyy);
      const motionAngleRad = gradAngle + Math.PI * 0.5;
      const motionDir = [Math.cos(motionAngleRad), Math.sin(motionAngleRad)];
      const motionAngleDeg = Math.round((((motionAngleRad * 180.0) / Math.PI) % 180 + 180) % 180);
      const autoDeblur = isMotionBlurred
        ? clamp((0.58 - sharpnessScore) * 0.95 + (slowShutterPenalty > 0.0 ? 0.18 : 0.0), 0.20, 0.60)
        : 0.0;

      let summary = `IA · ${genreUpper} ${isNight ? 'NOCHE ' : ''}· SOMBRAS +${liftPct}%`;
      if (subject.genre === 'portrait') {
        summary = isNight
          ? `IA · RETRATO NOCHE · SOMBRAS +${liftPct}%`
          : `IA · RETRATO · PIEL/OJOS/SOMBRAS`;
      } else if (subject.genre === 'wildlife') {
        summary = `IA · WILDLIFE · PELAJE/OJOS · +${liftPct}%`;
      }
      if (isMotionBlurred) {
        summary += ' · MOVIDA';
      } else if (noiseScore >= 0.56) {
        summary += ' · RUIDO ALTO';
      }

      // Compute "IA Dark" Chiaroscuro Profile & Dark/Monochrome Suggestions
      const darkExposure = isNight
        ? clamp(-0.14 - Math.max(0, p50 - 0.15) * 0.4, -0.32, -0.14)
        : clamp(-0.22 - (p50 - 0.35) * 0.7, -0.58, -0.18);
      const darkCrush = clamp(0.38 + (p10 * 1.4) + (isFlat ? 0.22 : 0.0), 0.32, 0.85);
      const darkHighlightPop = clamp(0.16 + brightFrac * 0.8, 0.14, 0.36);
      const darkLocalContrast = subject.genre === 'portrait' ? 0.14 : 0.22;
      const darkVignette = clamp(0.20 + (isNight ? 0.06 : 0.10), 0.18, 0.34);
      const crushPct = Math.round(darkCrush * 100);
      const darkSummary = `IA DARK · ${genreUpper} · NEGROS +${crushPct}%`;

      const darkSuggestions = [
        {
          title: 'Shadow Noir · Classic Neg 85% + 2383 30%',
          rationale: 'IA Dark: negros profundos, contraste chiaroscuro y cianes oscuros.',
          presetId: 'classic-neg', intensity: 0.85, preset2Id: 'cinema-2383', intensity2: 0.30, colorSat: 0.90
        },
        {
          title: 'Acros Dark · Classic Chrome 95% (B&N)',
          rationale: 'Blanco y negro fílmico de alto contraste estilo Fujifilm Acros.',
          presetId: 'classic-chrome', intensity: 0.95, preset2Id: null, intensity2: 0.0, colorSat: 0.0
        },
        {
          title: 'Chiaroscuro Pro · Luz 65% + Dark 55%',
          rationale: 'Combina IA Luz (rescate de sombra) con IA Dark (negros profundos) al mismo tiempo.',
          presetId: 'classic-chrome', intensity: 0.85, preset2Id: 'classic-neg', intensity2: 0.25, aiLightStrength: 0.65, aiDarkStrength: 0.55, colorSat: 0.95
        }
      ];

      const darkProfile = {
        exposure: darkExposure,
        crush: darkCrush,
        highlightPop: darkHighlightPop,
        localContrast: darkLocalContrast,
        vignette: darkVignette,
        summary: darkSummary
      };

      const smartCropOffset = computeSmartOffsetForCrop(
        natW,
        natH,
        '4:5',
        subject.subjectX,
        subject.subjectY,
        subject.portraitMode > 0
      );

      const stats = { meanLuma, p10, p50, p98, shadowFrac, chroma: sumChroma / total, noiseScore };
      const autoRecipe = buildSmartAutoRecipe(subject.genre, sceneKey, stats);
      const suggestions = buildCreativeSuggestions(subject.genre, sceneKey, stats, autoRecipe);
      const aiIdeas = buildAiCreativeIdeas(subject.genre, sceneKey, { meanLuma, p10, p50, p98, shadowFrac });

      // Detect strong edge distractions near left/right borders to hint "🧹 Eliminar"
      let edgeEnergy = 0.0;
      let edgeCount = 0;
      const borderCols = Math.max(2, Math.floor(aw * 0.07));
      for (let y = Math.floor(ah * 0.15); y < Math.floor(ah * 0.88); y += 2) {
        for (let x = 1; x < borderCols; x += 2) {
          edgeEnergy += Math.abs(lumaBuf[y * aw + x] - lumaBuf[y * aw + x - 1]);
          const rx = aw - 1 - x;
          edgeEnergy += Math.abs(lumaBuf[y * aw + rx] - lumaBuf[y * aw + rx - 1]);
          edgeCount += 2;
        }
      }
      const hasEdgeDistraction = edgeCount > 0 && (edgeEnergy / edgeCount) > 0.055;

      lumaBuf = null;
      hist = null;

      return {
        sceneKey,
        sceneLabel,
        genre: subject.genre,
        genreLabel: subject.genreLabel,
        summary,
        darkSummary,
        suggestions,
        darkSuggestions,
        autoRecipe,
        aiIdeas,
        hasEdgeDistraction,
        darkProfile,
        shadowLift,
        exposure,
        highlightRec,
        blackPoint,
        localContrast,
        wbGain,
        noiseScore,
        noiseLabel,
        autoDenoise,
        sharpnessScore,
        sharpnessLabel,
        isMotionBlurred,
        autoSharp,
        motionDir,
        motionCoherence,
        motionAngleDeg,
        autoDeblur,
        exif: exif || null,
        portraitMode: subject.portraitMode,
        faceRect: subject.faceRect,
        eyeLeft: subject.eyeLeft,
        eyeRight: subject.eyeRight,
        mouthRect: subject.mouthRect,
        subjectX: subject.subjectX,
        subjectY: subject.subjectY,
        editorialMask: buildEditorialMask(imgData, aw, ah, subject),
        natW,
        natH,
        smartCropOffset,
        stats
      };
    }

    uploadSharpMask(maskCanvas, recreate) {
      if (this.isContextLost || this.previewPipe.gl.isContextLost()) return;
      const gl = this.previewPipe.gl;
      if (recreate || !maskCanvas) {
        this.previewPipe.maskTexture = recreateTexture(gl, this.previewPipe.maskTexture, gl.TEXTURE3);
      } else {
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, this.previewPipe.maskTexture);
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (maskCanvas) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      }
    }

    setFusionSource(img2) {
      if (this.isContextLost || this.previewPipe.gl.isContextLost()) return;
      const gl = this.previewPipe.gl;
      this.previewPipe.image2Texture = recreateTexture(gl, this.previewPipe.image2Texture, gl.TEXTURE4);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

      if (!img2 || !this.sourceWidth || !this.sourceHeight) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        return;
      }

      const pw = this.sourceWidth;
      const ph = this.sourceHeight;
      const w2 = img2.naturalWidth || img2.width;
      const h2 = img2.naturalHeight || img2.height;
      const scale = Math.max(pw / w2, ph / h2);
      const dw = w2 * scale;
      const dh = h2 * scale;
      const dx = (pw - dw) * 0.5;
      const dy = (ph - dh) * 0.5;

      this._scratchCanvas.width = pw;
      this._scratchCanvas.height = ph;
      this._scratchCtx.drawImage(img2, dx, dy, dw, dh);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._scratchCanvas);
      this._scratchCanvas.width = 1;
      this._scratchCanvas.height = 1;
    }

    setPreviewSource(img) {
      if (this.isContextLost || this.previewPipe.gl.isContextLost()) return null;
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const maxEdge = Math.min(this.maxTextureSize, 3072);

      let pw = natW;
      let ph = natH;
      if (pw > maxEdge || ph > maxEdge) {
        if (pw >= ph) {
          ph = Math.max(1, Math.round((ph * maxEdge) / pw));
          pw = maxEdge;
        } else {
          pw = Math.max(1, Math.round((pw * maxEdge) / ph));
          ph = maxEdge;
        }
      }

      this._scratchCanvas.width = pw;
      this._scratchCanvas.height = ph;
      this._scratchCtx.drawImage(img, 0, 0, pw, ph);

      const gl = this.previewPipe.gl;
      this.previewCanvas.width = pw;
      this.previewCanvas.height = ph;

      this.previewPipe.imageTexture = recreateTexture(gl, this.previewPipe.imageTexture, gl.TEXTURE0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._scratchCanvas);

      this.sourceWidth = pw;
      this.sourceHeight = ph;

      this._scratchCanvas.width = 1;
      this._scratchCanvas.height = 1;

      return { width: pw, height: ph, naturalWidth: natW, naturalHeight: natH };
    }

    renderPreview(presetId, intensity, compareOriginal, options) {
      if (!this.sourceWidth || !this.sourceHeight || this.isContextLost || this.previewPipe.gl.isContextLost()) return;
      const opts = options || {};
      const cropMode = opts.cropMode || 'original';
      const zoom = typeof opts.zoom === 'number' ? opts.zoom : 1.0;
      const angle = typeof opts.angle === 'number' ? opts.angle : 0.0;
      const cropOffset = opts.cropOffset || { x: 0, y: 0 };
      const aiProfile = profileForRender(opts);
      const { light: aiLightStrength, dark: aiDarkStrength } = resolveAIStrengths(opts);
      const aiActive = (aiLightStrength > 0.005 || aiDarkStrength > 0.005) && !!aiProfile;
      const colorSat = typeof opts.colorSat === 'number' ? opts.colorSat : 1.0;
      const fusionMode = typeof opts.fusionMode === 'number' ? opts.fusionMode : 0;
      const fusionAmount = typeof opts.fusionAmount === 'number' ? opts.fusionAmount : 0.0;
      const preset2Id = opts.preset2Id || null;
      const intensity2 = typeof opts.intensity2 === 'number' ? opts.intensity2 : 0.0;

      const st = computeTransformState(
        this.sourceWidth,
        this.sourceHeight,
        cropMode,
        zoom,
        angle,
        cropOffset
      );

      if (this.previewCanvas.width !== st.outW || this.previewCanvas.height !== st.outH) {
        this.previewCanvas.width = st.outW;
        this.previewCanvas.height = st.outH;
      }

      const preset = this.presetMap[presetId] || FILM_PRESETS[0];
      const preset2 = preset2Id ? (this.presetMap[preset2Id] || null) : null;
      const pipe = this.previewPipe;
      const gl = pipe.gl;

      gl.viewport(0, 0, st.outW, st.outH);
      gl.useProgram(pipe.program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pipe.imageTexture);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, pipe.lutTextures[preset.id]);

      if (preset2) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, pipe.lutTextures[preset2.id]);
        gl.uniform1f(pipe.uniforms.hasSecondLut, 1.0);
        gl.uniform1f(pipe.uniforms.intensity2, intensity2);
        gl.uniform1f(pipe.uniforms.halation2, preset2.halation);
        const t2 = preset2.halationTint || [1.0, 0.28, 0.05];
        gl.uniform3f(pipe.uniforms.halationTint2, t2[0], t2[1], t2[2]);
      } else {
        gl.uniform1f(pipe.uniforms.hasSecondLut, 0.0);
        gl.uniform1f(pipe.uniforms.intensity2, 0.0);
        gl.uniform1f(pipe.uniforms.halation2, 0.0);
        gl.uniform3f(pipe.uniforms.halationTint2, 1.0, 0.28, 0.05);
      }

      gl.uniform1f(pipe.uniforms.intensity, intensity);
      gl.uniform1f(pipe.uniforms.compareOriginal, compareOriginal ? 1.0 : 0.0);
      gl.uniform1f(pipe.uniforms.grain, preset2 ? Math.max(preset.grain, preset2.grain * intensity2) : preset.grain);
      gl.uniform1f(pipe.uniforms.halation, preset.halation);
      const hTint = preset.halationTint || [1.0, 0.28, 0.05];
      gl.uniform3f(pipe.uniforms.halationTint, hTint[0], hTint[1], hTint[2]);
      gl.uniform2f(pipe.uniforms.fullImageSize, this.sourceWidth, this.sourceHeight);
      gl.uniform2f(pipe.uniforms.tileSize, this.sourceWidth, this.sourceHeight);

      gl.uniform2f(pipe.uniforms.uvCenter, st.uvCenter[0], st.uvCenter[1]);
      gl.uniform2f(pipe.uniforms.uvAxisX, st.uvAxisX[0], st.uvAxisX[1]);
      gl.uniform2f(pipe.uniforms.uvAxisY, st.uvAxisY[0], st.uvAxisY[1]);
      gl.uniform2f(pipe.uniforms.fullUvCenter, st.uvCenter[0], st.uvCenter[1]);
      gl.uniform2f(pipe.uniforms.fullUvAxisX, st.uvAxisX[0], st.uvAxisX[1]);
      gl.uniform2f(pipe.uniforms.fullUvAxisY, st.uvAxisY[0], st.uvAxisY[1]);

      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, pipe.maskTexture);
      const denoiseVal = typeof opts.denoise === 'number' ? opts.denoise : (aiActive ? aiProfile.autoDenoise : 0.0);
      const sharpStr = typeof opts.sharpStrength === 'number' ? opts.sharpStrength : 0.0;
      const deblurStr = typeof opts.deblurStrength === 'number' ? opts.deblurStrength : 0.0;
      const hasPaintMask = opts.hasPaintMask ? 1.0 : 0.0;
      const mDir = (aiProfile && aiProfile.motionDir) ? aiProfile.motionDir : [1.0, 0.0];
      const mCoh = (aiProfile && typeof aiProfile.motionCoherence === 'number') ? aiProfile.motionCoherence : 0.0;
      const aiAutoSharp = aiActive ? (aiProfile.autoSharp || 0.0) : 0.0;
      const showTint = typeof opts.showMaskTint === 'number' ? opts.showMaskTint : 0.0;
      gl.uniform1f(pipe.uniforms.aiDenoise, denoiseVal);
      gl.uniform1f(pipe.uniforms.sharpStrength, sharpStr);
      gl.uniform1f(pipe.uniforms.deblurStrength, deblurStr);
      gl.uniform2f(pipe.uniforms.motionDir, mDir[0], mDir[1]);
      gl.uniform1f(pipe.uniforms.motionCoherence, mCoh);
      gl.uniform1f(pipe.uniforms.hasPaintMask, hasPaintMask);
      gl.uniform1f(pipe.uniforms.aiAutoSharp, aiAutoSharp);
      gl.uniform1f(pipe.uniforms.showMaskTint, showTint);

      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, pipe.image2Texture);
      gl.uniform1f(pipe.uniforms.fusionMode, fusionMode);
      gl.uniform1f(pipe.uniforms.fusionAmount, fusionAmount);
      gl.uniform1f(pipe.uniforms.colorSat, colorSat);

      const sPop = typeof opts.subjectPop === 'number' ? opts.subjectPop : 0.0;
      const sCtrX = (aiProfile && typeof aiProfile.subjectX === 'number') ? aiProfile.subjectX : 0.5;
      const sCtrY = (aiProfile && typeof aiProfile.subjectY === 'number') ? aiProfile.subjectY : 0.5;
      const sSky = typeof opts.skyDrama === 'number' ? opts.skyDrama : 0.0;
      const sFg = typeof opts.foregroundAnchor === 'number' ? opts.foregroundAnchor : 0.0;
      const sOrton = typeof opts.ortonGlow === 'number' ? opts.ortonGlow : 0.0;
      const sRadial = typeof opts.radialLight === 'number' ? opts.radialLight : 0.0;
      gl.uniform1f(pipe.uniforms.subjectPop, sPop);
      gl.uniform2f(pipe.uniforms.subjectCenter, sCtrX, sCtrY);
      gl.uniform1f(pipe.uniforms.skyDrama, sSky);
      gl.uniform1f(pipe.uniforms.foregroundAnchor, sFg);
      gl.uniform1f(pipe.uniforms.ortonGlow, sOrton);
      gl.uniform1f(pipe.uniforms.radialLight, sRadial);

      gl.uniform1f(pipe.uniforms.fxGlow, typeof opts.fxGlow === 'number' ? opts.fxGlow : 0.0);
      gl.uniform1f(pipe.uniforms.fxMotionBlur, typeof opts.fxMotionBlur === 'number' ? opts.fxMotionBlur : 0.0);
      gl.uniform1f(pipe.uniforms.fxMotionAngle, typeof opts.fxMotionAngle === 'number' ? opts.fxMotionAngle : 0.0);
      gl.uniform1f(pipe.uniforms.fxHdr, typeof opts.fxHdr === 'number' ? opts.fxHdr : 0.0);
      gl.uniform1f(pipe.uniforms.fxFilm, typeof opts.fxFilm === 'number' ? opts.fxFilm : 0.0);
      gl.uniform1f(pipe.uniforms.fxGrain, typeof opts.fxGrain === 'number' ? opts.fxGrain : -1.0);
      gl.uniform1f(pipe.uniforms.fxDream, typeof opts.fxDream === 'number' ? opts.fxDream : 0.0);
      gl.uniform1f(pipe.uniforms.fxGaussian, typeof opts.fxGaussian === 'number' ? opts.fxGaussian : 0.0);
      gl.uniform1f(pipe.uniforms.fxDoubleExp, typeof opts.fxDoubleExp === 'number' ? opts.fxDoubleExp : 0.0);

      applyAIUniforms(pipe, preset, aiProfile, aiLightStrength, aiDarkStrength);
      applyLookUniforms(pipe, preset, preset2, intensity2, opts, aiProfile, aiLightStrength, aiDarkStrength);
      applyEditorialUniforms(pipe, opts);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return st;
    }

    renderPresetThumbnails(img, size, aiProfile, aiLightOrMode, aiDarkOrStrength, colorSat) {
      const dim = size || 120;
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const crop = Math.min(natW, natH);
      const sx = ((natW - crop) * 0.5) | 0;
      const sy = ((natH - crop) * 0.5) | 0;

      this._scratchCanvas.width = dim;
      this._scratchCanvas.height = dim;
      this._scratchCtx.drawImage(img, sx, sy, crop, crop, 0, 0, dim, dim);

      this._thumbCanvas.width = dim;
      this._thumbCanvas.height = dim;

      const pipe = this._thumbPipe;
      const gl = pipe.gl;
      gl.viewport(0, 0, dim, dim);
      gl.useProgram(pipe.program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pipe.imageTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this._scratchCanvas);

      const { light: aiLightStrength, dark: aiDarkStrength } = resolveAIStrengths(aiLightOrMode, aiDarkOrStrength);
      const useAI = (aiLightStrength > 0.005 || aiDarkStrength > 0.005) && !!aiProfile;
      const cSat = typeof colorSat === 'number' ? colorSat : 1.0;
      const results = {};
      for (let i = 0; i < FILM_PRESETS.length; i++) {
        const preset = FILM_PRESETS[i];
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, pipe.lutTextures[preset.id]);

        gl.uniform1f(pipe.uniforms.intensity, 1.0);
        gl.uniform1f(pipe.uniforms.hasSecondLut, 0.0);
        gl.uniform1f(pipe.uniforms.intensity2, 0.0);
        gl.uniform1f(pipe.uniforms.compareOriginal, 0.0);
        gl.uniform1f(pipe.uniforms.grain, preset.grain * 0.4);
        gl.uniform1f(pipe.uniforms.halation, preset.halation);
        const hTint = preset.halationTint || [1.0, 0.28, 0.05];
        gl.uniform3f(pipe.uniforms.halationTint, hTint[0], hTint[1], hTint[2]);
        gl.uniform1f(pipe.uniforms.halation2, 0.0);
        gl.uniform3f(pipe.uniforms.halationTint2, 1.0, 0.28, 0.05);
        gl.uniform2f(pipe.uniforms.fullImageSize, natW, natH);
        gl.uniform2f(pipe.uniforms.tileSize, crop, crop);

        gl.uniform2f(pipe.uniforms.uvCenter, 0.5, 0.5);
        gl.uniform2f(pipe.uniforms.uvAxisX, 1.0, 0.0);
        gl.uniform2f(pipe.uniforms.uvAxisY, 0.0, 1.0);
        gl.uniform2f(pipe.uniforms.fullUvCenter, (sx + crop * 0.5) / natW, (sy + crop * 0.5) / natH);
        gl.uniform2f(pipe.uniforms.fullUvAxisX, crop / natW, 0.0);
        gl.uniform2f(pipe.uniforms.fullUvAxisY, 0.0, crop / natH);

        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, pipe.maskTexture);
        gl.uniform1f(pipe.uniforms.aiDenoise, useAI ? (aiProfile.autoDenoise || 0.0) : 0.0);
        gl.uniform1f(pipe.uniforms.sharpStrength, 0.0);
        gl.uniform1f(pipe.uniforms.deblurStrength, 0.0);
        gl.uniform2f(pipe.uniforms.motionDir, 1.0, 0.0);
        gl.uniform1f(pipe.uniforms.motionCoherence, 0.0);
        gl.uniform1f(pipe.uniforms.hasPaintMask, 0.0);
        gl.uniform1f(pipe.uniforms.aiAutoSharp, useAI ? (aiProfile.autoSharp || 0.0) : 0.0);
        gl.uniform1f(pipe.uniforms.showMaskTint, 0.0);

        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, pipe.image2Texture);
        gl.uniform1f(pipe.uniforms.fusionMode, 0.0);
        gl.uniform1f(pipe.uniforms.fusionAmount, 0.0);
        gl.uniform1f(pipe.uniforms.colorSat, cSat);

        const ds = preset.defaultSpatial || {};
        gl.uniform1f(pipe.uniforms.subjectPop, ds.subjectPop || 0.0);
        gl.uniform2f(pipe.uniforms.subjectCenter, (aiProfile && aiProfile.subjectX) || 0.5, (aiProfile && aiProfile.subjectY) || 0.5);
        gl.uniform1f(pipe.uniforms.skyDrama, ds.skyDrama || 0.0);
        gl.uniform1f(pipe.uniforms.foregroundAnchor, ds.foregroundAnchor || 0.0);
        gl.uniform1f(pipe.uniforms.ortonGlow, ds.ortonGlow || 0.0);
        gl.uniform1f(pipe.uniforms.radialLight, ds.radialLight || 0.0);
        gl.uniform1f(pipe.uniforms.fxGlow, 0.0);
        gl.uniform1f(pipe.uniforms.fxMotionBlur, 0.0);
        gl.uniform1f(pipe.uniforms.fxMotionAngle, 0.0);
        gl.uniform1f(pipe.uniforms.fxHdr, 0.0);
        gl.uniform1f(pipe.uniforms.fxFilm, 0.0);
        gl.uniform1f(pipe.uniforms.fxGrain, -1.0);
        gl.uniform1f(pipe.uniforms.fxDream, 0.0);
        gl.uniform1f(pipe.uniforms.fxGaussian, 0.0);
        gl.uniform1f(pipe.uniforms.fxDoubleExp, 0.0);

        applyAIUniforms(pipe, preset, aiProfile, aiLightStrength, aiDarkStrength);
        applyLookUniforms(pipe, preset, null, 0.0, null, aiProfile, aiLightStrength, aiDarkStrength);

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        results[preset.id] = this._thumbCanvas.toDataURL('image/jpeg', 0.82);
      }

      this._scratchCanvas.width = 1;
      this._scratchCanvas.height = 1;
      return results;
    }

    exportFullResolution(img, presetId, intensity, qualityOrOptions) {
      const opts = typeof qualityOrOptions === 'object' && qualityOrOptions !== null
        ? qualityOrOptions
        : { quality: qualityOrOptions };

      const q = typeof opts.quality === 'number' ? opts.quality : 0.95;
      const exportProfile = opts.exportProfile || 'social';
      const cropMode = opts.cropMode || 'original';
      const zoom = typeof opts.zoom === 'number' ? opts.zoom : 1.0;
      const angle = typeof opts.angle === 'number' ? opts.angle : 0.0;
      const cropOffset = opts.cropOffset || { x: 0, y: 0 };
      const aiProfile = profileForRender(opts);
      const { light: aiLightStrength, dark: aiDarkStrength } = resolveAIStrengths(opts);
      const aiActive = (aiLightStrength > 0.005 || aiDarkStrength > 0.005) && !!aiProfile;
      const colorSat = typeof opts.colorSat === 'number' ? opts.colorSat : 1.0;
      const fusionImg = opts.fusionImg || null;
      const fusionMode = (fusionImg && typeof opts.fusionMode === 'number') ? opts.fusionMode : 0;
      const fusionAmount = fusionMode > 0 && typeof opts.fusionAmount === 'number' ? opts.fusionAmount : 0.0;
      const preset2Id = opts.preset2Id || null;
      const intensity2 = typeof opts.intensity2 === 'number' ? opts.intensity2 : 0.0;
      const sharpStrength = typeof opts.sharpStrength === 'number' ? opts.sharpStrength : 0.0;
      const deblurStrength = typeof opts.deblurStrength === 'number' ? opts.deblurStrength : 0.0;
      const sharpMaskCanvas = opts.sharpMaskCanvas || null;
      const hasPaintMask = (opts.hasPaintMask && sharpMaskCanvas) ? 1.0 : 0.0;
      const mDir = (aiProfile && aiProfile.motionDir) ? aiProfile.motionDir : [1.0, 0.0];
      const mCoh = (aiProfile && typeof aiProfile.motionCoherence === 'number') ? aiProfile.motionCoherence : 0.0;
      const denoiseVal = typeof opts.denoise === 'number' ? opts.denoise : (aiActive ? (aiProfile.autoDenoise || 0.0) : 0.0);
      const aiAutoSharp = aiActive ? (aiProfile.autoSharp || 0.0) : 0.0;
      const subjectPop = typeof opts.subjectPop === 'number' ? opts.subjectPop : 0.0;
      const subjectCenterX = (aiProfile && typeof aiProfile.subjectX === 'number') ? aiProfile.subjectX : 0.5;
      const subjectCenterY = (aiProfile && typeof aiProfile.subjectY === 'number') ? aiProfile.subjectY : 0.5;
      const skyDrama = typeof opts.skyDrama === 'number' ? opts.skyDrama : 0.0;
      const foregroundAnchor = typeof opts.foregroundAnchor === 'number' ? opts.foregroundAnchor : 0.0;
      const ortonGlow = typeof opts.ortonGlow === 'number' ? opts.ortonGlow : 0.0;
      const radialLight = typeof opts.radialLight === 'number' ? opts.radialLight : 0.0;
      const fxGlow = typeof opts.fxGlow === 'number' ? opts.fxGlow : 0.0;
      const fxMotionBlur = typeof opts.fxMotionBlur === 'number' ? opts.fxMotionBlur : 0.0;
      const fxMotionAngle = typeof opts.fxMotionAngle === 'number' ? opts.fxMotionAngle : 0.0;
      const fxHdr = typeof opts.fxHdr === 'number' ? opts.fxHdr : 0.0;
      const fxFilm = typeof opts.fxFilm === 'number' ? opts.fxFilm : 0.0;
      const fxGrain = typeof opts.fxGrain === 'number' ? opts.fxGrain : -1.0;
      const fxDream = typeof opts.fxDream === 'number' ? opts.fxDream : 0.0;
      const fxGaussian = typeof opts.fxGaussian === 'number' ? opts.fxGaussian : 0.0;
      const fxDoubleExp = typeof opts.fxDoubleExp === 'number' ? opts.fxDoubleExp : 0.0;

      const preset = this.presetMap[presetId] || FILM_PRESETS[0];
      const preset2 = preset2Id ? (this.presetMap[preset2Id] || null) : null;
      const fullW = img.naturalWidth || img.width;
      const fullH = img.naturalHeight || img.height;

      const st = computeTransformState(fullW, fullH, cropMode, zoom, angle, cropOffset);
      const outW = st.outW;
      const outH = st.outH;

      const outputCanvas = document.createElement('canvas');
      outputCanvas.width = outW;
      outputCanvas.height = outH;
      const outCtx = outputCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      if (!outCtx) throw new Error('No hay memoria suficiente para exportar a esta resolución.');
      if (opts.flipH) outCtx.setTransform(-1, 0, 0, 1, outW, 0);

      const glCanvas = document.createElement('canvas');
      const exportLuts = { [preset.id]: this.lutDataMap[preset.id] };
      if (preset2) exportLuts[preset2.id] = this.lutDataMap[preset2.id];
      let exportPipe;
      try {
        exportPipe = createGLPipeline(glCanvas, exportLuts, true);
      } catch (e) {
        outputCanvas.width = 0;
        outputCanvas.height = 0;
        return Promise.reject(e);
      }

      const gl = exportPipe.gl;
      const maxTex = exportPipe.maxTextureSize;

      const minDim = Math.min(fullW, fullH);
      const hasHalo = preset.halation > 0.001 || (preset2 && preset2.halation > 0.001 && intensity2 > 0.001);
      const haloRadPx = Math.min(112, Math.max(6, minDim * 0.018));
      const haloPad = hasHalo ? Math.min(128, Math.ceil(haloRadPx) + 12) : 0;
      const aiRadPx = Math.min(48, Math.max(4, minDim * 0.012));
      const aiPad = aiActive ? Math.min(64, Math.ceil(aiRadPx) + 8) : 0;
      const ortonRadPx = Math.min(56, Math.max(5, minDim * 0.015));
      const ortonPad = ortonGlow > 0.005 ? Math.min(72, Math.ceil(ortonRadPx) + 8) : 0;
      const popPad = subjectPop > 0.005 ? 16 : 0;
      const sharpPad = sharpStrength > 0.01 || deblurStrength > 0.01 || aiAutoSharp > 0.01 || denoiseVal > 0.01 || fusionMode === 1 ? 32 : 0;
      const fxPad = (fxGlow > 0.005 || fxMotionBlur > 0.005 || fxDream > 0.005 || fxGaussian > 0.005 || fxHdr > 0.005) ? Math.min(72, Math.ceil(minDim * 0.022) + 8) : 0;
      const v13Look = resolveV13Look(preset, preset2, intensity2, opts, aiProfile, aiLightStrength, aiDarkStrength);
      const clarityRadPx = Math.min(4.5, Math.max(1.5, minDim * 0.0022));
      const clarityPad = v13Look.clarity > 0.005 ? Math.min(24, Math.ceil(clarityRadPx * 1.9) + 6) : 0;
      const sweepPad = opts.editorialMode === 2 ? Math.ceil(Math.min(320, minDim * 0.055)) + 2 : 0;
      const pad = Math.max(haloPad, aiPad, ortonPad, popPad, sharpPad, fxPad, clarityPad, sweepPad);

      const maxTileWithPad = Math.min(2048, maxTex);
      const tileCore = Math.max(256, maxTileWithPad - pad * 2);

      const stageCanvas = document.createElement('canvas');
      const stageCtx = stageCanvas.getContext('2d', { alpha: false });
      const stage2Canvas = fusionMode > 0 ? document.createElement('canvas') : null;
      const stage2Ctx = stage2Canvas ? stage2Canvas.getContext('2d', { alpha: false }) : null;

      try {
        gl.useProgram(exportPipe.program);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, exportPipe.lutTextures[preset.id]);

        if (preset2) {
          gl.activeTexture(gl.TEXTURE2);
          gl.bindTexture(gl.TEXTURE_2D, exportPipe.lutTextures[preset2.id]);
          gl.uniform1f(exportPipe.uniforms.hasSecondLut, 1.0);
          gl.uniform1f(exportPipe.uniforms.intensity2, intensity2);
          gl.uniform1f(exportPipe.uniforms.halation2, preset2.halation);
          const t2 = preset2.halationTint || [1.0, 0.28, 0.05];
          gl.uniform3f(exportPipe.uniforms.halationTint2, t2[0], t2[1], t2[2]);
        } else {
          gl.uniform1f(exportPipe.uniforms.hasSecondLut, 0.0);
          gl.uniform1f(exportPipe.uniforms.intensity2, 0.0);
          gl.uniform1f(exportPipe.uniforms.halation2, 0.0);
          gl.uniform3f(exportPipe.uniforms.halationTint2, 1.0, 0.28, 0.05);
        }

        gl.uniform1f(exportPipe.uniforms.intensity, intensity);
        gl.uniform1f(exportPipe.uniforms.compareOriginal, 0.0);
        gl.uniform1f(exportPipe.uniforms.grain, preset2 ? Math.max(preset.grain, preset2.grain * intensity2) : preset.grain);
        gl.uniform1f(exportPipe.uniforms.halation, preset.halation);
        const hTint = preset.halationTint || [1.0, 0.28, 0.05];
        gl.uniform3f(exportPipe.uniforms.halationTint, hTint[0], hTint[1], hTint[2]);
        gl.uniform2f(exportPipe.uniforms.fullImageSize, fullW, fullH);

        gl.uniform2f(exportPipe.uniforms.uvCenter, 0.5, 0.5);
        gl.uniform2f(exportPipe.uniforms.uvAxisX, 1.0, 0.0);
        gl.uniform2f(exportPipe.uniforms.uvAxisY, 0.0, 1.0);

        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, exportPipe.maskTexture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        if (sharpMaskCanvas) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sharpMaskCanvas);
        }
        gl.uniform1f(exportPipe.uniforms.aiDenoise, denoiseVal);
        gl.uniform1f(exportPipe.uniforms.sharpStrength, sharpStrength);
        gl.uniform1f(exportPipe.uniforms.deblurStrength, deblurStrength);
        gl.uniform2f(exportPipe.uniforms.motionDir, mDir[0], mDir[1]);
        gl.uniform1f(exportPipe.uniforms.motionCoherence, mCoh);
        gl.uniform1f(exportPipe.uniforms.hasPaintMask, hasPaintMask);
        gl.uniform1f(exportPipe.uniforms.aiAutoSharp, aiAutoSharp);
        gl.uniform1f(exportPipe.uniforms.showMaskTint, 0.0);

        gl.uniform1f(exportPipe.uniforms.fusionMode, fusionMode);
        gl.uniform1f(exportPipe.uniforms.fusionAmount, fusionAmount);
        gl.uniform1f(exportPipe.uniforms.colorSat, colorSat);

        gl.uniform1f(exportPipe.uniforms.subjectPop, subjectPop);
        gl.uniform2f(exportPipe.uniforms.subjectCenter, subjectCenterX, subjectCenterY);
        gl.uniform1f(exportPipe.uniforms.skyDrama, skyDrama);
        gl.uniform1f(exportPipe.uniforms.foregroundAnchor, foregroundAnchor);
        gl.uniform1f(exportPipe.uniforms.ortonGlow, ortonGlow);
        gl.uniform1f(exportPipe.uniforms.radialLight, radialLight);
        gl.uniform1f(exportPipe.uniforms.fxGlow, fxGlow);
        gl.uniform1f(exportPipe.uniforms.fxMotionBlur, fxMotionBlur);
        gl.uniform1f(exportPipe.uniforms.fxMotionAngle, fxMotionAngle);
        gl.uniform1f(exportPipe.uniforms.fxHdr, fxHdr);
        gl.uniform1f(exportPipe.uniforms.fxFilm, fxFilm);
        gl.uniform1f(exportPipe.uniforms.fxGrain, fxGrain);
        gl.uniform1f(exportPipe.uniforms.fxDream, fxDream);
        gl.uniform1f(exportPipe.uniforms.fxGaussian, fxGaussian);
        gl.uniform1f(exportPipe.uniforms.fxDoubleExp, fxDoubleExp);

        applyAIUniforms(exportPipe, preset, aiProfile, aiLightStrength, aiDarkStrength);
        // Reflect the assembled output, so pixels on opposite tiles swap places.
        applyManualToneUniforms(exportPipe, { ...opts, flipH: false });
        applyEditorialUniforms(exportPipe, opts);
        gl.uniform1f(exportPipe.uniforms.localClarity, v13Look.clarity);
        gl.uniform1f(exportPipe.uniforms.highlightRolloff, v13Look.rolloff);

        const tilesX = Math.max(1, Math.ceil(outW / tileCore));
        const tilesY = Math.max(1, Math.ceil(outH / tileCore));
        const totalTiles = tilesX * tilesY;
        let doneTiles = 0;

        for (let dy = 0; dy < outH; dy += tileCore) {
          const th = Math.min(tileCore, outH - dy);
          for (let dx = 0; dx < outW; dx += tileCore) {
            const tw = Math.min(tileCore, outW - dx);
            const sw = tw + pad * 2;
            const sh = th + pad * 2;

            stageCanvas.width = sw;
            stageCanvas.height = sh;

            // Affine draw of rotated/zoomed/cropped source onto stageCanvas
            stageCtx.save();
            stageCtx.fillStyle = '#0A0A0B';
            stageCtx.fillRect(0, 0, sw, sh);
            stageCtx.translate(pad + outW * 0.5 - dx, pad + outH * 0.5 - dy);
            stageCtx.rotate(-st.rad);
            stageCtx.translate(-st.cx, -st.cy);
            stageCtx.drawImage(img, 0, 0);
            stageCtx.restore();

            // Clamp outer padding when on image perimeter so halation/local luma never darken borders
            if (dx === 0 && pad > 0) {
              stageCtx.drawImage(stageCanvas, pad, 0, 1, sh, 0, 0, pad, sh);
            }
            if (dx + tw >= outW && pad > 0) {
              stageCtx.drawImage(stageCanvas, pad + tw - 1, 0, 1, sh, pad + tw, 0, pad, sh);
            }
            if (dy === 0 && pad > 0) {
              stageCtx.drawImage(stageCanvas, 0, pad, sw, 1, 0, 0, sw, pad);
            }
            if (dy + th >= outH && pad > 0) {
              stageCtx.drawImage(stageCanvas, 0, pad + th - 1, sw, 1, 0, pad + th, sw, pad);
            }

            if (glCanvas.width !== sw || glCanvas.height !== sh) {
              glCanvas.width = sw;
              glCanvas.height = sh;
            }
            gl.viewport(0, 0, sw, sh);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, exportPipe.imageTexture);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stageCanvas);

            if (stage2Canvas && fusionImg) {
              const fW2 = fusionImg.naturalWidth || fusionImg.width;
              const fH2 = fusionImg.naturalHeight || fusionImg.height;
              const fScale = Math.max(fullW / fW2, fullH / fH2);
              const fDw = fW2 * fScale;
              const fDh = fH2 * fScale;
              const fDx = (fullW - fDw) * 0.5;
              const fDy = (fullH - fDh) * 0.5;

              stage2Canvas.width = sw;
              stage2Canvas.height = sh;
              stage2Ctx.save();
              stage2Ctx.fillStyle = '#0A0A0B';
              stage2Ctx.fillRect(0, 0, sw, sh);
              stage2Ctx.translate(pad + outW * 0.5 - dx, pad + outH * 0.5 - dy);
              stage2Ctx.rotate(-st.rad);
              stage2Ctx.translate(-st.cx, -st.cy);
              stage2Ctx.drawImage(fusionImg, fDx, fDy, fDw, fDh);
              stage2Ctx.restore();

              gl.activeTexture(gl.TEXTURE4);
              gl.bindTexture(gl.TEXTURE_2D, exportPipe.image2Texture);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stage2Canvas);
            }

            // Map this tile back into original source [0, 1] UV space
            const dxC = (dx + tw * 0.5) - outW * 0.5;
            const dyC = (dy + th * 0.5) - outH * 0.5;
            const fullCx = (st.cx + dxC * st.cosA - dyC * st.sinA) / fullW;
            const fullCy = (st.cy + dxC * st.sinA + dyC * st.cosA) / fullH;

            gl.uniform2f(exportPipe.uniforms.tileSize, sw, sh);
            gl.uniform2f(exportPipe.uniforms.fullUvCenter, fullCx, fullCy);
            gl.uniform2f(exportPipe.uniforms.fullUvAxisX, (sw * st.cosA) / fullW, (sw * st.sinA) / fullH);
            gl.uniform2f(exportPipe.uniforms.fullUvAxisY, (-sh * st.sinA) / fullW, (sh * st.cosA) / fullH);

            gl.drawArrays(gl.TRIANGLES, 0, 6);
            if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) {
              throw new Error('No se pudo renderizar la foto a esta resolución.');
            }

            outCtx.drawImage(glCanvas, pad, pad, tw, th, dx, dy, tw, th);
            doneTiles += 1;
            if (typeof opts.onProgress === 'function') {
              opts.onProgress((doneTiles / totalTiles) * 100);
            }
          }
        }
      } catch (err) {
        outputCanvas.width = 0;
        outputCanvas.height = 0;
        throw err;
      } finally {
        stageCanvas.width = 0;
        stageCanvas.height = 0;
        if (stage2Canvas) {
          stage2Canvas.width = 0;
          stage2Canvas.height = 0;
        }
        gl.deleteTexture(exportPipe.imageTexture);
        gl.deleteTexture(exportPipe.maskTexture);
        gl.deleteTexture(exportPipe.image2Texture);
        gl.deleteTexture(exportPipe.editorialTexture);
        for (const texture of Object.values(exportPipe.lutTextures)) gl.deleteTexture(texture);
        gl.deleteBuffer(exportPipe.posBuffer);
        gl.deleteProgram(exportPipe.program);
        const loseCtx = gl.getExtension('WEBGL_lose_context');
        if (loseCtx) loseCtx.loseContext();
        glCanvas.width = 0;
        glCanvas.height = 0;
      }

      outCtx.resetTransform();
      if (exportProfile === '__layer_canvas__') {
        return outputCanvas;
      }
      return finalizeSocialCanvasExport(outputCanvas, outW, outH, exportProfile, q, opts.branding, !!opts.forceScreenSharpen);
    }
  }

  function computeSocialDimensions(outW, outH, exportProfile) {
    if (exportProfile === 'original' || exportProfile === 'png') {
      return { width: outW, height: outH, scaled: false };
    }
    const isVertical = outH > outW;
    const maxW = isVertical ? 1440 : 2048;
    const maxH = 2048;
    const scale = Math.min(1.0, maxW / outW, maxH / outH);
    if (scale >= 0.999) {
      return { width: outW, height: outH, scaled: false };
    }
    return {
      width: Math.max(16, Math.round(outW * scale)),
      height: Math.max(16, Math.round(outH * scale)),
      scaled: true
    };
  }

  function resampleCanvasHighQuality(srcCanvas, targetW, targetH) {
    let cur = srcCanvas;
    let curW = srcCanvas.naturalWidth || srcCanvas.width;
    let curH = srcCanvas.naturalHeight || srcCanvas.height;

    while (curW > targetW || curH > targetH) {
      const nextW = curW * 0.5 > targetW ? Math.round(curW * 0.5) : targetW;
      const nextH = curH * 0.5 > targetH ? Math.round(curH * 0.5) : targetH;
      const next = document.createElement('canvas');
      next.width = nextW;
      next.height = nextH;
      const ctx = next.getContext('2d', { alpha: false });
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(cur, 0, 0, curW, curH, 0, 0, nextW, nextH);
      if (cur !== srcCanvas) {
        cur.width = 0;
        cur.height = 0;
      }
      cur = next;
      curW = nextW;
      curH = nextH;
    }
    return cur;
  }

  function applyScreenOutputSharpen(canvas, amount) {
    const w = canvas.width;
    const h = canvas.height;
    if (w < 8 || h < 8 || amount <= 0.01) return;

    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;
    let lum = new Float32Array(total);

    for (let i = 0, p = 0; i < total; i++, p += 4) {
      lum[i] = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
    }

    const gain = amount * 1.45;
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        const blurLum = (
          lum[i - w - 1] + 2.0 * lum[i - w] + lum[i - w + 1] +
          2.0 * lum[i - 1] + 4.0 * lum[i] + 2.0 * lum[i + 1] +
          lum[i + w - 1] + 2.0 * lum[i + w] + lum[i + w + 1]
        ) * 0.0625;

        const delta = (lum[i] - blurLum) * gain;
        if (Math.abs(delta) <= 2.2) continue;
        const boost = clamp(delta, -11.0, 11.0);
        const p = i * 4;
        data[p]     = clamp(Math.round(data[p] + boost), 0, 255);
        data[p + 1] = clamp(Math.round(data[p + 1] + boost), 0, 255);
        data[p + 2] = clamp(Math.round(data[p + 2] + boost), 0, 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
    lum = null;
  }

  function canvasToJpegBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('No se pudo generar el archivo JPEG.'));
          }
        },
        'image/jpeg',
        quality
      );
    });
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('No se pudo generar el archivo PNG sin pérdida.'));
          }
        },
        'image/png'
      );
    });
  }

  const SONY_BODY_ALIASES = {
    'ILCE-7RM3': 'SONY A7R III',
    'ILCE-7RM3A': 'SONY A7R III',
    'ILCE-7RM4': 'SONY A7R IV',
    'ILCE-7RM4A': 'SONY A7R IV',
    'ILCE-7RM5': 'SONY A7R V',
    'ILCE-7M3': 'SONY A7 III',
    'ILCE-7M4': 'SONY A7 IV',
    'ILCE-7C': 'SONY A7C',
    'ILCE-7CM2': 'SONY A7C II',
    'ILCE-7CR': 'SONY A7CR',
    'ILCE-9': 'SONY A9',
    'ILCE-9M2': 'SONY A9 II',
    'ILCE-9M3': 'SONY A9 III',
    'ILCE-1': 'SONY A1'
  };

  function formatExifMetadata(exif, fallbackTimestamp) {
    const e = exif || {};
    let dateStr = e.dateFormatted || '';
    if (!dateStr && e.dateTimeOriginal) {
      const m = String(e.dateTimeOriginal).match(/(\d{4})[:\-/.](\d{2})[:\-/.](\d{2})/);
      if (m) dateStr = `${m[1]}.${m[2]}.${m[3]}`;
    }
    if (!dateStr) {
      const d = fallbackTimestamp ? new Date(fallbackTimestamp) : new Date();
      if (!isNaN(d.getTime())) {
        const yy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        dateStr = `${yy}.${mm}.${dd}`;
      }
    }

    const rawMake = (e.make || '').trim();
    const rawModel = (e.model || '').trim();
    const modelUp = rawModel.toUpperCase();
    let cameraStr = SONY_BODY_ALIASES[modelUp] || '';
    if (!cameraStr) {
      if (rawMake && rawModel) {
        cameraStr = modelUp.indexOf(rawMake.toUpperCase()) === 0
          ? rawModel.toUpperCase()
          : `${rawMake} ${rawModel}`.toUpperCase();
      } else {
        cameraStr = (rawModel || rawMake).toUpperCase();
      }
    }

    let lensStr = (e.lensModel || '').trim().replace(/\s+/g, ' ');
    const focal = typeof e.focalLength === 'number' && e.focalLength > 0 ? e.focalLength : 0;
    const focalStr = focal > 0 ? `${Math.round(focal)}mm` : '';
    if (!lensStr && focalStr) {
      lensStr = focalStr;
    }

    const gearLine = [cameraStr, lensStr].filter(Boolean).join(' · ');

    const exp = typeof e.exposureTime === 'number' && e.exposureTime > 0 ? e.exposureTime : 0;
    let shutterStr = '';
    if (exp > 0) {
      shutterStr = exp >= 1.0
        ? `${Number.isInteger(exp) ? exp : exp.toFixed(1)}s`
        : `1/${Math.max(1, Math.round(1.0 / exp))}s`;
    }
    const fNum = typeof e.fNumber === 'number' && e.fNumber > 0 ? e.fNumber : 0;
    const apertureStr = fNum > 0 ? `f/${Number(fNum.toFixed(1))}` : '';
    const iso = typeof e.iso === 'number' && e.iso > 0 ? Math.round(e.iso) : 0;
    const isoStr = iso > 0 ? `ISO ${iso}` : '';

    const paramsLine = [shutterStr, apertureStr, isoStr].filter(Boolean).join(' · ');
    const fullCaptionExif = [gearLine, focalStr && lensStr.indexOf(focalStr) === -1 ? focalStr : '', paramsLine]
      .filter(Boolean)
      .join(' · ');

    return {
      dateStr,
      cameraStr,
      lensStr,
      gearLine,
      focalStr,
      shutterStr,
      apertureStr,
      isoStr,
      paramsLine,
      fullCaptionExif
    };
  }

  function drawBlueDotStampOnCtx(ctx, boxX, boxY, boxW, boxH, customLogoImg, opacity) {
    if (!ctx || boxW < 8 || boxH < 8) return;
    const alpha = typeof opacity === 'number' ? opacity : 0.80;
    const refDim = Math.min(boxW, boxH);
    const insetX = Math.max(8, refDim * 0.028);
    const insetY = Math.max(8, refDim * 0.025);
    const anchorRight = boxX + boxW - insetX;
    const anchorBottom = boxY + boxH - insetY;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = Math.max(2, refDim * 0.006);
    ctx.shadowOffsetY = Math.max(0.5, refDim * 0.0012);

    if (customLogoImg && customLogoImg.complete && customLogoImg.naturalWidth > 0 && customLogoImg.naturalHeight > 0) {
      const targetH = Math.max(14, refDim * 0.056);
      const targetW = boxW * 0.24;
      const scale = Math.min(targetH / customLogoImg.naturalHeight, targetW / customLogoImg.naturalWidth);
      const w = Math.max(8, customLogoImg.naturalWidth * scale);
      const h = Math.max(8, customLogoImg.naturalHeight * scale);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(customLogoImg, anchorRight - w, anchorBottom - h, w, h);
      ctx.restore();
      return;
    }

    const fontSize = Math.max(11, refDim * 0.025);
    ctx.font = `400 ${fontSize.toFixed(1)}px Georgia, "Iowan Old Style", "Times New Roman", serif`;
    const label = 'BlueDot';
    const textW = ctx.measureText(label).width;
    const ringR = fontSize * 0.40;
    const gap = fontSize * 0.36;
    const centerY = anchorBottom - fontSize * 0.48;
    const ringCx = anchorRight - textW - gap - ringR;

    ctx.beginPath();
    ctx.arc(ringCx, centerY, ringR, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.2, fontSize * 0.085);
    ctx.strokeStyle = '#A7BAAA';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ringCx, centerY, Math.max(1.6, ringR * 0.34), 0, Math.PI * 2);
    ctx.fillStyle = '#758B7C';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F2EFEA';
    ctx.fillText(label, anchorRight - textW, centerY);

    ctx.restore();
  }

  function drawFittedMetaText(ctx, text, x, y, maxW, align, baseFontPx, fontFamily, color) {
    if (!text || maxW <= 8) return;
    let size = baseFontPx;
    ctx.font = `500 ${size.toFixed(1)}px ${fontFamily}`;
    while (ctx.measureText(text).width > maxW && size > baseFontPx * 0.62) {
      size *= 0.92;
      ctx.font = `500 ${size.toFixed(1)}px ${fontFamily}`;
    }
    let out = text;
    if (ctx.measureText(out).width > maxW) {
      while (out.length > 4 && ctx.measureText(out + '…').width > maxW) {
        out = out.slice(0, -1);
      }
      out = out + '…';
    }
    ctx.save();
    if ('letterSpacing' in ctx && text === 'BLUEDOT') {
      ctx.letterSpacing = '0.16em';
    }
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(out, x, y);
    ctx.restore();
  }

  function applyEditorialBrandingToCanvas(srcCanvas, branding) {
    if (!branding) return srcCanvas;
    const frameOn = !!branding.frameEnabled;
    const stampOn = branding.stampEnabled !== false;
    if (!frameOn && !stampOn) return srcCanvas;

    if (!frameOn) {
      const ctx = srcCanvas.getContext('2d', { alpha: false });
      drawBlueDotStampOnCtx(
        ctx,
        0,
        0,
        srcCanvas.width,
        srcCanvas.height,
        branding.customLogoImg,
        typeof branding.stampOpacity === 'number' ? branding.stampOpacity : 0.80
      );
      return srcCanvas;
    }

    const imgW = srcCanvas.width;
    const imgH = srcCanvas.height;
    const minDim = Math.min(imgW, imgH);
    const sidePad = Math.max(16, Math.round(minDim * 0.044));
    const topPad = Math.max(24, Math.round(minDim * 0.070));
    const botPad = Math.max(32, Math.round(minDim * 0.102));
    const outW = imgW + sidePad * 2;
    const outH = imgH + topPad + botPad;

    const framedCanvas = document.createElement('canvas');
    framedCanvas.width = outW;
    framedCanvas.height = outH;
    const ctx = framedCanvas.getContext('2d', { alpha: false });
    if (!ctx) {
      framedCanvas.width = 0;
      framedCanvas.height = 0;
      return srcCanvas;
    }

    const isGraphite = branding.frameStyle === 'graphite';
    ctx.fillStyle = isGraphite ? '#1B1D1E' : '#F4F1EA';
    ctx.fillRect(0, 0, outW, outH);

    // Inner perimeter hairline
    ctx.strokeStyle = isGraphite ? '#323638' : '#DDD6CA';
    ctx.lineWidth = Math.max(1, Math.round(minDim * 0.0012));
    ctx.strokeRect(sidePad - 0.5, topPad - 0.5, imgW + 1, imgH + 1);

    ctx.drawImage(srcCanvas, sidePad, topPad, imgW, imgH);

    // Stamp placed strictly inside the photo corner so it never collides with bottom-right EXIF params
    if (stampOn) {
      drawBlueDotStampOnCtx(
        ctx,
        sidePad,
        topPad,
        imgW,
        imgH,
        branding.customLogoImg,
        typeof branding.stampOpacity === 'number' ? branding.stampOpacity : 0.80
      );
    }

    const meta = formatExifMetadata(branding.exif, branding.fileLastModified);
    const topLeft = meta.dateStr || '';
    const topRight = (branding.frameTitle || '').trim();
    const botLeft = meta.gearLine || '';
    const botCenter = 'BLUEDOT';
    const botRight = meta.paramsLine || '';

    const mainCol = isGraphite ? '#EFECE6' : '#1B1D1E';
    const mutedCol = isGraphite ? '#8FA395' : '#6A6861';
    const centerCol = isGraphite ? '#D8C8B4' : '#1B1D1E';
    const monoFont = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    const sansFont = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

    const topFontPx = Math.max(9, minDim * 0.0175);
    const botFontPx = Math.max(9, minDim * 0.0185);
    const ctrFontPx = Math.max(8, minDim * 0.0160);
    const yTop = topPad * 0.54;
    const yBot = topPad + imgH + botPad * 0.54;

    drawFittedMetaText(ctx, topLeft, sidePad, yTop, imgW * 0.42, 'left', topFontPx, monoFont, mutedCol);
    if (topRight) {
      drawFittedMetaText(ctx, topRight, sidePad + imgW, yTop, imgW * 0.52, 'right', topFontPx, sansFont, mainCol);
    }

    drawFittedMetaText(ctx, botLeft, sidePad, yBot, imgW * 0.34, 'left', botFontPx, monoFont, mutedCol);
    drawFittedMetaText(ctx, botCenter, outW * 0.5, yBot, imgW * 0.28, 'center', ctrFontPx, monoFont, centerCol);
    drawFittedMetaText(ctx, botRight, sidePad + imgW, yBot, imgW * 0.34, 'right', botFontPx, monoFont, mainCol);

    srcCanvas.width = 0;
    srcCanvas.height = 0;
    return framedCanvas;
  }

  function renderEditorialStampPreview(overlayCanvas, customLogoImg, stampEnabled, opacity) {
    if (!overlayCanvas) return;
    if (!stampEnabled) {
      overlayCanvas.classList.add('is-hidden');
      overlayCanvas.width = 0;
      overlayCanvas.height = 0;
      return;
    }
    const w = overlayCanvas.width;
    const h = overlayCanvas.height;
    if (w < 8 || h < 8) return;
    const ctx = overlayCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    drawBlueDotStampOnCtx(ctx, 0, 0, w, h, customLogoImg, typeof opacity === 'number' ? opacity : 0.80);
    overlayCanvas.classList.remove('is-hidden');
  }

  async function finalizeSocialCanvasExport(outputCanvas, outW, outH, exportProfile, q, branding, forceScreenSharpen) {
    const target = computeSocialDimensions(outW, outH, exportProfile);
    let finalCanvas = outputCanvas;
    try {
      if (exportProfile !== 'png' && target.scaled) {
        finalCanvas = resampleCanvasHighQuality(outputCanvas, target.width, target.height);
        outputCanvas.width = 0;
        outputCanvas.height = 0;
        applyScreenOutputSharpen(finalCanvas, 0.28);
      } else if (exportProfile === 'social' && forceScreenSharpen) {
        applyScreenOutputSharpen(finalCanvas, 0.28);
      }
      finalCanvas = applyEditorialBrandingToCanvas(finalCanvas, branding);
      if (exportProfile === 'png') {
        return await canvasToPngBlob(finalCanvas);
      }
      const jpegQ = exportProfile === 'original' ? 1.0 : q;
      let blob = await canvasToJpegBlob(finalCanvas, jpegQ);
      if (exportProfile === 'social' && blob.size > 3.6 * 1024 * 1024) {
        const softer = await canvasToJpegBlob(finalCanvas, 0.91);
        if (softer) blob = softer;
      }
      return blob;
    } finally {
      finalCanvas.width = 0;
      finalCanvas.height = 0;
    }
  }

  BlueDotEngine.buildSmartAutoRecipe = buildSmartAutoRecipe;
  BlueDotEngine.refineSubjectFromVision = refineSubjectFromVision;
  BlueDotEngine.chooseWildlifeSubject = chooseWildlifeSubject;
  BlueDotEngine.buildCreativeSuggestions = buildCreativeSuggestions;
  BlueDotEngine.computeTransformState = computeTransformState;
  BlueDotEngine.computeCropRect = computeCropRect;
  BlueDotEngine.computeSmartOffsetForCrop = computeSmartOffsetForCrop;
  BlueDotEngine.computeSocialDimensions = computeSocialDimensions;
  BlueDotEngine.resampleCanvasHighQuality = resampleCanvasHighQuality;
  BlueDotEngine.generateLUTData = generateLUTData;
  BlueDotEngine.quickLooks = QUICK_LOOKS;
  BlueDotEngine.finalizeCanvasBlob = finalizeSocialCanvasExport;
  BlueDotEngine.formatExifMetadata = formatExifMetadata;
  BlueDotEngine.renderEditorialStampPreview = renderEditorialStampPreview;
  BlueDotEngine.applyEditorialBrandingToCanvas = applyEditorialBrandingToCanvas;
  global.FILM_PRESETS = FILM_PRESETS;

  // The canvas engine is always exposed as a *constructor* (never an object or
  // an instance). BlueDotEngine is the canonical name; the legacy alias points
  // to the very same class so an older cached controller that still calls
  // `new window.PaleDotEngine(...)` keeps working after the rename.
  global.BlueDotEngine = BlueDotEngine;
  if (typeof global.PaleDotEngine !== 'function') {
    global.PaleDotEngine = BlueDotEngine;
  }
})(window);
