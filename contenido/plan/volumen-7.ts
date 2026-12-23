/**
 * Plan del volumen 7: sistemas. Videojuegos, patrones de diseño y sistemas distribuidos.
 *
 * Aquí convergen los seis volúmenes anteriores en sistemas reales: motores que deben terminar un
 * fotograma en 16 ms, patrones que se juzgan por los bytes y las indirecciones que cuestan, y
 * máquinas que deben ponerse de acuerdo sin compartir memoria ni reloj.
 *
 * Respecto al esqueleto (38 capítulos) se han añadido 13 para que ninguno pase de unas 9000
 * palabras y para cubrir huecos del encargo y de la biblioteca: fisica-de-cuerpos-rigidos,
 * deteccion-de-colisiones, dibujar-menos, trazado-de-caminos, diseno-orientado-a-datos,
 * patrones-de-recorrido-y-creacion, patrones-paralelos, pila-de-red, protocolos-de-la-web,
 * llamadas-remotas, registro-y-recuperacion, resiliencia-entre-servicios y
 * repartir-carga-y-maquinas. Kafka se cuenta en colas-y-contrapresion y en gfs-mapreduce-y-bigtable,
 * no en almacenes-de-hiperescala; la idempotencia, en llamadas-remotas; la inyección de
 * dependencias, en arquitecturas-de-software; el disyuntor, los mamparos y las particiones
 * barajadas, en resiliencia-entre-servicios, y Maglev y Borg, en repartir-carga-y-maquinas. No se ha
 * quitado nada.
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
        'Qué es el sobredibujo, cómo se mide en escrituras por píxel y por qué un pintor sobre 10 000 polígonos hace que el ritmo de fotogramas dependa de hacia dónde se mira.',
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
        'Por qué Quake escribe la profundidad del mundo sin compararla y solo la comprueba al dibujar entidades, y cuánto cuesta en memoria (128 000 bytes a 320×200, dos por píxel) y en tiempo.',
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
        'Cómo se pasó de un cauce de función fija a etapas programables, por qué un sombreador es un programa pequeño que se ejecuta por vértice o por fragmento sin ver a sus vecinos y cómo la G80 de 2006 sustituyó los cauces separados de vértices y píxeles por un único procesador unificado.',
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
    '17-2009-nvidia-fermi-gf100-whitepaper',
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
        'Cómo avanza el proyecto de partículas con paso fijo y cómo la huella SHA-256 del volcado canónico del volumen 6 (las partículas ordenadas por identificador, con los bits de cada campo) tras miles de pasos demuestra que dos ejecuciones son idénticas.',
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
    'particulas-en-cpu',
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
    'Sabrás diseñar un sistema de trabajos con un grupo de hilos, contadores y fibras, explicar qué cuesta cada pieza en memoria y en sincronización, solapar fotogramas en vuelo entre CPU y GPU y gestionar la memoria por fotograma sin cerrojos.',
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
        'Por qué crear un hilo por tarea es caro y peligroso, y cómo un grupo fijo de hilos, uno por núcleo, convierte repartir trabajo en una operación ligera.',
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
        'Por qué los recursos del grafo son handles (índices en un array) sin memoria hasta su primer uso, y qué permite eso al declarar, por ejemplo, un búfer de profundidad que otro pase podría escribir.',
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
        'Cómo funciona una llamada de dibujo indirecta cuyos argumentos escribe un sombreador de cálculo en un búfer, y por qué con ella dos llamadas pueden dibujar 250 000 objetos.',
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
        'Qué problema resuelve Lumen: luz indirecta que cambia con el mundo sin el precálculo de los mapas de luz, que usaba 100 000 veces más tiempo, y los tres problemas que eso plantea.',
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
        'Cómo la heurística de área superficial, que en las colisiones elegía dónde insertar una hoja nueva, decide al construir de arriba abajo dónde partir un nodo según la probabilidad de que un rayo atraviese cada hijo, y qué da por hecho sobre los rayos.',
    },
    {
      id: 'cubetas',
      compromiso:
        'Cómo se evalúa la heurística probando solo los cortes entre unas pocas cubetas, y por qué según Wald con 16 cubetas el árbol queda muy cerca del óptimo y con 4 ya es razonable.',
    },
    {
      id: 'reconstruir-cada-fotograma',
      compromiso:
        'Cuándo conviene reajustar las cajas de un árbol existente y cuándo reconstruirlo desde cero, con la reconstrucción de Wald de un dragón de 252 000 triángulos en menos de 20 ms.',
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
        'Por qué un booleano que casi nunca cambia lleva muy poca información (Acton midió 0,732 bits por fotograma comprimiendo 10 000 fotogramas) y qué se hace en su lugar.',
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
    'calculo-de-servilleta',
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
    'Sabrás escribir el mismo simulador de partículas de cinco formas, comprobar con la huella SHA-256 del volcado canónico que las cinco calculan lo mismo y comparar lo que ocupa cada una en memoria, cuántas indirecciones hace por paso y cuánto cuesta añadirle un tipo nuevo.',
  bloques: ['P'],
  temas: [
    {
      id: 'mismo-problema-cinco-veces',
      compromiso:
        'El problema de partículas «P» con las constantes y el orden de operaciones del volumen 6, repartido en tres comportamientos, su estado inicial a partir de una semilla y lo que deben cumplir las cinco versiones para poder compararse.',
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
        'Cómo se demuestra que las cinco versiones calculan lo mismo: misma semilla, mismos pasos y la huella SHA-256 del volcado canónico, con el estado ordenado por identificador, sin que el compilador fusione operaciones de forma distinta en cada una.',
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
        'Un mismo motor con ECS para las partículas, objetos con virtuales para lo que es raro y funciones puras dentro de los sistemas, comprobando que la huella del volcado no cambia.',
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
  terminos: ['tabla-de-funciones', 'componente'],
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
    'Cuando añado un componente Velocidad a una entidad, ¿qué bytes se mueven en EnTT y cuáles en Flecs, y por qué uno de los dos recorre más deprisa y el otro cambia más deprisa?',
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
        'Por qué hay que reutilizar los índices de entidades borradas y cómo una versión guardada en los bits altos del identificador detecta los handles que apuntan a una entidad ya muerta.',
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
        'Por qué el array disperso se parte en páginas, con el caso de 200 000 entidades y un componente que solo tiene la última.',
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

const c17 = planificar({
  id: 'dividir-un-sistema',
  titulo: 'Dividir para entender',
  pregunta:
    'Mi programa ya tiene veinte archivos y cada cambio toca diez: ¿con qué criterio se parte un sistema en piezas para que los cambios toquen pocas, y qué cuesta cada frontera?',
  promesa:
    'Sabrás partir un sistema según las decisiones que pueden cambiar, ordenar las piezas por quién usa a quién, distinguir la complejidad que trae el problema de la que añade la solución y decir qué es un patrón de diseño y cuándo sobra.',
  bloques: ['S'],
  temas: [
    {
      id: 'sistema-no-es-algoritmo',
      compromiso:
        'Por qué diseñar un sistema se parece poco a diseñar un algoritmo según Lampson: requisitos que cambian, muchas interfaces internas y ninguna medida clara del éxito.',
    },
    {
      id: 'niveles-de-the',
      compromiso:
        'Cómo Dijkstra ordenó el sistema THE en seis niveles estrictos, qué recurso esconde cada uno a los de arriba (procesador, tambor, consola, periféricos) y por qué el operador quedó en el nivel 5.',
    },
    {
      id: 'probar-de-abajo-arriba',
      compromiso:
        'Cómo los niveles permitieron probar THE de abajo arriba con procesos de prueba, y por qué sin ellos el número de estados que había que provocar habría hecho imposible la prueba exhaustiva.',
    },
    {
      id: 'goto-y-estructura',
      compromiso:
        'Qué argumentaba Dijkstra contra el goto (acercar el texto del programa al proceso que ejecuta) y por qué esa idea lleva a construir programas con piezas de entrada y salida únicas.',
    },
    {
      id: 'dos-divisiones-de-kwic',
      compromiso:
        'Las dos formas de dividir el índice KWIC de Parnas, por pasos del diagrama de flujo o por decisiones escondidas, y qué módulos cambian en cada una ante los cambios probables que él enumera.',
    },
    {
      id: 'esconder-una-decision',
      compromiso:
        'Cómo se elige qué esconde cada módulo empezando por la lista de decisiones difíciles o probables de cambiar, y por qué entonces los módulos dejan de coincidir con los pasos del proceso.',
    },
    {
      id: 'quien-usa-a-quien',
      compromiso:
        'La relación «usa» de Parnas (A usa B si A solo funciona bien cuando B está bien implementado), por qué conviene que no tenga ciclos y cómo permite entregar subconjuntos del sistema.',
    },
    {
      id: 'acoplamiento-y-cohesion',
      compromiso:
        'Qué significan acoplamiento y cohesión contados en cambios: cuántos módulos hay que tocar para cada cambio probable y cuántas cosas distintas cambian dentro de un módulo.',
    },
    {
      id: 'precio-de-una-frontera',
      compromiso:
        'Qué cuesta cada frontera entre piezas en una máquina real (llamadas indirectas, copias, conversiones de formato) y cuándo una capa de más se nota en el tiempo de ejecución.',
    },
    {
      id: 'esencial-y-accidental',
      compromiso:
        'La distinción de Brooks entre la dificultad esencial y la accidental del software, y su cuenta de que, si lo accidental no pasa de 9/10 del esfuerzo, quitarlo no da un orden de magnitud.',
    },
    {
      id: 'complejidad-del-estado',
      compromiso:
        'Por qué Moseley y Marks señalan el estado y el orden de ejecución como las fuentes principales de complejidad, y cómo separan el estado esencial del que solo existe para ir más deprisa.',
    },
    {
      id: 'pistas-de-lampson',
      compromiso:
        'Algunas pistas de Lampson con su ejemplo (hacer una cosa y hacerla bien, separar el caso normal del peor caso, reutilizar una buena idea en vez de generalizarla) y por qué él mismo dice que no son reglas.',
    },
    {
      id: 'objetivos-y-tecnicas',
      compromiso:
        'Los objetivos que Lampson propone en 2020 para un sistema (simple, a tiempo, eficiente, adaptable, fiable y agradable) y sus tres técnicas: aproximar, avanzar por pasos y dividir.',
    },
    {
      id: 'que-es-un-patron',
      compromiso:
        'Qué es un patrón de diseño según Gamma y otros en 1993 (un tema de diseño que se repite, con nombre, intención y consecuencias) y qué se mira de cada uno: lo que ocupa, las indirecciones que añade y el cambio que absorbe.',
    },
    {
      id: 'cuando-sobra-un-patron',
      compromiso:
        'Cómo se reconoce que un patrón sobra: cuando el cambio que absorbe no va a llegar, cuando el lenguaje ya lo resuelve o cuando su coste en memoria e indirecciones es mayor que lo que ahorra.',
    },
  ],
  prerrequisitos: ['objetos-y-abstraccion', 'procesos'],
  dialogaCon: [
    'interprete',
    'herencia-y-despacho',
    'paradigmas',
    'arquitecturas-de-software',
    'disenar-un-sistema',
  ],
  hitos: ['ms-1968-dijkstra-structured-programming', 'ms-1968-dijkstra-the-layered-os'],
  laminas: ['lam-niveles-de-the'],
  instrumentos: ['ins-dos-divisiones-de-kwic', 'ins-grafo-de-usos'],
  terminos: [
    'ocultacion-de-informacion',
    'relacion-usa',
    'acoplamiento',
    'cohesion',
    'complejidad-esencial',
    'complejidad-accidental',
    'patron-de-diseno',
  ],
  fuentes: [
    '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
    '05-1968-dijkstra-ewd215-go-to-considered-harmful',
    '05-1972-parnas-criteria-decomposing-systems-into-modules',
    '16_pap_1979_parnas_designing_software_extension_contraction',
    '16_pap_1986_brooks_no_silver_bullet_unc_tr86_020',
    '16_pap_2006_moseley_marks_out_of_the_tar_pit',
    '16_pap_1983_lampson_hints_for_computer_system_design',
    '16_pap_2020_lampson_hints_and_principles_computer_system_design',
    '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
  ],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c18 = planificar({
  id: 'patrones-clasicos-de-comportamiento',
  titulo: 'Patrones clásicos I: comportamiento',
  pregunta:
    'Si escribo Strategy con una clase base y un unique_ptr, ¿cuántas peticiones de memoria y cuántos saltos de puntero pago en cada llamada, y qué me daría una lambda o un switch en su lugar?',
  promesa:
    'Sabrás dibujar en memoria Strategy, State, Observer, Command y los demás patrones de comportamiento de los GoF, contar lo que cuesta cada llamada, escribir la alternativa con funciones, variantes o plantillas y decidir cuándo el patrón sobra.',
  bloques: ['S'],
  temas: [
    {
      id: 'de-donde-salen',
      compromiso:
        'Cómo nació el catálogo de los GoF (el artículo de ECOOP 1993 y el libro de 1994) y qué añadió POSA2 para concurrencia y red, sin repetir las fichas del libro.',
    },
    {
      id: 'strategy-en-memoria',
      compromiso:
        'Strategy como objeto con funciones virtuales: la petición de memoria, el puntero a la tabla virtual y los dos saltos de cada llamada, dibujados byte a byte.',
    },
    {
      id: 'strategy-sin-objetos',
      compromiso:
        'Las alternativas a Strategy (puntero a función, lambda como parámetro de plantilla, std::function con su búfer pequeño) y lo que cuesta cada una en bytes, saltos y código generado.',
    },
    {
      id: 'estado-con-switch',
      compromiso:
        'Cómo se escribe una máquina de estados con un enum y un switch, y en qué momento empieza a doler: estados con datos propios y transiciones repartidas por todo el código.',
    },
    {
      id: 'objetos-estado',
      compromiso:
        'El patrón State con objetos estado estáticos o creados en cada transición, sus acciones de entrada y salida y la memoria que usa cada opción.',
    },
    {
      id: 'maquinas-de-estados-compuestas',
      compromiso:
        'Máquinas de estados concurrentes, jerárquicas y con pila (como la de Nystrom para un personaje que dispara mientras salta), y qué problema resuelve cada una.',
    },
    {
      id: 'estados-como-funciones',
      compromiso:
        'Las máquinas de estados jerárquicas de Samek en C: cada estado es una función con la misma firma, la máquina guarda solo un puntero a la del estado actual y un evento que un estado no trata sube a su estado padre.',
    },
    {
      id: 'observer-por-dentro',
      compromiso:
        'Observer como una lista de punteros y una llamada síncrona por observador, por qué no es lento por sí mismo y qué lo vuelve lento cuando se confunde con un sistema de mensajes.',
    },
    {
      id: 'observar-sin-pedir-memoria',
      compromiso:
        'Cómo se registran observadores sin pedir memoria cada vez, con una lista enlazada dentro de los propios observadores o un pool de nodos.',
    },
    {
      id: 'observadores-olvidados',
      compromiso:
        'Qué pasa cuando se destruye un sujeto o un observador sin darse de baja, y por qué el problema sigue con recolector de basura (el oyente olvidado).',
    },
    {
      id: 'ordenes-como-datos',
      compromiso:
        'Command como una llamada convertida en objeto: asignar controles a acciones, dar órdenes a cualquier actor y por qué en lenguajes con clausuras basta una clausura.',
    },
    {
      id: 'deshacer-y-rehacer',
      compromiso:
        'Cómo se implementa deshacer y rehacer con un historial de órdenes que saben revertirse, y cuánta memoria ocupa ese historial.',
    },
    {
      id: 'plantilla-y-cadena',
      compromiso:
        'Template Method y Chain of Responsibility vistos en memoria: un gancho virtual frente a una función pasada, y una cadena de manejadores como lista enlazada que se recorre hasta que uno responde.',
    },
    {
      id: 'mediador-y-recuerdo',
      compromiso:
        'Mediator como un objeto central que conoce a todos y Memento como una copia del estado guardada aparte, con lo que cuesta copiar ese estado.',
    },
    {
      id: 'patrones-que-desaparecen',
      compromiso:
        'Por qué según Norvig 16 de los 23 patrones de los GoF desaparecen o se simplifican con tipos y funciones de primera clase, macros, métodos múltiples o módulos, y cuáles quedan en C++ y en Rust.',
    },
    {
      id: 'sustituir-sin-sorpresas',
      compromiso:
        'El requisito de subtipo de Liskov y Wing (lo que se puede probar de un tipo debe cumplirse en sus subtipos) y su ejemplo de una pila y una cola con las mismas firmas que no se pueden intercambiar.',
    },
  ],
  prerrequisitos: ['dividir-un-sistema', 'herencia-y-despacho'],
  dialogaCon: [
    'clausuras',
    'envoltorio-de-invocacion',
    'genericos-o-virtuales',
    'patrones-empotrados',
    'patrones-de-juegos',
  ],
  hitos: ['ms-1995-gof-posa2-design-patterns'],
  laboratorios: ['lab11'],
  laminas: ['lam-strategy-en-cinco-formas'],
  instrumentos: ['ins-maquina-de-estados', 'ins-historial-de-ordenes'],
  terminos: ['strategy', 'state', 'observer', 'command', 'requisito-de-subtipo', 'oyente-olvidado'],
  fuentes: [
    '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
    '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
    '15_lib_2014_nystrom_gpp_command',
    '15_lib_2014_nystrom_gpp_observer',
    '15_lib_2014_nystrom_gpp_state',
    '05-1994-liskov-wing-behavioral-notion-of-subtyping',
    'samek-2009-uml-statecharts-cpp-2ed',
  ],
  lecturas: ['16_com_1994_gamma_helm_johnson_vlissides_design_patterns_gof'],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c19 = planificar({
  id: 'patrones-clasicos-de-estructura',
  titulo: 'Patrones clásicos II: estructura',
  pregunta:
    'Cada vez que envuelvo un objeto en otro para adaptarlo, decorarlo o protegerlo añado un salto de puntero: ¿cuántas capas aguanta un bucle caliente y cuándo merece la pena pagarlas?',
  promesa:
    'Sabrás dibujar en memoria Adapter, Bridge, Composite, Decorator, Facade, Flyweight y Proxy, contar las indirecciones que añade cada uno y escribir la versión que resuelve lo mismo al compilar cuando el cambio que absorben no ocurre en ejecución.',
  bloques: ['S'],
  temas: [
    {
      id: 'componer-objetos',
      compromiso:
        'Qué tienen en común los patrones estructurales (componer objetos o clases en estructuras mayores) y cómo los clasificaba el artículo de 1993 por clase, objeto o compuesto.',
    },
    {
      id: 'adaptar-una-interfaz',
      compromiso:
        'Adapter de clase con herencia privada y Adapter de objeto con un puntero y reenvío: qué cuesta cada uno por llamada y cómo se escribe lo mismo en Rust con un tipo nuevo que implementa un rasgo.',
    },
    {
      id: 'separar-abstraccion-e-implementacion',
      compromiso:
        'Bridge como un puntero de la abstracción a su implementación, por qué permite cambiar la implementación sin recompilar a los clientes y qué cuesta ese puntero.',
    },
    {
      id: 'arboles-de-objetos',
      compromiso:
        'Composite como árbol de nodos con operaciones virtuales, cómo queda repartido por el montón y cómo se guarda el mismo árbol en un array plano con índices al padre.',
    },
    {
      id: 'decorar-por-capas',
      compromiso:
        'Decorator como cadena de envoltorios con una petición de memoria y una llamada indirecta por capa, y cómo las plantillas resuelven la cadena al compilar cuando las capas se conocen de antemano.',
    },
    {
      id: 'fachada-y-modulos',
      compromiso:
        'Facade como interfaz simple sobre un subsistema y por qué, según Norvig, con un sistema de módulos basta con exportar los nombres adecuados.',
    },
    {
      id: 'compartir-estado-intrinseco',
      compromiso:
        'Flyweight como separación entre el estado que se comparte y el que depende del contexto, con el ejemplo del terreno de Nystrom y cuánta memoria ahorra.',
    },
    {
      id: 'tres-proxies',
      compromiso:
        'Los tres usos de Proxy que describe el artículo de 1993 (representante remoto, carga bajo demanda y control de acceso) y por qué un puntero inteligente es un proxy.',
    },
    {
      id: 'proxy-remoto-que-engana',
      compromiso:
        'Por qué un proxy remoto que se presenta como un objeto local esconde la latencia y los fallos parciales, y qué tiene que decir de eso la nota de Waldo y otros.',
    },
    {
      id: 'envolver-sin-cambiar-el-contrato',
      compromiso:
        'Qué debe cumplir un envoltorio para sustituir a lo que envuelve según el requisito de subtipo de Liskov y Wing, con un decorador que rompe una propiedad de historia.',
    },
    {
      id: 'capas-en-un-bucle-caliente',
      compromiso:
        'Cuántas capas de envoltorio virtual se notan en un bucle que se ejecuta millones de veces, medido con el ensamblador de la llamada y no con intuiciones.',
    },
    {
      id: 'catalogo-que-cambio',
      compromiso:
        'Qué nombres traía la tabla del artículo de 1993 (Solitaire, Glue, Wrapper, Walker) y por qué un catálogo de patrones es un vocabulario que se ajusta con el uso.',
    },
  ],
  prerrequisitos: ['patrones-clasicos-de-comportamiento'],
  dialogaCon: [
    'punteros-inteligentes',
    'rasgos-en-rust',
    'idiomas-de-cpp-y-rust',
    'dibujar-menos',
    'llamadas-remotas',
  ],
  laminas: ['lam-composite-en-memoria'],
  instrumentos: ['ins-cadena-de-decoradores', 'ins-tipos-de-proxy'],
  terminos: ['adapter', 'bridge', 'composite', 'decorator', 'facade', 'flyweight', 'proxy'],
  fuentes: [
    '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
    '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
    '15_lib_2014_nystrom_gpp_flyweight',
    '05-1994-liskov-wing-behavioral-notion-of-subtyping',
  ],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c20 = planificar({
  id: 'patrones-de-recorrido-y-creacion',
  titulo: 'Patrones clásicos III: recorrer, interpretar y crear',
  pregunta:
    'Mi mini-lenguaje guarda cada expresión como un árbol de objetos con un eval virtual: ¿cuánta memoria gasta ese árbol, por qué es lento y qué cambia si lo recorro con Visitor, con std::variant o desde un array?',
  promesa:
    'Sabrás escribir el árbol de un mini-lenguaje de tres formas que dan el mismo resultado, recorrerlo con iteradores y visitantes, medir lo que cuesta cada representación y crear objetos con fábricas, constructores por pasos y prototipos sin caer en un Singleton que no hace falta.',
  bloques: ['S'],
  temas: [
    {
      id: 'iteradores-externos-e-internos',
      compromiso:
        'La diferencia entre un iterador externo, que el cliente avanza, y uno interno, que llama a una función por elemento, y qué estado guarda cada uno en C++ y en Rust.',
    },
    {
      id: 'doble-despacho',
      compromiso:
        'Cómo Visitor elige la operación según dos tipos a la vez con dos llamadas virtuales por nodo, y por qué añadir un tipo de nodo obliga a tocar todos los visitantes.',
    },
    {
      id: 'visitar-con-variant',
      compromiso:
        'Cómo std::variant con std::visit, o un enum con match en Rust, hacen el trabajo de Visitor con un conjunto cerrado de tipos y qué se gana y se pierde con ello.',
    },
    {
      id: 'interpretar-un-arbol-de-objetos',
      compromiso:
        'El patrón Interpreter aplicado al mini-lenguaje «L»: cada nodo es un objeto con eval, cuánta memoria ocupa una expresión pequeña y por qué Nystrom dice que casi ningún lenguaje usado se ejecuta así.',
    },
    {
      id: 'arbol-en-un-array',
      compromiso:
        'Cómo se guarda el mismo árbol en un array de nodos que se refieren por índice, y cuánto cambian la memoria y los saltos de puntero al evaluarlo.',
    },
    {
      id: 'del-arbol-al-bytecode',
      compromiso:
        'Por qué el siguiente paso es compilar el árbol a instrucciones para una máquina de pila, y qué se gana en memoria y en tiempo respecto a recorrer el árbol.',
    },
    {
      id: 'tres-evaluadores-un-resultado',
      compromiso:
        'Cómo se comprueba que los evaluadores de «L» basados en objetos, en variant y en array dan el mismo valor para miles de programas generados al azar.',
    },
    {
      id: 'constructor-virtual',
      compromiso:
        'Factory Method como un constructor que deciden las subclases, Abstract Factory como una familia de fábricas, y su versión con una tabla de funciones de creación indexada por tipo.',
    },
    {
      id: 'construir-por-pasos',
      compromiso:
        'Builder para objetos con muchos parámetros opcionales, y cuándo bastan en C++ los inicializadores designados o en Rust un constructor con valores por defecto.',
    },
    {
      id: 'clonar-un-prototipo',
      compromiso:
        'Prototype como creación por copia de una instancia ya configurada, las funciones de generación de Nystrom y los prototipos para describir datos de juego que heredan unos de otros.',
    },
    {
      id: 'lenguajes-de-prototipos',
      compromiso:
        'Cómo Self y JavaScript construyen objetos a partir de prototipos y no de clases, y qué cuenta Nystrom de su experiencia al intentar programar así.',
    },
    {
      id: 'singleton-y-su-precio',
      compromiso:
        'Por qué Singleton junta dos problemas distintos (una sola instancia y acceso global), qué cuesta tener estado global y cuándo se inicializa una variable estática en C++.',
    },
    {
      id: 'en-lugar-de-un-singleton',
      compromiso:
        'Qué hacer en vez de un Singleton: comprobar si la clase hace falta, pasar la instancia como parámetro, colgarla de una clase base o de otro objeto que ya es único.',
    },
    {
      id: 'crear-con-funciones-y-tipos',
      compromiso:
        'Por qué Norvig ve más simples las fábricas con tipos de primera clase y el Builder con métodos múltiples, y qué queda de ellos en C++ y Rust.',
    },
  ],
  prerrequisitos: ['patrones-clasicos-de-comportamiento', 'interprete'],
  dialogaCon: [
    'maquina-virtual',
    'iteradores-y-rangos',
    'construir-y-destruir',
    'patrones-funcionales',
    'patrones-de-juegos',
  ],
  laminas: ['lam-tres-arboles-de-l'],
  instrumentos: ['ins-evaluador-de-l', 'ins-doble-despacho'],
  terminos: [
    'visitor',
    'doble-despacho',
    'interpreter',
    'factory-method',
    'abstract-factory',
    'builder',
    'prototype',
    'singleton',
  ],
  fuentes: [
    '15_lib_2014_nystrom_gpp_bytecode',
    '15_lib_2014_nystrom_gpp_prototype',
    '15_lib_2014_nystrom_gpp_singleton',
    '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
    '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
  ],
  hilos: ['mini-lenguaje'],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c21 = planificar({
  id: 'idiomas-de-cpp-y-rust',
  titulo: 'Idiomas de C++ y de Rust',
  pregunta:
    'Si escondo los datos de una clase detrás de un puntero para no recompilar medio proyecto, ¿qué pago en cada acceso, y qué otros trucos de C++ y de Rust cambian memoria por comodidad o al revés?',
  promesa:
    'Sabrás dibujar en memoria CRTP, PImpl, NVI, ScopeGuard, el borrado de tipo y las plantillas de expresión de C++, y el tipo nuevo, el estado en el tipo y las guardias RAII de Rust, medir lo que cuesta cada uno y decir cuándo sobra.',
  bloques: ['S'],
  temas: [
    {
      id: 'polimorfismo-sin-tabla-virtual',
      compromiso:
        'Cómo funciona CRTP: la clase base recibe la derivada como argumento de plantilla y la llama con static_cast, sin puntero a tabla virtual, y qué cuesta en tamaño de código tener una base distinta por cada derivada.',
    },
    {
      id: 'crtp-sin-recurrencia',
      compromiso:
        'Cómo el parámetro de objeto explícito de C++23 hace lo mismo que CRTP con herencia corriente, y en qué casos de P0847R7, como un constructor por pasos con especializaciones, la diferencia se nota.',
    },
    {
      id: 'cortafuegos-de-compilacion',
      compromiso:
        'Qué hace PImpl en memoria (el objeto visible es un puntero y el resto vive en el montón), por qué evita recompilar a los clientes cuando cambian los miembros privados y qué ganancias de tiempo de construcción cuenta Sutter.',
    },
    {
      id: 'precio-del-pimpl',
      compromiso:
        'Lo que cuesta PImpl en cada objeto y en cada acceso: una petición de memoria, un salto de puntero, llamadas que ya no se expanden en línea y un puntero de vuelta cuando la implementación necesita a la clase visible.',
    },
    {
      id: 'pimpl-rapido',
      compromiso:
        'Por qué Sutter rechaza guardar la implementación en un búfer de bytes dentro del objeto (alineación y mantenimiento) y propone un operator new propio con un asignador de tamaño fijo.',
    },
    {
      id: 'pimpl-con-valor',
      compromiso:
        'PImpl con unique_ptr: el destructor fuera de línea porque el tipo está incompleto, la copia que hay que escribir a mano, y cómo std::indirect de C++26 da semántica de valor a un objeto en el montón.',
    },
    {
      id: 'interfaz-publica-no-virtual',
      compromiso:
        'El idioma NVI (una función pública no virtual que llama a una virtual privada), por qué no añade ningún salto respecto a la virtual pública y las cuatro reglas de Sutter, incluida la del destructor.',
    },
    {
      id: 'deshacer-al-salir',
      compromiso:
        'Cómo ScopeGuard deshace lo que quedó a medias cuando salta una excepción, desde el problema de Alexandrescu y Marginean en 2000 hasta scope_exit, scope_fail y scope_success de P0052R10, y qué ocupa una guardia.',
    },
    {
      id: 'valor-por-fuera-herencia-por-dentro',
      compromiso:
        'El borrado de tipo de Sean Parent: un objeto con semántica de valor que guarda un puntero a un concepto con funciones virtuales, implementado por un modelo para cada tipo, y su memoria comparada con una jerarquía de clases.',
    },
    {
      id: 'herencia-y-memoria-dinamica',
      compromiso:
        'Por qué una jerarquía de clases usada a través de la base obliga a pedir memoria en el montón para cada objeto (tamaños distintos), y cómo afecta eso a la vida de los objetos y a las estructuras que se forman sin querer.',
    },
    {
      id: 'historial-que-comparte',
      compromiso:
        'Cómo el documento con deshacer de Parent guarda versiones que comparten los objetos que no cambiaron, y cuánta memoria cuesta cada versión.',
    },
    {
      id: 'expresiones-sin-temporales',
      compromiso:
        'Cómo las plantillas de expresión de Veldhuizen convierten y = (a+b)/(c-d) en un solo bucle sin vectores temporales, cuánto ganaban en 1995 y por qué guardar la expresión en auto deja referencias a objetos muertos.',
    },
    {
      id: 'tipo-nuevo',
      compromiso:
        'El tipo nuevo de Rust (una estructura de un solo campo) para distinguir millas de kilómetros o esconder una contraseña, por qué no ocupa ni un byte más, qué código de paso obliga a escribir y cómo se hace lo mismo en C++.',
    },
    {
      id: 'estados-que-no-existen',
      compromiso:
        'Por qué en el libro de Rust para sistemas empotrados los estados de un pin (activado, entrada, salida) son estructuras sin campos que no ocupan ni un byte, y cambiar de estado se reduce a una escritura en un registro: el patrón State de los capítulos anteriores llevado al compilador.',
    },
    {
      id: 'guardias-en-rust',
      compromiso:
        'Las guardias RAII de Rust, como la de un Mutex: por qué el comprobador de préstamos impide que una referencia obtenida a través de la guardia la sobreviva y qué tiene que ver Drop con ello.',
    },
    {
      id: 'medir-un-idioma',
      compromiso:
        'Cómo se mide lo que cuesta un idioma (sizeof y pahole, ensamblador de la llamada, peticiones de memoria contadas y tiempo de compilación) para decidir si sobra en un programa concreto.',
    },
  ],
  prerrequisitos: ['patrones-clasicos-de-estructura', 'raii', 'propiedad-en-rust'],
  dialogaCon: [
    'genericos-o-virtuales',
    'envoltorio-de-invocacion',
    'punteros-inteligentes',
    'rasgos-en-rust',
    'unidades-de-traduccion',
    'abi-y-ffi',
    'patrones-empotrados',
  ],
  laminas: ['lam-idiomas-en-memoria'],
  instrumentos: ['ins-cortafuegos-de-compilacion', 'ins-arbol-de-una-expresion'],
  rayosx: ['rx-tipos-de-tamano-cero'],
  terminos: ['guardia-de-ambito', 'tipo-nuevo', 'guardia-raii'],
  fuentes: [
    '07-book-2016-wikibooks-more-cpp-idioms',
    '07-paper-2021-azman-revzin-p0847r7-deducing-this',
    '07-guide-2011-sutter-gotw100',
    '07-guide-1998-sutter-gotw028',
    '07-paper-2001-sutter-virtuality-nvi',
    '07-paper-2000-alexandrescu-marginean-scopeguard',
    '07-paper-2019-sommerlad-p0052r10-scope-guard',
    '07-paper-2017-sean-parent-runtime-polymorphism',
    '07-paper-2025-coe-parent-p3019r14',
    '08-paper-1995-veldhuizen-expression-templates',
    '10-2026-rust-design-patterns-print',
    'rust-2026-embedded-book',
  ],
  lecturas: [
    '08-ref-1995-coplien-crtp',
    '10-ref-1986-typestate-a-programming-language-concept-for-enhancing-softw',
    '07-guide-1997-sutter-gotw024',
    '07-paper-1998-sutter-compilation-firewalls-pimpl',
    '07-guide-2011-sutter-gotw101',
    '07-paper-2022-coe-p0201r6-polymorphic-value',
    '10-2024-drysdale-effective-rust-print',
  ],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c22 = planificar({
  id: 'patrones-funcionales',
  titulo: 'Patrones funcionales en memoria',
  pregunta:
    'Cuando encadeno and_then sobre un Option o un std::expected, ¿qué hay en memoria en cada paso y qué instrucciones salen, comparado con el if y el return temprano de toda la vida?',
  promesa:
    'Sabrás usar funtores, mónadas, aplicativos y recorridos desde C++ y Rust, dibujar cuánto ocupan un opcional o un resultado con error, y comprobar en el ensamblador cuándo una cadena de funciones cuesta lo mismo que el bucle escrito a mano.',
  bloques: ['S'],
  temas: [
    {
      id: 'clausuras-como-patron',
      compromiso:
        'La clausura usada como patrón: por qué Norvig la describe como un comportamiento con datos pegados, qué patrones de objetos se reducen a pasar una y qué cambia entre pasarla como parámetro de plantilla, que se expande en línea, y guardarla en std::function, que añade un salto y puede pedir memoria.',
    },
    {
      id: 'pegamento-entre-modulos',
      compromiso:
        'El argumento de Hughes en 1989: las funciones de orden superior y la evaluación perezosa son dos formas nuevas de pegar módulos, con sus ejemplos de listas y de búsqueda en árboles de juego.',
    },
    {
      id: 'aplicar-dentro',
      compromiso:
        'Qué es un funtor visto desde el código: aplicar una función a lo que hay dentro de una lista, un opcional o un resultado sin sacarlo, con Option::map en Rust y transform en C++23.',
    },
    {
      id: 'monadas-en-un-interprete',
      compromiso:
        'Cómo Wadler cambia un intérprete pequeño para que tenga errores, estado, salida o elección no determinista tocando solo la mónada, y qué hacen las dos operaciones que la definen.',
    },
    {
      id: 'opcional-en-memoria',
      compromiso:
        'Cuánto ocupa un std::optional de C++ (el valor más un discriminante, con su relleno) comparado con un Option de Rust, que con una referencia mide lo mismo que la referencia por la optimización de nicho, y qué operaciones de C++23 permiten encadenarlo sin desenvolverlo.',
    },
    {
      id: 'errores-como-valores',
      compromiso:
        'std::expected de C++23 frente a las excepciones y los códigos de error, con los argumentos de P0323R12: guarda el valor o el error en el mismo sitio, qué cuesta el camino sin errores y qué el camino con error, y en qué se parece al Result de Rust.',
    },
    {
      id: 'registro-que-se-arrastra',
      compromiso:
        'El Writer de Milewski, que devuelve un par con el valor y el registro, y lo que cuesta concatenar cadenas en cada paso comparado con escribir en un registro pasado por referencia.',
    },
    {
      id: 'efectos-independientes',
      compromiso:
        'Qué son los funtores aplicativos de McBride y Paterson, por qué son más débiles que las mónadas y qué permite esa debilidad: validar un formulario y devolver todos los errores, o evaluar partes en paralelo.',
    },
    {
      id: 'recorrer-y-acumular',
      compromiso:
        'Cómo traverse, según Gibbons y Oliveira, recorre una estructura transformando y acumulando a la vez, y cómo componen los tres recuentos del programa wc de Kernighan y Ritchie.',
    },
    {
      id: 'iteradores-perezosos',
      compromiso:
        'Por qué una cadena de adaptadores de iterador en Rust o de vistas de rangos en C++20 se convierte en un solo bucle sin vectores intermedios, cuándo se ahorra comprobaciones de límites y cómo se mide.',
    },
    {
      id: 'clases-de-tipos',
      compromiso:
        'Los genéricos de Rust como clases de tipos: cada instancia es un tipo distinto con su propio código (monomorfización), y qué cuesta eso en tamaño del binario frente a un objeto de rasgo.',
    },
    {
      id: 'opticas-en-serde',
      compromiso:
        'Qué son las ópticas (iso, iso polimórfica y prisma) a través de cómo Serde separa los formatos de los datos, sin construir un árbol intermedio.',
    },
    {
      id: 'precio-de-encadenar',
      compromiso:
        'Qué ensamblador sale de una cadena de and_then sobre opcionales comparado con if y retorno temprano, y en qué casos la versión funcional pide memoria o deja de expandirse en línea.',
    },
  ],
  prerrequisitos: ['clausuras', 'patrones-clasicos-de-comportamiento'],
  dialogaCon: [
    'paradigmas',
    'rasgos-en-rust',
    'evaluacion-perezosa',
    'inmutabilidad',
    'iteradores-y-rangos',
    'errores-y-excepciones',
    'genericos-comparados',
    'serializacion',
  ],
  laminas: ['lam-opcionales-en-memoria'],
  instrumentos: ['ins-validar-de-dos-maneras', 'ins-contar-palabras-por-partes'],
  rayosx: ['rx-cadena-de-opcionales'],
  terminos: ['funtor', 'funtor-aplicativo', 'traverse', 'optica'],
  fuentes: [
    '16_pap_1996_norvig_design_patterns_in_dynamic_programming',
    '09-1989-hughes-why-functional-programming-matters',
    '09-1992-wadler-essence-of-functional-programming',
    '09-1995-wadler-monads-for-functional-programming',
    '09-2008-mcbride-paterson-applicative-programming-with-effects',
    '09-2009-gibbons-oliveira-essence-of-the-iterator-pattern',
    '08-book-2019-milewski-ctfp',
    '10-2026-unsafe-code-guidelines-print',
    '08-paper-2022-botet-p0323r12-std-expected',
    '10-2024-drysdale-effective-rust-print',
    '08-paper-2018-niebler-p0896r4-ranges',
    '10-2026-rust-design-patterns-print',
  ],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c23 = planificar({
  id: 'patrones-de-juegos',
  titulo: 'Patrones que nacieron en los juegos',
  pregunta:
    'Si cada disparo crea y destruye cientos de partículas y cada explosión pide un sonido, ¿cómo evito que el montón se fragmente y que el audio se cuelgue esperando, sin llenar el código de variables globales?',
  promesa:
    'Sabrás implementar una cola de eventos con un anillo, un pool de objetos con la lista libre dentro de los objetos muertos, una bandera sucia en un grafo de escena, un localizador de servicios y un objeto tipo, y medir lo que cuesta cada forma de desacoplar.',
  bloques: ['P', 'S'],
  temas: [
    {
      id: 'lenguaje-de-patrones',
      compromiso:
        'De dónde viene la idea de un lenguaje de patrones (Alexander, en arquitectura de edificios), cómo la llevaron los GoF al software y qué hace Nystrom con ella: revisar seis patrones clásicos para juegos y añadir los suyos.',
    },
    {
      id: 'separar-envio-y-proceso',
      compromiso:
        'Qué resuelve una cola de eventos (separar cuándo se envía un mensaje de cuándo se procesa) y los tres riesgos que señala Nystrom: es estado global, el mundo cambia entre el envío y el proceso, y aparecen bucles de realimentación.',
    },
    {
      id: 'anillo',
      compromiso:
        'Cómo se implementa la cola con un array cuya cabeza y cola dan la vuelta, cómo se distingue lleno de vacío y cómo se funden peticiones repetidas antes de procesarlas.',
    },
    {
      id: 'vida-de-un-evento',
      compromiso:
        'Qué se guarda en la cola (el evento copiado o un puntero), quién es su dueño mientras espera y qué cambia si leen o escriben varios sistemas o varios hilos.',
    },
    {
      id: 'recalcular-solo-lo-pedido',
      compromiso:
        'La bandera sucia en un grafo de escena: mover un nodo marca a sus hijos y la transformación del mundo se recalcula solo cuando alguien la pide, con el número de multiplicaciones que se ahorran.',
    },
    {
      id: 'precio-de-aplazar',
      compromiso:
        'Lo que cuesta la bandera sucia: el trabajo aplazado llega de golpe cuando por fin se necesita, hay que marcar en cada cambio sin olvidar ninguno y el dato viejo sigue ocupando memoria.',
    },
    {
      id: 'pool-de-particulas',
      compromiso:
        'Por qué crear y destruir objetos pequeños sin parar fragmenta el montón, y cómo un pool de tamaño fijo lo evita a cambio de un máximo de objetos, un tamaño fijo y objetos que hay que limpiar a mano.',
    },
    {
      id: 'lista-libre-en-los-muertos',
      compromiso:
        'Cómo cada partícula sin usar guarda en su propia memoria, con una unión, el puntero a la siguiente libre, de modo que crear y destruir cuestan un paso sin gastar ni un byte más.',
    },
    {
      id: 'localizar-un-servicio',
      compromiso:
        'El localizador de servicios: un punto de acceso global al audio o al registro sin conocer la clase que lo implementa, el servicio nulo que evita el acoplamiento temporal y el decorador que registra cada llamada.',
    },
    {
      id: 'operaciones-prestadas',
      compromiso:
        'La caja de arena de subclase: la clase base da un conjunto de operaciones protegidas y cada superpoder del juego se escribe solo con ellas, y qué acoplamiento crea eso con la base.',
    },
    {
      id: 'tipos-hechos-de-datos',
      compromiso:
        'El objeto tipo: la raza de un monstruo es un objeto con sus atributos al que apuntan todas sus instancias, las razas heredan unas de otras copiando o delegando y se definen en un archivo sin recompilar.',
    },
    {
      id: 'precio-de-desacoplar',
      compromiso:
        'Qué cuesta cada forma de desacoplar en el laboratorio de partículas: el retraso de la cola, el salto del localizador, el puntero a la raza, y cuándo pasar el objeto como parámetro resuelve lo mismo sin nada de eso.',
    },
  ],
  prerrequisitos: ['bucle-del-juego', 'patrones-clasicos-de-comportamiento'],
  dialogaCon: ['arenas-pools-y-slabs', 'ecs', 'patrones-de-recorrido-y-creacion', 'colas-y-contrapresion'],
  laminas: ['lam-anillo-de-eventos'],
  instrumentos: ['ins-grafo-con-bandera-sucia', 'ins-pool-de-particulas'],
  terminos: [
    'cola-de-eventos',
    'bandera-sucia',
    'localizador-de-servicios',
    'caja-de-arena-de-subclase',
    'objeto-tipo',
  ],
  fuentes: [
    '15_lib_2014_nystrom_gpp_introduction',
    '15_lib_2014_nystrom_gpp_event_queue',
    '15_lib_2014_nystrom_gpp_dirty_flag',
    '15_lib_2014_nystrom_gpp_object_pool',
    '15_lib_2014_nystrom_gpp_service_locator',
    '15_lib_2014_nystrom_gpp_subclass_sandbox',
    '15_lib_2014_nystrom_gpp_type_object',
  ],
  lecturas: ['15_lib_2014_nystrom_gpp_license'],
  hilos: ['particulas'],
  hiperaristas: ['he-design-patterns-across-every-domain', 'he-game-engines-graphics-and-dod-ecs'],
});

const c24 = planificar({
  id: 'patrones-de-concurrencia',
  titulo: 'Servidores que atienden a miles a la vez',
  pregunta:
    'Si mi servidor abre un hilo por cada conexión y con diez mil clientes se queda sin memoria, ¿qué hacen nginx o un bucle de eventos para atenderlos con unos pocos hilos, y qué precio pagan?',
  promesa:
    'Sabrás dibujar Reactor, Proactor, líder y seguidores, medio síncrono medio asíncrono, objeto monitor, objeto activo y actores con sus hilos, colas, búferes y copias, y elegir uno midiendo memoria, cambios de contexto y llamadas al sistema por petición.',
  bloques: ['S'],
  temas: [
    {
      id: 'un-hilo-por-conexion',
      compromiso:
        'Lo que cuesta atender cada conexión con su propio hilo: memoria de pila, límites del sistema y cambios de contexto, con las cifras de hilos y corutinas de Python que mide el rastreador web de 500 Lines or Less.',
    },
    {
      id: 'reactor',
      compromiso:
        'Cómo un Reactor espera con select o epoll a que alguna conexión esté lista y llama a su manejador desde un solo hilo, qué estructuras guarda y por qué un manejador lento detiene a todos los demás.',
    },
    {
      id: 'proactor',
      compromiso:
        'Cómo un Proactor lanza operaciones asíncronas y reacciona cuando terminan, por qué el búfer pertenece al sistema operativo mientras dura la operación y qué cambia eso en la vida de la memoria.',
    },
    {
      id: 'reactor-o-proactor',
      compromiso:
        'El mismo servidor de eco escrito con Reactor y con Proactor, con los búferes, las copias y las llamadas al sistema de cada petición contados en el laboratorio.',
    },
    {
      id: 'aceptar-y-conectar',
      compromiso:
        'El patrón aceptor y conector: separar el establecimiento de una conexión del servicio que se da sobre ella, para que añadir un servicio nuevo no toque el código de red.',
    },
    {
      id: 'capas-sincrona-y-asincrona',
      compromiso:
        'Medio síncrono, medio asíncrono: una capa que responde a interrupciones y E/S sin bloquear, otra de hilos que bloquean, y la cola entre las dos con lo que cuesta pasar cada petición por ella.',
    },
    {
      id: 'turnos-de-lider',
      compromiso:
        'Líder y seguidores: los hilos de un grupo se turnan para esperar eventos, de modo que nadie tiene que pasar la petición a otro hilo, y qué petición de memoria, sincronizaciones y cambio de contexto se ahorran así.',
    },
    {
      id: 'objeto-monitor',
      compromiso:
        'El objeto monitor: un solo método del objeto se ejecuta a la vez y los demás esperan en variables de condición, y en qué se diferencia de proteger cada dato con su propio cerrojo.',
    },
    {
      id: 'llamadas-que-se-encolan',
      compromiso:
        'El objeto activo de Lavender y Schmidt: cada llamada se convierte en una petición que entra en una cola, otro hilo la ejecuta y el que llamó recibe un futuro, con una petición de memoria por cada llamada si nadie lo evita.',
    },
    {
      id: 'objetos-activos-de-samek',
      compromiso:
        'Los objetos activos de Samek: una máquina de estados jerárquica con su cola de eventos y su hilo, que procesa cada evento hasta el final antes de mirar el siguiente y vive en memoria estática.',
    },
    {
      id: 'datos-propios-de-cada-hilo',
      compromiso:
        'El almacenamiento específico de hilo: un punto de acceso global que devuelve datos distintos en cada hilo sin cerrojos, y cómo se escribe hoy con thread_local.',
    },
    {
      id: 'actores-como-objetos',
      compromiso:
        'Los actores tal como los escribe Agha en 1990 para la programación concurrente con objetos: cada uno con su buzón, que es una cola de mensajes, capaz de crear actores y de cambiar de comportamiento, y qué hay en memoria por cada actor y por cada mensaje comparado con un objeto activo.',
    },
    {
      id: 'colas-de-un-sistema-de-tiempo-real',
      compromiso:
        'Por qué las colas de FreeRTOS copian cada elemento dentro de la cola, qué pasa cuando lo que se encola son punteros y quién responde entonces de la vida del dato.',
    },
    {
      id: 'nginx-por-dentro',
      compromiso:
        'Cómo nginx atiende miles de conexiones con unos pocos procesos trabajadores, cada uno con un bucle de eventos que no bloquea, y en qué caso según sus autores todavía puede bloquearse.',
    },
    {
      id: 'corutinas-frente-a-callbacks',
      compromiso:
        'Cómo el rastreador de 500 Lines or Less pasa de funciones de retorno a generadores y de ahí a corutinas sobre un bucle de eventos, y qué guarda cada corutina mientras espera.',
    },
  ],
  prerrequisitos: ['esperar-y-avisar', 'patrones-clasicos-de-comportamiento'],
  dialogaCon: [
    'hilos',
    'llamadas-al-sistema',
    'corutinas',
    'corutinas-en-cpp',
    'futuros-y-pin',
    'patrones-empotrados',
    'salir-del-proceso',
    'colas-y-contrapresion',
    'logica-flujos-y-actores',
  ],
  laboratorios: ['lab11'],
  laminas: ['lam-cinco-servidores'],
  instrumentos: ['ins-turnos-de-lider'],
  terminos: [
    'reactor',
    'proactor',
    'aceptor-conector',
    'medio-sincrono-medio-asincrono',
    'lider-y-seguidores',
    'objeto-monitor',
  ],
  fuentes: [
    '16_pap_1995_schmidt_reactor_event_demultiplexing_pattern',
    '16_pap_1997_pyarali_harrison_schmidt_proactor_pattern',
    '16_pap_1996_schmidt_acceptor_connector_pattern',
    '16_pap_1995_schmidt_cranor_half_sync_half_async_pattern',
    '16_pap_2000_schmidt_pyarali_leader_followers_pattern',
    '16_pap_1999_schmidt_monitor_object_pattern',
    '16_pap_1996_lavender_schmidt_active_object_pattern',
    '16_pap_1997_harrison_schmidt_thread_specific_storage_pattern',
    'samek-2009-uml-statecharts-cpp-2ed',
    '16_pap_1973_hewitt_bishop_steiger_actor_formalism',
    '16_pap_1990_agha_concurrent_object_oriented_programming_actors',
    '16_lib_2012_aosa_v2_freertos',
    '16_lib_2012_aosa_v2_nginx',
    '16_lib_2016_aosa_500l_web_crawler_asyncio_coroutines',
  ],
  hiperaristas: ['he-concurrency-and-memory-models', 'he-design-patterns-across-every-domain'],
});

const c25 = planificar({
  id: 'patrones-paralelos',
  titulo: 'Patrones para repartir un cálculo',
  pregunta:
    'Tengo un programa secuencial y ocho núcleos: ¿por dónde lo parto, qué datos tienen que verse los trozos entre sí y cómo sé si lo que me frena será el cálculo, el ancho de banda o la latencia de la memoria?',
  promesa:
    'Sabrás recorrer los cuatro espacios de diseño de PLPP para paralelizar un programa, situar un cálculo entre los trece enanos de Berkeley y prever qué lo limita, y elegir entre mapa, reducción, escaneo, plantilla y tubería según las dependencias entre datos y el coste de sincronizar.',
  bloques: ['S'],
  temas: [
    {
      id: 'muro-de-la-potencia',
      compromiso:
        'Por qué a mediados de la década de 2000 la frecuencia dejó de subir y repartir el trabajo pasó a ser cosa de cada programa, con la lista de ideas viejas y nuevas del informe de Berkeley.',
    },
    {
      id: 'cuatro-espacios-de-diseno',
      compromiso:
        'Cómo organiza PLPP el diseño de un programa paralelo en cuatro espacios (encontrar la concurrencia, estructurar el algoritmo, estructuras de apoyo y mecanismos) y qué decisión se toma en cada uno.',
    },
    {
      id: 'descomponer-tareas-y-datos',
      compromiso:
        'Cómo se parte un problema por tareas o por datos, cómo se agrupan y ordenan las tareas, y qué datos tienen que compartir después los trozos.',
    },
    {
      id: 'estructuras-de-algoritmo',
      compromiso:
        'Las estructuras de algoritmo de PLPP (tareas independientes, divide y vencerás, descomposición geométrica, datos recursivos, tubería y coordinación por eventos) y qué forma de los datos lleva a cada una.',
    },
    {
      id: 'estructuras-de-apoyo',
      compromiso:
        'SPMD, maestro y trabajadores, paralelismo de bucles, fork y join, datos compartidos, cola compartida y array distribuido, con dónde queda cada dato en memoria y quién lo toca.',
    },
    {
      id: 'paralelizar-lo-que-ya-existe',
      compromiso:
        'Cómo propone el artículo de Massingill, Mattson y Sanders entrar en PLPP desde un programa secuencial que ya funciona: medir para encontrar los puntos calientes y avanzar con transformaciones que conservan el resultado, probando después de cada una.',
    },
    {
      id: 'trece-enanos',
      compromiso:
        'Qué es un enano para el informe de Berkeley (un método de cálculo con su forma de comunicarse), cuáles son los trece y por qué propusieron usarlos para evaluar arquitecturas en vez de los bancos de pruebas habituales.',
    },
    {
      id: 'que-limita-a-cada-enano',
      compromiso:
        'La tabla del informe de Berkeley que clasifica cada enano por lo que lo limita (cálculo, ancho de banda o latencia de memoria), y su conclusión: el problema mayor era la latencia, por delante del ancho de banda.',
    },
    {
      id: 'mapa-reduccion-y-escaneo',
      compromiso:
        'Qué comparten mapa, reducción y escaneo como patrones de datos en paralelo (elementos independientes, operación asociativa y prefijos que rompen una dependencia en cadena), para qué sirven al compactar flujos o construir tablas de áreas sumadas y por qué el algoritmo de Blelloch y su versión en GPU se desarrollan en scan-e-histograma.',
    },
    {
      id: 'plantillas-y-tuberias',
      compromiso:
        'Los patrones de plantilla (cada celda lee sus vecinas a través de zonas halo) y de tubería paralela, cuánta comunicación piden en sus fronteras y dónde aparece la espera entre etapas.',
    },
    {
      id: 'elegir-el-patron-de-paralelismo',
      compromiso:
        'Cómo recorrer los cuatro espacios de PLPP sobre un problema concreto, desde detectar la concurrencia hasta elegir estructura de apoyo y mecanismo, para evitar añadir más sincronización que trabajo útil.',
    },
    {
      id: 'de-sombreadores-a-calculo',
      compromiso:
        'Cómo cuenta Kurt Akeley, en el prólogo de GPU Gems 3, el paso de una tarjeta gráfica de función fija a una con instrucciones programables que se usa para cualquier cálculo con datos en paralelo.',
    },
    {
      id: 'particulas-en-patrones',
      compromiso:
        'El laboratorio de partículas descrito con estos patrones: actualizar es un mapa, la energía total una reducción, quitar las muertas un escaneo y buscar vecinos una descomposición geométrica.',
    },
  ],
  prerrequisitos: ['concurrencia-y-paralelismo', 'leyes-del-rendimiento'],
  dialogaCon: [
    'robo-de-trabajo',
    'reduccion',
    'scan-e-histograma',
    'simt',
    'particulas-en-cpu',
    'particulas-en-gpu',
    'trabajos-del-fotograma',
  ],
  hitos: ['ms-2006-plpp-berkeley-parallel-patterns'],
  laminas: ['lam-espacios-de-plpp'],
  instrumentos: ['ins-patron-y-dependencias', 'ins-enanos-y-limites'],
  terminos: ['enano-de-berkeley', 'descomposicion-geometrica', 'maestro-y-trabajadores'],
  fuentes: [
    '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp',
    '16_pap_2006_asanovic_keutzer_patterson_view_from_berkeley_parallel_patterns',
    '15_lib_2007_nvidia_gpugems3_foreword_index',
  ],
  lecturas: ['15_lib_2007_nvidia_gpugems3_ch39_parallel_prefix_sum_scan_cuda'],
  hilos: ['particulas'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c26 = planificar({
  id: 'arquitecturas-de-software',
  titulo: 'Arquitectura de código, de ejecución y de despliegue',
  pregunta:
    'En el diagrama de mi sistema hay cajas y flechas, pero ¿cada caja es un módulo, un proceso o una máquina, y qué viaja de verdad por cada flecha: una llamada, una copia o un mensaje que hay que serializar?',
  promesa:
    'Sabrás separar la arquitectura del código, la de ejecución y la de despliegue, reconocer capas, tuberías y filtros, eventos, complementos, puertos y adaptadores, monolitos modulares y microservicios, y decir para cada frontera qué se copia, qué se serializa y qué puede fallar.',
  bloques: ['S'],
  temas: [
    {
      id: 'cuatro-vistas-y-escenarios',
      compromiso:
        'Las vistas de Kruchten (lógica, de procesos, física y de desarrollo, más los escenarios) y por qué un solo diagrama mezcla módulos, procesos y máquinas sin decir cuál es cuál.',
    },
    {
      id: 'componentes-y-conectores',
      compromiso:
        'Cómo definen Garlan y Shaw un estilo de arquitectura con componentes, conectores y restricciones, y qué preguntas hacen a cada estilo antes de elegirlo.',
    },
    {
      id: 'tuberias-y-filtros',
      compromiso:
        'Filtros que no comparten estado ni conocen a sus vecinos, unidos por tuberías: qué permiten, cuánto cuesta un formato común que obliga a cada filtro a analizar y volver a escribir los datos, y cómo es la versión dentro de un proceso con las pasadas de LLVM.',
    },
    {
      id: 'anunciar-sin-saber-quien-escucha',
      compromiso:
        'La invocación implícita de Garlan y Shaw: un componente anuncia eventos sin saber quién responde ni en qué orden, cómo se pasan los datos con el evento o por un almacén compartido, y por qué cuesta razonar sobre el resultado.',
    },
    {
      id: 'capas',
      compromiso:
        'Sistemas en capas en los que cada una habla solo con sus vecinas, por qué un cambio toca como mucho dos capas más y cuándo el rendimiento obliga a saltarse alguna.',
    },
    {
      id: 'tres-fases-de-un-compilador',
      compromiso:
        'El diseño en tres fases de LLVM: con una representación intermedia común, N lenguajes y M máquinas necesitan N más M piezas y no N por M compiladores, y qué fija esa representación como frontera.',
    },
    {
      id: 'programa-o-biblioteca',
      compromiso:
        'LLVM como colección de bibliotecas, GHC enlazado como biblioteca con su propia API, y Git, que al llamar a die() no se puede enlazar y obliga a lanzar un proceso por cada operación.',
    },
    {
      id: 'complementos-en-el-proceso',
      compromiso:
        'Cómo GHC carga un archivo objeto en tiempo de ejecución y lo llama dentro de su tubería, y cómo GDB reparte su trabajo en vectores de destino, estructuras con decenas de punteros a función que se apilan.',
    },
    {
      id: 'abi-de-un-complemento',
      compromiso:
        'Lo que no puede cambiar en una biblioteca compartida para que un complemento compilado antes siga funcionando: símbolos que no desaparecen, variables que no cambian de tamaño, y cuándo basta con versionar un símbolo y cuándo hace falta un SONAME nuevo.',
    },
    {
      id: 'inyectar-dependencias',
      compromiso:
        'Inversión de control e inyección de dependencias según Fowler: un ensamblador rellena un campo con la implementación por el constructor o por un método, frente a un localizador al que se le pide, y qué queda en memoria en cada caso.',
    },
    {
      id: 'puertos-y-adaptadores',
      compromiso:
        'La arquitectura hexagonal de Cockburn: la aplicación habla por puertos y cada tecnología tiene su adaptador, de modo que una persona, otro programa o una prueba la manejan igual.',
    },
    {
      id: 'ley-de-conway',
      compromiso:
        'La tesis de Conway de 1968: quien diseña un sistema produce una copia de su propia estructura de comunicación, y su consejo de organizar el trabajo según quién necesita hablar con quién.',
    },
    {
      id: 'servicios-fuera-del-proceso',
      compromiso:
        'Los microservicios según Lewis y Fowler: un componente que se sustituye por separado y vive en otro proceso, por qué pasar llamadas en memoria a llamadas remotas sin más da comunicaciones charlatanas y cómo las llamadas síncronas encadenadas multiplican las caídas.',
    },
    {
      id: 'monolito-modular',
      compromiso:
        'Un solo proceso dividido en módulos por capacidades, con fronteras que vigilan el compilador y las pruebas: qué gana frente a separar servicios y qué disciplina piden esas fronteras según Lewis y Fowler.',
    },
    {
      id: 'sidecar',
      compromiso:
        'El patrón sidecar: un proceso o contenedor al lado de la aplicación que nace y muere con ella, qué tareas se le dan, cómo se comunica con la aplicación y cuándo es mejor una biblioteca.',
    },
    {
      id: 'integracion-continua-en-tres-procesos',
      compromiso:
        'El sistema de integración continua de 500 Lines or Less: observador, despachador y ejecutores de pruebas en procesos distintos que hablan por sockets, y qué hace cada uno cuando otro muere.',
    },
    {
      id: 'generador-y-ejecutor',
      compromiso:
        'Por qué Ninja deja casi todo el trabajo al programa que genera sus archivos, cuánto gana así al arrancar y por qué su autor descartó convertirlo en un servidor residente.',
    },
    {
      id: 'estilos-de-los-dos-mil',
      compromiso:
        'Los estilos que aparecen entre 2000 y 2011 (REST, etapas con colas, puertos y adaptadores, inyección de dependencias, CQRS y almacenar eventos) y qué problema de acoplamiento atacaba cada uno.',
    },
  ],
  prerrequisitos: ['dividir-un-sistema'],
  dialogaCon: [
    'patrones-clasicos-de-comportamiento',
    'patrones-de-juegos',
    'abi-y-ffi',
    'enlazador',
    'representacion-intermedia',
    'procesos',
    'llamadas-remotas',
    'colas-y-contrapresion',
    'patrones-de-la-nube',
  ],
  hitos: ['ms-1968-conway-law', 'ms-2005-rest-hexagonal-fowler-cloud-patterns'],
  laminas: ['lam-tres-vistas-de-p'],
  instrumentos: ['ins-cruces-de-frontera', 'ins-pila-de-objetivos'],
  terminos: [
    'estilo-arquitectonico',
    'tuberias-y-filtros',
    'invocacion-implicita',
    'arquitectura-en-capas',
    'inyeccion-de-dependencias',
    'puertos-y-adaptadores',
    'ley-de-conway',
    'microservicio',
    'monolito-modular',
    'sidecar',
  ],
  fuentes: [
    '16_pap_1995_kruchten_4_plus_1_view_model_software_architecture',
    '16_pap_1994_garlan_shaw_introduction_to_software_architecture',
    '16_gui_1968_conway_how_do_committees_invent',
    '16_gui_2004_fowler_inversion_of_control_dependency_injection',
    '16_gui_2005_cockburn_hexagonal_architecture',
    '16_gui_2014_lewis_fowler_microservices',
    '16_lib_2011_aosa_v1_llvm',
    '16_lib_2012_aosa_v2_ghc',
    '16_lib_2012_aosa_v2_gdb',
    '16_lib_2012_aosa_v2_git',
    '03-especificacion-2011-drepper-dsohowto',
    '06-2020-maskray-all-about-symbol-versioning',
    '16_lib_2016_aosa_500l_continuous_integration',
    '16_gui_2026_microsoft_cloud_pattern_sidecar',
    '16_lib_2013_posa_ninja',
  ],
  lecturas: ['16_com_2003_evans_domain_driven_design'],
  hiperaristas: ['he-design-patterns-across-every-domain'],
});

const c27 = planificar({
  id: 'salir-del-proceso',
  titulo: 'Salir del proceso: avisos, copias y anillos compartidos',
  pregunta:
    'Cada vez que mi servidor lee de un socket o escribe en un archivo pasa por el núcleo del sistema operativo: ¿cuántas llamadas al sistema y cuántas copias cuesta cada petición, y cómo consigue io_uring hablar con el núcleo casi sin llamarlo?',
  promesa:
    'Sabrás qué es un socket para el programa y para el núcleo, elegir cómo hablan dos procesos de la misma máquina, contar llamadas al sistema, copias y cambios de contexto por petición, distinguir avisos de disponibilidad y de terminación, por nivel y por flanco, y seguir una entrada de io_uring byte a byte desde que la escribe el programa hasta que el núcleo devuelve su resultado.',
  bloques: ['S'],
  temas: [
    {
      id: 'un-socket-por-dentro',
      compromiso:
        'Qué es un socket para el programa (un descriptor de archivo, un extremo de comunicación) y qué hacen socket, bind, listen, accept, connect, send, recv y close, incluida la cola de conexiones pendientes que el núcleo del sistema operativo guarda para cada socket que escucha.',
    },
    {
      id: 'hablar-con-otro-proceso',
      compromiso:
        'Cómo se comunican dos procesos de la misma máquina con dos casos reales: Chrome, que pasa cada mensaje serializado de una pestaña al proceso principal del navegador por un par de sockets, y las bases de datos con un proceso por conexión, que comparten el buffer pool y la tabla de cerrojos en memoria compartida. Lo que cuesta cada mensaje en copias y llamadas al sistema.',
    },
    {
      id: 'diez-mil-clientes',
      compromiso:
        'El problema C10K tal como lo plantea Kegel en 1999: la cuenta de memoria, ancho de banda y ciclos por cliente de una máquina de la época, y por qué el límite pasó a estar en el software.',
    },
    {
      id: 'repartir-clientes-entre-hilos',
      compromiso:
        'Las formas de repartir clientes que enumera Kegel (un proceso por cliente, un hilo por cliente, un hilo para muchos con máquinas de estados o hilos de usuario) y las cinco combinaciones que él ve en uso.',
    },
    {
      id: 'aviso-de-listo-o-de-terminado',
      compromiso:
        'La diferencia entre que el núcleo avise de que un descriptor está listo, como hacen poll y epoll, y que avise de que una operación ha terminado, como hace la E/S asíncrona, y su relación con Reactor y Proactor.',
    },
    {
      id: 'por-nivel-o-por-flanco',
      compromiso:
        'Avisos por nivel, que se repiten mientras el descriptor siga listo, y por flanco, que llegan una sola vez por cambio, con el fallo típico de perder un evento y dejar una conexión parada.',
    },
    {
      id: 'limites-del-sistema',
      compromiso:
        'Los límites que encuentra un servidor con muchas conexiones (descriptores abiertos, tamaño de la pila de cada hilo, número máximo de hilos) y cómo se consultan y se cambian, con la fecha de cada cifra.',
    },
    {
      id: 'copias-por-el-camino',
      compromiso:
        'Cuántas veces se copia un dato entre el disco, la caché de páginas, el programa y el socket con read y write, qué copias quita sendfile y por qué copia cero casi nunca significa ninguna copia.',
    },
    {
      id: 'lo-que-fallaba-de-aio',
      compromiso:
        'Los problemas que Axboe enumera de la E/S asíncrona nativa de Linux: solo asíncrona sin caché, envíos que a veces bloquean, 104 bytes copiados por operación y al menos dos llamadas al sistema.',
    },
    {
      id: 'dos-anillos-compartidos',
      compromiso:
        'Los anillos de envío y de terminación de io_uring en memoria compartida entre programa y núcleo, con un productor y un consumidor en cada uno, y por qué así no hacen falta cerrojos.',
    },
    {
      id: 'contadores-que-dan-la-vuelta',
      compromiso:
        'Cabeza y cola como enteros de 32 bits que se desbordan solos, por qué el tamaño del anillo es potencia de dos y cómo una máscara convierte el contador en posición sin bandera de anillo lleno.',
    },
    {
      id: 'entradas-de-envio-y-terminacion',
      compromiso:
        'Los 64 bytes de una entrada de envío (operación, descriptor, desplazamiento, dirección, longitud) y los 16 de una de terminación, y el campo user_data que el núcleo devuelve sin tocar.',
    },
    {
      id: 'array-de-indices',
      compromiso:
        'Por qué el anillo de envío guarda índices a un array de entradas y no las entradas mismas, y qué permite eso a un programa que ya tenía sus peticiones dentro de otras estructuras.',
    },
    {
      id: 'barreras-con-el-nucleo',
      compromiso:
        'Dónde hacen falta barreras de lectura y de escritura al llenar una entrada y mover la cola, y qué vería el núcleo si el procesador reordenara esas escrituras.',
    },
    {
      id: 'vida-de-una-entrada',
      compromiso:
        'Cuándo puede el programa reutilizar una entrada de envío, por qué el anillo de terminación es el doble de grande por defecto y qué pasa si se desborda.',
    },
    {
      id: 'registrar-de-antemano',
      compromiso:
        'Archivos y búferes registrados en io_uring: qué trabajo se ahorra el núcleo en cada operación al no tomar una referencia atómica al archivo ni mapear y desmapear páginas.',
    },
    {
      id: 'sondear-sin-interrupciones',
      compromiso:
        'La E/S sondeada, que pregunta al dispositivo en vez de esperar una interrupción, y el hilo del núcleo que recoge envíos sin que el programa haga ninguna llamada al sistema, con sus costes.',
    },
    {
      id: 'cifras-de-axboe',
      compromiso:
        'Las medidas que da Axboe para io_uring frente a aio, con y sin sondeo, y su propio aviso de que solo sirven para comparar en su máquina, con E/S que ya estaba en la caché de páginas como caso aparte.',
    },
  ],
  prerrequisitos: ['llamadas-al-sistema', 'patrones-de-concurrencia'],
  dialogaCon: ['procesos', 'archivos-en-memoria', 'sin-cerrojos', 'acquire-y-release', 'pila-de-red'],
  laminas: ['lam-anillos-de-io-uring'],
  instrumentos: ['ins-anillo-compartido'],
  rayosx: ['rx-entrada-de-envio'],
  terminos: [
    'socket',
    'comunicacion-entre-procesos',
    'problema-c10k',
    'aviso-de-disponibilidad',
    'aviso-de-terminacion',
    'aviso-por-nivel',
    'aviso-por-flanco',
    'copia-cero',
  ],
  fuentes: [
    '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
    '16_lib_2013_posa_high_perf_networking_chrome',
    '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
    '16_gui_1999_kegel_the_c10k_problem',
    '16_pap_2019_axboe_efficient_io_with_io_uring',
  ],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
});

const c28 = planificar({
  id: 'pila-de-red',
  titulo: 'Latencia, TCP, UDP y TLS',
  pregunta:
    'Mi servidor responde en un milisegundo, pero el cliente de Londres tarda doscientos en ver la respuesta: ¿dónde se va ese tiempo entre la fibra, los apretones de manos de TCP y TLS y una ventana de congestión que empieza pequeña?',
  promesa:
    'Sabrás descomponer la latencia de una petición en sus retardos, calcular cuántas idas y vueltas cuesta abrir una conexión TCP con TLS, qué ventana hace falta para llenar un enlace de red y qué bytes añade cada capa a cada paquete.',
  bloques: ['S'],
  temas: [
    {
      id: 'cuatro-retardos',
      compromiso:
        'Retardo de propagación, de transmisión, de procesamiento y de cola, qué depende de la distancia y qué del tamaño del paquete, y la confusión habitual entre megabits y megabytes.',
    },
    {
      id: 'luz-en-la-fibra',
      compromiso:
        'Cuánto tarda la luz en la fibra con un índice de refracción de alrededor de 1,5, la tabla de Grigorik con los tiempos mínimos entre ciudades y por qué una ida y vuelta de Nueva York a Londres no baja de 56 ms.',
    },
    {
      id: 'ultima-milla-y-colas',
      compromiso:
        'Por qué buena parte de la latencia está en el tramo hasta el proveedor, cómo se ve con traceroute, y cómo los búferes demasiado grandes de los routers rompen el control de congestión.',
    },
    {
      id: 'apreton-de-manos-tcp',
      compromiso:
        'SYN, SYN-ACK y ACK con sus números de secuencia, por qué el primer dato útil espera una ida y vuelta entera y qué propone TCP Fast Open para enviar datos en el primer paquete.',
    },
    {
      id: 'ventana-de-recepcion',
      compromiso:
        'El control de flujo de TCP con la ventana que anuncia el receptor, el límite de 65 535 bytes que imponían sus 16 bits y la opción de escala que la lleva hasta 1 GB.',
    },
    {
      id: 'arranque-lento',
      compromiso:
        'Cómo crece la ventana de congestión desde unos pocos segmentos con cada confirmación, cómo ha cambiado su valor inicial y por qué una conexión nueva no llega a usar todo el ancho de banda disponible.',
    },
    {
      id: 'ancho-de-banda-por-retardo',
      compromiso:
        'El producto del ancho de banda por el retardo como cantidad máxima de datos en vuelo, el cálculo de Grigorik con 16 KB y 100 ms que no pasa de 1,31 Mbps y la misma cuenta en una red local rápida.',
    },
    {
      id: 'cabeza-de-linea',
      compromiso:
        'Por qué en TCP la pérdida de un paquete detiene la entrega de todos los que vienen detrás aunque ya hayan llegado, y qué variación de latencia produce eso.',
    },
    {
      id: 'perder-paquetes-a-proposito',
      compromiso:
        'Por qué el audio o el estado de un juego prefieren saltarse un paquete perdido antes que esperarlo, y cómo la pérdida sirve a TCP de señal para frenar.',
    },
    {
      id: 'udp-por-dentro',
      compromiso:
        'La cabecera de 8 bytes de UDP con sus cuatro campos, y todo lo que no hace (ni entrega garantizada, ni orden, ni estado, ni control de congestión) y por eso tiene que hacer quien lo usa.',
    },
    {
      id: 'udp-y-nat',
      compromiso:
        'Por qué un traductor de direcciones necesita guardar estado para datagramas que no lo tienen, cuándo lo tira y qué pautas da RFC 5405 a quien monta su propio protocolo sobre UDP.',
    },
    {
      id: 'apreton-de-manos-tls',
      compromiso:
        'Las idas y vueltas del apretón de manos completo de TLS descrito en 2013, cómo la reanudación de sesión y False Start las reducen a una, y qué se proponía TLS 1.3.',
    },
    {
      id: 'registro-tls',
      compromiso:
        'El registro de TLS con su cabecera de 5 bytes, su código de autenticación y su relleno, el máximo de 16 KB y por qué no se puede descifrar hasta que llega entero.',
    },
    {
      id: 'tamano-del-registro',
      compromiso:
        'Cómo elegir el tamaño del registro de TLS: unos 1400 bytes para que quepa en un segmento al abrir la conexión o tras una pausa, y registros más grandes cuando la ventana ya ha crecido.',
    },
    {
      id: 'ajustar-el-servidor',
      compromiso:
        'Los ajustes de servidor que recomienda Grigorik (un núcleo del sistema operativo reciente, ventana inicial mayor, no volver al arranque lento tras una pausa, escala de ventana) y cómo mirar el estado de cada socket con ss.',
    },
    {
      id: 'reutilizar-conexiones',
      compromiso:
        'Por qué una conexión que ya está abierta ha pagado su apretón de manos y su arranque lento, y por qué enviar menos bytes y acercar el servidor gana a cualquier ajuste del protocolo.',
    },
  ],
  prerrequisitos: ['salir-del-proceso'],
  dialogaCon: ['bucle-del-juego', 'protocolos-de-la-web', 'llamadas-remotas', 'colas-y-contrapresion'],
  hitos: ['ms-2013-hpbn-modern-networking-stack'],
  laminas: ['lam-una-peticion-de-nueva-york-a-londres'],
  instrumentos: ['ins-arranque-lento'],
  rayosx: ['rx-paquete-por-capas'],
  terminos: [
    'latencia-de-propagacion',
    'tiempo-de-ida-y-vuelta',
    'ventana-de-congestion',
    'arranque-lento',
    'producto-ancho-de-banda-retardo',
    'bloqueo-en-cabeza-de-linea',
    'datagrama',
    'registro-tls',
  ],
  fuentes: [
    '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth',
    '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp',
    '16_lib_2013_grigorik_hpbn_03_building_blocks_of_udp',
    '16_lib_2013_grigorik_hpbn_04_transport_layer_security_tls',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c29 = planificar({
  id: 'protocolos-de-la-web',
  titulo: 'HTTP, WebSocket y WebRTC byte a byte',
  pregunta:
    'Mi página pide noventa recursos y mi juego envía su estado veinte veces por segundo: ¿qué bytes pone cada protocolo alrededor de cada mensaje, cuántas conexiones abre y qué pasa con los demás mensajes cuando uno se retrasa?',
  promesa:
    'Sabrás leer a mano una petición HTTP/1.1, una trama de HTTP/2 y una de WebSocket, calcular cuánto pesa cada mensaje con sus cabeceras, explicar dónde queda el bloqueo en cabeza de línea en cada protocolo y elegir el canal de WebRTC que pide el estado de un juego.',
  bloques: ['S'],
  temas: [
    {
      id: 'peticion-http-por-dentro',
      compromiso:
        'Las partes de una petición y de una respuesta HTTP/1.1 en texto (línea de petición, cabeceras repetibles, línea en blanco, Content-Length y cuerpo) y cómo las cookies guardan el estado que el protocolo no guarda.',
    },
    {
      id: 'servidor-web-minimo',
      compromiso:
        'El servidor web de 500 Lines or Less: un socket en un puerto, una lista de casos que decide qué hacer con cada ruta y CGI, que lanza un proceso por petición, con lo que eso cuesta y arriesga.',
    },
    {
      id: 'peso-de-las-cabeceras',
      compromiso:
        'Por qué cada petición HTTP/1.x lleva de 500 a 800 bytes de cabeceras en texto, cómo se mide con curl y qué fracción del tráfico son cuando los mensajes son pequeños.',
    },
    {
      id: 'conexiones-persistentes',
      compromiso:
        'Cómo mantener abierta la conexión TCP entre peticiones ahorra un apretón de manos y un arranque lento, y por qué el ahorro en N peticiones es de N menos una idas y vueltas.',
    },
    {
      id: 'peticiones-en-tuberia',
      compromiso:
        'Enviar varias peticiones sin esperar respuesta en HTTP/1.1, y por qué la obligación de responder en orden hace que una respuesta lenta retenga a todas las demás.',
    },
    {
      id: 'seis-conexiones-por-servidor',
      compromiso:
        'Por qué los navegadores abren hasta seis conexiones por servidor, cuánto cuestan en memoria y CPU en los dos extremos, y los apaños de HTTP/1.x como repartir dominios, concatenar archivos e incrustar recursos.',
    },
    {
      id: 'trama-de-http2',
      compromiso:
        'La cabecera común de 9 bytes de una trama de HTTP/2 (longitud de 24 bits, tipo, banderas, bit reservado e identificador de flujo de 31 bits) y los diez tipos de trama del estándar.',
    },
    {
      id: 'flujos-mensajes-y-tramas',
      compromiso:
        'Cómo HTTP/2 parte cada mensaje en tramas, intercala las de varios flujos en una sola conexión y las vuelve a juntar por el identificador de flujo al otro lado.',
    },
    {
      id: 'comprimir-cabeceras',
      compromiso:
        'HPACK con su tabla estática, su tabla dinámica compartida por la conexión y su código de Huffman, y por qué comprimir cabeceras obliga a guardar el mismo estado en los dos extremos.',
    },
    {
      id: 'una-conexion-por-origen',
      compromiso:
        'Lo que gana y lo que pierde HTTP/2 al usar una sola conexión: el bloqueo en cabeza de línea desaparece de HTTP pero sigue en TCP, y una pérdida reduce la ventana de todos los flujos a la vez.',
    },
    {
      id: 'trama-de-websocket',
      compromiso:
        'Los campos de una trama de WebSocket (FIN, código de operación, máscara, longitud de 7, 16 o 64 bits y clave de máscara) y por qué las tramas del cliente van enmascaradas.',
    },
    {
      id: 'websocket-sin-flujos',
      compromiso:
        'Por qué en WebSocket un mensaje grande bloquea a los siguientes aunque se parta en tramas, y qué proponía el borrador de multiplexado de 2013 para compartir una conexión.',
    },
    {
      id: 'cuanto-pesa-un-mensaje',
      compromiso:
        'Los bytes que añaden por mensaje WebSocket, los eventos enviados por el servidor, HTTP/1.x y HTTP/2, más los que ponen IP, TCP y TLS debajo, sumados para mensajes de distintos tamaños.',
    },
    {
      id: 'pila-de-webrtc',
      compromiso:
        'La pila de WebRTC sobre UDP: ICE, STUN y TURN para atravesar traductores de direcciones, DTLS para cifrar, SCTP y SRTP para datos y medios, y SDP intercambiado por otro canal.',
    },
    {
      id: 'canales-de-datos',
      compromiso:
        'Los canales de datos de WebRTC con entrega ordenada o desordenada y fiable o con reintentos limitados, y cuál conviene para enviar el estado de un juego cada pocos milisegundos.',
    },
    {
      id: 'red-de-chrome',
      compromiso:
        'Cómo organiza Chrome la red: procesos de renderizado aislados que piden cada recurso por IPC a un único despachador del proceso principal, con límites de sockets por perfil, proxy y servidor.',
    },
    {
      id: 'vida-de-una-peticion',
      compromiso:
        'La cuenta de Grigorik para una petición sin caché (DNS, TCP, TLS, ida, proceso en el servidor y vuelta) en la que el servidor pone 100 de 470 milisegundos.',
    },
  ],
  prerrequisitos: ['pila-de-red'],
  dialogaCon: [
    'procesos',
    'bucle-del-juego',
    'serializacion',
    'llamadas-remotas',
    'arquitecturas-de-software',
  ],
  laminas: ['lam-tres-formas-de-enmarcar'],
  instrumentos: ['ins-intercalar-flujos'],
  rayosx: ['rx-cabecera-de-trama'],
  terminos: [
    'conexion-persistente',
    'peticiones-en-tuberia',
    'trama-http2',
    'flujo-http2',
    'hpack',
    'trama-websocket',
    'canal-de-datos-webrtc',
  ],
  fuentes: [
    '16_lib_2016_aosa_500l_simple_web_server',
    '16_lib_2013_grigorik_hpbn_11_http1x',
    '16_lib_2013_grigorik_hpbn_12_http2',
    '16_lib_2013_grigorik_hpbn_17_websocket',
    '16_lib_2013_grigorik_hpbn_18_webrtc',
    '16_lib_2013_posa_high_perf_networking_chrome',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c30 = planificar({
  id: 'llamadas-remotas',
  titulo: 'Llamar a otra máquina',
  pregunta:
    'Si llamo a una función de otra máquina y no contesta, ¿se ha ejecutado o no, puedo repetir la llamada sin hacer el trabajo dos veces, y qué cosas que doy por hechas en una llamada local dejan de valer al otro lado del cable?',
  promesa:
    'Sabrás seguir una llamada remota paquete a paquete con sus cabos, identificadores y reintentos, explicar por qué la latencia, la memoria y el fallo parcial impiden que parezca local, aplicar el argumento de extremo a extremo y diseñar una petición que se pueda repetir sin duplicar efectos.',
  bloques: ['S'],
  temas: [
    {
      id: 'cinco-piezas-de-una-llamada',
      compromiso:
        'Las cinco piezas de Birrell y Nelson (usuario, cabo del cliente, RPCRuntime, cabo del servidor y servidor), qué hace cada una y por qué los cabos se generan a partir de la interfaz.',
    },
    {
      id: 'enlazar-por-nombre',
      compromiso:
        'Cómo encuentra el cliente al servidor por tipo e instancia en Grapevine, la tabla de exportaciones con su identificador único y su índice, y qué datos guarda el cabo del cliente para las llamadas siguientes.',
    },
    {
      id: 'dos-paquetes-por-llamada',
      compromiso:
        'Por qué una llamada corta seguida de otra cuesta exactamente dos paquetes: el resultado confirma la llamada y la llamada siguiente confirma el resultado, y cuándo hacen falta retransmisiones y confirmaciones explícitas.',
    },
    {
      id: 'descartar-duplicados',
      compromiso:
        'El identificador de llamada con máquina, proceso y número de secuencia, la tabla del último número por actividad en el servidor y el identificador de conversación que distingue un cliente reiniciado.',
    },
    {
      id: 'conexiones-implicitas',
      compromiso:
        'Una conexión que nace con la primera llamada y es solo estado compartido, sin apretón de manos ni cierre, que el servidor puede olvidar tras unos minutos sin hablar con el cliente.',
    },
    {
      id: 'llamadas-largas-y-sondeos',
      compromiso:
        'Cómo distinguen Birrell y Nelson una llamada que tarda de un servidor caído: sondeos que empiezan tras una ida y vuelta y se espacian hasta uno cada cinco minutos.',
    },
    {
      id: 'procesos-en-reserva',
      compromiso:
        'Por qué crear un proceso por llamada era demasiado caro, el grupo de procesos servidores ociosos y los cuatro cambios de proceso que quedan en una llamada típica frente al mínimo de dos.',
    },
    {
      id: 'punteros-que-no-cruzan',
      compromiso:
        'Por qué Birrell y Nelson descartaron emular un espacio de direcciones compartido, y por qué para Waldo un puntero no significa nada en otra máquina salvo que la ilusión sea completa.',
    },
    {
      id: 'local-no-es-remoto',
      compromiso:
        'La tesis de Waldo y sus coautores: entre una llamada local y una remota hay latencia, memoria, fallo parcial y concurrencia distintos, y esconderlos lleva a diseños que hablan demasiado por la red.',
    },
    {
      id: 'fallo-parcial',
      compromiso:
        'Por qué en un sistema distribuido una parte puede fallar mientras las demás siguen, y por qué la caída de un enlace de red no se distingue de la caída de la máquina del otro lado.',
    },
    {
      id: 'extremo-a-extremo',
      compromiso:
        'El argumento de Saltzer, Reed y Clark con la transferencia cuidadosa de un archivo y el caso de la pasarela que intercambiaba bytes: qué comprobación solo puede hacer quien está en cada extremo.',
    },
    {
      id: 'fiabilidad-por-rendimiento',
      compromiso:
        'Por qué, aun así, conviene algo de fiabilidad en las capas bajas: con pérdidas, comprobar solo al final hace crecer el tiempo esperado de forma exponencial con el tamaño del archivo.',
    },
    {
      id: 'rest-sin-estado',
      compromiso:
        'La restricción de Fielding de que cada petición lleve todo lo necesario para entenderla, qué gana el servidor en visibilidad y escala y qué paga en datos repetidos en cada petición.',
    },
    {
      id: 'interfaz-uniforme',
      compromiso:
        'Las cuatro restricciones de interfaz uniforme de REST, la caché y el sistema en capas, y por qué juntas dejan poner intermediarios entre cliente y servidor sin que ninguno lo note.',
    },
    {
      id: 'reintentar-sin-duplicar',
      compromiso:
        'Cómo hace AWS que reintentar sea seguro: un identificador de petición del cliente que se guarda en la misma operación atómica que los cambios, una respuesta equivalente al repetir y un error si cambian los parámetros.',
    },
    {
      id: 'peticiones-tardias',
      compromiso:
        'Qué hacer con un reintento que llega después de que otro cliente haya borrado el recurso, cuánto tiempo hay que recordar cada identificador y qué devuelve EC2 en ese caso.',
    },
  ],
  prerrequisitos: ['pila-de-red', 'arquitecturas-de-software'],
  dialogaCon: [
    'protocolos-de-la-web',
    'serializacion',
    'limites-de-lo-distribuido',
    'resiliencia-entre-servicios',
    'transacciones',
  ],
  laminas: ['lam-una-llamada-remota'],
  instrumentos: ['ins-perder-paquetes-en-una-llamada', 'ins-reintentar-con-identificador'],
  terminos: [
    'llamada-a-procedimiento-remoto',
    'cabo-de-rpc',
    'fallo-parcial',
    'argumento-extremo-a-extremo',
    'rest',
    'operacion-idempotente',
  ],
  fuentes: [
    '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls',
    '16_pap_1994_waldo_wyant_wollrath_kendall_note_distributed_computing',
    '16_pap_1984_saltzer_reed_clark_end_to_end_arguments_system_design',
    '16_pap_2000_fielding_architectural_styles_network_software_rest_thesis',
    '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c31 = planificar({
  id: 'serializacion',
  titulo: 'Del objeto a los bytes y vuelta',
  pregunta:
    'Para enviar un millón de partículas a otro proceso tengo que convertirlas en bytes: ¿cuántas copias y peticiones de memoria cuesta hacerlo con Protobuf, y qué cambia con formatos como FlatBuffers, Cap’n Proto o Arrow que se leen sin analizarlos?',
  promesa:
    'Sabrás codificar y descodificar a mano varints, etiquetas y ZigZag, seguir los desplazamientos de una FlatBuffer o un mensaje de Cap’n Proto hasta un campo, leer los búferes de un lote de Arrow y elegir formato sabiendo qué se paga en bytes, en copias y en seguridad.',
  bloques: ['S'],
  temas: [
    {
      id: 'por-que-cuesta-serializar',
      compromiso:
        'Por qué serializar suele gastar memoria en objetos temporales, peticiones de memoria pequeñas, copias y mala localidad, tal como lo plantea el libro blanco de FlatBuffers pensando en móviles y juegos.',
    },
    {
      id: 'tres-bytes-de-protobuf',
      compromiso:
        'El mensaje de Protobuf más pequeño posible, los bytes 08 96 01 que codifican el campo 1 con valor 150, leído byte a byte con la notación de Protoscope.',
    },
    {
      id: 'varints',
      compromiso:
        'Cómo un varint guarda 7 bits de dato y uno de continuación por byte, por qué ocupa de 1 a 10 bytes y cómo se codifica y descodifica a mano.',
    },
    {
      id: 'etiqueta-y-tipo-de-cable',
      compromiso:
        'La etiqueta de cada registro de Protobuf, formada por el número de campo desplazado tres bits y el tipo de cable, los seis tipos de cable y cómo permiten a un analizador viejo saltarse campos que no conoce.',
    },
    {
      id: 'negativos-y-zigzag',
      compromiso:
        'Por qué un entero negativo de tipo int32 ocupa diez bytes en Protobuf y cómo la codificación ZigZag de sint32 intercala positivos y negativos para que los números pequeños sigan siendo cortos.',
    },
    {
      id: 'repetidos-y-ultimo-que-gana',
      compromiso:
        'Los campos repetidos empaquetados en un solo registro, los registros intercalados, la regla de que gana el último valor y por qué concatenar dos mensajes equivale a fusionarlos.',
    },
    {
      id: 'bytes-que-no-son-estables',
      compromiso:
        'Por qué Protobuf no garantiza el orden de los campos ni una serialización determinista, qué falla al comparar o calcular hashes de mensajes serializados y el límite de 2 GiB por mensaje.',
    },
    {
      id: 'desplazamientos-de-flatbuffers',
      compromiso:
        'Cómo se organiza una FlatBuffer con desplazamientos de 32 bits sin signo, escalares alineados a su tamaño y siempre little-endian, estructuras en línea y un desplazamiento inicial a la tabla raíz.',
    },
    {
      id: 'tablas-y-vtables',
      compromiso:
        'Las tablas de FlatBuffers con su desplazamiento a una vtable de entradas de 16 bits, cómo se lee un campo o su valor por defecto, por qué se comparten vtables y por qué el búfer se construye de atrás adelante.',
    },
    {
      id: 'palabras-de-capn-proto',
      compromiso:
        'Los mensajes de Cap’n Proto en palabras de 8 bytes y segmentos, por qué los objetos forman un árbol y no un grafo, y los cuatro campos de un puntero a estructura.',
    },
    {
      id: 'ceros-por-defecto',
      compromiso:
        'Por qué Cap’n Proto guarda cada campo con XOR contra su valor por defecto y cómo su empaquetado reduce cada palabra a un byte de etiqueta seguido solo de los bytes que no son cero.',
    },
    {
      id: 'leer-sin-fiarse',
      compromiso:
        'Los ataques que debe resistir un lector de Cap’n Proto (punteros fuera de su segmento, punteros que se solapan para multiplicar el recorrido, objetos anidados a muchos niveles) y los límites que aplica la implementación en C++.',
    },
    {
      id: 'columnas-de-arrow',
      compromiso:
        'La disposición física de Arrow con búferes alineados a 8 o 64 bytes, un mapa de validez de un bit por valor y desplazamientos para datos de longitud variable, como versión estándar de la disposición por columnas.',
    },
    {
      id: 'mensajes-de-arrow',
      compromiso:
        'El formato de mensaje de Arrow para comunicar procesos: marca de continuación, longitud de metadatos, metadatos en FlatBuffers, relleno y cuerpo múltiplo de 8, y cómo un lote se lee sin copiar sus columnas.',
    },
    {
      id: 'analizar-en-el-sitio',
      compromiso:
        'Cómo pugixml analiza XML dejando nombres y textos dentro del búfer de entrada, por qué ninguna transformación puede alargar el texto y qué gana al combinarlo con un archivo proyectado en copia en escritura.',
    },
    {
      id: 'arbol-de-pugixml',
      compromiso:
        'Por qué pugixml guarda hijos y atributos en listas enlazadas y no en arrays, y cómo pedir los nodos en orden a un asignador por bloques conserva la localidad.',
    },
    {
      id: 'elegir-formato',
      compromiso:
        'Cómo comparar formatos por bytes en la red, coste de leer un campo, posibilidad de modificar en el sitio, evolución del esquema y validación, y por qué no copiar suele significar mensajes más grandes.',
    },
  ],
  prerrequisitos: ['salir-del-proceso', 'diseno-orientado-a-datos'],
  dialogaCon: [
    'structs-por-dentro',
    'bytes-y-texto',
    'archivos-en-memoria',
    'llamadas-remotas',
    'patrones-funcionales',
  ],
  hitos: ['ms-2026-zero-copy-wire-formats'],
  laminas: ['lam-una-particula-en-cuatro-formatos'],
  instrumentos: ['ins-codificar-varint', 'ins-seguir-desplazamientos'],
  terminos: [
    'serializar',
    'varint',
    'zigzag',
    'tipo-de-cable',
    'vtable-de-flatbuffers',
    'formato-columnar',
    'mapa-de-validez',
    'analisis-en-el-sitio',
  ],
  fuentes: [
    '16_esp_2026_protobuf_binary_wire_encoding',
    '16_esp_2026_flatbuffers_white_paper',
    '16_esp_2026_flatbuffers_internals',
    '16_esp_2026_capnproto_encoding_spec',
    '16_esp_2026_apache_arrow_columnar_memory_ipc_format',
    '16_lib_2013_posa_parsing_xml_speed_of_light',
  ],
  hilos: ['particulas'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
});

const c32 = planificar({
  id: 'colas-y-contrapresion',
  titulo: 'Colas, lotes y contrapresión',
  pregunta:
    'Entre mi servidor y la base de datos pongo una cola para absorber los picos, pero cuando el productor va más rápido que el consumidor la cola crece, la latencia se dispara y al final se acaba la memoria: ¿cuánto cuesta cada mensaje que pasa por una cola y qué hago cuando se llena?',
  promesa:
    'Sabrás medir lo que cuesta un mensaje en una cola con cerrojos, con atómicas o con el anillo del Disruptor, aplicar contrapresión, descarte o servicio degradado cuando la cola se llena, y leer cómo Kafka, SEDA y ZeroMQ deciden dónde copiar, dónde agrupar y qué garantizar.',
  bloques: ['S'],
  temas: [
    {
      id: 'dos-ritmos',
      compromiso:
        'Para qué sirve una cola entre un productor y un consumidor que van a ritmos distintos, y por qué en la práctica casi siempre está casi llena o casi vacía.',
    },
    {
      id: 'colas-sin-limite',
      compromiso:
        'Qué le pasa a una cola sin límite cuando el productor es más rápido: primero crece la latencia de cada mensaje con la longitud de la cola y después se agota la memoria.',
    },
    {
      id: 'cabeza-cola-y-tamano',
      compromiso:
        'Las variables de cabeza, cola y tamaño que escriben productores y consumidores, por qué suelen compartir línea de caché y cuánta coherencia de caché cuesta eso por mensaje.',
    },
    {
      id: 'precio-de-un-cerrojo',
      compromiso:
        'La tabla de Thompson con quinientos millones de incrementos de un contador: un hilo solo, con cerrojo sin competencia, con dos hilos compitiendo, con CAS y con escritura volátil.',
    },
    {
      id: 'anillo-del-disruptor',
      compromiso:
        'El anillo del Disruptor con todas sus entradas creadas al arrancar, tamaño potencia de dos con máscara, un solo hilo que escribe cada dato y barreras separadas para productores y consumidores.',
    },
    {
      id: 'lotes-que-alcanzan',
      compromiso:
        'Por qué un consumidor que encuentra varias entradas nuevas puede procesarlas todas sin volver a sincronizarse, y cómo eso mantiene la latencia casi constante hasta saturar la memoria.',
    },
    {
      id: 'un-anillo-para-un-grafo',
      compromiso:
        'Cómo encadenar etapas que dependen unas de otras sobre un único anillo sin poner una cola entre cada par, y por qué hay que separar en líneas distintas lo que escribe cada consumidor.',
    },
    {
      id: 'cifras-del-disruptor',
      compromiso:
        'Las latencias por salto que mide Thompson para el Disruptor y para la cola bloqueante de Java, con media, percentiles y máximo, y la máquina y la versión de Java en que se midieron.',
    },
    {
      id: 'etapas-de-seda',
      compromiso:
        'La arquitectura SEDA de etapas con cola de eventos, manejador y grupo de hilos propios, y qué significa que un servicio esté bien condicionado y se degrade poco a poco al pasar de su capacidad.',
    },
    {
      id: 'contrapresion-o-descarte',
      compromiso:
        'Qué hacer cuando una cola finita rechaza un evento: bloquear al productor, tirar el evento o responder con un servicio peor, y adónde va la carga en cada caso.',
    },
    {
      id: 'controladores-de-seda',
      compromiso:
        'Los controladores de SEDA que añaden o quitan hilos según la longitud de la cola y ajustan cuántos eventos procesa cada pasada según el ritmo de salida, con los umbrales del servidor Haboob.',
    },
    {
      id: 'registro-de-kafka',
      compromiso:
        'Cómo guarda Kafka cada partición como un registro de segmentos al que solo se añade, por qué el identificador de un mensaje es su desplazamiento y qué índice mínimo guarda en memoria.',
    },
    {
      id: 'consumidores-que-piden',
      compromiso:
        'Por qué en Kafka cada consumidor pide los datos y recuerda por dónde va, cómo eso le permite volver atrás y por qué los mensajes se borran por antigüedad y no al consumirse.',
    },
    {
      id: 'del-disco-a-la-red',
      compromiso:
        'Por qué Kafka no guarda los mensajes en su propia memoria y deja el trabajo a la caché de páginas, y cuántas copias y llamadas al sistema quita sendfile al enviarlos.',
    },
    {
      id: 'al-menos-una-vez',
      compromiso:
        'Qué garantiza Kafka en su artículo de 2011, por qué un mensaje puede llegar dos veces tras un fallo y qué haría falta para entregarlo exactamente una vez.',
    },
    {
      id: 'mensajes-pequenos-y-grandes',
      compromiso:
        'Cómo ZeroMQ copia los mensajes pequeños dentro de su handle y pide memoria una sola vez para los grandes, con un contador de referencias, y por qué no hay una única estrategia mejor.',
    },
    {
      id: 'lotes-solo-con-atasco',
      compromiso:
        'Por qué ZeroMQ agrupa mensajes solo en la capa más alta y solo cuando se acumulan, qué tiene que ver con el algoritmo de Nagle y cómo publica un lote entero con una sola operación atómica.',
    },
  ],
  prerrequisitos: ['sin-cerrojos', 'patrones-de-concurrencia'],
  dialogaCon: [
    'leyes-del-rendimiento',
    'datos-y-cache',
    'salir-del-proceso',
    'patrones-de-juegos',
    'gfs-mapreduce-y-bigtable',
    'resiliencia-entre-servicios',
  ],
  laboratorios: ['lab11'],
  laminas: ['lam-anillo-del-disruptor'],
  instrumentos: ['ins-lotes-que-alcanzan'],
  terminos: [
    'cola-acotada',
    'contrapresion',
    'descarte-de-carga',
    'servicio-bien-condicionado',
    'desplazamiento-en-un-registro',
    'entrega-al-menos-una-vez',
  ],
  fuentes: [
    '16_gui_2011_thompson_lmax_disruptor_whitepaper',
    '16_pap_2001_welsh_culler_brewer_seda_sosp',
    '16_pap_2011_kreps_narkhede_rao_kafka_distributed_log',
    '16_lib_2012_aosa_v2_zeromq',
  ],
  lecturas: ['16_com_2003_hohpe_woolf_enterprise_integration_patterns'],
  hiperaristas: ['he-concurrency-and-memory-models', 'he-distributed-systems-and-system-design'],
});

const c33 = planificar({
  id: 'motor-de-almacenamiento',
  titulo: 'Páginas, buffer pool y B+-Tree en disco',
  pregunta:
    'Mi tabla tiene cien millones de filas y no cabe en memoria: ¿cómo encuentra la base de datos una fila leyendo tres o cuatro páginas, qué guarda en memoria mientras tanto y qué pasa si dos hilos tocan el mismo índice a la vez?',
  promesa:
    'Sabrás dibujar una página con ranuras byte a byte, explicar qué hace un buffer pool con sus marcos de página, fijaciones y bits de sucia, elegir política de reemplazo ante un recorrido secuencial y seguir un B+-Tree en disco con sus divisiones, sus optimizaciones y sus pestillos en cangrejo.',
  bloques: ['S'],
  temas: [
    {
      id: 'memoria-y-disco',
      compromiso:
        'Las diferencias entre memoria volátil direccionable por bytes y almacenamiento persistente que se lee por bloques, con la escala de tiempos de una lectura en caché, en SSD y en disco duro.',
    },
    {
      id: 'paginas-de-la-base-de-datos',
      compromiso:
        'Por qué una base de datos organiza sus archivos en páginas de tamaño fijo con un identificador propio, qué indirección traduce ese identificador a archivo y desplazamiento, y en qué se diferencian las páginas del hardware, del sistema y de la base de datos.',
    },
    {
      id: 'escrituras-a-medias',
      compromiso:
        'Qué garantiza el dispositivo al escribir su propia página y qué riesgo corre una página de la base de datos más grande que esa unidad si la máquina se cae a mitad de escritura.',
    },
    {
      id: 'archivo-sin-orden-y-directorio',
      compromiso:
        'Cómo un archivo sin orden (heap file en los libros de bases de datos) guarda tuplas en páginas y cómo el directorio de páginas sabe dónde está cada una y cuánto hueco libre le queda.',
    },
    {
      id: 'pagina-con-ranuras',
      compromiso:
        'La página con ranuras, con su cabecera, su array de ranuras que crece desde el principio y sus tuplas que crecen desde el final, y por qué el identificador de registro es página más ranura.',
    },
    {
      id: 'una-tupla-por-dentro',
      compromiso:
        'Qué guarda la cabecera de una tupla (visibilidad para el control de concurrencia y mapa de nulos), en qué orden van los atributos y qué pasa con valores que no caben en una página.',
    },
    {
      id: 'por-que-no-mmap',
      compromiso:
        'Los cuatro problemas de dejar que el sistema operativo gestione las páginas con mmap (escrituras de páginas sucias fuera de control, bloqueos en fallos de página, errores como SIGBUS y contención en la TLB) y la doble copia en la caché del sistema.',
    },
    {
      id: 'marcos-del-buffer-pool',
      compromiso:
        'Cómo está hecho un buffer pool: un array de marcos, cada uno del tamaño de una página, una tabla hash de página a marco, un bit de sucia y un contador de fijaciones por página, y en qué se diferencia de un directorio de páginas.',
    },
    {
      id: 'cerrojos-y-pestillos',
      compromiso:
        'La diferencia entre un cerrojo, que protege datos de otras transacciones y se puede deshacer, y un pestillo, que protege una estructura interna durante una operación, con los tipos de pestillo y lo que cuesta cada uno.',
    },
    {
      id: 'politicas-de-reemplazo',
      compromiso:
        'Cómo eligen víctima LRU y CLOCK, por qué un recorrido secuencial inunda la memoria con páginas que no se volverán a usar y cómo lo evitan LRU-K, las dos listas, aislar cada consulta y las pistas de prioridad.',
    },
    {
      id: 'paginas-sucias',
      compromiso:
        'Qué cambia al desalojar una página sucia frente a una limpia y por qué un gestor escribe páginas en segundo plano antes de necesitar el marco.',
    },
    {
      id: 'el-b-tree-de-comer',
      compromiso:
        'Lo que contó Comer en 1979 sobre el B-Tree como estándar de hecho para organizar archivos, el coste logarítmico de sus operaciones, el origen de su nombre que nadie explicó y la variante B+-Tree con todas las claves en las hojas.',
    },
    {
      id: 'dividir-y-fusionar-paginas',
      compromiso:
        'Cómo se inserta en un B+-Tree de páginas copiando la clave central al dividir una hoja y empujándola al dividir un nodo interno, y cómo se borra redistribuyendo con un hermano o fusionando.',
    },
    {
      id: 'buscar-dentro-de-un-nodo',
      compromiso:
        'Las tres formas de buscar una clave dentro de un nodo (lineal con instrucciones vectoriales, binaria y por interpolación) y por qué el tamaño de nodo depende de si el árbol vive en disco o en memoria.',
    },
    {
      id: 'claves-compuestas-y-duplicadas',
      compromiso:
        'Cómo un índice compuesto responde a búsquedas por un prefijo de la clave, dos formas de admitir claves duplicadas, qué es un índice agrupado y por qué conviene ordenar por página los registros antes de leerlos.',
    },
    {
      id: 'encoger-el-arbol',
      compromiso:
        'Las optimizaciones de un B+-Tree en disco: comprimir prefijos, no repetir claves duplicadas, truncar sufijos en los nodos internos, sustituir identificadores de página por punteros y construir el árbol desde abajo.',
    },
    {
      id: 'pestillos-en-cangrejo',
      compromiso:
        'El protocolo que baja por el árbol tomando el pestillo del hijo y soltando el del padre cuando el hijo es seguro, su versión optimista y por qué los recorridos por hojas deben rendirse en vez de esperar.',
    },
    {
      id: 'berkeley-db-por-dentro',
      compromiso:
        'Cómo Berkeley DB guarda en memoria las páginas con el mismo formato que en disco, por qué sus nodos se enlazan por número de página y qué cuesta fijar cada página aunque el índice quepa entero en memoria.',
    },
    {
      id: 'arbol-que-no-se-sobrescribe',
      compromiso:
        'Cómo DBDB guarda un árbol inmutable copiando el camino de cada cambio, confirma escribiendo la dirección de la nueva raíz en el primer sector del archivo y deja leer sin cerrojos, y por qué su archivo no deja de crecer.',
    },
    {
      id: 'adyacencia-sin-indice',
      compromiso:
        'Por qué en una base de datos de grafos como Dagoba recorrer una arista es seguir un puntero y no consultar un índice, y cómo su intérprete evalúa las consultas con pereza para no recorrer de más.',
    },
    {
      id: 'mapa-de-un-gestor',
      compromiso:
        'Las piezas de un gestor de bases de datos según Hellerstein, Stonebraker y Hamilton (gestión de procesos, procesador de consultas, métodos de acceso, almacenamiento y transacciones) y qué papel tiene cada una en el almacenamiento en disco.',
    },
  ],
  prerrequisitos: ['arboles-para-la-cache', 'salir-del-proceso'],
  dialogaCon: [
    'archivos-en-memoria',
    'reemplazo-de-paginas',
    'sistemas-de-archivos',
    'exclusion-mutua',
    'serializacion',
    'patrones-funcionales',
  ],
  laboratorios: ['lab11'],
  laminas: ['lam-de-la-consulta-al-byte'],
  instrumentos: ['ins-reemplazo-de-paginas', 'ins-pestillos-en-cangrejo'],
  rayosx: ['rx-pagina-con-ranuras'],
  terminos: [
    'pagina-con-ranuras',
    'identificador-de-registro',
    'buffer-pool',
    'pagina-fijada',
    'pagina-sucia',
    'pestillo',
    'inundacion-secuencial',
    'pestillos-en-cangrejo',
    'adyacencia-sin-indice',
  ],
  fuentes: [
    '16_gui_2024_cmu_15445_03_database_storage_notes',
    '16_gui_2024_cmu_15445_06_bufferpool',
    '16_gui_2024_cmu_15445_08_indexes1',
    '16_gui_2024_cmu_15445_10_indexconcurrency',
    '16_pap_1979_comer_the_ubiquitous_b_tree',
    '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
    '16_lib_2011_aosa_v1_bdb',
    '16_lib_2016_aosa_500l_dbdb_dog_bed_database',
    '16_lib_2016_aosa_500l_dagoba_graph_database',
  ],
  lecturas: ['16_com_2019_petrov_database_internals'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
});

const c34 = planificar({
  id: 'arboles-lsm',
  titulo: 'Escribir en orden, ordenar después',
  pregunta:
    'Mi base de datos recibe miles de inserciones por segundo con claves al azar y el B+-Tree convierte cada una en una lectura y una escritura en cualquier punto del disco: ¿cómo se puede escribir siempre en orden y por bloques grandes sin dejar de encontrar cada clave?',
  promesa:
    'Sabrás explicar el árbol LSM de O’Neil con sus componentes y su mezcla rodante, seguir una escritura por la memtable, el registro y las SSTables de Bigtable, medir lo que cuesta leer de varios sitios y reescribir al compactar, y decidir con números cuándo conviene frente a un B+-Tree.',
  bloques: ['S'],
  temas: [
    {
      id: 'regla-de-los-cinco-minutos',
      compromiso:
        'La regla que compara el precio de la memoria con el de un brazo de disco para decidir qué páginas conviene tener en memoria, y por qué O’Neil la cifra en unos 60 segundos en 1995 cuando en 1987 eran cinco minutos.',
    },
    {
      id: 'un-indice-que-dobla-los-discos',
      compromiso:
        'El ejemplo de O’Neil con la prueba TPC-A a mil transacciones por segundo, en el que un índice B-Tree sobre la tabla de historia obliga a comprar cincuenta brazos de disco más.',
    },
    {
      id: 'componentes-c0-y-c1',
      compromiso:
        'Cómo divide el árbol LSM sus entradas entre un componente C0 en memoria, con la estructura que se quiera, y un componente C1 en disco parecido a un B-Tree con hojas llenas y bloques de varias páginas.',
    },
    {
      id: 'mezcla-rodante',
      compromiso:
        'La mezcla rodante paso a paso: el bloque que se vacía, el bloque que se llena, las hojas nuevas escritas en otra posición y el cursor que recorre todas las claves y vuelve a empezar.',
    },
    {
      id: 'no-sobrescribir-nunca',
      compromiso:
        'Por qué el árbol LSM escribe cada bloque nuevo en una posición nueva, cómo eso ayuda a recuperar tras una caída y qué toma del sistema de archivos con estructura de registro de Rosenblum y Ousterhout.',
    },
    {
      id: 'varios-componentes',
      compromiso:
        'El árbol LSM de varios componentes de tamaño creciente con mezclas entre cada par, por qué una búsqueda tiene que mirar en todos y en qué casos puede parar antes.',
    },
    {
      id: 'borrados-que-viajan',
      compromiso:
        'Cómo se borra en un árbol LSM con una entrada de borrado que viaja con las mezclas hasta anular la entrada antigua, y qué deben hacer mientras tanto las búsquedas.',
    },
    {
      id: 'memtable-y-sstable',
      compromiso:
        'El camino de una escritura en Bigtable: registro de confirmación, memtable ordenada, memtable congelada que se vuelca como SSTable (compactación menor), compactaciones de mezcla y compactación mayor.',
    },
    {
      id: 'una-sstable-por-dentro',
      compromiso:
        'Cómo está hecha una SSTable: un mapa ordenado e inmutable dividido en bloques de 64 KB con un índice de bloques al final que se carga en memoria, de modo que cada lectura cuesta una sola búsqueda en disco.',
    },
    {
      id: 'leer-de-varios-sitios',
      compromiso:
        'Cómo se lee una clave combinando la memtable con varias SSTables ordenadas, qué versión gana y cuántas lecturas cuesta una clave que no existe.',
    },
    {
      id: 'filtros-por-sstable',
      compromiso:
        'Cómo un filtro de Bloom por SSTable evita leer archivos que no contienen la clave buscada, qué se paga en memoria y qué falsos positivos quedan.',
    },
    {
      id: 'memtable-con-lista-de-saltos',
      compromiso:
        'Por qué una lista de saltos sirve de memtable sin reequilibrar y por qué se inserta de abajo arriba para que un lector concurrente nunca encuentre un nodo a medias.',
    },
    {
      id: 'escribir-leer-y-ocupar-de-mas',
      compromiso:
        'Cómo medir cuántos bytes se escriben en disco por cada byte del usuario, cuántas lecturas cuesta una consulta y cuánto espacio sobra, con la misma carga en un B+-Tree y en un árbol LSM.',
    },
    {
      id: 'archivos-que-no-cambian',
      compromiso:
        'Lo que Bigtable simplifica gracias a que sus SSTables no cambian nunca: leer sin sincronizar, borrar de verdad recogiendo SSTables obsoletas y partir una tableta compartiendo archivos.',
    },
    {
      id: 'tries-y-arboles-radix',
      compromiso:
        'Por qué un B+-Tree tiene que bajar hasta una hoja para saber que una clave no está y cómo un trie, con sus compresiones horizontal y vertical, puede saberlo antes.',
    },
    {
      id: 'indices-invertidos',
      compromiso:
        'El índice invertido de los buscadores de texto con sus listas de apariciones inmutables, el transductor de estados finitos de Lucene y la lista pendiente de PostgreSQL, que aplaza y agrupa como un árbol LSM.',
    },
    {
      id: 'indices-de-vectores',
      compromiso:
        'Cómo un índice de vectores busca los vecinos más cercanos agrupando por cercanía o saltando por un grafo de vecinos, y por qué en estas consultas no hay una única respuesta correcta.',
    },
    {
      id: 'cuando-conviene-un-lsm',
      compromiso:
        'Las cargas en las que un árbol LSM sale más barato que un B+-Tree y las que no, con el criterio de O’Neil de más inserciones que búsquedas con respuesta inmediata.',
    },
  ],
  prerrequisitos: ['motor-de-almacenamiento'],
  dialogaCon: [
    'estructuras-aproximadas',
    'arboles-equilibrados',
    'sistemas-de-archivos',
    'gfs-mapreduce-y-bigtable',
  ],
  hitos: ['ms-1996-lsm-tree-write-optimized-storage'],
  laboratorios: ['lab11'],
  laminas: ['lam-mezcla-rodante'],
  terminos: [
    'arbol-lsm',
    'memtable',
    'sstable',
    'mezcla-rodante',
    'compactacion-de-sstables',
    'entrada-de-borrado',
    'amplificacion-de-escritura',
    'indice-invertido',
  ],
  fuentes: [
    '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree',
    '16_pap_2006_chang_dean_ghemawat_bigtable_osdi',
    '16_gui_2024_cmu_15445_09_indexes2',
    'arxiv-2019-luo-carey-lsm-survey',
    'cassandra-2022-compaction-4-1',
    'vldb-1997-jagadish-incremental-organization',
  ],
  lecturas: [
    '16_com_2019_petrov_database_internals',
    '16_com_2017_kleppmann_designing_data_intensive_applications',
  ],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
});

const c35 = planificar({
  id: 'transacciones',
  titulo: 'Hacer como si nadie más estuviera',
  pregunta:
    'Dos médicos piden librar la misma noche, cada uno comprueba que queda otro de guardia y los dos confirman: al final no queda nadie. ¿Qué promete exactamente una transacción, qué permite cada nivel de aislamiento y cuánto cuesta prohibir de verdad estas carreras?',
  promesa:
    'Sabrás decir qué garantiza cada letra de ACID y qué no, comprobar si una intercalación es serializable con su grafo de dependencias, explicar el bloqueo en dos fases, las marcas de tiempo, el control optimista y las instantáneas, reconocer el sesgo de escritura y explicar cómo lo detecta la serialización sobre instantáneas de PostgreSQL.',
  bloques: ['S'],
  temas: [
    {
      id: 'contrato-de-gray',
      compromiso:
        'Por qué Gray explica en 1981 la transacción con el derecho de contratos, las tres propiedades que da (consistencia, atomicidad y durabilidad) y de dónde sale el acrónimo ACID.',
    },
    {
      id: 'las-cuatro-letras',
      compromiso:
        'Qué significa cada letra de ACID según los apuntes de CMU y según Hellerstein, Stonebraker y Hamilton, y por qué son definiciones informales que no se combinan como axiomas.',
    },
    {
      id: 'lo-que-no-se-deshace',
      compromiso:
        'Por qué una transacción solo puede deshacer lo que pasa dentro de la base de datos, qué hacer con acciones reales como enviar un correo y cómo las trata Gray.',
    },
    {
      id: 'registro-o-paginas-sombra',
      compromiso:
        'Las dos formas de conseguir atomicidad y durabilidad, escribir un registro o copiar las páginas modificadas, y por qué casi todos los sistemas usan el registro.',
    },
    {
      id: 'planificaciones',
      compromiso:
        'Qué es una planificación de operaciones de varias transacciones y cuándo es en serie, equivalente a otra o serializable.',
    },
    {
      id: 'tres-conflictos',
      compromiso:
        'Los tres tipos de conflicto entre operaciones de transacciones distintas sobre el mismo objeto (lectura-escritura, escritura-lectura y escritura-escritura) y la anomalía que produce cada uno.',
    },
    {
      id: 'grafo-de-dependencias',
      compromiso:
        'Cómo se construye el grafo de dependencias de una planificación, por qué es serializable por conflictos si y solo si no tiene ciclos y qué añade la serializabilidad por vistas con las escrituras ciegas.',
    },
    {
      id: 'bloqueo-en-dos-fases',
      compromiso:
        'El bloqueo en dos fases con su fase de crecer y su fase de soltar, la versión estricta que suelta al confirmar, el gestor de cerrojos y el detector de interbloqueos que busca ciclos en el grafo de esperas.',
    },
    {
      id: 'fantasmas',
      compromiso:
        'Por qué bloquear solo las filas que existen deja pasar filas nuevas que cambian una búsqueda, y las tres soluciones: repetir las búsquedas al confirmar, cerrojos por predicado y cerrojos sobre el índice.',
    },
    {
      id: 'marcas-de-tiempo',
      compromiso:
        'Cómo ordena las transacciones el control por marcas de tiempo y qué problemas tienen el reloj del sistema y un contador lógico como fuente de marcas.',
    },
    {
      id: 'control-optimista',
      compromiso:
        'Las tres fases del control optimista (leer en un espacio privado, validar y escribir), las validaciones hacia delante y hacia atrás y cuándo sale caro abortar tan tarde.',
    },
    {
      id: 'niveles-de-ansi',
      compromiso:
        'Cómo define SQL-92 los niveles de aislamiento por los fenómenos que prohíbe y qué anomalías permite cada nivel según la tabla de CMU.',
    },
    {
      id: 'critica-de-1995',
      compromiso:
        'La crítica de Berenson, Bernstein, Gray, Melton y los O’Neil a ANSI: fenómenos ambiguos, interpretaciones estricta y amplia, la escritura sucia (P0), la actualización perdida (P4) y la estabilidad de cursor.',
    },
    {
      id: 'instantaneas',
      compromiso:
        'El aislamiento por instantánea: cada transacción lee lo confirmado en su marca de inicio, no se bloquea al leer y solo confirma si nadie escribió lo mismo antes, la regla de que gana el primero que confirma.',
    },
    {
      id: 'varias-versiones',
      compromiso:
        'Cómo un control de concurrencia con varias versiones por dato deja que los lectores no bloqueen a los escritores y cómo lo anticipaba el direccionamiento en el tiempo de Reed que describe Gray.',
    },
    {
      id: 'sesgo-de-escritura',
      compromiso:
        'El sesgo de escritura (A5B) y el de lectura (A5A) con historias concretas, el ejemplo de los médicos de guardia y por qué el aislamiento por instantánea no es serializable.',
    },
    {
      id: 'serializar-sobre-instantaneas',
      compromiso:
        'Cómo la serialización sobre instantáneas busca dos antidependencias lectura-escritura seguidas en vez de ciclos, usa cerrojos SIREAD que no bloquean y acepta algunos abortos innecesarios.',
    },
    {
      id: 'transacciones-de-solo-lectura',
      compromiso:
        'Las instantáneas seguras y las transacciones diferibles de PostgreSQL 9.1, que dejan a ciertas transacciones de solo lectura sin el coste de la detección.',
    },
    {
      id: 'lo-que-cuesta-serializar',
      compromiso:
        'Cuánto cuesta la serialización sobre instantáneas frente al aislamiento por instantánea y al bloqueo en dos fases en las pruebas de Ports y Grittner, y qué cargas usaron.',
    },
    {
      id: 'aislamiento-debil-en-la-practica',
      compromiso:
        'Por qué casi ninguna base de datos ofrecía serializable por defecto en la encuesta de Bailis, qué llama Oracle serializable y qué riesgos corre una aplicación que no lo sabe.',
    },
    {
      id: 'transacciones-largas-y-anidadas',
      compromiso:
        'Los límites del concepto que señalaba Gray en 1981 (transacciones anidadas y transacciones que duran días) y la transacción de compensación como salida.',
    },
  ],
  prerrequisitos: ['motor-de-almacenamiento'],
  dialogaCon: [
    'exclusion-mutua',
    'patologias-concurrentes',
    'relojes-logicos',
    'transacciones-distribuidas',
    'patrones-de-la-nube',
  ],
  hitos: ['ms-1995-berenson-ansi-sql-isolation'],
  laminas: ['lam-cuatro-historias'],
  instrumentos: ['ins-grafo-de-dependencias', 'ins-medicos-de-guardia'],
  terminos: [
    'transaccion',
    'acid',
    'planificacion-serializable',
    'grafo-de-dependencias',
    'bloqueo-en-dos-fases',
    'lectura-fantasma',
    'control-optimista',
    'aislamiento-por-instantanea',
    'sesgo-de-escritura',
    'serializacion-sobre-instantaneas',
  ],
  fuentes: [
    '16_pap_1981_gray_transaction_concept_virtues_limitations',
    '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
    '16_gui_2024_cmu_15445_16_concurrencycontrol',
    '16_gui_2024_cmu_15445_18_timestampordering',
    '16_pap_1995_berenson_bernstein_gray_critique_ansi_sql_isolation',
    '16_pap_2012_ports_grittner_serializable_snapshot_isolation_postgresql_vldb',
    '16_lib_2015_bailis_hellerstein_stonebraker_readings_in_database_systems_5ed',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-concurrency-and-memory-models'],
});

const c36 = planificar({
  id: 'registro-y-recuperacion',
  titulo: 'Volver a un estado correcto tras una caída',
  pregunta:
    'Se va la luz con transacciones a medias: en el disco hay páginas con cambios que nadie confirmó y faltan cambios que sí se confirmaron. ¿Cómo sabe la base de datos, al arrancar, qué tiene que deshacer y qué tiene que rehacer, y por qué no puede perder nada de lo que dijo que estaba guardado?',
  promesa:
    'Sabrás explicar las políticas de robar y forzar, comparar páginas sombra, diario y registro de escritura anticipada, aplicar las tres reglas del WAL, seguir con LSN y puntos de control las tres pasadas de ARIES y reconocer todo eso en el código de Berkeley DB.',
  bloques: ['S'],
  temas: [
    {
      id: 'deshacer-y-rehacer',
      compromiso:
        'Las dos operaciones de toda recuperación, deshacer lo que no se confirmó y rehacer lo que sí, y el protocolo DO-UNDO-REDO con el que Gray las explica en 1981 a partir de Ariadna, Teseo, Hansel y Gretel.',
    },
    {
      id: 'robar-y-forzar',
      compromiso:
        'Las dos decisiones del buffer pool que condicionan la recuperación: si una página con cambios sin confirmar puede ir al disco y si hay que escribir todas las páginas de una transacción antes de confirmarla.',
    },
    {
      id: 'sin-robar-y-forzando',
      compromiso:
        'Por qué no robar y forzar es la combinación más fácil de recuperar, por qué exige que todo lo que escribe una transacción quepa en memoria y qué cuesta en escrituras.',
    },
    {
      id: 'paginas-sombra',
      compromiso:
        'Cómo funcionan las páginas sombra con una tabla maestra, una tabla sombra y el cambio atómico de la raíz al confirmar, y sus costes: copias, fragmentación, recogida de basura y un solo escritor a la vez.',
    },
    {
      id: 'el-diario',
      compromiso:
        'El diario que copia cada página original antes de sobrescribirla y la restaura tras una caída, y en qué se diferencia de un registro de escritura anticipada.',
    },
    {
      id: 'tres-reglas-del-wal',
      compromiso:
        'Las tres reglas del registro de escritura anticipada según Hellerstein (el registro de un cambio antes que su página, los registros en orden y el registro de confirmación antes de responder) y qué garantiza cada una.',
    },
    {
      id: 'un-registro-por-dentro',
      compromiso:
        'Qué campos lleva un registro de cambio (transacción, objeto, valor anterior y valor posterior), los registros de inicio y de confirmación, y los campos que proponía Gray en 1981.',
    },
    {
      id: 'confirmar-en-grupo',
      compromiso:
        'Por qué el registro suele limitar el rendimiento de toda la base de datos y cómo la confirmación en grupo junta varias escrituras del registro en una a cambio de algo de latencia.',
    },
    {
      id: 'fisico-logico-fisiologico',
      compromiso:
        'Las tres formas de apuntar un cambio en el registro (bytes de una posición, operación de alto nivel o cambio dentro de una página identificada) y por qué casi todos los sistemas usan la tercera.',
    },
    {
      id: 'numeros-de-secuencia',
      compromiso:
        'El número de secuencia de cada registro, el que guarda cada página con su último cambio y la comprobación que hace el buffer pool antes de escribir una página al disco.',
    },
    {
      id: 'puntos-de-control',
      compromiso:
        'Para qué sirve un punto de control, cómo funcionan el que detiene todas las transacciones y el difuso que no las detiene, y cómo elegir cada cuánto hacerlo.',
    },
    {
      id: 'aries-en-tres-pasadas',
      compromiso:
        'Las pasadas de análisis, rehacer y deshacer con las que ARIES recupera tras una caída, qué lee cada una del registro y en qué orden lo recorre.',
    },
    {
      id: 'repetir-la-historia',
      compromiso:
        'Por qué ARIES rehace todos los cambios que faltan, también los de transacciones que luego va a deshacer, antes de empezar a deshacer.',
    },
    {
      id: 'registros-de-compensacion',
      compromiso:
        'Cómo ARIES apunta también lo que deshace con registros de compensación que solo se rehacen, y por qué así la recuperación acaba aunque el sistema vuelva a caer mientras se recupera.',
    },
    {
      id: 'tabla-de-paginas-sucias',
      compromiso:
        'La tabla de transacciones activas y la tabla de páginas sucias con el primer número de secuencia que ensució cada página, y cómo deciden desde dónde empieza la pasada de rehacer.',
    },
    {
      id: 'por-que-aries-parece-dificil',
      compromiso:
        'Por qué ARIES es más complicado en el artículo que en los libros de texto: el camino rápido de las transacciones que confirman, los abortos parciales, los cerrojos finos y las optimizaciones que cuenta Hellerstein.',
    },
    {
      id: 'recuperacion-en-berkeley-db',
      compromiso:
        'Cómo Berkeley DB pone un número de secuencia en cada página con un desplazamiento configurable, guarda el registro en archivos numerados, hace puntos de control difusos y reparte cada registro a su rutina de recuperación por tipo.',
    },
    {
      id: 'el-registro-como-fuente',
      compromiso:
        'Cómo el registro de escritura anticipada sirve también para copiar los cambios a otros sistemas y por qué esa idea está detrás de la captura de cambios y de la bandeja de salida.',
    },
  ],
  prerrequisitos: ['transacciones'],
  dialogaCon: ['sistemas-de-archivos', 'arboles-lsm', 'transacciones-distribuidas', 'patrones-de-la-nube'],
  hitos: ['ms-1981-gray-transactions-aries'],
  laminas: ['lam-registro-y-paginas'],
  instrumentos: ['ins-caer-y-recuperar'],
  rayosx: ['rx-registro-del-wal'],
  terminos: [
    'deshacer-y-rehacer',
    'robar-y-forzar',
    'paginas-sombra',
    'registro-de-escritura-anticipada',
    'numero-de-secuencia-del-registro',
    'confirmacion-en-grupo',
    'punto-de-control-difuso',
    'repetir-la-historia',
    'registro-de-compensacion',
  ],
  fuentes: [
    '16_pap_1981_gray_transaction_concept_virtues_limitations',
    '16_pap_1992_mohan_aries_wal_transaction_recovery',
    '16_gui_2024_cmu_15445_20_database_logging_recovery_notes',
    '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
    '16_lib_2015_bailis_hellerstein_stonebraker_readings_in_database_systems_5ed',
    '16_lib_2011_aosa_v1_bdb',
  ],
  lecturas: ['16_com_2019_petrov_database_internals'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c37 = planificar({
  id: 'relojes-logicos',
  titulo: 'Ordenar sucesos sin un reloj común',
  pregunta:
    'Dos servidores apuntan la hora de cada cambio y, al juntar sus registros, una respuesta aparece antes que la pregunta: ¿por qué no basta con mirar el reloj, y cómo se ordenan los sucesos de varias máquinas sin un reloj común?',
  promesa:
    'Sabrás por qué derivan y saltan los relojes físicos, poner marcas de Lamport y vectores a un diagrama de espacio-tiempo, decir qué pares de sucesos son concurrentes, tomar una instantánea consistente con el algoritmo de Chandy y Lamport y distinguir las difusiones FIFO, causal y total.',
  bloques: ['S'],
  temas: [
    {
      id: 'relojes-de-cuarzo',
      compromiso:
        'Por qué un reloj de cuarzo se adelanta o se atrasa, cómo se mide su deriva en partes por millón y cuánto puede separarse de otro reloj en un día.',
    },
    {
      id: 'segundos-intercalares',
      compromiso:
        'La diferencia entre UTC y TAI, por qué existen los segundos intercalares y qué puede fallar en un programa cuando un minuto tiene 61 segundos.',
    },
    {
      id: 'sincronizar-con-ntp',
      compromiso:
        'Cómo NTP organiza sus servidores en estratos, cómo estima el desfase con el tiempo de ida y vuelta y por qué siempre queda una incertidumbre de algunos milisegundos.',
    },
    {
      id: 'reloj-de-pared-y-monotono',
      compromiso:
        'La diferencia entre el reloj de pared, que NTP puede mover hacia atrás, y el reloj monótono, y por qué las duraciones se miden siempre con el segundo.',
    },
    {
      id: 'no-hay-un-ahora-comun',
      compromiso:
        'Por qué en un sistema distribuido a veces no se puede decir cuál de dos sucesos ocurrió primero, como lo plantea Lamport en 1978.',
    },
    {
      id: 'ocurre-antes-entre-procesos',
      compromiso:
        'La relación de ocurrir antes entre procesos que se envían mensajes (orden dentro de un proceso, envío antes que recepción y transitividad) y qué significa que dos sucesos sean concurrentes.',
    },
    {
      id: 'relojes-de-lamport',
      compromiso:
        'Las dos reglas de los relojes de Lamport, incrementar entre sucesos y adelantar el reloj al recibir, y por qué garantizan la condición del reloj.',
    },
    {
      id: 'orden-total-con-desempate',
      compromiso:
        'Cómo se completa el orden parcial a un orden total desempatando por proceso y cómo lo usa el algoritmo de exclusión mutua del mismo artículo.',
    },
    {
      id: 'comportamiento-anomalo',
      compromiso:
        'El comportamiento anómalo que aparece cuando un suceso viaja por fuera del sistema, como una llamada de teléfono, y la condición fuerte del reloj que exige relojes físicos sincronizados.',
    },
    {
      id: 'lo-que-no-dice-un-reloj-escalar',
      compromiso:
        'Por qué una marca de Lamport menor no implica que un suceso ocurriera antes que otro y qué información se pierde al reducir la causalidad a un número.',
    },
    {
      id: 'relojes-vectoriales',
      compromiso:
        'El tiempo vectorial de Mattern, con un contador por proceso y vectores ordenados parcialmente que forman un retículo y reproducen la causalidad sin perder información.',
    },
    {
      id: 'comparar-vectores',
      compromiso:
        'Cómo se comparan dos vectores (menor o igual, menor y concurrente), cómo se actualizan al enviar y recibir, y cuánto ocupan con muchos procesos.',
    },
    {
      id: 'cortes-consistentes',
      compromiso:
        'Qué es un corte en un diagrama de espacio-tiempo, cuándo es consistente y por qué un estado global solo tiene sentido si sale de un corte consistente.',
    },
    {
      id: 'instantanea-de-chandy-lamport',
      compromiso:
        'El algoritmo de Chandy y Lamport con canales FIFO: la regla de enviar marcadores, la regla de recibirlos y cómo se graba el estado de cada canal sin parar el sistema.',
    },
    {
      id: 'propiedades-estables',
      compromiso:
        'Qué es una propiedad estable, como el interbloqueo o la terminación, y por qué una instantánea basta para detectarla aunque no muestre un estado que existiera de verdad.',
    },
    {
      id: 'ordenes-de-difusion',
      compromiso:
        'Las garantías de las difusiones FIFO, causal y de orden total, con ejemplos de mensajes que cada una entrega y cada una prohíbe.',
    },
    {
      id: 'algoritmos-de-difusion',
      compromiso:
        'Cómo se construye cada orden de difusión: números de secuencia para el FIFO, relojes vectoriales para el causal y un líder o marcas de Lamport para el total.',
    },
  ],
  prerrequisitos: ['ocurre-antes', 'llamadas-remotas'],
  dialogaCon: ['orden-de-la-memoria', 'transacciones', 'raft', 'crdt', 'transacciones-distribuidas'],
  laminas: ['lam-diagrama-espacio-tiempo'],
  instrumentos: ['ins-marcadores-de-chandy-lamport', 'ins-relojes-que-derivan'],
  terminos: [
    'deriva-del-reloj',
    'reloj-monotono',
    'reloj-de-lamport',
    'reloj-vectorial',
    'corte-consistente',
    'instantanea-distribuida',
    'propiedad-estable',
    'difusion-causal',
    'difusion-de-orden-total',
  ],
  fuentes: [
    'lamport-1978-time-clocks',
    '16_pap_1989_mattern_virtual_time_global_states_vector_clocks',
    '16_pap_1985_chandy_lamport_distributed_snapshots',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-distributed-systems-and-system-design', 'he-concurrency-and-memory-models'],
});

const c38 = planificar({
  id: 'limites-de-lo-distribuido',
  titulo: 'Lo que ningún protocolo puede prometer',
  pregunta:
    'Quiero que mi base de datos replicada responda siempre, aunque se corte la red entre dos centros, y que todos lean siempre el último valor: ¿por qué no puedo tener las dos cosas, qué es exactamente lo imposible y qué garantías sí se pueden ofrecer?',
  promesa:
    'Sabrás describir un sistema por sus modelos de red, de nodo y de tiempo, explicar qué demuestran FLP y CAP y qué no, decidir con PACELC qué cede un sistema con y sin partición, comprobar si una historia es linealizable y nombrar la garantía exacta que da cada modelo de consistencia.',
  bloques: ['S'],
  temas: [
    {
      id: 'dos-generales',
      compromiso:
        'El problema de los dos generales y por qué, con mensajeros que se pueden perder, ningún número de confirmaciones da a los dos la certeza de atacar juntos, con el ejemplo de una tienda en línea.',
    },
    {
      id: 'modelos-de-red',
      compromiso:
        'Los enlaces de red fiables, con pérdidas justas y arbitrarios, y cómo reintentar y descartar duplicados convierte un enlace de red con pérdidas justas en uno fiable.',
    },
    {
      id: 'modelos-de-nodo',
      compromiso:
        'Los nodos que caen y no vuelven, los que caen y se recuperan con lo que tenían en disco y los bizantinos que pueden hacer cualquier cosa, y qué cambia en un algoritmo según el modelo que se elija.',
    },
    {
      id: 'modelos-de-tiempo',
      compromiso:
        'Los modelos síncrono, parcialmente síncrono y asíncrono, y qué pausas reales (recolector de basura, red congestionada, máquina virtual detenida) rompen el modelo síncrono.',
    },
    {
      id: 'detectores-de-fallos',
      compromiso:
        'Por qué un plazo no distingue un nodo caído de uno lento y qué prometen los detectores de fallos perfectos y los eventualmente perfectos.',
    },
    {
      id: 'el-problema-del-consenso',
      compromiso:
        'Qué es el consenso con sus propiedades de acuerdo, validez y terminación, y por qué tantos problemas (elegir líder, confirmar transacciones, ordenar mensajes) se reducen a él.',
    },
    {
      id: 'imposibilidad-flp',
      compromiso:
        'El resultado de Fischer, Lynch y Paterson con su modelo asíncrono, sus configuraciones bivalentes y la idea de la demostración: un adversario que retrasa mensajes mantiene la indecisión para siempre aunque solo un proceso pueda caer.',
    },
    {
      id: 'lo-que-flp-deja-hacer',
      compromiso:
        'Las salidas que deja FLP (aleatoriedad, sincronía parcial y detectores de fallos) y por qué Paxos y Raft nunca deciden mal aunque puedan quedarse sin decidir mientras la red no se porte bien.',
    },
    {
      id: 'conjetura-de-brewer',
      compromiso:
        'La conjetura que Brewer presentó en PODC 2000 sobre consistencia, disponibilidad y tolerancia a particiones en servicios web, y el contexto de bases de datos ACID frente a sistemas BASE.',
    },
    {
      id: 'cap-demostrado',
      compromiso:
        'Las definiciones de Gilbert y Lynch (objeto atómico, toda petición a un nodo vivo recibe respuesta y una red que puede perder cualquier mensaje entre dos grupos) y la demostración con una escritura en un grupo y una lectura en el otro.',
    },
    {
      id: 'dos-de-tres-engana',
      compromiso:
        'Por qué Brewer escribe en 2012 que elegir dos de tres es engañoso: las particiones son raras, la elección se hace operación a operación y las tres propiedades son graduales.',
    },
    {
      id: 'gestionar-una-particion',
      compromiso:
        'Los pasos que propone Brewer para una partición (detectarla, limitar operaciones durante ella, recuperar el estado y compensar errores) con el ejemplo del cajero automático.',
    },
    {
      id: 'pacelc',
      compromiso:
        'La formulación PACELC de Abadi, que añade la elección entre latencia y consistencia cuando no hay partición, y cómo clasifica sistemas como Dynamo o PNUTS.',
    },
    {
      id: 'linealizable',
      compromiso:
        'La linealizabilidad del volumen 6 llevada a un dato replicado: qué significa que varios clientes vean las réplicas como una sola copia, con historias de operaciones que tienen inicio y fin, y por qué es lo que suele llamarse consistencia fuerte.',
    },
    {
      id: 'comprobar-una-historia',
      compromiso:
        'Cómo se comprueba con un programa si una historia de lecturas y escrituras de varios clientes sobre un almacén replicado es linealizable, a partir de la comprobación a mano del volumen 6, y por qué el problema se vuelve caro con muchas operaciones.',
    },
    {
      id: 'secuencial-y-causal',
      compromiso:
        'Los modelos de consistencia centrados en los datos, secuencial y causal, con ejemplos de historias que cada uno permite y que la linealizabilidad prohíbe.',
    },
    {
      id: 'centrados-en-el-cliente',
      compromiso:
        'Las cuatro garantías centradas en el cliente (lecturas monótonas, escrituras monótonas, leer lo que uno escribió y escrituras que siguen a lecturas) con ejemplos de correo y calendario.',
    },
    {
      id: 'consistencia-eventual',
      compromiso:
        'Qué garantiza la consistencia eventual, qué no garantiza y qué añade la consistencia eventual fuerte que piden los CRDT.',
    },
    {
      id: 'cuatro-anos-de-limites',
      compromiso:
        'Lo que cambió entre 1982 y 1985 con los generales bizantinos, el argumento de extremo a extremo, las llamadas remotas, las instantáneas distribuidas y FLP: qué dejó de valer al cruzar la frontera de una máquina.',
    },
  ],
  prerrequisitos: ['relojes-logicos'],
  dialogaCon: [
    'sin-cerrojos',
    'llamadas-remotas',
    'fallos-bizantinos',
    'paxos',
    'raft',
    'crdt',
    'transacciones',
  ],
  hitos: ['ms-1985-byzantine-flp-end2end-rpc'],
  laminas: ['lam-particion-en-dos-grupos'],
  instrumentos: ['ins-historias-linealizables', 'ins-configuraciones-bivalentes'],
  terminos: [
    'enlace-con-perdidas-justas',
    'detector-de-fallos',
    'consenso',
    'imposibilidad-flp',
    'teorema-cap',
    'pacelc',
    'consistencia-causal',
    'lecturas-monotonas',
    'consistencia-eventual',
  ],
  fuentes: [
    '16_pap_1985_fischer_lynch_paterson_impossibility_consensus_flp',
    '16_pap_2002_gilbert_lynch_brewers_conjecture_cap',
    '16_pap_2012_brewer_cap_twelve_years_later',
    '16_pap_2012_abadi_pacelc_consistency_tradeoffs_distributed_db',
    '16_gui_2026_mit_65840_linearizability_lecture_notes',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
    '16_lib_2013_takada_distributed_systems_for_fun_and_profit',
    '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c39 = planificar({
  id: 'paxos',
  titulo: 'Ponerse de acuerdo con Paxos',
  pregunta:
    'Tengo cinco réplicas de un servicio de configuración y quiero que todas apliquen los mismos cambios en el mismo orden aunque caigan dos y se pierdan mensajes: ¿cómo deciden un valor sin que nunca se elijan dos distintos, y por qué Paxos tiene fama de difícil si su autor dice que es sencillo?',
  promesa:
    'Sabrás construir Paxos desde sus invariantes, recorrer a mano sus dos fases con varios proponentes, explicar por qué puede quedarse sin decidir y cómo lo evita un líder, pasar a Multi-Paxos para replicar un registro y reconocer los problemas que aparecen al implementarlo y desplegarlo.',
  bloques: ['S'],
  temas: [
    {
      id: 'maquina-de-estados-replicada',
      compromiso:
        'Cómo se replica un servicio con réplicas deterministas que aplican la misma secuencia de órdenes y por qué eso convierte la replicación en ponerse de acuerdo sobre cada posición de la secuencia.',
    },
    {
      id: 'el-parlamento-de-paxos',
      compromiso:
        'La historia del artículo de 1998, escrito como el hallazgo arqueológico de un parlamento con legisladores que entran y salen, con su nota del editor, y por qué Lamport lo volvió a contar en 2001.',
    },
    {
      id: 'tres-papeles',
      compromiso:
        'Los papeles de proponente, aceptador y aprendiz, qué guarda cada uno y por qué un mismo proceso puede hacer los tres.',
    },
    {
      id: 'una-mayoria-de-aceptadores',
      compromiso:
        'Por qué un solo aceptador no basta, por qué se usa una mayoría y por qué dos mayorías cualesquiera tienen siempre algún aceptador en común.',
    },
    {
      id: 'invariantes-de-paxos',
      compromiso:
        'Los números de propuesta y la cadena de condiciones de Lamport, de P1 a P2c, que obliga a cada propuesta nueva a respetar lo que ya pudo elegirse.',
    },
    {
      id: 'fase-de-preparar',
      compromiso:
        'La primera fase de Paxos: el proponente pide promesas con un número, cada aceptador promete no aceptar números menores y devuelve la propuesta de número más alto que ya aceptó.',
    },
    {
      id: 'fase-de-aceptar',
      compromiso:
        'La segunda fase de Paxos: qué valor está obligado a proponer el proponente según las respuestas recibidas, cuándo puede elegir uno libre y cuándo queda elegido.',
    },
    {
      id: 'aprender-el-valor',
      compromiso:
        'Cómo se enteran los aprendices del valor elegido (avisando a todos, a uno distinguido o a unos pocos) y qué se gana y se pierde en mensajes y en tolerancia a fallos.',
    },
    {
      id: 'progreso-y-lider',
      compromiso:
        'El caso en que dos proponentes se adelantan sin fin y nadie decide, cómo lo evita un proponente distinguido y por qué elegirlo exige suposiciones de tiempo.',
    },
    {
      id: 'multi-paxos',
      compromiso:
        'Cómo se replica un registro con una instancia de Paxos por posición, por qué un líder estable se salta la fase de preparar y cómo rellena un líder nuevo los huecos que encuentra.',
    },
    {
      id: 'lo-dificil-de-implementarlo',
      compromiso:
        'Los problemas que Paxos deja al implementador: reintentar sin provocar una tormenta de paquetes, difundir las decisiones, ponerse al día, arrancar un grupo nuevo y cambiar de miembros.',
    },
    {
      id: 'cluster-de-500-lineas',
      compromiso:
        'La implementación en Python de 500 Lines con sus clases de aceptador, réplica y líder (que delega cada fase en un objeto aparte), la semilla que arranca el grupo, y cómo la prueban con pruebas de unidad, de integración y con datos aleatorios.',
    },
    {
      id: 'cerebro-dividido',
      compromiso:
        'El caso del libro de SRE en el que dos servidores se apagan uno a otro porque se pierden latidos, y por qué elegir líder con plazos no resuelve el consenso.',
    },
    {
      id: 'cuantas-replicas',
      compromiso:
        'Por qué se usan 2f + 1 réplicas para tolerar f caídas y 3f + 1 para fallos bizantinos, por qué cinco réplicas para poder hacer mantenimiento y qué hacer si se pierde la mayoría.',
    },
    {
      id: 'lo-que-cuesta-el-consenso',
      compromiso:
        'De dónde sale la latencia de un consenso (viajes de ida y vuelta, escrituras a disco) y cómo la bajan los líderes estables, los lotes y los arrendamientos de quórum para leer.',
    },
    {
      id: 'para-que-se-usa',
      compromiso:
        'Los usos del consenso que recoge el libro de SRE: almacenes de configuración replicados, elección de líder, servicios de coordinación y cerrojos, y colas fiables.',
    },
  ],
  prerrequisitos: ['limites-de-lo-distribuido'],
  dialogaCon: ['raft', 'fallos-bizantinos', 'transacciones-distribuidas', 'patrones-de-concurrencia'],
  laminas: ['lam-dos-fases-de-paxos'],
  instrumentos: ['ins-dos-proponentes'],
  terminos: [
    'maquina-de-estados-replicada',
    'paxos',
    'proponente-distinguido',
    'multi-paxos',
    'cerebro-dividido',
  ],
  fuentes: [
    '16_pap_2001_lamport_paxos_made_simple',
    '16_pap_1998_lamport_the_part_time_parliament_paxos',
    '16_lib_2016_aosa_500l_clustering_by_consensus',
    '16_lib_2016_google_sre_23_managing_critical_state_consensus',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c40 = planificar({
  id: 'raft',
  titulo: 'Ponerse de acuerdo con Raft',
  pregunta:
    'Mi clúster de configuración tiene cinco máquinas y una se queda aislada creyendo que sigue mandando: ¿cómo eligen las otras un líder nuevo sin que haya dos a la vez, cómo se reparan los registros que no coinciden y por qué una lectura también tiene que pasar por la mayoría?',
  promesa:
    'Sabrás seguir Raft mensaje a mensaje, de la elección a la confirmación de una entrada, explicar por qué nunca se pierde una orden confirmada, decidir qué guarda cada servidor en disco, compactar el registro, cambiar los miembros del grupo y usar Chubby y ZooKeeper sabiendo qué prometen sus cerrojos y sus lecturas.',
  bloques: ['S'],
  temas: [
    {
      id: 'primario-y-copia',
      compromiso:
        'La replicación con un primario y una copia, el coordinador que elige primario, el cerebro dividido y por qué una máquina no distingue un servidor caído de una red rota.',
    },
    {
      id: 'comprensible-como-objetivo',
      compromiso:
        'Por qué Ongaro y Ousterhout diseñaron Raft para que se entendiera, cómo lo dividieron en elección, replicación y seguridad y qué mostró su estudio con 43 estudiantes.',
    },
    {
      id: 'estados-y-mandatos',
      compromiso:
        'Los estados de seguidor, candidato y líder, los mandatos numerados que funcionan como reloj lógico y cómo un servidor descubre que su líder ya no manda.',
    },
    {
      id: 'dos-llamadas',
      compromiso:
        'Las llamadas RequestVote y AppendEntries campo a campo, qué responde cada servidor y cómo un AppendEntries vacío hace de latido.',
    },
    {
      id: 'elegir-lider',
      compromiso:
        'Cómo empieza una elección cuando vence el plazo de un seguidor, por qué cada servidor vota una sola vez por mandato y por qué la mayoría impide dos líderes en el mismo mandato.',
    },
    {
      id: 'votos-divididos',
      compromiso:
        'Qué pasa cuando varios candidatos se presentan a la vez y nadie gana, y cómo los plazos aleatorios entre 150 y 300 milisegundos hacen raro que se repita.',
    },
    {
      id: 'replicar-el-registro',
      compromiso:
        'Cómo el líder añade una orden a su registro, la envía a los seguidores con el índice y el mandato de la entrada anterior y la da por confirmada cuando la tiene una mayoría.',
    },
    {
      id: 'propiedad-de-coincidencia',
      compromiso:
        'Por qué dos registros con una entrada del mismo índice y del mismo mandato coinciden en todo lo anterior, y cómo la comprobación de AppendEntries mantiene esa propiedad.',
    },
    {
      id: 'reparar-registros',
      compromiso:
        'Cómo el líder hace retroceder el índice de cada seguidor hasta encontrar dónde coinciden sus registros, borra lo que sobra y cómo se acelera saltando mandatos enteros.',
    },
    {
      id: 'restriccion-de-eleccion',
      compromiso:
        'Por qué solo puede ganar un candidato cuyo registro esté al menos tan al día como el de quien vota, cómo se comparan dos registros y por qué el más largo no sirve.',
    },
    {
      id: 'entradas-de-mandatos-anteriores',
      compromiso:
        'El caso de la figura 8 del artículo, en el que una entrada copiada en la mayoría todavía puede perderse, y la regla de no confirmar entradas de mandatos anteriores contando réplicas.',
    },
    {
      id: 'argumento-de-seguridad',
      compromiso:
        'El razonamiento por contradicción de que todo líder futuro contiene las entradas ya confirmadas y por qué de ahí sale que todas las réplicas aplican lo mismo en el mismo orden.',
    },
    {
      id: 'caidas-y-reintentos',
      compromiso:
        'Qué pasa cuando cae un seguidor o un candidato, por qué las llamadas de Raft se pueden repetir sin daño y cómo vuelve a ponerse al día un servidor que estuvo fuera.',
    },
    {
      id: 'tiempo-y-disponibilidad',
      compromiso:
        'La condición de Raft para tener un líder estable, en la que el tiempo de difusión es mucho menor que el plazo de elección y este mucho menor que el tiempo medio entre fallos, con cifras de discos y redes reales.',
    },
    {
      id: 'lo-que-va-a-disco',
      compromiso:
        'Por qué cada servidor debe guardar en disco su mandato, su voto y su registro antes de responder, qué estado puede perder y por qué escribir en disco limita las órdenes por segundo.',
    },
    {
      id: 'instantaneas-del-registro',
      compromiso:
        'Cómo se compacta el registro con una instantánea del estado, qué entradas no se pueden descartar y cómo el líder envía la instantánea a un seguidor que se quedó muy atrás.',
    },
    {
      id: 'cambiar-de-miembros',
      compromiso:
        'Por qué cambiar de golpe la lista de servidores puede crear dos mayorías distintas y cómo el consenso conjunto pasa de una configuración a otra sin ese riesgo.',
    },
    {
      id: 'clientes-y-lecturas',
      compromiso:
        'Cómo evita Raft ejecutar dos veces una orden reenviada por un cliente, por qué el líder confirma una entrada vacía al empezar su mandato y por qué consulta a una mayoría antes de responder una lectura.',
    },
    {
      id: 'chubby',
      compromiso:
        'El servicio de cerrojos Chubby de Google: cerrojos de grano grueso y consultivos, una celda de cinco réplicas con consenso, el arrendamiento del maestro, las sesiones y por qué su uso más frecuente acabó siendo nombrar servicios.',
    },
    {
      id: 'un-cerrojo-distribuido',
      compromiso:
        'Por qué un cerrojo entre máquinas puede caducar mientras su dueño sigue trabajando, y cómo los secuenciadores y el retraso de cerrojo de Chubby protegen frente a peticiones que llegan tarde.',
    },
    {
      id: 'zookeeper',
      compromiso:
        'El modelo de ZooKeeper: un árbol de znodos normales, efímeros y secuenciales, avisos de cambios, operaciones que no esperan a otros clientes, orden FIFO por cliente y escrituras linealizables con el protocolo Zab.',
    },
    {
      id: 'lecturas-locales-y-sync',
      compromiso:
        'Por qué ZooKeeper atiende las lecturas en el servidor local sin ordenarlas, qué historia puede ver un cliente por eso y cuándo hay que llamar a sync antes de leer.',
    },
    {
      id: 'recetas-de-coordinacion',
      compromiso:
        'Las recetas de ZooKeeper para configuración, cita, pertenencia a un grupo, cerrojos sin efecto manada, cerrojos de lectura y escritura, barreras y elección de líder.',
    },
  ],
  prerrequisitos: ['paxos'],
  dialogaCon: [
    'limites-de-lo-distribuido',
    'relojes-logicos',
    'registro-y-recuperacion',
    'transacciones-distribuidas',
    'exclusion-mutua',
  ],
  hitos: ['ms-2014-paxos-pbft-raft-consensus'],
  laboratorios: ['lab11'],
  laminas: ['lam-registros-divergentes'],
  instrumentos: ['ins-plazos-de-eleccion'],
  rayosx: ['rx-append-entries'],
  terminos: [
    'mandato',
    'eleccion-de-lider',
    'registro-replicado',
    'restriccion-de-eleccion',
    'consenso-conjunto',
    'arrendamiento',
    'secuenciador',
    'znodo',
    'efecto-manada',
  ],
  fuentes: [
    '16_pap_2014_ongaro_ousterhout_raft_consensus',
    '16_gui_2026_mit_65840_raft_lecture_notes',
    '16_gui_2026_mit_65840_raft2_lecture_notes',
    '16_pap_2006_burrows_chubby_lock_service_osdi',
    '16_pap_2010_hunt_konar_junqueira_reed_zookeeper_usenix_atc',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c41 = planificar({
  id: 'fallos-bizantinos',
  titulo: 'Generales traidores',
  pregunta:
    'Paxos y Raft suponen que una réplica o funciona o se calla: ¿qué pasa si una miente y cuenta una cosa distinta a cada una de las demás, cuántas réplicas hacen falta entonces y cuánto cuesta defenderse?',
  promesa:
    'Sabrás explicar por qué tres generales no bastan si uno es traidor, de dónde sale el límite de 3f + 1, ejecutar a mano los algoritmos con mensajes orales y firmados, seguir las tres fases de PBFT y su cambio de vista y decidir cuándo merece la pena tolerar fallos bizantinos.',
  bloques: ['S'],
  temas: [
    {
      id: 'que-es-un-fallo-bizantino',
      compromiso:
        'Qué es un fallo bizantino, un componente que da información contradictoria a distintas partes del sistema, y por qué incluye tanto las averías raras como los ataques.',
    },
    {
      id: 'consistencia-interactiva',
      compromiso:
        'El problema del comandante y sus tenientes con las condiciones IC1 e IC2: los leales obedecen la misma orden y, si el comandante es leal, obedecen la suya.',
    },
    {
      id: 'tres-generales-no-bastan',
      compromiso:
        'Los dos escenarios que un teniente leal no puede distinguir, uno con el otro teniente traidor y otro con el comandante traidor, y por qué eso impide resolver el problema con tres generales.',
    },
    {
      id: 'mas-de-dos-tercios',
      compromiso:
        'Cómo la reducción de los generales albaneses extiende el caso de tres a cualquier número y demuestra que con mensajes orales hacen falta al menos 3m + 1 generales para m traidores.',
    },
    {
      id: 'mensajes-orales',
      compromiso:
        'El algoritmo recursivo OM(m), sus supuestos sobre entrega, remitente y ausencia de mensajes, un recorrido a mano con cuatro generales y cuántos mensajes cuesta cuando crece m.',
    },
    {
      id: 'mensajes-firmados',
      compromiso:
        'El algoritmo SM(m) con firmas que no se pueden falsificar y por qué con ellas el problema tiene solución para cualquier número de traidores.',
    },
    {
      id: 'caminos-que-faltan',
      compromiso:
        'Qué ocurre cuando no todos los generales pueden hablar con todos y qué condiciones debe cumplir el grafo de comunicación para que los algoritmos sigan funcionando.',
    },
    {
      id: 'votar-no-basta',
      compromiso:
        'Por qué la votación por mayoría entre procesadores repetidos solo funciona si todos parten del mismo dato de entrada, y cómo un sensor averiado puede dar valores distintos a cada uno.',
    },
    {
      id: 'supuestos-en-un-sistema-real',
      compromiso:
        'Cómo se cumplen en una máquina real los supuestos del artículo de 1982: plazos máximos para entregar un mensaje, relojes sincronizados para notar su ausencia y firmas para saber quién lo mandó.',
    },
    {
      id: 'asincronia-y-un-tercio',
      compromiso:
        'El resultado para redes con retrasos impredecibles que recogen las notas de Kleppmann: con 3f + 1 generales se toleran como mucho f maliciosos, con ejemplos de cuatro y siete generales.',
    },
    {
      id: 'modelo-de-pbft',
      compromiso:
        'El modelo de PBFT: red asíncrona que pierde y reordena mensajes, réplicas que fallan de forma independiente gracias a la programación N-versión, mensajes autenticados y 3f + 1 réplicas.',
    },
    {
      id: 'seguro-sin-sincronia',
      compromiso:
        'Por qué PBFT nunca da un resultado incorrecto aunque la red sea asíncrona y solo necesita sincronía para seguir avanzando, y por qué eso no contradice FLP.',
    },
    {
      id: 'cliente-de-pbft',
      compromiso:
        'Cómo un cliente de PBFT envía su petición al primario y por qué espera f + 1 respuestas iguales de réplicas distintas antes de fiarse del resultado.',
    },
    {
      id: 'tres-fases-de-pbft',
      compromiso:
        'Las fases de preprepara, prepara y confirma de PBFT, qué demuestra cada certificado de 2f + 1 mensajes y por qué dos réplicas leales nunca ejecutan órdenes distintas en la misma posición.',
    },
    {
      id: 'puntos-de-control-de-pbft',
      compromiso:
        'Cómo PBFT descarta mensajes viejos con puntos de control estables que firman 2f + 1 réplicas y cómo las marcas de agua limitan los números de secuencia que acepta una réplica.',
    },
    {
      id: 'cambio-de-vista',
      compromiso:
        'Cómo las réplicas sustituyen a un primario que miente o no responde, qué llevan los mensajes de cambio de vista y nueva vista y cómo se conservan las peticiones ya preparadas.',
    },
    {
      id: 'optimizaciones-de-pbft',
      compromiso:
        'Las optimizaciones de PBFT: códigos de autenticación de mensajes, unas mil veces más rápidos de calcular que las firmas digitales, respuestas resumidas, ejecución tentativa y lecturas que no pasan por el acuerdo.',
    },
    {
      id: 'un-nfs-bizantino',
      compromiso:
        'BFS, el sistema de archivos NFS replicado con PBFT, y qué mide el banco de pruebas de Andrew cuando lo compara con un NFS normal sin replicar.',
    },
    {
      id: 'cuando-compensa',
      compromiso:
        'Dónde se usa hoy la tolerancia bizantina, como las cadenas de bloques con permisos, cuánto cuesta frente a Raft y por qué dentro de un centro de datos suele bastar con tolerar caídas.',
    },
  ],
  prerrequisitos: ['paxos'],
  dialogaCon: ['limites-de-lo-distribuido', 'raft', 'llamadas-remotas'],
  laminas: ['lam-dos-escenarios-indistinguibles'],
  instrumentos: ['ins-mensajes-orales', 'ins-cuatro-replicas-pbft'],
  terminos: [
    'fallo-bizantino',
    'consistencia-interactiva',
    'mensaje-firmado',
    'pbft',
    'cambio-de-vista',
    'codigo-de-autenticacion-de-mensajes',
    'programacion-n-version',
  ],
  fuentes: [
    '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem',
    '16_pap_1999_castro_liskov_practical_byzantine_fault_tolerance_osdi',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
    '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c42 = planificar({
  id: 'repartir-datos',
  titulo: 'Repartir los datos',
  pregunta:
    'Mi almacén de sesiones ya no cabe en una máquina y lo reparto con el resto de dividir el hash de cada clave entre N: ¿por qué al añadir un nodo se mueven casi todas las claves, cómo lo evita un anillo, cuántas copias guardo y dónde, y cómo se entera cada nodo de que otro ha caído?',
  promesa:
    'Sabrás elegir entre particionar por rango o por hash, explicar el hashing consistente y sus nodos virtuales, buscar una clave en Chord, configurar quórums de lectura y escritura como en Dynamo, reparar réplicas con árboles de Merkle y detectar caídas con SWIM sin saturar la red.',
  bloques: ['S'],
  temas: [
    {
      id: 'compartir-todo-disco-o-nada',
      compromiso:
        'Las arquitecturas de bases de datos distribuidas que comparten memoria, disco o nada, qué cuesta añadir capacidad en cada una y por qué se busca que cada transacción toque un solo nodo.',
    },
    {
      id: 'formas-de-particionar',
      compromiso:
        'Las formas de particionar una base de datos (una tabla por nodo, vertical y horizontal por hash, por rango o por predicado) y cómo se elige la clave de partición.',
    },
    {
      id: 'hash-modulo-n',
      compromiso:
        'Por qué repartir con el resto de dividir el hash entre el número de nodos obliga a mover casi todas las claves cuando ese número cambia, calculado para pasar de cuatro a cinco nodos.',
    },
    {
      id: 'puntos-calientes',
      compromiso:
        'El problema que motivó el hashing consistente en 1997: páginas web que de pronto reciben muchas más peticiones de las que aguanta un servidor y cachés que no ven todas la misma lista de máquinas.',
    },
    {
      id: 'el-anillo',
      compromiso:
        'Cómo funciona el hashing consistente al colocar máquinas y claves en el mismo círculo y asignar cada clave a la máquina más cercana, y qué significan las propiedades de equilibrio, monotonía, dispersión y carga.',
    },
    {
      id: 'nodos-virtuales',
      compromiso:
        'Por qué cada máquina ocupa varias posiciones del anillo, como las copias de Karger, los nodos virtuales de Chord y las fichas de Dynamo, y cómo eso reparte la carga cuando las máquinas son distintas.',
    },
    {
      id: 'chord',
      compromiso:
        'El servicio de búsqueda Chord, que solo sabe hacer una cosa, dar el nodo sucesor de una clave, y cómo se construye un almacén de datos encima.',
    },
    {
      id: 'tabla-de-dedos',
      compromiso:
        'La tabla de dedos de Chord con entradas a distancias que se doblan, y por qué con ella una búsqueda llega a su destino en un número de saltos que crece con el logaritmo del número de nodos.',
    },
    {
      id: 'entrar-y-salir-del-anillo',
      compromiso:
        'Cómo entra un nodo nuevo en Chord, cómo la estabilización periódica corrige sucesores y dedos y cómo las listas de sucesores sobreviven a caídas simultáneas.',
    },
    {
      id: 'rango-o-hash',
      compromiso:
        'Qué se gana al repartir por rangos de clave (recorrer en orden) y qué al repartir por hash (dispersar la carga), con los rangos calientes y las claves vecinas como casos que deciden.',
    },
    {
      id: 'replicas-en-el-anillo',
      compromiso:
        'Cómo coloca Dynamo las N copias de una clave en los nodos siguientes del anillo y por qué su lista de preferencia salta los nodos virtuales de una misma máquina física.',
    },
    {
      id: 'quorums',
      compromiso:
        'Los quórums de lectura y escritura con la condición R + W > N, la configuración (3,2,2) de Dynamo y cómo el cliente elige la respuesta más reciente con marcas de tiempo.',
    },
    {
      id: 'reparar-al-leer',
      compromiso:
        'Cómo, cuando una lectura recibe respuestas distintas de varias réplicas, el coordinador envía el valor nuevo a las atrasadas, y qué pasa con las claves que nadie lee.',
    },
    {
      id: 'quorum-relajado',
      compromiso:
        'El quórum relajado y la entrega diferida de Dynamo: si un nodo de la lista no responde, la escritura va a otro con una nota para devolvérsela al dueño cuando vuelva.',
    },
    {
      id: 'arboles-de-merkle',
      compromiso:
        'Cómo dos réplicas comparan millones de claves con un árbol de resúmenes y solo intercambian las ramas que difieren, y qué cuesta mantener ese árbol cuando cambian los rangos.',
    },
    {
      id: 'carga-en-dynamo',
      compromiso:
        'Las tres estrategias de reparto que probó Dynamo, de fichas aleatorias a particiones del mismo tamaño, y qué mejoró cada una en equilibrio de carga y en el tamaño de los metadatos.',
    },
    {
      id: 'pertenencia-por-rumores',
      compromiso:
        'Cómo propagan Dynamo y Riak el estado del anillo con un protocolo de rumores, cuántas rondas tarda una noticia en llegar a todos y por qué no hace falta un servidor central.',
    },
    {
      id: 'el-anillo-de-riak',
      compromiso:
        'Cómo Riak, inspirado en Dynamo, reparte claves con hashing consistente y comparte el estado del anillo por rumores, con procesos de Erlang/OTP detrás de cada nodo virtual.',
    },
    {
      id: 'swim-detectar',
      compromiso:
        'El detector de fallos de SWIM: cada periodo un miembro sondea a otro, si no responde pide a k miembros que lo sondeen por él, y la carga por miembro no crece con el tamaño del grupo.',
    },
    {
      id: 'swim-difundir-y-sospechar',
      compromiso:
        'Cómo SWIM propaga altas, bajas y caídas en los propios sondeos y respuestas, por qué sospecha de un miembro antes de declararlo caído y cómo la elección de objetivos por turno acota el tiempo de detección.',
    },
  ],
  prerrequisitos: ['tablas-hash', 'limites-de-lo-distribuido'],
  dialogaCon: ['crdt', 'raft', 'gfs-mapreduce-y-bigtable'],
  hitos: ['ms-1997-karger-consistent-hashing-chord-swim'],
  laboratorios: ['lab11'],
  laminas: ['lam-tabla-de-dedos'],
  instrumentos: ['ins-quorum-de-dynamo'],
  rayosx: ['rx-sondeo-de-swim'],
  terminos: [
    'particion-horizontal',
    'hashing-consistente',
    'nodo-virtual',
    'tabla-de-dedos',
    'lista-de-preferencia',
    'quorum',
    'quorum-relajado',
    'arbol-de-merkle',
    'protocolo-de-rumores',
    'sondeo-indirecto',
  ],
  fuentes: [
    '16_pap_1997_karger_consistent_hashing_random_trees_stoc',
    '16_pap_2001_stoica_morris_karger_chord_sigcomm',
    '16_pap_2002_das_gupta_motivala_swim_group_membership_dsn',
    '16_pap_2007_decandia_dynamo_amazon_sosp',
    '16_gui_2024_cmu_15445_22_distributed',
    '16_lib_2011_aosa_v1_riak',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c43 = planificar({
  id: 'crdt',
  titulo: 'Escribir sin coordinarse: Dynamo y CRDT',
  pregunta:
    'Mi aplicación de notas tiene que dejar escribir en el móvil sin conexión y en el portátil a la vez: ¿cómo se juntan después los cambios sin perder ninguno, por qué el carrito de Amazon resucitaba artículos borrados y qué tipos de datos convergen solos?',
  promesa:
    'Sabrás detectar versiones concurrentes con relojes vectoriales, explicar por qué fusionar a mano falla, demostrar que un tipo converge comprobando que su fusión es conmutativa, asociativa e idempotente, elegir entre contadores, registros, conjuntos y secuencias según lo que deben conservar, medir lo que cuestan en memoria y reconocer las invariantes que exigen coordinarse.',
  bloques: ['S'],
  temas: [
    {
      id: 'siempre-escribible',
      compromiso:
        'Por qué Dynamo se diseñó para aceptar siempre escrituras, con el carrito de Amazon como ejemplo y el percentil 99,9 de latencia como objetivo, y qué cede a cambio.',
    },
    {
      id: 'versiones-con-relojes-vectoriales',
      compromiso:
        'Cómo Dynamo guarda con cada versión un reloj vectorial de pares nodo y contador, cómo decide si una versión sustituye a otra y cuándo devuelve varias al cliente.',
    },
    {
      id: 'fusion-sintactica-y-semantica',
      compromiso:
        'La diferencia entre la fusión que hace el almacén cuando una versión desciende de otra y la que tiene que hacer la aplicación cuando son concurrentes.',
    },
    {
      id: 'el-carrito-que-resucita',
      compromiso:
        'Por qué al fusionar carritos como la unión de sus artículos nunca se pierde una compra añadida pero un artículo borrado puede volver, recorrido con tres versiones y sus relojes.',
    },
    {
      id: 'truncar-el-reloj',
      compromiso:
        'Por qué los relojes vectoriales de Dynamo pueden crecer sin límite, cómo los poda al pasar de diez pares y qué errores de orden puede provocar esa poda.',
    },
    {
      id: 'cuantas-versiones-hay',
      compromiso:
        'Lo que midió Amazon durante 24 horas: casi todas las lecturas del carrito vieron una sola versión, y qué dice eso sobre cuánto cuesta en la práctica la fusión.',
    },
    {
      id: 'gana-el-ultimo',
      compromiso:
        'Por qué resolver conflictos con la marca de tiempo más alta descarta escrituras concurrentes sin avisar y cuándo esa pérdida es aceptable.',
    },
    {
      id: 'eventual-y-eventual-fuerte',
      compromiso:
        'La definición de consistencia eventual de Vogels, por qué es tan débil y qué añade la consistencia eventual fuerte: dos réplicas que han recibido las mismas actualizaciones están en el mismo estado.',
    },
    {
      id: 'replicacion-optimista',
      compromiso:
        'La replicación optimista, en la que cada réplica ejecuta sin sincronizarse y reconcilia después, y por qué Shapiro y sus coautores consideran frágiles las reconciliaciones hechas a mano.',
    },
    {
      id: 'dos-estilos-de-crdt',
      compromiso:
        'Los CRDT basados en estado, que envían su estado entero y lo fusionan, y los basados en operaciones, que envían operaciones que conmutan, con lo que pide cada uno a la red.',
    },
    {
      id: 'semirreticulos',
      compromiso:
        'Por qué un estado que solo crece en un semirretículo y una fusión que calcula la mínima cota superior convergen aunque los mensajes se pierdan, se repitan o lleguen desordenados.',
    },
    {
      id: 'contadores-replicados',
      compromiso:
        'El contador que solo crece, con un entero por réplica, y el que suma y resta con dos de esos vectores, y por qué un único entero compartido no sirve.',
    },
    {
      id: 'registros-replicados',
      compromiso:
        'El registro en el que gana la última escritura y el que conserva todos los valores concurrentes, como hacía Dynamo, y qué ve el lector de cada uno.',
    },
    {
      id: 'conjuntos-replicados',
      compromiso:
        'Los conjuntos que solo crecen, los de dos fases con lápidas en los que lo borrado no puede volver y el OR-Set con etiquetas únicas en el que gana la alta concurrente.',
    },
    {
      id: 'grafos-y-secuencias',
      compromiso:
        'Cómo se replican grafos sin romper sus invariantes y secuencias para editar texto entre varios, como RGA y Treedoc, con identificadores que mantienen el orden.',
    },
    {
      id: 'edicion-colaborativa',
      compromiso:
        'Cómo editan varias personas el mismo documento, con transformación de operaciones en servidores como los de Google Docs o con CRDT sin servidor central, y qué conflictos resuelve cada técnica.',
    },
    {
      id: 'recoger-la-basura',
      compromiso:
        'Por qué lápidas, etiquetas y relojes crecen sin parar y por qué borrarlos exige una forma débil de sincronización que puede hacerse fuera del camino crítico.',
    },
    {
      id: 'el-carrito-con-crdt',
      compromiso:
        'El carrito de una librería en línea rehecho con un OR-Set de operaciones, como en el ejemplo de Shapiro, y qué anomalías de Dynamo desaparecen.',
    },
    {
      id: 'invariantes-que-no-caben',
      compromiso:
        'Por qué un CRDT solo garantiza invariantes que cada réplica puede comprobar sola, como explica Brewer, y por qué un saldo que nunca baja de cero necesita coordinarse.',
    },
    {
      id: 'teorema-calm',
      compromiso:
        'El teorema CALM, que relaciona no necesitar coordinación con que el programa sea monótono, y su relación con MapReduce y SQL, donde no se dice en qué orden llegan los datos.',
    },
    {
      id: 'coste-en-memoria-de-un-crdt',
      compromiso:
        'Cuántos bytes ocupa cada tipo replicado con 3, 30 y 300 réplicas y con miles de altas y bajas, y cuándo ese coste decide el diseño.',
    },
  ],
  prerrequisitos: ['relojes-logicos', 'repartir-datos'],
  dialogaCon: [
    'limites-de-lo-distribuido',
    'patrones-de-la-nube',
    'gfs-mapreduce-y-bigtable',
    'patrones-funcionales',
  ],
  hitos: ['ms-2007-cap-dynamo-crdts-distributed-data'],
  laminas: ['lam-carrito-que-resucita'],
  instrumentos: ['ins-replicas-que-convergen'],
  rayosx: ['rx-or-set-en-memoria'],
  terminos: [
    'crdt',
    'replicacion-optimista',
    'reconciliacion-semantica',
    'consistencia-eventual-fuerte',
    'semirreticulo',
    'conjunto-con-etiquetas',
    'registro-de-varios-valores',
    'transformacion-de-operaciones',
    'teorema-calm',
  ],
  fuentes: [
    '16_pap_2007_decandia_dynamo_amazon_sosp',
    '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
    '16_pap_2012_brewer_cap_twelve_years_later',
    '16_lib_2013_takada_distributed_systems_for_fun_and_profit',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c44 = planificar({
  id: 'transacciones-distribuidas',
  titulo: 'Transacciones entre máquinas',
  pregunta:
    'Una transferencia mueve dinero entre dos cuentas que viven en servidores de continentes distintos: ¿cómo se consigue que se confirme en los dos o en ninguno, qué pasa si cae quien coordina y cómo ordenan Spanner, CockroachDB y FoundationDB millones de transacciones sin un reloj común?',
  promesa:
    'Sabrás seguir la confirmación en dos fases mensaje a mensaje y señalar dónde se bloquea, explicar cómo Paxos Commit la hace tolerante a fallos, calcular la espera de confirmación de Spanner, distinguir lo que garantizan Spanner y CockroachDB con sus relojes y describir cómo FoundationDB reparte el trabajo y se prueba con un simulador determinista.',
  bloques: ['S'],
  temas: [
    {
      id: 'transaccion-en-varios-nodos',
      compromiso:
        'Qué cambia cuando una transacción toca datos de varios nodos: el coordinador, los participantes y por qué conviene repartir los datos para que la mayoría toque un solo nodo.',
    },
    {
      id: 'primario-o-varios-primarios',
      compromiso:
        'Las configuraciones con un primario por objeto o con varios, la propagación síncrona o asíncrona de los cambios, la ejecución activa o pasiva y el umbral de K-seguridad para seguir en marcha.',
    },
    {
      id: 'confirmacion-atomica',
      compromiso:
        'El problema de la confirmación atómica, en el que todos los gestores de recursos deben acabar confirmando o abortando la misma transacción, y las propiedades de estabilidad y consistencia de esa decisión.',
    },
    {
      id: 'dos-fases',
      compromiso:
        'La confirmación en dos fases paso a paso, con la petición de preparar, los votos, la decisión y lo que cada nodo escribe en disco antes de responder, y cuántos mensajes cuesta.',
    },
    {
      id: 'donde-se-bloquea',
      compromiso:
        'Por qué la confirmación en dos fases se queda bloqueada si el coordinador cae después de que todos voten que sí, con los cerrojos retenidos y sin nadie que pueda decidir.',
    },
    {
      id: 'optimizaciones-de-dos-fases',
      compromiso:
        'Las optimizaciones de votar al preparar junto con la última consulta y de avisar al cliente antes de terminar la segunda fase, y qué riesgo añade cada una.',
    },
    {
      id: 'tres-fases-y-otros-arreglos',
      compromiso:
        'Los intentos de evitar el bloqueo eligiendo otro coordinador, como la confirmación en tres fases, y por qué Gray y Lamport no conocían ninguno con una condición de corrección clara.',
    },
    {
      id: 'paxos-commit',
      compromiso:
        'El algoritmo Paxos Commit, que ejecuta una instancia de Paxos por cada participante para su voto, usa 2F + 1 coordinadores y sigue avanzando con F + 1 de ellos vivos.',
    },
    {
      id: 'coste-de-paxos-commit',
      compromiso:
        'Lo que cuesta Paxos Commit frente a la confirmación en dos fases en escrituras a disco, retardos de mensajes y número de mensajes, y por qué dos fases es el caso de F igual a cero.',
    },
    {
      id: 'spanner-por-dentro',
      compromiso:
        'La organización de Spanner en zonas, servidores y tabletas, un grupo de Paxos por tableta y los directorios que agrupan claves para moverlas juntas entre centros de datos.',
    },
    {
      id: 'dos-fases-sobre-paxos',
      compromiso:
        'Cómo Spanner ejecuta la confirmación en dos fases entre grupos de Paxos, de modo que el coordinador y cada participante están replicados y su caída ya no bloquea la transacción.',
    },
    {
      id: 'truetime',
      compromiso:
        'La interfaz TrueTime, que devuelve un intervalo con el momento más temprano y el más tardío posibles, los receptores GPS y relojes atómicos que la sostienen y la incertidumbre en diente de sierra entre 1 y 7 milisegundos.',
    },
    {
      id: 'espera-de-confirmacion',
      compromiso:
        'Por qué Spanner espera antes de hacer visible una confirmación hasta que su marca de tiempo queda en el pasado para todos y cómo eso da consistencia externa.',
    },
    {
      id: 'lecturas-sin-cerrojos',
      compromiso:
        'Cómo Spanner sirve transacciones de solo lectura y lecturas de instantánea en una marca de tiempo sin tomar cerrojos, desde la réplica más cercana y con datos frescos.',
    },
    {
      id: 'por-que-hizo-falta-spanner',
      compromiso:
        'La base de datos de anuncios F1, que antes estaba repartida a mano entre muchas bases de datos, y qué necesitaba: transacciones entre fragmentos, réplicas en varios centros y repartos automáticos.',
    },
    {
      id: 'cockroachdb-por-capas',
      compromiso:
        'Las capas de CockroachDB, de SQL a un almacén clave-valor transaccional repartido en rangos que se replican con Raft y se guardan en un motor de almacenamiento local.',
    },
    {
      id: 'arrendatarios-y-replicas',
      compromiso:
        'Cómo CockroachDB elige qué réplica de cada rango sirve las lecturas mediante arrendamientos, cómo cambia los miembros de cada grupo y dónde coloca las copias según la geografía.',
    },
    {
      id: 'confirmacion-en-paralelo',
      compromiso:
        'Las escrituras en tubería, que responden sin esperar a la replicación, y la confirmación en paralelo con un registro de transacción en estado provisional, verificada con TLA+.',
    },
    {
      id: 'relojes-hibridos',
      compromiso:
        'Los relojes híbridos de CockroachDB, que combinan reloj físico y contador lógico, el intervalo de incertidumbre de cada transacción, su desfase máximo de 500 milisegundos por defecto y los reinicios que provoca.',
    },
    {
      id: 'lo-que-promete-cockroachdb',
      compromiso:
        'Qué garantiza CockroachDB, serializabilidad y linealizabilidad por clave, y por qué no garantiza la serializabilidad estricta que Spanner sí da gracias a sus relojes.',
    },
    {
      id: 'foundationdb-desagregada',
      compromiso:
        'La arquitectura desagregada de FoundationDB con secuenciador, proxies, resolutores, servidores de registro y de almacenamiento en procesos separados que crecen cada uno por su lado.',
    },
    {
      id: 'confirmar-en-foundationdb',
      compromiso:
        'Cómo confirma FoundationDB una transacción con una versión de lectura, la comprobación optimista de conflictos en los resolutores y el registro replicado, y cómo se recupera en menos de cinco segundos.',
    },
    {
      id: 'simulacion-de-foundationdb',
      compromiso:
        'El simulador determinista de FoundationDB, que ejecuta todos los servidores en un proceso con red, disco, tiempo y azar simulados, inyecta fallos y fuerza comportamientos raros para que cada error se pueda repetir.',
    },
    {
      id: 'elegir-protocolo',
      compromiso:
        'Cuándo basta la confirmación en dos fases dentro de un centro de datos, cuándo hace falta consenso entre regiones y cuántos milisegundos cuesta cada escritura en cada caso.',
    },
  ],
  prerrequisitos: ['transacciones', 'raft'],
  dialogaCon: [
    'relojes-logicos',
    'registro-y-recuperacion',
    'paxos',
    'limites-de-lo-distribuido',
    'almacenes-de-hiperescala',
  ],
  hitos: ['ms-2017-spanner-aurora-cockroach-fdb-sre'],
  laminas: ['lam-espera-de-commit'],
  instrumentos: ['ins-coordinador-que-cae', 'ins-reinicios-por-incertidumbre'],
  terminos: [
    'confirmacion-en-dos-fases',
    'confirmacion-atomica',
    'paxos-commit',
    'truetime',
    'espera-de-confirmacion',
    'consistencia-externa',
    'reloj-hibrido-logico',
    'intervalo-de-incertidumbre',
    'arquitectura-desagregada',
  ],
  fuentes: [
    '16_pap_2004_gray_lamport_consensus_on_transaction_commit_paxos_commit',
    '16_gui_2024_cmu_15445_23_distributedoltp',
    '16_pap_2012_corbett_dean_spanner_google_osdi',
    '16_gui_2026_mit_65840_spanner_lecture_notes',
    '16_pap_2020_taft_cockroachdb_geo_distributed_sql_sigmod',
    '16_pap_2021_zhou_foundationdb_unbundled_kv_store_sigmod',
  ],
  lecturas: ['16_com_2017_kleppmann_designing_data_intensive_applications'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c45 = planificar({
  id: 'gfs-mapreduce-y-bigtable',
  titulo: 'Hiperescala I: GFS, MapReduce y Bigtable',
  pregunta:
    'Tengo que guardar y procesar varios petabytes de páginas web en miles de máquinas baratas, de las que alguna falla cada día: ¿cómo se reparte un archivo enorme, cómo se ejecuta un cálculo sin que una máquina lenta lo retrase todo y cómo se guarda una tabla de miles de millones de filas?',
  promesa:
    'Sabrás seguir una escritura en GFS por su camino de control y su camino de datos, explicar qué garantiza su modelo de consistencia, ejecutar un MapReduce con fallos y rezagados, diseñar la clave de fila de una tabla en Bigtable y reconocer estas ideas en HDFS, en las consultas analíticas repartidas y en las tuberías de datos.',
  bloques: ['S'],
  temas: [
    {
      id: 'fallos-como-norma',
      compromiso:
        'Las suposiciones de diseño de GFS: miles de máquinas baratas en las que los fallos son la norma, archivos de varios gigabytes, escrituras que casi siempre añaden al final y más interés en el caudal que en la latencia.',
    },
    {
      id: 'un-maestro-y-muchos-servidores',
      compromiso:
        'La arquitectura de GFS con un único maestro que guarda los metadatos y muchos servidores de trozos, y por qué los datos van del cliente a los servidores sin pasar por el maestro.',
    },
    {
      id: 'trozos-de-64-mb',
      compromiso:
        'Por qué GFS divide los archivos en trozos de 64 MB, qué ahorra en consultas al maestro y en metadatos y qué problema crea con archivos pequeños muy leídos.',
    },
    {
      id: 'metadatos-en-memoria',
      compromiso:
        'Cómo el maestro de GFS guarda todos los metadatos en memoria con menos de 64 bytes por trozo, por qué no guarda dónde está cada réplica y cómo lo protege un registro de operaciones con puntos de control.',
    },
    {
      id: 'modelo-de-consistencia-de-gfs',
      compromiso:
        'Las regiones consistentes y definidas de GFS tras escrituras y añadidos concurrentes o fallidos, y lo que tienen que hacer las aplicaciones para vivir con ellas.',
    },
    {
      id: 'arrendamientos-y-orden',
      compromiso:
        'Cómo el maestro da un arrendamiento a una réplica primaria que decide el orden de las escrituras y cómo los datos viajan en cadena de servidor en servidor para usar todo el ancho de banda de cada enlace de red.',
    },
    {
      id: 'anadir-registros',
      compromiso:
        'La operación de añadir un registro de GFS, que lo escribe al menos una vez en un desplazamiento que elige el sistema, y cómo los lectores descartan relleno y duplicados.',
    },
    {
      id: 'instantaneas-en-gfs',
      compromiso:
        'Cómo GFS copia un archivo o un directorio casi al instante con copia en escritura, revocando arrendamientos y duplicando trozos solo cuando alguien los modifica.',
    },
    {
      id: 'colocar-y-replicar-trozos',
      compromiso:
        'Dónde coloca GFS las réplicas para sobrevivir a la caída de un rack, cuándo vuelve a replicar y reequilibra, por qué borra archivos con retraso y cómo detecta réplicas viejas con números de versión.',
    },
    {
      id: 'integridad-de-los-trozos',
      compromiso:
        'Cómo cada servidor de trozos detecta datos corruptos con sumas de comprobación por bloque de 64 KB antes de devolverlos, y qué cuesta en lecturas y en añadidos.',
    },
    {
      id: 'hdfs',
      compromiso:
        'El sistema de archivos HDFS de Hadoop, con su NameNode, sus DataNodes, la imagen y el diario del espacio de nombres, la colocación de bloques y las cifras de los clústeres de Yahoo!.',
    },
    {
      id: 'modelo-map-reduce',
      compromiso:
        'El modelo de programación MapReduce con una función map que emite pares clave-valor y una función reduce que los combina por clave, sus tipos y ejemplos como contar palabras o invertir el grafo de enlaces entre páginas web.',
    },
    {
      id: 'ejecutar-un-map-reduce',
      compromiso:
        'Cómo se ejecuta un trabajo MapReduce: el maestro reparte M tareas map y R tareas reduce, los resultados intermedios se reparten con un hash y se ordenan por clave antes de reducir.',
    },
    {
      id: 'tolerar-fallos-en-map-reduce',
      compromiso:
        'Cómo MapReduce sobrevive a la caída de máquinas volviendo a ejecutar sus tareas, por qué eso exige funciones deterministas y el caso de 80 máquinas que dejaron de responder a la vez.',
    },
    {
      id: 'localidad-de-los-datos',
      compromiso:
        'Por qué el maestro de MapReduce intenta ejecutar cada tarea map en una máquina que ya tiene una réplica de su trozo de GFS, y cuánta red ahorra.',
    },
    {
      id: 'tareas-de-respaldo',
      compromiso:
        'Los rezagados que retrasan un trabajo entero, como una máquina con un disco que falla, y las tareas de respaldo que lanzan copias al final: en la ordenación del artículo, sin ellas el trabajo tarda un 44 % más (1283 s frente a 891 s).',
    },
    {
      id: 'refinamientos-de-map-reduce',
      compromiso:
        'Los refinamientos de MapReduce: funciones de partición propias, el combinador que agrega antes de enviar por la red, saltar registros que provocan fallos y contadores globales.',
    },
    {
      id: 'mapa-ordenado-y-disperso',
      compromiso:
        'El modelo de datos de Bigtable, un mapa ordenado por fila, columna y marca de tiempo, con familias de columnas, atomicidad por fila y la Webtable con URL invertidas como ejemplo.',
    },
    {
      id: 'tabletas',
      compromiso:
        'Cómo Bigtable reparte una tabla en tabletas por rangos de filas, las localiza con una jerarquía de tres niveles parecida a un B+-Tree y usa Chubby para saber qué servidores están vivos.',
    },
    {
      id: 'grupos-de-localidad',
      compromiso:
        'Cómo Bigtable separa en SSTables distintas las familias de columnas que no se leen juntas, y qué ganan las lecturas con la compresión y la caché de cada grupo.',
    },
    {
      id: 'lecciones-de-bigtable',
      compromiso:
        'Las lecciones de Bigtable: fallos que no son caídas limpias, como relojes muy desfasados o particiones asimétricas, y por qué casi todas las aplicaciones solo necesitaban transacciones de una fila.',
    },
    {
      id: 'consultas-analiticas-repartidas',
      compromiso:
        'Cómo se ejecutan consultas analíticas en varios nodos: esquemas en estrella y en copo de nieve, llevar la consulta a los datos o los datos a la consulta y los cuatro casos de unión, de la tabla replicada a redistribuir las dos.',
    },
    {
      id: 'tuberias-periodicas',
      compromiso:
        'Los problemas de las tuberías de datos periódicas que describe el libro de SRE (trabajo mal repartido, miles de trabajadores que arrancan a la vez y cargas que se solapan en patrón de moiré) y qué hace Workflow para evitarlos.',
    },
    {
      id: 'del-lote-al-flujo',
      compromiso:
        'Cómo un registro de mensajes como Kafka convierte el procesamiento por lotes en un flujo continuo y qué conserva de las ideas de GFS y MapReduce.',
    },
  ],
  prerrequisitos: ['sistemas-de-archivos', 'repartir-datos'],
  dialogaCon: [
    'arboles-lsm',
    'raft',
    'colas-y-contrapresion',
    'patrones-paralelos',
    'crdt',
    'almacenes-de-hiperescala',
  ],
  hitos: ['ms-2006-gfs-mapreduce-bigtable-kafka'],
  laminas: ['lam-escritura-en-gfs'],
  instrumentos: ['ins-map-reduce-con-rezagados'],
  rayosx: ['rx-fila-de-bigtable'],
  terminos: [
    'trozo-de-gfs',
    'registro-de-operaciones',
    'anadido-atomico',
    'region-definida',
    'map-reduce',
    'tarea-de-respaldo',
    'combinador',
    'tableta',
    'grupo-de-localidad',
    'union-por-difusion',
    'esquema-en-estrella',
  ],
  fuentes: [
    '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp',
    '16_pap_2004_dean_ghemawat_mapreduce_osdi',
    '16_pap_2006_chang_dean_ghemawat_bigtable_osdi',
    '16_lib_2011_aosa_v1_hdfs',
    '16_gui_2024_cmu_15445_24_distributedolap',
    '16_lib_2016_google_sre_25_data_processing_pipelines',
    '16_pap_2011_kreps_narkhede_rao_kafka_distributed_log',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c46 = planificar({
  id: 'almacenes-de-hiperescala',
  titulo: 'Hiperescala II: cachés, fotos, grafos, series y registros',
  pregunta:
    'Una red social guarda cientos de miles de millones de fotos, responde mil millones de lecturas por segundo y vigila millones de series temporales: ¿por qué no le sirve un sistema de archivos ni una base de datos genérica, y qué se gana al diseñar cada almacén mirando los bytes de lo que guarda?',
  promesa:
    'Sabrás decidir dónde poner una caché y qué pasa cuando se enfría, explicar cómo Memcache evita escrituras viejas y estampidas, leer el formato de una aguja de Haystack, comprimir una serie temporal como Gorilla, describir el modelo de objetos y asociaciones de TAO y explicar por qué Aurora solo envía el registro de rehacer por la red.',
  bloques: ['S'],
  temas: [
    {
      id: 'cache-al-lado',
      compromiso:
        'La caché que se rellena bajo demanda y vive al lado de la base de datos: leer de la caché, ir a la base si falla y guardar el resultado, y borrar la entrada al escribir.',
    },
    {
      id: 'enganchado-a-la-cache',
      compromiso:
        'Lo que AWS llama un servicio enganchado a su caché: dos modos de funcionar según haya acierto o fallo, y la avalancha que llega a la base de datos cuando la caché se enfría o se cae.',
    },
    {
      id: 'donde-vive-la-cache',
      compromiso:
        'Las cachés locales en cada proceso y las externas compartidas, las que se interponen en el camino de la petición y las que consulta el propio servicio, y qué problemas trae cada una.',
    },
    {
      id: 'caducar-y-expulsar',
      compromiso:
        'Cómo se eligen el tiempo de caducidad de cada entrada, la política de expulsión (casi siempre LRU) y el tamaño de una caché a partir del volumen y la distribución de las peticiones.',
    },
    {
      id: 'memcache-en-un-cluster',
      compromiso:
        'Cómo Facebook usa memcached en un clúster: lecturas por UDP, escrituras por TCP a través del proxy mcrouter y una ventana deslizante para que las respuestas no saturen al cliente.',
    },
    {
      id: 'arrendamientos-de-memcache',
      compromiso:
        'Los arrendamientos de Memcache, que impiden guardar en la caché un valor viejo después de un borrado y frenan las estampidas sobre una clave caliente, con su efecto medido en consultas por segundo.',
    },
    {
      id: 'grupo-de-reserva',
      compromiso:
        'El grupo Gutter, alrededor del 1 % de los servidores de Memcache, que recibe las peticiones de un servidor caído con entradas de vida corta para que la base de datos no reciba la avalancha.',
    },
    {
      id: 'invalidar-desde-el-registro',
      compromiso:
        'Cómo los procesos mcsqueal leen el registro de confirmaciones de MySQL y envían los borrados a la caché en lotes, y por qué eso es más fiable que borrar desde el servidor web.',
    },
    {
      id: 'memcache-entre-regiones',
      compromiso:
        'Cómo Memcache funciona con réplicas de la base de datos en varias regiones, qué son los marcadores remotos que evitan leer datos viejos y cómo se calienta un clúster nuevo.',
    },
    {
      id: 'objetos-y-asociaciones',
      compromiso:
        'El modelo de datos de TAO con objetos y asociaciones tipadas entre ellos, su interfaz de consultas y por qué una caché al lado no sirve para mantener listas de asociaciones.',
    },
    {
      id: 'tao-por-niveles',
      compromiso:
        'La organización de TAO en niveles de cachés seguidoras y líderes delante de MySQL repartido, cómo pasan las escrituras por el líder y qué consistencia ve cada cliente.',
    },
    {
      id: 'el-problema-de-los-metadatos',
      compromiso:
        'Por qué servir fotos desde NFS costaba varias operaciones de disco por foto, casi todas para leer directorios e inodos, y qué parte del tráfico llega de las fotos antiguas que no están en la red de distribución.',
    },
    {
      id: 'agujas-de-haystack',
      compromiso:
        'Cómo Haystack guarda millones de fotos en un archivo enorme por volumen, el formato de cada aguja con cabecera, cookie, claves, banderas, tamaño, datos y suma de comprobación, y el índice en memoria de unos 10 bytes por foto.',
    },
    {
      id: 'directorio-y-cache-de-haystack',
      compromiso:
        'Cómo el directorio de Haystack traduce volúmenes lógicos a máquinas físicas, cómo su caché interna absorbe las fotos recién subidas y cómo una lectura cuesta una sola operación de disco.',
    },
    {
      id: 'borrar-y-compactar-volumenes',
      compromiso:
        'Cómo Haystack borra marcando la aguja y cómo la compactación copia solo las agujas vivas a un volumen nuevo para recuperar el espacio.',
    },
    {
      id: 'gorilla',
      compromiso:
        'Gorilla, la base de datos de series temporales en memoria que guarda las últimas 26 horas delante de HBase para el sistema de monitorización de Facebook, y cuánto bajó la latencia de las consultas.',
    },
    {
      id: 'comprimir-series',
      compromiso:
        'La compresión de Gorilla bit a bit: diferencias de diferencias para las marcas de tiempo y XOR con el valor anterior para los números de coma flotante, hasta 1,37 bytes por punto de media.',
    },
    {
      id: 'perder-lo-viejo-antes',
      compromiso:
        'Las decisiones de tolerancia a fallos de Gorilla, que escribe en dos regiones y prefiere perder datos antiguos antes que dejar de tener los recientes, porque los históricos ya están en HBase.',
    },
    {
      id: 'el-registro-es-la-base',
      compromiso:
        'Por qué una base de datos replicada a la manera clásica escribe los mismos datos muchas veces por la red y cómo Aurora envía solo los registros de rehacer y deja que el almacenamiento reconstruya las páginas.',
    },
    {
      id: 'seis-copias-en-tres-zonas',
      compromiso:
        'El quórum de Aurora con seis copias en tres zonas, escritura con cuatro y lectura con tres, qué combinaciones de fallos aguanta y por qué los segmentos de 10 GB se reparan en segundos.',
    },
    {
      id: 'el-registro-avanza',
      compromiso:
        'Cómo Aurora confirma sin confirmación en dos fases, siguiendo hasta dónde está completo el registro en el almacenamiento y truncando lo que sobra al recuperarse.',
    },
    {
      id: 'bytes-por-objeto',
      compromiso:
        'Una comparación de lo que cuesta en memoria cada objeto en estos almacenes (una foto en Haystack, un punto en Gorilla, una entrada de caché, una asociación) y cómo esa cifra decidió cada diseño.',
    },
  ],
  prerrequisitos: ['repartir-datos', 'registro-y-recuperacion'],
  dialogaCon: [
    'raft',
    'transacciones-distribuidas',
    'gfs-mapreduce-y-bigtable',
    'fiabilidad',
    'serializacion',
  ],
  hitos: ['ms-2010-zookeeper-dapper-haystack-memcache'],
  laminas: ['lam-aguja-de-haystack'],
  instrumentos: ['ins-arrendamientos-de-memcache'],
  rayosx: ['rx-punto-de-gorilla'],
  terminos: [
    'cache-al-lado',
    'caducidad-por-tiempo',
    'aguja',
    'grupo-de-reserva',
    'marcador-remoto',
    'asociacion-tipada',
    'compresion-xor',
    'delta-de-deltas',
    'registro-de-rehacer',
  ],
  fuentes: [
    '16_gui_2019_aws_builders_library_caching_challenges_strategies',
    '16_pap_2013_nishtala_scaling_memcache_at_facebook_nsdi',
    '16_pap_2013_bronson_tao_facebook_social_graph_usenix_atc',
    '16_pap_2010_beaver_haystack_facebook_photo_storage_osdi',
    '16_pap_2015_pelkonen_gorilla_time_series_database_vldb',
    '16_pap_2017_verbitski_amazon_aurora_cloud_native_rdbms_sigmod',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c47 = planificar({
  id: 'patrones-de-la-nube',
  titulo: 'Patrones de la nube',
  pregunta:
    'Reservar un viaje toca el servicio de vuelos, el de hoteles y el de pagos, cada uno con su base de datos: ¿cómo deshago la reserva del vuelo si el pago falla, cómo publico un evento sin perderlo si la base de datos confirma y el mensaje no sale, y cuándo me complican la vida estos patrones más de lo que me ayudan?',
  promesa:
    'Sabrás partir una transacción larga en una saga con sus compensaciones, elegir entre coreografía y orquestación, señalar el pivote de una saga y sus anomalías, publicar eventos con una bandeja de salida, reconstruir un estado a partir de sus eventos, separar lectura y escritura con CQRS, sustituir un sistema viejo pieza a pieza y medir lo que cuesta cada patrón en bytes y en saltos.',
  bloques: ['P', 'S'],
  temas: [
    {
      id: 'transacciones-largas',
      compromiso:
        'Por qué una transacción que dura horas retiene cerrojos y bloquea a las cortas, y por qué la frecuencia de interbloqueos crece con la cuarta potencia de su tamaño según el análisis que citan Garcia-Molina y Salem.',
    },
    {
      id: 'la-saga-de-1987',
      compromiso:
        'La saga de Garcia-Molina y Salem: una transacción larga escrita como una secuencia de transacciones cortas que se pueden intercalar con otras, cada una con una transacción que compensa sus efectos.',
    },
    {
      id: 'compensar-no-es-deshacer',
      compromiso:
        'Por qué una compensación es una operación de negocio que anula el efecto de otra y no una vuelta atrás exacta, qué ven otras transacciones mientras tanto y por qué las compensaciones deben poder repetirse.',
    },
    {
      id: 'hacia-atras-o-hacia-delante',
      compromiso:
        'La recuperación hacia atrás, que compensa lo ya hecho, y hacia delante, que continúa la saga desde un punto de guardado, y qué necesita el sistema para cada una.',
    },
    {
      id: 'sagas-entre-servicios',
      compromiso:
        'Por qué cuando cada servicio tiene su propia base de datos no hay una transacción que los abarque y cómo la saga coordina los pasos con transacciones locales y mensajes.',
    },
    {
      id: 'coreografia-u-orquestacion',
      compromiso:
        'Las dos formas de coordinar una saga, con participantes que reaccionan a los eventos de los demás o con un orquestador que dice a cada uno qué hacer, y qué se gana y se pierde en cada una.',
    },
    {
      id: 'compensables-pivote-y-reintentables',
      compromiso:
        'Los tipos de paso de una saga: los compensables, el pivote que marca el punto de no retorno y los reintentables posteriores, que deben ser idempotentes para llegar siempre al final.',
    },
    {
      id: 'anomalias-de-las-sagas',
      compromiso:
        'Las anomalías que aparecen porque una saga no está aislada (actualizaciones perdidas, lecturas sucias y lecturas no repetibles) y las contramedidas: cerrojos semánticos, operaciones conmutativas, reordenar pasos y volver a leer.',
    },
    {
      id: 'escala-casi-infinita',
      compromiso:
        'El argumento de Helland de que a escala casi infinita los datos se reparten en entidades con una clave única que viven en una sola máquina, y por qué entonces no hay transacciones atómicas entre entidades.',
    },
    {
      id: 'mensajes-al-menos-una-vez',
      compromiso:
        'Por qué las aplicaciones que describe Helland reciben mensajes al menos una vez, cómo los vuelven idempotentes y qué estado guarda cada entidad sobre cada interlocutor en sus actividades.',
    },
    {
      id: 'operaciones-tentativas',
      compromiso:
        'Cómo dos entidades llegan a un acuerdo sin transacción común con operaciones tentativas que después se confirman o se cancelan, como una reserva que caduca.',
    },
    {
      id: 'bandeja-de-salida',
      compromiso:
        'El patrón de la bandeja de salida: guardar el cambio y el mensaje que hay que publicar en la misma transacción local, que otro proceso lo envíe después y que el consumidor tolere duplicados.',
    },
    {
      id: 'almacenar-eventos',
      compromiso:
        'El estado de una aplicación guardado como la secuencia de eventos que lo produjo, y lo que permite: reconstruirlo entero, consultar cómo era en cualquier momento y volver a aplicar eventos corregidos.',
    },
    {
      id: 'eventos-y-mundo-exterior',
      compromiso:
        'Los problemas de almacenar eventos con sistemas externos que no los guardan: actualizaciones que no se deben repetir al reconstruir, consultas a datos que han cambiado, eventos inversos y cambios de código.',
    },
    {
      id: 'eventos-en-produccion',
      compromiso:
        'Lo que piden los eventos en producción según la guía de Microsoft: versionar su formato, tomar instantáneas para no reconstruir desde el principio y mantener proyecciones para consultar.',
    },
    {
      id: 'cqrs',
      compromiso:
        'La separación entre el modelo con que se escribe y el modelo con que se lee, en un mismo almacén o en dos, y cómo se mantienen sincronizados los dos lados.',
    },
    {
      id: 'cqrs-con-eventos',
      compromiso:
        'Cómo se combinan CQRS y el almacenamiento de eventos, con modelos de lectura que son proyecciones del registro de eventos, y qué consistencia ve quien lee justo después de escribir.',
    },
    {
      id: 'higuera-estranguladora',
      compromiso:
        'La sustitución de un sistema viejo pieza a pieza detrás de una fachada que reparte las peticiones entre el código viejo y el nuevo, con la metáfora de la higuera que Fowler vio en Queensland.',
    },
    {
      id: 'lo-que-cuestan-los-patrones',
      compromiso:
        'Lo que cuesta cada patrón medido en bytes y saltos: el registro de eventos que crece, los datos copiados en cada proyección, las filas de la bandeja de salida y los viajes de red de una saga.',
    },
    {
      id: 'cuando-sobran',
      compromiso:
        'Cuándo estos patrones añaden más complejidad que la que quitan, con las advertencias de Fowler sobre CQRS y de Microsoft sobre cuándo no usar eventos ni la higuera estranguladora.',
    },
  ],
  prerrequisitos: ['transacciones', 'colas-y-contrapresion'],
  dialogaCon: [
    'arquitecturas-de-software',
    'llamadas-remotas',
    'registro-y-recuperacion',
    'transacciones-distribuidas',
    'crdt',
    'resiliencia-entre-servicios',
  ],
  hitos: ['ms-1987-sagas-long-lived-transactions'],
  laboratorios: ['lab11'],
  laminas: ['lam-saga-con-pivote'],
  instrumentos: ['ins-proyeccion-de-eventos'],
  rayosx: ['rx-fila-de-bandeja-de-salida'],
  terminos: [
    'saga',
    'transaccion-de-larga-duracion',
    'transaccion-compensatoria',
    'transaccion-pivote',
    'coreografia',
    'orquestacion',
    'bandeja-de-salida',
    'almacenar-eventos',
    'cqrs',
    'proyeccion-de-lectura',
    'higuera-estranguladora',
    'operacion-tentativa',
  ],
  fuentes: [
    '16_pap_1987_garcia_molina_salem_sagas_sigmod',
    '16_pap_2007_helland_life_beyond_distributed_transactions_cidr',
    '16_gui_2026_microsoft_cloud_pattern_saga',
    '16_gui_2026_microsoft_cloud_pattern_compensating_transaction',
    '16_gui_2026_microsoft_cloud_pattern_cqrs',
    '16_gui_2026_microsoft_cloud_pattern_event_sourcing',
    '16_gui_2005_fowler_event_sourcing',
    '16_gui_2011_fowler_cqrs',
    '16_gui_2004_fowler_strangler_fig_application',
    '16_gui_2026_microsoft_cloud_pattern_strangler_fig',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c48 = planificar({
  id: 'resiliencia-entre-servicios',
  titulo: 'Que un servicio caído no tumbe a los demás',
  pregunta:
    'Mi servicio llama a otros cinco y uno de ellos empieza a tardar: ¿por qué acaban cayendo todos, cuántas veces conviene reintentar una llamada y cuándo es mejor dejar de llamar y devolver un error en el acto?',
  promesa:
    'Sabrás explicar cómo se forma un fallo en cascada, elegir y propagar plazos, reintentar con espera exponencial, azar y presupuesto, montar un disyuntor y decir qué guarda en memoria, aislar recursos con mamparos y particiones barajadas, descartar peticiones por su criticidad y calcular cuánto multiplican la carga los reintentos de cada capa.',
  bloques: ['S'],
  temas: [
    {
      id: 'fallos-en-cascada',
      compromiso:
        'Qué es un fallo en cascada según el libro de SRE de Google, un fallo que crece por realimentación positiva, y el ejemplo de una réplica que cae por sobrecarga y deja su carga a las demás hasta tumbarlas todas.',
    },
    {
      id: 'agotar-recursos',
      compromiso:
        'Los recursos que se agotan antes de la caída (CPU, memoria, hilos y descriptores de archivo) y la cadena del frontal en Java cuyo recolector de basura se come la CPU, deja menos memoria para la caché y manda más peticiones al servidor de detrás.',
    },
    {
      id: 'colas-delante-de-los-hilos',
      compromiso:
        'Por qué una cola delante de un grupo de hilos guarda memoria y suma espera, con la cuenta del libro de SRE (una cola diez veces mayor que los hilos y 100 ms por petición dan 1,1 s) y la preferencia de Google por colas cortas que rechacen pronto.',
    },
    {
      id: 'plazos-y-su-propagacion',
      compromiso:
        'Cómo se elige el plazo de una llamada, por qué un servidor no debe trabajar en una petición cuyo plazo ya venció y cómo se propaga el plazo absoluto por todo el árbol de llamadas, con la cancelación de lo que ya no sirve.',
    },
    {
      id: 'latencia-bimodal',
      compromiso:
        'La cuenta del libro de SRE en la que un 5 % de peticiones que nunca terminan, con un plazo de 100 s, ocupan 5000 hilos y dejan al frontal atendiendo solo el 19,6 % de las peticiones.',
    },
    {
      id: 'elegir-el-tiempo-de-espera',
      compromiso:
        'Cómo elige Amazon el tiempo de espera de una llamada a partir de una tasa aceptable de esperas agotadas en falso, como el 0,1 %, y del percentil de latencia que le corresponde en el servicio llamado, y en qué casos falla ese método.',
    },
    {
      id: 'reintentos-que-se-multiplican',
      compromiso:
        'Por qué tres intentos en cada una de cinco capas multiplican por 243 la carga que llega a la base de datos del fondo, y en qué capa conviene reintentar para no tirar el trabajo ya hecho.',
    },
    {
      id: 'espera-exponencial-con-azar',
      compromiso:
        'La espera entre reintentos que crece de forma exponencial hasta un tope y el azar que se le suma para que los clientes que fallaron a la vez no vuelvan todos en el mismo instante.',
    },
    {
      id: 'presupuestos-de-reintentos',
      compromiso:
        'Los límites que pone Google a los reintentos (tres intentos por petición y un 10 % de reintentos por cliente), la cubeta de fichas con que Amazon los limita y la respuesta «sobrecargado, no reintentes» que corta la cadena.',
    },
    {
      id: 'que-se-puede-reintentar',
      compromiso:
        'Qué fallos merece la pena reintentar según la guía de Microsoft (los pasajeros, no los definitivos), por qué la operación tiene que ser idempotente y qué pasa con una transacción que se quedó a medias.',
    },
    {
      id: 'disyuntor',
      compromiso:
        'El disyuntor tal como lo cuenta Fowler: envuelve una llamada, cuenta los fallos y, pasado un umbral, falla en el acto sin llamar. Pasado un tiempo, el estado medio abierto deja pasar una llamada de prueba que lo cierra o lo vuelve a abrir.',
    },
    {
      id: 'disyuntor-en-memoria',
      compromiso:
        'Qué guarda un disyuntor. En el código de Fowler, un contador de fallos, un umbral, la hora del último fallo y dos plazos, y el estado se calcula en cada llamada. En la guía de Microsoft, un contador de fallos por ventana de tiempo y otro de éxitos. Y qué cambia cuando muchos hilos comparten el mismo disyuntor.',
    },
    {
      id: 'mamparos',
      compromiso:
        'El patrón del mamparo, con el nombre de los compartimentos estancos de un barco: repartir instancias o grupos de conexiones por consumidor o por servicio llamado para que el que falla no se lleve los recursos de los demás.',
    },
    {
      id: 'particiones-barajadas',
      compromiso:
        'Las particiones barajadas de Amazon: con ocho trabajadores y cada cliente en una pareja hay 28 parejas posibles y un cliente problemático afecta a muy pocos, y Route 53 reparte cada dominio entre cuatro de 2048 servidores de nombres virtuales.',
    },
    {
      id: 'limitar-por-cliente',
      compromiso:
        'Los límites por cliente de Google y la limitación como bucle de control de Microsoft: medir la saturación, rechazar a quien pasa de su cuota, apagar funciones secundarias, nivelar la carga con una cola y aplazar lo menos prioritario.',
    },
    {
      id: 'limitacion-adaptativa',
      compromiso:
        'La limitación adaptativa de Google: cada cliente cuenta sus peticiones y las aceptadas en los dos últimos minutos y empieza a rechazar él mismo cuando las peticiones pasan de K veces las aceptadas, con la probabilidad de rechazo que resulta.',
    },
    {
      id: 'criticidad',
      compromiso:
        'Las cuatro criticidades que Google pone a cada petición (CRITICAL_PLUS, CRITICAL, SHEDDABLE_PLUS y SHEDDABLE), cómo viajan con la petición a las llamadas que provoca y en qué orden se descartan.',
    },
    {
      id: 'descartar-y-degradar',
      compromiso:
        'Cómo descarta peticiones un servidor antes de llegar a su límite según la prioridad y el coste de cada una, cómo sirve respuestas peores pero más baratas y cuándo un componente debe fallar de forma segura o de forma abierta.',
    },
    {
      id: 'evitar-planes-alternativos',
      compromiso:
        'Por qué Amazon casi nunca usa planes alternativos, empezando por la comprobación de malloc en un solo programa: el código alternativo se ejecuta poco, se prueba poco y falla cuando más se necesita. Y lo que propone a cambio, como convertir el plan alternativo en conmutación a otra réplica.',
    },
    {
      id: 'arranque-en-frio',
      compromiso:
        'Por qué un servidor recién arrancado o con la caché vacía puede caer con la carga de siempre, y la regla de llamar solo hacia abajo en la pila para que los servidores de una misma capa no se bloqueen entre sí.',
    },
    {
      id: 'radio-de-explosion',
      compromiso:
        'Cómo se limita el alcance de un fallo o de un ataque separando funciones, lugares y momentos, como propone el libro de Google sobre sistemas seguros y fiables.',
    },
    {
      id: 'denegacion-de-servicio',
      compromiso:
        'Las defensas por capas contra una denegación de servicio (enrutadores de borde, balanceadores de red y de aplicación), el reparto del ataque con anycast y los ataques que uno se hace solo, como los clientes que reintentan sin esperar: unas 30 veces el tráfico normal contra servidores DNS caídos.',
    },
    {
      id: 'probar-hasta-romper',
      compromiso:
        'Cómo se buscan los fallos en cascada antes de que lleguen, según el libro de SRE: cargar un servicio hasta romperlo y más allá, probar a sus clientes más usados y comprobar que las dependencias que no son críticas de verdad no lo son.',
    },
    {
      id: 'durante-una-cascada',
      compromiso:
        'Qué se hace cuando la cascada ya ha empezado: añadir recursos, dejar de matar procesos por comprobaciones de salud, reiniciar, tirar tráfico, pasar a un modo degradado y quitar la carga por lotes y el tráfico malo.',
    },
  ],
  prerrequisitos: ['llamadas-remotas', 'colas-y-contrapresion'],
  dialogaCon: [
    'patrones-de-la-nube',
    'repartir-datos',
    'fiabilidad',
    'repartir-carga-y-maquinas',
    'recolectar-basura',
  ],
  hitos: ['ms-2016-google-sre-cloud-reliability'],
  laboratorios: ['lab11'],
  laminas: ['lam-estados-del-disyuntor'],
  instrumentos: ['ins-reintentos-en-capas', 'ins-particiones-barajadas'],
  rayosx: ['rx-estado-de-un-disyuntor'],
  terminos: [
    'fallo-en-cascada',
    'propagacion-de-plazos',
    'espera-exponencial',
    'presupuesto-de-reintentos',
    'disyuntor',
    'mamparo',
    'particion-barajada',
    'limitacion-adaptativa',
    'degradacion-controlada',
    'radio-de-explosion',
    'anycast',
  ],
  fuentes: [
    '16_lib_2016_google_sre_22_addressing_cascading_failures',
    '16_lib_2016_google_sre_21_handling_overload',
    '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter',
    '16_gui_2019_aws_builders_library_shuffle_sharding_workload_isolation',
    '16_gui_2019_aws_builders_library_avoiding_fallback_distributed_systems',
    '16_gui_2014_fowler_circuit_breaker',
    '16_gui_2026_microsoft_cloud_pattern_circuit_breaker',
    '16_gui_2026_microsoft_cloud_pattern_bulkhead',
    '16_gui_2026_microsoft_cloud_pattern_retry',
    '16_gui_2026_microsoft_cloud_pattern_throttling',
    '16_lib_2020_google_bsrs_08_design_resilience',
    '16_lib_2020_google_bsrs_10_mitigating_dos_attacks',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c49 = planificar({
  id: 'fiabilidad',
  titulo: 'Fiabilidad en producción',
  pregunta:
    'Mi servicio responde en 10 ms casi siempre, pero una petición que consulta a cien servidores tarda más de un segundo con frecuencia: ¿de dónde sale esa cola, cómo veo por dónde pasó una petición lenta y qué tengo que tener preparado el día que algo borre los datos?',
  promesa:
    'Sabrás fijar un objetivo de servicio y calcular cuánta caída permite, explicar cómo crece la cola de latencias con el número de servidores consultados, reducirla con peticiones cubiertas y atadas, seguir una petición por todas sus llamadas con un árbol de tramos como el de Dapper, programar tareas periódicas sin lanzarlas dos veces y defender los datos por capas.',
  bloques: ['S'],
  temas: [
    {
      id: 'objetivos-de-servicio',
      compromiso:
        'Qué es un objetivo de servicio (el porcentaje de peticiones que deben recibir una respuesta correcta a tiempo, medido por un cliente en un periodo) y qué añade un acuerdo de servicio, con la cuenta de que un 99,99 % deja 52,6 minutos de caída al año.',
    },
    {
      id: 'integridad-y-disponibilidad-de-los-datos',
      compromiso:
        'Por qué el libro de SRE dice que la integridad de los datos es el medio y su disponibilidad el fin, y por qué un 99,99 % de bytes buenos en un archivo de 2 GB son 200 KB estropeados.',
    },
    {
      id: 'de-donde-sale-la-variabilidad',
      compromiso:
        'Las causas de que una misma petición tarde unas veces 10 ms y otras un segundo según Dean y Barroso: recursos compartidos, demonios, mantenimiento como la compactación o la recolección de basura, colas, límites de potencia y ahorro de energía.',
    },
    {
      id: 'el-abanico-amplifica-la-cola',
      compromiso:
        'Por qué, si un servidor tarda más de un segundo en una de cada cien respuestas, una petición que espera a cien servidores tarda más de un segundo el 63 % de las veces, y qué dice la tabla de Google con 10, 70 y 140 ms.',
    },
    {
      id: 'menos-variabilidad-en-cada-componente',
      compromiso:
        'Lo que se hace dentro de cada servidor para que varíe menos: clases de servicio con colas separadas, trocear las peticiones largas para que no bloqueen a las cortas y hacer el mantenimiento a la vez en todas las máquinas.',
    },
    {
      id: 'peticiones-cubiertas',
      compromiso:
        'Las peticiones cubiertas: mandar la misma petición a una segunda réplica si la primera no ha respondido en un tiempo, con el resultado de Google en el que 10 ms de espera bajan el percentil 99,9 de 1800 a 74 ms a cambio de un 2 % más de peticiones.',
    },
    {
      id: 'peticiones-atadas',
      compromiso:
        'Las peticiones atadas: encolar la misma petición en dos servidores que se avisan para cancelar la copia en cuanto uno empieza, y por qué en el sistema de archivos de Google bajan la mediana un 16 % y el percentil 99,9 casi un 40 %.',
    },
    {
      id: 'adaptarse-a-la-larga',
      compromiso:
        'Las adaptaciones que se mantienen durante muchas peticiones: muchas más particiones que máquinas para repartir mejor, más réplicas de los datos más pedidos y apartar durante un tiempo a la máquina que responde lenta.',
    },
    {
      id: 'resultados-suficientes',
      compromiso:
        'Por qué un buscador puede responder con resultados incompletos pero suficientes cuando faltan unos pocos servidores, y para qué sirve mandar antes una petición canario a unos pocos.',
    },
    {
      id: 'por-que-trazar',
      compromiso:
        'Por qué en un servicio que toca cientos de máquinas para una sola búsqueda nadie sabe qué parte la frena, y qué diferencia hay entre deducir el recorrido desde fuera y anotarlo desde dentro.',
    },
    {
      id: 'arbol-de-tramos',
      compromiso:
        'Cómo es una traza de Dapper: un árbol de tramos, uno por llamada, con un identificador de traza, uno de tramo y el del padre, enteros de 64 bits únicos con mucha probabilidad, y anotaciones con su hora.',
    },
    {
      id: 'instrumentar-sin-tocar-la-aplicacion',
      compromiso:
        'Cómo Dapper sigue una petición sin cambiar el código de las aplicaciones: el contexto de la traza en el almacenamiento local de hilo, las retrollamadas que lo heredan y la biblioteca de llamadas remotas que lo manda con cada petición.',
    },
    {
      id: 'recoger-las-trazas',
      compromiso:
        'El camino de un tramo hasta el almacén: se escribe en un archivo local, un demonio lo recoge y acaba en una fila de Bigtable por traza con una columna por tramo, en menos de 15 segundos la mitad de las veces.',
    },
    {
      id: 'cuanto-cuesta-trazar',
      compromiso:
        'Lo que cuesta una traza en tiempo y en bytes según el artículo: 204 ns por tramo raíz, 176 ns por tramo hijo, 426 bytes de media por tramo, y por qué hace falta muestrear una petición de cada 1024 y ajustar el muestreo a la carga.',
    },
    {
      id: 'lo-que-ensenan-las-trazas',
      compromiso:
        'Lo que Google sacó de las trazas: el mapa de qué servicio depende de cuál, qué servicio estira la cola de latencias de una búsqueda y quién carga un almacenamiento compartido.',
    },
    {
      id: 'tareas-periodicas',
      compromiso:
        'Por qué una tarea periódica de cron puede ser idempotente, como una recolección de basura, o no serlo, como un boletín por correo, y por qué Google prefiere saltarse un lanzamiento antes que lanzarla dos veces.',
    },
    {
      id: 'cron-repartido',
      compromiso:
        'Cómo está hecho el cron repartido de Google: varias réplicas que guardan su estado con Paxos, un líder que es el único que lanza tareas, seguidores que vigilan, y qué se hace con una tarea a medio lanzar cuando el líder cae.',
    },
    {
      id: 'defensa-por-capas-de-los-datos',
      compromiso:
        'Las 24 combinaciones de fallos que pueden perder datos según el libro de SRE y las capas que las cubren: borrado suave, copias de seguridad, réplicas y validación temprana de los datos.',
    },
    {
      id: 'recuperar-no-solo-copiar',
      compromiso:
        'Por qué lo que importa es poder restaurar y no hacer copias, y los dos casos de Google que lo muestran: la restauración de Gmail desde cinta en febrero de 2011 y el borrado desbocado de Google Music en marzo de 2012.',
    },
    {
      id: 'disenar-para-recuperarse',
      compromiso:
        'Qué propone el libro de Google sobre sistemas seguros y fiables para recuperarse: distinguir errores aleatorios, accidentales, de software y maliciosos, decidir cuándo se puede volver a una versión anterior sin reabrir un fallo de seguridad y conocer el estado deseado hasta el último byte.',
    },
  ],
  prerrequisitos: ['llamadas-remotas', 'paxos'],
  dialogaCon: [
    'resiliencia-entre-servicios',
    'gfs-mapreduce-y-bigtable',
    'almacenes-de-hiperescala',
    'arboles-lsm',
    'recolectar-basura',
    'repartir-carga-y-maquinas',
  ],
  laminas: ['lam-arbol-de-tramos'],
  instrumentos: ['ins-abanico-y-cola', 'ins-objetivo-de-servicio'],
  rayosx: ['rx-tramo-de-dapper'],
  terminos: [
    'objetivo-de-servicio',
    'acuerdo-de-servicio',
    'cola-de-latencia',
    'peticion-cubierta',
    'peticion-atada',
    'traza-distribuida',
    'tramo-de-traza',
    'borrado-suave',
  ],
  fuentes: [
    '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
    '16_lib_2016_google_sre_26_data_integrity',
    '16_pap_2013_dean_barroso_the_tail_at_scale_cacm',
    '16_pap_2010_sigelman_barroso_burrows_dapper_tracing_google',
    '16_lib_2016_google_sre_24_distributed_periodic_scheduling',
    '16_lib_2020_google_bsrs_09_design_recovery',
  ],
  lecturas: ['16_com_2020_gregg_systems_performance_2ed'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c50 = planificar({
  id: 'repartir-carga-y-maquinas',
  titulo: 'Repartir la carga y las máquinas',
  pregunta:
    'Millones de peticiones llegan a la misma dirección IP: ¿cómo decide Google qué máquina atiende cada paquete sin que un solo equipo sea el cuello de botella, cómo reparte después cada servidor sus llamadas entre cientos de réplicas y quién decide en qué máquina corre cada programa?',
  promesa:
    'Sabrás seguir una petición desde el DNS hasta la réplica que la atiende, llenar a mano la tabla de hashing consistente de Maglev y explicar su tabla de conexiones, elegir subconjuntos y políticas de reparto dentro de un centro de datos, y describir cómo Borg coloca tareas en una celda de unas 10 000 máquinas y da a otras tareas lo que se reserva y no se usa.',
  bloques: ['S'],
  temas: [
    {
      id: 'no-basta-una-maquina-mas-grande',
      compromiso:
        'Por qué, según el libro de SRE, ni una máquina enorme con una red que nunca falle bastaría para servir a Google: la velocidad de la luz y la capacidad de los enlaces de red obligan a repartir entre centros de datos y máquinas.',
    },
    {
      id: 'repartir-con-el-dns',
      compromiso:
        'El primer reparto, en el DNS: devolver varias direcciones y dejar que el cliente elija, el poco control que da eso, el problema de que el cliente no sabe qué dirección tiene más cerca y cómo ayuda responder desde servidores de nombres con anycast.',
    },
    {
      id: 'direcciones-ip-virtuales',
      compromiso:
        'Qué es una dirección IP virtual, que no pertenece a ninguna interfaz, y qué hace el balanceador de red que reparte sus paquetes entre las máquinas de detrás: por qué elegir la menos cargada rompe las conexiones con estado, por qué repartir con el resto de dividir entre N las rompe cuando cae una máquina y qué cuesta el encapsulado GRE: 24 bytes más por paquete y el riesgo de pasar del tamaño máximo de la red.',
    },
    {
      id: 'maglev-en-el-camino',
      compromiso:
        'El camino de un paquete por Maglev, el balanceador de red en software que Google usa desde 2008: el enrutador elige una máquina Maglev con ECMP, Maglev encapsula el paquete hacia un servidor y el servidor responde directamente al usuario.',
    },
    {
      id: 'reenviar-sin-el-nucleo',
      compromiso:
        'Cómo reenvía Maglev paquetes sin pasar por el núcleo del sistema operativo: un módulo que reparte por el hash de la 5-tupla entre hilos de paquetes, anillos y un depósito de paquetes compartido con la tarjeta de red, para llegar a 813 000 paquetes de 1500 bytes por segundo.',
    },
    {
      id: 'tabla-de-conexiones',
      compromiso:
        'La tabla de conexiones de cada hilo de Maglev, que recuerda a qué servidor fue cada 5-tupla, y por qué no basta cuando el enrutador cambia de máquina Maglev o la tabla se llena.',
    },
    {
      id: 'hashing-de-maglev',
      compromiso:
        'El hashing consistente de Maglev: una tabla de búsqueda de tamaño primo, una permutación por servidor sacada de un desplazamiento y un salto, y el llenado por turnos que da casi las mismas casillas a cada servidor a cambio de mover algunas más cuando uno cae.',
    },
    {
      id: 'una-tabla-de-siete-casillas',
      compromiso:
        'El ejemplo del artículo de Maglev con una tabla de siete casillas y tres servidores, llenado paso a paso, y qué casillas cambian de dueño cuando se quita uno.',
    },
    {
      id: 'maglev-frente-al-anillo',
      compromiso:
        'En qué se diferencia el hashing de Maglev del anillo de Karger: el anillo prima mover pocas claves y necesita tablas enormes para repartir parejo, Maglev prima el reparto parejo y acepta mover algo más.',
    },
    {
      id: 'control-de-flujo-por-servidor',
      compromiso:
        'La forma más simple de no saturar un servidor dentro del centro de datos: un límite de peticiones activas por conexión, por qué el libro de SRE propone 100 y por qué protege poco.',
    },
    {
      id: 'pato-cojo',
      compromiso:
        'El estado de pato cojo: un servidor que se va a apagar avisa a sus clientes, termina lo que tiene y deja de recibir peticiones nuevas, y cómo se entera un cliente que no tenía conexiones activas.',
    },
    {
      id: 'subconjuntos',
      compromiso:
        'Por qué cada cliente habla solo con un subconjunto de servidores (cada conexión cuesta memoria y comprobaciones de salud en los dos extremos) y por qué al azar sale mal: con 300 clientes, 300 servidores y un 30 %, el menos cargado recibe el 63 % de la media y el más cargado el 121 %.',
    },
    {
      id: 'subconjuntos-deterministas',
      compromiso:
        'El algoritmo de subconjuntos deterministas de Google: agrupar clientes en rondas, barajar la lista de servidores con la misma semilla en cada ronda y repartir trozos, para que cada servidor tenga casi los mismos clientes.',
    },
    {
      id: 'politicas-de-reparto',
      compromiso:
        'Por qué el turno rotatorio simple reparte mal (subconjuntos pequeños, peticiones de coste distinto, máquinas distintas y rendimiento imprevisible) y qué mejoran el turno rotatorio entre los menos cargados y el turno rotatorio con pesos.',
    },
    {
      id: 'celdas-y-trabajos',
      compromiso:
        'Lo que gestiona Borg: celdas de unas 10 000 máquinas de mediana, trabajos hechos de tareas, allocs que reservan recursos, prioridades de producción y de lotes, cuotas y nombres para encontrar cada tarea.',
    },
    {
      id: 'el-borgmaster',
      compromiso:
        'El Borgmaster, un proceso lógico replicado cinco veces que guarda el estado de la celda con Paxos, sus puntos de control y Fauxmaster, un simulador fiel que reproduce la celda para depurar y probar cambios.',
    },
    {
      id: 'colocar-una-tarea',
      compromiso:
        'Cómo coloca Borg una tarea: primero comprueba qué máquinas cumplen sus restricciones y tienen sitio, luego las puntúa, y la diferencia entre repartir la carga (peor ajuste) y apretarla (mejor ajuste), con la expulsión de tareas de menor prioridad.',
    },
    {
      id: 'planificar-deprisa',
      compromiso:
        'Los tres trucos que hacen que el planificador de Borg aguante celdas grandes: guardar en caché las puntuaciones, tratar igual a las tareas equivalentes y mirar solo máquinas al azar hasta tener bastantes candidatas.',
    },
    {
      id: 'el-borglet-y-el-aislamiento',
      compromiso:
        'El Borglet, el agente de cada máquina que arranca y para tareas, y el aislamiento con chroot y contenedores de cgroups, con la diferencia entre recursos comprimibles como la CPU, que se pueden quitar sin matar la tarea, y los que no.',
    },
    {
      id: 'recuperar-lo-reservado',
      compromiso:
        'Por qué Borg separa el límite que pide una tarea de lo que reserva para ella según su uso real, y cómo eso deja que un 20 % de la carga de una celda mediana corra en recursos recuperados. Y la compactación de celdas como forma de medir una política.',
    },
    {
      id: 'lecciones-de-borg',
      compromiso:
        'Las lecciones que cuentan los autores de Borg (los trabajos como única forma de agrupar, una dirección IP por máquina, las allocs, y que gestionar una celda también es dar nombre a los servicios y repartir su carga) y lo que Kubernetes cambió por ellas.',
    },
  ],
  prerrequisitos: ['pila-de-red', 'repartir-datos'],
  dialogaCon: [
    'resiliencia-entre-servicios',
    'fiabilidad',
    'paxos',
    'salir-del-proceso',
    'colas-y-contrapresion',
  ],
  laminas: ['lam-camino-de-un-paquete-por-maglev'],
  instrumentos: ['ins-tabla-de-maglev', 'ins-subconjuntos'],
  rayosx: ['rx-tabla-de-conexiones'],
  terminos: [
    'direccion-ip-virtual',
    'retorno-directo-del-servidor',
    'hashing-de-maglev',
    'pato-cojo',
    'subconjunto-de-servidores',
    'turno-rotatorio-ponderado',
    'celda-de-borg',
    'recuperacion-de-recursos',
  ],
  fuentes: [
    '16_lib_2016_google_sre_19_load_balancing_frontend',
    '16_lib_2016_google_sre_20_load_balancing_datacenter',
    '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi',
    '16_pap_2015_verma_borg_cluster_management_google_eurosys',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design'],
});

const c51 = planificar({
  id: 'disenar-un-sistema',
  titulo: 'Diseñar un sistema entero',
  pregunta:
    'Me piden un servicio donde millones de personas suban y vean fotos: ¿por dónde empiezo, qué cuentas hago antes de dibujar una sola caja, qué piezas de red, almacenamiento y consenso pongo y dónde, y cómo sé que seguirá funcionando cuando se multiplique el tráfico?',
  promesa:
    'Sabrás llevar un diseño por cuatro pasos (requisitos, piezas grandes, componentes principales y crecimiento), hacer las cuentas de servilleta de peticiones, datos, ancho de banda y disponibilidad, montar de principio a fin un servicio de imágenes y revisarlo con mínimo privilegio, invariantes y principios que tiran en direcciones opuestas.',
  bloques: ['S'],
  temas: [
    {
      id: 'funciones-y-propiedades-emergentes',
      compromiso:
        'La diferencia que hace el libro de Google sobre sistemas seguros y fiables entre los requisitos de funciones, que se escriben, se programan y se prueban caso a caso, y las propiedades emergentes como la seguridad o la fiabilidad, que solo aparecen en el sistema entero.',
    },
    {
      id: 'el-documento-de-diseno',
      compromiso:
        'Qué pide la plantilla de documento de diseño de Google en sus secciones de fiabilidad y seguridad (escalabilidad, redundancia, dependencias, integridad de los datos, acuerdos de servicio, seguridad y privacidad) y por qué se revisa antes de programar.',
    },
    {
      id: 'cuatro-pasos',
      compromiso:
        'El método en cuatro pasos del System Design Primer: aclarar qué operaciones atiende el servicio, sus restricciones y supuestos, dibujar el diseño de alto nivel, entrar en los componentes principales y repartir la carga buscando cuellos de botella, con lo que se decide en cada paso.',
    },
    {
      id: 'preguntas-de-partida',
      compromiso:
        'Las preguntas con las que empieza un diseño (quién lo usa y cómo, cuántos usuarios, qué entra y qué sale, cuántos datos, cuántas peticiones por segundo y qué proporción de lecturas y escrituras) y cómo cada respuesta cambia las piezas.',
    },
    {
      id: 'cuentas-antes-de-dibujar',
      compromiso:
        'Las cuentas que Lampson pide antes de diseñar: cuánta latencia, ancho de banda y almacenamiento consume una idea con supuestos optimistas, y descartarla si ni así cabe. Con un ejemplo de peticiones medias y de pico, datos por año y número de máquinas.',
    },
    {
      id: 'potencias-y-latencias',
      compromiso:
        'La tabla de potencias de dos y la de latencias que todo programador debería conocer, de la referencia a la caché L1 al paquete que cruza el océano, de qué conferencia vienen y qué filas cambian al medirlas en una máquina de hoy.',
    },
    {
      id: 'disponibilidad-compuesta',
      compromiso:
        'Cómo se combina la disponibilidad de varias piezas: en serie se multiplican (dos piezas al 99,9 % dan un 99,8 %) y en paralelo se multiplica lo que falla (dan un 99,9999 %), con la caída por año que deja cada cifra.',
    },
    {
      id: 'principios-de-un-sistema-web',
      compromiso:
        'Los seis principios con los que Kate Matsudaira mide un sistema web (disponibilidad, rendimiento, fiabilidad, escalabilidad, facilidad de gestión y coste) y por qué mejorar uno suele empeorar otro.',
    },
    {
      id: 'el-caso-de-las-imagenes',
      compromiso:
        'El caso que se lleva de principio a fin: un servicio donde se suben imágenes y se piden por su dirección web, con número de imágenes sin límite, descargas rápidas, imágenes que nunca se pierden y un sistema fácil de mantener, y las cuentas de partida con supuestos dichos en voz alta.',
    },
    {
      id: 'separar-lecturas-y-escrituras',
      compromiso:
        'Por qué Matsudaira separa el servicio de lectura del de escritura: un servidor web atiende unas 500 conexiones a la vez si no se cambia la configuración, las escrituras lentas las acaparan y las lecturas rápidas se quedan esperando.',
    },
    {
      id: 'redundancia-sin-compartir',
      compromiso:
        'La redundancia de servicios y de datos sin nada compartido entre nodos, para que no haya un punto único de fallo y cualquier nodo pueda caer sin llevarse a los demás.',
    },
    {
      id: 'particiones-del-caso',
      compromiso:
        'Cómo se parten las imágenes y sus datos entre máquinas, por usuario como hacía Flickr o por otra clave. Qué gana cada forma y qué cuesta después buscar o actualizar en todas las particiones.',
    },
    {
      id: 'caches-del-sistema',
      compromiso:
        'Las cachés de un sistema web (en el cliente, en una CDN, en el servidor web, en la base de datos y en la aplicación, global o repartida entre nodos) y las cuatro formas de mantenerlas al día: la aplicación la rellena al fallar, escritura directa, escritura diferida y refresco adelantado.',
    },
    {
      id: 'proxies-que-juntan-peticiones',
      compromiso:
        'Qué hace un proxy que junta peticiones iguales en una sola lectura del origen, y cómo puede juntar también las que piden datos vecinos en disco, con lo que se parece y en lo que se diferencia de una caché.',
    },
    {
      id: 'indices-del-caso',
      compromiso:
        'Por qué el servicio de imágenes necesita un índice que diga dónde está cada imagen sin recorrer el almacén, qué cuesta en espacio y en escrituras, y cómo se conecta con el índice en memoria del almacén de fotos de Facebook.',
    },
    {
      id: 'colas-del-caso',
      compromiso:
        'Por qué una subida que tarda no debe bloquear al cliente ni a otras peticiones, cómo una cola convierte la escritura en asíncrona y qué le devuelve el servicio al cliente mientras tanto.',
    },
    {
      id: 'dns-cdn-y-proxy-inverso',
      compromiso:
        'Las piezas que tocan una lectura antes de llegar al servicio: el DNS, la CDN que guarda las imágenes cerca del usuario (empujando el contenido o tirando de él) y el proxy inverso delante de los servidores web, con lo que cuesta cada una.',
    },
    {
      id: 'sql-o-nosql',
      compromiso:
        'Lo que da una base de datos relacional para crecer (réplicas de lectura, réplicas que aceptan escrituras, federación por funciones, particiones y desnormalización) frente a los almacenes de clave-valor, de documentos, de columnas anchas y de grafos, y las razones del Primer para elegir.',
    },
    {
      id: 'tensiones-entre-requisitos',
      compromiso:
        'Cómo se reparten requisitos que chocan con el ejemplo del libro de Google: una tienda que decide pasar los pagos a un tercero y qué gana en seguridad y arriesga en fiabilidad. Y por qué dejar la seguridad para más adelante da velocidad al principio y la quita después.',
    },
    {
      id: 'minimo-privilegio',
      compromiso:
        'El mínimo privilegio aplicado a un sistema: que estar en la red de la empresa no dé acceso, interfaces pequeñas que solo permiten lo necesario, un acceso de emergencia que se salta la autorización y queda registrado, y registros de auditoría que alguien revisa.',
    },
    {
      id: 'distribuir-una-configuracion',
      compromiso:
        'El ejemplo resuelto de repartir un archivo de configuración a los servidores web, con las cinco formas del libro de Google (OpenSSH con acceso completo, la API de actualización de software, una orden forzada de OpenSSH, un receptor HTTP aparte o dentro del servidor) y lo que deja hacer cada una a quien la robe.',
    },
    {
      id: 'sistemas-que-se-entienden',
      compromiso:
        'Lo que hace comprensible un sistema según el libro de Google: invariantes que se cumplen aunque el entorno falle, modelos mentales por capas, interfaces estrechas que dejan poco a la interpretación, operaciones idempotentes y una base de confianza pequeña.',
    },
    {
      id: 'principios-con-tensiones',
      compromiso:
        'Por qué los principios de diseño son reglas con tensiones entre sí y no mandatos: las oposiciones de Lampson en 2020 (sencillo o rico, perfecto o suficiente, perezoso o adelantado), los casos reales de AOSA (LLVM, nginx, FreeRTOS, Riak) y el libro de Google sobre sistemas seguros y fiables.',
    },
  ],
  prerrequisitos: ['repartir-datos', 'repartir-carga-y-maquinas'],
  dialogaCon: [
    'dividir-un-sistema',
    'arquitecturas-de-software',
    'patrones-de-concurrencia',
    'almacenes-de-hiperescala',
    'resiliencia-entre-servicios',
    'fiabilidad',
    'colas-y-contrapresion',
    'jerarquia-de-caches',
  ],
  hitos: ['ms-2020-lampson-hints-bsrs-aosa'],
  laminas: ['lam-servicio-de-imagenes'],
  instrumentos: ['ins-cuentas-de-un-servicio', 'ins-disponibilidad-compuesta'],
  terminos: [
    'propiedad-emergente',
    'documento-de-diseno',
    'red-de-distribucion-de-contenidos',
    'proxy-inverso',
    'cache-aside',
    'desnormalizacion',
    'arquitectura-sin-compartir',
    'reenvio-agrupado',
    'minimo-privilegio',
    'red-de-confianza-cero',
    'acceso-de-emergencia',
    'base-de-computo-de-confianza',
  ],
  fuentes: [
    '16_gui_2026_donnemartin_system_design_primer',
    '16_pap_2020_lampson_hints_and_principles_computer_system_design',
    '16_lib_2012_aosa_v2_distsys',
    '16_lib_2020_google_bsrs_04_design_tradeoffs',
    '16_lib_2020_google_bsrs_05_design_least_privilege',
    '16_lib_2020_google_bsrs_06_design_understandability',
  ],
  hiperaristas: ['he-distributed-systems-and-system-design', 'he-design-patterns-across-every-domain'],
});

export const volumen7: PlanDeVolumen = {
  numero: 7,
  nombre: 'Sistemas',
  titulo: 'Sistemas: videojuegos, patrones de diseño y sistemas distribuidos',
  resumen:
    'Motores de videojuegos que tienen 16 ms para cada imagen, patrones de diseño medidos por lo que ocupan en memoria y por las indirecciones que añaden, y programas repartidos entre máquinas que fallan y no comparten memoria ni reloj.',
  carpetas: ['15_videojuegos_motores_dod_y_ecs', '16_patrones_diseno_y_arquitectura_sistemas'],
  capitulos: [
    c01,
    c02,
    c03,
    c04,
    c05,
    c06,
    c07,
    c08,
    c09,
    c10,
    c11,
    c12,
    c13,
    c14,
    c15,
    c16,
    c17,
    c18,
    c19,
    c20,
    c21,
    c22,
    c23,
    c24,
    c25,
    c26,
    c27,
    c28,
    c29,
    c30,
    c31,
    c32,
    c33,
    c34,
    c35,
    c36,
    c37,
    c38,
    c39,
    c40,
    c41,
    c42,
    c43,
    c44,
    c45,
    c46,
    c47,
    c48,
    c49,
    c50,
    c51,
  ],
};

export default volumen7;
