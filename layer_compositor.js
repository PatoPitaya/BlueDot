/**
 * BlueDot — Non-Destructive Multi-Layer Compositor ("Capas")
 * Supports unlimited Adjustment Layers and Image Overlay Layers with:
 * - Visibility toggle, Opacity (0-100%), Blend Modes (Normal, Soft Light, Screen, Multiply, Overlay)
 * - Painted alpha layer masks anchored in full-image coordinates
 * - Reordering, Duplication, Deletion, and seamless 42.4 MP Master Export
 */
(function (global) {
  'use strict';

  const LAYER_BLEND_MODES = [
    { id: 'source-over', label: 'Normal' },
    { id: 'soft-light',  label: 'Soft Light' },
    { id: 'screen',      label: 'Screen' },
    { id: 'multiply',    label: 'Multiply' },
    { id: 'overlay',     label: 'Overlay' }
  ];

  const ADJUSTMENT_KEYS = [
    'presetId', 'intensity', 'preset2Id', 'intensity2',
    'aiLightStrength', 'aiDarkStrength', 'colorSat', 'sceneEdit', 'sceneMode', 'wildlifeSubject',
    'subjectPop', 'skyDrama', 'foregroundAnchor', 'ortonGlow', 'radialLight',
    'fxGlow', 'fxMotionBlur', 'fxMotionAngle', 'fxHdr', 'fxFilm',
    'fxGrain', 'fxDream', 'fxGaussian', 'fxDoubleExp',
    'editorialMode', 'editorialStrength', 'useVisionMask', 'eyeStrength', 'eyeRegions',
    'sharpStrength', 'deblurStrength', 'denoise',
    'exposure', 'contrast', 'shadowLift', 'highlightRecover',
    'warmth', 'tint', 'satWarm', 'satCool',
    'toneBlack', 'toneWhite', 'toneGamma', 'flipH'
  ];

  let nextLayerSeq = 1;

  function defaultSettings() {
    return {
      presetId: 'classic-chrome',
      intensity: 1.0,
      preset2Id: null,
      intensity2: 0.35,
      aiLightStrength: 1.0,
      sceneEdit: null,
      sceneMode: null,
      wildlifeSubject: null,
      aiDarkStrength: 0.0,
      colorSat: 1.0,
      subjectPop: 0.0,
      skyDrama: 0.0,
      foregroundAnchor: 0.0,
      ortonGlow: 0.0,
      radialLight: 0.0,
      fxGlow: 0.0,
      fxMotionBlur: 0.0,
      fxMotionAngle: 0.0,
      fxHdr: 0.0,
      fxFilm: 0.0,
      fxGrain: -1.0,
      fxDream: 0.0,
      fxGaussian: 0.0,
      fxDoubleExp: 0.0,
      editorialMode: 0,
      editorialStrength: 0,
      useVisionMask: false,
      eyeStrength: 0,
      eyeRegions: null,
      sharpStrength: 0.0,
      deblurStrength: 0.0,
      denoise: 0.0,
      exposure: 0.0,
      contrast: 1.0,
      shadowLift: 0.0,
      highlightRecover: 0.0,
      warmth: 0.0,
      tint: 0.0,
      satWarm: 1.0,
      satCool: 1.0,
      toneBlack: 0.0,
      toneWhite: 1.0,
      toneGamma: 1.0,
      flipH: false
    };
  }

  function neutralAdjustmentSettings(basePresetId) {
    return {
      presetId: basePresetId || 'tide-matte',
      intensity: 0.65,
      preset2Id: null,
      intensity2: 0.35,
      aiLightStrength: 0.0,
      sceneEdit: null,
      sceneMode: null,
      wildlifeSubject: null,
      aiDarkStrength: 0.0,
      colorSat: 1.0,
      subjectPop: 0.0,
      skyDrama: 0.0,
      foregroundAnchor: 0.0,
      ortonGlow: 0.0,
      radialLight: 0.0,
      fxGlow: 0.0,
      fxMotionBlur: 0.0,
      fxMotionAngle: 0.0,
      fxHdr: 0.0,
      fxFilm: 0.0,
      fxGrain: -1.0,
      fxDream: 0.0,
      fxGaussian: 0.0,
      fxDoubleExp: 0.0,
      editorialMode: 0,
      editorialStrength: 0,
      useVisionMask: false,
      eyeStrength: 0,
      eyeRegions: null,
      sharpStrength: 0.0,
      deblurStrength: 0.0,
      denoise: 0.0,
      exposure: 0.0,
      contrast: 1.0,
      shadowLift: 0.0,
      highlightRecover: 0.0,
      warmth: 0.0,
      tint: 0.0,
      satWarm: 1.0,
      satCool: 1.0,
      toneBlack: 0.0,
      toneWhite: 1.0,
      toneGamma: 1.0,
      flipH: false
    };
  }

  function copySettingsFrom(src) {
    const out = defaultSettings();
    if (!src) return out;
    for (let i = 0; i < ADJUSTMENT_KEYS.length; i++) {
      const k = ADJUSTMENT_KEYS[i];
      if (src[k] !== undefined) out[k] = src[k];
    }
    return out;
  }

  function createAdjustmentLayer(name, srcSettings, isAdditional) {
    const base = isAdditional
      ? neutralAdjustmentSettings(srcSettings && srcSettings.presetId)
      : copySettingsFrom(srcSettings);
    if (isAdditional && srcSettings && typeof srcSettings === 'object') {
      // Allow copying explicit starting tweaks if caller provided overrides
      ADJUSTMENT_KEYS.forEach((k) => {
        if (srcSettings[k] !== undefined) base[k] = srcSettings[k];
      });
    }
    return Object.assign(base, {
      id: `layer_${Date.now()}_${nextLayerSeq++}`,
      name: name || 'Base',
      type: 'adjustment',
      visible: true,
      opacity: 1.0,
      blendMode: 'source-over',
      hasMask: false,
      maskCanvas: null
    });
  }

  function createImageLayer(name, file, decodedBlob, label) {
    return Object.assign(neutralAdjustmentSettings('classic-chrome'), {
      id: `layer_${Date.now()}_${nextLayerSeq++}`,
      name: name || label || 'Capa Imagen',
      type: 'image',
      visible: true,
      opacity: 0.72,
      blendMode: 'soft-light',
      hasMask: false,
      maskCanvas: null,
      imageFile: file || null,
      imageDecodedBlob: decodedBlob || null,
      imageEl: null
    });
  }

  function cloneMaskCanvas(srcCanvas) {
    if (!srcCanvas) return null;
    const c = document.createElement('canvas');
    c.width = srcCanvas.width || 512;
    c.height = srcCanvas.height || 512;
    c.getContext('2d').drawImage(srcCanvas, 0, 0);
    return c;
  }

  function duplicateLayer(layer, newName) {
    if (!layer) return null;
    const copy = copySettingsFrom(layer);
    return Object.assign(copy, {
      id: `layer_${Date.now()}_${nextLayerSeq++}`,
      name: newName || `${layer.name} (copia)`,
      type: layer.type || 'adjustment',
      visible: layer.visible !== false,
      opacity: typeof layer.opacity === 'number' ? layer.opacity : 1.0,
      blendMode: layer.blendMode || 'source-over',
      hasMask: !!layer.hasMask,
      maskCanvas: layer.hasMask ? cloneMaskCanvas(layer.maskCanvas) : null,
      imageFile: layer.imageFile || null,
      imageDecodedBlob: layer.imageDecodedBlob || null,
      imageEl: null
    });
  }

  function ensurePhotoLayers(photo) {
    if (!photo.layers || !photo.layers.length) {
      photo.layers = [createAdjustmentLayer('Base', photo, false)];
      photo.activeLayerIndex = 0;
    }
    if (typeof photo.activeLayerIndex !== 'number' || photo.activeLayerIndex < 0 || photo.activeLayerIndex >= photo.layers.length) {
      photo.activeLayerIndex = 0;
    }
    return photo.layers;
  }

  function syncActiveLayerFromPhoto(photo) {
    if (!photo) return;
    const layers = ensurePhotoLayers(photo);
    const active = layers[photo.activeLayerIndex];
    if (!active || active.type !== 'adjustment') return;
    for (let i = 0; i < ADJUSTMENT_KEYS.length; i++) {
      const k = ADJUSTMENT_KEYS[i];
      if (photo[k] !== undefined) active[k] = photo[k];
    }
  }

  function loadLayerIntoPhoto(photo, index) {
    const layers = ensurePhotoLayers(photo);
    const idx = Math.max(0, Math.min(layers.length - 1, index));
    photo.activeLayerIndex = idx;
    const target = layers[idx];
    if (target && target.type === 'adjustment') {
      for (let i = 0; i < ADJUSTMENT_KEYS.length; i++) {
        const k = ADJUSTMENT_KEYS[i];
        if (target[k] !== undefined) photo[k] = target[k];
      }
    }
    return target;
  }

  function hasActiveMultiLayers(photo) {
    if (!photo || !photo.layers || photo.layers.length === 0) return false;
    if (photo.layers.length > 1) return true;
    const l0 = photo.layers[0];
    return l0.visible === false || (typeof l0.opacity === 'number' && l0.opacity < 0.995) || !!l0.hasMask || l0.type === 'image';
  }

  function ensureLayerMaskCanvas(layer) {
    if (!layer.maskCanvas) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      c.getContext('2d').clearRect(0, 0, 512, 512);
      layer.maskCanvas = c;
    }
    return layer.maskCanvas;
  }

  function drawTransformedOverlay(ctx, src, targetW, targetH, fullW, fullH, st, coverFit) {
    const scaleX = targetW / Math.max(1, st.outW);
    const scaleY = targetH / Math.max(1, st.outH);
    ctx.save();
    ctx.translate(targetW * 0.5, targetH * 0.5);
    ctx.scale(scaleX, scaleY);
    ctx.rotate(-st.rad);
    ctx.translate(-st.cx, -st.cy);
    if (coverFit) {
      const sw = src.naturalWidth || src.width || fullW;
      const sh = src.naturalHeight || src.height || fullH;
      const sc = Math.max(fullW / Math.max(1, sw), fullH / Math.max(1, sh));
      const dw = sw * sc;
      const dh = sh * sc;
      ctx.drawImage(src, (fullW - dw) * 0.5, (fullH - dh) * 0.5, dw, dh);
    } else {
      ctx.drawImage(src, 0, 0, fullW, fullH);
    }
    ctx.restore();
  }

  // Reusable offscreen scratch canvases for smooth preview compositing
  let _layerScratch = null;
  let _maskScratch = null;

  function getScratch(w, h) {
    if (!_layerScratch) _layerScratch = document.createElement('canvas');
    if (_layerScratch.width !== w || _layerScratch.height !== h) {
      _layerScratch.width = w;
      _layerScratch.height = h;
    }
    return _layerScratch;
  }

  function getMaskScratch(w, h) {
    if (!_maskScratch) _maskScratch = document.createElement('canvas');
    if (_maskScratch.width !== w || _maskScratch.height !== h) {
      _maskScratch.width = w;
      _maskScratch.height = h;
    }
    return _maskScratch;
  }

  function applyLayerMaskToScratch(scratchCtx, layer, w, h, fullW, fullH, st) {
    if (!layer.hasMask || !layer.maskCanvas) return;
    const ms = getMaskScratch(w, h);
    const mCtx = ms.getContext('2d');
    mCtx.clearRect(0, 0, w, h);
    drawTransformedOverlay(mCtx, layer.maskCanvas, w, h, fullW, fullH, st, false);
    scratchCtx.save();
    scratchCtx.globalCompositeOperation = 'destination-in';
    scratchCtx.drawImage(ms, 0, 0);
    scratchCtx.restore();
  }

  /**
   * Renders single or multi-layer photo preview cleanly.
   * When multi-layer is inactive or comparing original, keeps compositeCanvas hidden (zero overhead).
   */
  function compositePreview(engine, photo, previewCanvas, compositeCanvas, isComparing, baseRenderOpts, maskTintAlpha) {
    syncActiveLayerFromPhoto(photo);
    const layers = ensurePhotoLayers(photo);

    if (isComparing || !hasActiveMultiLayers(photo) || !compositeCanvas) {
      if (compositeCanvas) {
        compositeCanvas.classList.add('is-hidden');
      }
      return engine.renderPreview(photo.presetId, photo.intensity, isComparing, baseRenderOpts);
    }

    // Compute active transform metrics using base preview render first
    const activeLayer = layers[photo.activeLayerIndex] || layers[0];
    const st = engine.renderPreview(
      activeLayer.presetId || photo.presetId,
      typeof activeLayer.intensity === 'number' ? activeLayer.intensity : photo.intensity,
      false,
      baseRenderOpts
    );
    if (!st) return null;

    const w = previewCanvas.width;
    const h = previewCanvas.height;
    const fullW = engine.sourceWidth || w;
    const fullH = engine.sourceHeight || h;

    if (compositeCanvas.width !== w || compositeCanvas.height !== h) {
      compositeCanvas.width = w;
      compositeCanvas.height = h;
    }
    const compCtx = compositeCanvas.getContext('2d');
    compCtx.clearRect(0, 0, w, h);
    compCtx.fillStyle = '#1B1D1E';
    compCtx.fillRect(0, 0, w, h);

    const scratch = getScratch(w, h);
    const sCtx = scratch.getContext('2d');

    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      if (layer.visible === false || (layer.opacity !== undefined && layer.opacity <= 0.004)) {
        continue;
      }

      sCtx.clearRect(0, 0, w, h);
      if (layer.type === 'image') {
        if (!layer.imageEl) continue;
        drawTransformedOverlay(sCtx, layer.imageEl, w, h, fullW, fullH, st, true);
      } else {
        const layerOpts = Object.assign({}, baseRenderOpts, {
          preset2Id: layer.preset2Id,
          intensity2: layer.intensity2,
          aiLightStrength: layer.aiLightStrength,
          sceneEdit: layer.sceneEdit,
          wildlifeSubject: layer.wildlifeSubject,
          aiDarkStrength: layer.aiDarkStrength,
          colorSat: layer.colorSat,
          subjectPop: layer.subjectPop || 0.0,
          skyDrama: layer.skyDrama || 0.0,
          foregroundAnchor: layer.foregroundAnchor || 0.0,
          ortonGlow: layer.ortonGlow || 0.0,
          radialLight: layer.radialLight || 0.0,
          fxGlow: layer.fxGlow || 0.0,
          fxMotionBlur: layer.fxMotionBlur || 0.0,
          fxMotionAngle: layer.fxMotionAngle || 0.0,
          fxHdr: layer.fxHdr || 0.0,
          fxFilm: layer.fxFilm || 0.0,
          fxGrain: typeof layer.fxGrain === 'number' ? layer.fxGrain : -1.0,
          fxDream: layer.fxDream || 0.0,
          fxGaussian: layer.fxGaussian || 0.0,
          fxDoubleExp: layer.fxDoubleExp || 0.0,
          editorialMode: layer.editorialMode || 0,
          editorialStrength: layer.editorialStrength || 0,
          useVisionMask: layer.useVisionMask,
          eyeStrength: layer.eyeStrength,
          eyeRegions: layer.eyeRegions,
          sharpStrength: layer.sharpStrength || 0.0,
          deblurStrength: layer.deblurStrength || 0.0,
          denoise: layer.denoise || 0.0,
          exposure: typeof layer.exposure === 'number' ? layer.exposure : 0.0,
          contrast: typeof layer.contrast === 'number' ? layer.contrast : 1.0,
          shadowLift: typeof layer.shadowLift === 'number' ? layer.shadowLift : 0.0,
          highlightRecover: typeof layer.highlightRecover === 'number' ? layer.highlightRecover : 0.0,
          warmth: typeof layer.warmth === 'number' ? layer.warmth : 0.0,
          tint: typeof layer.tint === 'number' ? layer.tint : 0.0,
          satWarm: typeof layer.satWarm === 'number' ? layer.satWarm : 1.0,
          satCool: typeof layer.satCool === 'number' ? layer.satCool : 1.0,
          toneBlack: typeof layer.toneBlack === 'number' ? layer.toneBlack : 0.0,
          toneWhite: typeof layer.toneWhite === 'number' ? layer.toneWhite : 1.0,
          toneGamma: typeof layer.toneGamma === 'number' ? layer.toneGamma : 1.0,
          flipH: false
        });
        engine.renderPreview(layer.presetId || 'classic-chrome', typeof layer.intensity === 'number' ? layer.intensity : 1.0, false, layerOpts);
        sCtx.drawImage(previewCanvas, 0, 0, w, h);
      }

      applyLayerMaskToScratch(sCtx, layer, w, h, fullW, fullH, st);

      compCtx.save();
      compCtx.globalCompositeOperation = layer.blendMode || 'source-over';
      compCtx.globalAlpha = typeof layer.opacity === 'number' ? layer.opacity : 1.0;
      compCtx.drawImage(scratch, 0, 0);
      compCtx.restore();
    }

    // Optional live Warm Sand / Pale Blue tint preview while painting a layer mask
    if (maskTintAlpha > 0.01 && activeLayer && activeLayer.hasMask && activeLayer.maskCanvas) {
      const ms = getMaskScratch(w, h);
      const mCtx = ms.getContext('2d');
      mCtx.clearRect(0, 0, w, h);
      drawTransformedOverlay(mCtx, activeLayer.maskCanvas, w, h, fullW, fullH, st, false);
      mCtx.save();
      mCtx.globalCompositeOperation = 'source-in';
      mCtx.fillStyle = `rgba(138, 180, 200, ${maskTintAlpha})`;
      mCtx.fillRect(0, 0, w, h);
      mCtx.restore();
      compCtx.drawImage(ms, 0, 0);
    }

    if (photo.flipH) {
      const flipped = getScratch(w, h);
      const fCtx = flipped.getContext('2d');
      fCtx.clearRect(0, 0, w, h);
      fCtx.save();
      fCtx.translate(w, 0);
      fCtx.scale(-1, 1);
      fCtx.drawImage(compositeCanvas, 0, 0);
      fCtx.restore();
      compCtx.clearRect(0, 0, w, h);
      compCtx.drawImage(flipped, 0, 0);
    }

    compositeCanvas.classList.remove('is-hidden');
    return st;
  }

  function blobToImage(blobOrFile) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blobOrFile);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(url) });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo cargar la imagen de la capa.'));
      };
      img.src = url;
    });
  }

  /**
   * Full-resolution export across all visible layers with blend modes, opacity & masks.
   */
  async function compositeExport(engine, baseSourceImg, photo, baseExportOpts, onLayerProgress) {
    syncActiveLayerFromPhoto(photo);
    const layers = ensurePhotoLayers(photo);

    if (!hasActiveMultiLayers(photo)) {
      return engine.exportFullResolution(baseSourceImg, photo.presetId, photo.intensity, baseExportOpts);
    }

    const fullW = baseSourceImg.naturalWidth || baseSourceImg.width;
    const fullH = baseSourceImg.naturalHeight || baseSourceImg.height;
    const st = global.BlueDotEngine.computeTransformState(
      fullW,
      fullH,
      baseExportOpts.cropMode || 'original',
      baseExportOpts.zoom || 1.0,
      baseExportOpts.angle || 0.0,
      baseExportOpts.cropOffset || { x: 0, y: 0 }
    );
    const outW = st.outW;
    const outH = st.outH;

    const masterCanvas = document.createElement('canvas');
    masterCanvas.width = outW;
    masterCanvas.height = outH;
    const mCtx = masterCanvas.getContext('2d', { alpha: false });
    mCtx.fillStyle = '#1B1D1E';
    mCtx.fillRect(0, 0, outW, outH);

    const scratch = document.createElement('canvas');
    scratch.width = outW;
    scratch.height = outH;
    const sCtx = scratch.getContext('2d');

    try {
      for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        if (layer.visible === false || (layer.opacity !== undefined && layer.opacity <= 0.004)) {
          continue;
        }
        if (typeof onLayerProgress === 'function') {
          onLayerProgress(i + 1, layers.length, layer.name);
        }

        sCtx.clearRect(0, 0, outW, outH);

        if (layer.type === 'image') {
          const srcBlob = layer.imageDecodedBlob || layer.imageFile;
          if (!srcBlob) continue;
          const loaded = await blobToImage(srcBlob);
          try {
            drawTransformedOverlay(sCtx, loaded.img, outW, outH, fullW, fullH, st, true);
          } finally {
            loaded.revoke();
          }
        } else {
          // Render this adjustment layer at full output dimensions (unscaled canvas) via WebGL tiled export
          const layerExportOpts = Object.assign({}, baseExportOpts, {
            exportProfile: '__layer_canvas__',
            preset2Id: layer.preset2Id,
            intensity2: layer.intensity2,
            aiLightStrength: layer.aiLightStrength,
            sceneEdit: layer.sceneEdit,
            wildlifeSubject: layer.wildlifeSubject,
            aiDarkStrength: layer.aiDarkStrength,
            colorSat: layer.colorSat,
            subjectPop: layer.subjectPop || 0.0,
            skyDrama: layer.skyDrama || 0.0,
            foregroundAnchor: layer.foregroundAnchor || 0.0,
            ortonGlow: layer.ortonGlow || 0.0,
            radialLight: layer.radialLight || 0.0,
            fxGlow: layer.fxGlow || 0.0,
            fxMotionBlur: layer.fxMotionBlur || 0.0,
            fxMotionAngle: layer.fxMotionAngle || 0.0,
            fxHdr: layer.fxHdr || 0.0,
            fxFilm: layer.fxFilm || 0.0,
            fxGrain: typeof layer.fxGrain === 'number' ? layer.fxGrain : -1.0,
            fxDream: layer.fxDream || 0.0,
            fxGaussian: layer.fxGaussian || 0.0,
            fxDoubleExp: layer.fxDoubleExp || 0.0,
            editorialMode: layer.editorialMode || 0,
            editorialStrength: layer.editorialStrength || 0,
            useVisionMask: layer.useVisionMask,
            eyeStrength: layer.eyeStrength,
            eyeRegions: layer.eyeRegions,
            sharpStrength: layer.sharpStrength || 0.0,
            deblurStrength: layer.deblurStrength || 0.0,
            denoise: layer.denoise || 0.0,
            exposure: typeof layer.exposure === 'number' ? layer.exposure : 0.0,
            contrast: typeof layer.contrast === 'number' ? layer.contrast : 1.0,
            shadowLift: typeof layer.shadowLift === 'number' ? layer.shadowLift : 0.0,
            highlightRecover: typeof layer.highlightRecover === 'number' ? layer.highlightRecover : 0.0,
            warmth: typeof layer.warmth === 'number' ? layer.warmth : 0.0,
            tint: typeof layer.tint === 'number' ? layer.tint : 0.0,
            satWarm: typeof layer.satWarm === 'number' ? layer.satWarm : 1.0,
            satCool: typeof layer.satCool === 'number' ? layer.satCool : 1.0,
            toneBlack: typeof layer.toneBlack === 'number' ? layer.toneBlack : 0.0,
            toneWhite: typeof layer.toneWhite === 'number' ? layer.toneWhite : 1.0,
            toneGamma: typeof layer.toneGamma === 'number' ? layer.toneGamma : 1.0,
            flipH: false
          });
          const layerCanvas = await engine.exportFullResolution(
            baseSourceImg,
            layer.presetId || 'classic-chrome',
            typeof layer.intensity === 'number' ? layer.intensity : 1.0,
            layerExportOpts
          );
          sCtx.drawImage(layerCanvas, 0, 0, outW, outH);
          layerCanvas.width = 0;
          layerCanvas.height = 0;
        }

        applyLayerMaskToScratch(sCtx, layer, outW, outH, fullW, fullH, st);

        mCtx.save();
        mCtx.globalCompositeOperation = layer.blendMode || 'source-over';
        mCtx.globalAlpha = typeof layer.opacity === 'number' ? layer.opacity : 1.0;
        mCtx.drawImage(scratch, 0, 0);
        mCtx.restore();
      }

      if (photo.flipH) {
        const flipped = document.createElement('canvas');
        flipped.width = outW;
        flipped.height = outH;
        const fCtx = flipped.getContext('2d');
        fCtx.translate(outW, 0);
        fCtx.scale(-1, 1);
        fCtx.drawImage(mCtx.canvas, 0, 0);
        mCtx.clearRect(0, 0, outW, outH);
        mCtx.drawImage(flipped, 0, 0);
        flipped.width = 0;
        flipped.height = 0;
      }

      scratch.width = 0;
      scratch.height = 0;
      return await global.BlueDotEngine.finalizeCanvasBlob(
        masterCanvas,
        outW,
        outH,
        baseExportOpts.exportProfile || 'social',
        typeof baseExportOpts.quality === 'number' ? baseExportOpts.quality : 0.95,
        baseExportOpts.branding || null,
        !!baseExportOpts.forceScreenSharpen
      );
    } finally {
      scratch.width = 0;
      scratch.height = 0;
      masterCanvas.width = 0;
      masterCanvas.height = 0;
    }
  }

  global.BlueDotLayers = {
    LAYER_BLEND_MODES,
    ADJUSTMENT_KEYS,
    createAdjustmentLayer,
    createImageLayer,
    duplicateLayer,
    ensurePhotoLayers,
    syncActiveLayerFromPhoto,
    loadLayerIntoPhoto,
    hasActiveMultiLayers,
    ensureLayerMaskCanvas,
    compositePreview,
    compositeExport
  };
})(window);
