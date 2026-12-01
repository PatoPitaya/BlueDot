/**
 * PaleDot Video Exporter — Offscreen WebGL 1.0 + AudioContext + MediaRecorder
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

  function computeExportDimensions(srcW, srcH, formatId, maxTexSize, videoQuality) {
    const isMaster = videoQuality === 'master';
    const w0 = Math.max(2, srcW || 1920);
    const h0 = Math.max(2, srcH || 1080);
    const texCap = typeof maxTexSize === 'number' && maxTexSize > 0 ? maxTexSize : 2048;

    if (isMaster) {
      const cap4k = Math.min(texCap, 3840);
      if (formatId === '9:16') {
        const targetH = Math.min(cap4k, Math.max(1920, Math.min(3840, h0 >= w0 ? h0 : Math.round(w0 * (16 / 9)))));
        const h = Math.min(cap4k, Math.min(3840, targetH));
        const w = Math.round((h * 9) / 16);
        return { width: toEven(w), height: toEven(h) };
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

    const cap = Math.min(texCap, 2048);
    if (formatId === '9:16') {
      const h = Math.min(1920, cap);
      const w = Math.round((h * 9) / 16);
      return { width: toEven(w), height: toEven(h) };
    }
    if (formatId === '4:5') {
      const w = Math.min(1080, cap);
      const h = Math.round((w * 5) / 4);
      if (h > cap) {
        return { width: toEven((cap * 4) / 5), height: toEven(cap) };
      }
      return { width: toEven(w), height: toEven(h) };
    }
    // 16:9 / Original aspect capped cleanly at 1920 longest side for Redes HD stability
    const maxEdge = Math.min(1920, cap);
    const scale = Math.min(1.0, maxEdge / Math.max(w0, h0));
    return {
      width: toEven(w0 * scale),
      height: toEven(h0 * scale)
    };
  }

  function buildVideoOutputFilename(baseName, presetSlug, formatId, speed, ext, videoQuality) {
    const cleanBase = (baseName || 'clip').replace(/\.[^/.]+$/, '');
    const fmtTag = formatId === '9:16' ? '_Reels9x16' : (formatId === '4:5' ? '_Feed4x5' : '_16x9');
    const spdTag = speed < 0.99 ? `_${speed}x` : '';
    const qTag = videoQuality === 'master' ? '_4KMaster' : '';
    return `${cleanBase}_PaleDot_${presetSlug || 'Film'}${fmtTag}${spdTag}${qTag}.${ext || 'mp4'}`;
  }

  function waitForEvent(target, eventName, timeoutMs) {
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
          resolve();
        }, timeoutMs);
      }
    });
  }

  async function seekVideo(videoEl, timeSec) {
    const target = Math.max(0, timeSec || 0);
    if (Math.abs((videoEl.currentTime || 0) - target) < 0.015 && videoEl.readyState >= 2) {
      return;
    }
    const p = waitForEvent(videoEl, 'seeked', 2500);
    videoEl.currentTime = target;
    await p;
  }

  /**
   * Exports a trimmed segment [trimStart, trimEnd] with real-time WebGL grading + optional audio.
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
      onProgress
    } = opts || {};

    if (!videoUrl) throw new Error('No hay vídeo seleccionado para exportar.');
    if (!global.PaleDotVideoEngine) throw new Error('Motor de vídeo WebGL no inicializado.');

    const chosenMime = pickBestVideoMimeType();
    const keepAudio = Math.abs((speed || 1.0) - 1.0) < 0.01;
    const isMaster = videoQuality === 'master';
    const fps = isMaster ? 60 : 30;

    const exportCanvas = document.createElement('canvas');
    let exportEngine = null;
    let exportVideo = null;
    let audioCtx = null;
    let combinedStream = null;
    let rafId = null;
    let vfcId = null;

    try {
      exportVideo = document.createElement('video');
      exportVideo.setAttribute('playsinline', '');
      exportVideo.setAttribute('webkit-playsinline', '');
      exportVideo.preload = 'auto';
      exportVideo.crossOrigin = 'anonymous';
      exportVideo.muted = !keepAudio;
      exportVideo.playbackRate = speed || 1.0;
      exportVideo.src = videoUrl;
      exportVideo.load();

      await waitForEvent(exportVideo, 'loadeddata', 8000);

      const duration = Math.max(0.1, exportVideo.duration || 0);
      const startSec = Math.max(0, Math.min(duration - 0.1, trimStart || 0));
      const endSec = Math.max(startSec + 0.15, Math.min(duration, trimEnd || duration));
      const clipSpan = Math.max(0.15, endSec - startSec);

      await seekVideo(exportVideo, startSec);

      // Initialize offscreen WebGL engine and compute safe even dimensions
      exportCanvas.width = 640;
      exportCanvas.height = 640;
      exportEngine = new global.PaleDotVideoEngine(exportCanvas);
      const dim = computeExportDimensions(
        exportVideo.videoWidth || srcW,
        exportVideo.videoHeight || srcH,
        format || '16:9',
        exportEngine.maxTextureSize,
        videoQuality || 'social'
      );
      exportCanvas.width = dim.width;
      exportCanvas.height = dim.height;

      const drawCurrentFrame = (tSec) => {
        exportEngine.render(exportVideo, Object.assign({}, renderState, {
          format: format || '16:9',
          compareOriginal: false,
          targetWidth: dim.width,
          targetHeight: dim.height,
          time: tSec
        }));
      };

      // Render first frame before MediaRecorder starts so video track isn't blank
      drawCurrentFrame(startSec);

      if (typeof exportCanvas.captureStream !== 'function') {
        throw new Error('Tu navegador no soporta canvas.captureStream() para exportar vídeos.');
      }
      const canvasStream = exportCanvas.captureStream(fps);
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
          // Fallback gracefully without audio track if video has no audio or browser restricts AudioContext
        }
      }

      combinedStream = new MediaStream(tracks);
      const recOpts = {
        videoBitsPerSecond: isMaster ? 35000000 : 16000000,
        audioBitsPerSecond: isMaster ? 256000 : 192000
      };
      if (chosenMime.mimeType) {
        recOpts.mimeType = chosenMime.mimeType;
      }

      let recorder;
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

      recorder.start(250);

      let finished = false;
      const expectedWallMs = ((clipSpan / (speed || 1.0)) * 1000) + 4500;
      const deadlineAt = performance.now() + expectedWallMs;

      await exportVideo.play();

      await new Promise((resolve) => {
        const stopExport = () => {
          if (finished) return;
          finished = true;
          if (rafId !== null) cancelAnimationFrame(rafId);
          if (vfcId !== null && typeof exportVideo.cancelVideoFrameCallback === 'function') {
            try { exportVideo.cancelVideoFrameCallback(vfcId); } catch (_) {}
          }
          try { exportVideo.pause(); } catch (_) {}
          resolve();
        };

        const stepFrame = () => {
          if (finished) return;
          const nowT = exportVideo.currentTime || 0;
          drawCurrentFrame(nowT);

          const pct = Math.max(0, Math.min(100, ((nowT - startSec) / clipSpan) * 100));
          if (typeof onProgress === 'function') onProgress(pct);

          if (nowT >= endSec - 0.02 || exportVideo.ended || performance.now() > deadlineAt) {
            if (typeof onProgress === 'function') onProgress(100);
            stopExport();
            return;
          }
          rafId = requestAnimationFrame(stepFrame);
        };

        if (typeof exportVideo.requestVideoFrameCallback === 'function') {
          const onVfc = () => {
            if (finished) return;
            drawCurrentFrame(exportVideo.currentTime || 0);
            vfcId = exportVideo.requestVideoFrameCallback(onVfc);
          };
          vfcId = exportVideo.requestVideoFrameCallback(onVfc);
        }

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
        videoQuality || 'social'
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
      if (exportVideo) {
        try { exportVideo.pause(); } catch (_) {}
        exportVideo.removeAttribute('src');
        exportVideo.load();
        exportVideo = null;
      }
      if (combinedStream) {
        combinedStream.getTracks().forEach((t) => {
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
    }
  }

  global.PaleDotVideoExporter = {
    pickBestVideoMimeType,
    computeExportDimensions,
    exportTrimmedVideo
  };
})(window);
