/* BlueDot bilingual interface: Spanish source copy with natural English UI. */
(function () {
  'use strict';

  const COPY = {
    'Tu historia en un instante.': 'Your story, in an instant.',
    'Foto': 'Photo', 'Vídeo': 'Video', 'Desde cámara': 'From camera',
    'Película': 'Film', 'PELÍCULA': 'FILM', 'Mate': 'Matte', 'MATE': 'MATTE',
    'Cambiar carpeta': 'Change folder', 'Conectar cámara': 'Connect camera', 'Permitir carpeta': 'Allow folder',
    'Selecciona la carpeta de Transfer & Tagging para importar las fotos nuevas, incluso dentro de subcarpetas.': 'Select the Transfer & Tagging folder to import new photos, including those in subfolders.',
    'La selección automática de carpetas requiere Chrome/Chromium compatible.': 'Automatic folder monitoring requires a compatible Chrome/Chromium browser.',
    'Importar fotos': 'Import photos',
    'Este navegador no vigila carpetas FTP. Usa Foto para elegir imágenes del dispositivo.': 'This browser cannot watch FTP folders. Use Photo to choose images from your device.',
    'Este navegador no puede vigilar carpetas; elige una foto para importarla.': 'This browser cannot watch folders; choose a photo to import it.',
    'Permite el acceso a la carpeta para recibir fotos.': 'Allow folder access to receive photos.',
    'No se pudo cambiar la carpeta FTP': 'Could not change the FTP folder',
    'Foto recibida y añadida al carrete': 'Photo received and added to the filmstrip',
    'RAW · revelado avanzado': 'RAW · advanced development', 'RAW · resolución completa': 'RAW · full resolution',
    'RAW · vista de cámara': 'RAW · camera preview',
    'Revelando RAW con calidad avanzada…': 'Developing RAW with advanced quality…',
    'Revelando RAW a resolución completa…': 'Developing RAW at full resolution…',
    'Cómo conectar la cámara': 'Connect your camera',
    'en BlueDot, toca Desde cámara y elige una vez la carpeta principal': 'in BlueDot, tap From camera and choose the main folder once',
    'BlueDot buscará fotos nuevas también dentro de sus subcarpetas.': 'BlueDot will also look for new photos inside its subfolders.',
    'Usa Transfer & Tagging como servidor FTP. Para la Sony α7R III, copia sus datos de conexión y selecciona Secure Protocol = Off. Después de fotografiar, envía las imágenes desde FTP Transfer.': 'Use Transfer & Tagging as the FTP server. For the Sony α7R III, copy its connection details and set Secure Protocol = Off. After taking photos, send the images from FTP Transfer.',
    'Usa una red privada, como el punto de acceso del teléfono; FTP sin seguridad no cifra las credenciales ni las imágenes.': 'Use a private network, such as your phone hotspot; unencrypted FTP does not protect your login or photos.',
    'transfiere la foto con una app receptora compatible con FTPS y después toca': 'transfer the photo with an FTPS-compatible receiver app, then tap',
    'La cámara y el teléfono deben estar conectados a la misma red. Mantén BlueDot en primer plano mientras recibes fotos.': 'The camera and phone must be on the same network. Keep BlueDot in the foreground while receiving photos.',
    'Aplicar a todas': 'Apply to all', 'IA · STREET': 'AI · STREET', 'ANTES · ORIGINAL': 'BEFORE · ORIGINAL',
    'Mantén pulsado para ver original · Pellizca para zoom': 'Press and hold to see the original · Pinch to zoom',
    '✦ Ideas IA para tu foto': '✦ AI ideas for your photo', 'Ajustes IA': 'AI settings', 'Compartir ↗': 'Share ↗',
    'JPEG original': 'Original JPEG', 'Exportar JPEG original': 'Export original JPEG',
    'Fuerza artística': 'Creative strength',
    'Tipo de edición': 'Edit type', 'Fauna': 'Wildlife', 'Calle': 'Street', 'Antes': 'Before',
    'Intensidad de fauna': 'Wildlife strength', 'Corregir sujeto': 'Correct subject',
    'Sugerir con IA': 'Suggest with AI', 'Segundo estilo': 'Second look',
    'Intensidad de mezcla': 'Mix strength', 'Exportar vídeo': 'Export video',
    'Vídeo listo': 'Video ready', 'Toca para compartir o guardar.': 'Tap to share or save.',
    'Guárdalo y compártelo desde tu galería.': 'Save it and share it from your gallery.',
    '1:1 Cuadrado': '1:1 Square', 'Calidad: Master 4K': 'Quality: 4K master', 'Calidad: Redes HD': 'Quality: Social HD',
    'Formato': 'Format', 'Grano': 'Grain', 'Reducción de ruido': 'Noise reduction',
    'Ojos': 'Eyes', 'Marcar ojos': 'Mark eyes', 'Detectar ojos': 'Detect eyes',
    'Detalle en ojos': 'Eye detail', 'Pincel local': 'Local brush',
    'Acabados artísticos': 'Creative finishes',
    'Fauna editorial': 'Editorial wildlife', 'Barrido de acción': 'Action panning',
    'Atardecer de película': 'Cinematic sunset', 'Doble exposición': 'Double exposure',
    'Detalle en el sujeto, fondo más profundo y luz cálida.': 'Subject detail, deeper background and warm light.',
    'Desenfoque direccional en el fondo con el sujeto protegido.': 'Directional background blur with subject protection.',
    'Cielo malva, horizonte cálido y detalle en el primer plano.': 'Mauve skies, a warm horizon and foreground detail.',
    'Mezcla una segunda foto dentro de la silueta estimada.': 'Blend a second photo inside the estimated silhouette.',
    'Segunda foto añadida a la fusión': 'Second photo added to the blend',
    'Usa el botón Inicio para salir del editor.': 'Use the Home button to leave the editor.',
    'Un click aplica los ajustes · después toca la foto para editar a mano': 'One tap applies the edit · then tap the photo to edit manually',
    '✦ Receta IA': '✦ AI recipe', 'Aplicar': 'Apply', 'Encuadre': 'Crop', 'Orig': 'Original', '4:5 V': '4:5 Portrait',
    '5:4 H': '5:4 Landscape', '9:16 Historia': '9:16 Story', 'Reset': 'Reset', 'Espejo ↔': 'Mirror ↔', 'Zoom': 'Zoom',
    'Enderezar': 'Straighten', 'Exportar': 'Export', 'Redes HD': 'Social HD', 'Full 42MP': 'Full 42 MP', 'Master PNG': 'Master PNG',
    'Marca': 'Branding', 'Sello BlueDot': 'BlueDot mark', 'Sello BlueDot ✓': 'BlueDot mark ✓', 'Logo PNG': 'PNG logo',
    'Logo PNG ✓': 'PNG logo ✓', '✕ Logo': '✕ Logo', 'Marco': 'Frame', 'Marco ✓': 'Frame ✓', 'Marco EXIF': 'EXIF frame',
    'Marfil #F4F1EA': 'Ivory #F4F1EA', 'Negro #0B0C0D': 'Black #0B0C0D',
    'El marco acompaña la exportación con los datos EXIF de la foto.': 'The exported frame includes the photo’s EXIF details.',
    'Mezcla': 'Blend', 'Combinar:': 'Blend:', 'Segundo filtro': 'Second look', 'Nitidez': 'Sharpness',
    'Nitidez: — · Ruido: —': 'Sharpness: — · Noise: —', '🖌 Pintar': '🖌 Paint', 'Borrador': 'Eraser', 'Toda la foto': 'Entire photo',
    'Limpiar': 'Clear', 'Súper-Nitidez': 'Super Sharpness', 'Anti-Movimiento': 'Motion Recovery', 'Antiruido': 'Denoise',
    'Edición IA': 'AI editing', '✦ IA Auto': '✦ Auto AI', '✦ Luz': '✦ Light', '☾ Dark': '☾ Dark', 'OFF': 'OFF', 'B&N': 'B&W',
    '✦ IA Luz': '✦ AI Light', '☾ IA Dark': '☾ AI Dark', 'Color': 'Color', 'Relieve 3D Sujeto': '3D Subject Depth',
    'Drama Cielo/Suelo': 'Sky / Ground Drama', 'Resplandor Orton': 'Orton Glow', 'Exposición manual': 'Manual exposure',
    'Exposición': 'Exposure', 'Contraste': 'Contrast', 'Sombras': 'Shadows', 'Altas luces': 'Highlights',
    'Balance de blancos': 'White balance', 'Temperatura': 'Temperature', 'Tinte': 'Tint', 'Matiz': 'Tint',
    'Color selectivo': 'Selective color', 'Amarillos (cálidos)': 'Warm tones', 'Azules (fríos)': 'Cool tones',
    'Curvas': 'Tone curves', 'Negros': 'Blacks', 'Blancos': 'Whites', 'Gamma': 'Gamma', 'Estilos': 'Looks', 'Estilo': 'Look',
    'Ninguno': 'None', 'Efectos': 'Effects', '✦ IA Idea': '✦ AI idea', 'Glow': 'Glow', 'Motion Blur': 'Motion blur',
    'HDR': 'HDR', 'Film': 'Film', 'Grain': 'Grain', 'Dreaming': 'Dream glow', 'Orton': 'Orton', 'Gaussian': 'Gaussian blur',
    'Double Exp': 'Double exposure', '🧹 Eliminar': '🧹 Remove', 'Cantidad': 'Amount', 'Glow (Pro-Mist)': 'Glow (Pro-Mist)',
    'Reset FX': 'Reset effects', 'Ángulo Motion': 'Motion angle', '+ 2ª foto (Doble Exp)': '+ Second photo (double exposure)',
    'Eliminar cosas': 'Remove objects', '↶ Deshacer': '↶ Undo', 'Restaurar': 'Restore', '0 borrados': '0 removed',
    'Tamaño pincel borrar': 'Eraser size', 'Capas': 'Layers', '+ Ajuste': '+ Adjustment', '+ Foto': '+ Photo',
    '+ Pintura': '+ Paint', 'Duplicar': 'Duplicate', 'Eliminar': 'Delete', 'Fusión: Normal': 'Blend mode: Normal',
    '🖌 Máscara': '🖌 Mask', 'Limpiar Máscara': 'Clear mask', 'Pintura': 'Paint', '🖌 Pintar': '🖌 Paint',
    '↩ Deshacer': '↩ Undo', 'Tamaño brocha': 'Brush size', 'Opacidad de capa': 'Layer opacity',
    'Fusión de dos fotos': 'Photo blend', '+ 2ª foto': '+ Second photo', 'Quitar': 'Remove', 'Sujeto Nítido': 'Sharp subject',
    'Estelas': 'Trails', 'Suave': 'Soft', 'Oscuro': 'Dark', 'Mezcla fotos': 'Photo blend', 'Caption EXIF': 'EXIF caption',
    'Naturaleza / Fauna': 'Nature / Wildlife', 'Minimal / Calle': 'Minimal / Street', 'Luz & Atmósfera': 'Light & Atmosphere',
    'Texto libre': 'Custom text', 'Desactivar': 'Turn off', '+ EXIF': '+ EXIF', 'IA': 'AI', 'Manual': 'Manual',
    'Efectos': 'Effects', 'Nitidez': 'Sharpness', 'Mezcla': 'Blend', 'Compartir Redes HD / Guardar': 'Share Social HD / Save',
    'Todas': 'All', 'EDITOR DE VÍDEO': 'VIDEO EDITOR', 'IA rápida': 'Quick AI', 'Auto / PP Off': 'Auto / PP Off',
    'Giro 0°': 'Rotate 0°', 'CINE · AUTO · 1.0×': 'CINE · AUTO · 1.0×',
    '16:9 Horizontal': '16:9 Landscape', '9:16 Vertical': '9:16 Portrait',
    '4:5 Vertical': '4:5 Portrait', '5:4 Horizontal': '5:4 Landscape',
    'Arrastra para reencuadrar · Gira con el botón de arriba · Mantén pulsado para original': 'Drag to reframe · Rotate with the button above · Press and hold for the original',
    'CLIP 00:00.0': 'CLIP 00:00.0', '⟦ Marcar inicio': '⟦ Mark start', 'Marcar fin ⟧': 'Mark end ⟧',
    'Restablecer': 'Reset', '✦ IA Auto Balance': '✦ AI Auto Balance', 'Dream / Glow': 'Dream / Glow',
    'Estabilizador IBIS 6%': 'IBIS stabilizer 6%', 'Reset giro/recorte': 'Reset rotate / crop',
    'Calidad: Redes 1080p': 'Quality: Social 1080p', 'Calidad: Master 4K 60fps': 'Quality: 4K 60 fps Master',
    'Intensidad': 'Strength', 'Zoom recorte': 'Crop zoom', 'Ajustes de color': 'Color adjustments', 'Saturación': 'Saturation',
    'Exportar y Compartir en Instagram': 'Export and Share to Instagram', 'Procesando resolución completa…': 'Processing full resolution…',
    'Foto lista en máxima calidad': 'Your photo is ready in full quality', 'Toca para abrir Instagram o guardar en tu galería.': 'Tap to open the share menu or save to your device.',
    'Abrir menú Compartir': 'Open share menu', 'Guardar archivo': 'Save file', 'Cancelar': 'Cancel',
    'Volver al inicio': 'Back to home', 'Elegir otras fotos': 'Choose more photos', 'Restaurar ajustes de la foto': 'Reset photo edits',
    'Restaurar ajustes': 'Reset edits', 'Deshacer la última edición': 'Undo the last edit', 'Rehacer la edición deshecha': 'Redo the last edit',
    'Cerrar ideas': 'Close ideas', 'Otra sugerencia': 'Another suggestion', 'Cerrar sugerencia': 'Close suggestion',
    'Fotos cargadas': 'Loaded photos', 'Cerrar panel': 'Close panel', 'Título corto opcional…': 'Optional short title…',
    'Título corto opcional para el marco': 'Optional frame title', 'Color de brocha': 'Brush color', 'Herramientas de edición': 'Editing tools',
    'Marco Editorial EXIF opcional': 'Optional editorial EXIF frame', 'Generador de Caption opcional': 'Optional caption generator',
    'Generador de Caption para Instagram': 'Instagram caption generator', 'Escribe tu caption para Instagram…': 'Write your Instagram caption…',
    'Elegir otro vídeo': 'Choose another video', 'Ajustes rápidos de vídeo': 'Quick video controls', 'Girar vídeo 90 grados': 'Rotate video 90 degrees',
    'Reproducir o pausar': 'Play or pause', 'Vídeos cargados': 'Loaded videos', 'Recorte y reproducción': 'Trim and playback',
    'Inicio del clip': 'Clip start', 'Fin del clip': 'Clip end', 'Recorte rápido': 'Quick trim',
    'IA y Óptica para vídeo': 'AI and optics for video', 'Estilos cinematográficos': 'Cinematic looks',
    'Vigilar carpeta de cámara e importar las fotos nuevas': 'Watch the camera folder and import new photos',
    'Importar fotos nuevas desde la carpeta que recibe las transferencias FTP': 'Import new photos from the folder receiving camera transfers',
    'La foto llega intacta, NATURAL': 'Your photo stays untouched, NATURAL',
    'Exportar Master PNG / Guardar': 'Export Master PNG / Save',
    'Exportar Full 42MP / Guardar': 'Export Full 42 MP / Save',
    'Guardar vídeo': 'Save video', 'Guardar archivo PNG': 'Save PNG file', 'Guardar archivo JPEG': 'Save JPEG file',
    'Toca para abrir Instagram Reels/Feed o guardar en tu dispositivo.': 'Tap to share to Instagram Reels or Feed, or save to your device.',
    'Toca para abrir Instagram, WhatsApp o guardar en tu galería.': 'Tap to share to Instagram or WhatsApp, or save to your device.',
    'Toca para abrir Instagram o guardar en tu galería.': 'Tap to share to Instagram or save to your device.',
    'Redes HD: resolución y nitidez óptimas para IG/WhatsApp': 'Social HD: optimized resolution and sharpness for Instagram and WhatsApp',
    'Resolución original: JPEG al 100%': 'Original resolution: 100% JPEG',
    'Master PNG: resolución 42.4 MP completa sin compresión': 'Master PNG: full 42.4 MP resolution, lossless',
    'Selecciona archivos de vídeo MP4 o MOV.': 'Choose MP4 or MOV video files.',
    'Recorte restablecido al vídeo completo': 'Trim reset to the full video',
    'Velocidad normal 1.0× (con audio)': 'Normal speed 1.0× (with audio)',
    'IA rápida local aplicada. Con internet tendrás sugerencias artísticas extra.': 'Quick local AI applied. Connect to the internet for additional creative suggestions.',
    'IA rápida local aplicada.': 'Quick local AI applied.',
    'Analizando cuatro momentos del vídeo…': 'Analyzing four moments from the video…',
    'No se pudo exportar el vídeo': 'Could not export the video', 'Vigilancia FTP detenida': 'Camera folder watch stopped',
    'Abriendo vídeo…': 'Opening video…',
    'Restaurando vista previa…': 'Restoring preview…',
    'El navegador no puede leer este vídeo. Prueba con un MP4 H.264.': 'The browser cannot read this video. Try an H.264 MP4.',
    'No se pudo leer el vídeo. Vuelve a elegirlo.': 'Could not read the video. Select it again.',
    'El vídeo tardó demasiado en abrirse. Vuelve a elegirlo o prueba con un clip corto.': 'The video took too long to open. Select it again or try a shorter clip.',
    'No se pudo abrir el editor de vídeo. Cierra BlueDot y vuelve a abrirlo.': 'Could not open the video editor. Close and reopen BlueDot.',
    'No se pudo mostrar el vídeo. Vuelve a abrir BlueDot o prueba con un clip corto.': 'Could not display the video. Reopen BlueDot or try a shorter clip.',
    'No se pudo leer la duración del vídeo. Prueba con otro archivo.': 'Could not read the video duration. Try another file.',
    'No se pudo reproducir este vídeo.': 'Could not play this video.',
    'Permiso de carpeta FTP revocado': 'Camera folder permission was revoked', 'No se pudo abrir la carpeta FTP': 'Could not open the camera folder',
    'Disponible en Chrome Android / HTTPS con soporte de carpetas locales.': 'Available in Chrome on Android and supported browsers over HTTPS.',
    'Exportación en tiempo real: mantén BlueDot abierto y la pantalla activa': 'Exporting in real time: keep BlueDot open and your screen on',
    'Toca la foto para editar a mano': 'Tap the photo to edit manually', 'Toca la foto para ver las herramientas': 'Tap the photo to see the editing tools',
    'Ajustes de la foto restaurados': 'Photo edits restored', 'Estilo quitado — foto natural': 'Look removed — natural photo',
    'Efectos creativos reiniciados': 'Creative effects reset', 'Nada que deshacer': 'Nothing to undo', 'Edición deshecha': 'Edit undone',
    'Nada que rehacer': 'Nothing to redo', 'Edición rehecha': 'Edit redone', 'Caption copiado para Instagram': 'Caption copied for Instagram',
    'Pinta con el dedo sobre la foto ✏️': 'Paint on the photo with your finger ✏️',
    'Crea una capa de pintura primero (+ Pintura)': 'Create a paint layer first (+ Paint)', 'Brocha desactivada': 'Brush off',
    'Logo PNG guardado para tus exportaciones': 'PNG logo saved for your exports', 'Emblema BlueDot restaurado': 'BlueDot logo restored',
    'No se pudieron cargar las fotos': 'Could not load the photos', 'Error al exportar la foto': 'Could not export the photo',
    'Error al exportar el lote': 'Could not export the batch', 'No se pudo cargar el logo PNG': 'Could not load the PNG logo',
    'No se pudo procesar el borrado': 'Could not process object removal', 'WebGL no compatible': 'WebGL is not supported',
    'Cargando imagen de capa…': 'Loading layer image…'
  };

  const PATTERNS = [
    [/^Giro ([-+]?\d+)°$/, 'Rotate $1°'],
    [/^Vídeo listo para Instagram$/, 'Video ready to share'],
    [/^Vídeo guardado: (.+)$/, 'Video saved: $1'],
    [/^Foto guardada correctamente$/, 'Photo saved'],
    [/^Vídeo guardado correctamente$/, 'Video saved'],
    [/^Procesando foto (\d+) de (\d+)…$/, 'Processing photo $1 of $2…'],
    [/^Componiendo capa (\d+)\/(\d+): (.+)…$/, 'Composing layer $1/$2: $3…'],
    [/^Vigilando "(.+)" cada 2 s…$/, 'Watching "$1" every 2 s…'],
    [/^FTP · Nuevo archivo: (.+)$/, 'FTP · New file: $1'],
    [/^Recibiendo: (.+)$/, 'Receiving: $1'],
    [/^Foto lista en (.+)$/, 'Photo ready · $1'],
    [/^(\d+) fotos listas en (.+)$/, '$1 photos ready · $2'],
    [/^([0-9]+) fotos guardadas \((.+)\)$/, '$1 photos saved ($2)'],
    [/^([0-9]+) fotos recibidas y añadidas al carrete$/, '$1 photos received and added to the filmstrip'],
    [/^Perfil cámara: (.+)$/, 'Camera profile: $1'],
    [/^Orientación del vídeo: ([-+]?\d+)°$/, 'Video rotation: $1°'],
    [/^Inicio del clip: (.+)$/, 'Clip start: $1'],
    [/^Fin del clip: (.+)$/, 'Clip end: $1'],
    [/^Cámara lenta (.+) \(audio silenciado\)$/, 'Slow motion $1 (audio muted)'],
    [/^✦ IA Auto Balance: (.+)$/, '✦ AI Auto Balance: $1'],
    [/^(.+): arrastra sobre el vídeo para reencuadrar$/, '$1: drag on the video to reframe'],
    [/^✦ (.+) aplicado a (\d+) fotos$/, '✦ $1 applied to $2 photos'],
    [/^([0-9]+) fotos guardadas.*$/, '$1 photos saved'],
    [/^([0-9]+) borrados?$/, '$1 removed'],
    [/^([0-9]+) /, '$1 / ']
  ];

  const REVERSE = Object.create(null);
  Object.keys(COPY).forEach((es) => { REVERSE[COPY[es]] = es; });
  const STORAGE_KEY = 'bluedot-language';
  let language = 'es';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'es') language = saved;
  } catch (_) {}

  const textSource = new WeakMap();
  const textOutput = new WeakMap();
  const textLanguage = new WeakMap();
  const attrSource = new WeakMap();
  const attrOutput = new WeakMap();
  const attrLanguage = new WeakMap();
  let applying = false;

  function translatePattern(value, lang) {
    if (lang === 'en') {
      for (const [pattern, replacement] of PATTERNS) {
        const match = value.match(pattern);
        if (match) return replacement.replace(/\$(\d+)/g, (_, i) => translate(match[Number(i)], lang).trim());
      }
    } else {
      const reversePatterns = [
        [/^Rotate ([-+]?\d+)°$/, 'Giro $1°'],
        [/^([0-9]+) photos received and added to the filmstrip$/, '$1 fotos recibidas y añadidas al carrete'],
        [/^Video saved: (.+)$/, 'Vídeo guardado: $1'],
        [/^Processing photo (\d+) of (\d+)…$/, 'Procesando foto $1 de $2…'],
        [/^Composing layer (\d+)\/(\d+): (.+)…$/, 'Componiendo capa $1/$2: $3…'],
        [/^Watching "(.+)" every 2 s…$/, 'Vigilando "$1" cada 2 s…'],
        [/^FTP · New file: (.+)$/, 'FTP · Nuevo archivo: $1'],
        [/^Receiving: (.+)$/, 'Recibiendo: $1'],
        [/^([0-9]+) photos saved$/, '$1 fotos guardadas'],
        [/^Photo ready · (.+)$/, 'Foto lista en $1'],
        [/^([0-9]+) photos ready · (.+)$/, '$1 fotos listas en $2'],
        [/^Camera profile: (.+)$/, 'Perfil cámara: $1'],
        [/^Video rotation: ([-+]?\d+)°$/, 'Orientación del vídeo: $1°'],
        [/^Clip start: (.+)$/, 'Inicio del clip: $1'],
        [/^Clip end: (.+)$/, 'Fin del clip: $1'],
        [/^Slow motion (.+) \(audio muted\)$/, 'Cámara lenta $1 (audio silenciado)'],
        [/^✦ AI Auto Balance: (.+)$/, '✦ IA Auto Balance: $1'],
        [/^(.+): drag on the video to reframe$/, '$1: arrastra sobre el vídeo para reencuadrar'],
        [/^✦ (.+) applied to (\d+) photos$/, '✦ $1 aplicado a $2 fotos']
      ];
      for (const [pattern, replacement] of reversePatterns) {
        const match = value.match(pattern);
        if (match) return replacement.replace(/\$(\d+)/g, (_, i) => translate(match[Number(i)], lang).trim());
      }
    }
    return value;
  }

  function translate(value, lang) {
    const clean = value.trim();
    if (!clean) return value;
    let translated = lang === 'en' ? (COPY[clean] || translatePattern(clean, lang)) : (REVERSE[clean] || translatePattern(clean, lang));
    if (translated === clean) return value;
    const lead = value.match(/^\s*/)[0];
    const tail = value.match(/\s*$/)[0];
    return lead + translated + tail;
  }

  function visitText(node, externalChange) {
    if (node.parentElement && node.parentElement.closest('[data-no-translate]')) return;
    const current = node.nodeValue;
    if (textOutput.get(node) === current && textLanguage.get(node) === language) return;
    const source = externalChange || !textSource.has(node) ? current : textSource.get(node);
    textSource.set(node, source);
    const output = translate(source, language);
    textOutput.set(node, output);
    textLanguage.set(node, language);
    if (output !== current) node.nodeValue = output;
  }

  const TRANSLATABLE_ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt'];
  function visitElement(el) {
    const isLanguageToggle = el.matches('[data-language-toggle]');
    for (const name of TRANSLATABLE_ATTRIBUTES) {
      if (isLanguageToggle && (name === 'aria-label' || name === 'title')) continue;
      if (!el.hasAttribute(name)) continue;
      let sources = attrSource.get(el);
      let outputs = attrOutput.get(el);
      let languages = attrLanguage.get(el);
      if (!sources) {
        sources = {}; attrSource.set(el, sources);
        outputs = {}; attrOutput.set(el, outputs);
        languages = {}; attrLanguage.set(el, languages);
      }
      const current = el.getAttribute(name);
      if (outputs[name] === current && languages[name] === language) continue;
      const source = Object.prototype.hasOwnProperty.call(sources, name) ? sources[name] : current;
      sources[name] = source;
      const output = translate(source, language);
      outputs[name] = output;
      languages[name] = language;
      if (output !== current) el.setAttribute(name, output);
    }
    if (isLanguageToggle) {
      const code = el.querySelector('[data-language-code]');
      if (code && code.textContent !== language.toUpperCase()) code.textContent = language.toUpperCase();
      const label = language === 'es' ? 'Cambiar a English' : 'Switch to Español';
      const title = language === 'es' ? 'Cambiar idioma' : 'Change language';
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
      if (el.getAttribute('title') !== title) el.setAttribute('title', title);
    }
  }

  function visitTree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { visitText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) visitElement(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(parent.tagName) || parent.closest('[data-no-translate]')) continue;
      visitText(node);
    }
    if (root.nodeType === Node.ELEMENT_NODE) {
      root.querySelectorAll(TRANSLATABLE_ATTRIBUTES.map((a) => `[${a}]`).join(',')).forEach(visitElement);
      root.querySelectorAll('[data-language-toggle]').forEach(visitElement);
    } else {
      root.querySelectorAll('[data-language-toggle]').forEach(visitElement);
    }
  }

  function setLanguage(next) {
    if (next !== 'en' && next !== 'es') return;
    language = next;
    applying = true;
    document.documentElement.lang = language;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = language === 'es'
      ? 'BlueDot: editor móvil de fotos y vídeo.'
      : 'BlueDot: a mobile photo and video editor.';
    visitTree(document.body);
    try { localStorage.setItem(STORAGE_KEY, language); } catch (_) {}
    document.dispatchEvent(new CustomEvent('bluedot-language-change', { detail: { language } }));
    applying = false;
  }

  document.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-language-toggle]');
    if (toggle) setLanguage(language === 'es' ? 'en' : 'es');
  });

  document.documentElement.lang = language;
  document.addEventListener('DOMContentLoaded', () => {
    setLanguage(language);
    const observer = new MutationObserver((records) => {
      if (applying) return;
      applying = true;
      for (const record of records) {
        if (record.type === 'characterData') visitText(record.target, true);
        else {
          record.addedNodes && record.addedNodes.forEach((node) => visitTree(node));
        }
      }
      applying = false;
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }, { once: true });

  window.BlueDotI18n = {
    getLanguage: () => language,
    setLanguage,
    t: (value) => translate(String(value), language)
  };
})();
