# BlueDot

Editor móvil **offline-first** (PWA) de fotos y vídeo en tiempo real con **WebGL 1.0**, sin dependencias ni paso de compilación.

## Características principales
- **Editor de Foto (42.4 MP + RAW)**:
  - Decodificador offline 14-bit para `.ARW` (Sony A7R III) y soporte `.DNG`/`.CR2`/`.CR3`/`.NEF`/`.RAF`/`.JPG`/`.PNG` con lectura EXIF.
  - 14 simulaciones y looks cinematográficos en GPU con mezcla dual (`0–100%`).
  - **IA Luz / IA Dark** combinables, **Relieve 3D Sujeto**, **Drama Cielo/Suelo**, **Resplandor Orton**.
  - **Capas no destructivas** (ajustes e imágenes superpuestas, modos de fusión y máscara pintada).
  - **Efectos creativos** (*Glow*, *Motion Blur*, *HDR*, *Film 35mm*, *Grain*, *Dreaming*, *Orton*, *Gaussian*, *Double Exposure*) y pincel **Eliminar cosas** offline.
  - **Súper-Nitidez**, **Anti-Movimiento** y **Antiruido** (global o con pincel selectivo).
  - Exportación **Redes HD** (rápida y ligera en RAM móvil), **Full 42MP** y **Master PNG** sin costuras por tiles, con **Sello BlueDot** y **Marco Editorial EXIF** opcional.
- **Editor de Vídeo GPU**:
  - Perfiles `Auto / PP Off`, `Sony HLG (PP10)` y `Sony S-Log2 / Cine4` con LUTs 3D y *dithering* anti-banding.
  - Formatos `16:9`, `9:16 Reels` y `4:5 Feed` con reencuadre 2D, giro `0°/90°/180°/270°`, enderezado fino (`±15°`), zoom de recorte (`1×–3×`), recorte Inicio/Fin con marcas rápidas, cámara lenta (`0.5×` / `0.25×`), **IBIS 6%** y exportación `Redes 1080p` / `Master 4K 60fps`.
  - Exportación con captura manual de fotogramas GPU (`captureStream(0)` + `requestFrame`) para evitar cortes, frames duplicados y arranques en negro; presets con caché de LUT y miniaturas en vivo.

## Uso local (Wi-Fi + QR)
- En Windows: doble clic en `abrir_en_celular.bat` o ejecuta:
  ```bash
  python server_qr.py
  ```
- Escanea el código QR desde tu móvil en la misma red Wi-Fi.

## Validación
```bash
python validar_v13.py
```

## Despliegue en Render
El repositorio incluye `render.yaml` listo para publicar como **Static Site** gratuito (`publish: .`, `Cache-Control: no-cache`) con actualizaciones automáticas de Service Worker (`sw.js`).
