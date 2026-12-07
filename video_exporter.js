/**
 * BlueDot Video Exporter — Offscreen WebGL 1.0 + AudioContext + MediaRecorder
 * Exports trimmed MP4 (H.264 + AAC priority for Instagram iOS/Android) or WebM clips.
 */
(function (global) {
  'use strict';

  const MIME_CANDIDATES = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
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
    const { rotateDeg = 0 } = transform || {};
    const w = Math.max(2, srcW || 1920);
    const h = Math.max(2, srcH || 1080);
    const crop = global.BlueDotVideoEngine.computeVideoCropUV(w, h, formatId, 0, 0, 1, rotateDeg, 0, false);
    const cap = Math.min(maxTexSize || 4096, videoQuality === 'master' ? 3840 : 1920);
    const scale = Math.min(1, cap / Math.max(crop.effW, crop.effH));
    return { width: toEven(crop.effW * scale), height: toEven(crop.effH * scale) };
  }

  function buildVideoOutputFilename(baseName, presetSlug, formatId, speed, ext, videoQuality, rotateDeg) {
    const cleanBase = (baseName || 'clip').replace(/\.[^/.]+$/, '');
    const fmtTag = formatId === 'orig' ? '' : '_' + formatId.replace(':', 'x');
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

  function makeResult(data, mimeType, opts, dim) {
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const preset = (global.VIDEO_PRESETS || []).find(p => p.id === opts.renderState?.presetId);
    const filename = buildVideoOutputFilename(opts.fileName, preset?.slug,
      opts.format || 'orig', opts.speed || 1, ext, opts.videoQuality, opts.transform?.rotateDeg);
    const file = new File([data], filename, { type: mimeType });
    return { file, blob: file, filename, mimeType, ext, ...dim };
  }

  async function encodeVideoFile(opts, media) {
    const { Input, BlobSource, ALL_FORMATS, BufferTarget, Output, Mp4OutputFormat,
      WebMOutputFormat, Conversion, VideoSample, Quality, canEncodeVideo } = media;
    const input = new Input({ source: new BlobSource(opts.sourceFile), formats: ALL_FORMATS });
    const canvas = document.createElement('canvas');
    const frame = document.createElement('canvas');
    const ctx = frame.getContext('2d', { alpha: false });
    let engine;
    try {
      const videoTrack = await input.getPrimaryVideoTrack();
      if (!videoTrack || !ctx) throw new Error('No se pudo leer la pista de vídeo.');
      const duration = await input.computeDuration();
      const start = opts.trimStart || 0;
      const end = Math.min(duration, opts.trimEnd > start ? opts.trimEnd : duration);
      if (!(end > start)) throw new Error('Selecciona un tramo de vídeo válido.');
      const rate = opts.speed || 1;
      const isMaster = opts.videoQuality === 'master';
      const dimensions = { width: opts.srcW || await videoTrack.getDisplayWidth(), height: opts.srcH || await videoTrack.getDisplayHeight() };
      engine = new global.BlueDotVideoEngine(canvas, { preserveDrawingBuffer: true });
      const dim = computeExportDimensions(dimensions.width, dimensions.height, opts.format, engine.maxTextureSize,
        opts.videoQuality, opts.transform);
      const bitrate = Math.min(isMaster ? 24000000 : 16000000,
        Math.max(2000000, Math.round(dim.width * dim.height * (isMaster ? 2.8 : 4))));
      const mp4 = await canEncodeVideo('avc', { ...dim, bitrate });
      const format = mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat();
      const target = new BufferTarget();
      const output = new Output({ target, format });
      const audioTrack = rate === 1 ? await input.getPrimaryAudioTrack() : null;
      const conversion = await Conversion.init({
        input, output, tracks: 'primary', trim: { start, end }, tags: {},
        video: {
          codec: mp4 ? 'avc' : 'vp8',
          quality: new Quality(bitrate),
          processedWidth: dim.width,
          processedHeight: dim.height,
          forceTranscode: true,
          // Render each decoded frame on its original timeline, independent of GPU speed.
          process(sample) {
            if (frame.width !== sample.displayWidth || frame.height !== sample.displayHeight) {
              frame.width = sample.displayWidth;
              frame.height = sample.displayHeight;
            }
            sample.draw(ctx, 0, 0);
            engine.render(frame, {
              ...opts.renderState, ...opts.transform, format: opts.format || 'orig',
              targetWidth: dim.width, targetHeight: dim.height,
              time: sample.timestamp / rate, compareOriginal: false
            });
            if (rate === 1) return canvas;
            return new VideoSample(canvas, { timestamp: sample.timestamp / rate, duration: sample.duration / rate });
          }
        },
        audio: { discard: rate !== 1 }
      });
      if (!conversion.isValid || !conversion.utilizedTracks.includes(videoTrack) ||
          (audioTrack && !conversion.utilizedTracks.includes(audioTrack))) {
        throw new Error('Este navegador necesita el exportador compatible para este vídeo.');
      }
      conversion.onProgress = (pct) => opts.onProgress?.(Math.round(pct * 100));
      await conversion.execute();
      if (!target.buffer?.byteLength) throw new Error('El archivo de vídeo resultante está vacío.');
      return makeResult(target.buffer, mp4 ? 'video/mp4' : 'video/webm', opts, dim);
    } finally {
      input.dispose();
      engine?.dispose();
      canvas.width = canvas.height = frame.width = frame.height = 0;
    }
  }

  async function exportVideo(opts) {
    if (opts.sourceFile && typeof global.VideoEncoder === 'function' && typeof global.VideoDecoder === 'function') {
      try {
        const media = await import('./vendor/mediabunny/mediabunny.min.mjs');
        return await encodeVideoFile(opts, media);
      } catch (error) {
        console.warn('BlueDot video: using the compatible exporter.', error);
        opts.onFallback?.();
      }
    } else {
      opts.onFallback?.();
    }
    return exportTrimmedVideo(opts);
  }

  /**
   * Exports a trimmed segment [trimStart, trimEnd] with real-time WebGL grading + optional audio.
   * Uses captureStream(0) + requestFrame() so each rendered GPU frame is encoded exactly once:
   * no duplicated frames, no black first frame and no rAF/VFC double-render stutter.
   */
  async function exportTrimmedVideo(opts) {
    const {
      videoUrl,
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
    let frameId = null;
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
      const startSec = Math.max(0, Math.min(duration - 0.001, trimStart || 0));
      const endSec = Math.min(duration, trimEnd || duration);
      const clipSpan = endSec - startSec;
      if (!(clipSpan > 0)) throw new Error('Selecciona un tramo de vídeo válido.');

      await seekVideo(exportVideo, startSec);

      // preserveDrawingBuffer es obligatorio: sin él, WebGL puede entregar fotogramas
      // vacíos/negros a captureStream y el vídeo descargado sale con cortes.
      exportCanvas.width = 640;
      exportCanvas.height = 640;
      exportEngine = new global.BlueDotVideoEngine(exportCanvas, { preserveDrawingBuffer: true });
      const dim = computeExportDimensions(
        exportVideo.videoWidth || srcW,
        exportVideo.videoHeight || srcH,
        format || 'orig',
        exportEngine.maxTextureSize,
        videoQuality || 'social',
        { rotateDeg, angle, zoom }
      );
      exportCanvas.width = dim.width;
      exportCanvas.height = dim.height;

      const drawFrame = (tSec, force) => {
        if (!force) {
          if (tSec <= lastRenderedT || tSec >= endSec) return;
        }
        lastRenderedT = tSec;

        exportEngine.render(exportVideo, Object.assign({}, renderState, {
          format: format || 'orig',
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

      await new Promise((resolve, reject) => {
        let finished = false;
        const stopExport = (error) => {
          if (finished) return;
          finished = true;
          if (rafId !== null) cancelAnimationFrame(rafId);
          if (frameId !== null) exportVideo.cancelVideoFrameCallback(frameId);
          clearTimeout(timeout);
          exportVideo.removeEventListener('ended', onEnded);
          exportVideo.removeEventListener('timeupdate', onTime);
          exportVideo.removeEventListener('error', onError);
          try { exportVideo.pause(); } catch (_) {}
          if (error) { reject(error); return; }
          if (typeof onProgress === 'function') onProgress(100);
          resolve();
        };

        const onEnded = () => stopExport();
        const onError = () => stopExport(new Error('Se interrumpió la lectura del vídeo.'));
        const onTime = () => {
          if (exportVideo.currentTime >= endSec || exportVideo.ended) stopExport();
        };
        const timeout = setTimeout(() => stopExport(new Error('La exportación se interrumpió. Mantén BlueDot visible y vuelve a intentar.')),
          Math.max(12000, clipSpan / wantedRate * 1500 + 5000));
        const schedule = () => {
          if (typeof exportVideo.requestVideoFrameCallback === 'function') {
            frameId = exportVideo.requestVideoFrameCallback(stepFrame);
          } else {
            rafId = requestAnimationFrame(stepFrame);
          }
        };
        const stepFrame = (_, metadata) => {
          if (finished) return;
          const nowT = metadata?.mediaTime ?? exportVideo.currentTime;
          try { drawFrame(nowT, false); } catch (error) { stopExport(error); return; }

          const pct = Math.max(0, Math.min(100, ((nowT - startSec) / clipSpan) * 100));
          if (typeof onProgress === 'function' && (pct - lastPct >= 1 || pct >= 100)) {
            lastPct = pct;
            onProgress(pct);
          }

          if (nowT >= endSec || exportVideo.ended) {
            stopExport();
            return;
          }
          schedule();
        };

        exportVideo.addEventListener('ended', onEnded);
        exportVideo.addEventListener('error', onError);
        exportVideo.addEventListener('timeupdate', onTime);
        stoppedPromise.catch(stopExport);
        onTime();
        if (!finished) schedule();
      });

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      await stoppedPromise;

      const finalMime = (recorder.mimeType || chosenMime.mimeType || 'video/webm').split(';')[0];
      const blob = new Blob(chunks, { type: finalMime });
      if (!blob || blob.size === 0) {
        throw new Error('El archivo de vídeo resultante está vacío.');
      }

      return makeResult(blob, finalMime, opts, dim);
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
    exportTrimmedVideo: exportVideo
  };
})(window);
