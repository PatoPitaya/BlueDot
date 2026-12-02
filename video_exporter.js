/**
 * BlueDot Video Exporter — Offscreen WebGL 1.0 + AudioContext + MediaRecorder
 * Exports trimmed MP4 (H.264 + AAC priority for Instagram iOS/Android) or WebM clips.
 */
(function (global) {
  'use strict';

  const MIME_CANDIDATES = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];

  function toEven(n) {
    const v = Math.max(2, Math.round(n));
    return v % 2 === 0 ? v : v - 1;
  }

  function pickBestVideoMimeType() {
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Este navegador no soporta MediaRecorder para exportar vídeo.');
    }
    if (typeof MediaRecorder.isTypeSupported !== 'function') {
      return { mimeType: '', ext: 'mp4' };
    }
    for (let i = 0; i < MIME_CANDIDATES.length; i++) {
      const m = MIME_CANDIDATES[i];
      if (MediaRecorder.isTypeSupported(m)) {
        return {
          mimeType: m,
          ext: m.indexOf('mp4') !== -1 ? 'mp4' : 'webm'
        };
      }
    }
    return { mimeType: '', ext: 'webm' };
  }

  function computeExportDimensions(srcW, srcH, formatId, maxTexSize, videoQuality, transform) {
    const isMaster = videoQuality === 'master';
    const t = transform || {};
    const rotStep = (((Math.round((t.rotateDeg || 0) / 90) % 4) + 4) % 4) * 90;
    const swapDims = rotStep === 90 || rotStep === 270;
    const rawW = Math.max(2, srcW || 1920);
    const rawH = Math.max(2, srcH || 1080);
    const w0 = swapDims ? rawH : rawW;
    const h0 = swapDims ? rawW : rawH;
    const texCap = typeof maxTexSize === 'number' && maxTexSize > 0 ? maxTexSize : 4096;

    if (isMaster) {
      const cap4k = Math.min(texCap, 3840);
      if (formatId === '9:16') {
        const h = Math.min(cap4k, Math.max(1920, h0));
        return { width: toEven((h * 9) / 16), height: toEven(h) };
      }
      if (formatId === '4:5') {
        const maxW = Math.min(cap4k, 2160);
        const maxH = Math.min(cap4k, 2700);
        const w = Math.min(maxW, Math.max(1080, Math.min(w0, Math.round(h0 * (4 / 5)))));
        const h = Math.round((w * 5) / 4);
        if (h > maxH) {
          return { width: toEven((maxH * 4) / 5), height: toEven(maxH) };
        }
        return { width: toEven(w), height: toEven(h) };
      }
      const scale = Math.min(1.0, cap4k / Math.max(w0, h0));
      return {
        width: toEven(w0 * scale),
        height: toEven(h0 * scale)
      };
    }

    const cap = Math.min(texCap, 1920);
    if (formatId === '9:16') {
      const h = Math.min(1920, cap);
      return { width: toEven((h * 9) / 16), height: toEven(h) };
    }
    if (formatId === '4:5') {
      const w = Math.min(1080, cap);
      const h = Math.round((w * 5) / 4);
      if (h > cap) {
        return { width: toEven((cap * 4) / 5), height: toEven(cap) };
      }
      return { width: toEven(w), height: toEven(h) };
    }
    // 16:9 / Original: conserva la orientación tras girar y limita el lado largo.
    const maxEdge = Math.min(1920, cap);
    const scale = Math.min(1.0, maxEdge / Math.max(w0, h0));
    return {
      width: toEven(w0 * scale),
      height: toEven(h0 * scale)
    };
  }

  function buildVideoOutputFilename(baseName, presetSlug, formatId, speed, ext, videoQuality, rotateDeg) {
    const cleanBase = (baseName || 'clip').replace(/\.[^/.]+$/, '');
    const fmtTag = formatId === '9:16' ? '_Reels9x16' : (formatId === '4:5' ? '_Feed4x5' : '_16x9');
    const spdTag = speed < 0.99 ? `_${speed}x` : '';
    const qTag = videoQuality === 'master' ? '_4KMaster' : '';
    const rot = (((Math.round((rotateDeg || 0) / 90) % 4) + 4) % 4) * 90;
    const rotTag = rot ? `_Rot${rot}` : '';
    return `${cleanBase}_BlueDot_${presetSlug || 'Film'}${fmtTag}${spdTag}${rotTag}${qTag}.${ext || 'mp4'}`;
  }

  function waitForEvent(target, eventName, timeoutMs, rejectOnTimeout) {
    return new Promise((resolve, reject) => {
      let timer = null;
      const onOk = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error(`Error cargando vídeo (${eventName}).`));
      };
      const cleanup = () => {
        if (timer) clearTimeout(timer);
        target.removeEventListener(eventName, onOk);
        target.removeEventListener('error', onErr);
      };
      target.addEventListener(eventName, onOk, { once: true });
      target.addEventListener('error', onErr, { once: true });
      if (timeoutMs) {
        timer = setTimeout(() => {
          cleanup();
          if (rejectOnTimeout) {
            reject(new Error(`Tiempo de espera agotado cargando vídeo (${eventName}).`));
          } else {
            resolve();
          }
        }, timeoutMs);
      }
    });
  }

  async function seekVideo(videoEl, timeSec) {
    const target = Math.max(0, timeSec || 0);
    if (Math.abs((videoEl.currentTime || 0) - target) < 0.015 && videoEl.readyState >= 2) {
      return;
    }
    const p = waitForEvent(videoEl, 'seeked', 2500, false);
    videoEl.currentTime = target;
    await p;
  }

  async function waitForUsableDuration(videoEl, timeoutMs) {
    return new Promise((resolve) => {
      let settled = false;
      const good = () => Number.isFinite(videoEl.duration) && videoEl.duration > 0.05;
      const finish = () => {
        if (settled) return;
        settled = true;
        videoEl.removeEventListener('durationchange', onChange);
        clearTimeout(timer);
        resolve(good() ? videoEl.duration : 0);
      };
      const onChange = () => { if (good()) finish(); };
      const timer = setTimeout(finish, timeoutMs || 1200);
      videoEl.addEventListener('durationchange', onChange);
    });
  }

  async function resolveExportDuration(videoEl) {
    let d = videoEl.duration;
    if (!Number.isFinite(d) || d <= 0.05) {
      d = await waitForUsableDuration(videoEl, 1200);
    }
    if (!Number.isFinite(d) || d <= 0.05) {
      // WebM de MediaRecorder no escribe el índice al inicio; buscar al final
      // fuerza al navegador a calcular la duración real.
      await seekVideo(videoEl, 1e7);
      d = videoEl.duration;
    }
    return Number.isFinite(d) && d > 0 ? d : 0.1;
  }

  /**
   * Exports a trimmed segment [trimStart, trimEnd] with real-time WebGL grading + optional audio.
   * Uses captureStream(0) + requestFrame() so each rendered GPU frame is encoded exactly once:
   * no duplicated frames, no black first frame and no rAF/VFC double-render stutter.
   */
  async function exportTrimmedVideo(opts) {
    const {
      videoUrl,
      fileName,
      srcW,
      srcH,
      renderState,
      trimStart,
      trimEnd,
      format,
      speed,
      videoQuality,
      onProgress,
      transform
    } = opts || {};

    if (!videoUrl) throw new Error('No hay vídeo seleccionado para exportar.');
    if (!global.BlueDotVideoEngine) throw new Error('Motor de vídeo WebGL no inicializado.');

    const chosenMime = pickBestVideoMimeType();
    const keepAudio = Math.abs((speed || 1.0) - 1.0) < 0.01;
    const isMaster = videoQuality === 'master';
    const fps = isMaster ? 60 : 30;
    const tx = transform || {};
    const rotateDeg = typeof tx.rotateDeg === 'number' ? tx.rotateDeg : 0;
    const angle = typeof tx.angle === 'number' ? tx.angle : 0;
    const zoom = typeof tx.zoom === 'number' ? tx.zoom : 1.0;
    const panX = typeof tx.panX === 'number' ? tx.panX : ((renderState && renderState.panX) || 0);
    const panY = typeof tx.panY === 'number' ? tx.panY : ((renderState && renderState.panY) || 0);

    const exportCanvas = document.createElement('canvas');
    exportCanvas.style.position = 'fixed';
    exportCanvas.style.left = '-10000px';
    exportCanvas.style.top = '0';
    exportCanvas.style.width = '2px';
    exportCanvas.style.height = '2px';
    exportCanvas.style.opacity = '0';
    exportCanvas.style.pointerEvents = 'none';
    // Safari necesita el canvas en el documento para que captureStream emita frames.
    if (document.body) document.body.appendChild(exportCanvas);
    let exportEngine = null;
    let exportVideo = null;
    let audioCtx = null;
    let canvasStream = null;
    let combinedStream = null;
    let videoTrack = null;
    let manualFrames = false;
    let recorder = null;
    let rafId = null;
    let lastRenderAt = 0;
    let lastRenderedT = -1;
    let lastPct = -1;

    try {
      exportVideo = document.createElement('video');
      exportVideo.setAttribute('playsinline', '');
      exportVideo.setAttribute('webkit-playsinline', '');
      exportVideo.preload = 'auto';
      exportVideo.crossOrigin = 'anonymous';
      exportVideo.muted = !keepAudio;
      exportVideo.style.position = 'fixed';
      exportVideo.style.left = '-10000px';
      exportVideo.style.top = '0';
      exportVideo.style.width = '2px';
      exportVideo.style.height = '2px';
      exportVideo.style.opacity = '0';
      exportVideo.style.pointerEvents = 'none';
      // Safari iOS exige que el <video> esté en el documento para decodificar audio.
      if (document.body) document.body.appendChild(exportVideo);
      exportVideo.src = videoUrl;
      exportVideo.load();

      if (exportVideo.readyState < 2) {
        await waitForEvent(exportVideo, 'loadeddata', 8000, true);
      }

      // Ajustar la velocidad después de cargar metadatos evita NotSupportedError en iOS.
      const wantedRate = speed || 1.0;
      if (Math.abs(wantedRate - 1.0) > 0.01) {
        try { exportVideo.playbackRate = wantedRate; } catch (_) {}
        try { exportVideo.defaultPlaybackRate = wantedRate; } catch (_) {}
      }

      const duration = Math.max(0.1, await resolveExportDuration(exportVideo));
      const startSec = Math.max(0, Math.min(duration - 0.1, trimStart || 0));
      const endSec = Math.max(startSec + 0.15, Math.min(duration, trimEnd || duration));
      const clipSpan = Math.max(0.15, endSec - startSec);

      await seekVideo(exportVideo, startSec);

      // preserveDrawingBuffer es obligatorio: sin él, WebGL puede entregar fotogramas
      // vacíos/negros a captureStream y el vídeo descargado sale con cortes.
      exportCanvas.width = 640;
      exportCanvas.height = 640;
      exportEngine = new global.BlueDotVideoEngine(exportCanvas, { preserveDrawingBuffer: true });
      const dim = computeExportDimensions(
        exportVideo.videoWidth || srcW,
        exportVideo.videoHeight || srcH,
        format || '16:9',
        exportEngine.maxTextureSize,
        videoQuality || 'social',
        { rotateDeg, angle, zoom }
      );
      exportCanvas.width = dim.width;
      exportCanvas.height = dim.height;

      const drawFrame = (tSec, force) => {
        if (!force) {
          if (Math.abs(tSec - lastRenderedT) < 0.008) return;
          if (performance.now() - lastRenderAt < (1000 / fps) * 0.85) return;
        }
        lastRenderedT = tSec;
        lastRenderAt = performance.now();

        exportEngine.render(exportVideo, Object.assign({}, renderState, {
          format: format || '16:9',
          panX,
          panY,
          zoom,
          rotateDeg,
          angle,
          compareOriginal: false,
          targetWidth: dim.width,
          targetHeight: dim.height,
          time: Math.max(0, tSec - startSec)
        }));
        if (manualFrames && videoTrack && typeof videoTrack.requestFrame === 'function') {
          videoTrack.requestFrame();
        }
      };

      if (typeof exportCanvas.captureStream !== 'function') {
        throw new Error('Tu navegador no soporta canvas.captureStream() para exportar vídeos.');
      }

      // Modo ideal: 0 fps + requestFrame() manual. Fallback: captureStream(fps).
      try {
        const zeroStream = exportCanvas.captureStream(0);
        const track0 = zeroStream.getVideoTracks()[0];
        if (track0 && typeof track0.requestFrame === 'function') {
          canvasStream = zeroStream;
          videoTrack = track0;
          manualFrames = true;
        } else {
          zeroStream.getTracks().forEach((t) => {
            try { t.stop(); } catch (_) {}
          });
        }
      } catch (_) {
        canvasStream = null;
      }
      if (!canvasStream) {
        canvasStream = exportCanvas.captureStream(fps);
        videoTrack = canvasStream.getVideoTracks()[0] || null;
      }
      const tracks = canvasStream.getVideoTracks().slice();

      if (keepAudio) {
        try {
          const AudioCtx = global.AudioContext || global.webkitAudioContext;
          if (AudioCtx) {
            audioCtx = new AudioCtx();
            if (audioCtx.state === 'suspended') {
              await audioCtx.resume().catch(() => {});
            }
            const sourceNode = audioCtx.createMediaElementSource(exportVideo);
            const destNode = audioCtx.createMediaStreamDestination();
            sourceNode.connect(destNode);
            const audioTracks = destNode.stream.getAudioTracks();
            for (let i = 0; i < audioTracks.length; i++) {
              tracks.push(audioTracks[i]);
            }
          }
        } catch (_) {
          // Sin pista de audio si el archivo no tiene sonido o el navegador lo bloquea.
        }
      }

      combinedStream = new MediaStream(tracks);

      const rawBitrate = dim.width * dim.height * fps * (isMaster ? 0.075 : 0.22);
      const videoBitrate = Math.min(
        isMaster ? 24000000 : 16000000,
        Math.max(isMaster ? 12000000 : 8000000, Math.round(rawBitrate))
      );
      const recOpts = {
        videoBitsPerSecond: videoBitrate,
        audioBitsPerSecond: isMaster ? 256000 : 192000
      };
      if (chosenMime.mimeType) {
        recOpts.mimeType = chosenMime.mimeType;
      }

      try {
        recorder = new MediaRecorder(combinedStream, recOpts);
      } catch (_) {
        recorder = chosenMime.mimeType
          ? new MediaRecorder(combinedStream, { mimeType: chosenMime.mimeType })
          : new MediaRecorder(combinedStream);
      }

      const chunks = [];
      const stoppedPromise = new Promise((resolve, reject) => {
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = (ev) => {
          reject((ev && ev.error) || new Error('Error de grabación MediaRecorder.'));
        };
        recorder.onstop = () => resolve();
      });
      stoppedPromise.catch(() => {});

      // Arrancar el grabador antes de emitir el primer frame manual: con
      // captureStream(0) los requestFrame anteriores a start() se descartan y
      // el clip empezaría con el segundo frame (o en negro).
      recorder.start(200);
      drawFrame(startSec, true);

      let finished = false;
      const expectedWallMs = ((clipSpan / (speed || 1.0)) * 1000) + 4500;
      const deadlineAt = performance.now() + expectedWallMs;

      try {
        await exportVideo.play();
      } catch (_) {
        // Si el navegador exige un gesto para reproducir con audio, prioriza
        // entregar el clip (con audio en silencio) antes que fallar entero.
        try {
          exportVideo.muted = true;
          await exportVideo.play();
        } catch (_) {
          throw new Error('El navegador bloqueó la reproducción durante la exportación. Vuelve a tocar Exportar y mantén la pantalla activa.');
        }
      }

      await new Promise((resolve) => {
        const stopExport = () => {
          if (finished) return;
          finished = true;
          if (rafId !== null) cancelAnimationFrame(rafId);
          try { exportVideo.pause(); } catch (_) {}
          if (typeof onProgress === 'function') onProgress(100);
          resolve();
        };

        const stepFrame = () => {
          if (finished) return;
          const nowT = exportVideo.currentTime || startSec;
          drawFrame(nowT, false);

          const pct = Math.max(0, Math.min(100, ((nowT - startSec) / clipSpan) * 100));
          if (typeof onProgress === 'function' && (pct - lastPct >= 1 || pct >= 100)) {
            lastPct = pct;
            onProgress(pct);
          }

          if (nowT >= endSec - 0.015 || exportVideo.ended || performance.now() > deadlineAt) {
            stopExport();
            return;
          }
          rafId = requestAnimationFrame(stepFrame);
        };

        exportVideo.addEventListener('ended', stopExport, { once: true });
        rafId = requestAnimationFrame(stepFrame);
      });

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      await stoppedPromise;

      const finalMime = recorder.mimeType || chosenMime.mimeType || 'video/webm';
      const finalExt = finalMime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
      const blob = new Blob(chunks, { type: finalMime });
      if (!blob || blob.size === 0) {
        throw new Error('El archivo de vídeo resultante está vacío.');
      }

      const presetMeta = (global.VIDEO_PRESETS || []).find((p) => p.id === (renderState && renderState.presetId));
      const outName = buildVideoOutputFilename(
        fileName,
        presetMeta ? presetMeta.slug : 'Film',
        format || '16:9',
        speed || 1.0,
        finalExt,
        videoQuality || 'social',
        rotateDeg
      );
      const file = new File([blob], outName, { type: finalMime, lastModified: Date.now() });

      return {
        file,
        blob,
        filename: outName,
        mimeType: finalMime,
        ext: finalExt,
        width: dim.width,
        height: dim.height,
        fps
      };
    } finally {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (recorder && recorder.state !== 'inactive') {
        try { recorder.stop(); } catch (_) {}
      }
      if (exportVideo) {
        try { exportVideo.pause(); } catch (_) {}
        exportVideo.removeAttribute('src');
        try { exportVideo.load(); } catch (_) {}
        if (exportVideo.parentNode) {
          exportVideo.parentNode.removeChild(exportVideo);
        }
        exportVideo = null;
      }
      if (combinedStream) {
        combinedStream.getTracks().forEach((t) => {
          try { t.stop(); } catch (_) {}
        });
      } else if (canvasStream) {
        canvasStream.getTracks().forEach((t) => {
          try { t.stop(); } catch (_) {}
        });
      }
      if (audioCtx && typeof audioCtx.close === 'function') {
        audioCtx.close().catch(() => {});
      }
      if (exportEngine) {
        exportEngine.dispose();
        exportEngine = null;
      }
      exportCanvas.width = 0;
      exportCanvas.height = 0;
      if (exportCanvas.parentNode) {
        exportCanvas.parentNode.removeChild(exportCanvas);
      }
    }
  }

  global.BlueDotVideoExporter = {
    pickBestVideoMimeType,
    computeExportDimensions,
    buildVideoOutputFilename,
    exportTrimmedVideo
  };
})(window);
