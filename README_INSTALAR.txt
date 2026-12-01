====================================================================
  BLUEDOT · GUÍA RÁPIDA DE INSTALACIÓN
====================================================================

1. MODO RÁPIDO POR WI-FI LOCAL (DESDE TU PC)
--------------------------------------------------------------------
- Haz doble clic en: abrir_en_celular.bat
- Se abrirá una ventana con un código QR y una dirección tipo:
  http://192.168.1.XX:8080
- Escanea el QR con la cámara de tu iPhone o Android (conectado al
  mismo Wi-Fi que tu PC).
- Si Windows Firewall pide permiso, marca "Redes privadas" y pulsa
  "Permitir acceso".

NOTA IMPORTANTE SOBRE HTTPS Y MODO OFFLINE:
Los navegadores móviles (especialmente Safari en iOS y Chrome en
Android) solo activan el Service Worker (modo 100% sin internet) y la
instalación PWA completa cuando la app se abre bajo HTTPS.
Para tener tu propia URL HTTPS permanente gratis y sin depender de
tener la PC encendida, usa una de estas dos opciones de 30 segundos:


2. URL PERMANENTE GRATIS EN 30 SEGUNDOS — NETLIFY DROP (RECOMENDADO)
--------------------------------------------------------------------
1. Entra desde tu navegador a: https://app.netlify.com/drop
2. Arrastra la carpeta completa del proyecto dentro del recuadro de
   Netlify Drop.
3. En segundos obtendrás una dirección HTTPS permanente (ej.
   https://bluedot-app.netlify.app).
4. Ábrela una vez en tu iPhone o Android e instálala en tu pantalla
   de inicio. A partir de ahí funcionará 100% SIN INTERNET, con
   Web Share directo a Instagram y para siempre.


3. ALTERNATIVA GRATIS — GITHUB PAGES
--------------------------------------------------------------------
1. Crea un repositorio público en GitHub (ej. "bluedot").
2. Sube todo el contenido de la carpeta del proyecto a la rama
   main (asegurándote de que index.html quede en la raíz).
3. Ve a Settings -> Pages -> Deploy from a branch (main / root).
4. En ~1 minuto tendrás tu enlace HTTPS permanente en:
   https://tu-usuario.github.io/bluedot/


4. CÓMO INSTALAR EN LA PANTALLA DE INICIO (100% OFFLINE)
--------------------------------------------------------------------
- iPhone (Safari):
  Abre la URL HTTPS -> toca el botón Compartir (cuadro con flecha
  hacia arriba) -> "Añadir a pantalla de inicio" -> "Añadir".

- Android (Chrome):
  Abre la URL HTTPS -> toca el menú (⋮) -> "Instalar aplicación" o
  "Añadir a pantalla de inicio".


5. ATAJOS Y FUNCIONES DENTRO DE BLUEDOT (FOTOS + VÍDEO)
--------------------------------------------------------------------
Al abrir la app podrás elegir en 1 toque entre "Editar Fotos" o "Editar Vídeos":

[ MODO VÍDEO · BLUEDOT VIDEO GPU PARA SONY A7R III ]
- Compatible con MP4/MOV desde iPhone, Android o Sony A7R III.
- Selectores rápidos:
    * Perfil Cámara: Auto / PP Off, Sony HLG (PP10) y Sony S-Log2 / Cine4
      con normalización de color (CST) en GPU + dithering anti-banding
      para eliminar cortes en cielos y sombras de 8-bit 4:2:0.
    * Formato: 16:9 Orig, 9:16 Reels (1080×1920) y 4:5 Feed (1080×1350),
      arrastrando horizontalmente el vídeo para reencuadrar al sujeto.
    * Velocidad: 1.0× (con audio), 0.5× y 0.25× (120fps cámara lenta).
- Recorte Inicio/Fin arrastrable sobre la línea de tiempo + mantener
  pulsado el vídeo para comparar "Antes · Original".
- "IA & Óptica": ✦ IA Auto Balance, Relieve 3D Sujeto, Resplandor Orton,
  Estabilizador IBIS (recorte suave 6%), Intensidad (0–100%) y selector
  de calidad ("Redes 1080p" vs "Master 4K 60fps" a 35 Mbps con protección
  de luces LED nocturnas).
- 12 estilos cinematográficos en vivo + Acros B&N, y exportación directa
  MP4 H.264 / WebM lista para compartir en Instagram Reels o Feed.

[ MODO FOTO · BLUEDOT 42MP RAW + JPG + CAPAS ]
- Compatible con JPG, PNG y ráfagas RAW (.ARW 42.4 MP de Sony A7R III con
  revelado lineal 14-bit, gestión estricta de memoria VRAM/RAM móvil y fallback
  para .DNG/.CR2/.CR3/.NEF/.RAF).
- Capas no destructivas ("Capas"):
    * Añade múltiples Capas de Ajuste (+ Ajuste) o Capas de Imagen (+ Foto),
      reordena con ↑/↓, duplica, oculta/muestra con ●/○, cambia modos de
      fusión (Normal, Soft Light, Screen, Multiply, Overlay), ajusta opacidad
      por capa (0–100%) y pinta máscaras locales por capa ("🖌 Máscara").
- ✦ Efectos Creativos, Modos IA y 🧹 Eliminar cosas:
    * Glow (Pro-Mist), Motion Blur direccional (+ ángulo), HDR local,
      Film 35mm, Grain manual, Dreaming pastel, Orton, Gaussian,
      Double Exposure (en 1 imagen o con 2ª foto) y 🧹 Eliminar cosas
      (pincel mágico offline multi-escala sin perder el revelado 42.4 MP).
    * Pulsa "✦ IA Idea" dentro de Efectos para que la IA detecte la escena
      y aplique combinaciones creativas automáticas ajustables de 0 a 100%.
- ✦ IA Auto + IA Luz / Dark combinables + Máscaras Espaciales (en 1 toque):
    * ✦ IA Auto analiza el histograma, contraste y escena para aplicar
      automáticamente la mejor combinación de LUT + IA Luz/Dark + Relieve 3D
      + Orton Glow en 1 toque.
    * v13 · Recuperación de altas luces: rodilla cúbica desde ~0.62 de
      luminancia con pendiente 1.0 al inicio (no aplana tonos medios) y techo
      ~0.95, con refuerzo automático en IA y en los looks más contrastados.
      Evita que carteles LED, focos y ventanas se conviertan en bloques
      blancos planos.
    * v13 · Claridad local: micro-contraste de 8 muestras en espacio de tile
      (sin costuras al exportar 42 MP) para dar relieve a piedra, metal y
      arquitectura, con refuerzo automático en modo IA.
    * v13 · Separación frío/cálido: sombras azul-cian y luces ámbar-terracota
      reforzadas en las 14 LUT, con negros más limpios y profundos; solo
      Tide Matte conserva los negros levantados de su carácter mate.
    * v14 · Interfaz editorial BlueDot:
      tira de estilos con marcos de película y nombre bajo cada fotograma,
      consola inferior con Luz, Color y Estilo siempre a mano, y 7 herramientas
      en mosaicos con icono. El verde salvia es ahora el acento principal;
      "Compartir" conserva el Warm Sand.
    * ✦ IA Luz (0–100%) y ☾ IA Dark (0–100%) combinables al mismo tiempo.
    * Relieve 3D Sujeto (0–100%): separa al sujeto del fondo con micro-contraste
      y brillo especular en ojos/plumas mientras enfría las sombras del fondo.
    * Drama Cielo/Suelo (0–100%): recupera altas luces del cielo y ancla el
      primer plano con contraste.
    * Resplandor Orton (0–100%): brillo pictórico sedoso en altas luces sin
      perder negros profundos.
    * Color (0–180%) o botón B&N para blanco y negro fílmico o color vibrante.
- 14 Simulaciones de Película y Looks BlueDot (1 toque):
    * 4 looks espaciales originales: Tide Matte, Apex 3D, Mist Glow y Solar Halo,
      junto con 10 stocks clásicos: Classic Chrome, Classic Neg, Velvia,
      Nostalgic Neg, Portra 400, CineStill 800T, Cinema 2383, Vintage 70s,
      Cyberpunk y GTA Vice.
- Fusión (Combinar 2 imágenes para Movimiento + Sujeto Nítido):
    * Toca "Fusión" -> elige otra foto de tu carrete o "+ 2ª foto".
    * Modo "Sujeto Nítido" mantiene firme al sujeto principal de la
      foto 1 mientras mezcla estelas y movimiento de la foto 2.
    * Modos adicionales: "Estelas", "Suave" y "Oscuro" + slider 0-100%.
- Nitidez (3 herramientas de estudio: Súper-Nitidez, Anti-Movimiento y Antiruido):
    * Súper-Nitidez (0–100%): micro-acutancia óptica en 3 bandas sin halos.
    * Anti-Movimiento (0–100%): deconvolución direccional para recuperar fotos
      movidas detectando el eje real del movimiento.
    * Antiruido (0–100%): reducción bilateral multi-escala YCbCr que limpia
      manchas de color y grano ISO alto conservando el detalle fino.
    * Puedes ajustarlas en toda la foto o usar "🖌 Pintar" para aplicarlas
      solo en una zona concreta.
- Encuadre (Orig / 4:5 V / 5:4 H + Zoom + Enderezar) y Exportación Master:
    * Pellizca con dos dedos o usa Zoom (1.0x–3.0x) y Enderezar
      (-15° a +15° sin esquinas negras).
    * Exportación "Redes HD" activa por defecto: escala progresiva de alta
      calidad (1440×1800 en 4:5 V o 2048 px en horizontal/original),
      micro-nitidez calibrada para pantalla y JPEG sRGB al 95% para evitar
      compresión borrosa en Instagram, WhatsApp o Threads.
    * "Full 42MP" y "Master PNG" (dentro de Encuadre): revelan los .ARW 14-bit
      de la Sony A7R III con demosaicing Malvar-He-Cutler 5×5 a 42.4 MP reales
      (7952×5304 sin JPEG intermedio), protección tonal de LEDs nocturnos y
      guardado maestro en JPEG 100% (20–35 MB) o PNG sin pérdida.
- Sello BlueDot y Marco Editorial EXIF:
    * Sello BlueDot activado por defecto en todas las fotos (aro salvia +
      punto central + tipografía BlueDot al 80%, o tu propio logo PNG
      transparente guardado offline en localStorage).
    * Marco Editorial EXIF (opcional desde Encuadre o acceso rápido "Marco"):
      estilo Marfil Galería (#F4F1EA) o Grafito Oscuro (#1B1D1E) con Fecha,
      Título corto, Cámara y Lente reales (.ARW/.JPG), BLUEDOT y
      velocidad / apertura / ISO.
- Generador de Caption EXIF (opcional desde "Caption" junto a Exportar):
    * Frases minimalistas por categoría + texto libre + EXIF opcional, copiado
      al portapapeles al compartir solo cuando está activo.
- Auto-recepción FTP en pantalla inicial ("Vigilar carpeta FTP"):
    * Detecta cada 2 s nuevos .JPG o .ARW en la carpeta elegida (navegadores
      compatibles con carpetas locales) y los abre al instante.
- Mezcla (Opacidad manual 0-100% y combinar 2 presets).
- Mantén pulsado sobre la foto para ver el "Antes" original al instante.
====================================================================
