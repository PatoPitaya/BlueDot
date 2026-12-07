/* Supabase Edge Function client. Publishable key is intended for browser use. */
(function (global) {
  'use strict';
  const PROJECT_URL = 'https://xaysmwicqyfbknoustux.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_56nReH-pvCYe0CLf3SUPpQ_zjoH4rfV';

  function imageData(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        try {
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          let data = canvas.toDataURL('image/jpeg', 0.82);
          // Match the function's limit for highly textured or noisy photos.
          if (data.length > 1500000) data = canvas.toDataURL('image/jpeg', 0.68);
          resolve(data);
        } catch (error) {
          reject(error);
        } finally {
          URL.revokeObjectURL(url);
          canvas.width = 0; canvas.height = 0;
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('No se pudo preparar la foto para IA online.')); };
      img.src = url;
    });
  }

  function waitForMedia(video, eventName, timeoutMs) {
    return new Promise((resolve, reject) => {
      let timer;
      const cleanup = () => {
        video.removeEventListener(eventName, done);
        video.removeEventListener('error', failed);
        clearTimeout(timer);
      };
      const done = () => { cleanup(); resolve(); };
      const failed = () => { cleanup(); reject(new Error('No se pudo leer el vídeo para IA.')); };
      video.addEventListener(eventName, done, { once: true });
      video.addEventListener('error', failed, { once: true });
      timer = setTimeout(() => { cleanup(); reject(new Error('El vídeo tardó demasiado en prepararse para IA.')); }, timeoutMs);
    });
  }

  async function videoFrames(file) {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.src = url;
    try {
      const metadata = waitForMedia(video, 'loadedmetadata', 12000);
      video.load();
      await metadata;
      if (!Number.isFinite(video.duration) || video.duration <= 0) throw new Error('El vídeo no tiene una duración válida.');

      const count = 4;
      const duration = video.duration;
      const times = Array.from({ length: count }, (_, i) => duration * ((i + 1) / (count + 1)));
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) throw new Error('No se pudo preparar el análisis del vídeo.');
      const scale = Math.min(1, 960 / Math.max(video.videoWidth || 1, video.videoHeight || 1));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));

      const frames = [];
      for (const time of times) {
        const seeked = waitForMedia(video, 'seeked', 5000);
        video.currentTime = Math.min(Math.max(0, duration - 0.04), time);
        await seeked;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        frames.push(canvas.toDataURL('image/jpeg', 0.78));
      }
      canvas.width = 0;
      canvas.height = 0;
      return frames;
    } finally {
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    }
  }

  async function requestRecipes(mediaType, frames) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(`${PROJECT_URL}/functions/v1/bluedot-ai`, {
        method: 'POST',
        headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaType, frames, ...(mediaType === 'photo'
          ? { sceneVersion: 1, language: document.documentElement.lang } : {}) }),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = String(result.error || '');
        if (result.code === 'provider_auth' || /api key.*(expired|invalid)|incorrect api key/i.test(detail)) {
          throw Object.assign(new Error('La clave del servicio de IA debe renovarse.'), { code: 'provider_auth' });
        }
        if (result.code === 'provider_quota' || /no credits remaining|insufficient_quota|billing|quota/i.test(detail)) {
          throw new Error('La cuenta de OpenAI no tiene créditos disponibles. Añade saldo para usar la IA online; mientras tanto siguen disponibles las ediciones locales.');
        }
        throw new Error(detail || 'La IA online no está disponible.');
      }
      return result;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function analyzePhoto(file) {
    if (!navigator.onLine) throw new Error('Sin conexión: usando las ideas IA locales.');
    const frame = await imageData(file);
    return requestRecipes('photo', [frame]);
  }

  async function analyzeVideo(file) {
    if (!navigator.onLine) throw new Error('Sin conexión: se mantiene la IA local del vídeo.');
    return requestRecipes('video', await videoFrames(file));
  }

  global.BlueDotCloudAI = { analyzePhoto, analyzeVideo };
})(window);
