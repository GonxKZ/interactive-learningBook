/**
 * Plan del volumen 7: sistemas. Videojuegos, patrones de diseño y sistemas distribuidos.
 *
 * Aquí convergen los seis volúmenes anteriores en sistemas reales: motores que deben terminar un
 * fotograma en 16 ms, patrones que se juzgan por los bytes y las indirecciones que cuestan, y
 * máquinas que deben ponerse de acuerdo sin compartir memoria ni reloj.
 *
 * Respecto al esqueleto (38 capítulos) se han añadido capítulos para que ninguno pase de unas
 * 9.000 palabras y para cubrir huecos del encargo y de la biblioteca: fisica-de-cuerpos-rigidos,
 * deteccion-de-colisiones, dibujar-menos, trazado-de-caminos, diseno-orientado-a-datos,
 * patrones-de-recorrido-y-creacion, patrones-paralelos, pila-de-red, protocolos-de-la-web,
 * llamadas-remotas y registro-y-recuperacion. Kafka se cuenta en colas-y-contrapresion y en
 * gfs-mapreduce-y-bigtable, no en almacenes-de-hiperescala; la idempotencia, en llamadas-remotas, y
 * la inyección de dependencias, en arquitecturas-de-software. No se ha quitado nada.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

const c01 = planificar({
  id: 'maquinas-de-8-y-16-bits',
  titulo: 'Mucho con casi nada',
  pregunta:
    '¿Cómo se anima una pantalla entera sesenta veces por segundo con una CPU de 20 MHz, sin coprocesador y con 256 KiB de memoria de vídeo que el monitor lee mientras escribes en ella?',
  promesa:
    'Sabrás explicar cada técnica de la animación por software de los años noventa como respuesta a una restricción medible de tiempo, de bytes o de acceso a la memoria de vídeo, y reconocer cuándo esa restricción dejó de existir.',
  bloques: ['P'],
  temas: [
    {
      id: 'bufer-de-fotograma',
      compromiso:
        'Qué es un búfer de fotograma: la imagen como array de bytes que el hardware de vídeo lee línea a línea a ritmo fijo, y por qué escribir en él mientras se lee produce parpadeo.',
    },
    {
      id: 'presupuesto-de-fotograma',
      compromiso:
        'Cómo se calcula el presupuesto de un fotograma (unos 16,7 ms a 60 Hz y 14,3 ms a 70 Hz) y cuántos ciclos caben en él a 20 MHz, y por qué todo diseño de la época parte de ese número.',
    },
    {
      id: 'memoria-vga',
      compromiso:
        'Cómo está organizada la memoria del VGA (cuatro planos de 64 KiB en la ventana A000:0000) y cómo se calcula en qué plano y dirección vive un píxel en el modo 13h lineal y en el modo X planar.',
    },
    {
      id: 'color-indexado',
      compromiso:
        'Color indexado: un byte por píxel que selecciona uno de los 256 registros de 18 bits del DAC, cuánta memoria ahorra frente al color directo y qué límite impone.',
    },
    {
      id: 'ciclo-de-paleta',
      compromiso:
        'Animar sin tocar píxeles cambiando la paleta, y por qué en máquinas lentas no da tiempo a recargar los 256 registros del DAC durante el borrado vertical.',
    },
    {
      id: 'mapa-de-mosaicos',
      compromiso:
        'Mapas de mosaicos: describir la pantalla con índices a bloques repetidos, calcular cuánta memoria ahorran frente a un mapa de bits y cómo se desplaza el fondo cambiando un origen.',
    },
    {
      id: 'sprite-con-mascara',
      compromiso:
        'Sprites como imágenes con máscara que solo pintan donde la máscara lo permite, el orden de pintor para simular profundidad y cuánto cuesta frente a copiar un rectángulo.',
    },
    {
      id: 'blit',
      compromiso:
        'Qué es un blit y por qué los latches del VGA copian cuatro píxeles por acceso dentro de la memoria de vídeo, con la restricción de que cada latch solo trabaja con su plano.',
    },
    {
      id: 'desgarro',
      compromiso:
        'Por qué dibujar directamente en la pantalla produce desgarro: el haz lee una mitad de la imagen vieja y otra de la nueva.',
    },
    {
      id: 'cambio-de-pagina',
      compromiso:
        'El doble búfer por cambio de página en el VGA: cuándo engancha el hardware la dirección de inicio, por qué hay que fijarla antes del sincronismo vertical y qué cuesta en memoria y en espera.',
    },
    {
      id: 'rectangulos-sucios',
      compromiso:
        'La animación por rectángulos sucios: componer en memoria del sistema, copiar solo lo que cambió, cuándo gana al cambio de página y qué artefacto de cizalla deja.',
    },
    {
      id: 'doble-bufer-como-patron',
      compromiso:
        'El doble búfer como idea general, fuera de los gráficos: un estado actual que se lee y otro siguiente que se escribe, y un intercambio que hace la actualización indivisible para quien observa.',
    },
    {
      id: 'punto-fijo-16-16',
      compromiso:
        'Aritmética en punto fijo 16.16: representación en un entero de 32 bits, suma, producto con intermedio de 64 bits y desplazamiento, y división.',
    },
    {
      id: 'limites-del-punto-fijo',
      compromiso:
        'Los límites del punto fijo: rango de 64K por eje, error que se acumula al concatenar rotaciones y división por cero cerca de z = 0, con los remedios de la época.',
    },
    {
      id: 'restriccion-que-caduca',
      compromiso:
        'Por qué con la FPU segmentada del Pentium la coma flotante pasó a ser preferible para 3D, y cómo distinguir una técnica que responde a una restricción de una que es una virtud permanente.',
    },
    {
      id: 'modo-x',
      compromiso:
        'El modo X (320×240, píxeles cuadrados, cambio de página, memoria fuera de pantalla y escritura en paralelo en cuatro planos): qué gana y cuánto complica programar.',
    },
  ],
  prerrequisitos: ['enteros', 'coma-flotante', 'registros-del-hardware'],
  dialogaCon: [
    'error-numerico',
    'tiempo-real',
    'tres-dimensiones-sin-gpu',
    'bucle-del-juego',
    'de-dibujar-a-calcular',
  ],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-memoria-de-video-vga', 'lam-sprite-con-mascara'],
  instrumentos: [
    'ins-paleta-y-ciclo-de-color',
    'ins-desgarro-y-doble-bufer',
    'ins-punto-fijo-16-16',
    'ins-mapa-de-mosaicos',
  ],
  rayosx: ['rx-multiplicacion-en-punto-fijo'],
  terminos: [
    'bufer-de-fotograma',
    'presupuesto-de-fotograma',
    'color-indexado',
    'mapa-de-mosaicos',
    'sprite',
    'blit',
    'desgarro',
    'doble-bufer',
    'rectangulos-sucios',
    'punto-fijo',
  ],
  fuentes: [
    '15_lib_1997_abrash_graphics_programming_black_book_complete',
    '15_lib_2014_nystrom_gpp_double_buffer',
  ],
  lecturas: ['15_lib_1997_abrash_gpbb_readme_and_license', '15_gui_2009_sanglard_wolfenstein3d_code_review'],
});

const c02 = planificar({
  id: 'tres-dimensiones-sin-gpu',
  titulo: 'Tres dimensiones sin GPU',
  pregunta:
    '¿Cómo se decide qué paredes ve el jugador, y se pintan con textura y perspectiva, treinta veces por segundo en un PC sin coprocesador y sin tarjeta 3D?',
  promesa:
    'Sabrás explicar cómo Wolfenstein 3D, DOOM y Quake movieron el trabajo de visibilidad del fotograma al preproceso (rejillas, árboles BSP, PVS) y qué pagaron a cambio: mundos estáticos, horas de cálculo previo y ensamblador escrito a mano.',
  bloques: ['P'],
  temas: [
    {
      id: 'lanzar-un-rayo-por-columna',
      compromiso:
        'Cómo un raycaster sobre una rejilla de paredes alineadas a los ejes obtiene la altura de cada columna a partir de la distancia, cómo recorre las celdas con DDA y por qué hay que corregir el efecto ojo de pez.',
    },
    {
      id: 'proyectar-en-perspectiva',
      compromiso:
        'Cómo se pasa de un punto del mundo a un píxel: cambio al sistema de la cámara, división por la profundidad y escala a la pantalla, y qué cuesta cada paso en una CPU sin coma flotante rápida.',
    },
    {
      id: 'construir-un-bsp',
      compromiso:
        'Cómo se construye un árbol BSP eligiendo planos divisores, cortando los polígonos que los cruzan, y por qué la heurística de menos cortes y la de equilibrio dan árboles distintos.',
    },
    {
      id: 'orden-de-visibilidad',
      compromiso:
        'Por qué recorrer un BSP visitando primero el lado del observador da, desde cualquier punto de vista y en tiempo lineal, el orden de delante atrás o el del pintor.',
    },
    {
      id: 'limites-del-bsp',
      compromiso:
        'Por qué un BSP solo sirve para el mundo estático y cómo se meten en él los objetos que se mueven: sprites con profundidad, árboles fusionados o un búfer de profundidad.',
    },
    {
      id: 'doom-por-columnas',
      compromiso:
        'Cómo dibuja DOOM: BSP en 2D sobre LINEDEF, SEGS y subsectores, paredes de cerca a lejos como columnas con un array de oclusión, ángulos en BAM y posiciones en 16.16.',
    },
    {
      id: 'suelos-y-techos',
      compromiso:
        'Qué es un visplane, cómo se convierte de columnas a filas para dibujar suelos y techos y por qué su estructura limita lo que el mapa puede contener.',
    },
    {
      id: 'sobredibujo',
      compromiso:
        'Qué es el sobredibujo, cómo se mide en escrituras por píxel y por qué un pintor sobre 10.000 polígonos hace que el ritmo de fotogramas dependa de hacia dónde se mira.',
    },
    {
      id: 'conjunto-visible-precalculado',
      compromiso:
        'Cómo funciona el PVS de Quake: hojas del BSP, un vector de bits por hoja, compresión de ceros, unos 20 KB por nivel y un sobredibujo residual del 50 al 150 %.',
    },
    {
      id: 'recortar-al-frustum',
      compromiso:
        'Cómo se descartan subárboles enteros fuera del frustum y cómo se recorta un polígono contra un plano calculando la intersección de cada arista.',
    },
    {
      id: 'spans-ordenados',
      compromiso:
        'Cómo la lista de aristas y la ordenación de spans por 1/z dibujan el mundo de Quake escribiendo cada píxel una sola vez.',
    },
    {
      id: 'rellenar-profundidad',
      compromiso:
        'Por qué Quake escribe la profundidad del mundo sin compararla y solo la comprueba al dibujar entidades, y cuánto cuesta en memoria (128 KiB a 320×200) y en tiempo.',
    },
    {
      id: 'textura-con-perspectiva',
      compromiso:
        'Por qué interpolar la textura en línea recta en pantalla deforma la imagen, cómo se corrige interpolando s/z, t/z y 1/z, y por qué Quake solo hace la división cada 16 píxeles solapándola con el dibujo.',
    },
    {
      id: 'cache-de-superficies',
      compromiso:
        'Cómo los mapas de luz con un valor cada 16 texels y la caché de superficies separan la iluminación de la rasterización, y qué hizo falta para que la caché cupiera en una máquina de 8 MB.',
    },
    {
      id: 'disenar-para-el-peor-caso',
      compromiso:
        'Por qué un juego que va a 30 fps de media y cae a 5 en algunas escenas se juega peor que uno que va siempre a 15, y cómo el PVS y el dibujo sin sobredibujo acercan el peor fotograma al mejor.',
    },
    {
      id: 'precio-del-preproceso',
      compromiso:
        'Qué se paga por precalcular: decenas de minutos por nivel, mundos que no cambian, colisiones aparte y ensamblador que dobla la velocidad del renderizador, y cómo esos límites llevaron a las GPU y a las BVH.',
    },
  ],
  prerrequisitos: ['maquinas-de-8-y-16-bits'],
  dialogaCon: [
    'arboles-equilibrados',
    'del-triangulo-al-pixel',
    'deteccion-de-colisiones',
    'dibujar-menos',
    'trazado-de-rayos',
  ],
  hitos: ['ms-1997-doom-quake-real-time-engines'],
  laminas: ['lam-arbol-bsp-de-un-mapa', 'lam-cauce-de-quake'],
  instrumentos: ['ins-lanzador-de-rayos', 'ins-recorrido-bsp', 'ins-sobredibujo', 'ins-pvs'],
  rayosx: ['rx-columna-texturizada'],
  terminos: [
    'lanzamiento-de-rayos',
    'arbol-bsp',
    'algoritmo-del-pintor',
    'sobredibujo',
    'conjunto-potencialmente-visible',
    'frustum-de-vision',
    'bufer-de-profundidad',
    'textura-con-perspectiva',
    'mapa-de-luz',
    'cache-de-superficies',
  ],
  fuentes: [
    '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface',
    '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees',
    '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination',
    '15_lib_1997_abrash_gpbb_ch65_3d_clipping_and_other_thoughts',
    '15_lib_1997_abrash_gpbb_ch66_quake_hidden_surface_removal',
    '15_lib_1997_abrash_gpbb_ch67_sorted_spans_in_action',
    '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching',
    '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
    '15_gui_2010_sanglard_doom_classic_renderer',
    '15_gui_2011_sanglard_quake_software_renderer',
    '15_esp_1997_id_software_doom_source_readme',
    '15_esp_1999_id_software_quake_source_readme',
    '15_gui_2009_sanglard_wolfenstein3d_code_review',
  ],
  lecturas: ['15_lib_1997_abrash_graphics_programming_black_book_complete'],
});

const c03 = planificar({
  id: 'del-triangulo-al-pixel',
  titulo: 'Del triángulo al píxel',
  pregunta:
    '¿Qué le pasa a un triángulo desde que sus vértices son bytes en un búfer hasta que se convierte en píxeles de color, y dónde puede intervenir el programador?',
  promesa:
    'Sabrás seguir un triángulo por todas las etapas del cauce gráfico, explicar qué se calcula y qué se guarda en cada una, componer imágenes con transparencia sin errores de orden y localizar qué etapa limita un fotograma.',
  bloques: ['P'],
  temas: [
    {
      id: 'bytes-de-un-vertice',
      compromiso:
        'Cómo se describen los vértices en memoria (búfer, atributo, tipo, paso y desplazamiento) y cómo el formato glTF expresa exactamente esos bytes con búferes, vistas y accessors.',
    },
    {
      id: 'etapas-del-cauce',
      compromiso:
        'Qué hace cada etapa del cauce gráfico (lectura de vértices, sombreador de vértices, ensamblado, rasterización, sombreador de fragmentos, pruebas y mezcla) y qué datos pasan de una a otra.',
    },
    {
      id: 'espacios-de-coordenadas',
      compromiso:
        'Cómo se encadenan las matrices de modelo, vista y proyección hasta el espacio de recorte, y qué hacen la división por w y la transformación al rectángulo de la pantalla.',
    },
    {
      id: 'funciones-de-arista',
      compromiso:
        'Cómo decide un rasterizador qué píxeles cubre un triángulo evaluando funciones de arista, y cómo las coordenadas baricéntricas interpolan cualquier atributo.',
    },
    {
      id: 'regla-de-relleno',
      compromiso:
        'Por qué hace falta una convención para los píxeles que caen justo sobre una arista compartida y qué fallo visible aparece sin ella.',
    },
    {
      id: 'profundidad-en-la-gpu',
      compromiso:
        'Cómo funciona la prueba de profundidad, por qué su valor es proporcional a 1/z, qué es el z-fighting y cuándo puede hacerse la prueba antes del sombreador de fragmentos.',
    },
    {
      id: 'caras-traseras',
      compromiso:
        'Cómo se decide por el orden de los vértices qué cara mira a la cámara y cuánto trabajo ahorra descartar las traseras en un objeto cerrado.',
    },
    {
      id: 'canal-alfa-y-porter-duff',
      compromiso:
        'El canal alfa como cobertura de un píxel, la diferencia entre color directo y premultiplicado, y el álgebra de composición de Porter y Duff con el operador over.',
    },
    {
      id: 'orden-de-las-transparencias',
      compromiso:
        'Por qué mezclar objetos semitransparentes exige dibujar primero los opacos y luego los transparentes de lejos a cerca, y qué falla cuando no se puede ordenar.',
    },
    {
      id: 'de-la-funcion-fija-a-los-sombreadores',
      compromiso:
        'Cómo se pasó de un cauce de función fija a etapas programables, y por qué un sombreador es un programa pequeño que se ejecuta por vértice o por fragmento sin ver a sus vecinos.',
    },
    {
      id: 'ramificar-en-la-gpu',
      compromiso:
        'Por qué una bifurcación cuesta distinto en un hardware que procesa muchos fragmentos a la vez, y qué técnicas la evitan: predicación, decidir antes en el cauce, z-cull y consultas de oclusión.',
    },
    {
      id: 'calcular-con-el-cauce',
      compromiso:
        'Cómo en 2004 se calculaba con la GPU usando texturas como arrays y programas de fragmentos para cálculos generales, con una reducción hecha en pasadas, y qué límite llevó a hardware de propósito general.',
    },
    {
      id: 'encontrar-el-cuello-de-botella',
      compromiso:
        'Cómo se localiza la etapa que limita un fotograma variando la carga de cada una y viendo si cambia el tiempo, y por qué optimizar otra etapa no sirve de nada.',
    },
    {
      id: 'dibujar-en-una-textura',
      compromiso:
        'Qué es un framebuffer propio, cómo se dibuja en una textura para usarla después y por qué es la base del posprocesado y de las técnicas de varias pasadas.',
    },
    {
      id: 'animacion-esqueletica',
      compromiso:
        'Cómo se anima una malla con huesos por mezcla lineal: articulaciones, matrices de ligadura inversas, índices y pesos por vértice, y el artefacto que produce al girar mucho una articulación.',
    },
  ],
  prerrequisitos: ['tres-dimensiones-sin-gpu', 'coma-flotante'],
  dialogaCon: ['de-dibujar-a-calcular', 'simt', 'luz-y-materiales', 'dibujar-menos', 'grafo-del-fotograma'],
  hitos: ['ms-2020-nbody-gpugems-learnopengl-rtweekend'],
  laminas: ['lam-cauce-grafico', 'lam-triangulo-rasterizado'],
  instrumentos: [
    'ins-rasterizador',
    'ins-composicion-porter-duff',
    'ins-precision-de-profundidad',
    'ins-esqueleto-y-pesos',
  ],
  rayosx: ['rx-funcion-de-arista'],
  terminos: [
    'cauce-grafico',
    'rasterizacion',
    'sombreador',
    'espacio-de-recorte',
    'coordenadas-baricentricas',
    'canal-alfa',
    'alfa-premultiplicado',
    'descarte-de-caras-traseras',
    'animacion-esqueletica',
  ],
  fuentes: [
    '15_lib_2020_de_vries_learnopengl_complete_book',
    '15_pap_1984_porter_duff_compositing_digital_images',
    '15_lib_2004_nvidia_gpugems1_ch28_graphics_pipeline_performance',
    '15_lib_2004_nvidia_gpugems1_ch37_toolkit_computation_gpus',
    '15_lib_2005_nvidia_gpugems2_ch34_gpu_flow_control_idioms',
    '15_esp_2021_khronos_gltf_2_0_specification',
    '15_lib_1997_abrash_graphics_programming_black_book_complete',
  ],
  lecturas: [
    '15_lib_2004_nvidia_gpugems1_foreword_index',
    '15_com_2018_akenine_moller_real_time_rendering_4ed',
    '17-2008-lindholm-nvidia-tesla-ieee',
  ],
});

const c04 = planificar({
  id: 'luz-y-materiales',
  titulo: 'Luz creíble',
  pregunta:
    '¿De qué color debe ser cada fragmento para que un metal parezca metal y una pared parezca pared bajo cien luces, y cuánto de la física puede pagarse en 16 ms?',
  promesa:
    'Sabrás leer la ecuación de render término a término, explicar qué aproximan los modelos de materiales de Disney, Unreal y Frostbite, y elegir entre sombreado directo, diferido, por clústeres o con búfer de visibilidad según los bytes por muestra y el número de luces.',
  bloques: ['P'],
  temas: [
    {
      id: 'ecuacion-de-render',
      compromiso:
        'Qué dice la ecuación de render de Kajiya (radiancia emitida más la integral de la luz entrante por la BRDF y el coseno) y por qué todos los métodos de render son aproximaciones suyas.',
    },
    {
      id: 'radiometria-y-fotometria',
      compromiso:
        'Qué miden la radiancia, la irradiancia y el flujo, en qué se diferencian de las magnitudes fotométricas, y por qué un motor que usa lux y candelas puede mezclar luz real y luz artística sin incoherencias.',
    },
    {
      id: 'brdf',
      compromiso:
        'Qué es una BRDF, qué propiedades debe cumplir (reciprocidad, conservación de energía) y cómo se comprueba numéricamente que no crea luz.',
    },
    {
      id: 'microfacetas',
      compromiso:
        'El modelo de microfacetas: distribución de normales, término geométrico y Fresnel, y cómo la rugosidad cambia la forma del brillo.',
    },
    {
      id: 'materiales-con-principios',
      compromiso:
        'Los cinco principios del modelo de Disney y su adaptación a tiempo real en Unreal, y por qué los artistas pidieron pocos parámetros intuitivos entre 0 y 1 aunque no fueran físicamente exactos.',
    },
    {
      id: 'luz-de-entorno',
      compromiso:
        'Cómo se ilumina con una imagen del entorno: mapa de irradiancia para el difuso y la aproximación de suma partida para el especular, y qué se precalcula.',
    },
    {
      id: 'espacio-lineal-y-gamma',
      compromiso:
        'Por qué la luz se suma en espacio lineal y la pantalla espera sRGB, y qué errores visibles aparecen al mezclar o iluminar con valores corregidos por gamma.',
    },
    {
      id: 'rango-dinamico-y-exposicion',
      compromiso:
        'Por qué la escena tiene más rango que la pantalla, cómo se calculan una exposición y un mapeo de tonos y dónde se guardan los valores intermedios.',
    },
    {
      id: 'mapas-de-sombra',
      compromiso:
        'Cómo se calcula una sombra dibujando la escena desde la luz y comparando profundidades, y de dónde salen el acné, el sesgo y los bordes dentados.',
    },
    {
      id: 'sombreado-diferido',
      compromiso:
        'Cómo el sombreado diferido separa visibilidad e iluminación en dos pasadas, qué guarda el G-buffer por muestra y qué cuesta en memoria y ancho de banda.',
    },
    {
      id: 'luces-por-mosaicos-y-clusteres',
      compromiso:
        'Cómo se asignan las luces a mosaicos de pantalla o a clústeres en profundidad, por qué los clústeres mejoran el peor caso y cómo se cuentan los cálculos de iluminación por píxel.',
    },
    {
      id: 'bufer-de-visibilidad',
      compromiso:
        'Qué guarda un búfer de visibilidad (índice de triángulo e instancia en cuatro bytes), cómo se reconstruyen después los atributos y por qué reduce el tráfico de memoria frente al G-buffer.',
    },
    {
      id: 'bytes-de-un-material',
      compromiso:
        'Cómo se empaquetan en pocos bytes normales, rugosidad y metalicidad, y qué precisión se pierde al hacerlo.',
    },
    {
      id: 'aproximar-con-honradez',
      compromiso:
        'Cómo distinguir en un motor qué parte de la imagen es física, qué parte es aproximación con error conocido y qué parte es decisión artística.',
    },
  ],
  prerrequisitos: ['del-triangulo-al-pixel'],
  dialogaCon: ['trazado-de-caminos', 'dibujo-dirigido-por-gpu', 'grafo-del-fotograma', 'error-numerico'],
  hitos: ['ms-1986-bsp-kajiya-graphics-foundations'],
  laminas: ['lam-reflexion-en-una-superficie', 'lam-g-buffer-y-visibilidad'],
  instrumentos: [
    'ins-explorador-de-brdf',
    'ins-luces-por-cluster',
    'ins-mapa-de-sombras',
    'ins-exposicion-y-gamma',
  ],
  terminos: [
    'ecuacion-de-render',
    'radiancia',
    'brdf',
    'microfaceta',
    'renderizado-basado-en-fisica',
    'correccion-gamma',
    'alto-rango-dinamico',
    'mapa-de-sombras',
    'sombreado-diferido',
    'g-buffer',
    'sombreado-por-clusteres',
    'bufer-de-visibilidad',
  ],
  fuentes: [
    '15_pap_1986_kajiya_the_rendering_equation_siggraph',
    '15_pap_2012_burley_physically_based_shading_disney_siggraph',
    '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph',
    '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3',
    '15_pap_2012_olsson_billeter_assarsson_clustered_shading_hpg',
    '15_pap_2013_burns_hunt_visibility_buffer_jcgt',
    '15_lib_2020_de_vries_learnopengl_complete_book',
  ],
  lecturas: ['15_com_2018_akenine_moller_real_time_rendering_4ed'],
});

const c05 = planificar({
  id: 'bucle-del-juego',
  titulo: 'El bucle del juego',
  pregunta:
    '¿Cómo avanza un mundo simulado al mismo ritmo en un ordenador rápido y en uno lento, sin que la física explote ni la imagen tartamudee, y de forma que dos máquinas puedan jugar la misma partida?',
  promesa:
    'Sabrás escribir un bucle de juego con paso fijo, acumulador e interpolación, explicar por qué el paso variable rompe la simulación y qué hace falta para que una simulación sea determinista y pueda jugarse en red por lockstep o con predicción.',
  bloques: ['P'],
  temas: [
    {
      id: 'anatomia-del-bucle',
      compromiso:
        'Las tres fases de cada vuelta (entrada sin bloquear, actualización, dibujo) y la diferencia entre poseer el bucle y recibir llamadas de la plataforma, con el ejemplo de un temporizador a 30 Hz.',
    },
    {
      id: 'paso-variable',
      compromiso:
        'Por qué pasar a la simulación el tiempo del último fotograma hace que el resultado dependa del ordenador y del momento, y cómo un dt grande hace explotar un muelle.',
    },
    {
      id: 'paso-fijo-con-acumulador',
      compromiso:
        'Cómo un acumulador consume el tiempo real en pasos de simulación de duración fija, cuántos pasos se dan por fotograma cuando los ritmos no son múltiplos y qué queda en el acumulador.',
    },
    {
      id: 'espiral-de-la-muerte',
      compromiso:
        'Qué ocurre cuando simular X segundos cuesta más de X segundos, por qué el retraso crece sin límite y qué se pierde al acotar el tiempo acumulado.',
    },
    {
      id: 'interpolar-entre-estados',
      compromiso:
        'Cómo se dibuja un estado interpolado entre los dos últimos pasos con la fracción que queda en el acumulador, y por qué eso elimina el tartamudeo a costa de un paso de retraso.',
    },
    {
      id: 'tiempo-de-juego',
      compromiso:
        'Cómo se separa el tiempo del juego del tiempo real para pausar, acelerar o ralentizar, y con qué reloj del sistema se mide el paso del tiempo.',
    },
    {
      id: 'actualizar-muchos-objetos',
      compromiso:
        'El método update, en el que cada objeto avanza un fotograma por turno: qué efectos tiene el orden, qué pasa si un objeto crea o destruye otros durante la pasada y por qué no son concurrentes de verdad.',
    },
    {
      id: 'estado-entre-fotogramas',
      compromiso:
        'Por qué un comportamiento que dura varios fotogramas obliga a guardar dónde se quedó (máquina de estados o corutina) y qué cuesta cada opción en memoria.',
    },
    {
      id: 'simulacion-determinista',
      compromiso:
        'Qué hace falta para que las mismas entradas den exactamente el mismo estado: paso fijo, mismo orden de operaciones en coma flotante, misma compilación y ninguna fuente de azar sin semilla.',
    },
    {
      id: 'lockstep',
      compromiso:
        'Cómo funciona el lockstep entre iguales: solo viajan las órdenes, todos parten del mismo estado y avanzan a la vez, y por qué DOOM jugaba bien en red local y mal por módem.',
    },
    {
      id: 'cliente-servidor-y-prediccion',
      compromiso:
        'Cómo cambia el modelo cuando un servidor tiene la verdad: el cliente envía órdenes, predice su propio movimiento y corrige cuando llega el estado autorizado, con el bucle de QuakeWorld como ejemplo.',
    },
    {
      id: 'grabar-y-reproducir',
      compromiso:
        'Cómo se graban las entradas de una partida para reproducirla exactamente, y por qué esa capacidad es la mejor herramienta de depuración que da el determinismo.',
    },
    {
      id: 'particulas-con-paso-fijo',
      compromiso:
        'Cómo avanza el proyecto de partículas con paso fijo y cómo una suma de comprobación del estado tras miles de pasos demuestra que dos ejecuciones son idénticas.',
    },
    {
      id: 'bases-de-tiempo-historicas',
      compromiso:
        'Por qué DOOM simulaba a 35 Hz y qué problema plantea esa base de tiempo cuando se quiere dibujar a 60 fps.',
    },
  ],
  prerrequisitos: ['maquinas-de-8-y-16-bits', 'error-numerico'],
  dialogaCon: [
    'tiempo-real',
    'corutinas',
    'fisica-de-cuerpos-rigidos',
    'trabajos-del-fotograma',
    'relojes-logicos',
  ],
  hitos: ['ms-2006-game-loop-physics-bvh'],
  laminas: ['lam-linea-de-tiempo-del-bucle'],
  instrumentos: ['ins-paso-de-tiempo', 'ins-lockstep-y-prediccion'],
  terminos: [
    'bucle-de-juego',
    'paso-de-tiempo-fijo',
    'espiral-de-la-muerte',
    'interpolacion-de-estado',
    'simulacion-determinista',
    'lockstep',
    'prediccion-en-el-cliente',
  ],
  fuentes: [
    '15_gui_2004_fiedler_fix_your_timestep',
    '15_gui_2009_fiedler_what_every_programmer_needs_to_know_game_networking',
    '15_lib_2014_nystrom_gpp_game_loop',
    '15_lib_2014_nystrom_gpp_update_method',
    '15_gui_2011_sanglard_quake_source_overview',
    '15_esp_1997_id_software_doom_source_readme',
  ],
  lecturas: ['15_gui_2009_sanglard_wolfenstein3d_code_review'],
  hilos: ['particulas'],
});

const c06 = planificar({
  id: 'fisica-de-cuerpos-rigidos',
  titulo: 'Mover cuerpos',
  pregunta:
    '¿Qué se calcula en cada paso de la simulación para que una caja caiga, ruede y se quede apilada sin atravesar el suelo ni temblar, con un presupuesto de pocos milisegundos?',
  promesa:
    'Sabrás representar en memoria el estado de un cuerpo rígido, elegir un integrador por su estabilidad, formular una restricción y resolver contactos con impulsos secuenciales o con posiciones, y explicar por qué una pila de cajas converge mal cuando las masas son muy distintas.',
  bloques: ['P'],
  temas: [
    {
      id: 'estado-de-un-cuerpo',
      compromiso:
        'Qué variables forman el estado de un cuerpo rígido (posición, orientación, momento lineal y angular), cómo se aplanan en un array y qué bytes lee cada fase del paso.',
    },
    {
      id: 'integradores',
      compromiso:
        'Por qué Euler explícito acumula error y vuelve inestable un muelle, por qué Euler semiimplícito es igual de barato y estable, y qué compra RK4 con cuatro evaluaciones por paso.',
    },
    {
      id: 'orientacion-y-cuaterniones',
      compromiso:
        'Cómo se representa y se integra una orientación con matrices o con cuaterniones, por qué las matrices dejan de ser rotaciones por la deriva numérica y cómo se renormaliza un cuaternión.',
    },
    {
      id: 'tensor-de-inercia',
      compromiso:
        'Qué es el tensor de inercia, cómo se pasa del espacio del cuerpo al del mundo y por qué se guarda su inversa.',
    },
    {
      id: 'restricciones',
      compromiso:
        'Cómo se escribe una restricción como función de posición, cómo su derivada da una restricción de velocidad y cómo se calculan el impulso que la cumple y la masa efectiva.',
    },
    {
      id: 'contacto-sin-penetracion',
      compromiso:
        'Por qué un contacto es una restricción de desigualdad (empujar sí, tirar no) y por qué resolver todos los contactos de golpe lleva a un problema de programación cuadrática caro y difícil.',
    },
    {
      id: 'impulsos-secuenciales',
      compromiso:
        'Cómo un solucionador local aplica impulsos contacto a contacto durante varias iteraciones, cuándo se detiene y qué error deja si se corta antes de converger.',
    },
    {
      id: 'acotar-el-acumulado',
      compromiso:
        'Por qué hay que acotar el impulso acumulado y no el incremental, con un ejemplo en el que hacerlo mal deja la pila hundiéndose.',
    },
    {
      id: 'arranque-en-caliente',
      compromiso:
        'Cómo guardar los impulsos del paso anterior y emparejar contactos viejos y nuevos acelera la convergencia, y por qué falla cuando la carga cambia de golpe.',
    },
    {
      id: 'convergencia-y-masas',
      compromiso:
        'Por qué el número de iteraciones necesario crece con la razón de masas y con la altura de la pila, y qué alternativas existen (solucionadores por bloques).',
    },
    {
      id: 'corregir-la-deriva',
      compromiso:
        'Cómo se corrige el error de posición que la solución en velocidades no elimina: estabilización de Baumgarte frente a pseudovelocidades, y qué energía introduce cada una.',
    },
    {
      id: 'restricciones-blandas',
      compromiso:
        'Cómo un muelle con amortiguador se expresa como restricción blanda con frecuencia y razón de amortiguamiento, y por qué eso es estable aunque el muelle sea rígido.',
    },
    {
      id: 'dinamica-por-posiciones',
      compromiso:
        'Cómo la dinámica basada en posiciones proyecta directamente las posiciones para cumplir las restricciones y deduce la velocidad, y por qué da control a costa de exactitud.',
    },
    {
      id: 'rigidez-independiente-del-paso',
      compromiso:
        'Por qué en PBD la rigidez depende del paso y de las iteraciones y cómo XPBD lo corrige con un parámetro de compliance.',
    },
    {
      id: 'particulas-con-restricciones',
      compromiso:
        'Cómo se añaden al proyecto de partículas restricciones de distancia resueltas por posiciones y qué cambia en el coste de cada paso.',
    },
  ],
  prerrequisitos: ['bucle-del-juego'],
  dialogaCon: [
    'deteccion-de-colisiones',
    'error-numerico',
    'datos-y-cache',
    'diseno-orientado-a-datos',
    'particulas-en-cpu',
  ],
  hitos: ['ms-1996-hoppe-progressive-meshes-baraff-physics'],
  laminas: ['lam-estado-de-un-cuerpo-rigido', 'lam-pila-de-contactos'],
  instrumentos: ['ins-integradores', 'ins-impulsos-secuenciales', 'ins-pbd-y-xpbd'],
  terminos: [
    'cuerpo-rigido',
    'vector-de-estado',
    'euler-semiimplicito',
    'cuaternion',
    'tensor-de-inercia',
    'restriccion-fisica',
    'masa-efectiva',
    'impulso-secuencial',
    'arranque-en-caliente',
    'restriccion-blanda',
    'dinamica-basada-en-posiciones',
  ],
  fuentes: [
    '15_pap_1997_baraff_rigid_body_simulation_1_unconstrained',
    '15_pap_1997_baraff_rigid_body_simulation_2_nonpenetration',
    '15_gui_2004_fiedler_integration_basics',
    '15_pap_2009_catto_numerical_integration_gdc',
    '15_pap_2009_catto_modeling_and_solving_constraints_gdc',
    '15_pap_2005_catto_iterative_dynamics_temporal_coherence_gdc',
    '15_pap_2006_catto_sequential_impulses_gdc',
    '15_pap_2014_catto_understanding_constraints_gdc',
    '15_pap_2011_catto_soft_constraints_gdc',
    '15_pap_2007_muller_heidelberger_position_based_dynamics',
    '15_pap_2016_macklin_muller_chentanez_xpbd_mig',
  ],
  hilos: ['particulas'],
});

const c07 = planificar({
  id: 'deteccion-de-colisiones',
  titulo: 'Detectar choques',
  pregunta:
    '¿Cómo se encuentran, entre miles de objetos que se mueven, las pocas parejas que se tocan, y cómo se calcula dónde y cuánto se tocan sin dejar que una bala atraviese una pared entre dos fotogramas?',
  promesa:
    'Sabrás dividir la detección en fase amplia y estrecha, construir y mantener una jerarquía de cajas dinámica juzgándola por su coste de área, calcular distancias y contactos entre convexos y evitar el tunelizado con contactos especulativos o tiempo de impacto.',
  bloques: ['P'],
  temas: [
    {
      id: 'dos-fases',
      compromiso:
        'Por qué probar todas las parejas es cuadrático, cómo una fase amplia barata descarta casi todas y qué recibe la fase estrecha.',
    },
    {
      id: 'cajas-alineadas',
      compromiso:
        'Cómo se representa una caja alineada con los ejes, cómo se calculan su unión, su área y su solapamiento con otra, y por qué es el volumen envolvente más usado.',
    },
    {
      id: 'particiones-del-espacio',
      compromiso:
        'Rejillas planas frente a particiones jerárquicas, particiones fijas frente a adaptadas a los objetos, y qué ocurre con un objeto que cae en varias celdas.',
    },
    {
      id: 'arbol-de-cajas',
      compromiso:
        'Cómo es una jerarquía de volúmenes envolventes: árbol binario de cajas guardado en un array de nodos con índices, y cómo se recorre con una pila explícita para lanzar un rayo.',
    },
    {
      id: 'construir-la-jerarquia',
      compromiso:
        'Las tres formas de construir una jerarquía (de abajo arriba fusionando, de arriba abajo dividiendo, insertando de una en una) y qué árbol produce cada una.',
    },
    {
      id: 'heuristica-de-area',
      compromiso:
        'Por qué la probabilidad de que un rayo atraviese un convexo es proporcional a su área, cómo eso da una función de coste para comparar árboles y cómo se elige el hermano de una hoja nueva con ramificación y poda.',
    },
    {
      id: 'arbol-que-se-mueve',
      compromiso:
        'Cómo se mantiene la jerarquía con objetos que se mueven: cajas engordadas que evitan tocar el árbol cada fotograma, reajuste de ancestros y rotaciones para recuperar calidad.',
    },
    {
      id: 'eje-separador',
      compromiso:
        'El teorema del eje separador para convexos y cómo se usa en la prueba caja contra caja eligiendo el eje de menor penetración.',
    },
    {
      id: 'distancia-entre-convexos',
      compromiso:
        'Cómo GJK calcula la distancia entre dos convexos con un símplex sobre la diferencia de Minkowski, usando regiones de Voronoi y coordenadas baricéntricas.',
    },
    {
      id: 'variedad-de-contacto',
      compromiso:
        'Qué es una variedad de contacto (puntos, normal, penetración), cómo se obtiene recortando la cara incidente contra la de referencia y por qué cada punto lleva un identificador de rasgo.',
    },
    {
      id: 'margenes-y-penetracion',
      compromiso:
        'Cómo un margen alrededor de la forma convierte los contactos que apenas se tocan en problemas de distancia, y qué se hace cuando un cuerpo ya se ha metido mucho en otro.',
    },
    {
      id: 'tunelizado',
      compromiso:
        'Por qué la simulación en pasos discretos deja pasar objetos rápidos a través de otros delgados y qué cuesta cada remedio: engordar, contactos especulativos o tiempo de impacto.',
    },
    {
      id: 'tiempo-de-impacto',
      compromiso:
        'Cómo se calcula el primer instante de contacto por avance conservador y búsqueda de raíz por bisección, y por qué acercarse empeora la convergencia.',
    },
    {
      id: 'memoria-de-una-estructura-espacial',
      compromiso:
        'Cuántos bytes ocupa cada nodo de una jerarquía o cada celda de una rejilla, por qué los nodos se enlazan con índices de 32 bits y qué cambiaría con punteros, y cómo afecta eso a la caché al recorrerla.',
    },
  ],
  prerrequisitos: ['fisica-de-cuerpos-rigidos'],
  dialogaCon: [
    'tres-dimensiones-sin-gpu',
    'trazado-de-rayos',
    'arboles-equilibrados',
    'patrones-de-juegos',
    'datos-y-cache',
  ],
  laminas: ['lam-bvh-de-una-escena', 'lam-gjk-paso-a-paso'],
  instrumentos: ['ins-fase-amplia', 'ins-arbol-dinamico', 'ins-tunelizado'],
  terminos: [
    'fase-amplia',
    'fase-estrecha',
    'caja-envolvente-alineada',
    'particion-espacial',
    'jerarquia-de-volumenes-envolventes',
    'heuristica-de-area-superficial',
    'eje-separador',
    'algoritmo-gjk',
    'variedad-de-contacto',
    'tunelizado',
    'tiempo-de-impacto',
  ],
  fuentes: [
    '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc',
    '15_pap_2007_catto_contact_manifolds_gdc',
    '15_pap_2010_catto_gjk_distance_algorithm_gdc',
    '15_pap_2013_catto_continuous_collision_gdc',
    '15_lib_2014_nystrom_gpp_spatial_partition',
  ],
  lecturas: ['15_com_2004_ericson_realtime_collision_detection'],
});

const c08 = planificar({
  id: 'trabajos-del-fotograma',
  titulo: 'Repartir un fotograma',
  pregunta:
    '¿Cómo se reparte el trabajo de un fotograma entre ocho núcleos sin que los hilos se queden esperando, y cómo se pasa de 30 a 60 fps cuando trocearlo todo ya no basta?',
  promesa:
    'Sabrás diseñar un sistema de trabajos con reserva de hilos, contadores y fibras, explicar qué cuesta cada pieza en memoria y en sincronización, solapar fotogramas en vuelo entre CPU y GPU y gestionar la memoria por fotograma sin cerrojos.',
  bloques: ['P'],
  temas: [
    {
      id: 'motor-de-un-hilo',
      compromiso:
        'Cómo era un motor de un solo hilo con trabajadores auxiliares y por qué los trabajos que corren hasta terminar, sin poder esperar a otros, impiden paralelizar la lógica del juego.',
    },
    {
      id: 'reserva-de-hilos',
      compromiso:
        'Por qué crear un hilo por tarea es caro y peligroso, y cómo una reserva fija de hilos, uno por núcleo, convierte repartir trabajo en una operación ligera.',
    },
    {
      id: 'trabajos-y-colas',
      compromiso:
        'Qué es un trabajo, cómo se encola con prioridad, por qué se fijan los hilos trabajadores a núcleos y cómo se sincronizan trabajos con contadores atómicos.',
    },
    {
      id: 'esperar-sin-bloquear',
      compromiso:
        'Cómo un trabajo que espera a otros cede su núcleo: su fibra pasa a una lista de espera y el hilo toma otro trabajo, y qué ocurre cuando el contador llega a cero.',
    },
    {
      id: 'fibras-por-dentro',
      compromiso:
        'Qué contiene una fibra (pila propia y registros guardados), cuánto cuesta cambiar de fibra frente a cambiar de hilo y cuánta memoria ocupan cientos de pilas.',
    },
    {
      id: 'sincronizar-sin-el-sistema',
      compromiso:
        'Por qué las primitivas del sistema operativo dejan de servir cuando una fibra puede reanudarse en otro hilo, y qué se usa en su lugar.',
    },
    {
      id: 'bucles-paralelos',
      compromiso:
        'Cómo se expresa un bucle paralelo, cómo se elige el tamaño de los trozos y qué cambia entre repartir trozos fijos y dejar que los hilos roben trabajo.',
    },
    {
      id: 'trabajos-asincronos-y-locales',
      compromiso:
        'Cómo se lanza un trabajo cuyo resultado se recoge más tarde y cuándo conviene una variable local de cada hilo para evitar compartir.',
    },
    {
      id: 'medir-los-huecos',
      compromiso:
        'Cómo se lee la línea de tiempo de un fotograma por núcleo para encontrar huecos y dependencias, y por qué trocear más deja de rendir.',
    },
    {
      id: 'fotogramas-en-vuelo',
      compromiso:
        'Cómo solapar etapas que trabajan en fotogramas distintos (juego, render, GPU) mejora el caudal a costa de latencia, y por qué un fotograma es un dato que atraviesa etapas y no un intervalo de tiempo.',
    },
    {
      id: 'memoria-por-fotograma',
      compromiso:
        'Cómo un montón etiquetado reparte bloques grandes que se liberan juntos cuando termina la vida de un fotograma, y por qué un bloque por hilo evita los cerrojos en casi todas las peticiones de memoria.',
    },
    {
      id: 'cpu-por-delante-de-la-gpu',
      compromiso:
        'Por qué la CPU no debe adelantarse demasiado a la GPU, qué recursos hay que duplicar por cada fotograma en vuelo y qué latencia añade cada fotograma más.',
    },
    {
      id: 'particulas-en-trabajos',
      compromiso:
        'Cómo se trocea la actualización de partículas en trabajos y por qué el resultado no depende del troceado cuando cada partícula se actualiza de forma independiente.',
    },
  ],
  prerrequisitos: ['bucle-del-juego', 'hilos', 'concurrencia-y-paralelismo'],
  dialogaCon: [
    'robo-de-trabajo',
    'corutinas',
    'arenas-pools-y-slabs',
    'grafo-del-fotograma',
    'streams-y-grafos',
  ],
  laminas: ['lam-sistema-de-trabajos-con-fibras', 'lam-tuberia-de-fotogramas'],
  instrumentos: ['ins-planificador-de-trabajos', 'ins-fotogramas-en-vuelo', 'ins-monton-etiquetado'],
  terminos: ['sistema-de-trabajos', 'contador-de-trabajos', 'fotograma-en-vuelo', 'monton-etiquetado'],
  fuentes: [
    '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers',
    '15_lib_2023_pharr_jakob_humphreys_pbrt4_parallelism',
    '15_lib_2024_overvoorde_vulkan_tutorial_complete_book',
  ],
  lecturas: ['15_com_2018_gregory_game_engine_architecture_3ed'],
  hilos: ['particulas'],
});

const c09 = planificar({
  id: 'dibujar-menos',
  titulo: 'Dibujar menos',
  pregunta:
    'Si una ciudad tiene diez millones de triángulos y la cámara solo ve una calle, ¿cómo sabe el motor qué no dibujar sin gastar en decidirlo más de lo que ahorra?',
  promesa:
    'Sabrás quitar trabajo a un fotograma por capas (lotes e instancias, descarte por frustum, consultas de oclusión, nivel de detalle y carga de recursos por partes) y decir en cada capa cuánto cuesta decidir que algo sobra.',
  bloques: ['P'],
  temas: [
    {
      id: 'precio-de-una-llamada',
      compromiso:
        'Qué hace la CPU en cada llamada de dibujo y por qué mil llamadas pequeñas frenan antes que los triángulos que dibujan.',
    },
    {
      id: 'lotes-e-instancias',
      compromiso:
        'Cómo se agrupan objetos en lotes y cómo el dibujo por instancias envía una malla una vez con un array de datos por copia, y qué datos van en ese array.',
    },
    {
      id: 'compartir-lo-comun',
      compromiso:
        'Cómo el patrón Flyweight separa lo que comparten todas las copias (malla, texturas) de lo propio de cada una (posición, color), y por qué con instancias se ahorra sobre todo tiempo de bus.',
    },
    {
      id: 'descarte-por-frustum',
      compromiso:
        'Cómo se prueba una caja o una esfera contra los seis planos del frustum, qué vértice de la caja basta mirar y cómo una jerarquía descarta subárboles enteros.',
    },
    {
      id: 'consultas-de-oclusion',
      compromiso:
        'Cómo funciona una consulta de oclusión (la GPU cuenta las muestras que pasarían la prueba de profundidad), quién debe hacer de oclusor y por qué se prueban cajas envolventes y no la malla.',
    },
    {
      id: 'no-esperar-a-la-gpu',
      compromiso:
        'Por qué esperar el resultado de una consulta para la cola de órdenes de la GPU, y cómo el descarte jerárquico coherente usa lo que se vio en el fotograma anterior para no esperar.',
    },
    {
      id: 'mallas-progresivas',
      compromiso:
        'Cómo una malla progresiva guarda una versión basta y una lista de divisiones de vértice que la refinan sin pérdida, y cómo eso sirve para el nivel de detalle continuo y la transmisión por partes.',
    },
    {
      id: 'medir-el-detalle',
      compromiso:
        'Por qué la distancia es solo una aproximación del detalle que hace falta, y cómo se usa el tamaño en pantalla con histéresis para no saltar de nivel en cada fotograma.',
    },
    {
      id: 'detalle-de-la-logica',
      compromiso:
        'Cómo el nivel de detalle se aplica también a la simulación: una IA lejana que pasa de 50 Hz a 1 Hz, grupos que se simulan como uno solo y recuerdos guardados para recuperar el detalle si el jugador se acerca.',
    },
    {
      id: 'formato-de-un-recurso',
      compromiso:
        'Cómo describe glTF una malla con búferes, vistas y accessors, y cómo está organizado un archivo GLB (cabecera de 12 bytes, trozo JSON y trozo binario) para cargarlo casi sin procesar.',
    },
    {
      id: 'cargar-mientras-se-juega',
      compromiso:
        'Cómo se cargan recursos en segundo plano con un presupuesto fijo de memoria, quién decide qué pedir y qué expulsar, y qué se ve mientras llega lo que falta.',
    },
    {
      id: 'cuanto-cuesta-decidir',
      compromiso:
        'Cómo comparar el coste de cada capa de descarte con lo que ahorra, con escenas en las que descartar sale más caro que dibujar.',
    },
  ],
  prerrequisitos: ['del-triangulo-al-pixel', 'deteccion-de-colisiones'],
  dialogaCon: [
    'tres-dimensiones-sin-gpu',
    'dibujo-dirigido-por-gpu',
    'patrones-clasicos-de-estructura',
    'cruzar-el-bus',
  ],
  laminas: ['lam-capas-de-descarte', 'lam-formato-glb'],
  instrumentos: ['ins-consultas-de-oclusion', 'ins-malla-progresiva', 'ins-instancias-y-lotes'],
  terminos: [
    'llamada-de-dibujo',
    'dibujo-por-instancias',
    'descarte-por-frustum',
    'consulta-de-oclusion',
    'nivel-de-detalle',
    'malla-progresiva',
    'carga-en-segundo-plano',
  ],
  fuentes: [
    '15_lib_2020_de_vries_learnopengl_complete_book',
    '15_lib_2014_nystrom_gpp_flyweight',
    '15_lib_2004_nvidia_gpugems1_ch29_efficient_occlusion_culling',
    '15_lib_2005_nvidia_gpugems2_ch06_hardware_occlusion_queries',
    '15_pap_1996_hoppe_progressive_meshes_siggraph',
    '15_lib_2018_fabian_dodbook_05_hierarchical_lod',
    '15_esp_2021_khronos_gltf_2_0_specification',
    '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph',
  ],
});

const c10 = planificar({
  id: 'grafo-del-fotograma',
  titulo: 'El grafo del fotograma',
  pregunta:
    'Con Vulkan el controlador ya no decide cuándo una textura termina de escribirse ni cuánta memoria pedir: ¿cómo lo decide un motor con cincuenta pases distintos en cada fotograma?',
  promesa:
    'Sabrás describir un fotograma como un grafo de pases y recursos, compilarlo para quitar lo que no se usa, calcular la vida de cada recurso transitorio y compartir su memoria, y colocar las barreras y esperas que eso exige.',
  bloques: ['P'],
  temas: [
    {
      id: 'pases-y-recursos',
      compromiso:
        'Cómo se escribe un fotograma como una lista de pases que declaran qué recursos leen y cuáles escriben, con el sombreado diferido como ejemplo.',
    },
    {
      id: 'inmediato-y-retenido',
      compromiso:
        'La diferencia entre emitir órdenes a la GPU según se decide y construir primero la descripción del fotograma entero, y por qué Frostbite la reconstruye en cada fotograma.',
    },
    {
      id: 'recursos-virtuales',
      compromiso:
        'Por qué los recursos del grafo son asas (índices en un array) sin memoria hasta su primer uso, y qué permite eso al declarar, por ejemplo, un búfer de profundidad que otro pase podría escribir.',
    },
    {
      id: 'compilar-el-grafo',
      compromiso:
        'Cómo se compila el grafo con recuentos de referencias para descartar los pases cuya salida nadie lee, y para calcular el primer y el último uso de cada recurso.',
    },
    {
      id: 'pases-que-se-descartan-solos',
      compromiso:
        'Cómo el descarte automático quita dependencias entre partes del motor: si la salida de depuración sustituye a la iluminación, la iluminación no se ejecuta sin que nadie lo programe.',
    },
    {
      id: 'memoria-de-vida-corta',
      compromiso:
        'Cómo los recursos transitorios cuyas vidas no se solapan comparten la misma memoria física, y qué cambia entre una consola con un rango virtual grande y un PC con montones.',
    },
    {
      id: 'barreras-por-compartir',
      compromiso:
        'Por qué dos pases que usan la misma memoria necesitan una barrera entre ellos y qué vacía esa barrera en la GPU.',
    },
    {
      id: 'barreras-de-vulkan',
      compromiso:
        'Qué hace una barrera de cauce en Vulkan: ordenar el acceso a un recurso y cambiar el formato en que está guardada una imagen, con el caso de escribir una textura y luego leerla.',
    },
    {
      id: 'semaforos-y-vallas',
      compromiso:
        'Para qué sirven los semáforos de Vulkan (ordenar operaciones entre colas de la GPU) y las vallas (que la CPU sepa que la GPU terminó), y en qué se parecen y en qué no a los semáforos entre hilos.',
    },
    {
      id: 'calculo-asincrono',
      compromiso:
        'Cómo dos pases sin relación de productor y consumidor pueden ejecutarse a la vez en otra cola, y qué hay que garantizar sobre la memoria para que no se pisen.',
    },
    {
      id: 'estructuras-planas',
      compromiso:
        'Cómo se guarda el grafo en arrays planos de pases y recursos con índices, y por qué recorrerlo en orden lineal basta para compilarlo.',
    },
    {
      id: 'ver-el-fotograma-entero',
      compromiso:
        'Qué se puede descubrir cuando el motor conoce el fotograma completo antes de ejecutarlo: memoria desperdiciada, pases que podrían ir en paralelo y dependencias innecesarias.',
    },
    {
      id: 'historia-de-una-reescritura',
      compromiso:
        'Por qué el renderizador de Frostbite, que había crecido desde 2007 con pases y recursos gestionados a mano, se reescribió en 2016 alrededor de un grafo.',
    },
  ],
  prerrequisitos: ['trabajos-del-fotograma', 'luz-y-materiales'],
  dialogaCon: [
    'streams-y-grafos',
    'asignador-por-dentro',
    'tipo-efectivo-y-aliasing',
    'dibujo-dirigido-por-gpu',
    'esperar-y-avisar',
  ],
  hitos: ['ms-2022-framegraph-pbrt4-rtgems-lumen'],
  laboratorios: ['lab10'],
  laminas: ['lam-grafo-de-un-fotograma-diferido'],
  instrumentos: ['ins-vida-de-los-recursos'],
  terminos: [
    'grafo-de-fotograma',
    'pase-de-render',
    'recurso-transitorio',
    'barrera-de-gpu',
    'calculo-asincrono',
  ],
  fuentes: [
    '15_pap_2017_odonnell_framegraph_frostbite_gdc',
    '15_lib_2024_overvoorde_vulkan_tutorial_complete_book',
  ],
  hiperaristas: ['he-game-engines-graphics-and-dod-ecs'],
});

const c11 = planificar({
  id: 'dibujo-dirigido-por-gpu',
  titulo: 'La GPU decide qué dibujar',
  pregunta:
    'Si cada llamada de dibujo cuesta tiempo de CPU, ¿cómo dibuja Nanite millones de instancias con casi ninguna, y quién decide entonces qué se ve?',
  promesa:
    'Sabrás cómo la GPU descarta, elige el detalle y escribe sus propias llamadas de dibujo, cómo Nanite virtualiza la geometría en grupos de triángulos y cómo Lumen calcula la luz indirecta en cada fotograma, con las cifras que publicaron sus autores.',
  bloques: ['P'],
  temas: [
    {
      id: 'dibuja-la-escena',
      compromiso:
        'Qué significa que la GPU decida qué se dibuja: la CPU manda una orden por vista y la GPU descarta y prepara el trabajo sin ida y vuelta a la CPU.',
    },
    {
      id: 'dibujo-indirecto',
      compromiso:
        'Cómo funciona una llamada de dibujo indirecta cuyos argumentos escribe un sombreador de cálculo en un búfer, y por qué con ella dos llamadas pueden dibujar 250.000 objetos.',
    },
    {
      id: 'grupos-de-triangulos',
      compromiso:
        'Por qué se parten las mallas en grupos pequeños de tamaño fijo (tiras de 64 vértices en Assassin’s Creed Unity, 128 triángulos en Nanite) y qué datos guarda cada grupo para poder descartarlo.',
    },
    {
      id: 'piramide-de-profundidad',
      compromiso:
        'Cómo se construye una pirámide de profundidad reduciendo el búfer a mitades con el máximo, y cómo se prueba una caja contra ella con una sola lectura de cuatro valores.',
    },
    {
      id: 'oclusion-en-dos-fases',
      compromiso:
        'Cómo se dibuja primero lo que fue visible en el fotograma anterior, se rehace la pirámide y se prueba solo lo descartado, y en qué movimientos de cámara falla la suposición.',
    },
    {
      id: 'cifras-de-assassins-creed-unity',
      compromiso:
        'Qué ganó Assassin’s Creed Unity con el dibujo dirigido por GPU y qué no: de 10 a 100 veces menos llamadas y diez veces más objetos, pero menos de un 10 % de ganancia al dibujar la geometría.',
    },
    {
      id: 'virtualizar-la-geometria',
      compromiso:
        'Qué quiere decir virtualizar la geometría igual que se virtualizaron las texturas: páginas que la GPU pide, la CPU sirve y un presupuesto fijo de memoria.',
    },
    {
      id: 'jerarquia-de-grupos',
      compromiso:
        'Cómo Nanite agrupa, simplifica y vuelve a partir grupos para formar niveles de detalle, y por qué el resultado es un grafo dirigido acíclico que evita las fronteras bloqueadas de un árbol.',
    },
    {
      id: 'corte-en-paralelo',
      compromiso:
        'Cómo cada grupo decide por su cuenta si se dibuja (el error del padre es demasiado grande y el suyo basta), sin recorrer el grafo, y por qué así no aparecen grietas.',
    },
    {
      id: 'triangulos-diminutos',
      compromiso:
        'Por qué el rasterizador de hardware rinde mal con triángulos de un píxel (cuadros de 2×2 y pocos triángulos por ciclo) y cómo un rasterizador por software en sombreadores de cálculo resultó tres veces más rápido de media.',
    },
    {
      id: 'profundidad-con-atomicos',
      compromiso:
        'Cómo se hace la prueba de profundidad sin hardware de rasterizado, empaquetando profundidad, grupo y triángulo en 64 bits y quedándose con el máximo atómico.',
    },
    {
      id: 'material-despues',
      compromiso:
        'Cómo se evalúan los materiales después de rasterizar, leyendo del búfer de visibilidad el triángulo de cada píxel, y por qué se dibuja una pasada por material.',
    },
    {
      id: 'luz-indirecta-sin-precalculo',
      compromiso:
        'Qué problema resuelve Lumen: luz indirecta que cambia con el mundo sin el precálculo de los mapas de luz, que usaba 100.000 veces más tiempo, y los tres problemas que eso plantea.',
    },
    {
      id: 'trazar-por-software',
      compromiso:
        'Cómo se trazan rayos contra campos de distancia con signo avanzando por esferas, y cuándo Lumen prefiere el trazado por hardware.',
    },
    {
      id: 'cache-de-superficies',
      compromiso:
        'Por qué un acierto contra un campo de distancias no da el material, cómo la caché de superficies de Lumen guarda material y luz en tarjetas proyectadas (Quake ya usaba ese nombre para otra caché) y cómo se actualiza con un presupuesto fijo por prioridades.',
    },
    {
      id: 'sondas-en-pantalla',
      compromiso:
        'Cómo se reduce el ruido cuando no hay ni un rayo por píxel, con sondas de radiancia colocadas sobre la pantalla y acumuladas entre fotogramas, y qué fallos de las sondas en volumen evitan.',
    },
    {
      id: 'cadena-de-trazados',
      compromiso:
        'Cómo encadena Lumen el trazado en pantalla, por campos de distancia y por hardware, de modo que cada uno sigue donde el anterior se rinde.',
    },
  ],
  prerrequisitos: ['dibujar-menos', 'luz-y-materiales'],
  dialogaCon: [
    'tres-dimensiones-sin-gpu',
    'de-dibujar-a-calcular',
    'simt',
    'comunicacion-entre-hilos-de-gpu',
    'trazado-de-rayos',
    'trazado-de-caminos',
  ],
  laminas: ['lam-cauce-dirigido-por-gpu', 'lam-dag-de-grupos'],
  instrumentos: ['ins-oclusion-en-dos-fases', 'ins-corte-de-detalle', 'ins-cache-con-presupuesto'],
  terminos: [
    'dibujo-indirecto',
    'grupo-de-triangulos',
    'piramide-de-profundidad',
    'oclusion-en-dos-fases',
    'geometria-virtualizada',
    'textura-virtual',
    'rasterizacion-por-software',
    'iluminacion-global',
    'campo-de-distancias-con-signo',
    'sonda-de-radiancia',
  ],
  fuentes: [
    '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines',
    '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph',
    '15_pap_2022_wright_narkowicz_kelly_lumen_ue5_siggraph',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c12 = planificar({
  id: 'trazado-de-rayos',
  titulo: 'Trazar rayos',
  pregunta:
    'Una escena de un millón de triángulos y dos millones de píxeles: ¿cómo se averigua qué triángulo toca cada rayo sin probar los dos billones de parejas, y por qué hoy lo hace una parte de la GPU?',
  promesa:
    'Sabrás construir una jerarquía de cajas con la heurística de área de cuatro formas distintas, guardarla en memoria para que cada nodo cueste una sola línea de caché, recorrerla en CPU y en GPU, y decir qué hacen en silicio los núcleos de trazado de rayos.',
  bloques: ['P'],
  temas: [
    {
      id: 'que-es-un-rayo',
      compromiso:
        'Un rayo como origen, dirección e intervalo [tmin, tmax], y por qué el intervalo sirve tanto para las sombras como para no chocar con la superficie de la que sale el rayo.',
    },
    {
      id: 'rayo-contra-caja-y-triangulo',
      compromiso:
        'Cómo se prueba un rayo contra una caja alineada con los ejes recortando el intervalo por losas, y contra un triángulo, con los casos de precisión que hacen fallar la prueba.',
    },
    {
      id: 'por-que-una-jerarquia',
      compromiso:
        'Por qué probar cada rayo contra cada triángulo es inviable y qué tres estructuras se usaron (rejillas, árboles kd y BVH), con lo que cuesta construir y recorrer cada una.',
    },
    {
      id: 'objetos-o-espacio',
      compromiso:
        'La diferencia entre partir el espacio en mitades disjuntas (árbol kd) y partir el conjunto de primitivas (BVH), y qué consecuencias tiene al recorrerlos y al actualizarlos.',
    },
    {
      id: 'coste-esperado',
      compromiso:
        'Cómo la heurística de área superficial estima el coste de partir un nodo con la probabilidad de que un rayo atraviese cada hijo, y qué da por hecho sobre los rayos.',
    },
    {
      id: 'cubetas',
      compromiso:
        'Cómo se evalúa la heurística probando solo los cortes entre unas pocas cubetas, y por qué según Wald con 16 cubetas el árbol queda muy cerca del óptimo y con 4 ya es razonable.',
    },
    {
      id: 'reconstruir-cada-fotograma',
      compromiso:
        'Cuándo conviene reajustar las cajas de un árbol existente y cuándo reconstruirlo desde cero, con la reconstrucción de Wald de un dragón de 252.000 triángulos en menos de 20 ms.',
    },
    {
      id: 'partir-triangulos',
      compromiso:
        'Por qué los triángulos largos y finos inflan las cajas de un BVH y cómo SBVH deja que la heurística decida cuándo partir un triángulo entre dos hijos.',
    },
    {
      id: 'codigos-de-morton',
      compromiso:
        'Cómo se intercalan los bits de x, y y z para ordenar las primitivas a lo largo de una curva en Z, y cómo Karras construye a partir de esa ordenación todos los niveles del árbol a la vez.',
    },
    {
      id: 'mejorar-un-arbol',
      compromiso:
        'Cómo se mejora en paralelo un árbol rápido reorganizando subárboles pequeños, hasta dar más del 90 % del rendimiento de SBVH a casi 40 millones de triángulos por segundo.',
    },
    {
      id: 'calidad-o-rapidez',
      compromiso:
        'Cómo elegir entre un árbol mejor y uno más rápido de construir según cuántos rayos se trazarán con él, de la física (pocas consultas por paso) al cine (miles de millones de rayos).',
    },
    {
      id: 'arbol-en-un-array',
      compromiso:
        'Cómo se guarda un BVH en un array en orden de profundidad, con el primer hijo al lado del padre y un desplazamiento al segundo, en nodos de 32 bytes alineados que nunca cruzan dos líneas de caché.',
    },
    {
      id: 'recorrer-con-una-pila',
      compromiso:
        'Cómo se recorre el árbol con una pila de nodos pendientes, visitando primero el hijo más cercano según el eje del corte y descartando lo que queda más allá del acierto ya encontrado.',
    },
    {
      id: 'recorrer-en-una-gpu',
      compromiso:
        'Qué pasa cuando 32 rayos de un mismo warp recorren el árbol por caminos distintos, y en qué se diferencian los bucles while-while e if-if de Aila y Laine.',
    },
    {
      id: 'hilos-persistentes',
      compromiso:
        'Por qué el reparto de trabajo del hardware dejaba la GPU a medio usar con rayos de duración muy distinta, y cómo unos hilos que piden rayos con un contador atómico la acercaron al techo.',
    },
    {
      id: 'dos-niveles',
      compromiso:
        'Cómo las API de trazado separan la geometría (estructura de nivel bajo) de las instancias con su transformación (nivel alto), y qué se reconstruye cuando algo se mueve.',
    },
    {
      id: 'sombreadores-de-rayos',
      compromiso:
        'Qué hace cada sombreador del cauce de trazado de DXR (generación, intersección, cualquier acierto, acierto más cercano y fallo) y por qué el de cualquier acierto no se ejecuta una vez por intersección.',
    },
    {
      id: 'nucleos-de-trazado',
      compromiso:
        'Qué hacen en silicio los núcleos RT que NVIDIA presentó en 2018 (recorrer el BVH y probar rayo contra triángulo) y qué sigue haciendo el resto de la GPU.',
    },
  ],
  prerrequisitos: ['deteccion-de-colisiones', 'del-triangulo-al-pixel'],
  dialogaCon: [
    'arboles-para-la-cache',
    'ordenar',
    'simt',
    'tres-dimensiones-sin-gpu',
    'dibujo-dirigido-por-gpu',
  ],
  hitos: ['ms-2009-aila-laine-gpu-ray-traversal'],
  laminas: ['lam-bvh-en-memoria', 'lam-coste-sah'],
  instrumentos: ['ins-constructor-de-bvh', 'ins-codigos-de-morton', 'ins-recorrido-de-un-rayo'],
  rayosx: ['rx-nodo-de-bvh'],
  terminos: [
    'rayo',
    'estructura-de-aceleracion',
    'arbol-kd',
    'construccion-por-cubetas',
    'codigo-de-morton',
    'hilos-persistentes',
    'estructura-de-dos-niveles',
    'nucleo-rt',
  ],
  fuentes: [
    '15_pap_2007_wald_fast_sah_bvh_construction',
    '15_pap_2009_stich_friedrich_dietrich_spatial_splits_bvh_sbvh',
    '15_pap_2012_karras_parallel_bvh_octree_kdtree_nvidia',
    '15_pap_2013_karras_aila_fast_parallel_high_quality_bvh_trbvh_hpg',
    '15_pap_2009_aila_laine_ray_traversal_efficiency_gpus_hpg',
    '15_lib_2023_pharr_jakob_humphreys_pbrt4_bvh',
    '15_lib_2019_haines_akenine_moller_ray_tracing_gems_1',
  ],
});

const c13 = planificar({
  id: 'trazado-de-caminos',
  titulo: 'Caminos de luz al azar',
  pregunta:
    'Si la luz que llega a un píxel depende de todos los rebotes por la escena, ¿cómo se calcula con unos pocos rayos al azar, y por qué la imagen sale con grano?',
  promesa:
    'Sabrás escribir un trazador de caminos desde cero, explicar por qué promediar caminos al azar da la respuesta correcta y cuánto ruido queda con N muestras, y cómo se organiza en una GPU y se usa en tiempo real con una muestra por píxel.',
  bloques: ['P'],
  temas: [
    {
      id: 'un-trazador-en-un-fin-de-semana',
      compromiso:
        'Cómo se escribe un trazador desde cero: un rayo por píxel, esferas, un registro de impacto y una imagen PPM, siguiendo el primer libro de Shirley, Black y Hollasch.',
    },
    {
      id: 'materiales-que-reparten-rayos',
      compromiso:
        'Cómo un material decide hacia dónde rebota un rayo y cuánto lo atenúa: difuso de Lambert, metal con rugosidad y vidrio con Snell y Schlick.',
    },
    {
      id: 'acne-de-sombra',
      compromiso:
        'Por qué un rayo que sale de una superficie vuelve a chocar con ella por error de redondeo, qué es el acné de sombra y por qué basta empezar el intervalo en 0,001.',
    },
    {
      id: 'estimar-con-azar',
      compromiso:
        'Cómo se estima una integral promediando muestras al azar, empezando por calcular π con puntos en un cuadrado, y por qué el error baja como uno entre la raíz del número de muestras.',
    },
    {
      id: 'muestras-estratificadas',
      compromiso:
        'Por qué repartir las muestras por celdas en vez de tirarlas del todo al azar reduce el error con el mismo número de muestras, y por qué la ventaja se pierde al crecer la dimensión.',
    },
    {
      id: 'muestreo-por-importancia',
      compromiso:
        'Cómo se elige una densidad que se parezca a la función que se integra, por qué cualquier densidad válida da la respuesta correcta y cuál converge antes, con el muestreo por coseno como ejemplo.',
    },
    {
      id: 'muestrear-las-luces',
      compromiso:
        'Por qué una luz pequeña sale con mucho ruido si solo se encuentra por casualidad, y cómo se mezclan una densidad hacia la luz y otra según el material.',
    },
    {
      id: 'el-camino-del-ojo-a-la-luz',
      compromiso:
        'Por qué es válido seguir la luz al revés, desde la cámara hacia las fuentes, y cómo se acumulan emisión y atenuación a lo largo de un camino de varios rebotes.',
    },
    {
      id: 'cuando-parar',
      compromiso:
        'Cómo se termina un camino con un límite de rebotes o con la ruleta rusa, que corta caminos al azar y reparte su peso para no sesgar el resultado.',
    },
    {
      id: 'mover-el-rayo-y-no-el-objeto',
      compromiso:
        'Cómo se dibuja una instancia trasladada o girada sin copiar su geometría: se lleva el rayo al espacio del objeto y se devuelve el impacto al espacio del mundo.',
    },
    {
      id: 'megakernel-o-frentes-de-onda',
      compromiso:
        'Por qué un único programa de GPU que hace todo el camino (el megakernel) diverge en cuanto los rayos tocan materiales distintos, y qué ganan y qué pagan en ancho de banda los programas separados por etapa.',
    },
    {
      id: 'una-muestra-por-pixel',
      compromiso:
        'Cómo SVGF reconstruye una imagen estable a partir de una sola muestra por píxel acumulando en el tiempo y filtrando según la varianza, y en cuántos milisegundos.',
    },
    {
      id: 'muestreo-con-reservorio',
      compromiso:
        'Cómo el muestreo con reservorio elige uno entre N candidatos con pesos en una sola pasada sin conocer N, y cómo ReSTIR lo usa para reutilizar luces de píxeles vecinos y del fotograma anterior.',
    },
    {
      id: 'ruido-sesgo-y-error',
      compromiso:
        'La diferencia entre un estimador sin sesgo con mucho ruido y uno con sesgo y poco ruido, con la comparación de ReSTIR entre sus dos versiones.',
    },
  ],
  prerrequisitos: ['trazado-de-rayos', 'luz-y-materiales'],
  dialogaCon: ['error-numerico', 'simt', 'ocupacion-y-techos', 'dibujo-dirigido-por-gpu'],
  laminas: ['lam-un-camino-de-luz'],
  instrumentos: ['ins-monte-carlo-en-una-dimension', 'ins-trazador-de-caminos', 'ins-reservorio'],
  terminos: [
    'trazado-de-caminos',
    'integracion-de-monte-carlo',
    'muestreo-por-importancia',
    'acne-de-sombra',
    'ruleta-rusa',
    'megakernel',
    'trazado-por-frentes-de-onda',
    'muestreo-con-reservorio',
  ],
  fuentes: [
    '15_lib_2025_shirley_black_hollasch_ray_tracing_in_one_weekend',
    '15_lib_2025_shirley_black_hollasch_ray_tracing_the_next_week',
    '15_lib_2025_shirley_black_hollasch_ray_tracing_the_rest_of_your_life',
    '15_lib_2023_pharr_jakob_humphreys_pbrt4_system_overview',
    '15_lib_2023_pharr_jakob_humphreys_pbrt4_wavefront_gpu',
    '15_pap_2013_laine_karras_aila_megakernels_wavefront_path_tracing_hpg',
    '15_pap_2017_schied_svgf_real_time_denoising_hpg',
    '15_pap_2020_bitterli_wyman_pharr_shirley_restir_siggraph',
    '15_lib_2021_marrs_shirley_wald_ray_tracing_gems_2',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c14 = planificar({
  id: 'diseno-orientado-a-datos',
  titulo: 'Pensar en los datos',
  pregunta:
    'Mi bucle de partículas hace cuatro sumas por elemento y aun así no llega a los 16 ms: ¿en qué se va el tiempo si no es en calcular?',
  promesa:
    'Sabrás estimar con cuentas de servilleta cuántas líneas de caché toca un bucle y cuántas desperdicia, reorganizar los datos en tablas, arrays contiguos y partes calientes y frías, quitar booleanos y condiciones del recorrido y comprobar con medidas si el cambio sirvió.',
  bloques: ['P'],
  temas: [
    {
      id: 'programas-que-transforman-datos',
      compromiso:
        'La idea de partida de Acton: un programa transforma datos de una forma a otra, de modo que si los datos cambian el problema es otro, y lo que eso cambia al diseñar.',
    },
    {
      id: 'donde-hay-uno-hay-muchos',
      compromiso:
        'Por qué conviene diseñar para el array y no para el objeto suelto, y qué cosas que parecen únicas resultan ser muchas al mirarlas a lo largo del tiempo.',
    },
    {
      id: 'el-dato-no-es-el-dominio',
      compromiso:
        'Qué quiere decir Fabian con que los datos no son el dominio del problema, y qué se pierde y qué se gana al no modelar el mundo con objetos.',
    },
    {
      id: 'cuentas-de-servilleta',
      compromiso:
        'Cómo se estima el coste de un bucle con cifras redondas (unos 200 ciclos por lectura que falla en caché, unos 10 por operación) y por qué en el ejemplo de Acton se espera diez veces más de lo que se calcula.',
    },
    {
      id: 'bytes-desperdiciados',
      compromiso:
        'Cómo se cuenta qué parte de cada línea de 64 bytes usa de verdad un bucle, con el caso de una estructura de la que solo se leen 4 bytes.',
    },
    {
      id: 'mismo-calculo-cincuenta-veces-mas-lento',
      compromiso:
        'El experimento de Nystrom con dos programas que hacían el mismo cálculo y se diferenciaban solo en los fallos de caché, y por qué en otra máquina la cifra sería otra.',
    },
    {
      id: 'arrays-contiguos',
      compromiso:
        'Qué cambia entre recorrer un array de componentes contiguos y uno de punteros a objetos repartidos por el montón, contado en líneas de caché y en saltos de puntero.',
    },
    {
      id: 'activos-al-principio',
      compromiso:
        'Cómo se mantienen los elementos activos al principio del array intercambiándolos al desactivar uno, para recorrer solo esos sin preguntar en cada vuelta.',
    },
    {
      id: 'procesar-por-existencia',
      compromiso:
        'Cómo el procesamiento existencial de Fabian sustituye la pregunta «¿hay que procesar esto?» por estar o no estar en una tabla, y cómo eso da polimorfismo sin funciones virtuales.',
    },
    {
      id: 'booleanos-que-casi-no-dicen-nada',
      compromiso:
        'Por qué un booleano que casi nunca cambia lleva muy poca información (Acton midió 0,732 bits por fotograma comprimiendo 10.000 fotogramas) y qué se hace en su lugar.',
    },
    {
      id: 'tablas-normalizadas',
      compromiso:
        'Cómo se guardan los datos de un juego en tablas normalizadas como en una base de datos relacional, con claves y formas normales, y por qué eso permite procesarlos como flujos.',
    },
    {
      id: 'buscar-y-ordenar-con-datos',
      compromiso:
        'Cuándo hace falta ordenar y cuándo basta con un índice, por qué buscar el mínimo es un problema de ordenación, y cómo mantener ordenado un array que cambia poco.',
    },
    {
      id: 'accesos-fantasma',
      compromiso:
        'Los accesos fantasma de Acton: por qué el compilador vuelve a leer y escribir un miembro en cada vuelta de un bucle cuando no puede probar que nadie lo ha cambiado, y cómo una copia local lo evita.',
    },
    {
      id: 'ayudar-al-compilador',
      compromiso:
        'Qué puede hacer el programador para que el compilador vectorice y reordene: evitar alias, no compartir líneas entre hilos, reducir saltos impredecibles y depender menos del orden.',
    },
    {
      id: 'definir-medir-analizar',
      compromiso:
        'La estrategia de Fabian para optimizar (definir el problema, medir, analizar, implementar y confirmar), y por qué sin el último paso no se sabe si se ganó algo.',
    },
    {
      id: 'mantener-datos-ordenados',
      compromiso:
        'Qué pasa con la depuración, las pruebas y la reutilización cuando el estado vive en tablas y no dentro de objetos, y por qué evitar punteros simplifica las vidas de los datos.',
    },
    {
      id: 'la-critica-a-los-objetos',
      compromiso:
        'Qué reprocha Fabian a la orientación a objetos (estado interno, pensar en instancias, jerarquías que no aguantan cambios) y en qué programas reconoce él mismo que el enfoque hace menos falta.',
    },
  ],
  prerrequisitos: ['datos-y-cache', 'bucle-del-juego'],
  dialogaCon: [
    'lo-que-hace-el-compilador',
    'simd',
    'patologias-concurrentes',
    'herencia-y-despacho',
    'particulas-en-cpu',
    'motor-de-almacenamiento',
  ],
  hitos: ['ms-2014-gpp-dod-fibers-ecs'],
  laminas: ['lam-linea-de-cache-desperdiciada'],
  instrumentos: ['ins-cuentas-de-servilleta', 'ins-activos-delante', 'ins-tablas-por-estado'],
  terminos: [
    'diseno-orientado-a-datos',
    'transformacion-de-datos',
    'procesamiento-existencial',
    'acceso-fantasma',
  ],
  fuentes: [
    '15_pap_2014_acton_data_oriented_design_cppcon',
    '15_lib_2014_nystrom_gpp_data_locality',
    '15_lib_2018_fabian_dodbook_01_data_oriented_design',
    '15_lib_2018_fabian_dodbook_02_relational_databases',
    '15_lib_2018_fabian_dodbook_03_existential_processing',
    '15_lib_2018_fabian_dodbook_06_searching',
    '15_lib_2018_fabian_dodbook_07_sorting',
    '15_lib_2018_fabian_dodbook_08_optimisations',
    '15_lib_2018_fabian_dodbook_09_helping_the_compiler',
    '15_lib_2018_fabian_dodbook_10_maintenance_and_reuse',
    '15_lib_2018_fabian_dodbook_11_whats_wrong',
  ],
  hilos: ['particulas'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
});

const c15 = planificar({
  id: 'cinco-arquitecturas',
  titulo: 'Cinco arquitecturas para el mismo problema',
  pregunta:
    'Tengo tres tipos de partícula con comportamientos distintos: ¿las escribo con herencia y virtuales, con una tabla de funciones, con std::variant, con un array por tipo o con un ECS, y cómo sé que las cinco dan el mismo resultado?',
  promesa:
    'Sabrás escribir el mismo simulador de partículas de cinco formas, comprobar con una suma de comprobación que las cinco calculan lo mismo y comparar lo que ocupa cada una en memoria, cuántas indirecciones hace por paso y cuánto cuesta añadirle un tipo nuevo.',
  bloques: ['P'],
  temas: [
    {
      id: 'mismo-problema-cinco-veces',
      compromiso:
        'El problema de partículas «P» con tres comportamientos, su estado inicial a partir de una semilla y lo que deben cumplir las cinco versiones para poder compararse.',
    },
    {
      id: 'jerarquia-con-virtuales',
      compromiso:
        'La versión con una clase base y funciones virtuales: una petición de memoria por partícula, el puntero a la tabla virtual dentro de cada objeto y una llamada indirecta por partícula y paso.',
    },
    {
      id: 'tabla-de-funciones',
      compromiso:
        'La versión en C con un campo de tipo y un array de punteros a función: memoria contigua y llamada indirecta, y por qué añadir un comportamiento solo toca un sitio.',
    },
    {
      id: 'variant-y-visit',
      compromiso:
        'La versión con std::variant: cuánto ocupa (la alternativa mayor más el discriminante y el relleno), cómo despacha std::visit y qué pasa cuando los tipos tienen tamaños muy distintos.',
    },
    {
      id: 'un-array-por-tipo',
      compromiso:
        'La versión con un array por campo y un bucle por tipo, sin despacho en el recorrido, y por qué el compilador la puede vectorizar y las otras no.',
    },
    {
      id: 'componentes-y-sistemas',
      compromiso:
        'La versión con entidades, componentes y sistemas: qué componentes necesita cada tipo de partícula y qué recorre cada sistema.',
    },
    {
      id: 'tipo-en-el-puntero',
      compromiso:
        'Cómo PBRT-v4 guarda el tipo de un objeto en los 7 bits altos de un puntero de 64 bits y despacha con un switch, y por qué así el mismo código funciona en la GPU.',
    },
    {
      id: 'demostrar-que-hacen-lo-mismo',
      compromiso:
        'Cómo se demuestra que las cinco versiones calculan lo mismo: misma semilla, mismos pasos, estado ordenado por identificador y una suma de comprobación, sin que el compilador fusione operaciones de forma distinta en cada una.',
    },
    {
      id: 'medir-lo-que-cuesta',
      compromiso:
        'Qué se mide en cada versión (bytes por partícula, peticiones de memoria, saltos de puntero, llamadas indirectas, líneas de caché tocadas) y con cuántas partículas cambia cuál es la más rápida.',
    },
    {
      id: 'anadir-un-tipo-nuevo',
      compromiso:
        'Qué archivos y líneas cambian en cada versión al añadir un cuarto tipo de partícula, y por qué ese coste también cuenta al elegir.',
    },
    {
      id: 'tres-velocidades',
      compromiso:
        'Las tres velocidades de Nystrom (desarrollar a largo plazo, ejecutar y entregar hoy) y por qué ninguna de las cinco versiones gana en las tres.',
    },
    {
      id: 'el-objeto-gigante',
      compromiso:
        'Cómo una clase de jugador que lo hace todo llega a miles de líneas, y cómo los componentes la parten por dominios hasta que la entidad deja de existir como clase.',
    },
    {
      id: 'un-caso-medido',
      compromiso:
        'El caso de Nikolov, que comparó las animaciones CSS de Chromium con las de su motor orientado a datos: los tiempos (6,833 ms frente a 1,116 ms), qué cambió en los datos y qué inconvenientes cuenta él mismo.',
    },
    {
      id: 'paradigmas-que-conviven',
      compromiso:
        'Un mismo motor con ECS para las partículas, objetos con virtuales para lo que es raro y funciones puras dentro de los sistemas, comprobando que la suma no cambia.',
    },
  ],
  prerrequisitos: ['diseno-orientado-a-datos', 'herencia-y-despacho'],
  dialogaCon: [
    'genericos-o-virtuales',
    'paradigmas',
    'particulas-en-cpu',
    'particulas-en-gpu',
    'patrones-clasicos-de-comportamiento',
  ],
  mitos: [15],
  laboratorios: ['lab10'],
  laminas: ['lam-cinco-formas-en-memoria'],
  instrumentos: ['ins-anadir-un-tipo'],
  terminos: ['tabla-de-funciones', 'componente', 'suma-de-comprobacion-de-estado'],
  fuentes: [
    '15_pap_2018_nikolov_oop_is_dead_long_live_dod_cppcon',
    '15_lib_2014_nystrom_gpp_component',
    '15_lib_2014_nystrom_gpp_architecture_performance_games',
    '15_lib_2018_fabian_dodbook_04_component_based_objects',
    '15_lib_2023_pharr_jakob_humphreys_pbrt4_containers_memory',
    '15_lib_2018_fabian_dodbook_01_data_oriented_design',
  ],
  hilos: ['particulas'],
  hiperaristas: ['he-game-engines-graphics-and-dod-ecs'],
});

const c16 = planificar({
  id: 'ecs',
  titulo: 'ECS por dentro',
  pregunta:
    'Cuando añado un componente Velocidad a una entidad, ¿qué bytes se mueven en EnTT y cuáles en Flecs, y por eso una recorre más deprisa y la otra cambia más deprisa?',
  promesa:
    'Sabrás cómo guardan sus datos un ECS de arquetipos y uno de conjuntos dispersos, cuánto cuesta en cada uno recorrer, añadir y quitar componentes, cómo se identifican entidades y tipos, y cómo se modifican y planifican los sistemas sin romper lo que se está recorriendo.',
  bloques: ['P'],
  temas: [
    {
      id: 'de-objetos-a-indices',
      compromiso:
        'Cómo se pasa de objetos de juego que guardan sus componentes en mapas a entidades que son solo índices, con los componentes de un mismo tipo juntos.',
    },
    {
      id: 'reciclar-identificadores',
      compromiso:
        'Por qué hay que reutilizar los índices de entidades borradas y cómo una versión guardada en los bits altos del identificador detecta las asas que apuntan a una entidad ya muerta.',
    },
    {
      id: 'tablas-por-arquetipo',
      compromiso:
        'Cómo un ECS de arquetipos guarda juntas todas las entidades con el mismo conjunto de componentes, en una tabla con una columna por componente, y por qué recorrerla es lineal.',
    },
    {
      id: 'mudarse-de-tabla',
      compromiso:
        'Qué pasa al añadir o quitar un componente en un ECS de arquetipos: la entidad y todos sus componentes se mudan a otra tabla, que se crea si no existía.',
    },
    {
      id: 'consultas-con-cache',
      compromiso:
        'Cómo Flecs guarda en cada consulta la lista de tablas que le encajan, por qué esa caché es barata y en qué cuatro casos conviene una consulta sin caché.',
    },
    {
      id: 'un-almacen-por-componente',
      compromiso:
        'Cómo un ECS de conjuntos dispersos guarda cada tipo de componente en su propio almacén, con un array disperso indexado por entidad y uno denso sin huecos, y por qué añadir y quitar no mueve nada más.',
    },
    {
      id: 'recorrer-varios-almacenes',
      compromiso:
        'Qué cuesta recorrer las entidades que tienen a la vez dos o tres componentes guardados en almacenes separados, y cómo se elige el almacén más pequeño para empezar.',
    },
    {
      id: 'grupos-que-ordenan',
      compromiso:
        'Cómo los grupos de EnTT se adueñan de varios almacenes y los mantienen ordenados igual, para recorrerlos sin comprobaciones ni saltos, y qué limitaciones imponen.',
    },
    {
      id: 'arrays-por-paginas',
      compromiso:
        'Por qué el array disperso se parte en páginas, con el caso de 200.000 entidades y un componente que solo tiene la última.',
    },
    {
      id: 'identificar-tipos',
      compromiso:
        'Por qué C++ no da un identificador estable para cada tipo, qué hace EnTT para generar el suyo y qué problemas aparecen al cruzar bibliotecas dinámicas.',
    },
    {
      id: 'cambiar-mientras-se-recorre',
      compromiso:
        'Qué pasa si un sistema añade o borra entidades mientras las recorre, y cómo Flecs encola esos cambios en etapas que se aplican al terminar.',
    },
    {
      id: 'sistemas-en-hilos',
      compromiso:
        'Qué partes de un ECS se pueden usar desde varios hilos a la vez, según qué componentes lee y escribe cada sistema.',
    },
    {
      id: 'fases-y-anotaciones',
      compromiso:
        'Cómo Flecs ordena los sistemas en fases dentro de cada fotograma y cómo las anotaciones de lectura y escritura de una consulta le dicen al planificador qué puede ir en paralelo.',
    },
    {
      id: 'relaciones-entre-entidades',
      compromiso:
        'Cómo se guardan relaciones como «es hija de» en forma de pares de relación y destino, y cómo se consultan los hijos de una entidad.',
    },
    {
      id: 'arquetipos-o-dispersos',
      compromiso:
        'Cuándo conviene cada modelo según cuántas veces se añaden y quitan componentes y cuánto se recorre, medido en el laboratorio, y por qué el autor de EnTT dice que es cuestión de gusto.',
    },
  ],
  prerrequisitos: ['cinco-arquitecturas', 'datos-y-cache'],
  dialogaCon: [
    'tablas-hash',
    'trabajos-del-fotograma',
    'motor-de-almacenamiento',
    'abi-y-ffi',
    'patrones-de-juegos',
  ],
  laboratorios: ['lab10'],
  laminas: ['lam-arquetipos-y-dispersos'],
  instrumentos: ['ins-identificador-con-version'],
  terminos: [
    'ecs',
    'entidad',
    'arquetipo',
    'consulta-ecs',
    'grupo-propietario',
    'operacion-diferida',
    'relacion-entre-entidades',
  ],
  fuentes: [
    '15_gui_2019_caini_ecs_back_and_forth_part1_intro',
    '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets',
    '15_gui_2019_caini_ecs_back_and_forth_part3_groups',
    '15_gui_2020_caini_ecs_back_and_forth_part8_sparse_sets_internals',
    '15_gui_2020_caini_ecs_back_and_forth_part9_pagination',
    '15_esp_2026_entt_entity_registry_docs',
    '15_esp_2026_entt_core_architecture_docs',
    '15_esp_2026_flecs_queries',
    '15_esp_2026_flecs_manual',
    '15_esp_2026_flecs_design_with_flecs',
    '15_esp_2026_flecs_relationships',
  ],
  hilos: ['particulas'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts', 'he-game-engines-graphics-and-dod-ecs'],
});

export const volumen7: PlanDeVolumen = {
  numero: 7,
  nombre: 'Sistemas',
  titulo: 'Sistemas: videojuegos, patrones de diseño y sistemas distribuidos',
  resumen:
    'Motores de videojuegos que tienen 16 ms para cada imagen, patrones de diseño medidos por lo que ocupan en memoria y por las indirecciones que añaden, y programas repartidos entre máquinas que fallan y no comparten memoria ni reloj.',
  carpetas: ['15_videojuegos_motores_dod_y_ecs', '16_patrones_diseno_y_arquitectura_sistemas'],
  capitulos: [c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12, c13, c14, c15, c16],
};

export default volumen7;
