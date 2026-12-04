# BlueDot · Handoff para Codex

Última actualización: **2026-12-04**
Repo: `D:\Aplicaciones\BlueDot.APP` (repositorio Git anidado, remoto `PatoPitaya/BlueDot`)
Estado: esta actualización añade vigilancia recursiva de la carpeta Sony, revelado RAW local mejorado y los cuatro formatos de recorte de vídeo. Las publicaciones futuras requieren autorización explícita del usuario. En Android, BlueDot recuerda la carpeta, verifica archivos estables y agrega fotos sin descartar la edición activa.

---

## 0. Resumen ejecutivo

BlueDot es una PWA estática, offline-first, sin build step, para editar rápido fotos de la Sony A7R3 en la calle y compartirlas en segundos. El flujo real es:

```
calle → Sony A7R3 → celular/FTP → BlueDot → editar rápido → compartir
```

En esta sesión se ha trabajado en:

1. **Inicio espacial** (carbón/verde bosque, estrellas, órbitas, punto azul pálido, cometa naranja-dorado).
2. **Editor de foto tema marfil** (claro, premium, minimalista).
3. **Entrada neutral**: la foto llega intacta, `NATURAL`; las herramientas quedan visibles al abrir el editor.
4. **Raíl de 7 recuadros** con cajones animados.
5. **Flujo IA rápido**: el recuadro `IA` abre directo el panel de ideas; botón `Compartir ↗`.
6. **Motor de tono manual** en GLSL ES 1.00: exposición, contraste, sombras, altas luces, WB, HSL selectivo, curvas y espejo.
7. **Historial real** deshacer/rehacer y reset neutral.
8. **Capas de pintura**, fusión dentro de `Capas`, marco separado, `9:16 Historia`.
9. **Paridad manual de tono**: vídeo incluye exposición, contraste, sombras, altas luces, temperatura, matiz y saturación en vista previa y exportación.
10. **Interfaz bilingüe**: selector ES/EN solo en inicio; el cambio se aplica inmediatamente y la preferencia queda guardada en el dispositivo.

Lo que falta está en la sección **6. Trabajo pendiente**. La prioridad técnica es el bug real de exportación con capas.

---

## 1. Entorno y repositorio

- Windows. **No hay Node.js ni npm**; no introducir tooling npm.
- Runtime: **Python 3.12**.
- Archivos UTF-8 con acentos españoles/holandeses. PowerShell puede mostrar mojibake; no “arreglar” la codificación.
- Este proyecto es un **repo Git anidado**. Commitear desde dentro:

```powershell
git -C "D:\Aplicaciones\BlueDot.APP" status --short
git -C "D:\Aplicaciones\BlueDot.APP" diff --stat
```

- Archivos incluidos en la última publicación:

```
 CODEX_HANDOFF.md
 app.js
 index.html
 i18n.js
 manifest.json
 styles.css
 sw.js
 validar_v13.py
 video_app.js
 video_webgl.js
```

- `layer_compositor.js` **no** está modificado todavía: ahí vive el bug pendiente de la sección 6.1.

---

## 2. Cómo ejecutar y validar

### Servidor local

```powershell
cd "D:\Aplicaciones\BlueDot.APP"
python server_qr.py
```

Sirve en `0.0.0.0:8080` (QR para el celular). También vale cualquier servidor estático. Comprobar:

```powershell
python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8080/', timeout=5).status)"
```

Si el servidor murió, relanzarlo. En esta sesión murió varias veces.

### Validación estática

```powershell
cd "D:\Aplicaciones\BlueDot.APP"
python validar_v13.py
```

Salida esperada: `55 checks · 0 failure(s)`.

### Foto de prueba usada en smoke tests

```
C:\Users\Patog\AppData\Local\Temp\opencode\bluedot_test.jpg
```

El `#file-input` está oculto. Para subirla en pruebas:

```js
document.getElementById('file-input').style.display = 'block';
// subir archivo con la herramienta de browser
document.getElementById('file-input').style.display = '';
```

---

## 3. Arquitectura de archivos

Sin bundler. `index.html` carga en este orden:

```
raw_decoder.js → webgl_engine.js → inpaint_engine.js → layer_compositor.js
→ app.js → video_webgl.js → video_exporter.js → video_app.js
```

| Archivo | Rol |
|---|---|
| `index.html` | Estructura, cajones, raíl, panel de ideas, inputs |
| `styles.css` | Temas, animaciones, cajones, panel de ideas, acabado premium |
| `app.js` | Lógica del editor de foto, historial, UI, IA, export/share |
| `i18n.js` | Traducciones ES/EN para interfaz, atributos accesibles y mensajes dinámicos |
| `webgl_engine.js` | Shader GLSL ES 1.00, pipeline, preview/thumbnails/export por tiles |
| `layer_compositor.js` | Capas, máscaras, mezcla y export multi-capa |
| `video_app.js` / `video_webgl.js` / `video_exporter.js` | Editor de vídeo |
| `sw.js` | **Único** manifiesto de caché (`CACHE_NAME` actual: `bluedot-v79`) |
| `validar_v13.py` | Checks estáticos y HTTP |
| `manifest.json` | PWA, colores marfil/oscuros |

---

## 4. Lo que ya está hecho y verificado

### 4.1 Inicio espacial

- Fondo editorial marfil/azul pálido con estrellas discretas, neblina fría, planeta difuso y una órbita lenta alrededor del título, con destello naranja integrado.
- Wordmark editorial `BlueDot` con punto celeste pequeño y botones claros discretos.
- Tagline `EDIT · CREATE · SHARE` y frase `Tu historia en un instante.`
- La pantalla inicial muestra solo los botones `Foto` y `Vídeo`.
- `Desde cámara` permite vigilar una carpeta local y recorrer sus subcarpetas; en Android, seleccionar la carpeta principal `DCIM/Transfer & Tagging` encuentra las fotos guardadas en las subcarpetas que crea Transfer & Tagging. En iPhone, la PWA ofrece importación manual.
- Los archivos RAW se desarrollan en el dispositivo con FlashRaw WebAssembly (AHD automático, balance de blancos de cámara y reducción de ruido moderada); si un formato no es compatible, se conserva el revelador de respaldo. `vendor/flashraw` contiene la versión 0.6.0 y sus licencias.
- En navegadores compatibles, la carpeta y el registro de fotos recibidas se guardan en IndexedDB; al reabrir BlueDot se reanuda si el permiso sigue activo. Mantener BlueDot en primer plano mientras se esperan fotos.
- Prueba confirmada por el usuario: Sony α7R III firmware 3.10 → Transfer & Tagging en Android → BlueDot. Para ese modelo, la guía de Sony configura Secure Protocol en Off. La cámara no dispone de transferencia FTP en segundo plano: las fotos se envían manualmente desde FTP Transfer. El servidor FTPS Server de F-Droid falla con TLS `UNSUPPORTED_PROTOCOL` en esta cámara.
- `theme-color` y colores de lanzamiento del manifest sincronizados con la paleta editorial.

### 4.2 Entrada al editor

- Se eliminó la hoja `¿IA o Manual?`.
- Entrada directa, foto intacta, readout `NATURAL`, nada seleccionado, herramientas visibles.
- Solo barra superior fija.
- Toque corto en la foto: muestra/oculta herramientas.
- Mantener pulsado: comparar con original.
- Arrastrar: encuadrar. Pellizcar: zoom.

### 4.3 Raíl de 7 recuadros

IDs y orden en `index.html` (~líneas 596–602):

```
#ai-drawer-btn      IA
#style-drawer-btn   Estilos
#fx-drawer-btn      Efectos
#crop-drawer-btn    Encuadre
#sharp-drawer-btn   Nitidez
#blend-drawer-btn   Mezcla
#layers-drawer-btn  Capas
```

- `Fusión` vive dentro de `Capas`.
- `Marco` vive en su propio cajón (`#frame-drawer`) desde la barra de acción.
- Los cajones tienen cabecera + ✕, animación `drawer-in`, cierre colapsando.
- Iconografía lineal SVG unificada vía `--tool-icon` (styles.css ~2710).
- Feedback táctil `:active`, hover en escritorio y `:focus-visible` (~2739).

### 4.4 Estilos

- La tira de estilos está **dentro** de `#style-drawer` (`#film-strip`), no suelta en el editor.
- Deslizable de derecha a izquierda, con supresión de click al arrastrar.
- Seleccionar un estilo **mantiene el cajón abierto** para comparar rápido.
- Estado inicial: `Sin estilo 0%` / `NATURAL`.

### 4.5 Flujo IA

- `#ai-drawer-btn` **abre directamente el panel de ideas** (`showAiIdeasPanel`), sin pasar por el cajón.
- El panel `#ai-ideas-panel` aparece debajo de la foto, persistente, con idea activa marcada.
- Las ideas se generan desde `aiProfile`.
- La barra inferior de sugerencias (`#ai-suggestion-bar`) se suprime mientras el panel está abierto.
- Acciones del panel:
  - `#ai-ideas-manual-btn` → cierra panel y abre cajón `IA` para ajustes manuales.
  - `#ai-ideas-share-btn` → cierra panel y llama `exportCurrentPhoto()`.
- **Ojo con el ID**: antes se usó por error `#ai-ideas-share`; el correcto es `#ai-ideas-share-btn`.

### 4.6 Historial deshacer/rehacer

- Flecha izquierda (`#undo-btn`): deshacer 1 edición.
- Flecha derecha (`#redo-btn`): rehacer 1 edición.
- Reset arriba a la derecha: resetea toda la edición y fija nueva línea base.
- Implementación en `app.js` (~3029–3140):
  - `EDIT_HISTORY_KEYS` incluye ya los 12 campos nuevos de tono.
  - `snapshotEditState` / `historyFingerprint` / `pushEditHistory` / `applyEditSnapshot`.
  - Debounce de **700 ms**: arrastrar un slider agrupa la edición en un solo paso.
  - Pila máxima 40; `redoStack` se limpia al editar de nuevo.
  - Guard `applyingHistory` evita bucles.
  - `cropOffsets`, `eraseStrokes` y `hasMask` se guardan aparte.

### 4.7 Capas y pintura

- `+ Pintura` crea capa; color, tamaño, deshacer, limpiar.
- Trazos con dedo integrados al composito 2D (`#layer-composite-canvas`).
- `Fusión` movida dentro de `Capas`.
- `layer_compositor.js` expone `global.BlueDotLayers`.

### 4.8 Marco, encuadre y proporciones

- Marco separado de `Encuadre`:
  - `Marfil #F4F1EA` (`#frame-ivory-btn`)
  - `Negro #0B0C0D` (`#frame-graphite-btn`)
  - Título opcional (`#frame-title-input`)
- Modos de recorte: `Orig`, `4:5 V`, `5:4 H`, `9:16 Historia`.
- `9:16 Historia` se añadió explícitamente a petición del usuario; verificado ratio `0.563`.
- Regla antigua “no 16:9 en foto” se mantiene para 16:9; `9:16` es una excepción pedida.
- Botón `Espejo ↔` (`#flip-h-btn`) en `Encuadre`.

### 4.9 Reset y defaults

- `applyNeutralEntry(photo)` (~1928): deja la foto intacta al entrar.
- `resetCurrentPhotoAdjustments()` (~3194): reset completo y nueva línea base de historial.
- Defaults que **no** se deben cambiar:
  - `stampEnabled: true`
  - `frameEnabled: false`
  - caption off
  - sin 16:9 en foto (solo `9:16 Historia`)

### 4.10 Editor de vídeo

- Cromado marfil compartido con el editor de foto.
- Formatos de recorte: `16:9`, `9:16`, `4:5` y `5:4`; 16:9 y 5:4 son horizontales.
- `video_app.js` / `video_webgl.js` / `video_exporter.js` gestionan el recorte, la previsualización y la exportación.

---

## 5. Contrato del tono manual (importante)

### 5.1 Campos, defaults y sliders

Todos viven en `photo`, viajan en `baseOpts` (preview) y `exportOpts` (export), y están en `EDIT_HISTORY_KEYS`.

| Campo | Default neutro | Slider HTML | Rango UI | Transformación |
|---|---:|---|---|---|
| `exposure` | `0.0` | `#exposure-slider` | `-200..200`, step 5 | `raw / 100` → `-2..2 EV` |
| `contrast` | `1.0` | `#contrast-slider` | `60..150` | `raw / 100` → `0.60..1.50` |
| `shadowLift` | `0.0` | `#shadow-lift-slider` | `0..100` | `raw / 100` |
| `highlightRecover` | `0.0` | `#highlight-recover-slider` | `0..100` | `raw / 100` |
| `warmth` | `0.0` | `#warmth-slider` | `-100..100` | `raw / 100` |
| `tint` | `0.0` | `#tint-slider` | `-100..100` | `raw / 100` |
| `satWarm` | `1.0` | `#sat-warm-slider` | `0..180` | `raw / 100` |
| `satCool` | `1.0` | `#sat-cool-slider` | `0..180` | `raw / 100` |
| `toneBlack` | `0.0` | `#tone-black-slider` | `0..30` | `raw / 100` |
| `toneWhite` | `1.0` | `#tone-white-slider` | `70..100` | `raw / 100` |
| `toneGamma` | `1.0` | `#tone-gamma-slider` | `50..180` | `raw / 100` |
| `flipH` | `false` | `#flip-h-btn` | toggle | booleano |

Etiquetas: `#exposure-val`, `#contrast-val`, `#shadow-lift-val`, `#highlight-recover-val`, `#warmth-val`, `#tint-val`, `#sat-warm-val`, `#sat-cool-val`, `#tone-black-val`, `#tone-white-val`, `#tone-gamma-val`.

Cableado UI en `app.js` (~2171–2225): `MANUAL_TONE_SLIDERS`, `syncManualToneSliders`, listeners `input` y botón de espejo.

### 5.2 Shader (GLSL ES 1.00 estricto)

Uniforms declarados en `webgl_engine.js` (~853–864):

```glsl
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
```

`applyManualTone(vec3 c)` (~1783):

- Exposición: `c * pow(2.0, u_exposure)`.
- Contraste: `mix(vec3(luma), c, u_contrast)`.
- Sombras: suma `u_shadowLift * 0.35 * pow(1-l, 2)`.
- Altas luces: resta `u_highlightRecover * 0.25 * smoothstep(0.7, 1.0, l)`.
- WB: `warmth` suma rojo y resta azul; `tint` ajusta R/G/B.
- HSL selectivo: mezcla `satCool`/`satWarm` según `warm = clamp((r-b)*3, 0, 1)`.
- Curvas: `pow(c, 1/gamma)` y `mix(toneBlack, toneWhite, g)`.
- `flipH` se aplica en el UV (`d.x = -d.x`), **no** en canvas, para que sea seguro en exportación por tiles.

Ruta única:

```
applyLookUniforms(pipe, preset, preset2, intensity2, opts, ...)
  → applyManualToneUniforms(pipe, opts)   // ~2338
```

`applyLookUniforms` se llama en preview, thumbnails y exportación (3 llamadas). Si se añade un uniform nuevo, hay que:

1. Declararlo en el shader.
2. Buscarlo en `createGLPipeline` (~2121–2132).
3. Asignarlo en `applyManualToneUniforms`.
4. Pasarlo en `baseOpts` (preview) y `exportOpts` (export).

### 5.3 Verificación con píxeles ya realizada

- Exposición `+1 EV`: `[209,190,150] → [255,255,255]`.
- Temperatura `+60`: pixel `[255,255,244]` (más cálido).
- Espejo: `#flip-h-btn` con `is-active`.
- Panel IA: ideas visibles, cajón cerrado, compartir funciona.
- **0 errores de consola**.

---

## 6. Trabajo pendiente (orden recomendado)

### 6.1 P0 · Bug real: los ajustes manuales se pierden con capas/export multi-capa

**Síntoma:** `layer_compositor.js` solo conoce las claves antiguas. Al crear una capa `Base`, `copySettingsFrom(photo)` descarta `exposure`, `contrast`, `shadowLift`, `highlightRecover`, `warmth`, `tint`, `satWarm`, `satCool`, `toneBlack`, `toneWhite`, `toneGamma` y `flipH`. Lo mismo en `syncActiveLayerFromPhoto` y en los `layerOpts`/`layerExportOpts` de `compositePreview` y `compositeExport`.

**Consecuencia:** con una sola capa y sin multicapa, la exportación usa `baseExportOpts` y funciona. Pero en cuanto hay multicapa, capa de imagen o máscara, esos ajustes se pierden en preview/export.

**Arreglo concreto en `layer_compositor.js`:**

1. Añadir a `ADJUSTMENT_KEYS` (~línea 19):

```js
'exposure', 'contrast', 'shadowLift', 'highlightRecover',
'warmth', 'tint', 'satWarm', 'satCool',
'toneBlack', 'toneWhite', 'toneGamma', 'flipH',
```

2. Añadir defaults neutros en `defaultSettings()` y `neutralAdjustmentSettings()`:

```js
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
```

3. En `compositePreview` (`layerOpts`, ~325) y `compositeExport` (`layerExportOpts`, ~453), añadir los 12 campos. Usar `typeof` para los que tienen default distinto de 0:

```js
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
flipH: !!layer.flipH
```

**Efecto colateral a decidir: espejo + multicapa + máscaras.**
El shader voltea el contenido de cada capa de ajuste, pero `drawTransformedOverlay` dibuja imágenes y máscaras sin voltear. En multicapa, una máscara puede quedar desalineada. Opciones:

- **Recomendado:** en `compositePreview`/`compositeExport`, si `photo.flipH`, poner `flipH: false` en los `layerOpts` y voltear **una sola vez** el canvas final con `ctx.translate(w,0); ctx.scale(-1,1)`.
- Alternativa: voltear también overlays y máscaras.
- Alternativa conservadora: deshabilitar `flipH` cuando haya multicapa.

Hay que probarlo con: foto + capa de pintura + máscara + espejo + export.

### 6.2 P1 · Rediseño visual a partir de la captura del usuario (BLOQUEADO por visión)

El usuario pidió: “Cambia la interfaz parecida a la de la imagen, y modifícala para que se vea minimalista y elegante”.

Captura original:

```
C:\Users\Patog\Pictures\Screenshots\Captura de pantalla 2026-12-02 230827.png
```

**Importante:** el modelo de esta sesión no puede leer imágenes. Se intentó con `read` y devolvió “this model does not support image input”. **No hay que asumir que el rediseño está hecho**: solo se leyeron `styles.css` e `index.html`; no se editó nada para esa captura.

Si Codex tiene visión, leer la captura y extraer:

1. Colores de fondo y superficies.
2. Forma de los controles (píldoras, tarjetas, botones planos/elevados).
3. Distribución (foto grande, recuadros abajo u otra).
4. Tipografía y jerarquía.
5. Espaciado (¿mucho aire o compacto?).
6. Detalles: iconos, sombras, acentos.

Si Codex no tiene visión, pedir al usuario una descripción en texto o el prompt con el que generó la imagen.

**Recomendación de implementación:** añadir una sección nueva y aislada al final de `styles.css` (por ejemplo `/* ---------- Rediseño 2026-12 · captura usuario ---------- */`) con ámbito `#editor-screen`, sin reescribir el tema marfil existente. Así se puede comparar y revertir fácil. Mantener intactos IDs, defaults y funcionalidad.

### 6.3 P2 · Acabado premium restante

Ya hecho: iconos lineales de los 7 recuadros, `:active`, hover, `:focus-visible`.

Pendiente de pulir:

- Tokens únicos de movimiento (duración/easing) en vez de valores sueltos.
- Escala de espaciado consistente (base 8 px).
- Tipografía del raíl y de títulos de cajón: tamaños, tracking y pesos coherentes.
- Micro-espaciado entre sliders y divisores.
- Sombras/bordes suaves coherentes entre cajones, panel IA y barra superior.
- Revisar que el nuevo rediseño no rompa el tema del editor de vídeo (`#video-editor-screen`).

### 6.4 P3 · Verificación de exportación completa

Probar con la foto de test:

1. Ajustes manuales + marco marfil/negro + `9:16 Historia` + export.
2. Ajustes manuales + capa de pintura + máscara + espejo + export multi-capa (tras el fix 6.1).
3. Comprobar que no hay costuras en los tiles (el shader debe usar `u_tileSize`/`u_fullImageSize`, nunca dimensiones de canvas/pantalla).
4. Comprobar que el marco y el sello no se recortan en `9:16`.
5. Verificar `stampEnabled: true`, `frameEnabled: false` y caption off por defecto.

### 6.5 P4 · Caché y commit

- Si se toca cualquier asset cacheado, **subir `CACHE_NAME`** en `sw.js` por encima de `bluedot-v59`.
- Ejecutar `python validar_v13.py` → `55 checks · 0 failure(s)`.
- Smoke test en navegador con 0 errores de consola.
- **No commitear sin que el usuario lo pida.** El usuario autorizó publicar las actualizaciones de BlueDot en GitHub para que Render las despliegue.

---

## 7. Invariantes que no se deben romper

1. **GLSL ES 1.00 estricto**: nada de `#version 300 es`; usar `texture2D()` y `gl_FragColor`; declarar precisión.
2. **Tile-safe**: el muestreo debe usar `u_tileSize`/`u_fullImageSize`; el espejo va en UV.
3. **Un solo manifiesto de caché**: `sw.js`. Subir `CACHE_NAME` al cambiar assets cacheados.
4. **IDs funcionales**: no renombrar IDs; `validar_v13.py` comprueba 197 referencias de `app.js` y 55 de `video_app.js`.
5. **Defaults**: `stampEnabled: true`, `frameEnabled: false`, caption off; sin 16:9 en foto (solo `9:16 Historia`).
6. **Servicio de la app**: PWA estática sin build. No introducir npm/Node.
7. **Encoding**: preservar UTF-8 con acentos.
8. **Entrada neutral**: la foto debe abrir intacta, `NATURAL`, con las herramientas visibles.
9. **Cajones**: cabecera + ✕, apertura/cierre suave; Estilos mantiene el cajón abierto al seleccionar.
10. **No commitear** desde el repo raíz `D:\Aplicaciones`; usar `git -C "BlueDot.APP"`.

---

## 8. Gotchas de pruebas en navegador

- `#preview-canvas` es **WebGL**: `getContext('2d').getImageData` devuelve `null`. Para medir píxeles:
  1. Abrir `#layers-drawer-btn`.
  2. Pulsar `#layer-add-paint-btn`.
  3. Muestrear `#layer-composite-canvas` con `getContext('2d')`.
- El `#file-input` está oculto: poner `style.display='block'`, subir, restaurar.
- El botón de compartir del panel es `#ai-ideas-share-btn` (no `#ai-ideas-share`).
- El servidor local puede morir; comprobar `http://127.0.0.1:8080/` antes de cada ronda.
- Para errores de consola, usar la herramienta de browser con `level: "error"`; el objetivo es 0.
- Tras cambiar `app.js`/`styles.css`/`index.html`, recargar con `ignoreCache: true` para no pelear con el service worker.

---

## 9. Checklist de smoke test

1. Cargar app → inicio espacial correcto.
2. `Editar Fotos` → subir foto → `NATURAL`, nada seleccionado, herramientas ocultas.
3. Toque corto en la foto → aparecen herramientas.
4. `IA` → panel de ideas abierto, cajón IA cerrado, idea activa marcada.
5. Seleccionar otra idea → se marca, el panel sigue abierto.
6. `Ajustes IA %` → panel se cierra, cajón IA se abre.
7. Exposición `+1 EV` → cambio visible y etiqueta `1.0 EV`.
8. Temperatura `+60` → tono más cálido, etiqueta `+60`.
9. `Espejo ↔` → botón `is-active`, imagen volteada.
10. Flecha izquierda → deshace 1 edición; flecha derecha → rehace.
11. Reset superior derecho → vuelve a `NATURAL` y fija nueva línea base.
12. `Estilos` → tira dentro del cajón, desliza, selecciona y el cajón sigue abierto.
13. `Capas` → `Fusión` dentro; `+ Pintura`; deshacer/limpiar.
14. `Marco` → marfil/negro + título opcional.
15. `Encuadre` → `Orig`, `4:5 V`, `5:4 H`, `9:16 Historia`.
16. `Compartir ↗` del panel IA → exporta, muestra hoja de listo, sin errores.
17. Export con capa + máscara + espejo → sin ajustes perdidos ni máscara desalineada (tras fix 6.1).
18. Editor de vídeo → cromado marfil correcto.
19. `validar_v13.py` → `54/54`.
20. `sw.js` → `CACHE_NAME` actualizado si tocaron assets.

---

## 10. Referencias rápidas

### `index.html`

| Elemento | Línea aprox. |
|---|---:|
| `#crop-drawer` | 209 |
| `#frame-drawer` | 256 |
| `#ai-ideas-panel` | 178 |
| `#ai-drawer` | 323 |
| Sliders de tono manual | 363–427 |
| `#style-drawer` | 429 |
| `#fx-drawer` | 451 |
| `#layers-drawer` | 505 |
| Raíl de 7 recuadros | 596–602 |

### `app.js`

| Función / bloque | Línea aprox. |
|---|---:|
| `updateHeaderControls` | ~980–1010 |
| `baseOpts` de preview | ~1313 |
| `applyNeutralEntry` | ~1928 |
| `hideAiIdeasPanel` / `showAiIdeasPanel` | ~1910–1960 |
| Panel IA handlers | ~2149–2169 |
| `MANUAL_TONE_SLIDERS` | ~2173 |
| `syncManualToneSliders` | ~2187 |
| Espejo | ~2213 |
| `exportCurrentPhoto` | ~2965 |
| `EDIT_HISTORY_KEYS` | ~3031 |
| `resetCurrentPhotoAdjustments` | ~3194 |

### `webgl_engine.js`

| Elemento | Línea aprox. |
|---|---:|
| Uniforms manuales | 853–864 |
| `applyManualTone` | 1783 |
| Aplicación en `main` | 1979–1988 |
| Lookups en `createGLPipeline` | 2121–2132 |
| `applyManualToneUniforms` | 2338 |
| `applyLookUniforms` | 2356 |

### `styles.css`

| Sección | Línea aprox. |
|---|---:|
| Tema marfil del editor de foto | 2415 |
| Rediseño del editor / opciones al seleccionar | 2619 |
| Iconografía lineal de los 7 recuadros | 2710 |
| Feedback táctil / hover / focus | 2739 |
| Panel de ideas IA | 2866 |

### `layer_compositor.js`

| Elemento | Línea aprox. |
|---|---:|
| `ADJUSTMENT_KEYS` | 19 |
| `defaultSettings` | 30 |
| `neutralAdjustmentSettings` | 59 |
| `copySettingsFrom` | 88 |
| `createAdjustmentLayer` | 98 |
| `syncActiveLayerFromPhoto` | 174 |
| `hasActiveMultiLayers` | 199 |
| `compositePreview` | 276 |
| `compositeExport` | 397 |
| `global.BlueDotLayers` | 517 |

---

## 11. Mensaje sugerido para retomar con el usuario

> Ya está el motor de tono manual, el flujo IA de un toque, el historial, el espejo y el acabado táctil. Queda pendiente el rediseño visual basado en tu captura: no puedo ver imágenes, así que necesito que me describas los colores, la forma de los controles, la distribución, la tipografía y el espaciado que quieres. Mientras tanto puedo cerrar el bug de exportación con capas para que ningún ajuste se pierda.

---

## 12. Comandos rápidos

```powershell
# Estado
git -C "D:\Aplicaciones\BlueDot.APP" status --short

# Servidor
cd "D:\Aplicaciones\BlueDot.APP"
python server_qr.py

# Validación
python "D:\Aplicaciones\BlueDot.APP\validar_v13.py"

# Diff
git -C "D:\Aplicaciones\BlueDot.APP" diff --stat
```

---

**Fin del handoff.**

## 13. Estado de IA online (2026-12-03)

- `bluedot_ai.js` conecta el análisis de foto y extrae 4 fotogramas representativos de vídeo cuando hay internet; sin conexión conserva el motor local.
- El botón `IA rápida` en vídeo aplica la primera receta cloud y permite recorrer las siguientes pulsando otra vez.
- La función `bluedot-ai` está desplegada en el proyecto Supabase `BlueDot` (`xaysmwicqyfbknoustux`) y `verify_jwt` está desactivado en la capa heredada; la función valida la clave publicable con `withSupabase({ auth: 'publishable' })`.
- El secreto existe con el nombre `openAI_api_key`; el código admite ese nombre y el estándar `OPENAI_API_KEY`. No registrar ni copiar el valor.
- Validación de endpoint sin coste: HTTP 400 esperado para una solicitud sin fotogramas, lo que confirma que la petición llega al handler.
- Prueba de modelo: Supabase llegó a OpenAI, pero OpenAI respondió que la cuenta no tiene créditos disponibles. La UI presenta un mensaje en español y mantiene las ideas locales. Para activar análisis cloud, el usuario debe añadir crédito a la cuenta de OpenAI; no pedir ni recibir la clave por chat.
- Selector de idioma: `i18n.js` traduce la interfaz española al inglés, incluyendo textos dinámicos y ayudas accesibles; `bluedot-language` persiste el idioma elegido.
- Última caché: `bluedot-v79` (vigilancia recursiva Sony, revelado RAW local con FlashRaw e inclusión de recortes de vídeo horizontales y verticales).
