/**
 * BlueDot Video Controller — Integrated inside BlueDot
 * Handles Sony A7R III MP4/MOV clips, trim Start/End handles, CST profile toggle,
 * 9:16 / 16:9 / 4:5 / 5:4 social reframing, 1.0x / 0.5x / 0.25x slow-motion,
 * IA & Optica drawer, 12 live preset thumbnails, hold-to-compare, and MP4 export.
 */
(function () {
  'use strict';

  const PRESETS = window.VIDEO_PRESETS || [];
  const DEFAULT_PRESET_ID = 'natural';

  const PROFILES = [
    { id: 'auto',  label: 'Auto / PP Off', short: 'AUTO' },
    { id: 'hlg',   label: 'Sony HLG (PP10)', short: 'HLG' },
    { id: 'slog2', label: 'Sony S-Log2 / Cine4', short: 'SLOG2' }
  ];

  const FORMATS = [
    { id: 'orig', label: 'Original', short: 'ORIG' },
    { id: '16:9', label: '16:9 Horizontal', short: '16:9' },
    { id: '9:16', label: '9:16 Vertical', short: '9:16' },
    { id: '4:5',  label: '4:5 Vertical', short: '4:5' },
    { id: '5:4',  label: '5:4 Horizontal', short: '5:4' },
    { id: '1:1',  label: '1:1 Cuadrado', short: '1:1' }
  ];

  const SPEEDS = [
    { val: 1.0,  label: '1.0×', short: '1.0×' },
    { val: 0.5,  label: '0.5×', short: '0.5×' },
    { val: 0.25, label: '0.25× (120fps)', short: '0.25×' }
  ];

  // DOM References
  const videoFileInput     = document.getElementById('video-file-input');
  const welcomeScreen      = document.getElementById('welcome-screen');
  const videoEditorScreen  = document.getElementById('video-editor-screen');
  const chooseVideosBtn    = document.getElementById('choose-videos-btn');
  const videoHomeBtn       = document.getElementById('video-home-btn');
  const addVideosBtn       = document.getElementById('add-videos-btn');
  const videoPresetReadout = document.getElementById('video-preset-readout');
  const videoCounter       = document.getElementById('video-counter');
  const videoAiModeBtn     = document.getElementById('video-ai-mode-btn');
  const videoManualModeBtn = document.getElementById('video-manual-mode-btn');
  const videoProfileBtn    = document.getElementById('video-profile-btn');
  const videoFormatBtn     = document.getElementById('video-format-btn');
  const videoSpeedBtn      = document.getElementById('video-speed-btn');
  const videoRotateBtn     = document.getElementById('video-rotate-btn');
  const videoTrimStartBtn  = document.getElementById('video-trim-start-btn');
  const videoTrimEndBtn    = document.getElementById('video-trim-end-btn');
  const videoTrimResetBtn  = document.getElementById('video-trim-reset-btn');
  const videoPreviewWrap   = document.getElementById('video-preview-wrapper');
  const videoCanvas        = document.getElementById('video-preview-canvas');
  const videoEl            = document.getElementById('video-source-el');
  const videoPlayBtn       = document.getElementById('video-play-btn');
  const vidIconPlay        = document.getElementById('vid-icon-play');
  const vidIconPause       = document.getElementById('vid-icon-pause');
  const videoStatusBadge   = document.getElementById('video-status-badge');
  const videoLoadStatus    = document.getElementById('video-load-status');
  const videoOriginalBadge = document.getElementById('video-original-badge');
  const videoReframeHint   = document.getElementById('video-reframe-hint');
  const videoClipStripWrap = document.getElementById('video-clip-strip-wrap');
  const videoClipStrip     = document.getElementById('video-clip-strip');
  const videoTimeCurrent   = document.getElementById('video-time-current');
  const videoTrimDuration  = document.getElementById('video-trim-duration');
  const videoTimeTotal     = document.getElementById('video-time-total');
  const videoTimeline      = document.getElementById('video-timeline');
  const videoTrimRange     = document.getElementById('video-trim-range');
  const videoProgressFill  = document.getElementById('video-progress-fill');
  const videoPlayhead      = document.getElementById('video-playhead');
  const trimStartHandle    = document.getElementById('trim-start-handle');
  const trimEndHandle      = document.getElementById('trim-end-handle');
  const videoPanels = [...videoEditorScreen.querySelectorAll('[data-video-panel]')];
  const videoTools = [...videoEditorScreen.querySelectorAll('[data-video-tool]')];
  const videoCloudBtn = document.getElementById('vid-cloud-btn');
  const videoAiResult = document.getElementById('vid-ai-result');
  const blendSelect = document.getElementById('vid-blend-select');
  const vidAutoBtn         = document.getElementById('vid-auto-btn');
  const videoEditorialButtons = [
    [document.getElementById('vid-editorial-wildlife'), 1],
    [document.getElementById('vid-editorial-sunset'), 3]
  ];
  const vidPopBtn          = document.getElementById('vid-pop-btn');
  const vidOrtonBtn        = document.getElementById('vid-orton-btn');
  const vidIbisBtn         = document.getElementById('vid-ibis-btn');
  const vidHdrBtn          = document.getElementById('vid-hdr-btn');
  const vidDreamBtn        = document.getElementById('vid-dream-btn');
  const vidQualityBtn      = document.getElementById('vid-quality-btn');
  const vidIntensitySlider = document.getElementById('vid-intensity-slider');
  const vidIntensityVal    = document.getElementById('vid-intensity-val');
  const vidExposureSlider  = document.getElementById('vid-exposure-slider');
  const vidExposureVal     = document.getElementById('vid-exposure-val');
  const vidContrastSlider = document.getElementById('vid-contrast-slider');
  const vidContrastVal    = document.getElementById('vid-contrast-val');
  const vidShadowSlider   = document.getElementById('vid-shadow-slider');
  const vidShadowVal      = document.getElementById('vid-shadow-val');
  const vidHighlightSlider = document.getElementById('vid-highlight-slider');
  const vidHighlightVal    = document.getElementById('vid-highlight-val');
  const vidWarmthSlider   = document.getElementById('vid-warmth-slider');
  const vidWarmthVal      = document.getElementById('vid-warmth-val');
  const vidTintSlider     = document.getElementById('vid-tint-slider');
  const vidTintVal        = document.getElementById('vid-tint-val');
  const vidSaturationSlider = document.getElementById('vid-saturation-slider');
  const vidSaturationVal    = document.getElementById('vid-saturation-val');
  const vidAngleSlider     = document.getElementById('vid-angle-slider');
  const vidAngleVal        = document.getElementById('vid-angle-val');
  const vidZoomSlider      = document.getElementById('vid-zoom-slider');
  const vidZoomVal         = document.getElementById('vid-zoom-val');
  const vidResetTransformBtn = document.getElementById('vid-reset-transform-btn');
  const videoFilmStrip     = document.getElementById('video-film-strip');
  const videoExportBtn     = document.getElementById('video-export-btn');

  // State
  let engine = null;
  let clips = [];
  let activeClipIdx = -1;
  let rafId = null;
  let clipLoad = null;
  let playAttempt = 0;
  const mobilePreview = window.matchMedia('(pointer: coarse)').matches;
  let isPlaying = false;
  let isComparing = false;
  let activePanel = null;
  let showTools = true;
  let activeDragMode = null; // null | 'start' | 'end' | 'seek'
  let hintShown = false;
  let stagePointerState = null;

  const presetById = {};
  PRESETS.forEach((p) => {
    presetById[p.id] = p;
  });

  function shared() {
    return window.BlueDotShared || {
      showToast: () => {},
      setBusy: () => {},
      setExportProgress: () => {},
      shareOrDownloadFiles: async () => {}
    };
  }

  function formatTime(sec) {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    const mins = Math.floor(s / 60);
    const rem = s - mins * 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${tenths}`;
  }

  function waitForUsableDuration(el, timeoutMs) {
    return new Promise((resolve) => {
      let settled = false;
      const good = () => Number.isFinite(el.duration) && el.duration > 0.05;
      const finish = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('durationchange', onChange);
        clearTimeout(timer);
        resolve(good() ? el.duration : 0);
      };
      const onChange = () => { if (good()) finish(); };
      el.addEventListener('durationchange', onChange);
      const timer = setTimeout(finish, timeoutMs || 1200);
    });
  }

  function seekOnce(el, timeSec, timeoutMs) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('seeked', finish);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs || 900);
      el.addEventListener('seeked', finish);
      try {
        el.currentTime = timeSec;
      } catch (_) {
        finish();
      }
    });
  }

  async function resolveVideoDuration(el) {
    let d = el.duration;
    if (!Number.isFinite(d) || d <= 0.05) {
      d = await waitForUsableDuration(el, 900);
    }
    if (!Number.isFinite(d) || d <= 0.05) {
      // Forzar el índice de WebM sin duración (MediaRecorder) buscando al final.
      try {
        await seekOnce(el, 1e7, 1000);
        d = el.duration;
        if (el.currentTime > 0.05) el.currentTime = 0;
      } catch (_) {}
    }
    return Number.isFinite(d) && d > 0 ? d : 0;
  }

  function showVideoLoadStatus(message) {
    videoLoadStatus.textContent = message || '';
    videoLoadStatus.classList.toggle('is-hidden', !message);
  }

  function waitForFirstVideoFrame(url, signal) {
    return new Promise((resolve, reject) => {
      const events = ['loadeddata', 'canplay', 'seeked'];
      let warming = false;
      let wasMuted = videoEl.muted;
      const cleanup = () => {
        clearTimeout(timeout);
        clearTimeout(warmupTimer);
        for (const event of events) videoEl.removeEventListener(event, onReady);
        videoEl.removeEventListener('error', onError);
        signal.removeEventListener('abort', onAbort);
      };
      const onReady = () => {
        if (videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) return;
        cleanup();
        if (warming) {
          videoEl.pause();
          videoEl.muted = wasMuted;
        }
        resolve();
      };
      const onError = () => {
        cleanup();
        const code = videoEl.error?.code;
        reject(new Error(code === 3 || code === 4
          ? 'El navegador no puede leer este vídeo. Prueba con un MP4 H.264.'
          : 'No se pudo leer el vídeo. Vuelve a elegirlo.'));
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Clip changed', 'AbortError'));
      };
      const timeout = setTimeout(() => {
        cleanup();
        if (warming) {
          videoEl.pause();
          videoEl.muted = wasMuted;
        }
        reject(new Error('El vídeo tardó demasiado en abrirse. Vuelve a elegirlo o prueba con un clip corto.'));
      }, 12000);
      // Some mobile browsers defer decoding until playback even with preload="auto".
      const warmupTimer = mobilePreview ? setTimeout(() => {
        warming = true;
        wasMuted = videoEl.muted;
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      }, 900) : null;
      for (const event of events) videoEl.addEventListener(event, onReady);
      videoEl.addEventListener('error', onError);
      signal.addEventListener('abort', onAbort, { once: true });
      videoEl.src = url;
      videoEl.load();
      onReady();
    });
  }

  let videoEngineWarned = false;
  function ensureVideoEngine() {
    if (!engine && videoCanvas) {
      if (typeof window.BlueDotVideoEngine !== 'function') {
        if (!videoEngineWarned) {
          videoEngineWarned = true;
          shared().showToast('Motor de vídeo WebGL no disponible. Recarga BlueDot para actualizar la caché.', 4500);
        }
        return null;
      }
      try {
        engine = new window.BlueDotVideoEngine(videoCanvas);
      } catch (err) {
        if (!videoEngineWarned) {
          videoEngineWarned = true;
          shared().showToast((err && err.message) || 'No se pudo iniciar WebGL para vídeo.', 4500);
        }
        return null;
      }
    }
    return engine;
  }

  function createClipEntry(file) {
    const defPreset = presetById[DEFAULT_PRESET_ID] || PRESETS[0];
    return {
      file,
      name: file.name || 'clip.mp4',
      url: URL.createObjectURL(file),
      duration: 0,
      ready: false,
      width: 0,
      height: 0,
      presetId: defPreset?.id || DEFAULT_PRESET_ID,
      profileIdx: 0,
      formatIdx: 0,
      speedIdx: 0,
      panX: 0.0,
      panY: 0.0,
      zoom: 1.0,
      rotateDeg: 0,
      angle: 0.0,
      intensity: 0.0,
      preset2Id: '',
      blendStrength: 0,
      sharpStrength: 0,
      denoise: 0,
      fxGlow: 0,
      fxGrain: 0,
      exposure: 0.0,
      contrast: 1.0,
      shadowLift: 0.0,
      highlightRecover: 0.0,
      warmth: 0.0,
      tint: 0.0,
      colorSat: 1.0,
      aiAutoEnabled: false,
      aiProfile: null,
      cloudAiIdeas: [],
      cloudAiIdeaIndex: -1,
      cloudAiLoading: false,
      subjectPop: 0.0,
      skyDrama: 0.0,
      foregroundAnchor: 0.0,
      ortonGlow: 0.0,
      radialLight: 0.0,
      ibisEnabled: false,
      fxHdr: 0.0,
      fxDream: 0.0,
      editorialMode: 0,
      videoQuality: 'social',
      trimStart: 0,
      trimEnd: 0,
      thumbDataUrl: ''
    };
  }

  function revokeAllClips() {
    clipLoad?.abort();
    clipLoad = null;
    playAttempt++;
    try { videoEl.pause(); } catch (_) {}
    videoEl.removeAttribute('src');
    videoEl.load();
    clips.forEach((c) => {
      if (c.url) {
        try { URL.revokeObjectURL(c.url); } catch (_) {}
      }
    });
    clips = [];
    activeClipIdx = -1;
    isPlaying = false;
    stopRenderLoop();
    if (engine) {
      engine.resetVideoTexture();
    }
  }

  function buildVideoFilmStrip() {
    if (!videoFilmStrip) return;
    videoFilmStrip.innerHTML = '';
    PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'film-card';
      btn.dataset.presetId = p.id;

      const box = document.createElement('div');
      box.className = 'film-thumb-box';
      box.style.backgroundColor = p.color || '#2A2A30';

      const img = document.createElement('img');
      img.className = 'film-thumb-img is-hidden';
      img.alt = p.name;
      box.appendChild(img);

      const label = document.createElement('span');
      label.className = 'film-name';
      label.textContent = p.shortName || p.name;

      btn.appendChild(box);
      btn.appendChild(label);
      btn.addEventListener('click', () => selectVideoPreset(p.id));
      videoFilmStrip.appendChild(btn);
    });
  }

  function refreshVideoFilmStripActive(clip) {
    if (!videoFilmStrip) return;
    const cards = videoFilmStrip.querySelectorAll('.film-card');
    cards.forEach((card) => {
      const active = clip && card.dataset.presetId === clip.presetId;
      card.classList.toggle('is-active', !!active);
    });
  }

  function updateVideoPresetThumbnails() {
    if (activePanel !== 'styles') return;
    const clip = clips[activeClipIdx];
    const eng = ensureVideoEngine();
    if (!clip || !eng || videoEl.readyState < 2) return;
    const prof = PROFILES[clip.profileIdx] || PROFILES[0];
    const thumbs = eng.renderPresetThumbnails(videoEl, 84, {
      camProfile: prof.id,
      rotateDeg: clip.rotateDeg || 0,
      aiAutoEnabled: clip.aiAutoEnabled,
      aiProfile: clip.aiProfile,
      exposure: clip.exposure,
      contrast: clip.contrast,
      shadowLift: clip.shadowLift,
      highlightRecover: clip.highlightRecover,
      warmth: clip.warmth,
      tint: clip.tint,
      colorSat: clip.colorSat
    });
    const cards = videoFilmStrip.querySelectorAll('.film-card');
    cards.forEach((card) => {
      const pid = card.dataset.presetId;
      const img = card.querySelector('.film-thumb-img');
      if (img && thumbs[pid]) {
        img.src = thumbs[pid];
        img.classList.remove('is-hidden');
      }
    });
  }

  function buildClipStrip() {
    if (!videoClipStrip || !videoClipStripWrap) return;
    videoClipStrip.innerHTML = '';
    if (clips.length <= 1) {
      videoClipStripWrap.classList.add('is-hidden');
      return;
    }
    videoClipStripWrap.classList.remove('is-hidden');
    clips.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-thumb' + (idx === activeClipIdx ? ' is-active' : '');
      btn.title = c.name;
      btn.textContent = String(idx + 1);
      btn.style.fontFamily = 'var(--mono)';
      btn.style.fontSize = '11px';
      btn.style.color = 'var(--text)';
      btn.addEventListener('click', () => {
        if (idx !== activeClipIdx) {
          loadActiveClip(idx);
        }
      });
      videoClipStrip.appendChild(btn);
    });
  }

  function videoRenderState(clip) {
    return {
      ...clip,
      camProfile: (PROFILES[clip.profileIdx] || PROFILES[0]).id,
      format: (FORMATS[clip.formatIdx] || FORMATS[0]).id
    };
  }

  function renderCurrentVideoFrame(verifyFrame = false) {
    const clip = clips[activeClipIdx];
    const eng = ensureVideoEngine();
    if (!clip || !eng || videoEl.readyState < 2) return false;
    return eng.render(videoEl, {
      ...videoRenderState(clip), compareOriginal: isComparing, time: videoEl.currentTime,
      maxPreviewEdge: mobilePreview ? 1080 : 1440,
      previewUploadEdge: mobilePreview ? 1080 : 1920,
      stageVideoFrame: mobilePreview, verifyFrame: verifyFrame === true
    });
  }

  function updateTimelineUI() {
    const clip = clips[activeClipIdx];
    if (!clip || !clip.duration) return;
    const dur = Math.max(0.1, clip.duration);
    const cur = Math.max(0, Math.min(dur, videoEl.currentTime || 0));
    const startPct = (clip.trimStart / dur) * 100;
    const endPct = (clip.trimEnd / dur) * 100;
    const curPct = (cur / dur) * 100;

    videoTrimRange.style.left = `${startPct.toFixed(2)}%`;
    videoTrimRange.style.width = `${Math.max(0, endPct - startPct).toFixed(2)}%`;
    videoProgressFill.style.left = `${startPct.toFixed(2)}%`;
    videoProgressFill.style.width = `${Math.max(0, Math.min(endPct, curPct) - startPct).toFixed(2)}%`;
    videoPlayhead.style.left = `${curPct.toFixed(2)}%`;
    trimStartHandle.style.left = `${startPct.toFixed(2)}%`;
    trimEndHandle.style.left = `${endPct.toFixed(2)}%`;

    videoTimeCurrent.textContent = formatTime(cur);
    videoTrimDuration.textContent = `CLIP ${formatTime(Math.max(0, clip.trimEnd - clip.trimStart))}`;
    videoTimeTotal.textContent = formatTime(dur);
  }

  function updateVideoControlsUI() {
    const clip = clips[activeClipIdx];
    if (!clip) return;

    const preset = presetById[clip.presetId] || PRESETS[0];
    const prof = PROFILES[clip.profileIdx] || PROFILES[0];
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];
    const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];

    videoPresetReadout.textContent = (clip.intensity > 0 ? preset.name : 'Natural').toUpperCase();
    if (clips.length > 1) {
      videoCounter.textContent = `${activeClipIdx + 1} / ${clips.length}`;
      videoCounter.classList.remove('is-hidden');
    } else {
      videoCounter.classList.add('is-hidden');
    }

    videoProfileBtn.textContent = prof.label;
    videoProfileBtn.classList.toggle('is-active', prof.id !== 'auto');

    videoFormatBtn.value = fmt.id;
    videoFormatBtn.classList.toggle('is-active', fmt.id !== 'orig');

    videoSpeedBtn.textContent = spd.label;
    videoSpeedBtn.classList.toggle('is-active', spd.val < 0.99);

    const rot = (((Math.round((clip.rotateDeg || 0) / 90) % 4) + 4) % 4) * 90;
    videoRotateBtn.textContent = `Giro ${rot}°`;
    videoRotateBtn.classList.toggle('is-active', rot !== 0 || Math.abs(clip.angle || 0) > 0.5);

    const statusParts = ['CINE', prof.short, fmt.short, spd.short];
    if (rot) statusParts.push(`G${rot}`);
    if (clip.ibisEnabled) statusParts.push('IBIS');
    if (clip.aiAutoEnabled) statusParts.push('IA');
    if (clip.videoQuality === 'master') statusParts.push('4K');
    videoStatusBadge.textContent = statusParts.join(' · ');

    blendSelect.value = clip.preset2Id || '';
    videoCloudBtn.disabled = !!clip.cloudAiLoading;
    videoAiResult.textContent = clip.aiMessage || '';
    videoAiResult.classList.toggle('is-hidden', !clip.aiMessage);

    vidAutoBtn.classList.toggle('is-active', !!clip.aiAutoEnabled);
    videoEditorialButtons.forEach(([button, mode]) => {
      button.classList.toggle('is-active', clip.editorialMode === mode);
      button.setAttribute('aria-pressed', String(clip.editorialMode === mode));
    });
    vidPopBtn.classList.toggle('is-active', (clip.subjectPop || 0) > 0.05);
    vidOrtonBtn.classList.toggle('is-active', (clip.ortonGlow || 0) > 0.05);
    vidIbisBtn.classList.toggle('is-active', !!clip.ibisEnabled);
    vidHdrBtn.classList.toggle('is-active', (clip.fxHdr || 0) > 0.05);
    vidDreamBtn.classList.toggle('is-active', (clip.fxDream || 0) > 0.05);
    vidQualityBtn.textContent = clip.videoQuality === 'master' ? 'Calidad: Master 4K' : 'Calidad: Redes HD';
    vidQualityBtn.classList.toggle('is-active', clip.videoQuality === 'master');

    const pct = Math.round((clip.intensity || 0) * 100);
    vidIntensitySlider.value = String(pct);
    vidIntensityVal.textContent = `${pct}%`;

    const toneControls = [
      [vidExposureSlider, vidExposureVal, clip.exposure, 100, (v) => `${v.toFixed(1)} EV`, 0],
      [vidContrastSlider, vidContrastVal, clip.contrast, 100, (v) => `${Math.round(v * 100)}%`, 1],
      [vidShadowSlider, vidShadowVal, clip.shadowLift, 100, (v) => `${Math.round(v * 100)}%`, 0],
      [vidHighlightSlider, vidHighlightVal, clip.highlightRecover, 100, (v) => `${Math.round(v * 100)}%`, 0],
      [vidWarmthSlider, vidWarmthVal, clip.warmth, 100, (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`, 0],
      [vidTintSlider, vidTintVal, clip.tint, 100, (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`, 0],
      [vidSaturationSlider, vidSaturationVal, clip.colorSat, 100, (v) => `${Math.round(v * 100)}%`, 1]
    ];
    toneControls.forEach(([slider, value, current, scale, format, fallback]) => {
      if (!slider || !value) return;
      const toneValue = typeof current === 'number' ? current : fallback;
      slider.value = String(Math.round(toneValue * scale));
      value.textContent = format(toneValue);
    });
    for (const [slider, readout, key] of VIDEO_EXTRA_CONTROLS) {
      const percent = Math.round((clip[key] || 0) * 100);
      slider.value = String(percent);
      readout.textContent = percent + '%';
    }

    const angle = Math.round(clip.angle || 0);
    vidAngleSlider.value = String(angle);
    vidAngleVal.textContent = `${angle}°`;

    const zoomPct = Math.round((clip.zoom || 1.0) * 100);
    vidZoomSlider.value = String(zoomPct);
    vidZoomVal.textContent = `${(zoomPct / 100).toFixed(2)}×`;

    vidIconPlay.classList.toggle('is-hidden', isPlaying);
    vidIconPause.classList.toggle('is-hidden', !isPlaying);
    videoPlayBtn.classList.toggle('is-playing', isPlaying);

    refreshVideoFilmStripActive(clip);
    updateTimelineUI();
  }

  function startRenderLoop() {
    if (rafId !== null) return;
    let lastDraw = 0;
    let lastTime = -1;
    // Hidden decoder elements may stop receiving decoded-frame callbacks on Android.
    const tick = (now) => {
      rafId = null;
      const clip = clips[activeClipIdx];
      if (!clip || videoEditorScreen.classList.contains('is-hidden')) {
        return;
      }
      if (isPlaying && !videoEl.paused) {
        if (clip.trimEnd > clip.trimStart + 0.1 && videoEl.currentTime >= clip.trimEnd) {
          videoEl.currentTime = clip.trimStart;
        }
        if (now - lastDraw >= (mobilePreview ? 31 : 15) && lastTime !== videoEl.currentTime) {
          lastDraw = now;
          lastTime = videoEl.currentTime;
          renderCurrentVideoFrame();
          updateTimelineUI();
        }
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopRenderLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setPlaying(shouldPlay) {
    const clip = clips[activeClipIdx];
    const attempt = ++playAttempt;
    if (!shouldPlay) {
      videoEl.pause();
      isPlaying = false;
      stopRenderLoop();
      if (clip?.ready) {
        updateVideoControlsUI();
        renderCurrentVideoFrame();
      }
      return;
    }
    if (!clip?.ready || videoEl.readyState < 2) return;
    const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];
    if (videoEl.currentTime < clip.trimStart || videoEl.currentTime >= clip.trimEnd - 0.05) {
      videoEl.currentTime = clip.trimStart;
    }
    videoEl.playbackRate = spd.val;
    videoEl.muted = spd.val < 0.99;
    videoEl.play().then(() => {
      if (attempt !== playAttempt) return;
      isPlaying = true;
      updateVideoControlsUI();
      startRenderLoop();
    }).catch(() => {
      if (attempt !== playAttempt) return;
      isPlaying = false;
      updateVideoControlsUI();
      shared().showToast('No se pudo reproducir este vídeo.');
    });
  }

  function togglePlayPause() {
    setPlaying(!isPlaying);
  }

  videoEl.addEventListener('ended', () => {
    if (!isPlaying) return;
    setPlaying(false);
    setPlaying(true);
  });

  function selectVideoPreset(presetId) {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    const p = presetById[presetId];
    if (!p) return;
    clip.presetId = p.id;
    if (clip.intensity <= 0) clip.intensity = 1;
    const sp = p.defaultSpatial || {};
    clip.subjectPop = sp.subjectPop || 0.0;
    clip.skyDrama = sp.skyDrama || 0.0;
    clip.foregroundAnchor = sp.foregroundAnchor || 0.0;
    clip.ortonGlow = sp.ortonGlow || 0.0;
    clip.radialLight = sp.radialLight || 0.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  }

  async function loadActiveClip(idx) {
    const clip = clips[idx];
    if (!clip) return;
    clipLoad?.abort();
    const loading = new AbortController();
    clipLoad = loading;
    setPlaying(false);
    activeClipIdx = idx;
    clip.ready = false;
    videoPlayBtn.disabled = true;
    videoExportBtn.disabled = true;
    showVideoLoadStatus('Abriendo vídeo…');
    buildClipStrip();

    try {
      await waitForFirstVideoFrame(clip.url, loading.signal);
      if (loading.signal.aborted) return;
      const eng = ensureVideoEngine();
      if (!eng) throw new Error('No se pudo abrir el editor de vídeo. Cierra BlueDot y vuelve a abrirlo.');
      eng.resetVideoTexture();
      clip.width = videoEl.videoWidth;
      clip.height = videoEl.videoHeight;
      if (!renderCurrentVideoFrame(true)) {
        throw new Error('No se pudo mostrar el vídeo. Vuelve a abrir BlueDot o prueba con un clip corto.');
      }
      const resolvedDur = await resolveVideoDuration(videoEl);
      if (loading.signal.aborted) return;
      if (!(resolvedDur > 0)) throw new Error('No se pudo leer la duración del vídeo. Prueba con otro archivo.');
      clip.duration = resolvedDur;
      if (!clip.trimEnd || clip.trimEnd > clip.duration) {
        clip.trimStart = 0;
        clip.trimEnd = clip.duration;
      }

      const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];
      videoEl.playbackRate = spd.val;
      videoEl.muted = spd.val < 0.99;

      clip.ready = true;
      videoPlayBtn.disabled = false;
      videoExportBtn.disabled = false;
      showVideoLoadStatus('');
      updateVideoControlsUI();
      renderCurrentVideoFrame();
      updateVideoPresetThumbnails();

      if (!hintShown) {
        hintShown = true;
        videoReframeHint.classList.remove('is-hidden');
        setTimeout(() => videoReframeHint.classList.add('is-hidden'), 3200);
      }
    } catch (err) {
      if (loading.signal.aborted) return;
      const error = err instanceof Error ? err.message : 'Error al abrir el vídeo.';
      showVideoLoadStatus(error);
    } finally {
      if (clipLoad === loading) clipLoad = null;
    }
  }

  function handleVideoFilesSelected(fileList) {
    if (!fileList || !fileList.length) return;
    const arr = Array.from(fileList).filter((f) => {
      const t = (f.type || '').toLowerCase();
      const n = (f.name || '').toLowerCase();
      return t.indexOf('video/') === 0 || /\.(mp4|mov|m4v|webm)$/i.test(n);
    });
    if (!arr.length) {
      shared().showToast('Selecciona archivos de vídeo MP4 o MOV.');
      return;
    }

    revokeAllClips();
    clips = arr.map(createClipEntry);
    showTools = true;
    setVideoPanel(null);
    welcomeScreen.classList.add('is-hidden');
    videoEditorScreen.classList.remove('is-hidden');
    shared().protectEditorFromBack();
    loadActiveClip(0);
    videoFileInput.value = '';
  }

  // Timeline Seeking & Trim Dragging
  function clientXToTime(clientX) {
    const clip = clips[activeClipIdx];
    if (!clip || !clip.duration) return 0;
    const rect = videoTimeline.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return ratio * clip.duration;
  }

  function handleTimelinePointerMove(e) {
    const clip = clips[activeClipIdx];
    if (!clip || !activeDragMode) return;
    const t = clientXToTime(e.clientX);
    const minSpan = Math.min(0.5, clip.duration * 0.25);

    if (activeDragMode === 'start') {
      clip.trimStart = Math.max(0, Math.min(clip.trimEnd - minSpan, t));
      videoEl.currentTime = clip.trimStart;
    } else if (activeDragMode === 'end') {
      clip.trimEnd = Math.min(clip.duration, Math.max(clip.trimStart + minSpan, t));
      videoEl.currentTime = clip.trimEnd;
    } else if (activeDragMode === 'seek') {
      videoEl.currentTime = Math.max(clip.trimStart, Math.min(clip.trimEnd, t));
    }
    updateTimelineUI();
  }

  function beginTimelineDrag(mode, e) {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    e.preventDefault();
    e.stopPropagation();
    if (isPlaying) setPlaying(false);
    activeDragMode = mode;
    if (e.currentTarget && typeof e.currentTarget.setPointerCapture === 'function') {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    }
    handleTimelinePointerMove(e);
  }

  function endTimelineDrag(e) {
    if (!activeDragMode) return;
    activeDragMode = null;
    if (e.currentTarget && typeof e.currentTarget.releasePointerCapture === 'function') {
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    renderCurrentVideoFrame();
  }

  trimStartHandle.addEventListener('pointerdown', (e) => beginTimelineDrag('start', e));
  trimEndHandle.addEventListener('pointerdown', (e) => beginTimelineDrag('end', e));
  videoTimeline.addEventListener('pointerdown', (e) => {
    if (e.target === trimStartHandle || e.target === trimEndHandle || e.target.closest('.trim-handle')) return;
    beginTimelineDrag('seek', e);
  });
  videoTimeline.addEventListener('pointermove', handleTimelinePointerMove);
  trimStartHandle.addEventListener('pointermove', handleTimelinePointerMove);
  trimEndHandle.addEventListener('pointermove', handleTimelinePointerMove);
  window.addEventListener('pointerup', endTimelineDrag);
  window.addEventListener('pointercancel', endTimelineDrag);

  videoEl.addEventListener('seeked', () => {
    renderCurrentVideoFrame();
    updateTimelineUI();
  });

  videoCanvas.addEventListener('webglcontextlost', () => {
    const clip = clips[activeClipIdx];
    if (!clip?.ready) return;
    clip.ready = false;
    setPlaying(false);
    videoPlayBtn.disabled = true;
    videoExportBtn.disabled = true;
    showVideoLoadStatus('Restaurando vista previa…');
  });

  videoCanvas.addEventListener('webglcontextrestored', () => requestAnimationFrame(() => {
    const clip = clips[activeClipIdx];
    if (clip && !clipLoad && videoEl.readyState >= 2 && renderCurrentVideoFrame()) {
      clip.ready = clip.duration > 0;
      videoPlayBtn.disabled = !clip.ready;
      videoExportBtn.disabled = !clip.ready;
      if (clip.ready) showVideoLoadStatus('');
    }
  }));

  // Algunos contenedores (WebM de MediaRecorder, MOV con índice al final) reportan
  // una duración provisional en loadeddata y la corrigen después con durationchange.
  // Sin esto, trimEnd se queda corto y el clip exportado dura apenas unas décimas.
  videoEl.addEventListener('durationchange', () => {
    const clip = clips[activeClipIdx];
    const d = videoEl.duration;
    if (!clip || !Number.isFinite(d) || d <= 0.1) return;
    if (Math.abs(d - clip.duration) < 0.05) return;
    // Solo aceptar correcciones que alargan la duración provisional; un evento
    // tardío con un valor menor no debe encoger un clip ya válido.
    const provisional = clip.duration <= 0.25;
    if (d < clip.duration - 0.05 && !provisional) return;
    const wasFull = !clip.trimEnd || Math.abs(clip.trimEnd - clip.duration) < 0.05;
    clip.duration = d;
    if (wasFull) {
      clip.trimStart = 0;
      clip.trimEnd = d;
    } else {
      clip.trimEnd = Math.min(clip.trimEnd, d);
      clip.trimStart = Math.min(clip.trimStart, Math.max(0, clip.trimEnd - 0.1));
    }
    updateVideoControlsUI();
    updateTimelineUI();
  });

  // Preview Wrapper Interactions:
  // - Tap Play/Pause button toggles play
  // - Drag reframes the subject smoothly in all four social formats
  // - Hold >200ms without movement previews "Antes · Original"
  function getClipCrop(clip) {
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];
    const eng = ensureVideoEngine();
    if (eng && typeof window.BlueDotVideoEngine.computeVideoCropUV === 'function') {
      return window.BlueDotVideoEngine.computeVideoCropUV(
        clip.width || videoEl.videoWidth || 1920,
        clip.height || videoEl.videoHeight || 1080,
        fmt.id,
        clip.panX,
        clip.panY,
        clip.zoom,
        clip.rotateDeg,
        clip.angle,
        clip.ibisEnabled
      );
    }
    return { canPanX: fmt.id !== 'orig', canPanY: false, maxPanX: 0, maxPanY: 0 };
  }

  videoPreviewWrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#video-play-btn')) return;
    const clip = clips[activeClipIdx];
    if (!clip) return;
    const crop = getClipCrop(clip);
    const startX = e.clientX;
    const startY = e.clientY;
    const origPanX = clip.panX || 0.0;
    const origPanY = clip.panY || 0.0;

    const timer = setTimeout(() => {
      if (stagePointerState && !stagePointerState.moved) {
        isComparing = true;
        stagePointerState.comparing = true;
        videoOriginalBadge.classList.remove('is-hidden');
        renderCurrentVideoFrame();
      }
    }, 200);

    stagePointerState = {
      pointerId: e.pointerId,
      startX,
      startY,
      origPanX,
      origPanY,
      canPanX: crop.canPanX,
      canPanY: crop.canPanY,
      moved: false,
      comparing: false,
      timer
    };
    try { videoPreviewWrap.setPointerCapture(e.pointerId); } catch (_) {}
  });

  videoPreviewWrap.addEventListener('pointermove', (e) => {
    if (!stagePointerState || stagePointerState.pointerId !== e.pointerId) return;
    const dx = e.clientX - stagePointerState.startX;
    const dy = e.clientY - stagePointerState.startY;
    if (Math.hypot(dx, dy) > 8) {
      stagePointerState.moved = true;
      clearTimeout(stagePointerState.timer);
      if (stagePointerState.comparing) {
        isComparing = false;
        stagePointerState.comparing = false;
        videoOriginalBadge.classList.add('is-hidden');
      }
    }
    if (stagePointerState.moved) {
      const clip = clips[activeClipIdx];
      if (!clip) return;
      const canvasRect = videoCanvas.getBoundingClientRect();
      const w = Math.max(120, canvasRect.width || videoPreviewWrap.clientWidth || 320);
      const h = Math.max(120, canvasRect.height || videoPreviewWrap.clientHeight || 320);
      if (stagePointerState.canPanX) {
        clip.panX = Math.max(-1.0, Math.min(1.0, stagePointerState.origPanX - (dx / w) * 2.2));
      }
      if (stagePointerState.canPanY) {
        clip.panY = Math.max(-1.0, Math.min(1.0, stagePointerState.origPanY - (dy / h) * 2.2));
      }
      if (stagePointerState.canPanX || stagePointerState.canPanY) renderCurrentVideoFrame();
    }
  });

  function clearStagePointer(e) {
    if (!stagePointerState || (e && stagePointerState.pointerId !== e.pointerId)) return;
    clearTimeout(stagePointerState.timer);
    if (e && typeof videoPreviewWrap.hasPointerCapture === 'function' &&
        videoPreviewWrap.hasPointerCapture(e.pointerId)) {
      try { videoPreviewWrap.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    if (stagePointerState.comparing) {
      isComparing = false;
      videoOriginalBadge.classList.add('is-hidden');
      renderCurrentVideoFrame();
    } else if (!stagePointerState.moved && e?.type === 'pointerup' && !e.target.closest('#video-play-btn')) {
      togglePlayPause();
    }
    stagePointerState = null;
  }

  videoPreviewWrap.addEventListener('pointerup', clearStagePointer);
  videoPreviewWrap.addEventListener('pointercancel', clearStagePointer);

  // Event Bindings
  chooseVideosBtn.addEventListener('click', () => videoFileInput.click());
  addVideosBtn.addEventListener('click', () => videoFileInput.click());
  videoFileInput.addEventListener('change', (e) => handleVideoFilesSelected(e.target.files));

  videoHomeBtn.addEventListener('click', () => {
    revokeAllClips();
    videoEditorScreen.classList.add('is-hidden');
    welcomeScreen.classList.remove('is-hidden');
  });

  videoPlayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePlayPause();
  });

  videoProfileBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.profileIdx = (clip.profileIdx + 1) % PROFILES.length;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    updateVideoPresetThumbnails();
    shared().showToast(`Perfil cámara: ${PROFILES[clip.profileIdx].label}`);
  });

  videoFormatBtn.addEventListener('change', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.formatIdx = Math.max(0, FORMATS.findIndex(format => format.id === videoFormatBtn.value));
    const fmt = FORMATS[clip.formatIdx];
    clip.panX = 0;
    clip.panY = 0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    if (fmt.id !== 'orig') {
      shared().showToast(`${fmt.label}: arrastra sobre el vídeo para reencuadrar`);
    }
  });

  videoRotateBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    const steps = (((Math.round((clip.rotateDeg || 0) / 90) + 1) % 4) + 4) % 4;
    clip.rotateDeg = steps * 90;
    clip.panX = 0.0;
    clip.panY = 0.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    updateVideoPresetThumbnails();
    shared().showToast(`Orientación del vídeo: ${clip.rotateDeg}°`);
  });

  function markTrimStart() {
    const clip = clips[activeClipIdx];
    if (!clip || !clip.duration) return;
    const minSpan = Math.min(0.5, clip.duration * 0.25);
    const t = Math.max(0, Math.min(clip.trimEnd - minSpan, videoEl.currentTime || 0));
    clip.trimStart = t;
    videoEl.currentTime = t;
    updateTimelineUI();
    renderCurrentVideoFrame();
    shared().showToast(`Inicio del clip: ${formatTime(t)}`);
  }

  function markTrimEnd() {
    const clip = clips[activeClipIdx];
    if (!clip || !clip.duration) return;
    const minSpan = Math.min(0.5, clip.duration * 0.25);
    const t = Math.min(clip.duration, Math.max(clip.trimStart + minSpan, videoEl.currentTime || 0));
    clip.trimEnd = t;
    videoEl.currentTime = t;
    updateTimelineUI();
    renderCurrentVideoFrame();
    shared().showToast(`Fin del clip: ${formatTime(t)}`);
  }

  videoTrimStartBtn.addEventListener('click', markTrimStart);
  videoTrimEndBtn.addEventListener('click', markTrimEnd);
  videoTrimResetBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip || !clip.duration) return;
    clip.trimStart = 0;
    clip.trimEnd = clip.duration;
    videoEl.currentTime = 0;
    updateTimelineUI();
    renderCurrentVideoFrame();
    shared().showToast('Recorte restablecido al vídeo completo');
  });

  videoSpeedBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.speedIdx = (clip.speedIdx + 1) % SPEEDS.length;
    const spd = SPEEDS[clip.speedIdx];
    videoEl.playbackRate = spd.val;
    videoEl.muted = spd.val < 0.99;
    updateVideoControlsUI();
    shared().showToast(spd.val < 0.99 ? `Cámara lenta ${spd.label} (audio silenciado)` : 'Velocidad normal 1.0× (con audio)');
  });

  function setVideoPanel(panel) {
    activePanel = panel;
    const expanded = !!panel;
    videoEditorScreen.classList.toggle('is-preview-expanded', expanded);
    videoEditorScreen.classList.toggle('is-video-crop', panel === 'crop');
    videoEditorScreen.classList.toggle('is-video-rail-hidden', !showTools);
    for (const section of videoPanels) section.classList.toggle('is-hidden', section.dataset.videoPanel !== panel);
    for (const tool of videoTools) tool.setAttribute('aria-expanded', String(tool.dataset.videoTool === panel));
    videoManualModeBtn.setAttribute('aria-expanded', String(showTools && !expanded));
    videoManualModeBtn.classList.toggle('is-active', showTools && !expanded);
    videoAiModeBtn.setAttribute('aria-expanded', String(panel === 'ai'));
    if (panel === 'styles') updateVideoPresetThumbnails();
  }

  for (const tool of videoTools) tool.addEventListener('click', () => setVideoPanel(tool.dataset.videoTool));
  videoEditorScreen.querySelectorAll('[data-video-close]').forEach(button => button.addEventListener('click', () => setVideoPanel(null)));
  videoManualModeBtn.addEventListener('click', () => {
    showTools = activePanel ? true : !showTools;
    setVideoPanel(null);
  });
  videoAiModeBtn.setAttribute('aria-controls', 'video-panel-ai');
  videoAiModeBtn.addEventListener('click', () => setVideoPanel(activePanel === 'ai' ? null : 'ai'));

  for (const { id, label } of FORMATS) videoFormatBtn.add(new Option(label, id));
  blendSelect.add(new Option('Ninguno', ''));
  for (const preset of PRESETS) blendSelect.add(new Option(preset.name, preset.id));
  blendSelect.addEventListener('change', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.preset2Id = blendSelect.value;
    if (clip.preset2Id && clip.blendStrength === 0) clip.blendStrength = 0.35;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });
  document.getElementById('vid-style-none').addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.intensity = clip.subjectPop = clip.skyDrama = clip.foregroundAnchor = clip.ortonGlow = clip.radialLight = 0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  function boundedIdeaValue(idea, key, fallback) {
    const value = Number(idea && idea[key]);
    return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
  }

  function ensureLocalVideoAI(clip) {
    if (clip.aiAutoEnabled) return;
    clip.aiAutoEnabled = true;
    const eng = ensureVideoEngine();
    if (!clip.aiProfile && eng && videoEl.readyState >= 2) clip.aiProfile = eng.analyzeVideoFrame(videoEl);
  }

  function applyVideoCloudIdea(clip, idea, index) {
    if (!clip || !idea) return;
    if (!(clip.intensity > 0 && window.BlueDotEngine?.quickLooks?.some((look) => look.id === clip.presetId))) {
      if (presetById[idea.presetId]) clip.presetId = idea.presetId;
      clip.intensity = Math.min(0.65, boundedIdeaValue(idea, 'intensity', 0.4));
    }
    clip.subjectPop = Math.min(0.25, boundedIdeaValue(idea, 'subjectPop', 0));
    clip.skyDrama = Math.min(0.23, boundedIdeaValue(idea, 'skyDrama', 0));
    clip.ortonGlow = 0;
    clip.fxHdr = 0;
    clip.fxDream = Math.min(0.16, boundedIdeaValue(idea, 'fxDream', 0));
    clip.cloudAiIdeaIndex = index;
    ensureLocalVideoAI(clip);
    if (clips[activeClipIdx] === clip) {
      updateVideoControlsUI();
      renderCurrentVideoFrame();
      updateVideoPresetThumbnails();
    }
    const suffix = clip.cloudAiIdeas.length > 1 ? ` · idea ${index + 1}/${clip.cloudAiIdeas.length}` : '';
    shared().showToast(`✦ ${idea.title || 'Edición IA aplicada'}${suffix}`, 3600);
  }

  async function runVideoAIAssist() {
    const clip = clips[activeClipIdx];
    if (!clip || clip.cloudAiLoading) return;
    ensureLocalVideoAI(clip);
    if (clip.cloudAiIdeas.length) {
      const next = (clip.cloudAiIdeaIndex + 1) % clip.cloudAiIdeas.length;
      applyVideoCloudIdea(clip, clip.cloudAiIdeas[next], next);
      return;
    }

    updateVideoControlsUI();
    renderCurrentVideoFrame();
    updateVideoPresetThumbnails();
    if (!navigator.onLine) {
      shared().showToast('IA rápida local aplicada. Con internet tendrás sugerencias artísticas extra.', 4200);
      return;
    }
    if (!window.BlueDotCloudAI || typeof window.BlueDotCloudAI.analyzeVideo !== 'function') {
      shared().showToast('IA rápida local aplicada.', 3000);
      return;
    }

    clip.cloudAiLoading = true;
    videoCloudBtn.disabled = true;
    shared().showToast('Analizando cuatro momentos del vídeo…', 2600);
    try {
      const result = await window.BlueDotCloudAI.analyzeVideo(clip.file);
      clip.cloudAiIdeas = Array.isArray(result.ideas) ? result.ideas : [];
      if (!clip.cloudAiIdeas.length) throw new Error('La IA no devolvió ideas para este vídeo.');
      clip.aiMessage = result.summary || '';
      applyVideoCloudIdea(clip, clip.cloudAiIdeas[0], 0);
    } catch (error) {
      clip.aiMessage = `${error.message || 'IA online no disponible.'} Se mantiene la edición local.`;
      if (clips[activeClipIdx] === clip) shared().showToast(clip.aiMessage, 4200);
    } finally {
      clip.cloudAiLoading = false;
      updateVideoControlsUI();
    }
  }

  videoCloudBtn.addEventListener('click', runVideoAIAssist);

  videoEditorialButtons.forEach(([button, mode]) => {
    button.addEventListener('click', () => {
      const clip = clips[activeClipIdx];
      if (!clip) return;
      clip.editorialMode = clip.editorialMode === mode ? 0 : mode;
      updateVideoControlsUI();
      renderCurrentVideoFrame();
    });
  });

  vidAutoBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    const eng = ensureVideoEngine();
    if (!clip) return;
    clip.aiAutoEnabled = !clip.aiAutoEnabled;
    if (clip.aiAutoEnabled && eng && videoEl.readyState >= 2) {
      clip.aiProfile = eng.analyzeVideoFrame(videoEl);
      shared().showToast(`✦ IA Auto Balance: ${clip.aiProfile.label}`);
    }
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    updateVideoPresetThumbnails();
  });

  vidPopBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.subjectPop = (clip.subjectPop || 0) > 0.05 ? 0.0 : 0.72;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidOrtonBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.ortonGlow = (clip.ortonGlow || 0) > 0.05 ? 0.0 : 0.55;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidIbisBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.ibisEnabled = !clip.ibisEnabled;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    shared().showToast(clip.ibisEnabled ? 'IBIS 6% activado (estabilización suave)' : 'IBIS desactivado');
  });

  vidHdrBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.fxHdr = (clip.fxHdr || 0) > 0.05 ? 0.0 : 0.55;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidDreamBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.fxDream = (clip.fxDream || 0) > 0.05 ? 0.0 : 0.48;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidQualityBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.videoQuality = clip.videoQuality === 'master' ? 'social' : 'master';
    updateVideoControlsUI();
    shared().showToast(
      clip.videoQuality === 'master'
        ? 'Master 4K: resolución de hasta 4K'
        : 'Redes HD: hasta 1920 píxeles en el lado largo'
    );
  });

  vidIntensitySlider.addEventListener('input', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.intensity = (parseInt(vidIntensitySlider.value, 10) || 0) / 100.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  const VIDEO_EXTRA_CONTROLS = [['blend', 'blendStrength'], ['sharp', 'sharpStrength'],
    ['denoise', 'denoise'], ['glow', 'fxGlow'], ['grain', 'fxGrain'], ['blacks', 'toneBlack']]
    .map(([id, key]) => [document.getElementById(`vid-${id}-slider`), document.getElementById(`vid-${id}-val`), key]);

  const VIDEO_TONE_CONTROLS = [
    [vidExposureSlider, vidExposureVal, 'exposure', 100, (v) => `${v.toFixed(1)} EV`],
    [vidContrastSlider, vidContrastVal, 'contrast', 100, (v) => `${Math.round(v * 100)}%`],
    [vidShadowSlider, vidShadowVal, 'shadowLift', 100, (v) => `${Math.round(v * 100)}%`],
    [vidHighlightSlider, vidHighlightVal, 'highlightRecover', 100, (v) => `${Math.round(v * 100)}%`],
    [vidWarmthSlider, vidWarmthVal, 'warmth', 100, (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`],
    [vidTintSlider, vidTintVal, 'tint', 100, (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`],
    [vidSaturationSlider, vidSaturationVal, 'colorSat', 100, (v) => `${Math.round(v * 100)}%`],
    ...VIDEO_EXTRA_CONTROLS.map(([slider, readout, key]) =>
      [slider, readout, key, 100, (value) => Math.round(value * 100) + '%'])
  ];
  VIDEO_TONE_CONTROLS.forEach(([slider, value, key, scale, format]) => {
    if (!slider) return;
    slider.addEventListener('input', () => {
      const clip = clips[activeClipIdx];
      if (!clip) return;
      clip[key] = (parseFloat(slider.value) || 0) / scale;
      if (value) value.textContent = format(clip[key]);
      renderCurrentVideoFrame();
    });
  });

  vidAngleSlider.addEventListener('input', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.angle = Math.max(-15, Math.min(15, parseInt(vidAngleSlider.value, 10) || 0));
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidZoomSlider.addEventListener('input', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.zoom = Math.max(1.0, Math.min(3.0, (parseInt(vidZoomSlider.value, 10) || 100) / 100.0));
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  vidResetTransformBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.rotateDeg = 0;
    clip.angle = 0.0;
    clip.zoom = 1.0;
    clip.panX = 0.0;
    clip.panY = 0.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    updateVideoPresetThumbnails();
    shared().showToast('Giro, enderezado y zoom restablecidos');
  });

  videoExportBtn.addEventListener('click', async () => {
    const clip = clips[activeClipIdx];
    if (!clip?.ready || !window.BlueDotVideoExporter) return;
    setPlaying(false);
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];
    const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];

    videoExportBtn.disabled = true;
    shared().setBusy(true, 'Exportando vídeo…', true);

    // Evita que la pantalla se apague y detenga la captura de frames.
    // No se espera la petición: en algunos navegadores puede tardar y bloquearía
    // el inicio de la exportación. Si llega tarde, se libera inmediatamente.
    let screenWakeLock = null;
    let exportFinished = false;
    try {
      if (navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        navigator.wakeLock.request('screen').then((lock) => {
          if (exportFinished) {
            try { lock.release(); } catch (_) {}
          } else {
            screenWakeLock = lock;
          }
        }).catch(() => {});
      }
    } catch (_) {}

    try {
      const result = await window.BlueDotVideoExporter.exportTrimmedVideo({
        sourceFile: clip.file,
        videoUrl: clip.url,
        fileName: clip.name,
        srcW: clip.width,
        srcH: clip.height,
        trimStart: clip.trimStart,
        trimEnd: clip.trimEnd,
        format: fmt.id,
        speed: spd.val,
        videoQuality: clip.videoQuality || 'social',
        transform: {
          rotateDeg: clip.rotateDeg || 0,
          angle: clip.angle || 0,
          zoom: clip.zoom || 1.0,
          panX: clip.panX || 0,
          panY: clip.panY || 0
        },
        renderState: videoRenderState(clip),
        onFallback: () => shared().showToast('Exportación compatible en tiempo real. Mantén BlueDot visible.', 3800),
        onProgress: (pct) => {
          const rounded = Math.round(pct);
          const statusEl = document.getElementById('export-status');
          if (statusEl) statusEl.textContent = `Exportando vídeo… ${rounded}%`;
          shared().setExportProgress(pct);
        }
      });

      const mb = (result.blob.size / (1024 * 1024)).toFixed(1);
      result.file._telemetry = `${result.width}×${result.height} · ${mb} MB`;

      shared().setBusy(false);
      shared().showReadySheet([result.file], { isVideo: true });
    } catch (err) {
      shared().setBusy(false);
      shared().showToast((err && err.message) || 'No se pudo exportar el vídeo');
    } finally {
      exportFinished = true;
      if (screenWakeLock && typeof screenWakeLock.release === 'function') {
        try { await screenWakeLock.release(); } catch (_) {}
      }
      videoExportBtn.disabled = false;
    }
  });

  // Init live 12-preset strip
  buildVideoFilmStrip();
})();
