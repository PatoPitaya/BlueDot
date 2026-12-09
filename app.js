/**
 * BlueDot · Mobile Controller & PWA Logic
 * Supports:
 * - Non-destructive Multi-Layer Editing ("Capas": adjustment & image layers, blend modes, opacity, masks)
 * - Combinable Dual AI ("✦ IA Luz" + "☾ IA Dark") with independent 0-100% sliders + Color / Panchromatic B&W (0-180%)
 * - Two-Image Fusion ("Fusión": Sujeto Nítido, Estelas, Suave, Oscuro) for motion + sharp subject composites
 * - RAW/JPEG/PNG photo input, browser-local RAW development, and EXIF metadata
 * - Automatic Noise & Sharpness / Motion-Blur Detection + Paint-to-Sharpen "Súper-Nitidez" Brush
 * - Pinch-to-zoom (1.0x-3.0x), drag pan, manual straighten (-15°..+15°), & Orig / 4:5 V / 5:4 H crops
 * - Dual-filter combining + continuous 0-100% manual opacity sliders
 * - Full-res 42.4 MP JPEG / Master PNG export & native Web Share API
 */
(function () {
  'use strict';

  const PRESETS = window.FILM_PRESETS || [];
  const DEFAULT_PRESET_ID = 'tide-matte';
  const DEFAULT_INTENSITY = 1.0;

  const CROP_MODES = {
    original: { id: 'original', label: 'Orig', suffix: '' },
    '4:5':    { id: '4:5',      label: '4:5 V', suffix: '_4x5V' },
    '5:4':    { id: '5:4',      label: '5:4 H', suffix: '_5x4H' },
    '9:16':   { id: '9:16',     label: '9:16 Historia', suffix: '_9x16Historia' }
  };

  // DOM References
  const fileInput           = document.getElementById('file-input');
  const fusionFileInput     = document.getElementById('fusion-file-input');
  const layerImageInput     = document.getElementById('layer-image-input');
  const customLogoInput     = document.getElementById('custom-logo-input');
  const welcomeScreen       = document.getElementById('welcome-screen');
  const editorScreen        = document.getElementById('editor-screen');
  const videoEditorScreen   = document.getElementById('video-editor-screen');
  const choosePhotosBtn     = document.getElementById('choose-photos-btn');
  const ftpWatchBtn         = document.getElementById('ftp-watch-btn');
  const ftpWatchLabel       = document.getElementById('ftp-watch-label');
  const ftpWatchDot         = document.getElementById('ftp-watch-dot');
  const ftpFolderChangeBtn  = document.getElementById('ftp-folder-change-btn');
  const ftpWatchHelp        = document.getElementById('ftp-watch-help');
  const photoHomeBtn        = document.getElementById('photo-home-btn');
  const addPhotosBtn        = document.getElementById('add-photos-btn');
  const presetReadout       = document.getElementById('preset-readout');
  const photoCounter        = document.getElementById('photo-counter');
  const applyAllBtn         = document.getElementById('apply-all-btn');
  const photoResetBtn       = document.getElementById('photo-reset-btn');
  const previewWrapper      = document.getElementById('preview-wrapper');
  const editorialFrameStage = document.getElementById('editorial-frame-stage');
  const editorialTopMeta    = document.getElementById('editorial-top-meta');
  const editorialDateOut    = document.getElementById('editorial-date-out');
  const editorialTitleOut   = document.getElementById('editorial-title-out');
  const editorialPhotoSlot  = document.getElementById('editorial-photo-slot');
  const editorialStampCanvas = document.getElementById('editorial-stamp-canvas');
  const editorialBotMeta    = document.getElementById('editorial-bot-meta');
  const editorialGearOut    = document.getElementById('editorial-gear-out');
  const editorialParamsOut  = document.getElementById('editorial-params-out');
  const layerCompositeCanvas = document.getElementById('layer-composite-canvas');
  const previewCanvas       = document.getElementById('preview-canvas');
  const cropGrid            = document.getElementById('crop-grid');
  const aiBadge             = document.getElementById('ai-badge');
  const originalBadge       = document.getElementById('original-badge');
  const compareHint         = document.getElementById('compare-hint');
  const aiSuggestionBar     = document.getElementById('ai-suggestion-bar');
  const aiSugText           = document.getElementById('ai-sug-text');
  const aiSugApply          = document.getElementById('ai-sug-apply');
  const aiSugNext           = document.getElementById('ai-sug-next');
  const aiSugClose          = document.getElementById('ai-sug-close');
  const thumbStripWrap      = document.getElementById('thumb-strip-wrap');
  const thumbStrip          = document.getElementById('thumb-strip');
  const aiDrawer            = document.getElementById('ai-drawer');
  const aiAutoBtn           = document.getElementById('ai-auto-btn');
  const aiLightBtn          = document.getElementById('ai-light-btn');
  const aiDarkBtn           = document.getElementById('ai-dark-btn');
  const aiOffBtn            = document.getElementById('ai-off-btn');
  const bwToggleBtn         = document.getElementById('bw-toggle-btn');
  const aiLightVal          = document.getElementById('ai-light-val');
  const aiLightSlider       = document.getElementById('ai-light-slider');
  const aiDarkVal           = document.getElementById('ai-dark-val');
  const aiDarkSlider        = document.getElementById('ai-dark-slider');
  const colorVal            = document.getElementById('color-val');
  const colorSlider         = document.getElementById('color-slider');
  const subjectPopVal       = document.getElementById('subject-pop-val');
  const subjectPopSlider    = document.getElementById('subject-pop-slider');
  const skyDramaVal         = document.getElementById('sky-drama-val');
  const skyDramaSlider      = document.getElementById('sky-drama-slider');
  const ortonGlowVal        = document.getElementById('orton-glow-val');
  const ortonGlowSlider     = document.getElementById('orton-glow-slider');
  const cropDrawer          = document.getElementById('crop-drawer');
  const ratioOrigBtn        = document.getElementById('ratio-orig-btn');
  const ratio916Btn         = document.getElementById('ratio-916-btn');
  const flipHBtn            = document.getElementById('flip-h-btn');
  const ratio45Btn          = document.getElementById('ratio-45-btn');
  const ratio54Btn          = document.getElementById('ratio-54-btn');
  const cropResetBtn        = document.getElementById('crop-reset-btn');
  const exportSocialBtn     = document.getElementById('export-social-btn');
  const exportOrigBtn       = document.getElementById('export-orig-btn');
  const exportPngBtn        = document.getElementById('export-png-btn');
  const frameToggleBtn      = document.getElementById('frame-toggle-btn');
  const stampToggleBtn      = document.getElementById('stamp-toggle-btn');
  const stampLogoBtn        = document.getElementById('stamp-logo-btn');
  const stampLogoResetBtn   = document.getElementById('stamp-logo-reset-btn');
  const frameOptionsRow     = document.getElementById('frame-options-row');
  const frameDrawer        = document.getElementById('frame-drawer');
  const frameIvoryBtn       = document.getElementById('frame-ivory-btn');
  const frameGraphiteBtn    = document.getElementById('frame-graphite-btn');
  const frameTitleInput     = document.getElementById('frame-title-input');
  const zoomVal             = document.getElementById('zoom-val');
  const zoomSlider          = document.getElementById('zoom-slider');
  const angleVal            = document.getElementById('angle-val');
  const angleSlider         = document.getElementById('angle-slider');
  const blendDrawer         = document.getElementById('blend-drawer');
  const primaryNameVal      = document.getElementById('primary-name-val');
  const opacityVal          = document.getElementById('opacity-val');
  const opacitySlider       = document.getElementById('opacity-slider');
  const blendStrip          = document.getElementById('blend-strip');
  const secondarySliderWrap = document.getElementById('secondary-slider-wrap');
  const secondaryNameVal    = document.getElementById('secondary-name-val');
  const opacity2Val         = document.getElementById('opacity2-val');
  const opacity2Slider      = document.getElementById('opacity2-slider');
  const sharpDrawer         = document.getElementById('sharp-drawer');
  const diagReadout         = document.getElementById('diag-readout');
  const brushPaintBtn       = document.getElementById('brush-paint-btn');
  const brushEraseBtn       = document.getElementById('brush-erase-btn');
  const brushAllBtn         = document.getElementById('brush-all-btn');
  const brushClearBtn       = document.getElementById('brush-clear-btn');
  const sharpVal            = document.getElementById('sharp-val');
  const sharpSlider         = document.getElementById('sharp-slider');
  const deblurVal           = document.getElementById('deblur-val');
  const deblurSlider        = document.getElementById('deblur-slider');
  const denoiseVal          = document.getElementById('denoise-val');
  const denoiseSlider       = document.getElementById('denoise-slider');
  const fusionAddBtn        = document.getElementById('fusion-add-btn');
  const fusionSourceStrip   = document.getElementById('fusion-source-strip');
  const fusionClearBtn      = document.getElementById('fusion-clear-btn');
  const fusionModeSharp     = document.getElementById('fusion-mode-sharp');
  const fusionModeScreen    = document.getElementById('fusion-mode-screen');
  const fusionModeMix       = document.getElementById('fusion-mode-mix');
  const fusionModeDark      = document.getElementById('fusion-mode-dark');
  const fusionVal           = document.getElementById('fusion-val');
  const fusionSlider        = document.getElementById('fusion-slider');
  const aiDrawerBtn         = document.getElementById('ai-drawer-btn');
  const manualModeBtn       = document.getElementById('manual-mode-btn');
  const fxDrawerBtn         = document.getElementById('fx-drawer-btn');
  const fxDrawer            = document.getElementById('fx-drawer');
  const fxModeStrip         = document.getElementById('fx-mode-strip');
  const fxAiBtn             = document.getElementById('fx-ai-btn');
  const fxSliderPanel       = document.getElementById('fx-slider-panel');
  const fxAmountLabel       = document.getElementById('fx-amount-label');
  const fxAmountVal         = document.getElementById('fx-amount-val');
  const fxAmountSlider      = document.getElementById('fx-amount-slider');
  const fxResetBtn          = document.getElementById('fx-reset-btn');
  const fxExtraRow          = document.getElementById('fx-extra-row');
  const fxAngleWrap         = document.getElementById('fx-angle-wrap');
  const fxAngleVal          = document.getElementById('fx-angle-val');
  const fxAngleSlider       = document.getElementById('fx-angle-slider');
  const fxDoubleFusionBtn   = document.getElementById('fx-double-fusion-btn');
  const fxErasePanel        = document.getElementById('fx-erase-panel');
  const eraseOverlayCanvas  = document.getElementById('erase-overlay-canvas');
  const erasePaintBtn       = document.getElementById('erase-paint-btn');
  const eraseUndoBtn        = document.getElementById('erase-undo-btn');
  const eraseClearBtn       = document.getElementById('erase-clear-btn');
  const eraseCountBadge     = document.getElementById('erase-count-badge');
  const eraseSizeVal        = document.getElementById('erase-size-val');
  const eraseSizeSlider     = document.getElementById('erase-size-slider');
  const cropDrawerBtn       = document.getElementById('crop-drawer-btn');
  const sharpDrawerBtn      = document.getElementById('sharp-drawer-btn');
  const blendDrawerBtn      = document.getElementById('blend-drawer-btn');
  const styleDrawerBtn      = document.getElementById('style-drawer-btn');
  const styleNoneBtn        = document.getElementById('style-none-btn');
  const layersDrawerBtn     = document.getElementById('layers-drawer-btn');
  const layersDrawer        = document.getElementById('layers-drawer');
  const styleDrawer         = document.getElementById('style-drawer');
  const layersList          = document.getElementById('layers-list');
  const layerAddAdjBtn      = document.getElementById('layer-add-adj-btn');
  const layerAddImgBtn      = document.getElementById('layer-add-img-btn');
  const layerDupBtn         = document.getElementById('layer-dup-btn');
  const layerUpBtn          = document.getElementById('layer-up-btn');
  const layerDownBtn        = document.getElementById('layer-down-btn');
  const layerDelBtn         = document.getElementById('layer-del-btn');
  const layerBlendBtn       = document.getElementById('layer-blend-btn');
  const layerMaskPaintBtn   = document.getElementById('layer-mask-paint-btn');
  const layerMaskClearBtn   = document.getElementById('layer-mask-clear-btn');
  const layerOpacitySlider  = document.getElementById('layer-opacity-slider');
  const layerOpacityVal    = document.getElementById('layer-opacity-val');
  const layerAddPaintBtn    = document.getElementById('layer-add-paint-btn');
  const paintControlsRow    = document.getElementById('paint-controls-row');
  const paintDivider        = document.getElementById('paint-divider');
  const paintSizeRow        = document.getElementById('paint-size-row');
  const paintBrushBtn       = document.getElementById('paint-brush-btn');
  const paintColorInput     = document.getElementById('paint-color-input');
  const paintSizeSlider     = document.getElementById('paint-size-slider');
  const paintSizeVal        = document.getElementById('paint-size-val');
  const paintUndoBtn        = document.getElementById('paint-undo-btn');
  const paintClearBtn       = document.getElementById('paint-clear-btn');
  const undoEditBtn         = document.getElementById('undo-edit-btn');
  const redoEditBtn          = document.getElementById('redo-edit-btn');
  const aiIdeasPanel         = document.getElementById('ai-ideas-panel');
  const aiIdeasList          = document.getElementById('ai-ideas-list');
  const aiIdeasClose         = document.getElementById('ai-ideas-close');
  const aiSceneButtons       = [...document.querySelectorAll('#ai-scene-modes [data-scene-mode]')];
  const aiSubjectPick        = document.getElementById('ai-subject-pick');
  const aiIdeasCompare       = document.getElementById('ai-ideas-compare');
  const aiIdeasManualBtn     = document.getElementById('ai-ideas-manual-btn');
  const manualAiBtn          = document.getElementById('manual-ai-btn');
  const aiIdeasShareBtn      = document.getElementById('ai-ideas-share-btn');
  const editorialStrengthControl = document.getElementById('editorial-strength-control');
  const editorialStrengthSlider = document.getElementById('editorial-strength-slider');
  const editorialStrengthVal = document.getElementById('editorial-strength-val');

  const captionDrawer       = document.getElementById('caption-drawer');
  const capCatNature        = document.getElementById('cap-cat-nature');
  const capCatMinimal       = document.getElementById('cap-cat-minimal');
  const capCatLight         = document.getElementById('cap-cat-light');
  const capCatCustom        = document.getElementById('cap-cat-custom');
  const captionOffBtn       = document.getElementById('caption-off-btn');
  const captionPhrasesStrip = document.getElementById('caption-phrases-strip');
  const captionTextInput    = document.getElementById('caption-text-input');
  const captionExifBtn      = document.getElementById('caption-exif-btn');
  const captionExifPreview  = document.getElementById('caption-exif-preview');
  const quickFrameBtn       = document.getElementById('quick-frame-btn');
  const captionToggleBtn    = document.getElementById('caption-toggle-btn');
  const filmStrip           = document.getElementById('film-strip');
  const shareBtn            = document.getElementById('share-btn');
  const shareBtnLabel       = document.getElementById('share-btn-label');
  const shareAllBtn         = document.getElementById('share-all-btn');
  const exportOverlay       = document.getElementById('export-overlay');
  const exportStatus        = document.getElementById('export-status');
  const exportProgressWrap  = document.getElementById('export-progress-wrap');
  const exportProgressBar   = document.getElementById('export-progress-bar');
  const readySheet          = document.getElementById('ready-sheet');
  const readyTitle          = document.getElementById('ready-title');
  const readySub            = document.getElementById('ready-sub');
  const readyShareBtn       = document.getElementById('ready-share-btn');
  const readyDownloadBtn    = document.getElementById('ready-download-btn');
  const readyCloseBtn       = document.getElementById('ready-close-btn');
  const toastEl             = document.getElementById('toast');

  // App State
  const CUSTOM_LOGO_STORAGE_KEY = 'bluedot_custom_logo_v1';
  let customLogoImg = null;
  let customLogoDataUrl = '';
  let captionEnabled = false; // Opcional: DESACTIVADO por defecto
  let captionCategory = 'nature';
  let captionPhraseIdx = 0;
  let captionIncludeExif = true;
  let captionCustomText = '';
  let ftpWatchDirHandle = null;
  let ftpSavedDirHandle = null;
  let ftpWatchTimer = null;
  let ftpWatchStarting = false;
  let ftpSeenFiles = new Map();
  let ftpPendingFiles = new Map();
  let ftpPollBusy = false;

  let engine = null;
  let photos = [];
  let activeIndex = -1;
  let isComparing = false;
  let openDrawer = null; // null | 'ai' | 'style' | 'fx' | 'crop' | 'sharp' | 'blend' | 'frame' | 'layers' | 'caption'
  let brushMode = null;  // null | 'paint' | 'erase'
  let layerMaskBrushActive = false;
  let localBrushSession = null;
  let pickingEyes = false;
  let pickingSubject = false;
  let layerMaskTint = 0.0;
  let paintBrushActive = false;
  let paintColor = '#F7A263';
  let paintSize = 14;
  let activePaintStroke = null;
  let toolsVisible = false;
  let activeFxTab = 'glow';
  let eraseBrushActive = false;
  let eraseBrushSize = 35;
  let activeErasePoints = [];
  let showMaskTint = 0.0;
  let hintShownOnce = false;
  let toastTimer = null;
  let pendingShareFiles = null;
  let activeLoadToken = 0;
  let editorialFusionPhoto = null;
  let exportProfile = 'social'; // 'social' | 'original'

  // Multi-touch Gesture & Brush State
  const activePointers = new Map();
  let gestureMode = 'idle'; // 'idle' | 'pending' | 'pan' | 'pinch' | 'compare' | 'brush'
  let compareTimer = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartOffX = 0;
  let dragStartOffY = 0;
  let pinchStartDist = 0;
  let pinchStartZoom = 1.0;
  let lastBrushX = null;
  let lastBrushY = null;
  let lastTransform = {
    canPanX: false,
    canPanY: false,
    uvCenter: [0.5, 0.5],
    uvAxisX: [1.0, 0.0],
    uvAxisY: [0.0, 1.0]
  };

  const presetById = {};
  PRESETS.forEach((p) => {
    presetById[p.id] = p;
  });

  function showToast(msg, duration) {
    if (toastTimer) clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, duration || 2500);
  }

  function setExportProgress(pct) {
    if (!exportProgressWrap || !exportProgressBar) return;
    if (typeof pct === 'number' && !Number.isNaN(pct)) {
      exportProgressWrap.classList.remove('is-hidden');
      exportProgressBar.style.width = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
    } else {
      exportProgressWrap.classList.add('is-hidden');
      exportProgressBar.style.width = '0%';
    }
  }

  function setBusy(busy, message, showProgress) {
    if (busy) {
      exportStatus.textContent = message || 'Procesando…';
      setExportProgress(showProgress ? 0 : null);
      exportOverlay.classList.remove('is-hidden');
      shareBtn.disabled = true;
      shareAllBtn.disabled = true;
    } else {
      exportOverlay.classList.add('is-hidden');
      setExportProgress(null);
      shareBtn.disabled = false;
      shareAllBtn.disabled = false;
    }
  }

  function loadImageFromBlobOrFile(blobOrFile) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blobOrFile);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ img, revoke: () => URL.revokeObjectURL(url) });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      };
      img.src = url;
    });
  }

  async function loadPhotoImage(photo) {
    if (photo.decodedBlob) {
      return loadImageFromBlobOrFile(photo.decodedBlob);
    }
    if (window.BlueDotRaw && window.BlueDotRaw.isRawFile(photo.file)) {
      const res = await window.BlueDotRaw.decodeRawFile(photo.file);
      photo.isRaw = true;
      photo.rawMode = res.rawMode;
      photo.exif = res.exif;
      photo.decodedBlob = res.blob;
      return { img: res.img, revoke: res.revoke };
    }
    if (!photo.exif && window.BlueDotRaw) {
      try {
        const headBuf = await photo.file.slice(0, 262144).arrayBuffer();
        photo.exif = window.BlueDotRaw.parseJpegExif(headBuf);
      } catch (_) {}
    }
    return loadImageFromBlobOrFile(photo.file);
  }

  async function loadFusionImage(photo) {
    if (!photo.fusionFile) return null;
    if (photo.fusionDecodedBlob) {
      return loadImageFromBlobOrFile(photo.fusionDecodedBlob);
    }
    if (window.BlueDotRaw && window.BlueDotRaw.isRawFile(photo.fusionFile)) {
      const res = await window.BlueDotRaw.decodeRawFile(photo.fusionFile);
      photo.fusionDecodedBlob = res.blob;
      return { img: res.img, revoke: res.revoke };
    }
    return loadImageFromBlobOrFile(photo.fusionFile);
  }

  function createSquareThumbUrl(img, size) {
    const dim = size || 96;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const crop = Math.min(natW, natH);
    const sx = ((natW - crop) * 0.5) | 0;
    const sy = ((natH - crop) * 0.5) | 0;

    const c = document.createElement('canvas');
    c.width = dim;
    c.height = dim;
    const ctx = c.getContext('2d', { alpha: false });
    ctx.drawImage(img, sx, sy, crop, crop, 0, 0, dim, dim);
    const dataUrl = c.toDataURL('image/jpeg', 0.78);
    c.width = 0;
    c.height = 0;
    return dataUrl;
  }

  function buildOutputFilename(photo) {
    const base = (photo.name || 'foto').replace(/\.[^/.]+$/, '');
    const p1 = presetById[photo.presetId] || PRESETS[0];
    const p2 = photo.preset2Id ? presetById[photo.preset2Id] : null;
    const mixTag = p2 && photo.intensity2 > 0.01 ? `+${p2.slug}` : '';
    const lightOn = photo.aiLightStrength > 0.01;
    const darkOn = photo.aiDarkStrength > 0.01;
    const aiTag = (lightOn && darkOn) ? '_LuzDark' : (darkOn ? '_Dark' : '');
    const bwTag = photo.colorSat <= 0.02 ? '_BN' : '';
    const fusTag = photo.fusionFile && photo.fusionMode > 0 ? '_Fusion' : '';
    const frameTag = photo.frameEnabled ? '_Marco' : '';
    const modeInfo = CROP_MODES[photo.cropMode] || CROP_MODES.original;
    const expTag = exportProfile === 'png'
      ? '_Master.png'
      : (exportProfile === 'original' ? '_Original.jpg' : '_RedesHD.jpg');
    return `${base}_BlueDot_${p1.slug}${mixTag}${aiTag}${bwTag}${fusTag}${frameTag}${modeInfo.suffix}${expTag}`;
  }

  function triggerDownload(file) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function ensureCropOffsetForMode(photo, mode) {
    if (!photo.cropOffsets) photo.cropOffsets = {};
    if (!photo.cropOffsets[mode]) {
      if (mode !== 'original' && photo.aiProfile && photo.aiProfile.natW && photo.aiProfile.natH) {
        photo.cropOffsets[mode] = window.BlueDotEngine.computeSmartOffsetForCrop(
          photo.aiProfile.natW,
          photo.aiProfile.natH,
          mode,
          photo.aiProfile.subjectX,
          photo.aiProfile.subjectY,
          photo.aiProfile.portraitMode > 0
        );
      } else {
        photo.cropOffsets[mode] = { x: 0, y: 0 };
      }
    }
    return photo.cropOffsets[mode];
  }

  function ensureMaskCanvas(photo) {
    if (!photo.maskCanvas) {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 512, 512);
      photo.maskCanvas = c;
    }
    return photo.maskCanvas;
  }

  // ---------- Film Strip, Blend Strip & Fusion Source Strip UI ----------

  const filmCardRefs = {};
  const blendChipRefs = {};

  function buildFilmStrip() {
    filmStrip.innerHTML = '';
    PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'film-card';
      btn.dataset.presetId = preset.id;

      const box = document.createElement('div');
      box.className = 'film-thumb-box';

      const img = document.createElement('img');
      img.className = 'film-thumb-img';
      img.alt = preset.name;

      const bar = document.createElement('span');
      bar.className = 'film-accent-bar';
      bar.style.backgroundColor = preset.color;

      box.appendChild(img);
      box.appendChild(bar);

      const label = document.createElement('span');
      label.className = 'film-label';
      label.textContent = preset.shortName;

      btn.appendChild(box);
      btn.appendChild(label);

      btn.addEventListener('click', () => selectPreset(preset.id));

      filmStrip.appendChild(btn);
      filmCardRefs[preset.id] = { btn, img };
    });
  }

  function buildBlendStrip() {
    blendStrip.innerHTML = '';
    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = 'blend-chip is-active';
    noneBtn.textContent = 'Ninguno';
    noneBtn.addEventListener('click', () => selectSecondPreset(null));
    blendStrip.appendChild(noneBtn);
    blendChipRefs['none'] = noneBtn;

    PRESETS.forEach((preset) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'blend-chip';
      chip.textContent = preset.shortName;
      chip.addEventListener('click', () => selectSecondPreset(preset.id));
      blendStrip.appendChild(chip);
      blendChipRefs[preset.id] = chip;
    });
  }

  function renderFusionSourceStrip() {
    const current = photos[activeIndex];
    fusionSourceStrip.innerHTML = '';
    if (!current) return;

    if (current.fusionLabel && current.fusionSourceId?.startsWith('custom')) {
      const customChip = document.createElement('span');
      customChip.className = 'blend-chip is-active';
      customChip.textContent = current.fusionLabel;
      fusionSourceStrip.appendChild(customChip);
    }

    photos.forEach((other, idx) => {
      if (idx === activeIndex) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      const isSel = current.fusionSourceId === other.id;
      chip.className = 'blend-chip' + (isSel ? ' is-active' : '');
      chip.textContent = `Foto ${idx + 1}`;
      chip.addEventListener('click', () => selectBatchFusionPhoto(other));
      fusionSourceStrip.appendChild(chip);
    });
  }

  function updateFilmStripSelection(presetId) {
    PRESETS.forEach((preset) => {
      const ref = filmCardRefs[preset.id];
      if (!ref) return;
      ref.btn.classList.toggle('is-active', preset.id === presetId);
    });

  }

  function updateBlendSelection(preset2Id) {
    blendChipRefs['none'].classList.toggle('is-active', !preset2Id);
    PRESETS.forEach((preset) => {
      const chip = blendChipRefs[preset.id];
      if (chip) chip.classList.toggle('is-active', preset.id === preset2Id);
    });
  }

  function updateFilmStripThumbs(thumbMap) {
    PRESETS.forEach((preset) => {
      const ref = filmCardRefs[preset.id];
      if (ref && thumbMap[preset.id]) {
        ref.img.src = thumbMap[preset.id];
      }
    });
  }

  // ---------- Thumbnail Strip UI (Multi-Photo) ----------

  function renderThumbStrip() {
    const multi = photos.length > 1;
    thumbStripWrap.classList.toggle('is-hidden', !multi);
    applyAllBtn.classList.toggle('is-hidden', !multi);
    photoCounter.classList.toggle('is-hidden', !multi);
    shareAllBtn.classList.toggle('is-hidden', !multi);

    if (multi) {
      shareAllBtn.textContent = `Todas (${photos.length})`;
      photoCounter.textContent = `${activeIndex + 1} / ${photos.length}`;
    }

    thumbStrip.innerHTML = '';
    if (!multi) return;

    photos.forEach((photo, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-thumb' + (idx === activeIndex ? ' is-active' : '');
      btn.setAttribute('aria-label', `Foto ${idx + 1}`);

      const img = document.createElement('img');
      img.src = photo.thumbUrl;
      img.alt = '';

      const dot = document.createElement('span');
      dot.className = 'photo-thumb-dot';
      const preset = presetById[photo.presetId] || PRESETS[0];
      dot.style.backgroundColor = preset.color;

      btn.appendChild(img);
      btn.appendChild(dot);

      btn.addEventListener('click', () => {
        if (idx !== activeIndex) {
          selectPhoto(idx);
        }
      });

      thumbStrip.appendChild(btn);
    });
  }

  function refreshThumbStripDots() {
    const buttons = thumbStrip.querySelectorAll('.photo-thumb');
    buttons.forEach((btn, idx) => {
      const photo = photos[idx];
      if (!photo) return;
      btn.classList.toggle('is-active', idx === activeIndex);
      const dot = btn.querySelector('.photo-thumb-dot');
      const preset = presetById[photo.presetId] || PRESETS[0];
      if (dot) dot.style.backgroundColor = preset.color;
    });
    if (photos.length > 1) {
      photoCounter.textContent = `${activeIndex + 1} / ${photos.length}`;
    }
  }

  // ---------- Drawers & Controls Sync ----------

  const FX_MODES = {
    glow:       { key: 'fxGlow',       label: 'Glow (Pro-Mist)' },
    motionBlur: { key: 'fxMotionBlur', label: 'Motion Blur' },
    hdr:        { key: 'fxHdr',        label: 'HDR Dinámico' },
    film:       { key: 'fxFilm',       label: 'Modo Film 35mm' },
    grain:      { key: 'fxGrain',      label: 'Grain Manual' },
    dream:      { key: 'fxDream',      label: 'Dreaming Pastel' },
    orton:      { key: 'ortonGlow',    label: 'Orton Pictórico' },
    gaussian:   { key: 'fxGaussian',   label: 'Gaussian Blur' },
    doubleExp:  { key: 'fxDoubleExp',  label: 'Double Exposure' }
  };

  // Cierre suave: el cajón colapsa y se desvanece en ~190ms.
  function animateDrawerClose(id, el) {
    if (!el || el.classList.contains('is-hidden')) return;
    const h = el.offsetHeight;
    el.style.height = `${h}px`;
    el.style.overflow = 'hidden';
    void el.offsetWidth;
    el.classList.add('is-leaving');
    setTimeout(() => {
      if (!el.classList.contains('is-leaving')) return;
      el.classList.remove('is-leaving');
      el.style.height = '';
      el.style.overflow = '';
      if (openDrawer !== id) {
        el.classList.add('is-hidden');
        requestAnimationFrame(syncEditorialStage);
      }
    }, 190);
  }

  function syncPreviewLayout() {
    const ideasOpen = !!aiIdeasPanel && !aiIdeasPanel.classList.contains('is-hidden');
    editorScreen.classList.toggle('is-ideas-open', ideasOpen);
    editorScreen.classList.toggle('is-preview-expanded', !!openDrawer || ideasOpen);
    requestAnimationFrame(syncEditorialStage);
  }

  function setDrawer(name) {
    const prevDrawer = openDrawer;
    openDrawer = openDrawer === name ? null : name;
    const stoppedLocalBrush = prevDrawer !== openDrawer && finishLocalBrush();
    editorScreen.classList.toggle('is-crop-open', openDrawer === 'crop');

    const drawerEls = [
      ['ai', aiDrawer], ['fx', fxDrawer], ['crop', cropDrawer], ['sharp', sharpDrawer],
      ['blend', blendDrawer], ['style', styleDrawer], ['frame', frameDrawer],
      ['layers', layersDrawer], ['caption', captionDrawer]
    ];
    const closing = prevDrawer && prevDrawer !== openDrawer ? prevDrawer : null;
    drawerEls.forEach(([id, el]) => {
      if (!el) return;
      if (id === closing) return; // se cierra con animación propia
      el.classList.remove('is-leaving');
      el.classList.toggle('is-hidden', openDrawer !== id);
    });
    if (closing) {
      const closingEl = (drawerEls.find(([id]) => id === closing) || [])[1];
      animateDrawerClose(closing, closingEl);
    }

    if (manualAiBtn) manualAiBtn.classList.toggle('is-open', openDrawer === 'ai');
    fxDrawerBtn.classList.toggle('is-open', openDrawer === 'fx');
    cropDrawerBtn.classList.toggle('is-open', openDrawer === 'crop');
    sharpDrawerBtn.classList.toggle('is-open', openDrawer === 'sharp');
    blendDrawerBtn.classList.toggle('is-open', openDrawer === 'blend');
    if (styleDrawerBtn) styleDrawerBtn.classList.toggle('is-open', openDrawer === 'style');
    if (quickFrameBtn) quickFrameBtn.classList.toggle('is-open', openDrawer === 'frame');
    if (layersDrawerBtn) layersDrawerBtn.classList.toggle('is-open', openDrawer === 'layers');
    if (captionToggleBtn) captionToggleBtn.classList.toggle('is-open', openDrawer === 'caption');

    [
      [manualAiBtn, 'ai'], [styleDrawerBtn, 'style'], [fxDrawerBtn, 'fx'], [cropDrawerBtn, 'crop'],
      [sharpDrawerBtn, 'sharp'], [blendDrawerBtn, 'blend'],
      [layersDrawerBtn, 'layers'],
      [captionToggleBtn, 'caption']
    ].forEach(([button, drawer]) => {
      if (button) button.setAttribute('aria-expanded', String(openDrawer === drawer));
    });

    if (prevDrawer !== openDrawer) brushMode = null;
    if (openDrawer !== 'fx') eraseBrushActive = false;
    if (openDrawer !== 'layers') {
      layerMaskBrushActive = false;
      layerMaskTint = 0.0;
      paintBrushActive = false;
    }
    if (prevDrawer !== openDrawer) {
      pickingEyes = false;
    }
    if (openDrawer === 'fusion') {
      renderFusionSourceStrip();
    }
    if (openDrawer === 'layers') {
      renderLayersUI();
      renderFusionSourceStrip();
    }
    if (openDrawer === 'caption') {
      renderCaptionDrawerUI();
    }
    updateHeaderControls();
    if (stoppedLocalBrush) redrawPreview();
    syncPreviewLayout();
  }

  // Las herramientas se muestran al entrar; un toque corto puede ocultarlas
  // para despejar la foto y volver a mostrarlas cuando haga falta.
  function setToolsVisible(visible) {
    toolsVisible = visible;
    editorScreen.classList.toggle('is-tools-visible', visible);
    if (!visible && openDrawer) setDrawer(null);
    requestAnimationFrame(() => {
      syncEditorialStage();
      redrawPreview();
    });
  }

  // Resolves the WebGL engine constructor defensively. An installed PWA can run
  // a cached controller next to a freshly updated engine bundle, so both the
  // current and the legacy global names are accepted, and only real
  // constructors are used (never an object or an already-created instance).
  function resolveEngineClass() {
    const candidates = [window.BlueDotEngine, window.PaleDotEngine];
    for (let i = 0; i < candidates.length; i++) {
      if (typeof candidates[i] === 'function') return candidates[i];
    }
    return null;
  }

  function ensureEngine() {
    if (!engine) {
      const EngineClass = resolveEngineClass();
      if (!EngineClass) {
        throw new Error('Motor WebGL no disponible. Cierra y vuelve a abrir BlueDot para actualizar la caché.');
      }
      engine = new EngineClass(previewCanvas);
      engine.setContextCallbacks(
        () => showToast('Liberando memoria GPU móvil…', 2200),
        () => {
          if (activeIndex >= 0 && photos[activeIndex]) {
            selectPhoto(activeIndex);
          }
        }
      );
    }
    return engine;
  }

  function disposePhotoList(oldList) {
    if (!oldList || !oldList.length) return;
    for (let i = 0; i < oldList.length; i++) {
      const p = oldList[i];
      editHistory.delete(p.id);
      if (p.maskCanvas) {
        p.maskCanvas.width = 0;
        p.maskCanvas.height = 0;
        p.maskCanvas = null;
      }
      if (p.layers && p.layers.length) {
        for (let j = 0; j < p.layers.length; j++) {
          const l = p.layers[j];
          if (l.maskCanvas) {
            l.maskCanvas.width = 0;
            l.maskCanvas.height = 0;
            l.maskCanvas = null;
          }
          l.imageEl = null;
          if (typeof l.imageRevoke === 'function') {
            try { l.imageRevoke(); } catch (_) {}
            l.imageRevoke = null;
          }
          l.imageFile = null;
          l.imageDecodedBlob = null;
        }
        p.layers = null;
      }
      p.decodedBlob = null;
      p.fusionDecodedBlob = null;
      p.aiProfile = null;
      p.file = null;
    }
    if (engine) {
      engine.releasePreviewResources();
    }
  }

  function updateHeaderControls() {
    const photo = photos[activeIndex];
    if (!photo) return;
    syncEditorialIdeaUI(photo);

    const p1 = presetById[photo.presetId] || PRESETS[0];
    const p2 = photo.preset2Id ? presetById[photo.preset2Id] : null;
    const pct1 = Math.round(photo.intensity * 100);
    const pct2 = Math.round(photo.intensity2 * 100);

    presetReadout.textContent = p2 && pct2 > 0
      ? `${p1.shortName.toUpperCase()} + ${p2.shortName.toUpperCase()}`
      : (pct1 <= 0 ? 'NATURAL' : p1.name.toUpperCase());

    // Combinable Dual AI (✦ IA Luz + ☾ IA Dark) & Color Controls Sync
    const lightPct = Math.round(photo.aiLightStrength * 100);
    const darkPct = Math.round(photo.aiDarkStrength * 100);
    aiDrawerBtn.classList.remove('pill-btn--dark', 'pill-btn--dual', 'is-active', 'has-value');
    if (lightPct > 0 && darkPct > 0) {
      aiDrawerBtn.classList.add('pill-btn--dual', 'is-active', 'has-value');
    } else if (darkPct > 0) {
      aiDrawerBtn.classList.add('pill-btn--dark', 'is-active', 'has-value');
    } else if (lightPct > 0) {
      aiDrawerBtn.classList.add('pill-btn--ai', 'is-active', 'has-value');
    } else {
      aiDrawerBtn.classList.add('pill-btn--ai');
    }

    aiLightBtn.classList.toggle('is-active', lightPct > 0);
    aiDarkBtn.classList.toggle('is-active', darkPct > 0);
    aiOffBtn.classList.toggle('is-active', lightPct === 0 && darkPct === 0);

    aiLightSlider.value = String(lightPct);
    aiLightVal.textContent = `${lightPct}%`;
    aiDarkSlider.value = String(darkPct);
    aiDarkVal.textContent = `${darkPct}%`;

    const cPct = Math.round(photo.colorSat * 100);
    colorSlider.value = String(cPct);
    colorVal.textContent = cPct === 0 ? 'B&N' : `${cPct}%`;
    bwToggleBtn.classList.toggle('is-active', cPct === 0);

    const popPct = Math.round((photo.subjectPop || 0) * 100);
    subjectPopSlider.value = String(popPct);
    subjectPopVal.textContent = `${popPct}%`;

    const skyPct = Math.round((photo.skyDrama || 0) * 100);
    skyDramaSlider.value = String(skyPct);
    skyDramaVal.textContent = `${skyPct}%`;

    const ortonPct = Math.round((photo.ortonGlow || 0) * 100);
    ortonGlowSlider.value = String(ortonPct);
    ortonGlowVal.textContent = `${ortonPct}%`;

    if ((lightPct > 0 || darkPct > 0) && photo.aiProfile && !isComparing) {
      const rawPrefix = photo.isRaw ? `${photo.rawMode} · ` : '';
      let baseSummary;
      if (lightPct > 0 && darkPct > 0) {
        baseSummary = `IA LUZ ${lightPct}% + DARK ${darkPct}% · ${photo.aiProfile.genreLabel.toUpperCase()}`;
      } else if (darkPct > 0) {
        baseSummary = photo.aiProfile.darkSummary;
      } else {
        baseSummary = photo.aiProfile.summary;
      }
      if (photo.sceneEdit) baseSummary = sceneName(photo.sceneEdit.genre) + ' · ' + lightPct + '%';
      aiBadge.textContent = rawPrefix + baseSummary;
      aiBadge.classList.remove('is-hidden');
    } else {
      aiBadge.classList.add('is-hidden');
    }

    // AI Creative Suggestion Bar (adapts to Luz / Dark / Combined mode)
    const useDarkSugs = darkPct > lightPct;
    const sugs = photo.aiProfile
      ? (useDarkSugs ? photo.aiProfile.darkSuggestions : photo.aiProfile.suggestions)
      : null;
    if ((lightPct > 0 || darkPct > 0) && sugs && sugs.length && !photo.sugDismissed && !isComparing && !openDrawer
        && aiIdeasPanel && aiIdeasPanel.classList.contains('is-hidden')) {
      const sug = sugs[photo.sugIndex % sugs.length];
      aiSugText.textContent = (useDarkSugs ? '☾ ' : '✦ ') + sug.title;
      aiSuggestionBar.classList.remove('is-hidden');
    } else {
      aiSuggestionBar.classList.add('is-hidden');
    }

    // Crop, Editorial Frame, Sello BlueDot & Caption Sync
    const isModifiedCrop = photo.cropMode !== 'original' || photo.zoom > 1.01 || Math.abs(photo.angle) > 0.05 || !!photo.frameEnabled;
    cropDrawerBtn.classList.toggle('is-active', isModifiedCrop);
    cropDrawerBtn.classList.toggle('has-value', isModifiedCrop);

    ratioOrigBtn.classList.toggle('is-active', photo.cropMode === 'original');
    ratio45Btn.classList.toggle('is-active', photo.cropMode === '4:5');
    ratio54Btn.classList.toggle('is-active', photo.cropMode === '5:4');
    ratio916Btn.classList.toggle('is-active', photo.cropMode === '9:16');
    zoomSlider.value = photo.zoom.toFixed(2);
    zoomVal.textContent = `${photo.zoom.toFixed(1)}×`;
    angleSlider.value = photo.angle.toFixed(1);
    angleVal.textContent = `${photo.angle > 0 ? '+' : ''}${photo.angle.toFixed(1)}°`;
    exportSocialBtn.classList.toggle('is-active', exportProfile === 'social');
    exportOrigBtn.classList.toggle('is-active', exportProfile === 'original');
    exportPngBtn.classList.toggle('is-active', exportProfile === 'png');
    shareBtnLabel.textContent = exportProfile === 'png'
      ? 'Exportar Master PNG / Guardar'
      : (exportProfile === 'original' ? 'Exportar JPEG original' : 'Compartir Redes HD / Guardar');

    if (frameToggleBtn) frameToggleBtn.classList.toggle('is-active', !!photo.frameEnabled);
    if (quickFrameBtn) {
      quickFrameBtn.classList.toggle('is-active', !!photo.frameEnabled);
      quickFrameBtn.textContent = photo.frameEnabled ? 'Marco ✓' : 'Marco';
    }
    if (frameOptionsRow) frameOptionsRow.classList.toggle('is-hidden', !photo.frameEnabled);
    if (frameIvoryBtn) frameIvoryBtn.classList.toggle('is-active', (photo.frameStyle || 'ivory') === 'ivory');
    if (frameGraphiteBtn) frameGraphiteBtn.classList.toggle('is-active', photo.frameStyle === 'graphite');
    if (frameTitleInput && document.activeElement !== frameTitleInput) {
      frameTitleInput.value = photo.frameTitle || '';
    }
    if (stampToggleBtn) {
      const stampOn = photo.stampEnabled !== false;
      stampToggleBtn.classList.toggle('is-active', stampOn);
      stampToggleBtn.textContent = stampOn ? 'Sello BlueDot ✓' : 'Sello BlueDot';
    }
    if (stampLogoBtn) {
      stampLogoBtn.textContent = customLogoDataUrl ? 'Logo PNG ✓' : 'Logo PNG';
      stampLogoBtn.classList.toggle('is-soft', !!customLogoDataUrl);
    }
    if (stampLogoResetBtn) {
      stampLogoResetBtn.classList.toggle('is-hidden', !customLogoDataUrl);
    }
    if (captionToggleBtn) {
      captionToggleBtn.classList.toggle('is-active', !!captionEnabled);
      captionToggleBtn.classList.toggle('action-pill--blue', !!captionEnabled);
      captionToggleBtn.textContent = captionEnabled ? 'Caption ✓' : 'Caption';
    }
    if (openDrawer === 'caption') {
      renderCaptionDrawerUI();
    }

    // Sharpness, Anti-Motion & Noise Drawer Sync
    if (photo.aiProfile) {
      const ap = photo.aiProfile;
      const sharpPct = Math.round(ap.sharpnessScore * 100);
      const exifBits = [];
      if (ap.exif && ap.exif.iso) exifBits.push(`ISO ${ap.exif.iso}`);
      if (ap.exif && ap.exif.exposureTime > 0) {
        const exp = ap.exif.exposureTime >= 1
          ? `${ap.exif.exposureTime.toFixed(1)}s`
          : `1/${Math.round(1 / ap.exif.exposureTime)}s`;
        exifBits.push(exp);
      }
      const axisStr = ap.isMotionBlurred && typeof ap.motionAngleDeg === 'number'
        ? ` · Eje ${ap.motionAngleDeg}°`
        : '';
      const exifStr = exifBits.length ? ` · ${exifBits.join(' · ')}` : '';
      diagReadout.textContent = `Nitidez: ${ap.sharpnessLabel} (${sharpPct}%)${axisStr} · Ruido: ${ap.noiseLabel}${exifStr}`;
    }

    const sPct = Math.round((photo.sharpStrength || 0) * 100);
    const mPct = Math.round((photo.deblurStrength || 0) * 100);
    const dPct = Math.round((photo.denoise || 0) * 100);
    const hasAnySharpOrDeblur = sPct > 1 || mPct > 1;
    // El punto solo marca ediciones manuales: el antiruido y el
    // anti-movimiento automáticos del perfil IA son ajustes invisibles.
    const autoDeblurPct = Math.round((((photo.aiProfile && photo.aiProfile.autoDeblur) || 0) * 100));
    const manualSharpEdit = sPct > 1 || mPct > autoDeblurPct + 1;
    sharpDrawerBtn.classList.toggle('is-soft', manualSharpEdit);
    sharpDrawerBtn.classList.toggle('has-value', manualSharpEdit);

    brushPaintBtn.classList.toggle('is-active', brushMode === 'paint');
    brushEraseBtn.classList.toggle('is-active', brushMode === 'erase');

    sharpSlider.value = String(sPct);
    sharpVal.textContent = `${sPct}%`;

    deblurSlider.value = String(mPct);
    deblurVal.textContent = `${mPct}%`;

    denoiseSlider.value = String(dPct);
    denoiseVal.textContent = `${dPct}%`;

    // Blend Drawer & Button Sync
    // El punto de Mezcla solo marca que hay un SEGUNDO estilo combinado;
    // la fuerza del estilo principal pertenece a Estilos, no a Mezcla.
    const hasSecondStyle = !!(p2 && pct2 > 0);
    blendDrawerBtn.classList.toggle('is-soft', hasSecondStyle);
    blendDrawerBtn.classList.toggle('has-value', hasSecondStyle);

    // Sin estilo activo (intensidad 0) no se muestra nombre de preset:
    // la fila dice "Sin estilo" y "Ninguno" queda marcado como estado real.
    primaryNameVal.textContent = pct1 <= 0 ? 'Sin estilo' : p1.name;
    opacityVal.textContent = `${pct1}%`;
    opacitySlider.value = String(pct1);
    if (styleNoneBtn) {
      styleNoneBtn.classList.toggle('is-active', pct1 <= 0);
    }
    syncManualToneSliders(photo);
    if (flipHBtn) flipHBtn.classList.toggle('is-active', !!photo.flipH);

    updateBlendSelection(photo.preset2Id);
    if (p2) {
      secondarySliderWrap.classList.remove('is-hidden');
      secondaryNameVal.textContent = `+ ${p2.name}`;
      opacity2Val.textContent = `${pct2}%`;
      opacity2Slider.value = String(pct2);
    } else {
      secondarySliderWrap.classList.add('is-hidden');
    }

    // Fusion controls (now inside Capas drawer)
    const fusionActive = !!(photo.fusionFile && photo.fusionMode > 0 && photo.fusionAmount > 0.005);
    fusionModeSharp.classList.toggle('is-active', photo.fusionMode === 1 || photo.fusionMode === 0);
    fusionModeScreen.classList.toggle('is-active', photo.fusionMode === 2);
    fusionModeMix.classList.toggle('is-active', photo.fusionMode === 3);
    fusionModeDark.classList.toggle('is-active', photo.fusionMode === 4);
    const fPct = Math.round(photo.fusionAmount * 100);
    fusionSlider.value = String(fPct);
    fusionVal.textContent = `${fPct}%`;

    // Creative FX & Object Removal Drawer Sync
    let activeFxCount = (photo.eraseStrokes && photo.eraseStrokes.length) ? 1 : 0;
    Object.keys(FX_MODES).forEach((tabId) => {
      const k = FX_MODES[tabId].key;
      const v = photo[k];
      if (tabId === 'grain' ? (typeof v === 'number' && v >= 0.005) : (v || 0) > 0.005) {
        activeFxCount++;
      }
    });
    fxDrawerBtn.classList.toggle('is-soft', activeFxCount > 0);
    fxDrawerBtn.classList.toggle('has-value', activeFxCount > 0);

    if (fxModeStrip) {
      const chips = fxModeStrip.querySelectorAll('.fx-chip');
      chips.forEach((chip) => {
        const fx = chip.dataset.fx;
        chip.classList.toggle('is-active', fx === activeFxTab);
        if (fx === 'erase') {
          chip.classList.toggle('has-value', !!(photo.eraseStrokes && photo.eraseStrokes.length));
        } else if (FX_MODES[fx]) {
          const val = photo[FX_MODES[fx].key];
          const on = fx === 'grain' ? (typeof val === 'number' && val >= 0.0) : (val || 0) > 0.005;
          chip.classList.toggle('has-value', on);
        }
      });
    }

    const isEraseTab = activeFxTab === 'erase';
    fxSliderPanel.classList.toggle('is-hidden', isEraseTab);
    fxErasePanel.classList.toggle('is-hidden', !isEraseTab);

    if (!isEraseTab && FX_MODES[activeFxTab]) {
      const meta = FX_MODES[activeFxTab];
      fxAmountLabel.textContent = meta.label;
      let rawVal = photo[meta.key];
      if (activeFxTab === 'grain' && (typeof rawVal !== 'number' || rawVal < 0.0)) {
        rawVal = 0.0;
        fxAmountVal.textContent = 'Auto';
      } else {
        const pctFx = Math.round((rawVal || 0) * 100);
        fxAmountVal.textContent = `${pctFx}%`;
        rawVal = rawVal || 0;
      }
      fxAmountSlider.value = String(Math.round(rawVal * 100));

      const needAngle = activeFxTab === 'motionBlur';
      const needDouble = activeFxTab === 'doubleExp';
      fxExtraRow.classList.toggle('is-hidden', !needAngle && !needDouble);
      fxAngleWrap.classList.toggle('is-hidden', !needAngle);
      fxDoubleFusionBtn.classList.toggle('is-hidden', !needDouble);
      if (needAngle) {
        const deg = Math.round(((photo.fxMotionAngle || 0) * 180) / Math.PI);
        fxAngleSlider.value = String(deg);
        fxAngleVal.textContent = `${deg}°`;
      }
    } else if (isEraseTab) {
      const nErase = (photo.eraseStrokes && photo.eraseStrokes.length) || 0;
      eraseCountBadge.textContent = nErase === 1 ? '1 borrado' : `${nErase} borrados`;
      erasePaintBtn.classList.toggle('is-active', eraseBrushActive);
      eraseSizeSlider.value = String(eraseBrushSize);
      eraseSizeVal.textContent = String(eraseBrushSize);
    }

    updateFilmStripSelection(photo.intensity > 0 ? photo.presetId : null);
    refreshThumbStripDots();

    // Layers Drawer & Button Sync ("Capas")
    if (window.BlueDotLayers && layersDrawerBtn) {
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const count = layers.length;
      const activeLayer = layers[photo.activeLayerIndex] || layers[0];
      const isMulti = window.BlueDotLayers.hasActiveMultiLayers(photo);
      layersDrawerBtn.classList.toggle('is-soft', isMulti);
      layersDrawerBtn.classList.toggle('has-value', isMulti);

      if (activeLayer && layerOpacitySlider && layerOpacityVal && layerBlendBtn && layerMaskPaintBtn) {
        const opPct = Math.round((typeof activeLayer.opacity === 'number' ? activeLayer.opacity : 1.0) * 100);
        layerOpacitySlider.value = String(opPct);
        layerOpacityVal.textContent = `${opPct}%`;
        const modes = window.BlueDotLayers.LAYER_BLEND_MODES;
        const mObj = modes.find((m) => m.id === activeLayer.blendMode) || modes[0];
        layerBlendBtn.textContent = `Modo: ${mObj.label}`;
        layerMaskPaintBtn.classList.toggle('is-active', !!layerMaskBrushActive);
        if (layerMaskClearBtn) {
          layerMaskClearBtn.disabled = !activeLayer.hasMask;
        }
        if (layerDelBtn) {
          layerDelBtn.disabled = count <= 1;
        }
        if (layerUpBtn) {
          layerUpBtn.disabled = photo.activeLayerIndex >= count - 1;
        }
        if (layerDownBtn) {
          layerDownBtn.disabled = photo.activeLayerIndex <= 0;
        }
      }
      if (paintControlsRow && paintSizeRow) {
        const isPaintLayer = !!(activeLayer && activeLayer.isPaint);
        paintControlsRow.classList.toggle('is-hidden', !isPaintLayer);
        paintSizeRow.classList.toggle('is-hidden', !isPaintLayer);
        if (paintDivider) {
          paintDivider.classList.toggle('is-hidden', !isPaintLayer);
        }
        if (paintBrushBtn) {
          paintBrushBtn.classList.toggle('is-active', paintBrushActive && isPaintLayer);
        }
        if (paintSizeSlider && paintSizeVal) {
          paintSizeSlider.value = String(paintSize);
          paintSizeVal.textContent = String(paintSize);
        }
      }
      if (openDrawer === 'layers') {
        renderLayersUI();
      }
    }
  }

  function syncLayerCompositeBounds() {
    if (!layerCompositeCanvas || !previewCanvas || !previewWrapper) return;
    const rect = previewCanvas.getBoundingClientRect();
    const slotRect = (editorialPhotoSlot || previewWrapper).getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    layerCompositeCanvas.style.left = `${rect.left - slotRect.left}px`;
    layerCompositeCanvas.style.top = `${rect.top - slotRect.top}px`;
    layerCompositeCanvas.style.width = `${rect.width}px`;
    layerCompositeCanvas.style.height = `${rect.height}px`;
  }

  function syncEditorialStage() {
    const photo = photos[activeIndex];
    if (!editorialFrameStage || !editorialPhotoSlot || !editorialTopMeta || !editorialBotMeta) return;

    if (!photo || isComparing) {
      editorialFrameStage.classList.remove('is-framed', 'theme-ivory', 'theme-graphite');
      editorialFrameStage.style.width = '';
      editorialFrameStage.style.height = '';
      editorialFrameStage.style.padding = '';
      editorialPhotoSlot.style.width = '';
      editorialPhotoSlot.style.height = '';
      editorialTopMeta.classList.add('is-hidden');
      editorialBotMeta.classList.add('is-hidden');
      if (editorialStampCanvas) {
        editorialStampCanvas.classList.add('is-hidden');
        editorialStampCanvas.width = 0;
        editorialStampCanvas.height = 0;
      }
      return;
    }

    const showBranding = openDrawer === 'frame' || !editorScreen.classList.contains('is-preview-expanded');
    const frameOn = !!photo.frameEnabled && showBranding;
    if (frameOn && previewWrapper) {
      const pw = Math.max(120, previewWrapper.clientWidth - 4);
      const ph = Math.max(120, previewWrapper.clientHeight - 4);
      const minAvail = Math.min(pw, ph);
      const sidePad = Math.max(8, Math.round(minAvail * 0.036));
      const topPad = Math.max(18, Math.round(minAvail * 0.056));
      const botPad = Math.max(22, Math.round(minAvail * 0.082));
      const imgW = Math.max(1, previewCanvas.width || 4);
      const imgH = Math.max(1, previewCanvas.height || 3);
      const aspect = imgW / imgH;
      const maxPhotoW = Math.max(40, pw - sidePad * 2);
      const maxPhotoH = Math.max(40, ph - topPad - botPad);
      let fitW = maxPhotoW;
      let fitH = fitW / aspect;
      if (fitH > maxPhotoH) {
        fitH = maxPhotoH;
        fitW = fitH * aspect;
      }
      fitW = Math.max(20, Math.round(fitW));
      fitH = Math.max(20, Math.round(fitH));

      editorialFrameStage.classList.add('is-framed');
      editorialFrameStage.classList.toggle('theme-ivory', (photo.frameStyle || 'ivory') !== 'graphite');
      editorialFrameStage.classList.toggle('theme-graphite', photo.frameStyle === 'graphite');
      editorialFrameStage.style.width = `${fitW + sidePad * 2}px`;
      editorialFrameStage.style.height = `${fitH + topPad + botPad}px`;
      editorialFrameStage.style.padding = `0 ${sidePad}px`;
      editorialTopMeta.style.height = `${topPad}px`;
      editorialBotMeta.style.height = `${botPad}px`;
      editorialPhotoSlot.style.width = `${fitW}px`;
      editorialPhotoSlot.style.height = `${fitH}px`;
      editorialTopMeta.classList.remove('is-hidden');
      editorialBotMeta.classList.remove('is-hidden');

      const meta = window.BlueDotEngine && window.BlueDotEngine.formatExifMetadata
        ? window.BlueDotEngine.formatExifMetadata(photo.exif, photo.file && photo.file.lastModified)
        : { dateStr: '', gearLine: '', paramsLine: '' };
      if (editorialDateOut) editorialDateOut.textContent = meta.dateStr || '';
      if (editorialTitleOut) editorialTitleOut.textContent = (photo.frameTitle || '').trim();
      if (editorialGearOut) editorialGearOut.textContent = meta.gearLine || '';
      if (editorialParamsOut) editorialParamsOut.textContent = meta.paramsLine || '';
    } else {
      editorialFrameStage.classList.remove('is-framed', 'theme-ivory', 'theme-graphite');
      editorialFrameStage.style.width = '';
      editorialFrameStage.style.height = '';
      editorialFrameStage.style.padding = '';
      editorialTopMeta.style.height = '';
      editorialBotMeta.style.height = '';
      editorialPhotoSlot.style.width = '';
      editorialPhotoSlot.style.height = '';
      editorialTopMeta.classList.add('is-hidden');
      editorialBotMeta.classList.add('is-hidden');
    }

    if (previewCanvas && cropGrid) {
      const rect = previewCanvas.getBoundingClientRect();
      const slotRect = editorialPhotoSlot.getBoundingClientRect();
      cropGrid.style.inset = 'auto';
      cropGrid.style.left = `${rect.left - slotRect.left}px`;
      cropGrid.style.top = `${rect.top - slotRect.top}px`;
      cropGrid.style.width = `${rect.width}px`;
      cropGrid.style.height = `${rect.height}px`;
    }

    if (editorialStampCanvas && previewCanvas) {
      const stampOn = photo.stampEnabled !== false && showBranding;
      const rect = previewCanvas.getBoundingClientRect();
      const slotRect = editorialPhotoSlot.getBoundingClientRect();
      if (!stampOn || rect.width < 10 || rect.height < 10) {
        editorialStampCanvas.classList.add('is-hidden');
        editorialStampCanvas.width = 0;
        editorialStampCanvas.height = 0;
      } else {
        const dpr = Math.min(2.5, window.devicePixelRatio || 1);
        editorialStampCanvas.style.left = `${rect.left - slotRect.left}px`;
        editorialStampCanvas.style.top = `${rect.top - slotRect.top}px`;
        editorialStampCanvas.style.width = `${rect.width}px`;
        editorialStampCanvas.style.height = `${rect.height}px`;
        const pxW = Math.max(1, Math.round(rect.width * dpr));
        const pxH = Math.max(1, Math.round(rect.height * dpr));
        if (editorialStampCanvas.width !== pxW || editorialStampCanvas.height !== pxH) {
          editorialStampCanvas.width = pxW;
          editorialStampCanvas.height = pxH;
        }
        if (window.BlueDotEngine && window.BlueDotEngine.renderEditorialStampPreview) {
          window.BlueDotEngine.renderEditorialStampPreview(editorialStampCanvas, customLogoImg, true, 0.80);
        }
      }
    }

    if (window.BlueDotLayers && window.BlueDotLayers.hasActiveMultiLayers(photo)) {
      syncLayerCompositeBounds();
    }
  }

  function renderLayersUI() {
    if (!layersList || !window.BlueDotLayers) return;
    const photo = photos[activeIndex];
    if (!photo) return;
    const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
    layersList.innerHTML = '';

    // Display top layer first (Photoshop/Lightroom stack convention: top index at top)
    for (let idx = layers.length - 1; idx >= 0; idx--) {
      const layer = layers[idx];
      const pill = document.createElement('div');
      pill.className = 'layer-pill' + (idx === photo.activeLayerIndex ? ' is-active' : '') + (layer.visible === false ? ' is-muted' : '');

      const eyeBtn = document.createElement('button');
      eyeBtn.type = 'button';
      eyeBtn.className = 'layer-eye-btn';
      eyeBtn.title = layer.visible === false ? 'Mostrar capa' : 'Ocultar capa';
      eyeBtn.textContent = layer.visible === false ? '○' : '●';
      eyeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        layer.visible = layer.visible === false ? true : false;
        updateHeaderControls();
        redrawPreview();
      });

      const titleSpan = document.createElement('span');
      titleSpan.className = 'layer-pill-name';
      const pName = layer.type === 'image'
        ? 'Imagen'
        : ((presetById[layer.presetId] && presetById[layer.presetId].shortName) || 'Ajuste');
      const opPct = Math.round((typeof layer.opacity === 'number' ? layer.opacity : 1.0) * 100);
      titleSpan.textContent = `${layer.name} · ${pName} ${opPct}%${layer.hasMask ? ' ◐' : ''}`;

      pill.appendChild(eyeBtn);
      pill.appendChild(titleSpan);
      pill.addEventListener('click', () => {
        if (idx === photo.activeLayerIndex) return;
        window.BlueDotLayers.syncActiveLayerFromPhoto(photo);
        window.BlueDotLayers.loadLayerIntoPhoto(photo, idx);
        updateHeaderControls();
        redrawPreview();
      });
      layersList.appendChild(pill);
    }
  }

  function redrawPreview() {
    const photo = photos[activeIndex];
    if (!photo || !engine) return null;
    pushEditHistory(photo);
    const activeOffset = ensureCropOffsetForMode(photo, photo.cropMode);
    const baseOpts = {
      aiProfile: photo.aiProfile,
      sceneEdit: photo.sceneEdit,
      wildlifeSubject: photo.wildlifeSubject,
      eyeStrength: photo.eyeStrength,
      eyeRegions: photo.eyeRegions,
      useVisionMask: photo.useVisionMask,
      aiLightStrength: photo.aiLightStrength,
      aiDarkStrength: photo.aiDarkStrength,
      colorSat: photo.colorSat,
      exposure: photo.exposure,
      contrast: photo.contrast,
      shadowLift: photo.shadowLift,
      highlightRecover: photo.highlightRecover,
      warmth: photo.warmth,
      tint: photo.tint,
      satWarm: photo.satWarm,
      satCool: photo.satCool,
      toneBlack: photo.toneBlack,
      toneWhite: photo.toneWhite,
      toneGamma: photo.toneGamma,
      flipH: photo.flipH,
      subjectPop: photo.subjectPop || 0.0,
      skyDrama: photo.skyDrama || 0.0,
      foregroundAnchor: photo.foregroundAnchor || 0.0,
      ortonGlow: photo.ortonGlow || 0.0,
      radialLight: photo.radialLight || 0.0,
      fxGlow: photo.fxGlow || 0.0,
      fxMotionBlur: photo.fxMotionBlur || 0.0,
      fxMotionAngle: photo.fxMotionAngle || 0.0,
      fxHdr: photo.fxHdr || 0.0,
      fxFilm: photo.fxFilm || 0.0,
      fxGrain: typeof photo.fxGrain === 'number' ? photo.fxGrain : -1.0,
      fxDream: photo.fxDream || 0.0,
      fxGaussian: photo.fxGaussian || 0.0,
      fxDoubleExp: photo.fxDoubleExp || 0.0,
      editorialMode: photo.editorialMode,
      editorialStrength: photo.editorialStrength,
      cropMode: photo.cropMode,
      zoom: photo.zoom,
      angle: photo.angle,
      cropOffset: activeOffset,
      preset2Id: photo.preset2Id,
      intensity2: photo.intensity2,
      denoise: photo.denoise,
      sharpStrength: photo.sharpStrength,
      deblurStrength: photo.deblurStrength,
      hasPaintMask: photo.hasMask,
      showMaskTint,
      fusionMode: photo.fusionFile ? photo.fusionMode : 0,
      fusionAmount: photo.fusionFile ? photo.fusionAmount : 0.0
    };

    let st;
    if (window.BlueDotLayers && layerCompositeCanvas) {
      st = window.BlueDotLayers.compositePreview(
        engine,
        photo,
        previewCanvas,
        layerCompositeCanvas,
        isComparing,
        baseOpts,
        layerMaskTint
      );
      if (window.BlueDotLayers.hasActiveMultiLayers(photo) && !isComparing) {
        syncLayerCompositeBounds();
      }
    } else {
      st = engine.renderPreview(photo.presetId, photo.intensity, isComparing, baseOpts);
    }
    if (st) {
      lastTransform = st;
    }
    syncEditorialStage();
    return st;
  }

  async function refreshSwatchesForActivePhoto() {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    try {
      const loaded = await loadPhotoImage(photo);
      const thumbs = engine.renderPresetThumbnails(
        loaded.img,
        120,
        photo.aiProfile,
        photo.aiLightStrength,
        photo.aiDarkStrength,
        photo.colorSat
      );
      updateFilmStripThumbs(thumbs);
      loaded.revoke();
    } catch (_) {}
  }

  async function selectPhoto(index) {
    if (index < 0 || index >= photos.length) return;
    finishLocalBrush();
    brushMode = null;
    eraseBrushActive = false;
    layerMaskBrushActive = false;
    layerMaskTint = 0;
    paintBrushActive = false;
    pickingEyes = false;
    activeIndex = index;
    isComparing = false;
    showMaskTint = 0.0;
    originalBadge.classList.add('is-hidden');
    cropGrid.classList.add('is-hidden');

    const token = ++activeLoadToken;
    const photo = photos[index];
    hideAiIdeasPanel();

    if (window.BlueDotRaw && window.BlueDotRaw.isRawFile(photo.file) && !photo.decodedBlob) {
      setBusy(true, 'Revelando RAW con calidad avanzada…');
    }

    try {
      const loaded = await loadPhotoImage(photo);
      if (token !== activeLoadToken) {
        loaded.revoke();
        return;
      }
      if (loaded && loaded.img) {
        photo.sourceW = loaded.img.naturalWidth || loaded.img.width || 0;
        photo.sourceH = loaded.img.naturalHeight || loaded.img.height || 0;
      }

      const eng = ensureEngine();
      const firstAnalysis = !photo.aiProfile;
      if (firstAnalysis) {
        photo.aiProfile = eng.analyzePhoto(loaded.img, photo.exif);
        photo.denoise = photo.aiProfile.autoDenoise || 0.0;
        photo.deblurStrength = photo.aiProfile.autoDeblur || 0.0;
      }
      if (window.BlueDotLayers) {
        window.BlueDotLayers.ensurePhotoLayers(photo);
        window.BlueDotLayers.loadLayerIntoPhoto(photo, photo.activeLayerIndex || 0);
      }

      eng.uploadSharpMask(photo.hasMask ? photo.maskCanvas : null, true);
      if (photo.eraseStrokes && photo.eraseStrokes.length > 0 && window.BlueDotInpaint) {
        const cleaned = window.BlueDotInpaint.applyEraseStrokes(loaded.img, photo.eraseStrokes);
        eng.setPreviewSource(cleaned);
        cleaned.width = 0;
        cleaned.height = 0;
      } else {
        eng.setPreviewSource(loaded.img);
      }

      // Keep VRAM/RAM low during 8-10 .ARW bursts by shedding cached blobs of inactive photos
      if (photos.length > 3) {
        const activeFusionId = photo.fusionSourceId;
        for (let i = 0; i < photos.length; i++) {
          if (i !== index && photos[i].id !== activeFusionId && photos[i].isRaw) {
            photos[i].decodedBlob = null;
          }
        }
      }

      if (photo.fusionFile) {
        const fLoaded = await loadFusionImage(photo);
        if (fLoaded) {
          eng.setFusionSource(fLoaded.img);
          fLoaded.revoke();
        }
      } else {
        eng.setFusionSource(null);
      }

      resetEditHistoryFor(photo);
      updateHeaderControls();
      if (openDrawer === 'fusion') renderFusionSourceStrip();
      redrawPreview();

      const thumbs = eng.renderPresetThumbnails(
        loaded.img,
        120,
        photo.aiProfile,
        photo.aiLightStrength,
        photo.aiDarkStrength,
        photo.colorSat
      );
      updateFilmStripThumbs(thumbs);

      if (!photo.thumbUrl) {
        photo.thumbUrl = createSquareThumbUrl(loaded.img, 96);
        renderThumbStrip();
      }
      requestAnimationFrame(() => syncEditorialStage());

      loaded.revoke();
      setBusy(false);

      if (firstAnalysis && photo.aiProfile.isMotionBlurred) {
        showToast('IA detectó ligero movimiento: usa "Nitidez" o "Fusión"', 3200);
      } else if (!hintShownOnce) {
        hintShownOnce = true;
        compareHint.classList.remove('is-hidden', 'is-fading');
        setTimeout(() => compareHint.classList.add('is-fading'), 2400);
        setTimeout(() => compareHint.classList.add('is-hidden'), 2900);
      }
    } catch (err) {
      setBusy(false);
      showToast(err.message || 'Error al cargar la foto');
    }
  }

  function selectPreset(presetId) {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.presetId = presetId;
    // Desde el estado natural (intensidad 0), elegir un estilo lo aplica
    // a fuerza completa; con un estilo activo solo se cambia el estilo.
    if (!(photo.intensity > 0)) {
      photo.intensity = DEFAULT_INTENSITY;
    }
    const preset = presetById[presetId];
    if (preset && preset.defaultSpatial) {
      const ds = preset.defaultSpatial;
      photo.subjectPop = typeof ds.subjectPop === 'number' ? ds.subjectPop : 0.0;
      photo.skyDrama = typeof ds.skyDrama === 'number' ? ds.skyDrama : 0.0;
      photo.foregroundAnchor = typeof ds.foregroundAnchor === 'number' ? ds.foregroundAnchor : 0.0;
      photo.ortonGlow = typeof ds.ortonGlow === 'number' ? ds.ortonGlow : 0.0;
      photo.radialLight = typeof ds.radialLight === 'number' ? ds.radialLight : 0.0;
    } else {
      photo.subjectPop = 0.0;
      photo.skyDrama = 0.0;
      photo.foregroundAnchor = 0.0;
      photo.ortonGlow = 0.0;
      photo.radialLight = 0.0;
    }
    updateHeaderControls();
    redrawPreview();
    // El cajón permanece abierto: así se pueden probar varios estilos
    // seguidos (toque rápido). La interfaz se oculta con el toque en
    // la foto o con la ✕ del cajón.
  }

  const sceneNames = {
    wildlife: ['Fauna', 'Wildlife'], portrait: ['Retrato', 'Portrait'], street: ['Calle', 'Street'],
    sport: ['Acción', 'Action'], landscape: ['Paisaje', 'Landscape'], architecture: ['Arquitectura', 'Architecture'],
    macro: ['Macro', 'Macro'], product: ['Producto', 'Product'], food: ['Gastronomía', 'Food'], other: ['General', 'General']
  };
  const sceneText = (es, en) => document.documentElement.lang === 'en' ? en : es;
  const sceneName = (genre) => sceneText(...(sceneNames[genre] || sceneNames.other));
  const NATURAL_WILDLIFE = 5;

  function requestScene(photo) {
    const profile = photo?.aiProfile;
    if (!profile || profile.cloudAiSummary || !navigator.onLine || !window.BlueDotCloudAI) return;
    if (photo.sceneRequest) return photo.sceneRequest;
    photo.sceneRequest = window.BlueDotCloudAI.analyzePhoto(photo.decodedBlob || photo.file).then((cloud) => {
      if (photo.aiProfile !== profile) return;
      const ideas = cloud.ideas?.filter((idea) => idea && presetById[idea.presetId] && Number.isFinite(idea.intensity));
      if (!ideas?.length) throw new Error('Invalid recipe');
      // Older deployments return visual suggestions without a structured subject or focus.
      const structured = Object.prototype.hasOwnProperty.call(sceneNames, cloud.genre);
      const genre = structured ? cloud.genre : profile.genre;
      if (structured) window.BlueDotEngine.refineSubjectFromVision?.(profile, cloud);
      const recipes = ideas.map((idea) => window.BlueDotEngine.buildSmartAutoRecipe(
        genre, profile.sceneKey, profile.stats, structured ? cloud : null, idea));
      profile.cloudAiSummary = cloud.summary || recipes[0].rationale || sceneName(genre);
      profile.cloudGenre = structured ? genre : null;
      photo.sceneError = '';
      profile.autoRecipe = recipes[0];
      profile.suggestions = recipes.slice(1);
    }).catch((error) => {
      photo.sceneError = error.code === 'provider_auth'
        ? sceneText('La clave de IA online debe renovarse. Ajustes locales disponibles.', 'The online AI key must be renewed. Local adjustments are available.')
        : sceneText('Análisis online no disponible. Ajustes locales disponibles.', 'Online analysis unavailable. Local adjustments are available.');
      if (photos[activeIndex] === photo && (photo.sceneMode === null || photo.sceneMode === 'auto') &&
          !aiIdeasPanel.classList.contains('is-hidden')) {
        showToast(photo.sceneError);
      }
    }).finally(() => {
      photo.sceneRequest = null;
      if (photos[activeIndex] === photo && photo.aiProfile === profile &&
          (photo.sceneMode === null || photo.sceneMode === 'auto') && !aiIdeasPanel.classList.contains('is-hidden')) {
        showAiIdeasPanel(photo);
      }
    });
    return photo.sceneRequest;
  }

  function currentPhotoView(photo) {
    if (!lastTransform || (photo.cropMode === 'original' && photo.zoom <= 1.01 && !photo.angle)) return null;
    const { uvCenter, uvAxisX, uvAxisY } = lastTransform;
    const dx = (Math.abs(uvAxisX[0]) + Math.abs(uvAxisY[0])) * 0.5;
    const dy = (Math.abs(uvAxisX[1]) + Math.abs(uvAxisY[1])) * 0.5;
    return { left: Math.max(0, uvCenter[0] - dx), top: Math.max(0, uvCenter[1] - dy),
      right: Math.min(1, uvCenter[0] + dx), bottom: Math.min(1, uvCenter[1] + dy) };
  }

  function sceneRecipe(photo, mode) {
    const profile = photo.aiProfile;
    if (mode === 'auto' || profile.cloudGenre === mode) return profile.autoRecipe;
    return window.BlueDotEngine.buildSmartAutoRecipe(mode, profile.sceneKey, profile.stats);
  }

  function applySmartAutoRecipe(mode = 'auto') {
    const photo = photos[activeIndex];
    if (!photo?.aiProfile?.autoRecipe) return;
    exitCompare();
    setSubjectPicking(false);
    const rec = sceneRecipe(photo, mode);
    applyPhotoAIRecipe(photo, rec, true);
    photo.sceneMode = mode;
    if (rec.sceneEdit.genre === 'wildlife') {
      const profile = photo.aiProfile;
      const view = currentPhotoView(photo);
      const focus = profile.autoRecipe.sceneEdit;
      const cloudFocusVisible = !view || (Number.isFinite(focus.x) && Number.isFinite(focus.y) &&
        focus.x >= view.left && focus.x <= view.right && focus.y >= view.top && focus.y <= view.bottom);
      const useVision = profile.cloudGenre === 'wildlife' && !!profile.visionMask && cloudFocusVisible;
      const useLocalDetection = !view && profile.genre === 'wildlife';
      photo.editorialMode = NATURAL_WILDLIFE;
      photo.editorialStrength = 0.72;
      photo.intensity = photo.aiLightStrength = photo.subjectPop = photo.skyDrama = photo.foregroundAnchor = photo.radialLight = 0;
      photo.colorSat = 1;
      photo.useVisionMask = useVision;
      photo.sceneEdit = { ...photo.sceneEdit, useVisionMask: useVision,
        subjectSelection: !useVision && !useLocalDetection && !photo.wildlifeSubject
          ? window.BlueDotEngine.chooseWildlifeSubject(profile, view) : null };
      if (photo.deblurStrength === profile.autoDeblur) photo.deblurStrength = 0;
    }
    pushEditHistory(photo, true);
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
    showAiIdeasPanel(photo, mode === 'auto' ? 'auto' : null);
    if (mode === 'auto') requestScene(photo);
  }

  function applyPhotoAIRecipe(photo, recipe, automatic) {
    selectAdjustmentLayer(photo);
    const bounded = (key, max, fallback = 0) => {
      const value = Number.isFinite(recipe[key]) ? recipe[key] : fallback;
      return Math.max(0, Math.min(max, value));
    };
    if (photo.editorialMode === 4) photo.fusionMode = 0;
    photo.editorialMode = 0;
    photo.useVisionMask = false;
    photo.sceneEdit = recipe.sceneEdit || null;
    if (presetById[recipe.presetId]) photo.presetId = recipe.presetId;
    photo.intensity = bounded('intensity', automatic ? 0.35 : 0.65, 0.3);
    photo.preset2Id = !automatic && presetById[recipe.preset2Id] ? recipe.preset2Id : null;
    photo.intensity2 = photo.preset2Id ? bounded('intensity2', 0.18) : 0;
    photo.aiLightStrength = bounded('aiLightStrength', 0.55, 0.4);
    photo.aiDarkStrength = automatic ? 0 : bounded('aiDarkStrength', 0.28);
    photo.colorSat = bounded('colorSat', 1.08, 1);
    photo.subjectPop = bounded('subjectPop', 0.25);
    photo.skyDrama = bounded('skyDrama', 0.23);
    photo.foregroundAnchor = bounded('foregroundAnchor', 0.17);
    photo.radialLight = bounded('radialLight', 0.16);
    photo.ortonGlow = 0;
    photo.fxGlow = 0;
    photo.fxHdr = 0;
    photo.fxFilm = automatic ? 0 : bounded('fxFilm', 0.24);
    photo.fxGrain = automatic || !Number.isFinite(recipe.fxGrain) || recipe.fxGrain < 0
      ? -1 : bounded('fxGrain', 0.2);
    photo.fxMotionBlur = automatic ? 0 : bounded('fxMotionBlur', 0.24);
    photo.fxMotionAngle = Number.isFinite(recipe.fxMotionAngle) ? recipe.fxMotionAngle : 0;
    photo.fxDream = automatic ? 0 : bounded('fxDream', 0.16);
    photo.fxGaussian = automatic ? 0 : bounded('fxGaussian', 0.12);
    photo.fxDoubleExp = automatic ? 0 : bounded('fxDoubleExp', 0.20);
  }

  function applyNextAiCreativeIdea() {
    const photo = photos[activeIndex];
    if (!photo || !photo.aiProfile || !photo.aiProfile.aiIdeas || !photo.aiProfile.aiIdeas.length) return;
    const ideas = photo.aiProfile.aiIdeas;
    const idx = (photo.fxIdeaIndex || 0) % ideas.length;
    const idea = ideas[idx];
    photo.fxIdeaIndex = (idx + 1) % ideas.length;

    applyPhotoAIRecipe(photo, idea, false);

    updateHeaderControls();
    redrawPreview();
    const edgeNote = (photo.aiProfile.hasEdgeDistraction && idx === 0) ? ' · Tip: usa "🧹 Eliminar" si hay objetos en bordes' : '';
    showToast(`${idea.label}${edgeNote}`, 3400);
  }

  function selectSecondPreset(presetId) {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.preset2Id = presetId;
    if (presetId && photo.intensity2 <= 0.01) {
      photo.intensity2 = 0.35;
    }
    updateHeaderControls();
    redrawPreview();
  }

  function setCropRatio(modeId) {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.cropMode = modeId;
    ensureCropOffsetForMode(photo, modeId);
    updateHeaderControls();
    redrawPreview();
  }

  function resetCropTransform() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.cropMode = 'original';
    photo.zoom = 1.0;
    photo.angle = 0.0;
    photo.cropOffsets = {};
    updateHeaderControls();
    redrawPreview();
  }

  function syncDenoiseOnAIActivate(photo) {
    if ((photo.aiLightStrength > 0.01 || photo.aiDarkStrength > 0.01) && photo.aiProfile && photo.denoise === 0) {
      photo.denoise = photo.aiProfile.autoDenoise || 0.0;
    }
  }

  function toggleAILight() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.aiLightStrength = photo.aiLightStrength > 0.01 ? 0.0 : 0.5;
    syncDenoiseOnAIActivate(photo);
    photo.sugIndex = 0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
  }

  function toggleAIDark() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.aiDarkStrength = photo.aiDarkStrength > 0.01 ? 0.0 : 0.3;
    syncDenoiseOnAIActivate(photo);
    photo.sugIndex = 0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
  }

  function turnAIOff() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.sceneEdit = null;
    photo.aiLightStrength = 0.0;
    photo.aiDarkStrength = 0.0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
  }

  function toggleBW() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.colorSat = photo.colorSat <= 0.05 ? 1.0 : 0.0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
  }

  async function applyFusionFile(file, sourceId, label, cachedBlob, editorial = false) {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    setBusy(true, 'Cargando 2ª imagen para fusión…');
    try {
      const source = { fusionFile: file, fusionDecodedBlob: cachedBlob || null };
      const fLoaded = await loadFusionImage(source);
      if (!fLoaded) return;
      try {
        if (photos[activeIndex] !== photo) return;
        engine.setFusionSource(fLoaded.img);
      } finally {
        fLoaded.revoke();
      }
      photo.fusionFile = file;
      photo.fusionDecodedBlob = source.fusionDecodedBlob;
      photo.fusionSourceId = sourceId;
      photo.fusionLabel = label;
      if (!photo.fusionMode || photo.fusionMode === 0) {
        photo.fusionMode = 1; // Sujeto Nítido default
      }
      renderFusionSourceStrip();
      if (editorial) {
        activateEditorialIdea(photo, 4);
        return;
      }
      updateHeaderControls();
      redrawPreview();
      if (!editorial) showToast('Segunda foto añadida a la fusión');
    } catch (err) {
      showToast(err.message || 'No se pudo cargar la 2ª imagen');
    } finally {
      setBusy(false);
    }
  }

  function selectBatchFusionPhoto(otherPhoto) {
    const idx = photos.indexOf(otherPhoto);
    applyFusionFile(otherPhoto.file, otherPhoto.id, `Foto ${idx + 1}`, otherPhoto.decodedBlob);
  }

  function clearFusion() {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    photo.fusionFile = null;
    photo.fusionDecodedBlob = null;
    photo.fusionSourceId = null;
    photo.fusionLabel = '';
    if (photo.editorialMode === 4) photo.editorialMode = 0;
    engine.setFusionSource(null);
    renderFusionSourceStrip();
    updateHeaderControls();
    redrawPreview();
  }

  function paintFullMask() {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    if (photo.maskCanvas) {
      const ctx = photo.maskCanvas.getContext('2d');
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 512, 512);
    }
    photo.hasMask = false;
    engine.uploadSharpMask(null);
    photo.sharpStrength = Math.max(photo.sharpStrength || 0, 0.70);
    if (photo.aiProfile && photo.aiProfile.isMotionBlurred) {
      photo.deblurStrength = Math.max(photo.deblurStrength || 0, 0.55);
    }
    updateHeaderControls();
    redrawPreview();
    showToast('Súper-Nitidez y Anti-Movimiento en toda la foto');
  }

  function clearMask() {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    if (photo.maskCanvas) {
      const ctx = photo.maskCanvas.getContext('2d');
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 512, 512);
    }
    photo.hasMask = false;
    photo.sharpStrength = 0.0;
    photo.deblurStrength = 0.0;
    engine.uploadSharpMask(null);
    updateHeaderControls();
    redrawPreview();
  }

  function applySuggestion(selectedSuggestion) {
    const photo = photos[activeIndex];
    if (!photo || !photo.aiProfile) return;
    const useDarkSugs = photo.aiDarkStrength > photo.aiLightStrength;
    const sugs = useDarkSugs ? photo.aiProfile.darkSuggestions : photo.aiProfile.suggestions;
    const sug = selectedSuggestion || (sugs && sugs[photo.sugIndex % sugs.length]);
    if (!sug) return;
    applyPhotoAIRecipe(photo, sug, false);
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
    showToast(sug.rationale, 2800);
  }

  function nextSuggestion() {
    const photo = photos[activeIndex];
    if (!photo || !photo.aiProfile) return;
    const useDarkSugs = photo.aiDarkStrength > photo.aiLightStrength;
    const sugs = useDarkSugs ? photo.aiProfile.darkSuggestions : photo.aiProfile.suggestions;
    if (!sugs || !sugs.length) return;
    photo.sugIndex = (photo.sugIndex + 1) % sugs.length;
    updateHeaderControls();
  }

  function dismissSuggestion() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.sugDismissed = true;
    updateHeaderControls();
  }

  function applyToAllPhotos() {
    const current = photos[activeIndex];
    if (!current || photos.length <= 1) return;
    if (window.BlueDotLayers) window.BlueDotLayers.syncActiveLayerFromPhoto(current);
    photos.forEach((p) => {
      p.presetId = current.presetId;
      p.intensity = current.intensity;
      p.preset2Id = current.preset2Id;
      p.intensity2 = current.intensity2;
      p.aiLightStrength = current.aiLightStrength;
      p.aiDarkStrength = current.aiDarkStrength;
      p.colorSat = current.colorSat;
      if (p !== current) {
        p.sceneEdit = null;
        p.sceneMode = current.sceneMode;
        p.useVisionMask = false;
      }
      p.subjectPop = current.subjectPop;
      p.skyDrama = current.skyDrama;
      p.foregroundAnchor = current.foregroundAnchor;
      p.ortonGlow = current.ortonGlow;
      p.radialLight = current.radialLight;
      p.fxGlow = current.fxGlow;
      p.fxMotionBlur = current.fxMotionBlur;
      p.fxMotionAngle = current.fxMotionAngle;
      p.fxHdr = current.fxHdr;
      p.fxFilm = current.fxFilm;
      p.fxGrain = current.fxGrain;
      p.fxDream = current.fxDream;
      p.fxGaussian = current.fxGaussian;
      p.fxDoubleExp = current.fxDoubleExp;
      p.editorialMode = current.editorialMode !== 4 || p.fusionFile ? current.editorialMode : 0;
      p.editorialStrength = current.editorialStrength;
      p.cropMode = current.cropMode;
      p.sharpStrength = current.sharpStrength;
      p.deblurStrength = current.deblurStrength;
      p.denoise = current.denoise;
      p.stampEnabled = current.stampEnabled !== false;
      p.frameEnabled = !!current.frameEnabled;
      p.frameStyle = current.frameStyle || 'ivory';
      p.frameTitle = current.frameTitle || '';
      if (window.BlueDotLayers) window.BlueDotLayers.syncActiveLayerFromPhoto(p);
    });
    refreshThumbStripDots();
    const p1 = presetById[current.presetId] || PRESETS[0];
    const p2 = current.preset2Id ? presetById[current.preset2Id] : null;
    const label = p2 && current.intensity2 > 0 ? `${p1.shortName} + ${p2.shortName}` : p1.name;
    showToast(`${label} aplicado a ${photos.length} fotos`);
  }

  // ---------- File Selection ----------

  async function handleFilesSelected(fileList, options) {
    const appendToSession = !!(options && options.append);
    const validFiles = Array.from(fileList || []).filter((f) =>
      /^image\/(jpeg|jpg|png)$/i.test(f.type) ||
      /\.(jpe?g|png)$/i.test(f.name) ||
      (window.BlueDotRaw && window.BlueDotRaw.isRawFile(f))
    );
    if (!validFiles.length) return false;

    const hasRaw = validFiles.some((f) => window.BlueDotRaw && window.BlueDotRaw.isRawFile(f));
    setBusy(true, hasRaw ? 'Revelando RAW Sony / cámara…' : (validFiles.length > 1 ? `Analizando ${validFiles.length} fotos…` : 'Analizando escena, ruido y nitidez…'));

    try {
      ensureEngine();
      const newPhotos = [];
      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        let thumbUrl = '';
        let decodedBlob = null;
        let isRaw = false;
        let rawMode = '';
        let exif = null;

        if (validFiles.length > 1 || appendToSession) {
          if (window.BlueDotRaw && window.BlueDotRaw.isRawFile(file)) {
            exportStatus.textContent = `Revelando RAW ${i + 1} de ${validFiles.length}…`;
            const res = await window.BlueDotRaw.decodeRawFile(file);
            decodedBlob = res.blob;
            isRaw = true;
            rawMode = res.rawMode;
            exif = res.exif;
            thumbUrl = createSquareThumbUrl(res.img, 96);
            res.revoke();
          } else {
            const loaded = await loadImageFromBlobOrFile(file);
            thumbUrl = createSquareThumbUrl(loaded.img, 96);
            loaded.revoke();
          }
        }

        newPhotos.push({
          id: `${Date.now()}_${i}`,
          file,
          name: file.name,
          thumbUrl,
          decodedBlob,
          isRaw,
          rawMode,
          exif,
          presetId: DEFAULT_PRESET_ID,
          intensity: DEFAULT_INTENSITY,
          preset2Id: null,
          intensity2: 0.35,
          aiLightStrength: 1.0,
          sceneEdit: null,
          sceneMode: null,
          wildlifeSubject: null,
          aiDarkStrength: 0.0,
          colorSat: 1.0,
      // Tono manual (neutro por defecto: no altera la imagen)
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
      flipH: false,
          subjectPop: (presetById[DEFAULT_PRESET_ID] && presetById[DEFAULT_PRESET_ID].defaultSpatial && presetById[DEFAULT_PRESET_ID].defaultSpatial.subjectPop) || 0.0,
          skyDrama: (presetById[DEFAULT_PRESET_ID] && presetById[DEFAULT_PRESET_ID].defaultSpatial && presetById[DEFAULT_PRESET_ID].defaultSpatial.skyDrama) || 0.0,
          foregroundAnchor: (presetById[DEFAULT_PRESET_ID] && presetById[DEFAULT_PRESET_ID].defaultSpatial && presetById[DEFAULT_PRESET_ID].defaultSpatial.foregroundAnchor) || 0.0,
          ortonGlow: (presetById[DEFAULT_PRESET_ID] && presetById[DEFAULT_PRESET_ID].defaultSpatial && presetById[DEFAULT_PRESET_ID].defaultSpatial.ortonGlow) || 0.0,
          radialLight: (presetById[DEFAULT_PRESET_ID] && presetById[DEFAULT_PRESET_ID].defaultSpatial && presetById[DEFAULT_PRESET_ID].defaultSpatial.radialLight) || 0.0,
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
          fxIdeaIndex: 0,
          eraseStrokes: [],
          aiProfile: null,
          sugIndex: 0,
          sugDismissed: false,
          cropMode: 'original',
          zoom: 1.0,
          angle: 0.0,
          cropOffsets: {},
          stampEnabled: true,
          frameEnabled: false,
          frameStyle: 'ivory',
          frameTitle: '',
          sharpStrength: 0.0,
          deblurStrength: 0.0,
          denoise: 0.0,
          hasMask: false,
          maskCanvas: null,
          fusionFile: null,
          fusionDecodedBlob: null,
          fusionSourceId: null,
          fusionLabel: '',
          fusionMode: 1,
          fusionAmount: 0.55
        });
      }

      const cameFromWelcome = !welcomeScreen.classList.contains('is-hidden');
      const existingCount = photos.length;
      const keepCurrentPhoto = appendToSession && existingCount > 0 && !cameFromWelcome;
      if (appendToSession && existingCount > 0) {
        photos = photos.concat(newPhotos);
      } else {
        disposePhotoList(photos);
        photos = newPhotos;
      }
      if (keepCurrentPhoto) {
        renderThumbStrip();
        refreshThumbStripDots();
        const newestThumb = thumbStrip.lastElementChild;
        if (newestThumb && typeof newestThumb.scrollIntoView === 'function') {
          newestThumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });
        }
        showToast(newPhotos.length === 1
          ? 'Foto recibida y añadida al carrete'
          : `${newPhotos.length} fotos recibidas y añadidas al carrete`, 3000);
        return true;
      }
      const entryMode = cameFromWelcome ? 'direct' : null;
      welcomeScreen.classList.add('is-hidden');
      editorScreen.classList.remove('is-hidden');
      protectEditorFromBack();
      activeIndex = appendToSession && existingCount > 0 ? existingCount : 0;
      renderThumbStrip();
      await selectPhoto(activeIndex);
      if (entryMode) {
        applyNeutralEntry(photos[activeIndex]);
        resetEditHistoryFor(photos[activeIndex]);
        if (openDrawer) setDrawer(null);
        setToolsVisible(true);
        editorScreen.classList.add('is-manual-open');
        if (manualModeBtn) manualModeBtn.setAttribute('aria-expanded', 'true');
        if (aiDrawerBtn) aiDrawerBtn.classList.remove('is-active');
      }
      return true;
    } catch (err) {
      showToast(err.message || 'No se pudieron cargar las fotos');
      return false;
    } finally {
      setBusy(false);
      fileInput.value = '';
    }
  }

  // ---------- Brush Stroke Painting Helper ----------

  function paintBrushAt(clientX, clientY, isStart) {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) return;

    const du = u - 0.5;
    const dv = v - 0.5;
    const fullU = lastTransform.uvCenter[0] + du * lastTransform.uvAxisX[0] + dv * lastTransform.uvAxisY[0];
    const fullV = lastTransform.uvCenter[1] + du * lastTransform.uvAxisX[1] + dv * lastTransform.uvAxisY[1];

    const mx = fullU * 512.0;
    const my = fullV * 512.0;
    const mc = ensureMaskCanvas(photo);
    const ctx = mc.getContext('2d');
    const rad = Math.max(8, Math.round(28 / Math.max(1.0, photo.zoom)));
    const isErase = brushMode === 'erase';

    function stamp(cx, cy) {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      if (isErase) {
        grad.addColorStop(0, 'rgba(0,0,0,0.92)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.88)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isStart || lastBrushX === null) {
      stamp(mx, my);
    } else {
      const dist = Math.hypot(mx - lastBrushX, my - lastBrushY);
      const step = Math.max(3, rad * 0.35);
      const steps = Math.min(28, Math.max(1, Math.ceil(dist / step)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        stamp(lastBrushX + (mx - lastBrushX) * t, lastBrushY + (my - lastBrushY) * t);
      }
    }

    lastBrushX = mx;
    lastBrushY = my;
    if (!photo.hasMask && photo.sharpStrength < 0.05 && (photo.deblurStrength || 0) < 0.05) {
      photo.sharpStrength = 0.70;
      if (photo.aiProfile && photo.aiProfile.isMotionBlurred) {
        photo.deblurStrength = Math.max(photo.deblurStrength || 0, 0.55);
      }
      updateHeaderControls();
    }
    photo.hasMask = true;
    showMaskTint = 0.45;
    engine.uploadSharpMask(mc);
    redrawPreview();
  }

  // Entrada neutral: la foto llega intacta, sin estilo ni ediciones activas.
  function applyNeutralEntry(photo) {
    if (!photo) return;
    photo.eyeStrength = 0;
    photo.eyeRegions = null;
    photo.sceneMode = null;
    photo.wildlifeSubject = null;
    photo.useVisionMask = false;
    photo.intensity = 0.0;
    photo.aiLightStrength = 0.0;
    photo.aiDarkStrength = 0.0;
    photo.subjectPop = 0.0;
    photo.skyDrama = 0.0;
    photo.foregroundAnchor = 0.0;
    photo.ortonGlow = 0.0;
    photo.radialLight = 0.0;
    photo.exposure = 0.0;
    photo.contrast = 1.0;
    photo.shadowLift = 0.0;
    photo.highlightRecover = 0.0;
    photo.warmth = 0.0;
    photo.tint = 0.0;
    photo.satWarm = 1.0;
    photo.satCool = 1.0;
    photo.toneBlack = 0.0;
    photo.toneWhite = 1.0;
    photo.toneGamma = 1.0;
    photo.flipH = false;
    updateHeaderControls();
    redrawPreview();
  }

  // ---------- Panel de ideas IA (entrada en modo IA) ----------

  const EDITORIAL_IDEAS = [
    { mode: 1, title: 'Fauna editorial', icon: '◉', desc: 'Detalle en el sujeto, fondo más profundo y luz cálida.' },
    { mode: 2, title: 'Barrido de acción', icon: '↔', desc: 'Desenfoque direccional en el fondo con el sujeto protegido.' },
    { mode: 3, title: 'Atardecer de película', icon: '☾', desc: 'Cielo malva, horizonte cálido y detalle en el primer plano.' },
    { mode: 4, title: 'Doble exposición', icon: '◈', desc: 'Mezcla una segunda foto dentro de la silueta estimada.' }
  ];

  function syncEditorialIdeaUI(photo) {
    const active = photo && photo.editorialMode;
    const naturalWildlife = active === NATURAL_WILDLIFE;
    aiIdeasCompare?.setAttribute('aria-pressed', String(isComparing));
    aiIdeasCompare?.classList.toggle('is-active', isComparing);
    const title = document.getElementById('editorial-strength-title');
    if (title) title.textContent = naturalWildlife ? 'Intensidad de fauna' : 'Fuerza artística';
    aiSubjectPick?.classList.toggle('is-hidden', !naturalWildlife);
    if (!naturalWildlife) setSubjectPicking(false);
    for (const button of aiSceneButtons) {
      const selected = photo?.sceneMode === button.dataset.sceneMode;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    editorialStrengthControl.classList.toggle('is-hidden', !active);
    const strength = Math.round(((photo && photo.editorialStrength) || 0) * 100);
    editorialStrengthSlider.value = String(strength);
    editorialStrengthVal.textContent = `${strength}%`;
    aiIdeasList.querySelectorAll('[data-editorial-mode]').forEach((card) => {
      const selected = Number(card.dataset.editorialMode) === active;
      card.classList.toggle('is-active', selected);
      card.setAttribute('aria-pressed', String(selected));
    });
  }

  function selectAdjustmentLayer(photo) {
    if (window.BlueDotLayers) {
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      if (layers[photo.activeLayerIndex].type !== 'adjustment') {
        const adjustment = layers.findIndex((layer) => layer.type === 'adjustment' && layer.visible !== false);
        if (adjustment >= 0) window.BlueDotLayers.loadLayerIntoPhoto(photo, adjustment);
      }
    }
  }

  function activateEditorialIdea(photo, mode) {
    selectAdjustmentLayer(photo);
    exitCompare();
    setSubjectPicking(false);
    if (photo.editorialMode === 4 && mode !== 4) photo.fusionMode = 0;
    if (photo.editorialMode !== mode || photo.editorialStrength <= 0) {
      photo.editorialStrength = mode === 4 ? 0.88 : 0.78;
    }
    photo.editorialMode = mode;
    photo.useVisionMask = !!photo.aiProfile?.visionMask;
    if (mode === 4) {
      photo.fusionMode = photo.fusionMode || 2;
      if (photo.fusionAmount <= 0.005) photo.fusionAmount = 0.56;
    }
    pushEditHistory(photo, true);
    aiIdeasList.querySelectorAll('.ai-idea-card.is-active:not([data-editorial-mode])').forEach((card) => {
      card.classList.remove('is-active');
    });
    updateHeaderControls();
    redrawPreview();
  }

  function selectEditorialIdea(photo, mode) {
    if (photos[activeIndex] !== photo) return;
    if (mode === 4 && !photo.fusionFile) {
      editorialFusionPhoto = photo;
      fusionFileInput.click();
      return;
    }
    activateEditorialIdea(photo, mode);
  }

  editorialStrengthSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo || !photo.editorialMode) return;
    photo.editorialStrength = Number(editorialStrengthSlider.value) / 100;
    syncEditorialIdeaUI(photo);
    redrawPreview();
  });

  function hideAiIdeasPanel() {
    setSubjectPicking(false);
    const stoppedLocalBrush = localBrushSession?.panel === 'ideas' && finishLocalBrush();
    exitCompare();
    if (aiIdeasPanel) aiIdeasPanel.classList.add('is-hidden');
    aiDrawerBtn.setAttribute('aria-expanded', 'false');
    syncPreviewLayout();
    if (stoppedLocalBrush && photos[activeIndex] === stoppedLocalBrush) {
      updateHeaderControls();
      redrawPreview();
    }
  }

  function showAiIdeasPanel(photo, activeId) {
    if (!aiIdeasPanel || !aiIdeasList || !photo || !photo.aiProfile) return;
    aiIdeasList.innerHTML = '';
    const items = [];
    const profile = photo.aiProfile;
    const explicit = photo.sceneMode === 'wildlife' || photo.sceneMode === 'street' ? photo.sceneMode : null;
    const genre = explicit || profile.cloudGenre || profile.genre;
    const localLabel = sceneText('Estimación local', 'Local estimate') + ' · ' + sceneName(genre);
    const waiting = !!photo.sceneRequest;
    if (!explicit) items.push({ kind: 'auto', icon: '✦',
      title: sceneText('Auto IA', 'Auto AI') + ' · ' + sceneName(genre),
      desc: profile.cloudAiSummary || (waiting
        ? sceneText('Estimación local. Analizando en línea…', 'Local estimate. Analyzing online…')
        : localLabel) });
    const sugs = explicit === 'wildlife' ? [] : explicit === 'street'
      ? window.BlueDotEngine.buildCreativeSuggestions(genre, profile.sceneKey, profile.stats, sceneRecipe(photo, 'street'))
      : profile.suggestions || [];
    sugs.slice(0, 3).forEach((sug, i) => {
      items.push({
        kind: 'sug', icon: ['◈', '☾', '✧'][i % 3],
        title: (waiting ? 'Local · ' : '') + (sug.title || 'Idea IA'),
        desc: sug.rationale || 'Ajuste sugerido por la IA',
        sugIndex: i
      });
    });
    const recommended = { wildlife: 1, sport: 2, landscape: 3 }[genre];
    const art = explicit === 'wildlife' ? EDITORIAL_IDEAS.filter(idea => idea.mode === 1)
      : explicit === 'street' ? [] : [...EDITORIAL_IDEAS].sort((a, b) => Number(b.mode === recommended) - Number(a.mode === recommended));
    art.forEach((idea) => items.push({ ...idea, kind: 'editorial' }));
    items.forEach((item) => {
      if (art.length && item.mode === art[0].mode) {
        const heading = document.createElement('span');
        heading.className = 'ai-ideas-title';
        heading.textContent = sceneText('Efectos artísticos', 'Artistic effects');
        aiIdeasList.appendChild(heading);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ai-idea-card' + (activeId && item.kind === activeId ? ' is-active' : '');
      if (item.kind === 'editorial') btn.dataset.editorialMode = String(item.mode);
      const icon = document.createElement('span');
      icon.className = 'ai-idea-icon';
      icon.textContent = item.icon;
      const text = document.createElement('span');
      text.className = 'ai-idea-text';
      const t1 = document.createElement('span');
      t1.className = 'ai-idea-title';
      t1.textContent = item.title;
      const t2 = document.createElement('small');
      t2.textContent = item.desc;
      text.appendChild(t1);
      text.appendChild(t2);
      btn.appendChild(icon);
      btn.appendChild(text);
      btn.addEventListener('click', () => {
        if (item.kind === 'editorial') {
          selectEditorialIdea(photo, item.mode);
          return;
        }
        if (item.kind === 'auto') {
          applySmartAutoRecipe();
          return;
        } else {
          exitCompare();
          photo.sugIndex = item.sugIndex;
          applySuggestion(sugs[item.sugIndex]);
        }
        // El panel permanece: marca la idea activa y permite probar
        // las demás (cada aplicación queda en el historial ↶/↷).
        aiIdeasList.querySelectorAll('.ai-idea-card').forEach((c) => c.classList.remove('is-active'));
        btn.classList.add('is-active');
        syncEditorialIdeaUI(photo);
      });
      aiIdeasList.appendChild(btn);
    });
    syncEditorialIdeaUI(photo);
    aiIdeasPanel.classList.remove('is-hidden');
    aiDrawerBtn.setAttribute('aria-expanded', 'true');
    syncLocalEditorControls(photo);
    syncPreviewLayout();
  }

  function setSubjectPicking(active) {
    pickingSubject = active;
    editorScreen.classList.toggle('is-picking-subject', active);
    aiSubjectPick?.classList.toggle('is-active', active);
    aiSubjectPick?.setAttribute('aria-pressed', String(active));
  }

  for (const button of aiSceneButtons) {
    button.addEventListener('click', () => applySmartAutoRecipe(button.dataset.sceneMode));
  }
  aiSubjectPick?.addEventListener('click', () => {
    const photo = photos[activeIndex];
    if (photo?.editorialMode !== NATURAL_WILDLIFE) return;
    exitCompare();
    setSubjectPicking(!pickingSubject);
    if (pickingSubject) showToast(sceneText('Toca el interior del animal.', 'Tap inside the animal.'));
  });
  aiIdeasCompare?.addEventListener('click', () => {
    setSubjectPicking(false);
    if (isComparing) exitCompare();
    else {
      enterCompare();
      gestureMode = 'idle';
    }
  });

  if (aiIdeasClose) {
    aiIdeasClose.addEventListener('click', () => {
      hideAiIdeasPanel();
      showToast('Toca la foto para editar a mano', 2200);
    });
  }

  function openManualAI() {
    hideAiIdeasPanel();
    editorScreen.classList.add('is-manual-open');
    if (manualModeBtn) manualModeBtn.setAttribute('aria-expanded', 'true');
    if (!toolsVisible) setToolsVisible(true);
    if (openDrawer !== 'ai') setDrawer('ai');
  }
  if (aiIdeasManualBtn) aiIdeasManualBtn.addEventListener('click', openManualAI);
  if (manualAiBtn) manualAiBtn.addEventListener('click', () => {
    if (openDrawer === 'ai') setDrawer(null);
    else openManualAI();
  });

  if (aiIdeasShareBtn) {
    aiIdeasShareBtn.addEventListener('click', () => {
      hideAiIdeasPanel();
      exportCurrentPhoto();
    });
  }

  // ---------- Controles de tono manual (Exposición / WB / HSL / Curvas) ----------

  const MANUAL_TONE_SLIDERS = [
    ['exposure-slider', 'exposure-val', 'exposure', (v) => `${v.toFixed(1)} EV`],
    ['contrast-slider', 'contrast-val', 'contrast', (v) => `${Math.round(v * 100)}%`],
    ['shadow-lift-slider', 'shadow-lift-val', 'shadowLift', (v) => `${Math.round(v * 100)}%`],
    ['highlight-recover-slider', 'highlight-recover-val', 'highlightRecover', (v) => `${Math.round(v * 100)}%`],
    ['warmth-slider', 'warmth-val', 'warmth', (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`],
    ['tint-slider', 'tint-val', 'tint', (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`],
    ['sat-warm-slider', 'sat-warm-val', 'satWarm', (v) => `${Math.round(v * 100)}%`],
    ['sat-cool-slider', 'sat-cool-val', 'satCool', (v) => `${Math.round(v * 100)}%`],
    ['tone-black-slider', 'tone-black-val', 'toneBlack', (v) => v.toFixed(2)],
    ['tone-white-slider', 'tone-white-val', 'toneWhite', (v) => v.toFixed(2)],
    ['tone-gamma-slider', 'tone-gamma-val', 'toneGamma', (v) => v.toFixed(2)]
  ];

  function syncManualToneSliders(photo) {
    syncLocalEditorControls(photo);
    MANUAL_TONE_SLIDERS.forEach(([sliderId, valId, key, format]) => {
      const el = document.getElementById(sliderId);
      if (!el) return;
      const isUnity = key === 'contrast' || key === 'satWarm' || key === 'satCool' || key === 'toneWhite' || key === 'toneGamma';
      const current = typeof photo[key] === 'number' ? photo[key] : (isUnity ? 1.0 : 0.0);
      el.value = String(Math.round(current * 100));
      const val = document.getElementById(valId);
      if (val) val.textContent = format(current);
    });
  }

  function syncLocalEditorControls(photo) {
    const strength = Math.round((photo?.eyeStrength || 0) * 100);
    const slider = document.getElementById('eye-strength-slider');
    const readout = document.getElementById('eye-strength-val');
    if (slider) slider.value = strength;
    if (readout) readout.textContent = strength + '%';
    const pick = document.getElementById('eye-pick-btn');
    if (pick) {
      pick.classList.toggle('is-active', pickingEyes);
      pick.setAttribute('aria-pressed', String(pickingEyes));
    }
    for (const button of document.querySelectorAll('[data-local-brush]')) {
      const active = localBrushSession?.panel === button.dataset.localBrush;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  }

  function setEyeRegions(photo, regions) {
    photo.eyeRegions = regions;
    if (!photo.eyeStrength) photo.eyeStrength = 0.55;
    pushEditHistory(photo, true);
    syncLocalEditorControls(photo);
    redrawPreview();
  }

  function localEyeRegions(profile) {
    if (!profile?.portraitMode) return [];
    const [, , rx, ry] = profile.faceRect;
    return [profile.eyeLeft, profile.eyeRight].map(([x, y]) =>
      [x, y, Math.min(0.06, rx * 0.28), Math.min(0.045, ry * 0.20)]);
  }

  document.getElementById('eye-auto-btn')?.addEventListener('click', async (event) => {
    const photo = photos[activeIndex];
    if (!photo?.aiProfile) return;
    selectAdjustmentLayer(photo);
    const layer = photo.activeLayerIndex;
    const before = photo.eyeRegions;
    const button = event.currentTarget;
    pickingEyes = false;
    button.disabled = true;
    syncLocalEditorControls(photo);
    try {
      await requestScene(photo);
      if (photos[activeIndex] !== photo || openDrawer !== 'ai' ||
          photo.activeLayerIndex !== layer || photo.eyeRegions !== before || pickingEyes) return;
      const regions = photo.aiProfile.visionEyes ?? localEyeRegions(photo.aiProfile);
      if (regions.length) setEyeRegions(photo, regions);
      else showToast(sceneText('No veo ojos claros. Puedes marcarlos en la foto.', 'No clear eyes found. You can mark them on the photo.'));
    } finally {
      button.disabled = false;
    }
  });

  document.getElementById('eye-pick-btn')?.addEventListener('click', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    selectAdjustmentLayer(photo);
    pickingEyes = !pickingEyes;
    eyePicks = [];
    if (pickingEyes) showToast(sceneText('Toca el centro de uno o dos ojos.', 'Tap the center of one or two eyes.'));
    syncLocalEditorControls(photo);
  });

  document.getElementById('eye-strength-slider')?.addEventListener('input', (event) => {
    const photo = photos[activeIndex];
    if (!photo) return;
    selectAdjustmentLayer(photo);
    if (!photo.eyeRegions?.length) photo.eyeRegions = photo.aiProfile?.visionEyes ?? localEyeRegions(photo.aiProfile);
    photo.eyeStrength = Number(event.currentTarget.value) / 100;
    syncLocalEditorControls(photo);
    redrawPreview();
  });

  let eyePicks = [];
  function markEye(photo, event) {
    const point = clientToFullUV(event.clientX, event.clientY);
    if (!point) return;
    const rect = previewCanvas.getBoundingClientRect();
    const detected = localEyeRegions(photo.aiProfile)[0];
    const radius = (size, fallback) => Math.min(0.045, Math.max(0.005, fallback || 7 / Math.max(1, size * photo.zoom)));
    eyePicks.push([point.fullU, point.fullV, radius(rect.width, detected?.[2]), radius(rect.height, detected?.[3])]);
    pickingEyes = eyePicks.length < 2;
    setEyeRegions(photo, eyePicks.slice());
  }

  function addLocalBrushButton(panelName, toolbar) {
    if (!toolbar) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-btn ratio-btn local-brush-btn';
    button.dataset.localBrush = panelName;
    button.textContent = 'Pincel local';
    button.setAttribute('aria-pressed', 'false');
    toolbar.insertBefore(button, toolbar.querySelector('.drawer-close'));
    button.addEventListener('click', () => {
      const photo = photos[activeIndex];
      const compositor = window.BlueDotLayers;
      if (!photo || !compositor) return;
      if (localBrushSession?.panel === panelName) {
        finishLocalBrush();
      } else {
        finishLocalBrush();
        selectAdjustmentLayer(photo);
        const layers = compositor.ensurePhotoLayers(photo);
        compositor.syncActiveLayerFromPhoto(photo);
        const origin = layers[photo.activeLayerIndex];
        let layer = origin.localBrush ? origin
          : layers.find(item => item.brushOriginId === origin.id && item.brushPanel === panelName && item.visible !== false);
        if (!layer) {
          layer = compositor.createAdjustmentLayer(sceneText('Ajuste local', 'Local adjustment'), photo, true);
          layer.localBrush = true;
          layer.brushOriginId = origin.id;
          layer.brushPanel = panelName;
          layer.hasMask = true;
          compositor.ensureLayerMaskCanvas(layer);
          layers.push(layer);
        }
        compositor.loadLayerIntoPhoto(photo, layers.indexOf(layer));
        pickingEyes = false;
        setSubjectPicking(false);
        brushMode = null;
        eraseBrushActive = false;
        localBrushSession = { panel: panelName, photo, layerId: layer.id, originId: origin.id };
        showToast(sceneText('Pinta la zona donde quieres aplicar los ajustes de esta capa.', 'Paint where you want this layer’s adjustments to appear.'));
      }
      updateHeaderControls();
      redrawPreview();
    });
  }

  function finishLocalBrush() {
    const session = localBrushSession;
    if (!session) return null;
    localBrushSession = null;
    layerMaskTint = 0;
    if (gestureMode === 'layer-mask') gestureMode = 'idle';
    const { photo, layerId, originId } = session;
    const compositor = window.BlueDotLayers;
    const layers = photo.layers || [];
    if (compositor && layers[photo.activeLayerIndex]?.id === layerId) {
      compositor.syncActiveLayerFromPhoto(photo);
      const originIndex = layers.findIndex(layer => layer.id === originId);
      if (originIndex !== -1) compositor.loadLayerIntoPhoto(photo, originIndex);
    }
    return photo;
  }

  for (const [name, panel] of [['ai', aiDrawer], ['style', styleDrawer], ['fx', fxDrawer], ['sharp', sharpDrawer], ['blend', blendDrawer]]) {
    addLocalBrushButton(name, panel?.querySelector('.drawer-head'));
  }
  addLocalBrushButton('ideas', aiIdeasPanel?.querySelector('.ai-ideas-head'));

  MANUAL_TONE_SLIDERS.forEach(([sliderId, valId, key, format]) => {
    const el = document.getElementById(sliderId);
    if (!el) return;
    el.addEventListener('input', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      const raw = parseFloat(el.value) || 0;
      photo[key] = raw / 100;
      const val = document.getElementById(valId);
      if (val) val.textContent = format(photo[key]);
      redrawPreview();
    });
  });

  if (flipHBtn) {
    flipHBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      photo.flipH = !photo.flipH;
      updateHeaderControls();
      redrawPreview();
      showToast(photo.flipH ? 'Espejo horizontal activado' : 'Espejo horizontal desactivado', 1600);
    });
  }

  // ---------- Pintura con el dedo sobre capa ----------

  function getActivePaintLayer(photo) {
    if (!photo || !photo.layers) return null;
    const layer = photo.layers[photo.activeLayerIndex];
    return layer && layer.isPaint && layer.imageEl ? layer : null;
  }

  function createPaintLayerForPhoto(photo) {
    window.BlueDotLayers.syncActiveLayerFromPhoto(photo);
    const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
    const paintCount = layers.filter((l) => l && l.isPaint).length + 1;
    const baseW = photo.sourceW || 0;
    const baseH = photo.sourceH || 0;
    const aspect = baseW && baseH ? baseW / baseH : 1.0;
    let w = 2048;
    let h = Math.round(w / aspect);
    if (h > 2048) {
      h = 2048;
      w = Math.round(h * aspect);
    }
    if (baseW && baseW < w) {
      w = baseW;
      h = baseH;
    }
    w = Math.max(2, w);
    h = Math.max(2, h);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const layer = window.BlueDotLayers.createImageLayer(`Pintura ${paintCount}`, null, null, `Pintura ${paintCount}`);
    layer.isPaint = true;
    layer.imageEl = canvas;
    layer.paintStrokes = [];
    layer.opacity = 1.0;
    layer.blendMode = 'source-over';
    layers.push(layer);
    window.BlueDotLayers.loadLayerIntoPhoto(photo, layers.length - 1);
    updateHeaderControls();
    redrawPreview();
    return layer;
  }

  function replayPaintStrokes(layer) {
    const canvas = layer.imageEl;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const strokes = layer.paintStrokes || [];
    for (const s of strokes) {
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pts = s.points;
      ctx.beginPath();
      ctx.arc(pts[0], pts[1], s.size / 2, 0, Math.PI * 2);
      ctx.fill();
      if (pts.length > 2) {
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.stroke();
      }
    }
  }

  function paintStrokeAt(clientX, clientY, isStart) {
    const photo = photos[activeIndex];
    if (!photo || !engine) return;
    const layer = getActivePaintLayer(photo);
    if (!layer) return;
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) return;

    const du = u - 0.5;
    const dv = v - 0.5;
    const fullU = lastTransform.uvCenter[0] + du * lastTransform.uvAxisX[0] + dv * lastTransform.uvAxisY[0];
    const fullV = lastTransform.uvCenter[1] + du * lastTransform.uvAxisX[1] + dv * lastTransform.uvAxisY[1];

    const canvas = layer.imageEl;
    const cx = fullU * canvas.width;
    const cy = fullV * canvas.height;
    const size = Math.max(3, Math.round((canvas.width * paintSize) / 900));

    if (isStart || !activePaintStroke) {
      activePaintStroke = { color: paintColor, size, points: [cx, cy] };
    } else {
      const pts = activePaintStroke.points;
      const lx = pts[pts.length - 2];
      const ly = pts[pts.length - 1];
      if (Math.hypot(cx - lx, cy - ly) < size * 0.2) return;
      pts.push(cx, cy);
    }

    const ctx = canvas.getContext('2d');
    const s = activePaintStroke;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const n = s.points.length;
    if (n <= 2) {
      ctx.beginPath();
      ctx.arc(s.points[0], s.points[1], s.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(s.points[n - 4], s.points[n - 3]);
      ctx.lineTo(s.points[n - 2], s.points[n - 1]);
      ctx.stroke();
    }
    redrawPreview();
  }

  function finishPaintStroke() {
    if (activePaintStroke && activePaintStroke.points.length >= 2) {
      const photo = photos[activeIndex];
      const layer = getActivePaintLayer(photo);
      if (layer) {
        if (!layer.paintStrokes) layer.paintStrokes = [];
        layer.paintStrokes.push(activePaintStroke);
      }
    }
    activePaintStroke = null;
  }

  // ---------- Magic Eraser ("🧹 Eliminar cosas") Overlay & Rebuild ----------

  let lastEraseClientX = null;
  let lastEraseClientY = null;

  function clientToFullUV(clientX, clientY) {
    if (!lastTransform) return null;
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    if (u < -0.05 || u > 1.05 || v < -0.05 || v > 1.05) return null;
    const du = u - 0.5;
    const dv = v - 0.5;
    const fullU = Math.max(0.0, Math.min(1.0, lastTransform.uvCenter[0] + du * lastTransform.uvAxisX[0] + dv * lastTransform.uvAxisY[0]));
    const fullV = Math.max(0.0, Math.min(1.0, lastTransform.uvCenter[1] + du * lastTransform.uvAxisX[1] + dv * lastTransform.uvAxisY[1]));
    return { u, v, fullU, fullV, rect };
  }

  function paintEraseOverlayAt(clientX, clientY, isStart) {
    const mapped = clientToFullUV(clientX, clientY);
    if (!mapped) return;
    const { rect, fullU, fullV } = mapped;
    activeErasePoints.push([fullU, fullV]);

    const slotRect = (editorialPhotoSlot || previewWrapper).getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    if (isStart) {
      eraseOverlayCanvas.style.left = `${rect.left - slotRect.left}px`;
      eraseOverlayCanvas.style.top = `${rect.top - slotRect.top}px`;
      eraseOverlayCanvas.style.width = `${rect.width}px`;
      eraseOverlayCanvas.style.height = `${rect.height}px`;
      eraseOverlayCanvas.width = w;
      eraseOverlayCanvas.height = h;
      eraseOverlayCanvas.classList.remove('is-hidden');
      lastEraseClientX = null;
      lastEraseClientY = null;
    }

    const ctx = eraseOverlayCanvas.getContext('2d');
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    ctx.strokeStyle = 'rgba(217, 56, 41, 0.55)';
    ctx.fillStyle = 'rgba(217, 56, 41, 0.55)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = eraseBrushSize * 2;

    if (lastEraseClientX === null) {
      ctx.beginPath();
      ctx.arc(px, py, eraseBrushSize, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(lastEraseClientX, lastEraseClientY);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    lastEraseClientX = px;
    lastEraseClientY = py;
  }

  async function rebuildErasedPreview(photo) {
    if (!photo || !engine) return;
    setBusy(true, photo.eraseStrokes && photo.eraseStrokes.length ? 'Eliminando objeto con IA…' : 'Restaurando imagen…');
    try {
      const loaded = await loadPhotoImage(photo);
      if (photo.eraseStrokes && photo.eraseStrokes.length > 0 && window.BlueDotInpaint) {
        const cleaned = window.BlueDotInpaint.applyEraseStrokes(loaded.img, photo.eraseStrokes);
        engine.setPreviewSource(cleaned);
        cleaned.width = 0;
        cleaned.height = 0;
      } else {
        engine.setPreviewSource(loaded.img);
      }
      loaded.revoke();
      updateHeaderControls();
      redrawPreview();
    } catch (err) {
      showToast((err && err.message) || 'No se pudo procesar el borrado');
    } finally {
      setBusy(false);
    }
  }

  let lastLayerMaskX = null;
  let lastLayerMaskY = null;

  function paintLayerMaskAt(clientX, clientY, isStart) {
    const photo = photos[activeIndex];
    if (!photo || !window.BlueDotLayers) return;
    const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
    const layer = layers[photo.activeLayerIndex];
    if (!layer) return;

    const mapped = clientToFullUV(clientX, clientY);
    if (!mapped) return;
    const mx = mapped.fullU * 512.0;
    const my = mapped.fullV * 512.0;

    const mc = window.BlueDotLayers.ensureLayerMaskCanvas(layer);
    const ctx = mc.getContext('2d');
    const rad = Math.max(10, Math.round(30 / Math.max(1.0, photo.zoom)));

    function stamp(cx, cy) {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      grad.addColorStop(0, 'rgba(255,255,255,0.92)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isStart || lastLayerMaskX === null) {
      stamp(mx, my);
    } else {
      const dist = Math.hypot(mx - lastLayerMaskX, my - lastLayerMaskY);
      const step = Math.max(3, rad * 0.35);
      const steps = Math.min(28, Math.max(1, Math.ceil(dist / step)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        stamp(lastLayerMaskX + (mx - lastLayerMaskX) * t, lastLayerMaskY + (my - lastLayerMaskY) * t);
      }
    }

    lastLayerMaskX = mx;
    lastLayerMaskY = my;
    layer.hasMask = true;
    layerMaskTint = 0.42;
    updateHeaderControls();
    redrawPreview();
  }

  // ---------- Multi-Touch Preview Gestures (Brush + LayerMask + Erase + Pinch-Zoom + Pan + Hold Compare) ----------

  function enterCompare() {
    if (!photos[activeIndex] || gestureMode === 'pan' || gestureMode === 'pinch' || gestureMode === 'brush' || gestureMode === 'erase' || gestureMode === 'layer-mask') return;
    gestureMode = 'compare';
    isComparing = true;
    aiIdeasCompare?.setAttribute('aria-pressed', 'true');
    aiIdeasCompare?.classList.add('is-active');
    originalBadge.classList.remove('is-hidden');
    aiBadge.classList.add('is-hidden');
    aiSuggestionBar.classList.add('is-hidden');
    compareHint.classList.add('is-hidden');
    redrawPreview();
  }

  function exitCompare() {
    if (!isComparing) return;
    isComparing = false;
    aiIdeasCompare?.setAttribute('aria-pressed', 'false');
    aiIdeasCompare?.classList.remove('is-active');
    originalBadge.classList.add('is-hidden');
    updateHeaderControls();
    redrawPreview();
  }

  function twoFingerDist() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  previewWrapper.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('#ai-suggestion-bar')) return;
    if (ev.target.closest('#ai-ideas-panel')) return;
    if (ev.target.closest('.stage-arrow')) return;
    if (ev.button !== undefined && ev.button !== 0) return;
    const photo = photos[activeIndex];
    if (!photo) return;
    if (pickingSubject && ev.isPrimary) {
      const position = clientToFullUV(ev.clientX, ev.clientY);
      if (!position || position.u < 0 || position.u > 1 || position.v < 0 || position.v > 1 ||
          photo.editorialMode !== NATURAL_WILDLIFE) return;
      const point = photo.flipH ? clientToFullUV(position.rect.left + position.rect.right - ev.clientX, ev.clientY) : position;
      photo.wildlifeSubject = window.BlueDotEngine.chooseWildlifeSubject(photo.aiProfile, currentPhotoView(photo),
        { x: point.fullU, y: point.fullV });
      setSubjectPicking(false);
      pushEditHistory(photo, true);
      redrawPreview();
      showToast(sceneText('Sujeto actualizado.', 'Subject updated.'));
      return;
    }
    if (openDrawer === 'ai' && pickingEyes && ev.isPrimary) {
      markEye(photo, ev);
      return;
    }

    activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try {
      previewWrapper.setPointerCapture(ev.pointerId);
    } catch (_) {}

    if (activePointers.size === 2) {
      if (compareTimer) {
        clearTimeout(compareTimer);
        compareTimer = null;
      }
      exitCompare();
      showMaskTint = 0.0;
      gestureMode = 'pinch';
      pinchStartDist = Math.max(10, twoFingerDist());
      pinchStartZoom = photo.zoom;
      cropGrid.classList.remove('is-hidden');
      compareHint.classList.add('is-hidden');
      return;
    }

    if (activePointers.size === 1) {
      if (openDrawer === 'layers' && paintBrushActive && getActivePaintLayer(photo)) {
        gestureMode = 'paint';
        activePaintStroke = null;
        paintStrokeAt(ev.clientX, ev.clientY, true);
        return;
      }

      if ((openDrawer === 'layers' && layerMaskBrushActive) ||
          (localBrushSession?.photo === photo &&
            (localBrushSession.panel === openDrawer ||
             (localBrushSession.panel === 'ideas' && !aiIdeasPanel.classList.contains('is-hidden'))) &&
            (localBrushSession.panel !== 'fx' || activeFxTab !== 'erase'))) {
        gestureMode = 'layer-mask';
        lastLayerMaskX = null;
        lastLayerMaskY = null;
        paintLayerMaskAt(ev.clientX, ev.clientY, true);
        return;
      }

      if (openDrawer === 'fx' && activeFxTab === 'erase' && eraseBrushActive) {
        gestureMode = 'erase';
        activeErasePoints = [];
        paintEraseOverlayAt(ev.clientX, ev.clientY, true);
        return;
      }

      if (openDrawer === 'sharp' && (brushMode === 'paint' || brushMode === 'erase')) {
        gestureMode = 'brush';
        lastBrushX = null;
        lastBrushY = null;
        paintBrushAt(ev.clientX, ev.clientY, true);
        return;
      }

      const curOffset = ensureCropOffsetForMode(photo, photo.cropMode);
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      dragStartOffX = curOffset.x;
      dragStartOffY = curOffset.y;

      // Toque corto = mostrar/ocultar opciones; mantener (160ms) = comparar;
      // arrastrar = encuadrar. Unificado para fotos con y sin zoom.
      gestureMode = 'pending';
      compareTimer = setTimeout(() => {
        compareTimer = null;
        if (gestureMode === 'pending' && activePointers.size === 1) {
          enterCompare();
        }
      }, 160);
    }
  });

  previewWrapper.addEventListener('pointermove', (ev) => {
    if (!activePointers.has(ev.pointerId)) return;
    activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const photo = photos[activeIndex];
    if (!photo) return;

    if (gestureMode === 'pinch' && activePointers.size >= 2) {
      const d = twoFingerDist();
      const nextZoom = Math.min(3.0, Math.max(1.0, pinchStartZoom * (d / pinchStartDist)));
      photo.zoom = Math.round(nextZoom * 50) / 50;
      updateHeaderControls();
      redrawPreview();
      return;
    }

    if (gestureMode === 'layer-mask' && activePointers.size === 1) {
      paintLayerMaskAt(ev.clientX, ev.clientY, false);
      return;
    }

    if (gestureMode === 'paint' && activePointers.size === 1) {
      paintStrokeAt(ev.clientX, ev.clientY, false);
      return;
    }

    if (gestureMode === 'erase' && activePointers.size === 1) {
      paintEraseOverlayAt(ev.clientX, ev.clientY, false);
      return;
    }

    if (gestureMode === 'brush' && activePointers.size === 1) {
      paintBrushAt(ev.clientX, ev.clientY, false);
      return;
    }

    if (activePointers.size === 1 && (gestureMode === 'pending' || gestureMode === 'pan')) {
      const canPan = lastTransform.canPanX || lastTransform.canPanY;
      if (!canPan) return;

      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      if (gestureMode === 'pending' && Math.hypot(dx, dy) > 6) {
        gestureMode = 'pan';
        if (compareTimer) {
          clearTimeout(compareTimer);
          compareTimer = null;
        }
        cropGrid.classList.remove('is-hidden');
        compareHint.classList.add('is-hidden');
      }

      if (gestureMode === 'pan') {
        const rect = previewCanvas.getBoundingClientRect();
        const spanX = Math.max(80, rect.width * 0.45);
        const spanY = Math.max(80, rect.height * 0.45);
        const curOffset = ensureCropOffsetForMode(photo, photo.cropMode);
        if (lastTransform.canPanX) {
          const nextX = dragStartOffX - (dx / spanX);
          curOffset.x = nextX < -1 ? -1 : (nextX > 1 ? 1 : nextX);
        }
        if (lastTransform.canPanY) {
          const nextY = dragStartOffY - (dy / spanY);
          curOffset.y = nextY < -1 ? -1 : (nextY > 1 ? 1 : nextY);
        }
        redrawPreview();
      }
    }
  });

  function handlePointerEnd(ev) {
    activePointers.delete(ev.pointerId);
    if (activePointers.size === 0) {
      if (compareTimer) {
        clearTimeout(compareTimer);
        compareTimer = null;
      }
      if (gestureMode === 'erase') {
        const photo = photos[activeIndex];
        const rect = previewCanvas.getBoundingClientRect();
        eraseOverlayCanvas.classList.add('is-hidden');
        eraseOverlayCanvas.width = 0;
        eraseOverlayCanvas.height = 0;
        lastEraseClientX = null;
        lastEraseClientY = null;
        const pts = activeErasePoints.slice();
        activeErasePoints = [];
        gestureMode = 'idle';
        if (photo && pts.length > 0 && rect.width > 0 && rect.height > 0) {
          const rNorm = Math.max(0.01, (eraseBrushSize / Math.min(rect.width, rect.height)) / Math.max(1.0, photo.zoom));
          if (!photo.eraseStrokes) photo.eraseStrokes = [];
          photo.eraseStrokes.push({ points: pts, radiusNorm: rNorm });
          rebuildErasedPreview(photo);
        }
        return;
      }
      if (gestureMode === 'layer-mask') {
        lastLayerMaskX = null;
        lastLayerMaskY = null;
        layerMaskTint = 0.0;
        updateHeaderControls();
        redrawPreview();
      }
      if (gestureMode === 'brush') {
        lastBrushX = null;
        lastBrushY = null;
        showMaskTint = 0.0;
        updateHeaderControls();
        redrawPreview();
      }
      if (gestureMode === 'paint') {
        finishPaintStroke();
        updateHeaderControls();
        redrawPreview();
      }
      if (gestureMode === 'pending' && !isComparing) {
        if (aiIdeasPanel && !aiIdeasPanel.classList.contains('is-hidden')) {
          hideAiIdeasPanel();
        }
        setToolsVisible(!toolsVisible);
      }
      gestureMode = 'idle';
      cropGrid.classList.add('is-hidden');
      exitCompare();
    } else if (activePointers.size === 1 && gestureMode === 'pinch') {
      gestureMode = 'idle';
    }
  }

  previewWrapper.addEventListener('pointerup', handlePointerEnd);
  previewWrapper.addEventListener('pointercancel', handlePointerEnd);
  previewWrapper.addEventListener('contextmenu', (e) => e.preventDefault());

  function resetSlider(slider) {
    if (slider.disabled) return;
    const photo = photos[activeIndex];
    if (slider === fxAmountSlider && activeFxTab === 'grain' && photo) {
      photo.fxGrain = -1;
      pushEditHistory(photo, true);
      updateHeaderControls();
      redrawPreview();
      return;
    }
    let value = slider.dataset.resetValue ?? slider.defaultValue;
    if (slider === editorialStrengthSlider) {
      value = photo?.editorialMode === NATURAL_WILDLIFE ? 72 : photo?.editorialMode === 4 ? 88 : 78;
    }
    const before = slider.value;
    slider.value = String(value);
    if (slider.value === before) return;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function isSliderCenter(slider, x) {
    const rect = slider.getBoundingClientRect();
    return rect.width > 0 && Math.abs(x - (rect.left + rect.width / 2)) <= rect.width * 0.25;
  }

  // Vertical swipes scroll the panel. Two taps on the central part of the track reset the value.
  for (const slider of document.querySelectorAll('input.bluedot-slider[type="range"]')) {
    let drag = null;
    let lastTap = null;
    slider.addEventListener('dblclick', (event) => {
      if (!isSliderCenter(slider, event.clientX)) return;
      event.preventDefault();
      resetSlider(slider);
    });
    slider.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary || slider.disabled) return;
      event.preventDefault();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, value: slider.value, axis: null,
        start: performance.now() };
      slider.setPointerCapture(event.pointerId);
    });
    slider.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      const dx = Math.abs(event.clientX - drag.x);
      const dy = Math.abs(event.clientY - drag.y);
      if (!drag.axis && Math.max(dx, dy) >= 8) drag.axis = dx > dy * 1.25 ? 'x' : 'y';
      if (drag.axis !== 'x') return;
      const rect = slider.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const min = Number(slider.min || 0);
      const max = Number(slider.max || 100);
      const step = Number(slider.step) || 1;
      const value = min + Math.round((max - min) * ratio / step) * step;
      slider.value = String(value);
      if (slider.value !== drag.value) {
        drag.value = slider.value;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    slider.addEventListener('input', (event) => {
      if (!drag || !event.isTrusted) return;
      slider.value = drag.value;
      event.stopImmediatePropagation();
    }, true);
    const finish = (event) => {
      if (drag?.id !== event.pointerId) return;
      const changed = drag.axis === 'x';
      const now = performance.now();
      const tapped = event.type === 'pointerup' && !drag.axis && now - drag.start < 320 &&
        Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8 &&
        isSliderCenter(slider, event.clientX);
      drag = null;
      if (changed) slider.dispatchEvent(new Event('change', { bubbles: true }));
      if (!tapped) {
        lastTap = null;
      } else if (lastTap && now - lastTap.time < 350 &&
          Math.hypot(lastTap.x - event.clientX, lastTap.y - event.clientY) < 26) {
        lastTap = null;
        resetSlider(slider);
      } else {
        lastTap = { time: now, x: event.clientX, y: event.clientY };
      }
    };
    slider.addEventListener('pointerup', finish);
    slider.addEventListener('pointercancel', finish);
    slider.addEventListener('lostpointercapture', finish);
  }

  // ---------- Full-Resolution Export & Web Share API ----------

  async function renderSocialPreviewToFile(photo, onProgress) {
    if (isComparing) exitCompare();
    // WebGL may discard its drawing buffer after presenting a frame. Redraw it
    // synchronously and copy it before the browser gets another paint turn.
    const transform = redrawPreview();
    const layered = window.BlueDotLayers && window.BlueDotLayers.hasActiveMultiLayers(photo);
    const source = layered ? layerCompositeCanvas : previewCanvas;
    if (!transform || !source || !source.width || !source.height) {
      throw new Error('La vista editada no está disponible para exportar. Vuelve a abrir la foto.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('No se pudo preparar la imagen para compartir.');
    ctx.drawImage(source, 0, 0);
    const blob = await window.BlueDotEngine.finalizeCanvasBlob(
      canvas,
      canvas.width,
      canvas.height,
      'social',
      0.95,
      {
        stampEnabled: photo.stampEnabled !== false,
        stampOpacity: 0.80,
        customLogoImg,
        frameEnabled: !!photo.frameEnabled,
        frameStyle: photo.frameStyle || 'ivory',
        frameTitle: (photo.frameTitle || '').trim(),
        exif: photo.exif || null,
        fileLastModified: (photo.file && photo.file.lastModified) || Date.now()
      },
      false
    );
    if (typeof onProgress === 'function') onProgress(100);
    const outName = buildOutputFilename(photo);
    const dim = window.BlueDotEngine.computeSocialDimensions(source.width, source.height, 'social');
    const file = new File([blob], outName, { type: blob.type || 'image/jpeg', lastModified: Date.now() });
    file._telemetry = `${((dim.width * dim.height) / 1000000).toFixed(1)} MP · ${dim.width}×${dim.height} · Redes HD`;
    return file;
  }

  async function renderPhotoToFile(photo, onProgress) {
    if (exportProfile === 'social' && photo === photos[activeIndex]) {
      return renderSocialPreviewToFile(photo, onProgress);
    }
    const isRawSrc = !!(window.BlueDotRaw && window.BlueDotRaw.isRawFile(photo.file));
    const useFullRaw = isRawSrc && exportProfile !== 'social';
    let loaded;
    if (useFullRaw) {
      exportStatus.textContent = 'Revelando RAW a resolución completa…';
      await new Promise((r) => requestAnimationFrame(() => r()));
      loaded = await window.BlueDotRaw.decodeRawFile(photo.file, { fullRes: true });
      photo.isRaw = true;
      photo.rawMode = loaded.rawMode;
      photo.exif = loaded.exif;
    } else {
      loaded = await loadPhotoImage(photo);
    }

    let fLoaded = null;
    let exportSourceImg = loaded.img;
    let erasedExportCanvas = null;
    let socialScaledCanvas = null;
    let forceScreenSharpen = false;
    try {
      const eng = ensureEngine();
      if (photo.eraseStrokes && photo.eraseStrokes.length > 0 && window.BlueDotInpaint) {
        exportStatus.textContent = 'Aplicando borrado de objetos…';
        await new Promise((r) => requestAnimationFrame(() => r()));
        erasedExportCanvas = window.BlueDotInpaint.applyEraseStrokes(loaded.img, photo.eraseStrokes, { inPlace: !!loaded.fullRes });
        exportSourceImg = erasedExportCanvas;
      }
      let natW = exportSourceImg.naturalWidth || exportSourceImg.width;
      let natH = exportSourceImg.naturalHeight || exportSourceImg.height;
      if (!photo.aiProfile) {
        photo.aiProfile = eng.analyzePhoto(exportSourceImg, photo.exif);
        photo.denoise = photo.aiProfile.autoDenoise || 0.0;
        photo.deblurStrength = photo.aiProfile.autoDeblur || 0.0;
      }
      if (photo.fusionFile && photo.fusionMode > 0 && photo.fusionAmount > 0.005) {
        fLoaded = await loadFusionImage(photo);
      }

      const cropOffset = ensureCropOffsetForMode(photo, photo.cropMode);
      let st = window.BlueDotEngine.computeTransformState(
        natW,
        natH,
        photo.cropMode,
        photo.zoom,
        photo.angle,
        cropOffset
      );
      let dim = window.BlueDotEngine.computeSocialDimensions(st.outW, st.outH, exportProfile);

      // Fast path for Redes HD: pre-scale large camera JPEGs before WebGL tiling
      // so mobile browsers never allocate a 168 MB 42.4 MP canvas unnecessarily.
      if (exportProfile === 'social' && dim.scaled && window.BlueDotEngine.resampleCanvasHighQuality) {
        const ratio = Math.min(dim.width / st.outW, dim.height / st.outH);
        if (ratio < 0.92) {
          const scaledW = Math.max(16, Math.round(natW * ratio));
          const scaledH = Math.max(16, Math.round(natH * ratio));
          socialScaledCanvas = window.BlueDotEngine.resampleCanvasHighQuality(exportSourceImg, scaledW, scaledH);
          if (socialScaledCanvas !== exportSourceImg) {
            exportSourceImg = socialScaledCanvas;
            natW = scaledW;
            natH = scaledH;
            st = window.BlueDotEngine.computeTransformState(
              natW,
              natH,
              photo.cropMode,
              photo.zoom,
              photo.angle,
              cropOffset
            );
            dim = window.BlueDotEngine.computeSocialDimensions(st.outW, st.outH, exportProfile);
            forceScreenSharpen = true;
          }
        }
      }

      const mp = ((dim.width * dim.height) / 1000000).toFixed(1);
      exportStatus.textContent = exportProfile === 'social'
        ? `Optimizando Redes HD (${dim.width}×${dim.height})…`
        : (exportProfile === 'png'
          ? `Generando Master PNG (${mp} MP · ${dim.width}×${dim.height})…`
          : `Renderizando Master JPEG 100% (${mp} MP · ${dim.width}×${dim.height})…`);

      const exportOpts = {
        quality: exportProfile === 'social' ? 0.95 : 1.0,
        exportProfile,
        forceScreenSharpen,
        onProgress,
        aiProfile: photo.aiProfile,
        sceneEdit: photo.sceneEdit,
        wildlifeSubject: photo.wildlifeSubject,
        eyeStrength: photo.eyeStrength,
        eyeRegions: photo.eyeRegions,
        useVisionMask: photo.useVisionMask,
        aiLightStrength: photo.aiLightStrength,
        aiDarkStrength: photo.aiDarkStrength,
        colorSat: photo.colorSat,
        exposure: photo.exposure,
        contrast: photo.contrast,
        shadowLift: photo.shadowLift,
        highlightRecover: photo.highlightRecover,
        warmth: photo.warmth,
        tint: photo.tint,
        satWarm: photo.satWarm,
        satCool: photo.satCool,
        toneBlack: photo.toneBlack,
        toneWhite: photo.toneWhite,
        toneGamma: photo.toneGamma,
        flipH: photo.flipH,
        subjectPop: photo.subjectPop || 0.0,
        skyDrama: photo.skyDrama || 0.0,
        foregroundAnchor: photo.foregroundAnchor || 0.0,
        ortonGlow: photo.ortonGlow || 0.0,
        radialLight: photo.radialLight || 0.0,
        fxGlow: photo.fxGlow || 0.0,
        fxMotionBlur: photo.fxMotionBlur || 0.0,
        fxMotionAngle: photo.fxMotionAngle || 0.0,
        fxHdr: photo.fxHdr || 0.0,
        fxFilm: photo.fxFilm || 0.0,
        fxGrain: typeof photo.fxGrain === 'number' ? photo.fxGrain : -1.0,
        fxDream: photo.fxDream || 0.0,
        fxGaussian: photo.fxGaussian || 0.0,
        fxDoubleExp: photo.fxDoubleExp || 0.0,
        editorialMode: photo.editorialMode,
        editorialStrength: photo.editorialStrength,
        cropMode: photo.cropMode,
        zoom: photo.zoom,
        angle: photo.angle,
        cropOffset,
        preset2Id: photo.preset2Id,
        intensity2: photo.intensity2,
        denoise: photo.denoise,
        sharpStrength: photo.sharpStrength,
        deblurStrength: photo.deblurStrength,
        hasPaintMask: photo.hasMask,
        sharpMaskCanvas: photo.hasMask ? photo.maskCanvas : null,
        fusionImg: fLoaded ? fLoaded.img : null,
        fusionMode: photo.fusionFile ? photo.fusionMode : 0,
        fusionAmount: photo.fusionFile ? photo.fusionAmount : 0.0,
        branding: {
          stampEnabled: photo.stampEnabled !== false,
          stampOpacity: 0.80,
          customLogoImg,
          frameEnabled: !!photo.frameEnabled,
          frameStyle: photo.frameStyle || 'ivory',
          frameTitle: (photo.frameTitle || '').trim(),
          exif: photo.exif || null,
          fileLastModified: (photo.file && photo.file.lastModified) || Date.now()
        }
      };
      const blob = window.BlueDotLayers
        ? await window.BlueDotLayers.compositeExport(eng, exportSourceImg, photo, exportOpts, (i, total, name) => {
            exportStatus.textContent = `Componiendo capa ${i}/${total}: ${name}…`;
            if (typeof onProgress === 'function') {
              onProgress(((i - 1) / Math.max(1, total)) * 100);
            }
          })
        : await eng.exportFullResolution(exportSourceImg, photo.presetId, photo.intensity, exportOpts);
      if (typeof onProgress === 'function') onProgress(100);
      const outName = buildOutputFilename(photo);
      const mimeType = blob.type || (exportProfile === 'png' ? 'image/png' : 'image/jpeg');
      const mb = (blob.size / (1024 * 1024)).toFixed(1);
      const file = new File([blob], outName, { type: mimeType, lastModified: Date.now() });
      file._telemetry = `${mp} MP · ${dim.width}×${dim.height} · ${mb} MB`;
      return file;
    } finally {
      if (socialScaledCanvas) {
        socialScaledCanvas.width = 0;
        socialScaledCanvas.height = 0;
      }
      if (erasedExportCanvas && erasedExportCanvas !== loaded.img) {
        erasedExportCanvas.width = 0;
        erasedExportCanvas.height = 0;
      }
      loaded.revoke();
      if (fLoaded) fLoaded.revoke();
    }
  }

  function canShareFiles(files) {
    try { return typeof navigator.share === 'function' && !!navigator.canShare?.({ files }); }
    catch (_) { return false; }
  }

  function showReadySheet(files, opts) {
    pendingShareFiles = files;
    const isVideo = opts && opts.isVideo;
    const firstTel = files && files[0] && files[0]._telemetry;
    if (isVideo) {
      const canShare = canShareFiles(files);
      readyShareBtn.classList.toggle('is-hidden', !canShare);
      readyTitle.textContent = 'Vídeo listo';
      const action = canShare ? 'Toca para compartir o guardar.'
        : 'Guárdalo y compártelo desde tu galería.';
      readySub.textContent = firstTel ? `${firstTel} · ${action}` : action;
      readyDownloadBtn.textContent = 'Guardar vídeo';
    } else {
      readyShareBtn.classList.remove('is-hidden');
      const labelQuality = exportProfile === 'png'
        ? 'Master PNG sin pérdida'
        : (exportProfile === 'original' ? 'JPEG original' : 'Redes HD');
      readyTitle.textContent = files.length > 1
        ? `${files.length} fotos listas en ${labelQuality}`
        : `Foto lista en ${labelQuality}`;
      readySub.textContent = firstTel
        ? `${firstTel} · Toca para abrir Instagram o guardar.`
        : 'Toca para abrir Instagram, WhatsApp o guardar en tu galería.';
      readyDownloadBtn.textContent = exportProfile === 'png' ? 'Guardar archivo PNG' : 'Guardar archivo JPEG';
    }
    readySheet.classList.remove('is-hidden');
  }

  function hideReadySheet() {
    readySheet.classList.add('is-hidden');
    pendingShareFiles = null;
  }

  async function shareOrDownloadFiles(files, fromFreshGesture, opts) {
    const isVideo = opts && opts.isVideo;
    const firstTel = files && files[0] && files[0]._telemetry;
    const canWebShare = canShareFiles(files);

    if (isVideo && (!fromFreshGesture || !canWebShare)) {
      showReadySheet(files, opts);
      return;
    }

    if (canWebShare) {
      try {
        await navigator.share({
          files,
          title: 'BlueDot'
        });
        hideReadySheet();
        if (firstTel) showToast(`Listo: ${firstTel}`, 3200);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') {
          if (!isVideo) hideReadySheet();
          return;
        }
        if (err && err.name === 'NotAllowedError' && !fromFreshGesture) {
          showReadySheet(files, opts);
          return;
        }
        if (isVideo) {
          showToast('No se pudo abrir Compartir. Puedes guardar el vídeo desde aquí.');
          return;
        }
      }
    }

    for (let i = 0; i < files.length; i++) {
      triggerDownload(files[i]);
      if (files.length > 1 && i < files.length - 1) {
        await new Promise((r) => setTimeout(r, 320));
      }
    }
    hideReadySheet();
    if (isVideo) {
      showToast(firstTel ? `Vídeo guardado: ${firstTel}` : 'Vídeo guardado correctamente', 3400);
    } else {
      showToast(
        files.length > 1
          ? `${files.length} fotos guardadas (${exportProfile === 'png' ? 'Master PNG' : (exportProfile === 'original' ? 'JPEG original' : 'Redes HD')})`
          : (firstTel ? `Guardada: ${firstTel}` : 'Foto guardada correctamente'),
        3400
      );
    }
  }

  async function exportCurrentPhoto() {
    const photo = photos[activeIndex];
    if (!photo) return;
    const copiedCaption = copyCaptionIfEnabled(photo);
    setBusy(true, exportProfile === 'social' ? 'Preparando Redes HD (máxima calidad)…' : 'Exportando máxima resolución…', true);
    await new Promise((r) => requestAnimationFrame(() => r()));

    try {
      const file = await renderPhotoToFile(photo, (pct) => setExportProgress(pct));
      setBusy(false);
      await shareOrDownloadFiles([file], false);
      if (copiedCaption) {
        showToast('Caption copiado para Instagram', 2800);
      }
    } catch (err) {
      setBusy(false);
      showToast(err.message || 'Error al exportar la foto');
    }
  }

  async function exportAllPhotos() {
    if (!photos.length) return;
    const copiedCaption = copyCaptionIfEnabled(photos[activeIndex] || photos[0]);
    setBusy(true, `Procesando 1 de ${photos.length}…`, true);
    await new Promise((r) => requestAnimationFrame(() => r()));

    const exportedFiles = [];
    try {
      for (let i = 0; i < photos.length; i++) {
        exportStatus.textContent = `Procesando foto ${i + 1} de ${photos.length}…`;
        await new Promise((r) => requestAnimationFrame(() => r()));
        const file = await renderPhotoToFile(photos[i], (pct) => {
          const totalPct = ((i + (pct / 100)) / photos.length) * 100;
          setExportProgress(totalPct);
        });
        exportedFiles.push(file);
      }
      setBusy(false);
      await shareOrDownloadFiles(exportedFiles, false);
      if (copiedCaption) {
        showToast('Caption copiado para Instagram', 2800);
      }
    } catch (err) {
      setBusy(false);
      showToast(err.message || 'Error al exportar el lote');
    }
  }

  // ---------- Historial de edición (flechas: deshacer / volver al principio) ----------

  const EDIT_HISTORY_KEYS = [
    'presetId', 'intensity', 'preset2Id', 'intensity2',
    'aiLightStrength', 'aiDarkStrength', 'colorSat', 'sceneEdit', 'sceneMode', 'wildlifeSubject',
    'subjectPop', 'skyDrama', 'foregroundAnchor', 'ortonGlow', 'radialLight',
    'exposure', 'contrast', 'shadowLift', 'highlightRecover',
    'warmth', 'tint', 'satWarm', 'satCool',
    'toneBlack', 'toneWhite', 'toneGamma', 'flipH',
    'fxGlow', 'fxMotionBlur', 'fxMotionAngle', 'fxHdr', 'fxFilm', 'fxGrain', 'fxDream', 'fxGaussian', 'fxDoubleExp',
    'editorialMode', 'editorialStrength', 'useVisionMask', 'eyeStrength', 'eyeRegions',
    'cropMode', 'zoom', 'angle',
    'sharpStrength', 'deblurStrength', 'denoise',
    'fusionMode', 'fusionAmount', 'fusionSourceId', 'fusionLabel',
    'frameEnabled', 'frameStyle', 'frameTitle', 'stampEnabled'
  ];

  const editHistory = new Map(); // photo.id -> { stack: [snapshots previos], lastSnap, lastFp, lastChangeAt }
  let applyingHistory = false;

  function snapshotEditState(photo) {
    const snap = {};
    EDIT_HISTORY_KEYS.forEach((k) => { snap[k] = photo[k]; });
    snap.cropOffsets = Object.assign({}, photo.cropOffsets || {});
    snap.eraseStrokes = (photo.eraseStrokes || []).slice();
    snap.hasMask = !!photo.hasMask;
    snap.fusionFile = photo.fusionFile || null;
    snap.fusionDecodedBlob = photo.fusionDecodedBlob || null;
    return snap;
  }

  function historyFingerprint(snap) {
    const { fusionFile, fusionDecodedBlob, ...state } = snap;
    return JSON.stringify(state);
  }

  function resetEditHistoryFor(photo) {
    if (!photo) return;
    const snap = snapshotEditState(photo);
    editHistory.set(photo.id, {
      stack: [],
      redoStack: [],
      lastSnap: snap,
      lastFp: historyFingerprint(snap),
      lastChangeAt: 0
    });
    updateStageArrows();
  }

  function pushEditHistory(photo, forceStep = false) {
    if (!photo || applyingHistory) return;
    const meta = editHistory.get(photo.id);
    if (!meta) return;
    const snap = snapshotEditState(photo);
    const fp = historyFingerprint(snap);
    if (fp === meta.lastFp) return;
    const now = Date.now();
    if (forceStep || now - meta.lastChangeAt > 700) {
      // Nueva edición: conserva el estado anterior en la pila y
      // anula la rama de rehacer (una edición nueva corta el redo).
      meta.stack.push(meta.lastSnap);
      if (meta.stack.length > 40) meta.stack.shift();
      if (meta.redoStack) meta.redoStack.length = 0;
    }
    meta.lastSnap = snap;
    meta.lastFp = fp;
    meta.lastChangeAt = now;
    updateStageArrows();
  }

  function applyEditSnapshot(photo, snap) {
    if (!photo || !snap) return;
    EDIT_HISTORY_KEYS.forEach((k) => {
      if (snap[k] !== undefined) photo[k] = snap[k];
    });
    photo.cropOffsets = Object.assign({}, snap.cropOffsets || {});
    const strokesChanged = JSON.stringify(photo.eraseStrokes || []) !== JSON.stringify(snap.eraseStrokes || []);
    photo.eraseStrokes = (snap.eraseStrokes || []).slice();
    if (photo.hasMask !== !!snap.hasMask) {
      if (snap.hasMask) {
        photo.hasMask = true;
        ensureMaskCanvas(photo);
      } else {
        photo.hasMask = false;
        if (photo.maskCanvas) {
          photo.maskCanvas.width = 0;
          photo.maskCanvas.height = 0;
          photo.maskCanvas = null;
        }
        if (engine) engine.uploadSharpMask(null, true);
      }
    }
    if (photo.fusionFile !== snap.fusionFile) {
      photo.fusionFile = snap.fusionFile;
      photo.fusionDecodedBlob = snap.fusionDecodedBlob;
      if (engine) engine.setFusionSource(null);
      if (snap.fusionFile) {
        const source = { fusionFile: snap.fusionFile, fusionDecodedBlob: snap.fusionDecodedBlob };
        loadFusionImage(source).then((loaded) => {
          if (!loaded) return;
          try {
            if (photos[activeIndex] === photo && photo.fusionFile === snap.fusionFile) {
              engine.setFusionSource(loaded.img);
              photo.fusionDecodedBlob = source.fusionDecodedBlob;
              redrawPreview();
            }
          } finally {
            loaded.revoke();
          }
        }).catch((err) => showToast(err.message));
      }
    }
    if (strokesChanged) {
      rebuildErasedPreview(photo);
    }
  }

  function undoLastEdit() {
    const photo = photos[activeIndex];
    const meta = photo && editHistory.get(photo.id);
    if (!photo || !meta || !meta.stack.length) {
      showToast('Nada que deshacer');
      return;
    }
    if (!meta.redoStack) meta.redoStack = [];
    const leaving = meta.lastSnap;
    const target = meta.stack.pop();
    applyingHistory = true;
    try {
      applyEditSnapshot(photo, target);
    } finally {
      applyingHistory = false;
    }
    meta.redoStack.push(leaving);
    meta.lastSnap = snapshotEditState(photo);
    meta.lastFp = historyFingerprint(meta.lastSnap);
    meta.lastChangeAt = 0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
    updateStageArrows();
    showToast('Edición deshecha', 1600);
  }

  function redoNextEdit() {
    const photo = photos[activeIndex];
    const meta = photo && editHistory.get(photo.id);
    if (!photo || !meta || !meta.redoStack || !meta.redoStack.length) {
      showToast('Nada que rehacer');
      return;
    }
    const leaving = meta.lastSnap;
    const target = meta.redoStack.pop();
    applyingHistory = true;
    try {
      applyEditSnapshot(photo, target);
    } finally {
      applyingHistory = false;
    }
    meta.stack.push(leaving);
    meta.lastSnap = snapshotEditState(photo);
    meta.lastFp = historyFingerprint(meta.lastSnap);
    meta.lastChangeAt = 0;
    updateHeaderControls();
    redrawPreview();
    refreshSwatchesForActivePhoto();
    updateStageArrows();
    showToast('Edición rehecha', 1600);
  }

  function updateStageArrows() {
    const photo = photos[activeIndex];
    const meta = photo && editHistory.get(photo.id);
    if (undoEditBtn) {
      undoEditBtn.classList.toggle('is-disabled', !meta || !meta.stack.length);
    }
    if (redoEditBtn) {
      redoEditBtn.classList.toggle('is-disabled', !meta || !(meta.redoStack && meta.redoStack.length));
    }
  }

  function resetCurrentPhotoAdjustments() {
    const photo = photos[activeIndex];
    if (!photo) return;
    finishLocalBrush();
    // Reset = foto intacta: sin estilo (NATURAL), sin IA, nada seleccionado.
    photo.sceneEdit = null;
    photo.sceneMode = null;
    photo.wildlifeSubject = null;
    photo.eyeStrength = 0;
    photo.eyeRegions = null;
    photo.useVisionMask = false;
    photo.presetId = DEFAULT_PRESET_ID;
    photo.intensity = 0.0;
    photo.preset2Id = null;
    photo.intensity2 = 0.35;
    photo.aiLightStrength = 0.0;
    photo.aiDarkStrength = 0.0;
    photo.colorSat = 1.0;
    photo.subjectPop = 0.0;
    photo.skyDrama = 0.0;
    photo.foregroundAnchor = 0.0;
    photo.ortonGlow = 0.0;
    photo.radialLight = 0.0;
    photo.exposure = 0.0;
    photo.contrast = 1.0;
    photo.shadowLift = 0.0;
    photo.highlightRecover = 0.0;
    photo.warmth = 0.0;
    photo.tint = 0.0;
    photo.satWarm = 1.0;
    photo.satCool = 1.0;
    photo.toneBlack = 0.0;
    photo.toneWhite = 1.0;
    photo.toneGamma = 1.0;
    photo.flipH = false;
    photo.fxGlow = 0.0;
    photo.fxMotionBlur = 0.0;
    photo.fxMotionAngle = 0.0;
    photo.fxHdr = 0.0;
    photo.fxFilm = 0.0;
    photo.fxGrain = -1.0;
    photo.fxDream = 0.0;
    photo.fxGaussian = 0.0;
    photo.fxDoubleExp = 0.0;
    photo.editorialMode = 0;
    photo.editorialStrength = 0;
    photo.cropMode = 'original';
    photo.zoom = 1.0;
    photo.angle = 0.0;
    photo.cropOffsets = {};
    photo.sharpStrength = 0.0;
    photo.deblurStrength = (photo.aiProfile && photo.aiProfile.autoDeblur) || 0.0;
    photo.denoise = (photo.aiProfile && photo.aiProfile.autoDenoise) || 0.0;
    photo.hasMask = false;
    if (photo.maskCanvas) {
      photo.maskCanvas.width = 0;
      photo.maskCanvas.height = 0;
      photo.maskCanvas = null;
    }
    const hadErase = photo.eraseStrokes && photo.eraseStrokes.length > 0;
    photo.eraseStrokes = [];
    if (photo.fusionFile) {
      photo.fusionFile = null;
      photo.fusionDecodedBlob = null;
      photo.fusionSourceId = null;
      photo.fusionLabel = '';
      if (engine) engine.setFusionSource(null);
    }
    if (photo.layers && photo.layers.length) {
      for (let j = 0; j < photo.layers.length; j++) {
        const l = photo.layers[j];
        if (l.maskCanvas) {
          l.maskCanvas.width = 0;
          l.maskCanvas.height = 0;
          l.maskCanvas = null;
        }
        l.imageEl = null;
        if (typeof l.imageRevoke === 'function') {
          try { l.imageRevoke(); } catch (_) {}
          l.imageRevoke = null;
        }
      }
      photo.layers = null;
      if (window.BlueDotLayers) {
        window.BlueDotLayers.ensurePhotoLayers(photo);
      }
    }
    if (engine) engine.uploadSharpMask(null, true);
    updateHeaderControls();
    if (hadErase) {
      rebuildErasedPreview(photo);
    } else {
      redrawPreview();
      refreshSwatchesForActivePhoto();
    }
    resetEditHistoryFor(photo); // el reset es la nueva línea base (el principio)
    showToast('Ajustes de la foto restaurados', 2000);
  }

  // ---------- Event Bindings ----------

  function protectEditorFromBack() {
    if (!history.state?.blueDotEditor) {
      history.pushState({ ...history.state, blueDotEditor: true }, '');
    }
  }

  window.addEventListener('popstate', () => {
    if (!welcomeScreen.classList.contains('is-hidden')) return;
    protectEditorFromBack();
    const videoClose = document.querySelector('#video-editor-screen:not(.is-hidden) [data-video-panel]:not(.is-hidden) [data-video-close]');
    if (pendingShareFiles) hideReadySheet();
    else if (!editorScreen.classList.contains('is-hidden') && aiIdeasPanel && !aiIdeasPanel.classList.contains('is-hidden')) {
      hideAiIdeasPanel();
    } else if (!editorScreen.classList.contains('is-hidden') && openDrawer) {
      setDrawer(null);
    } else if (videoClose) {
      videoClose.click();
    } else {
      showToast('Usa el botón Inicio para salir del editor.');
    }
  });

  choosePhotosBtn.addEventListener('click', () => fileInput.click());
  if (photoHomeBtn) {
    photoHomeBtn.addEventListener('click', () => {
      finishLocalBrush();
      if (openDrawer) setDrawer(null);
      hideAiIdeasPanel();
      editorScreen.classList.add('is-hidden');
      welcomeScreen.classList.remove('is-hidden');
      if (engine && typeof engine.releasePreviewResources === 'function') {
        engine.releasePreviewResources();
      }
    });
  }
  addPhotosBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => handleFilesSelected(e.target.files));

  aiDrawerBtn.addEventListener('click', () => {
    // El recuadro IA abre las ideas directo (un toque menos);
    // los ajustes manuales de IA viven en el botón "Ajustes IA %" del panel.
    if (openDrawer) setDrawer(null);
    const photo = photos[activeIndex];
    requestScene(photo);
    showAiIdeasPanel(photo);
  });
  if (manualModeBtn) {
    manualModeBtn.addEventListener('click', () => {
      const manualOpen = editorScreen.classList.toggle('is-manual-open');
      manualModeBtn.setAttribute('aria-expanded', manualOpen ? 'true' : 'false');
      aiDrawerBtn.classList.toggle('is-active', !manualOpen);
      if (!manualOpen && openDrawer && openDrawer !== 'ai') setDrawer(null);
      if (manualOpen) hideAiIdeasPanel();
    });
  }
  fxDrawerBtn.addEventListener('click', () => setDrawer('fx'));
  cropDrawerBtn.addEventListener('click', () => setDrawer('crop'));
  sharpDrawerBtn.addEventListener('click', () => setDrawer('sharp'));
  blendDrawerBtn.addEventListener('click', () => setDrawer('blend'));
  if (styleDrawerBtn) styleDrawerBtn.addEventListener('click', () => setDrawer('style'));
  document.querySelectorAll('#editor-screen .tool-drawer .drawer-close').forEach((btn) => {
    btn.addEventListener('click', () => setDrawer(openDrawer));
  });

  // ---------- Swipe horizontal de la tira de estilos ----------
  // Táctil: scroll nativo con touch-action: pan-x (con inercia).
  // Ratón: arrastrar para desplazar; un arrastre no selecciona la tarjeta.
  if (filmStrip) {
    let stripDrag = null;
    let stripSuppressClick = false;

    filmStrip.addEventListener('pointerdown', (ev) => {
      if (ev.button !== undefined && ev.button !== 0) return;
      if (ev.pointerType === 'touch') return; // el navegador hace el pan nativo
      stripDrag = { id: ev.pointerId, x: ev.clientX, scroll: filmStrip.scrollLeft, moved: false };
    });

    document.addEventListener('pointermove', (ev) => {
      if (!stripDrag || ev.pointerId !== stripDrag.id) return;
      const dx = ev.clientX - stripDrag.x;
      if (Math.abs(dx) > 6) stripDrag.moved = true;
      if (stripDrag.moved) {
        filmStrip.scrollLeft = stripDrag.scroll - dx;
      }
    });

    const endStripDrag = (ev) => {
      if (!stripDrag || (ev && ev.pointerId !== stripDrag.id)) return;
      if (stripDrag.moved) {
        stripSuppressClick = true;
        setTimeout(() => { stripSuppressClick = false; }, 180);
      }
      stripDrag = null;
    };
    document.addEventListener('pointerup', endStripDrag);
    document.addEventListener('pointercancel', () => { stripDrag = null; });

    filmStrip.addEventListener('click', (ev) => {
      if (stripSuppressClick) {
        ev.stopPropagation();
        ev.preventDefault();
      }
    }, true);
  }
  if (styleNoneBtn) {
    styleNoneBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      photo.intensity = 0.0;
      updateHeaderControls();
      redrawPreview();
      showToast('Estilo quitado — foto natural');
    });
  }

  applyAllBtn.addEventListener('click', applyToAllPhotos);
  if (photoResetBtn) photoResetBtn.addEventListener('click', resetCurrentPhotoAdjustments);
  if (undoEditBtn) undoEditBtn.addEventListener('click', undoLastEdit);
  if (redoEditBtn) redoEditBtn.addEventListener('click', redoNextEdit);
  shareBtn.addEventListener('click', exportCurrentPhoto);
  shareAllBtn.addEventListener('click', exportAllPhotos);

  // AI & Color drawer controls
  // IA Auto: aplica la receta y abre el panel de opciones IA
  // (ideas opcionales para comparar con un click).
  aiAutoBtn.addEventListener('click', () => {
    if (openDrawer) setDrawer(null);
    requestScene(photos[activeIndex]);
    applySmartAutoRecipe();
  });
  aiLightBtn.addEventListener('click', toggleAILight);
  aiDarkBtn.addEventListener('click', toggleAIDark);
  aiOffBtn.addEventListener('click', turnAIOff);
  bwToggleBtn.addEventListener('click', toggleBW);

  subjectPopSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.subjectPop = (parseInt(subjectPopSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  skyDramaSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    const v = (parseInt(skyDramaSlider.value, 10) || 0) / 100.0;
    photo.skyDrama = v;
    photo.foregroundAnchor = Math.min(1.0, v * 0.72);
    updateHeaderControls();
    redrawPreview();
  });

  ortonGlowSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.ortonGlow = (parseInt(ortonGlowSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  aiLightSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.aiLightStrength = (parseInt(aiLightSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });
  aiLightSlider.addEventListener('change', refreshSwatchesForActivePhoto);

  aiDarkSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.aiDarkStrength = (parseInt(aiDarkSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });
  aiDarkSlider.addEventListener('change', refreshSwatchesForActivePhoto);

  colorSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.colorSat = (parseInt(colorSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });
  colorSlider.addEventListener('change', refreshSwatchesForActivePhoto);

  // Creative FX & Object Removal drawer controls
  fxModeStrip.addEventListener('click', (e) => {
    const chip = e.target.closest('.fx-chip');
    if (!chip) return;
    const next = chip.dataset.fx || 'glow';
    if (activeFxTab !== next) {
      eraseBrushActive = false;
      if (localBrushSession?.panel === 'fx') finishLocalBrush();
    }
    activeFxTab = next;
    updateHeaderControls();
    redrawPreview();
  });

  fxAiBtn.addEventListener('click', applyNextAiCreativeIdea);

  fxAmountSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    const meta = FX_MODES[activeFxTab];
    if (!photo || !meta) return;
    photo[meta.key] = (parseInt(fxAmountSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  fxAngleSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    const deg = parseInt(fxAngleSlider.value, 10) || 0;
    photo.fxMotionAngle = (deg * Math.PI) / 180.0;
    updateHeaderControls();
    redrawPreview();
  });

  fxDoubleFusionBtn.addEventListener('click', () => fusionFileInput.click());

  fxResetBtn.addEventListener('click', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.fxGlow = 0.0;
    photo.fxMotionBlur = 0.0;
    photo.fxMotionAngle = 0.0;
    photo.fxHdr = 0.0;
    photo.fxFilm = 0.0;
    photo.fxGrain = -1.0;
    photo.fxDream = 0.0;
    photo.fxGaussian = 0.0;
    photo.fxDoubleExp = 0.0;
    photo.ortonGlow = 0.0;
    updateHeaderControls();
    redrawPreview();
    showToast('Efectos creativos reiniciados');
  });

  erasePaintBtn.addEventListener('click', () => {
    finishLocalBrush();
    eraseBrushActive = !eraseBrushActive;
    updateHeaderControls();
  });

  eraseUndoBtn.addEventListener('click', () => {
    const photo = photos[activeIndex];
    if (!photo || !photo.eraseStrokes || !photo.eraseStrokes.length) return;
    photo.eraseStrokes.pop();
    rebuildErasedPreview(photo);
  });

  eraseClearBtn.addEventListener('click', () => {
    const photo = photos[activeIndex];
    if (!photo || !photo.eraseStrokes || !photo.eraseStrokes.length) return;
    photo.eraseStrokes = [];
    rebuildErasedPreview(photo);
  });

  eraseSizeSlider.addEventListener('input', () => {
    eraseBrushSize = parseInt(eraseSizeSlider.value, 10) || 35;
    eraseSizeVal.textContent = String(eraseBrushSize);
  });

  // Fusion drawer controls
  fusionAddBtn.addEventListener('click', () => fusionFileInput.click());
  fusionFileInput.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    const request = editorialFusionPhoto;
    const editorial = editorialFusionPhoto && editorialFusionPhoto === photos[activeIndex];
    editorialFusionPhoto = null;
    if (f && (!request || editorial)) {
      applyFusionFile(f, `custom:${f.name}:${f.lastModified}:${f.size}`, f.name.slice(0, 12), null, editorial);
    }
    fusionFileInput.value = '';
  });
  fusionFileInput.addEventListener('cancel', () => { editorialFusionPhoto = null; });
  fusionClearBtn.addEventListener('click', clearFusion);

  function setFusionMode(m) {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.fusionMode = m;
    updateHeaderControls();
    redrawPreview();
  }
  fusionModeSharp.addEventListener('click', () => setFusionMode(1));
  fusionModeScreen.addEventListener('click', () => setFusionMode(2));
  fusionModeMix.addEventListener('click', () => setFusionMode(3));
  fusionModeDark.addEventListener('click', () => setFusionMode(4));

  fusionSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.fusionAmount = (parseInt(fusionSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  function setExportProfile(profile) {
    exportProfile = (profile === 'original' || profile === 'png') ? profile : 'social';
    updateHeaderControls();
    const msgs = {
      social: 'Redes HD: resolución y nitidez óptimas para IG/WhatsApp',
      original: 'Resolución original: JPEG al 100%',
      png: 'Master PNG: resolución original sin pérdida'
    };
    showToast(msgs[exportProfile], 2600);
  }

  // Crop drawer controls
  ratioOrigBtn.addEventListener('click', () => setCropRatio('original'));
  ratio45Btn.addEventListener('click', () => setCropRatio('4:5'));
  ratio54Btn.addEventListener('click', () => setCropRatio('5:4'));
  ratio916Btn.addEventListener('click', () => setCropRatio('9:16'));
  cropResetBtn.addEventListener('click', resetCropTransform);
  exportSocialBtn.addEventListener('click', () => setExportProfile('social'));
  exportOrigBtn.addEventListener('click', () => setExportProfile('original'));
  exportPngBtn.addEventListener('click', () => setExportProfile('png'));

  zoomSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.zoom = parseFloat(zoomSlider.value) || 1.0;
    cropGrid.classList.remove('is-hidden');
    updateHeaderControls();
    redrawPreview();
  });
  zoomSlider.addEventListener('change', () => cropGrid.classList.add('is-hidden'));

  angleSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    let deg = parseFloat(angleSlider.value) || 0.0;
    if (Math.abs(deg) < 0.25) deg = 0.0;
    photo.angle = deg;
    cropGrid.classList.remove('is-hidden');
    updateHeaderControls();
    redrawPreview();
  });
  angleSlider.addEventListener('change', () => cropGrid.classList.add('is-hidden'));

  // Sharpness & Noise drawer controls
  brushPaintBtn.addEventListener('click', () => {
    finishLocalBrush();
    brushMode = brushMode === 'paint' ? null : 'paint';
    updateHeaderControls();
  });
  brushEraseBtn.addEventListener('click', () => {
    finishLocalBrush();
    brushMode = brushMode === 'erase' ? null : 'erase';
    updateHeaderControls();
  });
  brushAllBtn.addEventListener('click', paintFullMask);
  brushClearBtn.addEventListener('click', clearMask);

  sharpSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.sharpStrength = (parseInt(sharpSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  deblurSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.deblurStrength = (parseInt(deblurSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  denoiseSlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.denoise = (parseInt(denoiseSlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  // Blend drawer controls
  opacitySlider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.intensity = (parseInt(opacitySlider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  opacity2Slider.addEventListener('input', () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.intensity2 = (parseInt(opacity2Slider.value, 10) || 0) / 100.0;
    updateHeaderControls();
    redrawPreview();
  });

  // AI suggestion bar
  aiSugApply.addEventListener('click', () => applySuggestion());
  aiSugNext.addEventListener('click', nextSuggestion);
  aiSugClose.addEventListener('click', dismissSuggestion);

  readyShareBtn.addEventListener('click', () => {
    if (pendingShareFiles) {
      const isVid = pendingShareFiles.some((f) => f && f.type && f.type.indexOf('video/') === 0);
      shareOrDownloadFiles(pendingShareFiles, true, { isVideo: isVid });
    }
  });

  readyDownloadBtn.addEventListener('click', async () => {
    if (!pendingShareFiles) return;
    const files = pendingShareFiles;
    const isVid = files.some((f) => f && f.type && f.type.indexOf('video/') === 0);
    hideReadySheet();
    for (let i = 0; i < files.length; i++) {
      triggerDownload(files[i]);
      if (files.length > 1 && i < files.length - 1) {
        await new Promise((r) => setTimeout(r, 320));
      }
    }
    const isPng = files[0] && files[0].type === 'image/png';
    showToast(isVid ? 'Vídeo guardado' : (files.length > 1 ? `${files.length} fotos guardadas` : (isPng ? 'PNG guardado' : 'JPEG guardado')));
  });

  // Layers drawer ("Capas") controls
  if (layersDrawerBtn) {
    layersDrawerBtn.addEventListener('click', () => setDrawer('layers'));
  }

  if (layerAddAdjBtn) {
    layerAddAdjBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      window.BlueDotLayers.syncActiveLayerFromPhoto(photo);
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const newLayer = window.BlueDotLayers.createAdjustmentLayer(`Ajuste ${layers.length}`, photo, true);
      layers.push(newLayer);
      window.BlueDotLayers.loadLayerIntoPhoto(photo, layers.length - 1);
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerAddImgBtn && layerImageInput) {
    layerAddImgBtn.addEventListener('click', () => {
      layerImageInput.click();
    });

    layerImageInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      layerImageInput.value = '';
      const photo = photos[activeIndex];
      if (!file || !photo || !window.BlueDotLayers) return;

      setBusy(true, 'Cargando imagen de capa…');
      try {
        let decodedBlob = null;
        let loaded;
        if (window.BlueDotRaw && window.BlueDotRaw.isRawFile(file)) {
          const res = await window.BlueDotRaw.decodeRawFile(file);
          decodedBlob = res.blob;
          loaded = { img: res.img, revoke: res.revoke };
        } else {
          loaded = await loadImageFromBlobOrFile(file);
        }
        window.BlueDotLayers.syncActiveLayerFromPhoto(photo);
        const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
        const newLayer = window.BlueDotLayers.createImageLayer(`Imagen ${layers.length}`, file, decodedBlob, file.name);
        newLayer.imageEl = loaded.img;
        newLayer.imageRevoke = loaded.revoke;
        layers.push(newLayer);
        window.BlueDotLayers.loadLayerIntoPhoto(photo, layers.length - 1);
        updateHeaderControls();
        redrawPreview();
      } catch (err) {
        showToast((err && err.message) || 'No se pudo cargar la capa');
      } finally {
        setBusy(false);
      }
    });
  }

  if (layerAddPaintBtn) {
    layerAddPaintBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layer = createPaintLayerForPhoto(photo);
      if (layer) {
        paintBrushActive = true;
        layerMaskBrushActive = false;
        updateHeaderControls();
        showToast('Pinta con el dedo sobre la foto ✏️', 2200);
      }
    });
  }

  if (paintBrushBtn) {
    paintBrushBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      const layer = getActivePaintLayer(photo);
      if (!layer) {
        showToast('Crea una capa de pintura primero (+ Pintura)');
        return;
      }
      paintBrushActive = !paintBrushActive;
      if (paintBrushActive) layerMaskBrushActive = false;
      updateHeaderControls();
      showToast(paintBrushActive ? 'Pinta con el dedo sobre la foto ✏️' : 'Brocha desactivada');
    });
  }

  if (paintColorInput) {
    paintColorInput.addEventListener('input', () => {
      paintColor = paintColorInput.value || '#F7A263';
    });
  }

  if (paintSizeSlider && paintSizeVal) {
    paintSizeSlider.addEventListener('input', () => {
      paintSize = parseInt(paintSizeSlider.value, 10) || 14;
      paintSizeVal.textContent = String(paintSize);
    });
  }

  if (paintUndoBtn) {
    paintUndoBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      const layer = getActivePaintLayer(photo);
      if (!layer) return;
      if (layer.paintStrokes && layer.paintStrokes.length) {
        layer.paintStrokes.pop();
        replayPaintStrokes(layer);
        redrawPreview();
      } else {
        showToast('Nada que deshacer');
      }
    });
  }

  if (paintClearBtn) {
    paintClearBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      const layer = getActivePaintLayer(photo);
      if (!layer || !layer.imageEl) return;
      layer.paintStrokes = [];
      const ctx = layer.imageEl.getContext('2d');
      ctx.clearRect(0, 0, layer.imageEl.width, layer.imageEl.height);
      redrawPreview();
    });
  }

  if (layerDupBtn) {
    layerDupBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      window.BlueDotLayers.syncActiveLayerFromPhoto(photo);
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const cur = layers[photo.activeLayerIndex];
      if (!cur) return;
      const dup = window.BlueDotLayers.duplicateLayer(cur, `${cur.name} copia`);
      if (cur.isPaint && cur.imageEl) {
        const clone = document.createElement('canvas');
        clone.width = cur.imageEl.width;
        clone.height = cur.imageEl.height;
        clone.getContext('2d').drawImage(cur.imageEl, 0, 0);
        dup.isPaint = true;
        dup.imageEl = clone;
        dup.paintStrokes = (cur.paintStrokes || []).slice();
      } else if (cur.type === 'image' && cur.imageEl) {
        dup.imageEl = cur.imageEl;
      }
      layers.splice(photo.activeLayerIndex + 1, 0, dup);
      window.BlueDotLayers.loadLayerIntoPhoto(photo, photo.activeLayerIndex + 1);
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerUpBtn) {
    layerUpBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const idx = photo.activeLayerIndex;
      if (idx >= layers.length - 1) return;
      const tmp = layers[idx];
      layers[idx] = layers[idx + 1];
      layers[idx + 1] = tmp;
      photo.activeLayerIndex = idx + 1;
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerDownBtn) {
    layerDownBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const idx = photo.activeLayerIndex;
      if (idx <= 0) return;
      const tmp = layers[idx];
      layers[idx] = layers[idx - 1];
      layers[idx - 1] = tmp;
      photo.activeLayerIndex = idx - 1;
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerDelBtn) {
    layerDelBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      if (layers.length <= 1) return;
      const idx = photo.activeLayerIndex;
      const removed = layers.splice(idx, 1)[0];
      if (removed) {
        if (removed.maskCanvas) {
          removed.maskCanvas.width = 0;
          removed.maskCanvas.height = 0;
          removed.maskCanvas = null;
        }
        if (typeof removed.imageRevoke === 'function') {
          try { removed.imageRevoke(); } catch (_) {}
          removed.imageRevoke = null;
        }
        removed.imageEl = null;
      }
      const nextIdx = Math.max(0, Math.min(layers.length - 1, idx - 1));
      window.BlueDotLayers.loadLayerIntoPhoto(photo, nextIdx);
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerBlendBtn) {
    layerBlendBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const activeLayer = layers[photo.activeLayerIndex];
      if (!activeLayer) return;
      const modes = window.BlueDotLayers.LAYER_BLEND_MODES;
      const curIdx = modes.findIndex((m) => m.id === activeLayer.blendMode);
      const nextMode = modes[(curIdx + 1) % modes.length];
      activeLayer.blendMode = nextMode.id;
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerMaskPaintBtn) {
    layerMaskPaintBtn.addEventListener('click', () => {
      layerMaskBrushActive = !layerMaskBrushActive;
      if (layerMaskBrushActive) {
        paintBrushActive = false;
        showToast('Pinta sobre la foto para revelar esta capa', 2200);
      }
      updateHeaderControls();
    });
  }

  if (layerMaskClearBtn) {
    layerMaskClearBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const activeLayer = layers[photo.activeLayerIndex];
      if (!activeLayer) return;
      if (activeLayer.maskCanvas) {
        activeLayer.maskCanvas.getContext('2d').clearRect(0, 0, 512, 512);
      }
      activeLayer.hasMask = false;
      updateHeaderControls();
      redrawPreview();
    });
  }

  if (layerOpacitySlider) {
    layerOpacitySlider.addEventListener('input', () => {
      const photo = photos[activeIndex];
      if (!photo || !window.BlueDotLayers) return;
      const layers = window.BlueDotLayers.ensurePhotoLayers(photo);
      const activeLayer = layers[photo.activeLayerIndex];
      if (!activeLayer) return;
      activeLayer.opacity = (parseInt(layerOpacitySlider.value, 10) || 0) / 100.0;
      updateHeaderControls();
      redrawPreview();
    });
  }

  window.addEventListener('resize', () => {
    syncEditorialStage();
    syncLayerCompositeBounds();
  });

  // ---------- 1. Custom Transparent PNG Logo (localStorage) ----------

  function setCustomLogoFromDataUrl(dataUrl) {
    customLogoDataUrl = dataUrl || '';
    if (!customLogoDataUrl) {
      customLogoImg = null;
      syncEditorialStage();
      updateHeaderControls();
      return;
    }
    const img = new Image();
    img.onload = () => {
      customLogoImg = img;
      syncEditorialStage();
      updateHeaderControls();
    };
    img.onerror = () => {
      customLogoImg = null;
      customLogoDataUrl = '';
    };
    img.src = customLogoDataUrl;
  }

  function loadStoredCustomLogo() {
    try {
      const saved = localStorage.getItem(CUSTOM_LOGO_STORAGE_KEY);
      if (saved) setCustomLogoFromDataUrl(saved);
    } catch (_) {}
  }

  function toggleEditorialFrame() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.frameEnabled = !photo.frameEnabled;
    updateHeaderControls();
    syncEditorialStage();
  }

  function toggleBlueDotStamp() {
    const photo = photos[activeIndex];
    if (!photo) return;
    photo.stampEnabled = photo.stampEnabled === false ? true : false;
    updateHeaderControls();
    syncEditorialStage();
  }

  if (frameToggleBtn) frameToggleBtn.addEventListener('click', toggleEditorialFrame);
  if (quickFrameBtn) quickFrameBtn.addEventListener('click', () => setDrawer('frame'));
  if (stampToggleBtn) stampToggleBtn.addEventListener('click', toggleBlueDotStamp);

  if (frameIvoryBtn) {
    frameIvoryBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      photo.frameStyle = 'ivory';
      photo.frameEnabled = true;
      updateHeaderControls();
      syncEditorialStage();
    });
  }

  if (frameGraphiteBtn) {
    frameGraphiteBtn.addEventListener('click', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      photo.frameStyle = 'graphite';
      photo.frameEnabled = true;
      updateHeaderControls();
      syncEditorialStage();
    });
  }

  if (frameTitleInput) {
    frameTitleInput.addEventListener('input', () => {
      const photo = photos[activeIndex];
      if (!photo) return;
      photo.frameTitle = frameTitleInput.value;
      if (photo.frameEnabled) syncEditorialStage();
    });
  }

  if (stampLogoBtn && customLogoInput) {
    stampLogoBtn.addEventListener('click', () => customLogoInput.click());
    customLogoInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      customLogoInput.value = '';
      if (!file) return;
      try {
        const loaded = await loadImageFromBlobOrFile(file);
        const natW = loaded.img.naturalWidth || loaded.img.width || 256;
        const natH = loaded.img.naturalHeight || loaded.img.height || 256;
        const scale = Math.min(1.0, 512 / Math.max(natW, natH));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(natW * scale));
        c.height = Math.max(1, Math.round(natH * scale));
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(loaded.img, 0, 0, c.width, c.height);
        const pngData = c.toDataURL('image/png');
        c.width = 0;
        c.height = 0;
        loaded.revoke();
        localStorage.setItem(CUSTOM_LOGO_STORAGE_KEY, pngData);
        setCustomLogoFromDataUrl(pngData);
        if (photos[activeIndex]) {
          photos[activeIndex].stampEnabled = true;
        }
        showToast('Logo PNG guardado para tus exportaciones', 2400);
      } catch (err) {
        showToast((err && err.message) || 'No se pudo cargar el logo PNG');
      }
    });
  }

  if (stampLogoResetBtn) {
    stampLogoResetBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(CUSTOM_LOGO_STORAGE_KEY);
      } catch (_) {}
      setCustomLogoFromDataUrl('');
      showToast('Emblema BlueDot restaurado');
    });
  }

  // ---------- 2. Optional Caption Generator & Clipboard Copy ----------

  const CAPTION_PHRASES = {
    nature: [
      'Silencio natural bajo la luz exacta del instante.',
      'Instante salvaje en calma — forma, detalle y horizonte.',
      'Respirar el paisaje antes de que cambie la luz.'
    ],
    minimal: [
      'Geometría y pausa entre líneas urbanas.',
      'Menos ruido visual, más intención en cada sombra.',
      'Paso fugaz detenido en tono neutro.'
    ],
    light: [
      'La atmósfera escribe la escena antes que el color.',
      'Luces bajas, textura suave y aire en calma.',
      'El instante exacto en que la luz toca la materia.'
    ],
    custom: []
  };

  function getActivePhraseText() {
    if (captionCategory === 'custom') {
      return captionCustomText;
    }
    const list = CAPTION_PHRASES[captionCategory] || CAPTION_PHRASES.nature;
    return list[captionPhraseIdx % list.length] || '';
  }

  function buildActiveCaptionText(photo) {
    const bodyText = (captionTextInput && captionTextInput.value ? captionTextInput.value : getActivePhraseText()).trim();
    if (!captionIncludeExif || !photo) return bodyText;
    const meta = window.BlueDotEngine && window.BlueDotEngine.formatExifMetadata
      ? window.BlueDotEngine.formatExifMetadata(photo.exif, photo.file && photo.file.lastModified)
      : null;
    const exifLine = meta && meta.fullCaptionExif ? meta.fullCaptionExif : '';
    if (!exifLine) return bodyText;
    return bodyText ? `${bodyText}\n${exifLine}` : exifLine;
  }

  function copyCaptionIfEnabled(photo) {
    if (!captionEnabled) return false;
    const text = buildActiveCaptionText(photo);
    if (!text) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(
        () => showToast('Caption copiado para Instagram', 2600),
        () => fallbackCopyText(text)
      );
      return true;
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) showToast('Caption copiado para Instagram', 2600);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function renderCaptionDrawerUI() {
    if (!captionDrawer) return;
    [capCatNature, capCatMinimal, capCatLight, capCatCustom].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle('is-active', btn.dataset.capCat === captionCategory);
    });
    if (captionExifBtn) {
      captionExifBtn.classList.toggle('is-active', !!captionIncludeExif);
    }

    if (captionPhrasesStrip) {
      captionPhrasesStrip.innerHTML = '';
      const list = CAPTION_PHRASES[captionCategory] || [];
      list.forEach((phrase, idx) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'blend-chip' + (idx === captionPhraseIdx ? ' is-active' : '');
        chip.textContent = phrase.length > 36 ? phrase.slice(0, 34) + '…' : phrase;
        chip.title = phrase;
        chip.addEventListener('click', () => {
          captionPhraseIdx = idx;
          if (captionTextInput) captionTextInput.value = phrase;
          renderCaptionDrawerUI();
        });
        captionPhrasesStrip.appendChild(chip);
      });
    }

    if (captionTextInput && document.activeElement !== captionTextInput) {
      captionTextInput.value = getActivePhraseText();
    }

    if (captionExifPreview) {
      const photo = photos[activeIndex];
      const meta = photo && window.BlueDotEngine && window.BlueDotEngine.formatExifMetadata
        ? window.BlueDotEngine.formatExifMetadata(photo.exif, photo.file && photo.file.lastModified)
        : null;
      const line = captionIncludeExif && meta && meta.fullCaptionExif ? meta.fullCaptionExif : '';
      captionExifPreview.textContent = line ? `EXIF incluido: ${line}` : '';
      captionExifPreview.classList.toggle('is-hidden', !line);
    }
  }

  function setCaptionCategory(cat) {
    captionCategory = cat || 'nature';
    captionPhraseIdx = 0;
    if (captionTextInput) {
      captionTextInput.value = getActivePhraseText();
      if (captionCategory === 'custom') {
        captionTextInput.focus();
      }
    }
    renderCaptionDrawerUI();
  }

  if (captionToggleBtn) {
    captionToggleBtn.addEventListener('click', () => {
      if (!captionEnabled) {
        captionEnabled = true;
        if (openDrawer !== 'caption') setDrawer('caption');
        else updateHeaderControls();
      } else {
        setDrawer('caption');
      }
    });
  }

  if (captionOffBtn) {
    captionOffBtn.addEventListener('click', () => {
      captionEnabled = false;
      if (openDrawer === 'caption') setDrawer('caption');
      else updateHeaderControls();
      showToast('Caption desactivado');
    });
  }

  [capCatNature, capCatMinimal, capCatLight, capCatCustom].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      captionEnabled = true;
      setCaptionCategory(btn.dataset.capCat);
      updateHeaderControls();
    });
  });

  if (captionTextInput) {
    captionTextInput.addEventListener('input', () => {
      captionEnabled = true;
      captionCategory = 'custom';
      captionCustomText = captionTextInput.value;
      [capCatNature, capCatMinimal, capCatLight, capCatCustom].forEach((b) => {
        if (b) b.classList.toggle('is-active', b.dataset.capCat === 'custom');
      });
      if (captionPhrasesStrip) captionPhrasesStrip.innerHTML = '';
    });
  }

  if (captionExifBtn) {
    captionExifBtn.addEventListener('click', () => {
      captionIncludeExif = !captionIncludeExif;
      renderCaptionDrawerUI();
    });
  }

  // ---------- 3. Welcome FTP Folder Auto-Watcher ----------

  const FTP_PHOTO_RE = /\.(jpe?g|arw)$/i;
  const FTP_DB_NAME = 'bluedot-camera-settings';
  const FTP_DB_STORE = 'handles';
  const FTP_DB_KEY = 'incoming-folder';

  function openFtpSettingsDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('El navegador no permite guardar la carpeta de cámara.'));
        return;
      }
      const request = indexedDB.open(FTP_DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(FTP_DB_STORE)) {
          request.result.createObjectStore(FTP_DB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('No se pudo guardar la carpeta de cámara.'));
    });
  }

  async function readSavedFtpFolder() {
    const db = await openFtpSettingsDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FTP_DB_STORE, 'readonly');
      const request = tx.objectStore(FTP_DB_STORE).get(FTP_DB_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('No se pudo leer la carpeta de cámara.'));
      tx.oncomplete = () => db.close();
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function saveFtpFolder(record) {
    const db = await openFtpSettingsDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FTP_DB_STORE, 'readwrite');
      tx.objectStore(FTP_DB_STORE).put(record, FTP_DB_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error('No se pudo recordar la carpeta de cámara.')); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('No se pudo recordar la carpeta de cámara.')); };
    });
  }

  function persistFtpFolderState() {
    if (!ftpSavedDirHandle) return Promise.resolve();
    return saveFtpFolder({ handle: ftpSavedDirHandle, seen: Array.from(ftpSeenFiles.entries()) }).catch(() => {});
  }

  function updateFtpWatchButtonUI() {
    if (!ftpWatchBtn || !ftpWatchLabel || !ftpWatchDot) return;
    const watching = !!ftpWatchTimer && !!ftpWatchDirHandle;
    ftpWatchBtn.classList.toggle('is-watching', watching);
    ftpWatchDot.classList.toggle('is-hidden', !watching);
    ftpWatchLabel.textContent = watching
      ? `Recibiendo: ${ftpWatchDirHandle.name}`
      : (ftpSavedDirHandle ? 'Conectar cámara' : 'Desde cámara');
    if (ftpFolderChangeBtn) ftpFolderChangeBtn.classList.toggle('is-hidden', !ftpSavedDirHandle);
  }

  function stopFtpWatcher(silent) {
    if (ftpWatchTimer) {
      clearInterval(ftpWatchTimer);
      ftpWatchTimer = null;
    }
    ftpWatchDirHandle = null;
    ftpPollBusy = false;
    updateFtpWatchButtonUI();
    if (!silent) showToast('Vigilancia FTP detenida');
  }

  async function walkFtpPhotoFiles(dirHandle, relativePath, visit, depth) {
    if (depth > 12) return;
    for await (const entry of dirHandle.values()) {
      if (entry.name.startsWith('.')) continue;
      const entryPath = relativePath ? `${relativePath}/${entry.name}` : entry.name;
      if (entry.kind === 'directory') {
        await walkFtpPhotoFiles(entry, entryPath, visit, depth + 1);
      } else if (entry.kind === 'file' && FTP_PHOTO_RE.test(entry.name)) {
        await visit(entry, entryPath);
      }
    }
  }

  async function scanFtpDirectoryBaseline(dirHandle) {
    const map = new Map();
    await walkFtpPhotoFiles(dirHandle, '', async (entry, relativePath) => {
      try {
        const f = await entry.getFile();
        map.set(relativePath, { modified: f.lastModified || 0, size: f.size || 0 });
      } catch (_) {}
    }, 0);
    return map;
  }

  async function startFtpWatcher(dirHandle, options) {
    ftpWatchDirHandle = dirHandle;
    ftpSavedDirHandle = dirHandle;
    await persistFtpFolderState();
    ftpWatchTimer = setInterval(pollFtpDirectory, 2000);
    updateFtpWatchButtonUI();
    if (options && options.notify) showToast(`Vigilando "${dirHandle.name}" cada 2 s…`, 2800);
    if (options && options.checkPending) pollFtpDirectory();
  }

  async function pollFtpDirectory() {
    if (!ftpWatchDirHandle || ftpPollBusy) return;
    if (videoEditorScreen && !videoEditorScreen.classList.contains('is-hidden')) return;
    if (!exportOverlay.classList.contains('is-hidden')) return;
    ftpPollBusy = true;
    try {
      const candidates = [];
      const presentPendingPaths = new Set();
      await walkFtpPhotoFiles(ftpWatchDirHandle, '', async (entry, relativePath) => {
        let f;
        try {
          f = await entry.getFile();
        } catch (_) {
          return;
        }
        if (!f || f.size <= 0) return;
        const previous = ftpSeenFiles.get(relativePath);
        const previousModified = typeof previous === 'number' ? previous : (previous && previous.modified) || 0;
        const previousSize = typeof previous === 'number' ? null : (previous && previous.size);
        const changed = previous === undefined || (f.lastModified && f.lastModified > previousModified) ||
          (previousSize !== null && f.size !== previousSize);
        if (!changed) {
          ftpPendingFiles.delete(relativePath);
          return;
        }
        presentPendingPaths.add(relativePath);
        const snapshot = { modified: f.lastModified || 0, size: f.size };
        const pending = ftpPendingFiles.get(relativePath);
        if (pending && pending.modified === snapshot.modified && pending.size === snapshot.size) {
          candidates.push({ entry, file: f, snapshot, relativePath });
        } else {
          ftpPendingFiles.set(relativePath, snapshot);
        }
      }, 0);
      for (const pendingPath of ftpPendingFiles.keys()) {
        if (!presentPendingPaths.has(pendingPath)) ftpPendingFiles.delete(pendingPath);
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => (a.file.lastModified || 0) - (b.file.lastModified || 0));
        const newest = candidates[candidates.length - 1];
        // Confirm the file still matches the same stable size and modification time.
        await new Promise((r) => setTimeout(r, 300));
        const recheck = await newest.entry.getFile();
        if (recheck && recheck.size === newest.snapshot.size &&
            (recheck.lastModified || 0) === newest.snapshot.modified && recheck.size > 0) {
          ftpSeenFiles.set(newest.relativePath, {
            modified: recheck.lastModified || newest.file.lastModified || Date.now(),
            size: recheck.size
          });
          ftpPendingFiles.delete(newest.relativePath);
          const imported = await handleFilesSelected([recheck], { append: true });
          if (imported) {
            await persistFtpFolderState();
          } else {
            ftpSeenFiles.delete(newest.relativePath);
            await persistFtpFolderState();
          }
        }
      }
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        stopFtpWatcher(true);
        showToast('Permiso de carpeta FTP revocado');
      }
    } finally {
      ftpPollBusy = false;
    }
  }

  async function toggleFtpWatcher() {
    if (ftpWatchTimer) {
      stopFtpWatcher(false);
      return;
    }
    if (typeof window.showDirectoryPicker !== 'function') {
      fileInput.click();
      showToast('Este navegador no puede vigilar carpetas; elige una foto para importarla.', 3400);
      return;
    }
    if (ftpWatchStarting) return;
    ftpWatchStarting = true;
    ftpWatchBtn.disabled = true;
    try {
      if (ftpSavedDirHandle) {
        const permission = await ftpSavedDirHandle.requestPermission({ mode: 'read' });
        if (permission !== 'granted') {
          showToast('Permite el acceso a la carpeta para recibir fotos.');
          return;
        }
        await startFtpWatcher(ftpSavedDirHandle, { checkPending: true, notify: true });
      } else {
        const dirHandle = await window.showDirectoryPicker({ mode: 'read', id: 'bluedot-camera-import' });
        if (!dirHandle) return;
        ftpSavedDirHandle = dirHandle;
        ftpSeenFiles = await scanFtpDirectoryBaseline(dirHandle);
        ftpPendingFiles = new Map();
        await persistFtpFolderState();
        await startFtpWatcher(dirHandle, { notify: true });
      }
    } catch (err) {
      if (!err || err.name !== 'AbortError') {
        showToast('No se pudo abrir la carpeta FTP');
      }
    } finally {
      ftpWatchStarting = false;
      if (ftpWatchBtn) ftpWatchBtn.disabled = false;
    }
  }

  async function changeFtpFolder() {
    if (typeof window.showDirectoryPicker !== 'function') {
      showToast('La selección automática de carpetas requiere Chrome/Chromium compatible.');
      return;
    }
    if (ftpWatchStarting) return;
    ftpWatchStarting = true;
    if (ftpFolderChangeBtn) ftpFolderChangeBtn.disabled = true;
    try {
      const dirHandle = await window.showDirectoryPicker({ mode: 'read', id: 'bluedot-camera-import' });
      if (!dirHandle) return;
      if (ftpWatchTimer) stopFtpWatcher(true);
      ftpSavedDirHandle = dirHandle;
      ftpSeenFiles = await scanFtpDirectoryBaseline(dirHandle);
      ftpPendingFiles = new Map();
      await persistFtpFolderState();
      await startFtpWatcher(dirHandle, { notify: true });
    } catch (err) {
      if (!err || err.name !== 'AbortError') showToast('No se pudo cambiar la carpeta FTP');
    } finally {
      ftpWatchStarting = false;
      if (ftpFolderChangeBtn) ftpFolderChangeBtn.disabled = false;
    }
  }

  async function restoreFtpWatcher() {
    if (typeof window.showDirectoryPicker !== 'function' || !window.indexedDB) return;
    try {
      const saved = await readSavedFtpFolder();
      if (!saved || !saved.handle) return;
      ftpSavedDirHandle = saved.handle;
      ftpSeenFiles = new Map(Array.isArray(saved.seen) ? saved.seen : []);
      ftpPendingFiles = new Map();
      updateFtpWatchButtonUI();
      if (typeof ftpSavedDirHandle.queryPermission === 'function' &&
          await ftpSavedDirHandle.queryPermission({ mode: 'read' }) === 'granted') {
        await startFtpWatcher(ftpSavedDirHandle, { checkPending: true });
      }
    } catch (_) {
      ftpSavedDirHandle = null;
      updateFtpWatchButtonUI();
    }
  }

  if (ftpWatchBtn) {
    if (typeof window.showDirectoryPicker !== 'function') {
      ftpWatchBtn.classList.add('is-unsupported');
      if (ftpWatchLabel) ftpWatchLabel.textContent = 'Importar fotos';
      if (ftpWatchHelp) ftpWatchHelp.textContent = 'Este navegador no vigila carpetas FTP. Usa Foto para elegir imágenes del dispositivo.';
    }
    ftpWatchBtn.addEventListener('click', toggleFtpWatcher);
  }
  if (ftpFolderChangeBtn) ftpFolderChangeBtn.addEventListener('click', changeFtpFolder);
  restoreFtpWatcher();

  loadStoredCustomLogo();

  readyCloseBtn.addEventListener('click', hideReadySheet);

  window.BlueDotShared = {
    showToast,
    setBusy,
    setExportProgress,
    showReadySheet,
    shareOrDownloadFiles,
    triggerDownload,
    protectEditorFromBack
  };

  document.addEventListener(
    'touchmove',
    (e) => {
      if (!e.target.closest('.tool-drawer, .ai-ideas-panel, .ready-card, .film-strip, .thumb-strip, .blend-strip, .fx-mode-strip, .layers-list, .caption-cat-group, .bluedot-slider, .quick-controls, .video-timeline, .video-quick-bar, #video-preview-wrapper')) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  // ---------- Init & Service Worker ----------

  buildFilmStrip();
  buildBlendStrip();

  requestAnimationFrame(() => {
    try {
      ensureEngine();
    } catch (err) {
      showToast(err.message || 'WebGL no compatible');
    }
  });

  if ('serviceWorker' in navigator) {
    // The first page that installs a newer worker reloads once so the HTML and
    // the JS bundles never stay mixed (that mix is what breaks the engine global).
    const hadController = !!navigator.serviceWorker.controller;
    let reloadingForUpdate = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloadingForUpdate) return;
      reloadingForUpdate = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((registration) => {
        if (registration && typeof registration.update === 'function') {
          registration.update().catch(() => {});
        }
      }).catch(() => {});
    });
  }
})();
