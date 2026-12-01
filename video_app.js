/**
 * BlueDot Video Controller — Integrated inside BlueDot
 * Handles Sony A7R III MP4/MOV clips, trim Start/End handles, CST profile toggle,
 * 16:9 / 9:16 Reels / 4:5 Feed reframe pan, 1.0x / 0.5x / 0.25x slow-motion,
 * IA & Optica drawer, 12 live preset thumbnails, hold-to-compare, and MP4 export.
 */
(function () {
  'use strict';

  const PRESETS = window.VIDEO_PRESETS || [];
  const DEFAULT_PRESET_ID = 'tide-matte';

  const PROFILES = [
    { id: 'auto',  label: 'Auto / PP Off', short: 'AUTO' },
    { id: 'hlg',   label: 'Sony HLG (PP10)', short: 'HLG' },
    { id: 'slog2', label: 'Sony S-Log2 / Cine4', short: 'SLOG2' }
  ];

  const FORMATS = [
    { id: '16:9', label: '16:9 Orig', short: '16:9' },
    { id: '9:16', label: '9:16 Reels', short: '9:16' },
    { id: '4:5',  label: '4:5 Feed', short: '4:5' }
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
  const videoOptDrawerBtn  = document.getElementById('video-opt-drawer-btn');
  const videoProfileBtn    = document.getElementById('video-profile-btn');
  const videoFormatBtn     = document.getElementById('video-format-btn');
  const videoSpeedBtn      = document.getElementById('video-speed-btn');
  const videoPreviewWrap   = document.getElementById('video-preview-wrapper');
  const videoCanvas        = document.getElementById('video-preview-canvas');
  const videoEl            = document.getElementById('video-source-el');
  const videoPlayBtn       = document.getElementById('video-play-btn');
  const vidIconPlay        = document.getElementById('vid-icon-play');
  const vidIconPause       = document.getElementById('vid-icon-pause');
  const videoStatusBadge   = document.getElementById('video-status-badge');
  const videoOriginalBadge = document.getElementById('video-original-badge');
  const videoReframeHint   = document.getElementById('video-reframe-hint');
  const videoClipStripWrap = document.getElementById('video-clip-strip-wrap');
  const videoClipStrip     = document.getElementById('video-clip-strip');
  const videoTimelineWrap  = document.getElementById('video-timeline-wrap');
  const videoTimeCurrent   = document.getElementById('video-time-current');
  const videoTrimDuration  = document.getElementById('video-trim-duration');
  const videoTimeTotal     = document.getElementById('video-time-total');
  const videoTimeline      = document.getElementById('video-timeline');
  const videoTrimRange     = document.getElementById('video-trim-range');
  const videoProgressFill  = document.getElementById('video-progress-fill');
  const videoPlayhead      = document.getElementById('video-playhead');
  const trimStartHandle    = document.getElementById('trim-start-handle');
  const trimEndHandle      = document.getElementById('trim-end-handle');
  const videoOptDrawer     = document.getElementById('video-opt-drawer');
  const vidAutoBtn         = document.getElementById('vid-auto-btn');
  const vidPopBtn          = document.getElementById('vid-pop-btn');
  const vidOrtonBtn        = document.getElementById('vid-orton-btn');
  const vidIbisBtn         = document.getElementById('vid-ibis-btn');
  const vidHdrBtn          = document.getElementById('vid-hdr-btn');
  const vidDreamBtn        = document.getElementById('vid-dream-btn');
  const vidQualityBtn      = document.getElementById('vid-quality-btn');
  const vidIntensitySlider = document.getElementById('vid-intensity-slider');
  const vidIntensityVal    = document.getElementById('vid-intensity-val');
  const videoFilmStrip     = document.getElementById('video-film-strip');
  const videoExportBtn     = document.getElementById('video-export-btn');

  // State
  let engine = null;
  let clips = [];
  let activeClipIdx = -1;
  let rafId = null;
  let isPlaying = false;
  let isComparing = false;
  let optDrawerOpen = false;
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
    const sp = (defPreset && defPreset.defaultSpatial) || {};
    return {
      file,
      name: file.name || 'clip.mp4',
      url: URL.createObjectURL(file),
      duration: 0,
      width: 0,
      height: 0,
      presetId: defPreset ? defPreset.id : 'tide-matte',
      profileIdx: 0,
      formatIdx: 0,
      speedIdx: 0,
      panX: 0.0,
      intensity: 1.0,
      aiAutoEnabled: false,
      aiProfile: null,
      subjectPop: sp.subjectPop || 0.0,
      skyDrama: sp.skyDrama || 0.0,
      foregroundAnchor: sp.foregroundAnchor || 0.0,
      ortonGlow: sp.ortonGlow || 0.0,
      radialLight: sp.radialLight || 0.0,
      ibisEnabled: false,
      fxHdr: 0.0,
      fxDream: 0.0,
      videoQuality: 'social',
      trimStart: 0,
      trimEnd: 0,
      thumbDataUrl: ''
    };
  }

  function revokeAllClips() {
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
    const clip = clips[activeClipIdx];
    const eng = ensureVideoEngine();
    if (!clip || !eng || videoEl.readyState < 2) return;
    const prof = PROFILES[clip.profileIdx] || PROFILES[0];
    const thumbs = eng.renderPresetThumbnails(videoEl, 84, {
      camProfile: prof.id,
      aiAutoEnabled: clip.aiAutoEnabled,
      aiProfile: clip.aiProfile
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

  function renderCurrentVideoFrame() {
    const clip = clips[activeClipIdx];
    const eng = ensureVideoEngine();
    if (!clip || !eng || videoEl.readyState < 2) return;

    const prof = PROFILES[clip.profileIdx] || PROFILES[0];
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];

    eng.render(videoEl, {
      presetId: clip.presetId,
      camProfile: prof.id,
      format: fmt.id,
      panX: clip.panX,
      ibisEnabled: clip.ibisEnabled,
      intensity: clip.intensity,
      compareOriginal: isComparing,
      aiAutoEnabled: clip.aiAutoEnabled,
      aiProfile: clip.aiProfile,
      subjectPop: clip.subjectPop,
      skyDrama: clip.skyDrama,
      foregroundAnchor: clip.foregroundAnchor,
      ortonGlow: clip.ortonGlow,
      radialLight: clip.radialLight,
      fxHdr: clip.fxHdr,
      fxDream: clip.fxDream,
      time: isPlaying ? performance.now() * 0.001 : (videoEl.currentTime || 0.25)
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

    videoPresetReadout.textContent = (preset.name || 'FILM').toUpperCase();
    if (clips.length > 1) {
      videoCounter.textContent = `${activeClipIdx + 1} / ${clips.length}`;
      videoCounter.classList.remove('is-hidden');
    } else {
      videoCounter.classList.add('is-hidden');
    }

    videoProfileBtn.textContent = prof.label;
    videoProfileBtn.classList.toggle('is-active', prof.id !== 'auto');

    videoFormatBtn.textContent = fmt.label;
    videoFormatBtn.classList.toggle('is-active', fmt.id !== '16:9');

    videoSpeedBtn.textContent = spd.label;
    videoSpeedBtn.classList.toggle('is-active', spd.val < 0.99);

    const statusParts = ['CINE', prof.short, fmt.short, spd.short];
    if (clip.ibisEnabled) statusParts.push('IBIS');
    if (clip.aiAutoEnabled) statusParts.push('IA');
    if (clip.videoQuality === 'master') statusParts.push('4K60');
    videoStatusBadge.textContent = statusParts.join(' · ');

    videoOptDrawerBtn.classList.toggle('is-active', optDrawerOpen);
    videoOptDrawer.classList.toggle('is-hidden', !optDrawerOpen);
    videoOptDrawerBtn.setAttribute('aria-expanded', String(optDrawerOpen));

    vidAutoBtn.classList.toggle('is-active', !!clip.aiAutoEnabled);
    vidPopBtn.classList.toggle('is-active', (clip.subjectPop || 0) > 0.05);
    vidOrtonBtn.classList.toggle('is-active', (clip.ortonGlow || 0) > 0.05);
    vidIbisBtn.classList.toggle('is-active', !!clip.ibisEnabled);
    vidHdrBtn.classList.toggle('is-active', (clip.fxHdr || 0) > 0.05);
    vidDreamBtn.classList.toggle('is-active', (clip.fxDream || 0) > 0.05);
    vidQualityBtn.textContent = clip.videoQuality === 'master' ? 'Calidad: Master 4K 60fps' : 'Calidad: Redes 1080p';
    vidQualityBtn.classList.toggle('is-active', clip.videoQuality === 'master');

    const pct = Math.round((clip.intensity || 0) * 100);
    vidIntensitySlider.value = String(pct);
    vidIntensityVal.textContent = `${pct}%`;

    vidIconPlay.classList.toggle('is-hidden', isPlaying);
    vidIconPause.classList.toggle('is-hidden', !isPlaying);
    videoPlayBtn.classList.toggle('is-playing', isPlaying);

    refreshVideoFilmStripActive(clip);
    updateTimelineUI();
  }

  function startRenderLoop() {
    if (rafId !== null) return;
    const tick = () => {
      const clip = clips[activeClipIdx];
      if (!clip || videoEditorScreen.classList.contains('is-hidden')) {
        stopRenderLoop();
        return;
      }
      if (isPlaying && !videoEl.paused) {
        if (clip.trimEnd > clip.trimStart + 0.1 && videoEl.currentTime >= clip.trimEnd) {
          videoEl.currentTime = clip.trimStart;
        }
        renderCurrentVideoFrame();
        updateTimelineUI();
        rafId = requestAnimationFrame(tick);
      } else {
        stopRenderLoop();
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
    if (!clip || videoEl.readyState < 2) return;
    const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];

    if (shouldPlay) {
      if (videoEl.currentTime < clip.trimStart || videoEl.currentTime >= clip.trimEnd - 0.05) {
        videoEl.currentTime = clip.trimStart;
      }
      videoEl.playbackRate = spd.val;
      videoEl.muted = spd.val < 0.99;
      videoEl.play().then(() => {
        isPlaying = true;
        updateVideoControlsUI();
        startRenderLoop();
      }).catch(() => {
        isPlaying = false;
        updateVideoControlsUI();
      });
    } else {
      try { videoEl.pause(); } catch (_) {}
      isPlaying = false;
      stopRenderLoop();
      updateVideoControlsUI();
      renderCurrentVideoFrame();
    }
  }

  function togglePlayPause() {
    setPlaying(!isPlaying);
  }

  function selectVideoPreset(presetId) {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    const p = presetById[presetId];
    if (!p) return;
    clip.presetId = p.id;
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
    activeClipIdx = idx;
    setPlaying(false);
    buildClipStrip();

    const eng = ensureVideoEngine();
    if (eng) eng.resetVideoTexture();

    videoEl.muted = false;
    videoEl.src = clip.url;
    videoEl.load();

    try {
      await new Promise((resolve, reject) => {
        const onReady = () => {
          cleanup();
          resolve();
        };
        const onErr = () => {
          cleanup();
          reject(new Error('No se pudo cargar este vídeo.'));
        };
        const cleanup = () => {
          videoEl.removeEventListener('loadeddata', onReady);
          videoEl.removeEventListener('error', onErr);
        };
        videoEl.addEventListener('loadeddata', onReady, { once: true });
        videoEl.addEventListener('error', onErr, { once: true });
      });

      clip.duration = Math.max(0.2, videoEl.duration || 1.0);
      clip.width = videoEl.videoWidth || 1920;
      clip.height = videoEl.videoHeight || 1080;
      if (!clip.trimEnd || clip.trimEnd > clip.duration) {
        clip.trimStart = 0;
        clip.trimEnd = clip.duration;
      }

      const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];
      videoEl.playbackRate = spd.val;
      videoEl.muted = spd.val < 0.99;

      if (!clip.aiProfile && eng) {
        clip.aiProfile = eng.analyzeVideoFrame(videoEl);
      }

      updateVideoControlsUI();
      renderCurrentVideoFrame();
      updateVideoPresetThumbnails();

      if (!hintShown) {
        hintShown = true;
        videoReframeHint.classList.remove('is-hidden');
        setTimeout(() => videoReframeHint.classList.add('is-hidden'), 3200);
      }
    } catch (err) {
      shared().showToast((err && err.message) || 'Error al abrir el vídeo');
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
    welcomeScreen.classList.add('is-hidden');
    videoEditorScreen.classList.remove('is-hidden');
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

  // Preview Wrapper Interactions:
  // - Tap Play/Pause button toggles play
  // - Horizontal drag in 9:16 or 4:5 reframes subject smoothly
  // - Hold >200ms without movement previews "Antes · Original"
  videoPreviewWrap.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#video-play-btn')) return;
    const clip = clips[activeClipIdx];
    if (!clip) return;
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];
    const canPan = fmt.id === '9:16' || fmt.id === '4:5';
    const startX = e.clientX;
    const startY = e.clientY;
    const origPan = clip.panX || 0.0;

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
      origPan,
      canPan,
      moved: false,
      comparing: false,
      timer
    };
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
    if (stagePointerState.moved && stagePointerState.canPan) {
      const clip = clips[activeClipIdx];
      if (!clip) return;
      const w = Math.max(120, videoPreviewWrap.clientWidth || 320);
      clip.panX = Math.max(-1.0, Math.min(1.0, stagePointerState.origPan - (dx / w) * 2.2));
      renderCurrentVideoFrame();
    }
  });

  function clearStagePointer(e) {
    if (!stagePointerState || (e && stagePointerState.pointerId !== e.pointerId)) return;
    clearTimeout(stagePointerState.timer);
    if (stagePointerState.comparing) {
      isComparing = false;
      videoOriginalBadge.classList.add('is-hidden');
      renderCurrentVideoFrame();
    } else if (!stagePointerState.moved && e && !e.target.closest('#video-play-btn')) {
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

  videoFormatBtn.addEventListener('click', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.formatIdx = (clip.formatIdx + 1) % FORMATS.length;
    const fmt = FORMATS[clip.formatIdx];
    if (fmt.id === '16:9') clip.panX = 0.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
    if (fmt.id !== '16:9') {
      shared().showToast(`${fmt.label}: arrastra ↔ sobre el vídeo para reencuadrar`);
    }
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

  videoOptDrawerBtn.addEventListener('click', () => {
    optDrawerOpen = !optDrawerOpen;
    updateVideoControlsUI();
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
        ? 'Master 4K Pro: hasta 4K · 60fps · 35 Mbps'
        : 'Redes 1080p: ideal para Reels y Feed IG'
    );
  });

  vidIntensitySlider.addEventListener('input', () => {
    const clip = clips[activeClipIdx];
    if (!clip) return;
    clip.intensity = (parseInt(vidIntensitySlider.value, 10) || 0) / 100.0;
    updateVideoControlsUI();
    renderCurrentVideoFrame();
  });

  videoExportBtn.addEventListener('click', async () => {
    const clip = clips[activeClipIdx];
    if (!clip || !window.BlueDotVideoExporter) return;
    if (typeof HTMLCanvasElement.prototype.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      shared().showToast('Tu navegador no soporta exportación de vídeo en local (usa Chrome/Safari iOS 16+)', 4200);
      return;
    }

    setPlaying(false);
    const prof = PROFILES[clip.profileIdx] || PROFILES[0];
    const fmt = FORMATS[clip.formatIdx] || FORMATS[0];
    const spd = SPEEDS[clip.speedIdx] || SPEEDS[0];

    videoExportBtn.disabled = true;
    shared().setBusy(true, 'Exportando vídeo GPU 0%…', true);

    try {
      const result = await window.BlueDotVideoExporter.exportTrimmedVideo({
        videoUrl: clip.url,
        fileName: clip.name,
        srcW: clip.width,
        srcH: clip.height,
        trimStart: clip.trimStart,
        trimEnd: clip.trimEnd,
        format: fmt.id,
        speed: spd.val,
        videoQuality: clip.videoQuality || 'social',
        renderState: {
          presetId: clip.presetId,
          camProfile: prof.id,
          panX: clip.panX,
          ibisEnabled: clip.ibisEnabled,
          intensity: clip.intensity,
          aiAutoEnabled: clip.aiAutoEnabled,
          aiProfile: clip.aiProfile,
          subjectPop: clip.subjectPop,
          skyDrama: clip.skyDrama,
          foregroundAnchor: clip.foregroundAnchor,
          ortonGlow: clip.ortonGlow,
          radialLight: clip.radialLight,
          fxHdr: clip.fxHdr,
          fxDream: clip.fxDream
        },
        onProgress: (pct) => {
          const rounded = Math.round(pct);
          const statusEl = document.getElementById('export-status');
          if (statusEl) statusEl.textContent = `Renderizando clip GPU ${rounded}%…`;
          shared().setExportProgress(pct);
        }
      });

      const mb = (result.blob.size / (1024 * 1024)).toFixed(1);
      result.file._telemetry = `${result.width}×${result.height} · ${result.fps}fps · ${mb} MB`;

      shared().setBusy(false);
      await shared().shareOrDownloadFiles([result.file], false, { isVideo: true });
    } catch (err) {
      shared().setBusy(false);
      shared().showToast((err && err.message) || 'No se pudo exportar el vídeo');
    } finally {
      videoExportBtn.disabled = false;
    }
  });

  // Init live 12-preset strip
  buildVideoFilmStrip();
})();
