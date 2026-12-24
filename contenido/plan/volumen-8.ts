/**
 * Plan del volumen 8: la GPU. CUDA desde C++, PTX y SASS, los patrones de kernels y la computación
 * heterogénea hasta 2026.
 *
 * Todo lo que el plan afirma sobre Ada se ha medido en una RTX 4070 Laptop (AD106, CC 8.9) con
 * CUDA 13.4. Lo de Hopper y Blackwell sale de la documentación oficial del catálogo y no se ha
 * medido. Los datos de cada medida y cada cita están en el expediente del capítulo.
 *
 * Respecto al esqueleto (22 capítulos) hay cuatro capítulos nuevos y no se ha quitado ninguno:
 * el modelo de memoria de la GPU (c12), C++ en la GPU (c14) y las unidades de multiplicar matrices
 * (c18) salen de partir capítulos que pasaban de unas 9000 palabras, y la programación por
 * teselas con Triton, CuTe y ThunderKittens (c22) cubre obras de la biblioteca que no tenían
 * capítulo. El último capítulo conserva su identificador y se titula «Todo lo que pasa en una suma».
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { IdCapitulo, IdLaboratorio } from '#dominio/compartido/identificadores.ts';

const c01 = planificar({
  id: 'latencia-o-caudal',
  titulo: 'Dos maneras de ir rápido',
  pregunta: '¿Cómo puede ganar a la CPU una GPU que tarda más que ella en leer cualquier dato de memoria?',
  promesa:
    'Medirás la CPU y la GPU de este portátil, la latencia de un dato y el caudal de muchos, y sabrás cuándo gana cada una sin hacerte trampas al comparar.',
  bloques: ['Q', 'F'],
  temas: [
    {
      id: 'el-muro-de-2004',
      compromiso:
        'Por qué hacia 2004 dejó de acelerarse un solo hilo: el muro de densidad de potencia, el fin del escalado de Dennard y el agotamiento del paralelismo entre instrucciones.',
    },
    {
      id: 'dos-formas-de-gastar-transistores',
      compromiso:
        'Qué ocupa el área de un núcleo pensado para la latencia (cachés, fuera de orden, predicción) y qué ocupa la de uno pensado para el caudal (muchas unidades sencillas y un fichero de registros enorme).',
    },
    {
      id: 'latencia-medida',
      compromiso:
        'Cómo una persecución de punteros aleatoria mide la latencia de cada nivel de memoria y por qué la GPU de esta máquina es más lenta que la CPU en todos ellos.',
    },
    {
      id: 'caudal-medido',
      compromiso:
        'Cómo se mide el caudal de la memoria, de dónde sale el teórico de 256 GB/s y por qué se alcanzan 220 GB/s y no más.',
    },
    {
      id: 'ocultar-latencia-con-hilos',
      compromiso:
        'Cómo intercalar hilos en el mismo núcleo tapa las esperas sin acortarlas: cada carga tarda lo mismo, pero el núcleo ya no se queda parado.',
    },
    {
      id: 'cuantos-hilos-hacen-falta',
      compromiso:
        'Por qué los programas con más aritmética por acceso a memoria necesitan menos hilos para ocultar la espera, y cuántos bytes tienen que estar en vuelo para llenar el bus.',
    },
    {
      id: 'tres-ideas-combinadas',
      compromiso:
        'Cómo una máquina de caudal combina más núcleos, unidades SIMD y multihilo, y dónde cae cada una en la clasificación de Flynn.',
    },
    {
      id: 'hilos-residentes',
      compromiso:
        'Qué significa que un hilo sea residente y por qué esta CPU sostiene 16 a la vez y esta GPU hasta 55 296.',
    },
    {
      id: 'el-coste-de-llegar',
      compromiso:
        'Cuánto cuesta lanzar trabajo en la GPU y llevarle los datos, y por qué con un solo elemento la CPU termina unas cuarenta veces antes.',
    },
    {
      id: 'comparar-con-justicia',
      compromiso:
        'Por qué la misma GPU sale 260 veces más rápida, 6 veces más rápida o más lenta que la CPU según con qué se compare, y qué hace falta para que la comparación sea justa.',
    },
    {
      id: 'especializacion-en-compilacion',
      compromiso:
        'Por qué una constante visible en compilación puede vectorizar un bucle y hacer que un hilo parezca más rápido que dieciséis, y cómo descubrirlo mirando el ensamblador.',
    },
    {
      id: 'cuando-conviene-una-gpu',
      compromiso:
        'Qué tiene que cumplir un problema para que valga la pena llevarlo a la GPU y por qué lo normal es que CPU y GPU trabajen juntas.',
    },
  ],
  prerrequisitos: ['fuera-de-orden', 'jerarquia-de-caches', 'simd', 'leyes-del-rendimiento'],
  dialogaCon: [
    'transistores-y-puertas',
    'hilos',
    'concurrencia-y-paralelismo',
    'medir',
    'particulas-en-cpu',
    'ocupacion-y-techos',
  ],
  laminas: ['lam-dos-maneras-de-gastar-transistores'],
  instrumentos: ['ins-escalera-de-latencias', 'ins-cuando-gana-la-gpu'],
  rayosx: ['rx-seno-en-dos-maquinas'],
  terminos: [
    'computacion-heterogenea',
    'computacion-orientada-a-caudal',
    'ocultacion-de-latencia',
    'multihilo-de-grano-fino',
  ],
  fuentes: [
    '17-2025-stanford-cs149-multicore-simd',
    '17-2023-cmu-15418-lec01-whyparallelism',
    '17-2023-cmu-15418-lec03-basicarch',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2024-eth-mutlu-gpu-architecture',
    '17-2020-cuda-refresher-origins',
  ],
  lecturas: [
    '17-2010-lee-debunking-100x-gpu-cpu-isca',
    '17-2010-garland-kirk-throughput-oriented-cacm',
    '17-2024-llnl-barney-parallel-computing-tutorial',
    '17-2015-matloff-parallel-machines',
  ],
  hiperaristas: ['he-performance-microarch-simd-and-roofline'],
});

const c02 = planificar({
  id: 'de-dibujar-a-calcular',
  titulo: 'De dibujar a calcular',
  pregunta: '¿Cómo acabó entrenando redes neuronales un chip que se diseñó para pintar píxeles?',
  promesa:
    'Sabrás qué problema vino a resolver cada generación de GPU, desde los shaders programables hasta Blackwell, y podrás leer la ficha de cualquier GPU: capacidad de cómputo, tipo de memoria, anchura del bus y si es integrada o discreta.',
  bloques: ['Q', 'P'],
  temas: [
    {
      id: 'pixeles-independientes',
      compromiso:
        'Por qué el trabajo gráfico (millones de vértices y fragmentos independientes por fotograma) empujó a la GPU hacia el caudal mucho antes de que se usara para calcular.',
    },
    {
      id: 'calcular-disfrazado-de-dibujo',
      compromiso:
        'Cómo se calculaba con API gráficas hacia 2003: datos en texturas, cálculo en programas de fragmentos, resultados por render-to-texture, y qué no se podía hacer (dispersar, leer y escribir donde se quisiera, doble precisión).',
    },
    {
      id: 'brook-flujos-y-nucleos',
      compromiso:
        'Qué aportó Brook en 2004: flujos, kernels y reducciones como abstracción de la GPU, y por qué seguía atado al hardware gráfico.',
    },
    {
      id: 'g80-y-la-arquitectura-unificada',
      compromiso:
        'Qué cambió la G80 de 2006: un mismo procesador para vértices, píxeles y cálculo, hilos escalares, SIMT, memoria compartida, barreras y programación en C.',
    },
    {
      id: 'de-tesla-a-fermi',
      compromiso:
        'Qué añadieron la GT200 y Fermi (agrupamiento de accesos en hardware, doble precisión, caché L1 y L2, ECC, espacio de direcciones unificado) y qué problemas de los primeros usuarios resolvían.',
    },
    {
      id: 'kepler-maxwell-pascal',
      compromiso:
        'Cómo crecieron de Kepler a Pascal el número de SM, la memoria y las conexiones, con NVLink y la primera HBM2 en la P100.',
    },
    {
      id: 'volta-turing-ampere',
      compromiso:
        'Qué introdujeron Volta (Tensor Cores y planificación independiente), Turing (RT Cores y GDDR6) y Ampere (copias asíncronas, TF32, MIG) y para qué carga de trabajo nació cada una.',
    },
    {
      id: 'ada-la-gpu-de-este-libro',
      compromiso:
        'Cómo es por dentro la GPU en la que se mide todo el volumen: SM de Ada, 36 SM, 32 MiB de L2 y GDDR6 de 128 bits, y en qué se diferencia de la AD102 que describe el libro blanco.',
    },
    {
      id: 'hopper-y-blackwell',
      compromiso:
        'Qué añadieron Hopper (clústeres de bloques, memoria compartida distribuida, TMA, HBM3) y Blackwell (FP4 y FP6, dos dados por paquete, NVLink de quinta generación), según su documentación, porque aquí no hay ninguna de las dos para medirlas.',
    },
    {
      id: 'gddr-frente-a-hbm',
      compromiso:
        'Por qué hay memoria estrecha y rápida en la placa (GDDR) y memoria ancha y apilada en el paquete (HBM), y cómo se calcula el caudal teórico de cada una a partir del bus y la tasa por patilla.',
    },
    {
      id: 'integrada-frente-a-discreta',
      compromiso:
        'Qué cambia entre una GPU que comparte la memoria del procesador (la Radeon 780M de este portátil, la MI300A) y otra que tiene la suya al otro lado de un bus (la RTX 4070).',
    },
    {
      id: 'capacidad-de-computo',
      compromiso:
        'Qué es la capacidad de cómputo X.Y, qué SM le corresponde (sm_89 en esta máquina) y por qué cada función nueva va ligada a una de ellas.',
    },
    {
      id: 'otras-casas',
      compromiso:
        'Qué hace AMD con CDNA 3 (la MI300X como GPU de cálculo y la MI300A, con CPU, GPU y memoria en un paquete) y por qué los ejemplos de estos capítulos son de NVIDIA: es la GPU en la que se ha medido todo.',
    },
  ],
  prerrequisitos: ['latencia-o-caudal', 'del-triangulo-al-pixel', 'dram'],
  dialogaCon: ['trazado-de-rayos', 'mover-datos', 'memoria-unificada', 'tensor-cores', 'mas-alla-de-cuda'],
  hitos: ['ms-2004-brookgpu-gpgpu-birth'],
  laminas: ['lam-linea-del-tiempo-de-la-gpu', 'lam-gddr-frente-a-hbm', 'lam-integrada-frente-a-discreta'],
  instrumentos: ['ins-caudal-de-un-bus-de-memoria'],
  terminos: [
    'gpgpu',
    'arquitectura-unificada',
    'capacidad-de-computo',
    'memoria-gddr',
    'memoria-hbm',
    'gpu-integrada',
    'gpu-discreta',
  ],
  fuentes: [
    '17-2009-nvidia-fermi-gf100-whitepaper',
    '17-2005-harris-mapping-concepts-gpus-gpugems2',
    '17-2004-buck-brook-for-gpus-siggraph',
    '17-2016-nvidia-pascal-gp100-whitepaper',
    '17-2017-nvidia-volta-v100-whitepaper',
    '17-2018-nvidia-turing-whitepaper',
    '17-2020-nvidia-ampere-a100-whitepaper',
    '17-2022-nvidia-ada-lovelace-whitepaper',
    '17-2022-choquette-hopper-in-depth',
    '17-2024-nvidia-blackwell-brief',
    '17-2025-nvidia-rtx-blackwell-whitepaper',
    '17-2023-amd-cdna3-mi300-whitepaper',
    '17-2026-nvidia-cuda-programming-guide-13-5',
  ],
  lecturas: ['17-2008-lindholm-nvidia-tesla-ieee', '17-2008-owens-luebke-gpu-computing-proc-ieee'],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026', 'he-game-engines-graphics-and-dod-ecs'],
});

const c03 = planificar({
  id: 'primer-kernel',
  titulo: 'CUDA desde C++',
  pregunta: '¿Cómo paso a la GPU un bucle que suma dos vectores de un millón de elementos?',
  promesa:
    'Escribirás, lanzarás y depurarás tu primer kernel, sabrás qué hace cada símbolo, del C++ al SASS, y no caerás en los errores que no avisan: lanzar no espera, una mala configuración solo se ve si preguntas a tiempo y escribir fuera de rango no falla.',
  bloques: ['Q', 'T'],
  temas: [
    {
      id: 'anfitrion-y-dispositivo',
      compromiso:
        'Por qué un programa CUDA son dos programas con dos memorias, quién llama a quién y qué puntero sirve en cada lado.',
    },
    {
      id: 'el-kernel-simbolo-a-simbolo',
      compromiso:
        'Qué significa cada símbolo del primer kernel: `__global__`, los parámetros, `blockIdx`, `blockDim`, `threadIdx`, el índice global y la guarda.',
    },
    {
      id: 'espacios-de-ejecucion',
      compromiso:
        'Qué distingue `__global__`, `__device__`, `__host__` y `__host__ __device__`, y qué función puede llamar a cuál.',
    },
    {
      id: 'configuracion-de-ejecucion',
      compromiso:
        'Qué se escribe entre `<<<` y `>>>` (rejilla, bloque, memoria compartida dinámica y stream), qué límites tiene en esta GPU y qué ocurre si se superan.',
    },
    {
      id: 'jerarquia-de-hilos',
      compromiso:
        'Por qué los hilos se agrupan en bloques y los bloques en rejillas, y qué garantiza cada nivel (independencia de los bloques, cooperación dentro del bloque, escalado a GPU con más SM).',
    },
    {
      id: 'datos-en-dos-y-tres-dimensiones',
      compromiso:
        'Cómo se asignan hilos a una matriz o a un volumen con índices 2D y 3D, y qué pasa en los bordes cuando el tamaño no es múltiplo del bloque.',
    },
    {
      id: 'bucle-de-paso-de-rejilla',
      compromiso:
        'Cómo el bucle de paso de rejilla separa el tamaño del problema del tamaño de la rejilla y por qué sigue siendo correcto con un solo bloque.',
    },
    {
      id: 'reservar-copiar-liberar',
      compromiso:
        'Cómo se pide memoria del dispositivo, se copian datos de ida y vuelta y se libera, y por qué un puntero del dispositivo no se puede desreferenciar en el anfitrión.',
    },
    {
      id: 'lanzar-no-espera',
      compromiso:
        'Por qué la llamada de lanzamiento vuelve en microsegundos aunque el kernel tarde milisegundos, y dónde hay que sincronizar para medir o leer resultados.',
    },
    {
      id: 'errores-de-lanzamiento-y-asincronos',
      compromiso:
        'Cómo funciona el estado de error del runtime: qué devuelve `cudaGetLastError`, por qué un error de configuración no aparece al sincronizar y cómo se informa de un error asíncrono.',
    },
    {
      id: 'escribir-fuera-de-rango',
      compromiso:
        'Por qué un acceso fuera de rango en un kernel no suele dar error y cómo lo encuentra y lo atribuye `compute-sanitizer` a un hilo y un bloque concretos.',
    },
    {
      id: 'que-hace-el-triple-chevron',
      compromiso:
        'En qué convierte nvcc un lanzamiento: la configuración apilada, el esbozo de anfitrión que coloca los argumentos y la llamada al runtime.',
    },
    {
      id: 'el-kernel-en-sass',
      compromiso:
        'Qué son el PTX (el ensamblador de una GPU virtual que genera nvcc) y el SASS (las instrucciones de la GPU real), y cómo leer instrucción a instrucción el SASS del primer kernel en sm_89: registros especiales, banco de constantes, predicado de la guarda, cargas, suma y almacenamiento.',
    },
    {
      id: 'clusteres-de-bloques',
      compromiso:
        'Qué es un clúster de bloques, qué garantiza en GPU de capacidad 9.0 o superior y qué responden el compilador y el controlador cuando se pide en Ada.',
    },
  ],
  prerrequisitos: ['latencia-o-caudal', 'de-dibujar-a-calcular', 'leer-ensamblador'],
  dialogaCon: ['hilos', 'del-archivo-al-proceso', 'detectores-de-memoria', 'de-cuda-a-sass', 'simt'],
  laminas: ['lam-jerarquia-de-hilos'],
  instrumentos: ['ins-de-indice-a-dato'],
  rayosx: ['rx-primer-kernel'],
  terminos: [
    'kernel',
    'ptx',
    'sass',
    'anfitrion-cuda',
    'dispositivo-cuda',
    'espacio-de-ejecucion',
    'rejilla',
    'bloque-de-hilos',
    'hilo-cuda',
    'configuracion-de-ejecucion',
    'bucle-de-paso-de-rejilla',
    'cluster-de-bloques',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cuda-runtime-api-13-5',
    '17-2026-nvidia-compute-sanitizer',
    '17-2017-harris-even-easier-cuda',
    '17-2020-cuda-refresher-programming-model',
    '17-2023-cmu-15418-lec05-cuda',
  ],
  lecturas: [
    '17-2008-nickolls-scalable-parallel-cuda',
    '17-2022-kirk-hwu-pmpp-4ed',
    '17-2014-cheng-grossman-mckercher-pro-cuda',
    '17-2022-jones-how-cuda-programming-works-gtc',
    '17-2026-eth-mutlu-ddca-gpu-programming',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c04 = planificar({
  id: 'simt',
  titulo: 'Treinta y dos a la vez',
  pregunta: 'Si escribo el kernel para un solo hilo, ¿por qué un `if` puede hacer que tarde el doble?',
  promesa:
    'Sabrás qué hace un SM con tus hilos: cómo los agrupa de 32 en 32, por qué un `if` a veces cuesta el doble y a veces nada, cómo tapa las esperas cambiando de warp y qué cambió cuando cada hilo tuvo su propio contador de programa.',
  bloques: ['Q'],
  temas: [
    {
      id: 'del-bloque-al-sm',
      compromiso:
        'Por qué cada bloque se ejecuta entero en un solo SM y por qué eso permite que el mismo programa funcione con 36 SM o con 144.',
    },
    {
      id: 'el-warp',
      compromiso:
        'Cómo se reparten los hilos de un bloque en warps de 32, qué es un carril y qué pasa con el último warp si el bloque no es múltiplo de 32.',
    },
    {
      id: 'simt-frente-a-simd',
      compromiso:
        'En qué se parece SIMT a SIMD (una instrucción para muchos carriles) y en qué no (cada hilo tiene su propio flujo de control y no hay anchura fija en el código).',
    },
    {
      id: 'un-sm-de-ada-por-dentro',
      compromiso:
        'Qué hay en cada una de las cuatro particiones de un SM de Ada (registros, caché L0, planificador, despacho, unidades FP32 e INT32, Tensor Core) y qué comparten.',
    },
    {
      id: 'que-cuenta-como-nucleo',
      compromiso:
        'Qué es un núcleo de CPU, un SM, un «núcleo CUDA», un warp, un hilo CUDA y un hilo del sistema operativo, con las cifras de este portátil para cada uno.',
    },
    {
      id: 'el-planificador-de-warps',
      compromiso:
        'Cómo elige cada ciclo el planificador un warp listo y por qué cambiar de warp no cuesta nada: el contexto de todos ya está en los registros.',
    },
    {
      id: 'tapar-la-espera-con-warps',
      compromiso:
        'Por qué, con una cadena de cargas por warp, pasar de 1 a 16 warps por SM multiplica casi por catorce el trabajo hecho mientras cada carga tarda poco más que antes, y por qué de 32 en adelante ya no se gana.',
    },
    {
      id: 'divergencia',
      compromiso:
        'Qué ocurre cuando los carriles de un warp toman caminos distintos: máscara de activos, los dos caminos en serie y casi el doble de tiempo, mientras que la misma condición entre warps no cuesta nada.',
    },
    {
      id: 'volver-a-juntarse',
      compromiso:
        'Dónde se vuelven a juntar los carriles después de un `if/else` y cómo se ve en SASS con `BSSY` y `BSYNC`.',
    },
    {
      id: 'planificacion-independiente',
      compromiso:
        'Qué cambió en Volta al dar a cada hilo su contador de programa y su pila: las ramas pueden intercalarse y un cerrojo dentro de un warp ya no se bloquea para siempre.',
    },
    {
      id: 'codigo-que-suponia-el-warp-unido',
      compromiso:
        'Por qué el código que daba por hecho que los 32 hilos de un warp iban siempre juntos dejó de ser correcto en CC 7.0 y qué se usa en su lugar (`__syncwarp` y las primitivas `_sync`).',
    },
    {
      id: 'cuantos-warps-caben',
      compromiso:
        'Cuántos warps, bloques e hilos caben a la vez en un SM de esta GPU y por qué esos límites anuncian el problema de la ocupación.',
    },
  ],
  prerrequisitos: ['primer-kernel', 'latencia-o-caudal', 'simd'],
  dialogaCon: [
    'prediccion-de-saltos',
    'hilos',
    'registros-de-gpu',
    'comunicacion-entre-hilos-de-gpu',
    'ocupacion-y-techos',
  ],
  hitos: ['ms-2008-cuda-simt-fermi-volkov'],
  laboratorios: ['lab12'],
  laminas: ['lam-sm-de-ada', 'lam-cosas-que-se-llaman-nucleo-o-hilo'],
  terminos: [
    'sm',
    'warp',
    'simt',
    'nucleo-cuda',
    'planificador-de-warps',
    'divergencia-de-warp',
    'mascara-de-activos',
    'reconvergencia',
    'planificacion-independiente-de-hilos',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2017-nvidia-volta-v100-whitepaper',
    '17-2022-nvidia-ada-lovelace-whitepaper',
    '17-2025-stanford-cs149-gpuarch',
    '17-2009-nvidia-fermi-gf100-whitepaper',
    '17-2024-eth-mutlu-gpu-architecture',
  ],
  lecturas: ['17-2025-eth-mutlu-comparch-gpu-programming'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c05 = planificar({
  id: 'registros-de-gpu',
  titulo: 'Registros y memorias pequeñas',
  pregunta:
    '¿Por qué mi kernel va doce veces más lento cuando le dejo usar menos registros para que quepan más hilos?',
  promesa:
    'Sabrás cuántos registros usa tu kernel y qué pasa si se le acaban, dónde vive de verdad cada variable que declaras y cuándo te ayudan la memoria de constantes, la ruta de solo lectura y las texturas.',
  bloques: ['Q'],
  temas: [
    {
      id: 'el-fichero-de-registros',
      compromiso:
        'Cómo es el fichero de registros de un SM (65 536 registros de 32 bits, más grande que la L1), cómo se reparte entre los hilos y por qué leer un registro no cuesta ciclos de más salvo por dependencias y bancos.',
    },
    {
      id: 'contar-registros',
      compromiso:
        'Cómo se averigua cuántos registros, cuánta pila y cuánto derrame tiene un kernel con `-Xptxas -v` y con `cuobjdump`, y cómo se lee esa salida.',
    },
    {
      id: 'registros-y-ocupacion',
      compromiso:
        'Qué es la ocupación y cómo el número de registros por hilo decide cuántos bloques caben en un SM: 96 registros dejan dos bloques de 256 hilos en esta GPU.',
    },
    {
      id: 'topes-de-registros',
      compromiso:
        'Qué hacen `__launch_bounds__` y `-maxrregcount`, y por qué obligar a que quepan más bloques puede costar más de lo que da.',
    },
    {
      id: 'derrames-en-la-gpu',
      compromiso:
        'Qué ocurre cuando no hay registros suficientes: el compilador escribe y lee valores en la memoria local, y en el ejemplo medido el kernel tarda doce veces más con el doble de ocupación.',
    },
    {
      id: 'memoria-local',
      compromiso:
        'Por qué la memoria local se llama así por quién la ve y no por dónde está, qué la llena (derrames, vectores con índice variable, estructuras grandes, pila) y cómo se reconoce en SASS.',
    },
    {
      id: 'indices-que-no-caben-en-registros',
      compromiso:
        'Por qué un vector indexado con un valor que solo se conoce al ejecutar no puede vivir en registros, y cómo desenrollar o fijar los índices lo devuelve a ellos.',
    },
    {
      id: 'memoria-de-constantes',
      compromiso:
        'Cómo funciona la memoria de constantes: 64 KB de solo lectura con caché que reparte un valor a todo el warp en una lectura y atiende de una en una las direcciones distintas (25 veces más lento con 32 direcciones, medido).',
    },
    {
      id: 'parametros-en-el-banco-de-constantes',
      compromiso:
        'Dónde acaban los parámetros de un kernel y `blockDim` en sm_89 (el banco de constantes `c[0x0]`) y por qué otra arquitectura puede ponerlos en otro sitio.',
    },
    {
      id: 'ruta-de-solo-lectura',
      compromiso:
        'Qué cambia al declarar un puntero `const __restrict__`: la carga pasa a ser `LDG.E.CONSTANT` y el compilador puede suponer que nadie más escribe ahí.',
    },
    {
      id: 'texturas',
      compromiso:
        'Qué hace la unidad de textura (modos de borde, coordenadas normalizadas, interpolación en hardware con pesos en pasos de 1/256) y por qué para leer datos normales ya no aporta nada.',
    },
    {
      id: 'donde-vive-cada-variable',
      compromiso:
        'Qué espacio de estado de PTX corresponde a cada declaración de C++ (`.reg`, `.local`, `.const`, `.param`, `.shared`, `.global`) y qué memoria física hay detrás de cada uno.',
    },
  ],
  prerrequisitos: ['simt', 'generar-codigo'],
  dialogaCon: [
    'llamadas-y-pila',
    'cache',
    'memoria-compartida-de-gpu',
    'ocupacion-y-techos',
    'de-cuda-a-sass',
  ],
  laminas: ['lam-donde-vive-cada-variable', 'lam-memorias-pequenas-del-sm'],
  instrumentos: ['ins-registros-y-ocupacion'],
  terminos: [
    'presion-de-registros',
    'ocupacion',
    'cota-de-lanzamiento',
    'memoria-local-cuda',
    'memoria-de-constantes',
    'memoria-de-texturas',
    'espacio-de-estado',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cuda-best-practices-13-5',
    '17-2018-jia-dissecting-volta',
    '17-2022-nvidia-ada-lovelace-whitepaper',
    '17-2026-nvidia-ptx-isa-9-5',
  ],
  lecturas: ['17-2019-jia-dissecting-turing-t4'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
});

const c06 = planificar({
  id: 'memoria-compartida-de-gpu',
  titulo: 'Memoria compartida del bloque',
  pregunta:
    'Si dos hilos de mi bloque necesitan el mismo dato, ¿tienen que ir los dos a buscarlo a la memoria global?',
  promesa:
    'Sabrás repartir datos entre los hilos de un bloque con la memoria compartida, predecir cuántas pasadas necesita un warp según sus 32 bancos, quitar los conflictos con relleno o con XOR, y medir si de verdad merecía la pena.',
  bloques: ['Q'],
  temas: [
    {
      id: 'un-almacen-para-el-bloque',
      compromiso:
        'Qué es la memoria compartida: una parte de la L1 de cada SM que el programa asigna y llena a mano, que ven todos los hilos de un bloque y que desaparece cuando el bloque termina.',
    },
    {
      id: 'cuanta-hay',
      compromiso:
        'Cuánta memoria compartida hay en Ada (100 KB por SM, 99 KB por bloque), cómo se reparte con la L1 y por qué pasar de 48 KiB por bloque hay que pedirlo expresamente.',
    },
    {
      id: 'esperarse-con-syncthreads',
      compromiso:
        'Por qué entre escribir en la memoria compartida y leer lo que escribió otro hilo hace falta `__syncthreads()`, y qué pasa si se olvida o si no la alcanzan todos los hilos.',
    },
    {
      id: 'los-32-bancos',
      compromiso:
        'Cómo se reparten las palabras de 4 bytes en 32 bancos y por qué un warp lee en una sola pasada si cada carril cae en un banco distinto o si todos piden la misma palabra.',
    },
    {
      id: 'conflictos-de-bancos',
      compromiso:
        'Qué es un conflicto de bancos, cómo se calcula cuántas pasadas causa un paso dado y cuánto cuesta en esta GPU, donde los ciclos salen iguales que las pasadas, también con cargas de 8 y de 16 bytes, que van por grupos de carriles.',
    },
    {
      id: 'relleno-y-xor',
      compromiso:
        'Cómo una columna de relleno (32 × 33) o una permutación XOR de las columnas reparten una columna de la matriz entre los 32 bancos, y qué cuesta cada solución.',
    },
    {
      id: 'trasponer-una-matriz',
      compromiso:
        'Cómo se traspone una matriz por teselas en memoria compartida para que la lectura y la escritura en global sean seguidas, y por qué el relleno no gana nada cuando manda la memoria global y baja el tiempo a menos de la mitad cuando los datos están en la L2.',
    },
    {
      id: 'copia-asincrona',
      compromiso:
        'Qué hace la copia asíncrona de Ampere (cargar de global a compartida sin pasar por registros), cómo se escribe y qué instrucciones (`LDGSTS`, `DEPBAR`) genera en esta GPU.',
    },
    {
      id: 'tma',
      compromiso:
        'Qué añade la TMA de Hopper: un solo hilo describe un bloque de una tensor y el hardware lo copia entre global y compartida, contado desde la documentación porque Ada no la tiene.',
    },
    {
      id: 'memoria-compartida-distribuida',
      compromiso:
        'Cómo los bloques de un clúster de Hopper leen y escriben en la memoria compartida de los demás, y por qué en esta GPU no se puede probar.',
    },
  ],
  prerrequisitos: ['simt', 'registros-de-gpu'],
  dialogaCon: ['cache', 'bloques-y-teselas', 'memoria-global-de-gpu', 'multiplicar-matrices', 'reduccion'],
  laboratorios: ['lab12'],
  laminas: ['lam-treinta-y-dos-bancos'],
  terminos: [
    'memoria-compartida-de-bloque',
    'barrera-de-bloque',
    'banco-de-memoria-compartida',
    'conflicto-de-bancos',
    'permutacion-xor',
    'copia-asincrona',
    'tma',
    'memoria-compartida-distribuida',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-ada-tuning-guide-13-5',
    '17-2026-nvidia-cuda-best-practices-13-5',
    '17-2013-harris-shared-memory',
    '17-2022-mao-shared-memory-banks',
    '17-2020-nvidia-ampere-a100-whitepaper',
    '17-2026-nvidia-ptx-isa-9-5',
    '17-2022-choquette-hopper-in-depth',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c07 = planificar({
  id: 'memoria-global-de-gpu',
  titulo: 'Memoria global',
  pregunta:
    'Mi kernel solo lee y escribe vectores. ¿Por qué tarda casi cinco veces más si cada hilo lee un elemento de cada ocho?',
  promesa:
    'Sabrás qué pide de verdad un warp a la memoria cuando cada hilo pide 4 bytes, cómo colocar los datos para no traer bytes que nadie usa y cuándo te los sirve la L2, unas cinco veces más rápida que la DRAM.',
  bloques: ['Q', 'F'],
  temas: [
    {
      id: 'que-es-la-memoria-global',
      compromiso:
        'Qué es la memoria global (la GDDR6 de la tarjeta), quién la ve, cuánto vive la memoria asignada y cómo la alinea el controlador.',
    },
    {
      id: 'sectores-de-32-bytes',
      compromiso:
        'Por qué la memoria no sirve los 4 bytes que pide un hilo sino sectores de 32 bytes dentro de líneas de 128, y cómo un warp convierte 32 direcciones en sectores y líneas.',
    },
    {
      id: 'accesos-agrupados',
      compromiso:
        'Qué significa que un warp agrupe sus accesos: 32 palabras seguidas salen en cuatro sectores y no se tira ningún byte.',
    },
    {
      id: 'el-paso-entre-hilos',
      compromiso:
        'Cuánto cae el caudal útil cuando los hilos leen con paso 2, 4, 8 o más (de 260 a 54 GB/s en esta GPU) y por qué deja de empeorar a partir de 8.',
    },
    {
      id: 'alineacion-en-ada',
      compromiso:
        'Por qué empezar a leer en una dirección desalineada costaba un factor de ocho en las primeras GPU, por qué en Ada no se nota si los warps van seguidos y cuánto cuesta si cada uno lee en un sitio.',
    },
    {
      id: 'aos-y-soa-en-la-gpu',
      compromiso:
        'Por qué leer un solo campo de partículas guardadas como estructuras es entre cuatro y cinco veces más lento que guardarlo en su propio vector, contado sector a sector.',
    },
    {
      id: 'cargas-anchas',
      compromiso:
        'Qué cambia al leer con `float4` (una sola instrucción `LDG.E.128` para 16 bytes) y por qué solo se gana si los datos están en la L1.',
    },
    {
      id: 'la-l2-de-la-gpu',
      compromiso:
        'Qué es la L2 de la GPU (32 MiB compartidos por los 36 SM) y por qué el caudal cae de más de 1 TB/s a 250 GB/s justo cuando el conjunto de trabajo pasa de 32 MiB.',
    },
    {
      id: 'reservar-l2',
      compromiso:
        'Cómo se aparta parte de la L2 para los datos que se reutilizan (ventana de política de acceso y persistencia) y qué límites tiene en esta GPU.',
    },
    {
      id: 'cargas-a-traves-de-la-l1',
      compromiso:
        'Qué cargas globales pasan por la L1 del SM, qué hace la ruta de solo lectura y por qué la L1 no es coherente entre SM.',
    },
    {
      id: 'medir-caudal-sin-enganarse',
      compromiso:
        'Cómo se mide el caudal de la memoria global sin que te engañen el calentamiento, el coste del lanzamiento o datos que siguen en la caché sin que lo sepas, con un error real cometido al medir en esta máquina.',
    },
  ],
  prerrequisitos: ['memoria-compartida-de-gpu', 'datos-y-cache', 'jerarquia-de-caches'],
  dialogaCon: [
    'dram',
    'cache',
    'particulas-en-cpu',
    'cruzar-el-bus',
    'ocupacion-y-techos',
    'particulas-en-gpu',
  ],
  laboratorios: ['lab12'],
  laminas: ['lam-de-la-direccion-al-sector', 'lam-aos-frente-a-soa-en-la-gpu'],
  instrumentos: ['ins-escalon-de-la-l2'],
  terminos: ['memoria-global', 'sector-de-cache', 'acceso-agrupado', 'persistencia-en-l2'],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cuda-best-practices-13-5',
    '17-2026-nvidia-nsight-kernel-profiling-guide',
    '17-2013-harris-global-memory-coalescing',
    '17-2020-nvidia-ampere-a100-whitepaper',
    '17-2026-nvidia-ada-tuning-guide-13-5',
  ],
  lecturas: ['17-2022-mao-coalesced-memory'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts', 'he-full-stack-memory-and-ownership'],
});

const c08 = planificar({
  id: 'cruzar-el-bus',
  titulo: 'Cruzar el bus',
  pregunta:
    'La GPU lee su memoria a 250 GB/s, pero ¿a qué velocidad le llegan los datos que tengo en la CPU, y por qué `cudaMemcpyAsync` me deja el programa parado?',
  promesa:
    'Sabrás cuánto cuesta mover datos entre la CPU y la GPU de este portátil, qué cambia al fijar la memoria, cuándo un kernel puede leer directamente la memoria de la CPU y cómo distingue el runtime de quién es cada puntero.',
  bloques: ['Q', 'F'],
  temas: [
    {
      id: 'dos-memorias-y-un-bus',
      compromiso:
        'Por qué en una GPU discreta los datos viven en dos memorias unidas por PCIe, y qué da el enlace PCIe de este portátil (Gen4 x8, unos 13 GB/s medidos, y una generación más baja en reposo).',
    },
    {
      id: 'el-coste-fijo-de-una-copia',
      compromiso:
        'Por qué copiar 4 bytes cuesta lo mismo que copiar 4 KiB (unos 10 µs aquí), cómo crece el caudal con el tamaño y por qué conviene juntar las copias pequeñas.',
    },
    {
      id: 'memoria-paginable',
      compromiso:
        'Qué significa que la memoria de un proceso sea paginable, por qué el DMA de la GPU no puede leerla directamente y qué búfer intermedio pone el controlador.',
    },
    {
      id: 'memoria-fijada',
      compromiso:
        'Cómo se fija memoria (`cudaMallocHost`, `cudaHostAlloc`, `cudaHostRegister`), qué cuesta (unos 0,1 s por 256 MiB que ya estén en uso) y por qué no conviene fijarlo todo.',
    },
    {
      id: 'fijada-frente-a-paginable',
      compromiso:
        'Cuánto gana una copia desde memoria fijada según el tamaño y lo ocupada que esté la CPU, y por qué su verdadera ventaja es otra.',
    },
    {
      id: 'async-que-no-es-async',
      compromiso:
        'Por qué `cudaMemcpyAsync` desde memoria paginable deja el programa esperando 29 ms detrás de un kernel y desde memoria fijada vuelve en 24 µs, y qué dice la documentación de ese nombre.',
    },
    {
      id: 'motores-de-copia',
      compromiso:
        'Qué son los motores de copia de la GPU (esta tiene dos) y por qué permiten copiar en los dos sentidos mientras se calcula.',
    },
    {
      id: 'memoria-mapeada',
      compromiso:
        'Cómo un kernel lee directamente memoria fijada y mapeada de la CPU, a qué velocidad (13,4 GB/s, la del bus) y en qué casos compensa frente a copiar.',
    },
    {
      id: 'un-espacio-de-direcciones',
      compromiso:
        'Qué es el espacio de direcciones virtual unificado, cómo averigua el runtime con `cudaPointerGetAttributes` a quién pertenece un puntero y qué permite `cudaMemcpyDefault`.',
    },
    {
      id: 'nvlink',
      compromiso:
        'Qué es NVLink, cuánto más ancho es que PCIe según la documentación de Pascal y Ampere, y por qué en este portátil no existe.',
    },
    {
      id: 'el-tiempo-total-de-ir-y-volver',
      compromiso:
        'Cómo se calcula el tiempo de llevar datos, calcular y traerlos (latencia más bytes entre caudal en cada sentido) y por qué en el seno de `latencia-o-caudal` la GPU solo está calculando un 6 % del tiempo.',
    },
    {
      id: 'dejar-los-datos-en-la-gpu',
      compromiso:
        'Por qué conviene encadenar kernels sobre datos que ya están en la GPU y cuánto se ahorra con diez kernels seguidos si los datos no salen de allí.',
    },
  ],
  prerrequisitos: ['memoria-global-de-gpu', 'memoria-virtual', 'mover-datos'],
  dialogaCon: [
    'fallos-de-pagina',
    'salir-del-proceso',
    'memoria-unificada',
    'streams-y-grafos',
    'varias-gpu',
  ],
  laboratorios: [],
  laminas: ['lam-camino-de-una-copia', 'lam-un-solo-espacio-de-direcciones'],
  instrumentos: ['ins-tiempo-de-una-copia'],
  terminos: [
    'memoria-paginable',
    'memoria-fijada',
    'memoria-anfitrion-mapeada',
    'motor-de-copia',
    'espacio-de-direcciones-virtual-unificado',
    'nvlink',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-runtime-api-13-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2012-harris-optimize-data-transfers',
    '17-2026-nvidia-cuda-best-practices-13-5',
    '17-2020-nvidia-ampere-a100-whitepaper',
    '17-2016-nvidia-pascal-gp100-whitepaper',
  ],
  lecturas: ['17-2013-wilt-cuda-handbook'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
});

const c09 = planificar({
  id: 'memoria-unificada',
  titulo: 'Memoria unificada',
  pregunta:
    'Si uso `cudaMallocManaged` y no copio nada, ¿por qué el primer kernel tarda decenas de veces más que el segundo?',
  promesa:
    'Sabrás qué hace de verdad la memoria unificada (mover páginas cuando alguien las toca), cuánto cuesta cada movimiento en esta máquina, cómo evitarlo con prefetch y consejos, y qué cambia con HMM y con Grace Hopper.',
  bloques: ['Q', 'E'],
  temas: [
    {
      id: 'un-puntero-para-las-dos',
      compromiso:
        'Qué promete la memoria gestionada (`cudaMallocManaged`): un mismo puntero válido en la CPU y en la GPU, con el sistema decidiendo dónde vive cada página.',
    },
    {
      id: 'antes-de-pascal',
      compromiso:
        'Cómo funcionaba la memoria gestionada antes de Pascal, cuando el runtime devolvía todas las páginas a la GPU antes de cada kernel porque la GPU no sabía fallar en una página.',
    },
    {
      id: 'fallos-de-pagina-en-la-gpu',
      compromiso:
        'Qué ocurre desde Pascal cuando un hilo toca una página que no está en la GPU: fallo, migración y reintento, y por qué así el primer kernel tarda decenas de veces más que el segundo.',
    },
    {
      id: 'paginas-que-van-y-vuelven',
      compromiso:
        'Por qué cuando la CPU vuelve a tocar los datos las páginas regresan, cómo se adelanta el controlador (64 KiB, y después cada vez el doble) y qué cuesta tocar unas pocas.',
    },
    {
      id: 'prefetch-y-consejos',
      compromiso:
        'Cómo `cudaMemPrefetchAsync` convierte las migraciones en una copia de las de siempre, con viajes de 2 MiB, y qué hace cada consejo de `cudaMemAdvise` cuando la CPU y la GPU leen por turnos.',
    },
    {
      id: 'mas-memoria-de-la-que-hay',
      compromiso:
        'Qué pasa al pedir más memoria gestionada que la que queda en la GPU: funciona, y varias pasadas al mismo vector echan y traen páginas sin parar.',
    },
    {
      id: 'hmm',
      compromiso:
        'Qué es HMM: un kernel lee memoria de `malloc` sin que CUDA la haya asignado, como un árbol hecho con `new`, con un primer recorrido más caro que con memoria gestionada, y cómo se sabe si una máquina lo tiene.',
    },
    {
      id: 'cuatro-clases-de-memoria-unificada',
      compromiso:
        'Cómo se distinguen, por los atributos del dispositivo, los cuatro niveles de memoria unificada (limitada, solo gestionada, toda la memoria con coherencia por software y con coherencia por hardware).',
    },
    {
      id: 'grace-hopper-y-las-apu',
      compromiso:
        'Qué cambia cuando CPU y GPU comparten memoria o están unidas por NVLink-C2C con coherencia por hardware (Grace Hopper, MI300A), contado desde su documentación.',
    },
    {
      id: 'mito-21-memoria',
      compromiso:
        'Por qué la memoria unificada no elimina las transferencias, con la predicción, la medida y la traza que lo demuestran, y la otra mitad del mito (CUDA no compila cualquier C++) comprobada con el compilador.',
    },
    {
      id: 'cuando-usarla',
      compromiso:
        'En qué casos la memoria unificada ahorra trabajo sin coste (prototipos, estructuras con punteros, datos que no caben) y en cuáles conviene copiar o hacer prefetch explícito.',
    },
  ],
  prerrequisitos: ['cruzar-el-bus', 'fallos-de-pagina', 'traducir-direcciones'],
  dialogaCon: [
    'memoria-virtual',
    'archivos-en-memoria',
    'cpp-en-la-gpu',
    'streams-y-grafos',
    'de-dibujar-a-calcular',
  ],
  hitos: ['ms-2017-pascal-volta-unified-tensor-cores'],
  mitos: [21],
  laminas: ['lam-vida-de-una-pagina-gestionada', 'lam-cuatro-clases-de-memoria-unificada'],
  instrumentos: ['ins-coste-de-no-copiar'],
  terminos: [
    'memoria-gestionada',
    'migracion-de-paginas-a-la-gpu',
    'prefetch-de-memoria-gestionada',
    'hmm',
    'ats',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2016-nvidia-pascal-gp100-whitepaper',
    '17-2017-harris-unified-memory',
    '17-2022-choquette-hopper-in-depth',
    '17-2026-nvidia-cuda-runtime-api-13-5',
    '17-2026-nvidia-nsight-systems-guide',
  ],
  lecturas: ['17-2023-amd-cdna3-mi300-whitepaper'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
});

const c10 = planificar({
  id: 'streams-y-grafos',
  titulo: 'Solapar',
  pregunta:
    'Si mi kernel tarda 2,6 ms y las copias 40, ¿puedo copiar el siguiente trozo mientras calculo este?',
  promesa:
    'Sabrás repartir el trabajo en streams para que suban, calculen y bajen trozos a la vez, medir en el reloj de la GPU con eventos, quitar el coste de lanzar miles de kernels con un grafo y pedir memoria sin parar el dispositivo.',
  bloques: ['Q'],
  temas: [
    {
      id: 'que-es-un-stream',
      compromiso:
        'Qué es un stream (una cola en la que las operaciones se ejecutan en orden) y qué permite el hardware entre streams distintos.',
    },
    {
      id: 'el-stream-por-defecto',
      compromiso:
        'Por qué el stream por defecto heredado sincroniza con todos los demás, qué cambió el stream por defecto por hilo en CUDA 7 y para qué sirve `cudaStreamNonBlocking`.',
    },
    {
      id: 'subir-calcular-y-bajar-a-la-vez',
      compromiso:
        'Cómo se parte un trabajo en trozos y streams para solapar copias y cálculo, y por qué en este portátil 256 MiB pasan de 42 a 27 ms.',
    },
    {
      id: 'dos-motores-de-copia',
      compromiso:
        'Por qué tener un motor de copia para cada sentido permite subir y bajar a la vez, y por qué en el ejemplo medido casi toda la ganancia sale de ahí.',
    },
    {
      id: 'cuantos-trozos',
      compromiso:
        'Qué se gana y qué se paga al partir en más trozos (más solape, más costes fijos) y cómo se calcula el mínimo posible con las duraciones de cada operación.',
    },
    {
      id: 'eventos',
      compromiso:
        'Qué es un evento, cómo se mide con él en el reloj de la GPU y cómo hace que un stream espere a otro sin detener a la CPU.',
    },
    {
      id: 'kernels-a-la-vez',
      compromiso:
        'Cuándo dos kernels de streams distintos se ejecutan a la vez (dos kernels de un bloque: 16,1 ms en un stream, 8,1 en dos) y cuándo lo impiden los recursos del SM.',
    },
    {
      id: 'el-coste-de-lanzar',
      compromiso:
        'Cuánto cuesta lanzar un kernel y por qué con kernels de pocos microsegundos el lanzamiento pesa más que el cálculo.',
    },
    {
      id: 'grafos-cuda',
      compromiso:
        'Cómo un grafo CUDA describe una secuencia de operaciones una vez (a mano o capturando un stream), se instancia y se lanza de golpe, y por qué con kernels muy cortos baja el coste a menos de 1 µs.',
    },
    {
      id: 'reservar-en-orden',
      compromiso:
        'Por qué `cudaFree` espera a la GPU y cómo `cudaMallocAsync` y `cudaFreeAsync` piden memoria en el orden del stream con un pool, y qué pasa con ese pool cuando la CPU espera.',
    },
    {
      id: 'sincronizaciones-escondidas',
      compromiso:
        'Qué llamadas esperan sin decirlo (`cudaFree`, `cudaMemcpy` con streams normales, copias desde memoria paginable, el stream por defecto) y cómo se encuentran en una traza.',
    },
  ],
  prerrequisitos: ['cruzar-el-bus', 'primer-kernel'],
  dialogaCon: [
    'memoria-unificada',
    'futuros-y-pin',
    'grafo-del-fotograma',
    'varias-gpu',
    'particulas-en-gpu',
  ],
  laboratorios: [],
  laminas: ['lam-tres-colas-y-dos-motores'],
  instrumentos: ['ins-lanzar-o-grafo'],
  rayosx: [],
  terminos: [
    'stream-cuda',
    'stream-por-defecto',
    'evento-cuda',
    'grafo-cuda',
    'captura-de-stream',
    'asignador-ordenado-por-stream',
  ],
  fuentes: [
    '17-2012-harris-overlap-data-transfers',
    '17-2019-gray-cuda-graphs',
    '17-2021-brennan-stream-ordered-allocator',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cuda-runtime-api-13-5',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c11 = planificar({
  id: 'comunicacion-entre-hilos-de-gpu',
  titulo: 'Hilos que se pasan datos',
  pregunta:
    'Si millones de hilos tienen que sumar en el mismo contador, ¿cómo lo hago sin perder sumas y cuánto me va a costar?',
  promesa:
    'Sabrás pasar datos entre los hilos de un warp sin tocar memoria, elegir el patrón de atómicos que menos se estorba, sincronizar un bloque o la rejilla entera sin colgar el programa y explicar por qué una suma con atómicos de `float` cambia en cada ejecución.',
  bloques: ['Q', 'N'],
  temas: [
    {
      id: 'tres-niveles-para-cooperar',
      compromiso:
        'Qué pueden compartir y cómo se esperan los hilos de un mismo warp, de un mismo bloque y de bloques distintos, y por qué entre bloques solo quedan la memoria global y el final del kernel.',
    },
    {
      id: 'barreras-dentro-de-un-if',
      compromiso:
        'Por qué `__syncthreads()` dentro de una condición que no evalúan igual todos los hilos del bloque puede colgar el kernel, y qué añaden `__syncthreads_count`, `_and` y `_or`.',
    },
    {
      id: 'mascaras-y-syncwarp',
      compromiso:
        'Para qué es la máscara de las funciones `_sync`, por qué desaparecieron en CUDA 9 las primitivas que daban por hecho que el warp iba unido y qué hace `__syncwarp`.',
    },
    {
      id: 'leer-el-registro-de-otro-hilo',
      compromiso:
        'Cómo `__shfl_sync`, `__shfl_up_sync`, `__shfl_down_sync` y `__shfl_xor_sync` pasan un valor de un carril a otro sin memoria, y cómo se suma un warp entero en cinco rondas.',
    },
    {
      id: 'votar-en-un-warp',
      compromiso:
        'Qué devuelven `__ballot_sync`, `__any_sync`, `__all_sync` y `__activemask`, y por qué calcular la máscara dentro de la rama es un error que a veces funciona.',
    },
    {
      id: 'match-y-reduce',
      compromiso:
        'Cómo `__match_any_sync` agrupa los carriles que tienen el mismo valor y cómo `__reduce_add_sync` suma un warp en una sola instrucción `REDUX` en las GPU de capacidad 8.0 o más.',
    },
    {
      id: 'atomicos-de-la-gpu',
      compromiso:
        'Qué hacen `atomicAdd`, `atomicCAS` y los demás sobre memoria global y compartida, qué diferencia hay en el SASS entre un atómico que devuelve el valor (`ATOMG`) y otro que no (`RED`), y por qué la guía recomienda `cuda::atomic_ref`.',
    },
    {
      id: 'contencion',
      compromiso:
        'Por qué el coste de un atómico depende de cuántos hilos se pelean por la misma dirección o la misma línea, con varios repartos medidos aquí (de 0,4 a 31 ms para 67 millones de incrementos).',
    },
    {
      id: 'un-atomico-por-warp',
      compromiso:
        'Cómo se agrupan los incrementos de un warp en un solo atómico (a mano con `coalesced_threads()` o con `__match_any_sync`) y cómo el compilador lo hace solo cuando la dirección es la misma para todo el warp.',
    },
    {
      id: 'privatizar',
      compromiso:
        'Cómo se reduce la contención dando a cada bloque su copia en memoria compartida y juntando las copias al final, y qué cuesta en memoria y en trabajo extra.',
    },
    {
      id: 'cualquier-atomico-con-cas',
      compromiso:
        'Cómo se construye con un bucle de `atomicCAS` una operación atómica que el hardware no tiene, y por qué ese bucle se vuelve lento cuando hay mucha contención.',
    },
    {
      id: 'sumas-que-cambian-cada-vez',
      compromiso:
        'Por qué una suma con atómicos de `float` da un resultado distinto en cada ejecución (cinco ejecuciones, cinco resultados aquí) y qué opciones hay cuando hace falta que sea reproducible.',
    },
    {
      id: 'grupos-cooperativos',
      compromiso:
        'Cómo los grupos cooperativos (`thread_block`, `tiled_partition`, `coalesced_threads`) ponen nombre a un conjunto de hilos y permiten escribir funciones que dicen con quién se sincronizan.',
    },
    {
      id: 'sincronizar-la-rejilla',
      compromiso:
        'Por qué un bloque no puede esperar a otro en un kernel normal, cómo `grid.sync()` lo permite con un lanzamiento cooperativo y por qué falla si los bloques no caben a la vez (217 bloques aquí).',
    },
  ],
  prerrequisitos: ['memoria-compartida-de-gpu', 'simt', 'exclusion-mutua'],
  dialogaCon: [
    'sin-cerrojos',
    'patologias-concurrentes',
    'modelo-de-memoria-de-gpu',
    'reduccion',
    'scan-e-histograma',
  ],
  laminas: ['lam-mariposa-de-un-warp', 'lam-niveles-de-cooperacion'],
  instrumentos: ['ins-contencion-de-atomicos'],
  rayosx: ['rx-atomico-agregado'],
  terminos: [
    'shuffle-de-warp',
    'votacion-de-warp',
    'atomico-agregado-por-warp',
    'privatizacion',
    'grupo-cooperativo',
    'lanzamiento-cooperativo',
  ],
  fuentes: [
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2018-lin-warp-level-primitives',
    '17-2017-harris-cooperative-groups',
    '17-2023-cmu-15418-lec08-perf2',
    '17-2026-nvidia-floating-point-13-5',
  ],
  hiperaristas: ['he-concurrency-and-memory-models', 'he-gpu-cuda-simt-and-ai-kernels'],
});

const c12 = planificar({
  id: 'modelo-de-memoria-de-gpu',
  titulo: 'Qué ve un hilo de lo que escribe otro',
  pregunta:
    'Si un hilo escribe un dato y después levanta una bandera, ¿puede otro hilo de otro bloque ver la bandera levantada y el dato viejo?',
  promesa:
    'Sabrás qué permite y qué prohíbe el modelo de memoria de PTX, elegir el ámbito y el orden de cada atómico, poner la valla justa y leer en el SASS lo que cuesta, y comprobarlo todo con pruebas de tornasol ejecutadas en esta GPU.',
  bloques: ['Q', 'N'],
  temas: [
    {
      id: 'coherencia-y-consistencia',
      compromiso:
        'Qué diferencia hay entre coherencia (el orden de las escrituras en una misma dirección) y consistencia (lo que se ve de escrituras en direcciones distintas), con el ejemplo de la bandera y el dato.',
    },
    {
      id: 'l1-sin-coherencia',
      compromiso:
        'Por qué las L1 de los SM no son coherentes entre sí, qué hace la L2 común, por qué el controlador vacía las L1 entre kernels y qué cambia eso para dos bloques del mismo kernel.',
    },
    {
      id: 'pruebas-de-tornasol-en-la-gpu',
      compromiso:
        'Cómo se escriben y se ejecutan en la GPU las pruebas de paso de mensaje, búfer de escritura y lectura coherente, con muchas parejas de hilos a la vez y estrés de memoria para provocar los resultados raros.',
    },
    {
      id: 'lo-que-encontro-alglave',
      compromiso:
        'Qué comportamientos débiles midieron Alglave y sus coautores en 2015 en GPU de Fermi a Maxwell, por qué el cerrojo de «CUDA by Example» necesitaba vallas y qué corrigió NVIDIA después.',
    },
    {
      id: 'lo-que-se-ve-en-ada',
      compromiso:
        'Qué dieron esas pruebas en esta RTX 4070 (el aviso sin el dato, el cruce y el adelanto salen de cuando en cuando sin que el compilador haya movido nada, y dos lecturas de la misma variable no van hacia atrás) y por qué un cero no demuestra que algo esté prohibido.',
    },
    {
      id: 'el-compilador-tambien-reordena',
      compromiso:
        'Cómo ptxas adelanta la lectura corriente del dato a la lectura `relaxed` del aviso, cómo se queda en un salto a sí mismo un bucle que espera con una lectura corriente, y por qué lo primero se ve en el SASS y no en el PTX.',
    },
    {
      id: 'operaciones-debiles-y-fuertes',
      compromiso:
        'Qué es una operación débil y una fuerte en PTX, qué significa que dos operaciones sean moralmente fuertes y por qué los operadores de caché como `.ca` no cambian la consistencia.',
    },
    {
      id: 'ambitos',
      compromiso:
        'Qué ámbitos hay (hilo, bloque, clúster, GPU, sistema), cuál es el punto de coherencia de cada uno y por qué un atómico con ámbito de bloque no sirve para hablar con otro bloque.',
    },
    {
      id: 'vallas-en-la-gpu',
      compromiso:
        'Qué garantizan `__threadfence_block`, `__threadfence` y `__threadfence_system` y en qué se convierte cada una en el SASS de Ada (`MEMBAR`, `ERRBAR` y la invalidación de la L1).',
    },
    {
      id: 'release-y-acquire-en-la-gpu',
      compromiso:
        'Cómo se pasa un mensaje entre bloques con `cuda::atomic_ref` y orden release/acquire, y qué instrucciones pone el compilador en cada lado.',
    },
    {
      id: 'volatile-no-ordena',
      compromiso:
        'Por qué `volatile` en CUDA equivale a una operación relajada de ámbito de sistema, qué garantiza y por qué no sirve para ordenar un dato y una bandera.',
    },
    {
      id: 'el-modelo-formal-de-ptx',
      compromiso:
        'Qué dicen los seis axiomas del modelo de PTX, por qué no exige ausencia de carreras como C++ y cómo Lustig, Sahasrabuddhe y Giroux demostraron en 2019 que la traducción de C++ con ámbitos a PTX es correcta.',
    },
    {
      id: 'progreso-entre-bloques',
      compromiso:
        'Qué garantiza CUDA sobre el avance de los hilos (los de un mismo clúster o de una rejilla cooperativa avanzan, los de otros clústeres no) y por qué esperar a otro bloque puede colgar un kernel normal.',
    },
    {
      id: 'proxies-y-copias-asincronas',
      compromiso:
        'Qué son el proxy genérico y el asíncrono, por qué las copias de TMA y algunas operaciones de Tensor Cores necesitan una valla de proxy y qué pasa si falta, según la documentación de Hopper.',
    },
  ],
  prerrequisitos: ['comunicacion-entre-hilos-de-gpu', 'acquire-y-release'],
  dialogaCon: ['coherencia', 'ocurre-antes', 'modelos-de-memoria-reales', 'sin-cerrojos', 'de-cuda-a-sass'],
  hitos: ['ms-2015-gpu-memory-model-ptx-formal'],
  laminas: ['lam-l1-sin-coherencia', 'lam-ambitos-de-hilos'],
  instrumentos: ['ins-prueba-de-tornasol'],
  rayosx: ['rx-vallas-en-sass'],
  terminos: ['ambito-de-hilos', 'operacion-moralmente-fuerte', 'proxy-asincrono'],
  fuentes: [
    '17-2015-alglave-gpu-concurrency-weak-behaviours-asplos',
    '17-2019-lustig-formal-analysis-ptx-memory-model-asplos',
    '17-2026-nvidia-ptx-isa-9-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2023-cmu-15418-lec10-coherence',
    '17-2025-stanford-cs149-memory-consistency',
  ],
  lecturas: ['17-2025-stanford-cs149-cache-coherence'],
  hiperaristas: ['he-concurrency-and-memory-models'],
});

const c13 = planificar({
  id: 'de-cuda-a-sass',
  titulo: 'De CUDA a SASS',
  pregunta:
    '¿Qué mete nvcc en mi ejecutable, y por qué un programa que compilo hoy puede no arrancar en otra GPU o con otro controlador?',
  promesa:
    'Sabrás seguir un archivo `.cu` por todas las fases de nvcc, elegir arquitecturas virtuales y reales para que el programa arranque donde debe, compilar en tiempo de ejecución, escribir PTX en línea y leer el SASS que acaba ejecutando la GPU.',
  bloques: ['Q', 'L', 'T'],
  temas: [
    {
      id: 'las-fases-de-nvcc',
      compromiso:
        'Qué hace cada programa que lanza nvcc (preprocesador, `cudafe++`, `cicc`, `ptxas`, `fatbinary`, `nvlink` y el compilador del anfitrión) y qué archivo intermedio deja cada uno, visto con `--dryrun` y `--keep`.',
    },
    {
      id: 'ptx-una-gpu-virtual',
      compromiso:
        'Cómo está organizado un archivo PTX (versión, destino, entradas, registros virtuales, espacios de estado), cómo se lee un fragmento instrucción a instrucción y qué versión de PTX genera cada versión de CUDA (9.4 con nvcc 13.4).',
    },
    {
      id: 'sass-la-gpu-de-verdad',
      compromiso:
        'Qué es el SASS, por qué cambia en cada generación, por qué NVIDIA no publica su codificación y cómo se leen sus instrucciones más comunes (`S2R`, `IMAD`, `LDG`, `STG`, `EXIT`).',
    },
    {
      id: 'arquitecturas-virtuales-y-reales',
      compromiso:
        'Qué significan `compute_89` y `sm_89`, por qué una compilación usa siempre las dos y por qué conviene elegir la virtual tan baja y la real tan alta como se pueda.',
    },
    {
      id: 'los-sufijos-a-y-f',
      compromiso:
        'Qué añaden los destinos `sm_90a` y `sm_100f`, por qué el código para un destino con «a» no corre en la generación siguiente y qué instrucciones de Hopper y Blackwell solo existen así.',
    },
    {
      id: 'compatibilidad-binaria',
      compromiso:
        'En qué GPU carga un cubin según su capacidad de cómputo (dentro de la misma versión mayor y con menor igual o superior), con los casos `sm_86` y `sm_90` probados en esta 8.9.',
    },
    {
      id: 'ptx-hacia-delante-y-jit',
      compromiso:
        'Cómo el controlador compila PTX al cargar el programa, cuánto tarda (10,3 ms la primera vez, 0,14 ms con la caché llena) y cuándo se invalida esa caché.',
    },
    {
      id: 'el-controlador-tambien-cuenta',
      compromiso:
        'Por qué un PTX generado con un CUDA más nuevo que el controlador no carga (error 222 en esta máquina) y qué permite y qué no la compatibilidad entre versiones menores.',
    },
    {
      id: 'fatbinarios',
      compromiso:
        'Cómo un fatbinario guarda varias traducciones del mismo código, cómo elige el controlador la que usa al lanzar y cómo se lista su contenido con `cuobjdump`.',
    },
    {
      id: 'compilar-en-ejecucion',
      compromiso:
        'Cómo NVRTC compila código CUDA desde una cadena mientras el programa corre, cuándo conviene pedir PTX y cuándo CUBIN, y por qué aquí el PTX se rechaza y el CUBIN carga en 0,15 ms.',
    },
    {
      id: 'enlazar-codigo-de-dispositivo',
      compromiso:
        'Qué cambia con `-rdc` (código de dispositivo repartido en varios archivos), qué hace `nvlink` y para qué sirven el enlazado en tiempo de ejecución y la optimización al enlazar.',
    },
    {
      id: 'ptx-en-linea',
      compromiso:
        'Cómo se escribe PTX dentro de C++ con `asm`, qué significan las restricciones `r`, `l` o `f` y `volatile`, y cómo comprobar en el SASS qué ha quedado de ello.',
    },
    {
      id: 'leer-el-sass',
      compromiso:
        'Cómo se usan `cuobjdump -sass`, `nvdisasm` y `--dump-resource-usage` para saber qué instrucciones, registros y memoria usa un kernel, y qué diferencia hay entre las dos herramientas.',
    },
    {
      id: 'clang-tambien-compila-cuda',
      compromiso:
        'Cómo compila CUDA un compilador que no es de NVIDIA (clang 21 aquí), hasta qué versión de CUDA lo admite y qué PTX genera, y qué permite eso para otros lenguajes.',
    },
    {
      id: 'lo-que-admite-cuda-13-4',
      compromiso:
        'Qué arquitecturas acepta de verdad nvcc 13.4 (de `compute_75` a `compute_121`, sin Volta) y en qué se diferencia de lo que documenta CUDA 13.5, que es la versión de la biblioteca.',
    },
  ],
  prerrequisitos: ['primer-kernel', 'registros-de-gpu'],
  dialogaCon: [
    'bajar-a-llvm',
    'compilacion-jit',
    'leer-ensamblador',
    'modelo-de-memoria-de-gpu',
    'programar-por-teselas',
  ],
  laminas: ['lam-camino-de-nvcc', 'lam-dentro-de-un-fatbinario'],
  instrumentos: ['ins-que-arranca-donde'],
  rayosx: ['rx-ptx-en-linea'],
  terminos: [
    'arquitectura-virtual',
    'arquitectura-real',
    'fatbinario',
    'cubin',
    'compute-cache',
    'nvrtc',
    'ptx-en-linea',
  ],
  fuentes: [
    '17-2026-nvidia-nvcc-driver-13-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cuda-compatibility',
    '17-2026-nvidia-ptx-isa-9-5',
    '17-2026-nvidia-nvrtc-13-5',
    '17-2026-nvidia-cuda-binary-utilities-13-5',
    '17-2026-nvidia-inline-ptx-13-5',
    '17-2026-nvidia-cuda-13-5-release-notes',
    '17-2026-nvidia-cuda-driver-api-13-5',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c14 = planificar({
  id: 'cpp-en-la-gpu',
  titulo: 'Qué C++ se puede usar en un kernel',
  pregunta:
    'Si CUDA es C++, ¿por qué no puedo usar `std::vector` ni lanzar una excepción dentro de un kernel, y qué partes de C++ sí funcionan allí?',
  promesa:
    'Sabrás qué partes de C++ funcionan en el código de dispositivo, cuáles necesitan una opción o una condición y cuáles no existen y por qué, y qué hay en libcu++ para lo que falta.',
  bloques: ['Q', 'I', 'J'],
  temas: [
    {
      id: 'espacios-de-ejecucion-de-cada-funcion',
      compromiso:
        'Por qué el código de dispositivo solo puede llamar a funciones compiladas para el dispositivo y cómo lo comprueba nvcc, con el error literal de `std::vector::push_back` dentro de un kernel.',
    },
    {
      id: 'que-normas-acepta-nvcc',
      compromiso:
        'Qué dialectos de C++ acepta nvcc 13.4, qué cambia `--std` en la compilación del anfitrión y del dispositivo, y cómo se leen las tablas de rasgos admitidos de la guía.',
    },
    {
      id: 'lo-que-no-existe-en-la-gpu',
      compromiso:
        'Por qué no hay excepciones, `typeid`, `dynamic_cast`, corutinas ni `thread_local` en el código de dispositivo, y qué dice el compilador cuando se intentan.',
    },
    {
      id: 'constexpr-en-los-dos-lados',
      compromiso:
        'Cómo `--expt-relaxed-constexpr` deja usar en un kernel funciones `constexpr` de anfitrión, incluido `std::sort` de C++20 sobre un `std::array`, y por qué la opción se llama experimental.',
    },
    {
      id: 'lambdas-en-el-dispositivo',
      compromiso:
        'Cómo se escribe una lambda que se ejecuta en la GPU (`__device__` y `--extended-lambda`), cómo se pasa a un kernel plantilla y qué restricciones tiene su captura.',
    },
    {
      id: 'plantillas-y-conceptos',
      compromiso:
        'Por qué las plantillas, los conceptos y la metaprogramación funcionan igual en la GPU (se resuelven al compilar) y cómo se escribe un kernel genérico sobre el tipo de dato.',
    },
    {
      id: 'virtuales-en-la-gpu',
      compromiso:
        'Cuándo funcionan las funciones virtuales en un kernel (objeto construido en la GPU) y por qué copiar un objeto polimórfico desde la CPU acaba en «misaligned address».',
    },
    {
      id: 'new-y-malloc-en-un-kernel',
      compromiso:
        'Cómo asignan memoria `malloc` y `new` dentro de un kernel, de dónde sale el montón de 8 MiB, qué devuelven cuando se acaba y cómo se agranda con `cudaLimitMallocHeapSize`.',
    },
    {
      id: 'recursion-y-pila',
      compromiso:
        'Cuánta pila tiene cada hilo (1024 bytes por defecto aquí), cómo saber con `ptxas -v` cuánto ocupa cada marco de llamada y qué pasa cuando la recursión se pasa (acceso ilegal en la profundidad 10).',
    },
    {
      id: 'la-biblioteca-estandar-en-la-gpu',
      compromiso:
        'Qué es libcu++ (`cuda::std::`), qué partes de la biblioteca estándar implementa para anfitrión y dispositivo y qué añade propio de la GPU, como `cuda::atomic_ref` con ámbito.',
    },
    {
      id: 'mito-21-cpp',
      compromiso:
        'Por qué la idea de que CUDA ejecuta cualquier C++ es falsa, con la predicción, los cinco kernels de prueba y los mensajes del compilador que la desmienten.',
    },
    {
      id: 'printf-y-asserts',
      compromiso:
        'Cómo funcionan `printf` y `assert` dentro de un kernel, por qué lo que imprimen los bloques sale en cualquier orden y por qué, tras un `assert` fallido, todas las llamadas siguientes a CUDA devuelven «device-side assert triggered».',
    },
    {
      id: 'cuda-no-es-una-norma',
      compromiso:
        'Cómo define NVIDIA el dialecto CUDA C++ a través de su compilador y su guía al margen del comité ISO, qué otros compiladores lo aceptan además de nvcc y qué consecuencias tiene para llevar el código a otra GPU.',
    },
  ],
  prerrequisitos: ['de-cuda-a-sass'],
  dialogaCon: [
    'conceptos',
    'errores-y-excepciones',
    'herencia-y-despacho',
    'pedir-y-devolver-memoria',
    'memoria-unificada',
    'bibliotecas-de-gpu',
  ],
  laminas: ['lam-que-cpp-llega-a-la-gpu'],
  instrumentos: ['ins-pila-y-monton-del-dispositivo'],
  rayosx: ['rx-tabla-virtual-en-la-gpu'],
  terminos: ['libcudacxx', 'lambda-de-dispositivo', 'monton-del-dispositivo'],
  fuentes: ['17-2026-nvidia-cuda-programming-guide-13-5', '17-2026-nvidia-cccl-overview'],
  lecturas: ['17-2022-kirk-hwu-pmpp-4ed'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c15 = planificar({
  id: 'reduccion',
  titulo: 'Sumar un vector entre miles de hilos',
  pregunta:
    'Tengo 64 millones de enteros en la GPU y quiero su suma: ¿cómo la reparto entre los hilos, y por qué mi primera versión va casi al doble de tiempo que la de CUB?',
  promesa:
    'Sabrás escribir una reducción en la GPU en versiones sucesivas, medir cada una contra el techo de la memoria, explicar qué arregla cada paso y cuáles ya no importan en una GPU de hoy, y verificar el resultado cuando los números son de coma flotante.',
  bloques: ['Q', 'M', 'O'],
  temas: [
    {
      id: 'un-arbol-por-bloque',
      compromiso:
        'Cómo se suma un vector con un árbol dentro de cada bloque, por qué hace falta más de un lanzamiento (no hay barrera entre bloques) y cuántos niveles salen para 2^26 elementos.',
    },
    {
      id: 'medir-contra-el-techo',
      compromiso:
        'Por qué una reducción se mide en GB/s y no en operaciones (una suma por cada 4 bytes leídos) y cómo se compara cada versión con los 249 GB/s que lee esta GPU.',
    },
    {
      id: 'version-1-ramas-divergentes',
      compromiso:
        'Por qué la primera versión, con `tid % (2*s)`, deja warps con un solo carril activo, y cuánto tarda aquí con 16 y con 256 MiB.',
    },
    {
      id: 'version-2-conflictos-de-bancos',
      compromiso:
        'Cómo el índice a saltos quita la divergencia y trae conflictos de bancos en la memoria compartida, visto acceso a acceso.',
    },
    {
      id: 'version-3-direccionamiento-secuencial',
      compromiso:
        'Cómo recorrer el árbol del final hacia el principio quita a la vez la divergencia y los conflictos, y por qué deja la mitad de los hilos sin trabajo desde el primer paso.',
    },
    {
      id: 'version-4-sumar-al-cargar',
      compromiso:
        'Por qué hacer la primera suma al leer de memoria global ahorra la mitad de los bloques, y por qué es el último paso que se nota cuando los datos vienen de la memoria.',
    },
    {
      id: 'version-5-el-ultimo-warp',
      compromiso:
        'Qué ahorraba en 2007 desenrollar el último warp sin barreras, por qué depende de que los hilos de un warp vayan a la par, por qué eso dejó de estar garantizado con Volta y cómo se corrige con `__syncwarp`.',
    },
    {
      id: 'version-6-desenrollar-con-plantillas',
      compromiso:
        'Cómo una plantilla con el tamaño de bloque como parámetro deja al compilador quitar el bucle y las comprobaciones, y por qué aquí no cambia el tiempo.',
    },
    {
      id: 'version-7-varios-elementos-por-hilo',
      compromiso:
        'Qué dice el teorema de Brent sobre cuántos hilos usar, cómo se aplica con un bucle de paso de rejilla y cuántos bloques conviene lanzar en una GPU de 36 SM.',
    },
    {
      id: 'reducir-con-barajados',
      compromiso:
        'Cómo se suma dentro de un warp con `__shfl_down_sync` o `__reduce_add_sync` sin pasar por memoria compartida, y cómo un atómico por bloque deja la reducción en un solo lanzamiento.',
    },
    {
      id: 'cargas-anchas',
      compromiso:
        'Por qué leer `int4` (16 bytes por hilo) reduce instrucciones y cuándo se nota (con los datos en L2 sí, desde la memoria apenas).',
    },
    {
      id: 'la-l2-cambia-la-medida',
      compromiso:
        'Por qué los 16 MiB del ejemplo de 2007 caben en los 32 MiB de L2 de Ada, cómo se vacía la caché antes de medir y cómo cambian las conclusiones con 256 MiB.',
    },
    {
      id: 'de-30-veces-a-1-7',
      compromiso:
        'Por qué las siete versiones que en 2007 daban 30 veces dan aquí 1,7 veces desde la memoria: la GPU ha crecido mucho más en cálculo que en ancho de banda.',
    },
    {
      id: 'cub-y-thrust-para-reducir',
      compromiso:
        'Cómo se llama a `cub::DeviceReduce::Sum` (memoria temporal pedida antes) y a `thrust::reduce` (que devuelve el valor a la CPU), y qué cuesta cada forma frente a la mejor versión propia.',
    },
    {
      id: 'reducir-en-la-cpu-y-en-la-gpu',
      compromiso:
        'Cuánto tarda la misma suma en la CPU con uno y con 16 hilos, cuánto en la GPU con y sin la copia de los datos, y cuándo compensa llevarlos.',
    },
    {
      id: 'sumas-de-coma-flotante',
      compromiso:
        'Por qué cambiar el número de hilos por bloque cambia el resultado de una suma de `float`, por qué el árbol se acerca más al valor exacto que la suma en orden y por qué un atómico por bloque da un valor distinto en cada ejecución.',
    },
    {
      id: 'verificar-una-reduccion',
      compromiso:
        'Cómo se comprueba una reducción: igualdad exacta con enteros, tolerancia razonada con coma flotante frente a una referencia en `double`, y el sanitizador de carreras para lo que el resultado no enseña.',
    },
  ],
  prerrequisitos: ['comunicacion-entre-hilos-de-gpu', 'memoria-global-de-gpu'],
  dialogaCon: ['leyes-del-rendimiento', 'medir', 'simd', 'ocupacion-y-techos', 'bibliotecas-de-gpu'],
  laboratorios: ['lab12'],
  laminas: ['lam-siete-reducciones'],
  instrumentos: ['ins-tamano-y-techo'],
  rayosx: ['rx-reduccion-moderna-en-sass'],
  terminos: ['reduccion-paralela', 'cascada-de-algoritmos', 'programacion-sincrona-por-warp'],
  fuentes: [
    '17-2007-harris-reduction-cuda',
    '17-2018-lin-warp-level-primitives',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-floating-point-13-5',
    '17-2026-nvidia-cccl-overview',
  ],
  lecturas: ['17-2025-stanford-cs149-dataparallel'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-performance-microarch-simd-and-roofline'],
});

const c16 = planificar({
  id: 'scan-e-histograma',
  titulo: 'Sumas de prefijos, histogramas y ordenar',
  pregunta:
    'Si cada posición de la salida depende de todas las anteriores, ¿cómo calcula la GPU una suma de prefijos de 64 millones de enteros tan deprisa como copiarlos?',
  promesa:
    'Sabrás calcular sumas de prefijos en paralelo con varios algoritmos y medir qué trabajo y qué tráfico de memoria cuesta cada uno, contar en un histograma sin que los atómicos lo frenen y ordenar por radix juntando las dos cosas.',
  bloques: ['Q', 'M'],
  temas: [
    {
      id: 'que-es-una-suma-de-prefijos',
      compromiso:
        'Qué calcula una suma de prefijos inclusiva y exclusiva con cualquier operación asociativa, por qué la versión secuencial hace exactamente n sumas y para qué sirve (reparto de memoria, compactación, ordenación).',
    },
    {
      id: 'pasos-y-trabajo',
      compromiso:
        'Qué son el trabajo y la profundidad de un algoritmo paralelo, y por qué un algoritmo con menos pasos puede tardar más si hace más operaciones.',
    },
    {
      id: 'hillis-y-steele',
      compromiso:
        'Cómo funciona la suma de prefijos de Hillis y Steele (log₂ n pasos, O(n log n) sumas), por qué necesita doble búfer y cuánto tarda aquí sobre teselas de 1024 elementos.',
    },
    {
      id: 'subir-y-bajar-por-el-arbol',
      compromiso:
        'Cómo el algoritmo de Blelloch hace la suma de prefijos con O(n) sumas, subiendo por el árbol como una reducción y bajando para repartir los prefijos, con el relleno que evita los conflictos de bancos.',
    },
    {
      id: 'prefijos-dentro-de-un-warp',
      compromiso:
        'Cómo se calcula una suma de prefijos en un warp con `__shfl_up_sync` sin memoria compartida, y cómo se construye la de un bloque a partir de las de sus warps.',
    },
    {
      id: 'reducir-y-recorrer',
      compromiso:
        'Cómo se calcula la suma de prefijos de un vector de cualquier tamaño en tres lanzamientos (sumas por tesela, prefijo de las sumas, prefijo de cada tesela) y por qué mueve unos 3n datos.',
    },
    {
      id: 'mirar-atras-sin-esperar',
      compromiso:
        'Cómo el método de un solo paso de Merrill y Garland publica en cada tesela un agregado y un prefijo con banderas, por qué así mueve solo 2n datos y tarda lo mismo que una copia.',
    },
    {
      id: 'banderas-vallas-y-progreso',
      compromiso:
        'Qué valla hace falta entre el valor y la bandera de cada tesela, por qué un bloque que espera a otro no lanzado puede colgar la GPU y cómo lo evita un contador atómico que reparte las teselas en orden de llegada.',
    },
    {
      id: 'suma-segmentada',
      compromiso:
        'Cómo una suma de prefijos segmentada procesa muchas listas de tamaños distintos a la vez con una sola pasada y unas banderas de inicio de segmento.',
    },
    {
      id: 'compactar',
      compromiso:
        'Cómo se quitan elementos de un vector en paralelo con una suma de prefijos de banderas y un reparto (scatter), y por qué el resultado conserva el orden.',
    },
    {
      id: 'histograma-con-atomicos',
      compromiso:
        'Por qué un histograma con atómicos en memoria global tarda 22 ms con 2^26 valores uniformes y 31 ms si todos son iguales, mirando a qué direcciones van los atómicos.',
    },
    {
      id: 'histograma-privatizado',
      compromiso:
        'Cómo una copia del histograma en la memoria compartida de cada bloque, que se suma al final, lo deja en 0,52 ms, y qué hace la instrucción `ATOMS.POPC.INC` cuando varios carriles cuentan en la misma casilla.',
    },
    {
      id: 'ordenar-por-radix',
      compromiso:
        'Cómo ordena la GPU por radix, dígito a dígito con un histograma, una suma de prefijos y un reparto estable, y cuánta memoria de más necesita.',
    },
    {
      id: 'ordenar-en-la-cpu-y-en-la-gpu',
      compromiso:
        'Cuánto tarda ordenar 2^24 claves con CUB, con Thrust y con `std::sort` en un hilo de la CPU, y por qué aquí la copia de los datos no cambia quién gana, al revés que en la reducción.',
    },
    {
      id: 'cub-y-thrust-para-prefijos',
      compromiso:
        'Cómo se llaman `cub::DeviceScan`, `cub::DeviceHistogram` y `cub::DeviceRadixSort`, por qué piden la memoria temporal en una primera llamada y cuándo basta con Thrust.',
    },
  ],
  prerrequisitos: ['reduccion'],
  dialogaCon: [
    'consultas-de-intervalo',
    'ordenar',
    'patrones-paralelos',
    'modelo-de-memoria-de-gpu',
    'particulas-en-gpu',
  ],
  hitos: ['ms-1990-blelloch-parallel-scan'],
  laminas: ['lam-dos-arboles-de-prefijos', 'lam-mirar-atras'],
  instrumentos: ['ins-histograma-y-contencion'],
  rayosx: ['rx-histograma-en-sass'],
  terminos: [
    'suma-de-prefijos-paralela',
    'eficiencia-en-trabajo',
    'mirar-atras-desacoplado',
    'suma-de-prefijos-segmentada',
    'compactacion-de-flujo',
  ],
  fuentes: [
    '17-1990-blelloch-prefix-sums',
    '17-2007-harris-sengupta-owens-scan',
    '15_lib_2007_nvidia_gpugems3_ch39_parallel_prefix_sum_scan_cuda',
    '17-2016-merrill-garland-decoupled-lookback-scan',
    '17-2025-stanford-cs149-dataparallel',
    '17-2026-nvidia-cuda-programming-guide-13-5',
  ],
  lecturas: ['17-2026-nvidia-cccl-overview'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-dsa-and-cache-conscious-layouts'],
});

const c17 = planificar({
  id: 'multiplicar-matrices',
  titulo: 'Multiplicar matrices en la GPU',
  pregunta:
    'Mi multiplicación de matrices en CUDA va a 170 GFLOP/s y cuBLAS a 13 000, con la misma GPU y las mismas matrices: ¿qué hace cuBLAS que yo no hago?',
  promesa:
    'Sabrás llevar una multiplicación de matrices desde la versión ingenua hasta el 85 % de cuBLAS en pasos medidos, explicar con la reutilización de datos por qué ayuda cada paso y reconocer la misma jerarquía de teselas en CUTLASS.',
  bloques: ['Q', 'O', 'M'],
  temas: [
    {
      id: 'cuentas-de-una-gemm',
      compromiso:
        'Cuántas operaciones y cuántos bytes tiene una GEMM de 4096 × 4096, cuántas veces se usa cada número y por qué el límite depende de cuántas veces se vuelve a leer cada dato.',
    },
    {
      id: 'version-ingenua',
      compromiso:
        'Cómo se escribe la multiplicación con un hilo por resultado, por qué tarda 808 ms si `threadIdx.x` recorre filas y 117 ms si recorre columnas, mirando qué lee cada warp.',
    },
    {
      id: 'teselas-en-memoria-compartida',
      compromiso:
        'Cómo cada bloque carga teselas de A y B en memoria compartida y las reutiliza, y por qué esta versión apenas mejora: cada FFMA sigue pidiendo una lectura de memoria compartida.',
    },
    {
      id: 'varios-resultados-por-hilo',
      compromiso:
        'Cómo calcular ocho resultados por hilo reutiliza en registros un valor de B para ocho operaciones, y por qué el tiempo baja de 83 a 29 ms.',
    },
    {
      id: 'producto-exterior-en-registros',
      compromiso:
        'Cómo una tesela de 8 × 8 resultados por hilo convierte cada paso de K en un producto exterior de dos vectores en registros, con 16 FFMA por cada carga de memoria compartida.',
    },
    {
      id: 'cargas-de-16-bytes-y-traspuesta',
      compromiso:
        'Por qué leer `float4` de memoria global y guardar A traspuesta en memoria compartida reduce instrucciones de carga, y cómo se ve en el SASS (`LDG.E.128`, `LDS.128`).',
    },
    {
      id: 'registros-frente-a-ocupacion-en-gemm',
      compromiso:
        'Por qué las mejores versiones usan 128 registros por hilo y aceptan pocos warps por SM, y cómo el doble búfer de CUTLASS solapa las cargas con el cálculo para compensarlo.',
    },
    {
      id: 'la-jerarquia-de-teselas',
      compromiso:
        'Cómo se organiza una GEMM en teselas de bloque, de warp y de hilo, según la arquitectura de CUTLASS, y qué decide el tamaño de cada nivel.',
    },
    {
      id: 'orden-de-los-bloques-y-l2',
      compromiso:
        'Por qué el orden en que se lanzan los bloques cambia cuántas teselas se reutilizan desde la L2 (rasterización), y cuándo se parte K entre bloques porque el problema es pequeño.',
    },
    {
      id: 'cublas-por-dentro',
      compromiso:
        'Cómo se llama a `cublasSgemm` con matrices guardadas por filas, por qué cuBLAS tiene cientos de kernels y elige uno según el tamaño, y cómo verlo con Nsight Systems.',
    },
    {
      id: 'el-techo-de-esta-gpu',
      compromiso:
        'Cuál es el techo de FP32 que se mide aquí con un kernel de FFMA, por qué cambia con la frecuencia y la temperatura de un portátil y qué porcentaje alcanza cada versión.',
    },
    {
      id: 'verificar-una-gemm',
      compromiso:
        'Cómo se comprueba una multiplicación contra cuBLAS, por qué aquí todas las versiones FP32 coinciden bit a bit (mismo orden y FMA) y qué error relativo da TF32.',
    },
    {
      id: 'un-adelanto-de-tf32',
      compromiso:
        'Qué cambia al pedir a cuBLAS el modo TF32 (6,5 ms frente a 10,3, con un error relativo de 8,7·10⁻⁵) y por qué eso lleva a las unidades de matrices del capítulo siguiente.',
    },
    {
      id: 'cuando-escribir-tu-gemm',
      compromiso:
        'Cuándo tiene sentido escribir una multiplicación propia (fusionar operaciones, formas raras, aprender) y cuándo llamar a cuBLAS o a CUTLASS.',
    },
  ],
  prerrequisitos: ['memoria-compartida-de-gpu', 'registros-de-gpu', 'reduccion'],
  dialogaCon: [
    'bloques-y-teselas',
    'simd-a-mano',
    'leyes-del-rendimiento',
    'tensor-cores',
    'ocupacion-y-techos',
    'bibliotecas-de-gpu',
  ],
  hitos: ['ms-2022-nvidia-cccl-cutlass-matmul-worklog'],
  laboratorios: ['lab12'],
  laminas: ['lam-de-808-a-10-ms'],
  instrumentos: ['ins-reutilizacion-por-tesela'],
  rayosx: ['rx-producto-exterior-en-sass'],
  terminos: ['gemm', 'tesela-de-bloque', 'tesela-de-warp', 'tesela-de-hilo', 'reparto-de-k'],
  fuentes: [
    '17-2022-boehm-cuda-matmul-worklog',
    '17-2026-nvidia-cutlass-efficient-gemm',
    '17-2026-nvidia-cublas-13-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
  ],
  lecturas: ['17-2026-nvidia-cutlass-cute-quickstart', '17-2008-volkov-demmel-gpus-dense-la-sc08'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-performance-microarch-simd-and-roofline'],
});

const c18 = planificar({
  id: 'tensor-cores',
  titulo: 'Las unidades de multiplicar matrices',
  pregunta:
    'Mi GPU anuncia 180 billones de operaciones por segundo, pero mi kernel de FP32 no pasa de 14: ¿de dónde sale esa cifra y qué tengo que cambiar para usarla?',
  promesa:
    'Sabrás qué hace una unidad de matrices, cómo se programa con `wmma` y con `mma.sync`, qué caudal y qué precisión da cada formato en esta GPU medidos aquí, y qué cambian Hopper y Blackwell aunque no se puedan medir en ella.',
  bloques: ['Q', 'A', 'O'],
  temas: [
    {
      id: 'por-que-una-instruccion-de-matrices',
      compromiso:
        'Por qué hacer un producto de teselas en una sola instrucción ahorra casi todo el coste de leer, decodificar y mover operandos que paga cada FFMA, con las estimaciones de sobrecoste de las clases de Stanford.',
    },
    {
      id: 'una-mma-en-un-warp',
      compromiso:
        'Qué calcula `mma.m16n8k16`, cómo se reparten entre los 32 carriles los trozos de A, B y C y por qué la instrucción la ejecuta el warp entero a la vez.',
    },
    {
      id: 'wmma-y-mma-sync',
      compromiso:
        'Cómo se usan los fragmentos de `wmma` desde C++ y las instrucciones `mma.sync` desde PTX, qué limita cada interfaz y en qué SASS acaban (`HMMA`, `IMMA`, `QMMA`).',
    },
    {
      id: 'formatos-de-coma-flotante-pequenos',
      compromiso:
        'Cómo son FP16, BF16, TF32, FP8 (e4m3 y e5m2), FP6 y FP4: bits de exponente y de mantisa, mayor número representable y separación entre números cerca de 1.',
    },
    {
      id: 'caudal-por-formato',
      compromiso:
        'Cuánto da cada formato en esta GPU medido con `mma.sync` (de 22,9 TFLOP/s con TF32 a 182 con FP8), y por qué en una GeForce acumular en FP32 va a la mitad que en FP16.',
    },
    {
      id: 'precision-mixta',
      compromiso:
        'Qué significa multiplicar en un formato y acumular en otro, por qué acumular en FP16 da aquí un error mil veces mayor que en FP32 y cómo desborda cuando la suma se acerca a 65 504.',
    },
    {
      id: 'la-escalera-con-tensor-cores',
      compromiso:
        'Cómo una multiplicación de matrices con `wmma` pasa de 6,9 TFLOP/s a 29 con teselas en memoria compartida, y qué le falta para llegar a los 44 de cuBLAS.',
    },
    {
      id: 'llamar-a-cublas-en-fp16',
      compromiso:
        'Cómo se elige con `cublasGemmEx` el formato de entrada, de salida y de cálculo, qué es el modo TF32 y qué combinación conviene según el error que se acepte.',
    },
    {
      id: 'medir-una-unidad-de-matrices',
      compromiso:
        'Cómo se mide la latencia y el caudal de una instrucción de matrices con microbenchmarks (ILP, warps por SM, calentar la GPU), siguiendo el método de Sun y de Jarmusch.',
    },
    {
      id: 'wgmma-en-hopper',
      compromiso:
        'Qué cambia `wgmma` en Hopper (cuatro warps juntos, operandos en memoria compartida, ejecución asíncrona con grupos que se esperan) según la documentación, sin medirlo aquí.',
    },
    {
      id: 'tcgen05-y-tmem-en-blackwell',
      compromiso:
        'Qué cambian en Blackwell `tcgen05` (lanzada por un solo hilo), la memoria de tensores TMEM y los formatos FP4 y FP6, según PTX ISA y los microbenchmarks de Jarmusch, sin medirlo aquí.',
    },
    {
      id: 'casi-todo-el-calculo-esta-ahi',
      compromiso:
        'Por qué en una GPU de centro de datos casi todas las operaciones por segundo están en las unidades de matrices y qué hay que reescribir de un programa para usarlas.',
    },
    {
      id: 'verificar-con-formatos-pequenos',
      compromiso:
        'Cómo se comprueba un resultado calculado en FP16 o FP8: referencia en `double`, error relativo al tamaño típico del resultado y pruebas con datos de un solo signo para ver el desbordamiento.',
    },
  ],
  prerrequisitos: ['multiplicar-matrices'],
  dialogaCon: [
    'coma-flotante',
    'simd',
    'de-dibujar-a-calcular',
    'tensor-cores-y-atencion',
    'bibliotecas-de-gpu',
  ],
  hitos: ['ms-2025-jarmusch-blackwell-microbenchmarks'],
  laminas: ['lam-una-mma-en-un-warp'],
  instrumentos: ['ins-formatos-de-coma-flotante'],
  rayosx: ['rx-hmma-en-sass'],
  terminos: [
    'tensor-core',
    'precision-mixta',
    'fragmento-de-matriz',
    'tf32',
    'fp8',
    'grupo-de-warps',
    'memoria-de-tensores',
  ],
  fuentes: [
    '17-2025-stanford-cs149-accelerators-tensor-cores',
    '17-2022-sun-dissecting-tensor-cores',
    '17-2022-nvidia-ada-lovelace-whitepaper',
    '17-2026-nvidia-ptx-isa-9-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cublas-13-5',
    '17-2025-jarmusch-dissecting-blackwell-microbenchmarks',
    '17-2025-jarmusch-blackwell-architectural-analysis',
  ],
  lecturas: [
    '17-2024-nvidia-blackwell-brief',
    '17-2025-nvidia-rtx-blackwell-whitepaper',
    '17-2026-nvidia-blackwell-tuning-guide-13-5',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-performance-microarch-simd-and-roofline'],
});

const c19 = planificar({
  id: 'tensor-cores-y-atencion',
  titulo: 'La atención sin escribir la matriz entera',
  pregunta:
    'Con 65 536 posiciones mi capa de atención pide 16 GiB para una matriz intermedia y la GPU tiene 8: ¿cómo la calcula FlashAttention sin guardarla?',
  promesa:
    'Sabrás contar cuántos bytes mueve la atención estándar y por qué es la memoria y no el cálculo lo que la frena, escribir una versión fusionada con softmax en línea que no guarda la matriz intermedia y explicar qué añadió cada versión de FlashAttention y qué toma PagedAttention de la memoria virtual.',
  bloques: ['Q', 'O', 'E'],
  temas: [
    {
      id: 'la-atencion-en-tres-pasos',
      compromiso:
        'Qué calcula una capa de atención (QKᵀ, softmax por filas y producto por V), qué tamaño tiene cada matriz y cuánta memoria pide la intermedia para N = 4096, 32 768 y 65 536.',
    },
    {
      id: 'contar-bytes-y-no-operaciones',
      compromiso:
        'Por qué en la versión estándar medida aquí la softmax, que casi no calcula, se lleva 58 de los 97 ms: lee y escribe la matriz N × N entera.',
    },
    {
      id: 'softmax-en-linea',
      compromiso:
        'Cómo se calcula una softmax por partes llevando un máximo y una suma que se corrigen al llegar cada tesela, y por qué el resultado es el mismo que el de la softmax completa.',
    },
    {
      id: 'una-atencion-fusionada',
      compromiso:
        'Cómo se escribe una atención fusionada que recorre K y V por teselas en memoria compartida y nunca escribe la matriz intermedia, con su tiempo medido y su diferencia con la estándar (1,5·10⁻⁷).',
    },
    {
      id: 'el-teorema-de-los-accesos',
      compromiso:
        'Qué dice el teorema de Dao sobre los accesos a HBM de la atención estándar (Θ(Nd + N²)) y de FlashAttention (Θ(N²d²/M)), y qué papel tiene el tamaño de la memoria del SM.',
    },
    {
      id: 'cuando-fusionar-pierde',
      compromiso:
        'Por qué la versión fusionada pierde con N pequeño (16 bloques para 36 SM) y gana a partir de 32 768, y qué tiene que ver con la ocupación.',
    },
    {
      id: 'flashattention-2',
      compromiso:
        'Qué cambió FlashAttention-2: repartir una misma cabeza entre bloques, repartir el trabajo entre warps para no pasar por memoria compartida y quitar operaciones que no son multiplicaciones de matrices.',
    },
    {
      id: 'flashattention-3-en-hopper',
      compromiso:
        'Qué añade FlashAttention-3 en Hopper (warps productores y consumidores, TMA, `wgmma` asíncrona, FP8 con escalado por bloques) y qué cifras da su artículo, sin medirlo aquí.',
    },
    {
      id: 'atencion-con-tensor-cores',
      compromiso:
        'Cómo pasan las dos multiplicaciones de la atención a las unidades de matrices en FP16 o FP8 y por qué la softmax se queda en las unidades de FP32.',
    },
    {
      id: 'la-cache-de-claves-y-valores',
      compromiso:
        'Qué guarda la caché de claves y valores al generar texto, cuánto crece por cada posición y por qué asignarla entera de una vez para cada petición desperdicia memoria.',
    },
    {
      id: 'pagedattention',
      compromiso:
        'Cómo PagedAttention guarda esa caché en bloques fijos con una tabla de bloques, igual que la memoria virtual guarda páginas, y qué gana con eso (casi nada de memoria perdida y bloques compartidos entre peticiones).',
    },
    {
      id: 'la-misma-idea-en-otra-escala',
      compromiso:
        'Cómo la atención fusionada repite la idea de las teselas de la multiplicación de matrices y de los bloques de la caché de la CPU: mover menos datos entre niveles de memoria.',
    },
  ],
  prerrequisitos: ['tensor-cores', 'scan-e-histograma'],
  dialogaCon: [
    'traducir-direcciones',
    'bloques-y-teselas',
    'leyes-del-rendimiento',
    'programar-por-teselas',
    'ocupacion-y-techos',
  ],
  hitos: ['ms-2024-flashattention-pagedattention-hopper-blackwell'],
  laboratorios: ['lab12'],
  laminas: ['lam-softmax-en-linea'],
  instrumentos: ['ins-memoria-de-la-atencion'],
  rayosx: ['rx-paginas-de-la-cache-kv'],
  terminos: [
    'atencion',
    'softmax-en-linea',
    'atencion-fusionada',
    'cache-de-claves-y-valores',
    'atencion-paginada',
  ],
  fuentes: [
    '17-2022-dao-flashattention',
    '17-2023-dao-flashattention2',
    '17-2024-shah-flashattention3-hopper',
    '17-2023-kwon-pagedattention-vllm-sosp',
  ],
  lecturas: ['17-2026-openai-triton-flashattention-tutorial'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-full-stack-memory-and-ownership'],
});

const c20 = planificar({
  id: 'ocupacion-y-techos',
  titulo: 'Ocupación, latencia y techos',
  pregunta:
    'El perfilador dice que mi kernel solo usa un tercio de los warps que caben en el SM, pero es el más rápido que tengo: ¿cuántos hilos necesito de verdad, y cómo sé qué me limita?',
  promesa:
    'Sabrás calcular con la ley de Little cuántas operaciones y cuántos bytes tienen que estar en vuelo en esta GPU, conseguirlos con más warps o con más trabajo independiente por hilo, colocar cada kernel en el gráfico de techos medido aquí y reconocer las ondas de bloques y el reparto desigual.',
  bloques: ['Q', 'O', 'T'],
  temas: [
    {
      id: 'little-en-la-gpu',
      compromiso:
        'Cómo se aplica la ley de Little a la GPU: con la latencia de una FFMA medida aquí (4,44 ciclos) y cuatro instrucciones de warp por ciclo en cada SM salen entre 16 y 18 operaciones en vuelo por SM.',
    },
    {
      id: 'mas-warps-o-mas-cadenas',
      compromiso:
        'Por qué 16 warps con una cadena de operaciones y 4 warps con cuatro cadenas independientes dan lo mismo (17,7 frente a 17,8 TFLOP/s medidos), y qué cuesta cada manera en registros.',
    },
    {
      id: 'bytes-en-vuelo-para-llenar-el-bus',
      compromiso:
        'Cuántos bytes hay que tener pedidos a la vez para llenar el bus (unos 72 KiB en esta GPU) y por qué un warp por SM copiando cuatro `float4` por hilo llega a 220 GB/s, igual que 16 warps copiando un `float`.',
    },
    {
      id: 'ocupacion-teorica-y-alcanzada',
      compromiso:
        'Cómo se calcula la ocupación teórica a partir de registros, memoria compartida e hilos por bloque, qué API la da sin perfilador y qué mide la alcanzada.',
    },
    {
      id: 'los-limites-de-cada-arquitectura',
      compromiso:
        'Qué cambia de Turing a Ada, Hopper y Blackwell en warps, bloques, registros y memoria compartida por SM según las guías de ajuste, y cómo cambia con eso la cuenta de la ocupación.',
    },
    {
      id: 'mas-ocupacion-no-es-mas-velocidad',
      compromiso:
        'Por qué la GEMM más rápida medida aquí corre con un 33 % de ocupación y las que tienen el 67 % van más lentas, con el argumento de Volkov de 2010 y la frase de la guía de Nsight Compute que lo contradice.',
    },
    {
      id: 'la-cuspide-de-volkov',
      compromiso:
        'Qué es el comportamiento en cúspide de la tesis de Volkov: con una intensidad aritmética intermedia hacen falta más warps que con muy poca o con mucha.',
    },
    {
      id: 'el-grafico-de-techos-de-esta-gpu',
      compromiso:
        'Cómo se mide el gráfico de techos de esta GPU con un kernel de intensidad variable (232 GB/s, unos 21 TFLOP/s, punto de equilibrio cerca de 90 FLOP por byte) y cómo se lee.',
    },
    {
      id: 'cada-kernel-en-su-sitio',
      compromiso:
        'Dónde caen en ese gráfico la reducción, la suma de prefijos, el histograma, las seis GEMM y la atención medidas aquí, qué techo limita a cada uno y cuánto les falta.',
    },
    {
      id: 'techos-por-niveles',
      compromiso:
        'Qué añade el modelo de techos jerárquico de Yang (un techo por cada nivel: L1, L2 y DRAM) y qué contadores hacen falta para dibujarlo.',
    },
    {
      id: 'ondas-de-bloques',
      compromiso:
        'Por qué 37 bloques de 1024 hilos tardan el doble que 36 en una GPU de 36 SM, y cómo se elige el tamaño de la rejilla para que la última onda no quede casi vacía.',
    },
    {
      id: 'trabajo-desigual',
      compromiso:
        'Cómo el planificador de bloques reparte el trabajo de forma dinámica, y por qué partir un trabajo desigual en bloques más pequeños lo hace casi dos veces más rápido (2,06 frente a 1,14 ms medidos).',
    },
    {
      id: 'latencias-de-cada-instruccion',
      compromiso:
        'Cómo miden los microbenchmarks de Ampere y Hopper la latencia de cada instrucción, y cómo se repite aquí la de FFMA con `clock64`.',
    },
    {
      id: 'perfilar-con-nsight-compute',
      compromiso:
        'Qué secciones de Nsight Compute responden a qué pregunta (velocidad respecto al máximo, ocupación, techos, causas de espera), qué permisos pide el controlador para leer contadores y qué hacer cuando no se tienen.',
    },
    {
      id: 'un-orden-para-optimizar',
      compromiso:
        'En qué orden se mira un kernel lento: tiempo total, bytes y operaciones, techo que lo limita, paralelismo en vuelo y, solo al final, la ocupación.',
    },
  ],
  prerrequisitos: ['registros-de-gpu', 'multiplicar-matrices'],
  dialogaCon: [
    'leyes-del-rendimiento',
    'perfilar',
    'robo-de-trabajo',
    'reduccion',
    'scan-e-histograma',
    'tensor-cores-y-atencion',
  ],
  laboratorios: ['lab12'],
  laminas: ['lam-dos-maneras-de-esperar'],
  instrumentos: ['ins-bytes-en-vuelo'],
  rayosx: ['rx-ondas-de-bloques'],
  terminos: [
    'ocupacion-teorica',
    'ocupacion-alcanzada',
    'bytes-en-vuelo',
    'onda-de-bloques',
    'roofline-jerarquico',
  ],
  fuentes: [
    '17-2010-volkov-lower-occupancy',
    '17-2016-volkov-latency-hiding-thesis',
    '17-2020-yang-hierarchical-roofline-gpus-nersc',
    '17-2026-nvidia-nsight-kernel-profiling-guide',
    '17-2026-nvidia-nsight-compute-guide',
    '17-2026-nvidia-ada-tuning-guide-13-5',
    '17-2026-nvidia-hopper-tuning-guide-13-5',
    '17-2026-nvidia-turing-tuning-guide-13-5',
    '17-2022-abdelkhalik-demystifying-ampere',
    '17-2024-luo-dissecting-hopper-gpu',
  ],
  lecturas: [
    '17-2008-ryoo-kirk-hwu-optimization-cuda-ppopp',
    '17-2023-cmu-15418-lec07-perf1',
    '17-2025-stanford-cs149-perf-locality',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-performance-microarch-simd-and-roofline'],
});

const c21 = planificar({
  id: 'bibliotecas-de-gpu',
  titulo: 'Las bibliotecas de CUDA',
  pregunta:
    'Necesito una FFT, números aleatorios y resolver un sistema lineal en la GPU: ¿uso cuFFT, cuRAND y cuSOLVER o lo escribo yo, y cómo sé si de verdad gano algo?',
  promesa:
    'Sabrás llamar a cuBLAS, cuFFT, cuRAND, cuSPARSE, cuSOLVER y cuDNN como están pensadas (manejadores, planes, descriptores y espacios de trabajo), medir qué ganan con las copias incluidas, elegir la precisión sabiendo que aquí FP64 va a 1/64 de FP32, y reconocer cuándo un kernel propio les gana.',
  bloques: ['Q', 'M', 'S'],
  temas: [
    {
      id: 'el-mapa-de-las-bibliotecas',
      compromiso:
        'Qué resuelve cada biblioteca de CUDA (cuBLAS, cuFFT, cuRAND, cuSPARSE, cuSOLVER, cuDNN, CUB y Thrust) y qué tienen en común: el manejador, el stream asociado y los datos ya en la GPU.',
    },
    {
      id: 'planes-y-manejadores',
      compromiso:
        'Qué se paga una vez y qué en cada llamada: el plan de cuFFT (12,8 ms frente a 3,5 de la transformada), la puesta en marcha de cada generador de cuRAND y los espacios de trabajo que pide cuSOLVER.',
    },
    {
      id: 'cufft-frente-a-fftw',
      compromiso:
        'Cuánto tarda en cuFFT una FFT de 2²⁴ puntos, cuánto más con las copias, y a qué velocidad tendría que ir una CPU con FFTW para empatar con el bus.',
    },
    {
      id: 'numeros-aleatorios-en-paralelo',
      compromiso:
        'Cómo generan números aleatorios miles de hilos sin pisarse: generadores con estado por hilo, generadores basados en contador como Philox y secuencias cuasialeatorias como Sobol, con su caudal medido.',
    },
    {
      id: 'formatos-dispersos',
      compromiso:
        'Cómo se guarda una matriz dispersa en CSR y en COO, cuánto ocupa frente a la densa (176 MiB frente a 64 TiB en el laplaciano medido) y qué operaciones da cuSPARSE.',
    },
    {
      id: 'spmv-regular-y-desigual',
      compromiso:
        'Por qué un kernel CSR de un hilo por fila empata con cuSPARSE en una matriz regular y pierde por 2,2 cuando unas pocas filas son muy largas.',
    },
    {
      id: 'factorizar-con-cusolver',
      compromiso:
        'Cómo se factoriza y se resuelve un sistema con `getrf` y `getrs`, qué es el pivote, qué devuelve `info` y cuánto tarda una LU de 4096 en `float` y en `double`.',
    },
    {
      id: 'el-precio-del-double',
      compromiso:
        'Por qué en esta GPU FP64 va a 1/64 de FP32 y en una H100 a la mitad, qué dice la tabla 33 de la guía y qué implica para elegir precisión en álgebra lineal (DGEMM a 311 GFLOP/s medidos).',
    },
    {
      id: 'funciones-matematicas-rapidas',
      compromiso:
        'Qué error tienen `sinf` y `__sinf`, `expf` y `__expf` medidos sobre 2²⁴ puntos, por qué la cota de `__sinf` es absoluta y qué cambia exactamente `--use_fast_math`.',
    },
    {
      id: 'cudnn-y-los-grafos-de-operaciones',
      compromiso:
        'Cómo describe cuDNN una red como grafo de operaciones que un motor de fusión convierte en kernels, incluida la atención fusionada, y por qué sus resultados con Tensor Cores no son idénticos a los escalares.',
    },
    {
      id: 'lo-que-una-llamada-no-puede-fusionar',
      compromiso:
        'Por qué dos llamadas seguidas a bibliotecas leen y escriben memoria global entre medias, y cómo lo evitan las retrollamadas de cuFFT y la fusión de cuDNN.',
    },
    {
      id: 'escribir-el-kernel-propio',
      compromiso:
        'Con qué criterio se decide escribir un kernel propio: fusión de varios pasos, tamaños pequeños donde pesa el lanzamiento, formatos que la biblioteca no admite y medir siempre contra ella.',
    },
  ],
  prerrequisitos: ['multiplicar-matrices', 'cruzar-el-bus'],
  dialogaCon: [
    'coma-flotante',
    'grafos',
    'tensor-cores',
    'tensor-cores-y-atencion',
    'scan-e-histograma',
    'programar-por-teselas',
  ],
  laminas: ['lam-plan-y-ejecucion'],
  instrumentos: ['ins-cuando-compensa-la-gpu'],
  rayosx: ['rx-csr-desigual'],
  terminos: [
    'plan-de-fft',
    'manejador-de-biblioteca',
    'generador-basado-en-contador',
    'funcion-intrinseca-de-cuda',
  ],
  fuentes: [
    '17-2026-nvidia-cufft-13-5',
    '17-2026-nvidia-curand-13-5',
    '17-2026-nvidia-cusparse-13-5',
    '17-2026-nvidia-cusolver-13-5',
    '17-2026-nvidia-cudnn-core-concepts',
    '17-2026-nvidia-cudnn-graph-api',
    '17-2026-nvidia-cuda-math-api-13-5',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cublas-13-5',
  ],
  lecturas: ['17-2026-nvidia-cccl-overview'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c22 = planificar({
  id: 'programar-por-teselas',
  titulo: 'Escribir kernels por teselas sin bajar a cada hilo',
  pregunta:
    'Mi multiplicación de matrices en CUDA tiene trescientas líneas y la de Triton cuarenta: ¿qué hace por mí el compilador de Triton, y qué sigo teniendo que decidir yo?',
  promesa:
    'Sabrás leer un kernel de Triton, de CuTe y de ThunderKittens al lado del mismo kernel en CUDA, decir qué decide en cada caso el programador y qué el compilador o la biblioteca, y medir en esta GPU una de esas decisiones: el orden de los bloques frente a la L2.',
  bloques: ['Q', 'L', 'O'],
  temas: [
    {
      id: 'de-hilos-a-teselas',
      compromiso:
        'Qué cambia al escribir lo que hace un bloque con teselas enteras en vez de lo que hace un hilo, y por qué los kernels rápidos de CUDA ya estaban organizados por teselas aunque el lenguaje no lo dijera.',
    },
    {
      id: 'el-modelo-de-triton',
      compromiso:
        'Cómo es un programa de Triton: una instancia por bloque, punteros a teselas, máscaras en los bordes y operaciones como `tl.load`, `tl.dot` y `tl.store`, según el artículo de Tillet y los tutoriales.',
    },
    {
      id: 'lo-que-decide-el-compilador-de-triton',
      compromiso:
        'Qué hace el compilador de Triton que en CUDA hace el programador: teselado jerárquico, agrupación de accesos, asignación de memoria compartida, barreras y copias asíncronas por etapas.',
    },
    {
      id: 'la-multiplicacion-en-triton',
      compromiso:
        'Cómo se escribe en Triton la multiplicación de matrices del tutorial, línea a línea frente a las versiones CUDA de `multiplicar-matrices`.',
    },
    {
      id: 'el-orden-de-los-bloques-medido',
      compromiso:
        'Por qué recorrer los bloques en grupos de filas reutiliza mejor la L2, medido aquí con la multiplicación con teselas de FP16: de 43,2 a 33,4 ms con n = 8192.',
    },
    {
      id: 'ajuste-automatico',
      compromiso:
        'Cómo prueba Triton varias configuraciones (tamaño de tesela, etapas, warps) y se queda con la más rápida para cada tamaño, y qué riesgo tiene medir con datos que no son los reales.',
    },
    {
      id: 'la-atencion-en-triton',
      compromiso:
        'Cómo queda la atención fusionada de `tensor-cores-y-atencion` escrita en Triton siguiendo FlashAttention-2.',
    },
    {
      id: 'layouts-de-cute',
      compromiso:
        'Qué es un layout de CuTe (una forma y unos pasos que llevan de coordenadas a posiciones) y cómo se componen layouts para describir el reparto de una tesela entre hilos.',
    },
    {
      id: 'thunderkittens',
      compromiso:
        'Qué da ThunderKittens en cada nivel: teselas de 16 × 16 en registros y en memoria compartida para un warp, una plantilla de cargar, calcular, guardar y terminar para el bloque, y bloques persistentes para la rejilla.',
    },
    {
      id: 'las-mismas-ideas-en-amd',
      compromiso:
        'Qué cambia HipKittens para las GPU de AMD (ocho grupos de hilos en ping-pong, reparto consciente de los chiplets) y qué conclusión saca: las primitivas valen, los algoritmos hay que repensarlos.',
    },
    {
      id: 'separar-que-y-como',
      compromiso:
        'Cómo Halide separa lo que se calcula del orden en que se recorre (teselas, vectores, hilos), qué tiene en común con las configuraciones que prueba Triton y qué se ha intentado al dejar que un modelo de lenguaje escriba kernels (KernelBench), según la lección 13 de CS149.',
    },
    {
      id: 'cuando-usar-cada-nivel',
      compromiso:
        'Cuándo conviene CUDA a mano, una biblioteca, CuTe o CUTLASS, Triton o ThunderKittens, según cuánto control hace falta, qué hardware hay que cubrir y quién mantendrá el código.',
    },
  ],
  prerrequisitos: ['tensor-cores-y-atencion'],
  dialogaCon: ['generar-codigo', 'bajar-a-llvm', 'bibliotecas-de-gpu', 'mas-alla-de-cuda', 'de-cuda-a-sass'],
  laminas: ['lam-el-mismo-kernel-tres-veces'],
  instrumentos: ['ins-orden-de-los-bloques'],
  rayosx: ['rx-de-triton-a-ptx'],
  terminos: [
    'programacion-por-teselas',
    'triton',
    'layout-de-cute',
    'ajuste-automatico',
    'orden-agrupado-de-bloques',
  ],
  fuentes: [
    '17-2019-tillet-kung-cox-triton-mapl',
    '17-2026-openai-triton-overview',
    '17-2026-openai-triton-matmul-tutorial',
    '17-2026-openai-triton-flashattention-tutorial',
    '17-2024-spector-thunderkittens-stanford',
    '17-2025-stanford-hipkittens-amd-kernels',
  ],
  lecturas: ['17-2026-nvidia-cutlass-cute-quickstart', '17-2025-stanford-cs149-ai-gpu-opt'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
});

const c23 = planificar({
  id: 'varias-gpu',
  titulo: 'Repartir el trabajo entre varias GPU',
  pregunta:
    'Mi modelo no cabe en los 8 GB de mi GPU y entrenarlo en una sola tardaría semanas: ¿cómo se reparte entre varias, qué se mandan entre ellas y cuánto cuesta mandarlo?',
  promesa:
    'Sabrás repartir un entrenamiento por datos, por tensores o por etapas, decir qué operación colectiva pide cada reparto, calcular cuánto tarda un AllReduce según el enlace entre GPU, explicar qué hacen P2P, NVLink, GPUDirect RDMA, NCCL y MIG, y repartir un trabajo real entre la CPU y la GPU de esta máquina midiendo dónde está el equilibrio.',
  bloques: ['Q', 'N', 'F'],
  temas: [
    {
      id: 'cuando-una-gpu-no-basta',
      compromiso:
        'Cuánta memoria pide entrenar un modelo según ZeRO (16 bytes por parámetro con Adam en precisión mixta, unos 120 GB para 7500 millones) y cuánto tiempo, y por qué eso obliga a usar varias GPU.',
    },
    {
      id: 'copias-y-accesos-entre-gpu',
      compromiso:
        'Cómo copia datos una GPU a otra (`cudaMemcpyPeer`) y cuándo un kernel puede leer directamente la memoria de otra GPU, según la topología PCIe o NVLink que describe la guía.',
    },
    {
      id: 'nvlink-y-nvswitch',
      compromiso:
        'Qué caudal da NVLink según la guía de Hopper (18 enlaces NVLink, 900 GB/s sumando los dos sentidos), qué añade un conmutador NVSwitch y cómo se compara con el PCIe medido aquí.',
    },
    {
      id: 'gpudirect-rdma',
      compromiso:
        'Cómo una tarjeta de red lee y escribe la memoria de la GPU sin pasar por la memoria de la CPU, con qué piezas de PCI Express y qué hace falta en el controlador.',
    },
    {
      id: 'las-operaciones-colectivas',
      compromiso:
        'Qué hacen Broadcast, Reduce, AllReduce, AllGather, ReduceScatter y AlltoAll, y por qué un AllReduce equivale a un ReduceScatter seguido de un AllGather.',
    },
    {
      id: 'cuanto-cuesta-un-allreduce',
      compromiso:
        'Cómo se calcula el coste de un AllReduce con el modelo de latencia y caudal de Eijkhout, y qué sale para 1 GiB entre 8 GPU con el PCIe medido aquí y con el NVLink documentado.',
    },
    {
      id: 'nccl',
      compromiso:
        'Cómo se usa NCCL: comunicadores y rangos, colectivas encoladas en un stream, envíos punto a punto y la elección entre anillo y árbol.',
    },
    {
      id: 'paralelismo-de-datos-y-zero',
      compromiso:
        'Cómo funciona entrenar con una copia del modelo en cada GPU y sumar gradientes, y cómo ZeRO reparte el estado del optimizador, los gradientes y los parámetros para dividir la memoria por 4, por 8 o por el número de GPU.',
    },
    {
      id: 'partir-las-matrices-como-megatron',
      compromiso:
        'Cómo Megatron-LM parte cada multiplicación de matrices de un transformador primero por columnas y luego por filas, para que cada capa necesite solo dos AllReduce a la ida y dos a la vuelta.',
    },
    {
      id: 'repartir-por-etapas',
      compromiso:
        'Cómo se reparte un modelo por capas entre GPU que se pasan las activaciones, por qué aparecen huecos al empezar y al terminar cada lote, y cómo se combinan los tres repartos en un mismo entrenamiento.',
    },
    {
      id: 'calcular-mientras-se-comunica',
      compromiso:
        'Por qué hay que solapar la comunicación con el cálculo, cómo se hace con streams y con kernels que comunican por dentro, siguiendo ParallelKittens, y qué ganan según sus autores.',
    },
    {
      id: 'partir-una-gpu-con-mig',
      compromiso:
        'Qué hace MIG al partir una GPU de centro de datos en hasta siete instancias aisladas, en qué GPU existe y por qué no está en esta.',
    },
    {
      id: 'la-cpu-y-la-gpu-a-la-vez',
      compromiso:
        'Cómo se reparte un trabajo entre la CPU y la GPU de esta máquina con los datos en la memoria del anfitrión, y por qué el mejor reparto es el que hace que los dos acaben a la vez, contando las copias.',
    },
    {
      id: 'repartir-sobre-la-marcha',
      compromiso:
        'Por qué un reparto fijo entre dispositivos se estropea cuando cambia la velocidad de uno de ellos (aquí, el enlace PCIe al cambiar de estado la GPU) y cómo se reparte el trabajo por trozos a quien quede libre.',
    },
  ],
  prerrequisitos: ['streams-y-grafos', 'reduccion'],
  dialogaCon: [
    'robo-de-trabajo',
    'concurrencia-y-paralelismo',
    'cruzar-el-bus',
    'tensor-cores-y-atencion',
    'particulas-en-gpu',
  ],
  hitos: ['ms-2019-megatron-distributed-gpu-training'],
  laminas: ['lam-cinco-colectivas'],
  instrumentos: ['ins-coste-de-un-allreduce'],
  rayosx: ['rx-cpu-y-gpu-a-la-vez'],
  terminos: [
    'operacion-colectiva',
    'allreduce',
    'nvswitch',
    'gpudirect-rdma',
    'nccl',
    'paralelismo-de-tensores',
    'paralelismo-por-etapas',
    'mig',
  ],
  fuentes: [
    '17-2019-shoeybi-megatron-lm-tensor-parallelism',
    '17-2020-rajbhandari-zero-sc20',
    '17-2026-nvidia-nccl-overview',
    '17-2026-nvidia-nccl-collectives-guide',
    '17-2026-nvidia-nccl-communicators-guide',
    '17-2026-nvidia-nccl-p2p-guide',
    '17-2026-nvidia-gpudirect-rdma-13-5',
    '17-2026-nvidia-mig-user-guide',
    '17-2026-nvidia-hopper-tuning-guide-13-5',
    '17-2025-eijkhout-intro-hpc-vol1',
    '17-2025-stanford-cs149-ai-datacenter-multi-gpu',
    '17-2026-nvidia-cuda-programming-guide-13-5',
  ],
  lecturas: [
    '17-2026-nvidia-nccl-env-reference',
    '17-2025-stanford-parallelkittens-multi-gpu',
    '17-2023-cmu-15418-lec21-parallel-dl',
    '17-2025-eijkhout-parallel-programming',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-concurrency-and-memory-models'],
});

const c24 = planificar({
  id: 'mas-alla-de-cuda',
  titulo: 'Programar la GPU sin CUDA',
  pregunta:
    'Mi código CUDA solo funciona en tarjetas de NVIDIA: ¿qué tengo que cambiar para que corra en una GPU de AMD, en un Mac o en una página web, y qué pierdo por el camino?',
  promesa:
    'Sabrás qué es cada alternativa a CUDA (HIP, OpenCL, SYCL, OpenMP, OpenACC, Vulkan con SPIR-V, WebGPU con WGSL y Metal), reconocer las mismas piezas con otros nombres, portar un kernel sin dar por hecho el tamaño del warp y comprobar en esta máquina qué ejecuta de verdad cada pila.',
  bloques: ['Q', 'K', 'L'],
  temas: [
    {
      id: 'cuda-es-de-una-empresa',
      compromiso:
        'Qué significa que CUDA sea de una empresa y no una norma (ni ISO ni de Khronos): quién decide qué cambia, en qué hardware corre y qué normas abiertas existen para lo mismo.',
    },
    {
      id: 'las-mismas-piezas-con-otros-nombres',
      compromiso:
        'Cómo se llaman la rejilla, el bloque, el warp, la memoria compartida y la barrera en HIP, OpenCL, SYCL, Vulkan, WGSL, Metal, OpenMP y OpenACC.',
    },
    {
      id: 'hip-y-hipify',
      compromiso:
        'Qué es HIP, cómo traducen `hipify-clang` y `hipify-perl` un programa CUDA y qué no se traduce solo: el tamaño del warp, las funciones de warp y las instrucciones en línea.',
    },
    {
      id: 'gpu-de-amd-por-dentro',
      compromiso:
        'Cómo es una GPU CDNA 3 de AMD según su ISA: frentes de onda de 64, instrucciones para toda la fila y para cada hilo, memoria local de grupo y matrices con MFMA, y qué cambia al llevar allí los kernels de CUDA.',
    },
    {
      id: 'opencl',
      compromiso:
        'Cómo se escribe y se lanza un kernel OpenCL (plataforma, contexto, cola, programa compilado en ejecución) y qué hace opcional OpenCL 3.0 respecto a 2.x.',
    },
    {
      id: 'opencl-en-esta-gpu',
      compromiso:
        'Qué devuelve el OpenCL de NVIDIA probado aquí: OpenCL C 1.2, sin SPIR-V y con un PTX 9.2 para sm_89 como binario, y por qué la misma suma tiene más instrucciones que en CUDA.',
    },
    {
      id: 'sycl-y-una-sola-fuente',
      compromiso:
        'Qué es SYCL 2020: C++ de una sola fuente con colas, búferes y memoria compartida unificada, qué aporta DPC++ y qué depende de cada implementación.',
    },
    {
      id: 'directivas-openmp-y-openacc',
      compromiso:
        'Cómo se manda un bucle a la GPU con directivas de OpenMP 6.0 (`target`, `teams`, `distribute`) y de OpenACC (gang, worker, vector), y qué decide el compilador por ti.',
    },
    {
      id: 'spir-v-el-intermedio-comun',
      compromiso:
        'Qué es SPIR-V y para qué sirve, cómo lo genera clang desde OpenCL C (medido aquí: 1368 bytes), en qué se diferencian el de OpenCL y el de Vulkan, y qué pasa al dárselo al OpenCL de NVIDIA.',
    },
    {
      id: 'calculo-en-vulkan-webgpu-y-metal',
      compromiso:
        'Cómo se calcula con las APIs gráficas: tuberías de cálculo y `vkCmdDispatch` en Vulkan, `@compute` y `@workgroup_size` en WGSL, y «threadgroups» y «SIMD-groups» en Metal.',
    },
    {
      id: 'tres-procesadores-en-esta-maquina',
      compromiso:
        'Qué dispositivos de cálculo ve Vulkan en esta máquina (la GPU discreta, la GPU integrada del Ryzen y la CPU), y por qué un kernel que da por hecho 32 hilos por subgrupo pierde la mitad de la suma en el que tiene 64.',
    },
    {
      id: 'atarse-a-una-gpu-a-proposito',
      compromiso:
        'Qué hizo DeepSeek-V3 con FP8, con 20 SM dedicados a la comunicación y con PTX escrito a mano, y cuándo merece la pena atarse a una GPU concreta.',
    },
    {
      id: 'elegir-sin-catalogo',
      compromiso:
        'Cómo elegir entre estas opciones según el hardware que haya que cubrir, el código que ya existe, las bibliotecas que hacen falta y quién lo va a mantener.',
    },
  ],
  prerrequisitos: ['de-cuda-a-sass', 'comunicacion-entre-hilos-de-gpu'],
  dialogaCon: [
    'programar-por-teselas',
    'bibliotecas-de-gpu',
    'del-triangulo-al-pixel',
    'dibujo-dirigido-por-gpu',
    'cpp-en-la-gpu',
  ],
  hitos: ['ms-2023-dpc-sycl-open-heterogeneous', 'ms-2025-deepseek-triton-open-gpu-ecosystems'],
  laminas: ['lam-mismas-piezas-otros-nombres'],
  instrumentos: ['ins-tres-procesadores-en-una-maquina'],
  terminos: ['hip', 'opencl', 'sycl', 'spir-v', 'wgsl', 'subgrupo', 'frente-de-onda'],
  fuentes: [
    '17-2026-amd-rocm-hip-porting',
    '17-2026-amd-rocm-hip-model',
    '17-2024-amd-mi300-cdna3-isa',
    '17-2025-khronos-sycl-2020-spec',
    '17-2026-khronos-opencl-3-0-spec',
    '17-2025-khronos-spirv-unified-spec',
    '17-2026-khronos-vulkan-compute-spec',
    '17-2026-w3c-wgsl-spec',
    '17-2025-apple-metal-shading-language-spec',
    '17-2024-openmp-6-0-spec',
    '17-2022-openacc-3-3-spec',
    '17-2024-deepseek-v3-fp8-ptx-codesign',
    '17-2025-stanford-hipkittens-amd-kernels',
    '17-2026-nvidia-cuda-programming-guide-13-5',
  ],
  lecturas: [
    '17-2023-reinders-data-parallel-cpp-sycl-2ed',
    '17-2026-khronos-opencl-c-3-0-spec',
    '17-2026-openacc-tr26-1-spec',
  ],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels', 'he-game-engines-graphics-and-dod-ecs'],
});

const c25 = planificar({
  id: 'particulas-en-gpu',
  titulo: 'Las partículas en la GPU',
  pregunta:
    'Mi simulación de partículas ya va con 16 hilos y SIMD en la CPU: si la paso a la GPU, ¿qué puedo esperar contando las copias, y cómo compruebo que calcula exactamente lo mismo?',
  promesa:
    'Sabrás llevar la versión con rejilla del proyecto de partículas a la GPU (ordenar por celdas, reunir, buscar inicios, un hilo por partícula), medir el tiempo de cada paso y el total con copias, y conseguir los mismos bits que la CPU, sabiendo qué opción del compilador los rompe.',
  bloques: ['Q', 'P', 'O', 'T'],
  temas: [
    {
      id: 'el-modelo-y-la-version-de-partida',
      compromiso:
        'Qué modelo de partículas se simula (caja 2D, fuerza de corto alcance en r², gravedad, paredes, Euler semiimplícito en `float`, con las constantes y el orden de operaciones fijados en el volumen 6) y por qué la versión de partida es P1, la de la rejilla.',
    },
    {
      id: 'construir-la-rejilla-en-paralelo',
      compromiso:
        'Por qué la rejilla no se construye en la GPU con listas y cerrojos, sino calculando la celda de cada partícula, ordenando por celda y buscando dónde empieza cada una, con las cinco soluciones de la lección 8 de CMU.',
    },
    {
      id: 'una-ordenacion-estable',
      compromiso:
        'Por qué hace falta que la ordenación por celdas sea estable, y por qué el radix de CUB da el mismo orden que el reparto por recuento de la CPU.',
    },
    {
      id: 'un-hilo-por-particula',
      compromiso:
        'Cómo recorre cada hilo sus 9 celdas vecinas en el mismo orden que la CPU, por qué eso deja las sumas en el mismo orden y qué accesos a memoria hace.',
    },
    {
      id: 'donde-va-el-tiempo-de-un-paso',
      compromiso:
        'Cuánto tarda cada kernel de un paso con un millón de partículas (unos 0,2 ms las fuerzas, casi lo mismo reunir y 0,13 ordenar) y cuál conviene mejorar primero.',
    },
    {
      id: 'tiempos-totales-con-copias',
      compromiso:
        'Cuánto tarda la simulación entera con las copias de ida y vuelta, y cuánto si la CPU necesita las posiciones en cada paso para dibujarlas (cerca del doble por paso con un millón), y cómo se tapa parte de la copia con el paso siguiente.',
    },
    {
      id: 'contra-que-cpu-se-compara',
      compromiso:
        'Cómo se compara con honradez contra la CPU: qué versión del volumen 6 hay que poner al lado (P1, P8 o P9), con qué N y qué densidad, qué diferencia cabe esperar por lo que puede dar cada máquina y cuándo la CPU de un hilo hace parecer enorme la ganancia.',
    },
    {
      id: 'los-mismos-bits',
      compromiso:
        'Cómo se comprueba que la GPU da exactamente los mismos bits que la CPU tras 100 pasos mediante la huella SHA-256 del volcado canónico ordenado por identificador, y qué deja de cumplirse si cambia el orden de las sumas.',
    },
    {
      id: 'la-fma-que-rompe-la-igualdad',
      compromiso:
        'Por qué la opción por defecto de nvcc, que fusiona `a*b+c` en FMA, hace que 11 918 de 16 384 partículas difieran tras un solo paso, y cómo se evita con `-ffp-contract=off` en la CPU y `--fmad=false` en nvcc, o con FMA explícita en las dos máquinas.',
    },
    {
      id: 'caos-y-tolerancias',
      compromiso:
        'Por qué una diferencia de un ulp crece con los pasos, qué se compara entonces en simulaciones largas (partículas dentro de la caja, número constante, energía) y cuándo vale una tolerancia en vez de los mismos bits.',
    },
    {
      id: 'todos-los-pares-con-teselas',
      compromiso:
        'Cómo calcula Nyland, Harris y Prins el problema de N cuerpos de todos los pares con teselas de p × p en memoria compartida, por qué llega a más de 200 GFLOP/s en una GPU de 2007 y por qué la rejilla hace menos trabajo con fuerzas de corto alcance.',
    },
    {
      id: 'la-tercera-ley-en-la-gpu',
      compromiso:
        'Qué haría falta para usar la tercera ley de Newton en la GPU (atómicos o coloreado de celdas), qué ahorra y por qué cambia los bits.',
    },
    {
      id: 'repartir-con-la-cpu-y-dibujar',
      compromiso:
        'Cómo encaja la simulación con el dibujo del volumen 7 sin copiar las posiciones a la CPU en cada paso, y qué parte del trabajo podría quedarse en la CPU.',
    },
  ],
  prerrequisitos: ['particulas-en-cpu', 'scan-e-histograma', 'cruzar-el-bus'],
  dialogaCon: [
    'ordenar',
    'coma-flotante',
    'varias-gpu',
    'dibujo-dirigido-por-gpu',
    'comunicacion-entre-hilos-de-gpu',
  ],
  laminas: ['lam-un-paso-en-la-gpu'],
  instrumentos: ['ins-particulas-cpu-y-gpu'],
  rayosx: ['rx-fma-o-no'],
  terminos: ['lista-de-celdas', 'contraccion-fma'],
  fuentes: [
    '17-2007-nyland-harris-prins-nbody-cuda',
    '17-2023-cmu-15418-lec08-perf2',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    '17-2026-nvidia-cccl-overview',
    '17-2010-lee-debunking-100x-gpu-cpu-isca',
    'amd-2023-sog-zen4-57647',
    '04-especificacion-2025-gcc-optimize-strict-aliasing',
  ],
  hilos: ['particulas'],
  hiperaristas: [
    'he-gpu-cuda-simt-and-ai-kernels',
    'he-game-engines-graphics-and-dod-ecs',
    'he-dsa-and-cache-conscious-layouts',
  ],
});

const c26 = planificar({
  id: 'viaje-de-una-suma',
  titulo: 'Todo lo que pasa en una suma',
  pregunta:
    '¿Qué pasa de verdad cuando escribo `s += x[i]`, y por qué el mismo total sale con otros bits en Python, en C con hilos y en la GPU?',
  promesa:
    'Seguirás una sola suma, la vuelta diez millones de un bucle, desde el texto del programa hasta los transistores que la hacen y de vuelta a la pantalla. Después la verás en Java, en Python, en la GPU y entre muchas máquinas, y sabrás de dónde sale cada diferencia de tiempo y de bits.',
  bloques: ['Q', 'A', 'C', 'F', 'K', 'L', 'O'],
  temas: [
    {
      id: 'la-suma-que-se-sigue',
      compromiso:
        'Qué suma se sigue: la vuelta diez millones de un bucle que suma 2²⁴ números `float` de la forma k/2²⁴, los del capítulo de la reducción, generados igual en C, Java, Python y CUDA, con un total exacto conocido que permite contar el error de cada resultado.',
    },
    {
      id: 'del-texto-al-arbol',
      compromiso:
        'Cómo `s += x[i]` pasa de caracteres a fichas (`+=` es una sola) y a un nodo del árbol de Clang con sus conversiones de lvalue a rvalue, que son las lecturas de la memoria.',
    },
    {
      id: 'el-tipo-elige-la-suma',
      compromiso:
        'Por qué el mismo signo `+` es una instrucción distinta para `int`, `float` y `double`, y por qué en Python se decide durante la ejecución mirando el tipo de cada objeto.',
    },
    {
      id: 'la-suma-en-cada-intermedio',
      compromiso:
        'Cómo queda la suma en cada representación intermedia (`fadd` en LLVM y en la JVM, `BINARY_OP` y `BINARY_OP_ADD_FLOAT` en CPython, `OpFAdd` en SPIR-V, `add.f32` en PTX) y con qué número la escribe cada una en su archivo.',
    },
    {
      id: 'la-instruccion-que-suma',
      compromiso:
        'Qué instrucción ejecuta el procesador, `addss` en cuatro bytes, qué dice cada uno y qué hacen las otras tres del bucle.',
    },
    {
      id: 'latencia-y-caudal-del-sumador',
      compromiso:
        'Cuánto tarda el sumador de la CPU con una cadena dependiente (tres ciclos) y con seis independientes (medio ciclo por suma), y por qué es la misma ley de Little que obliga a la GPU a tener miles de hilos.',
    },
    {
      id: 'dentro-del-sumador',
      compromiso:
        'Qué pasos da el hardware para sumar dos `float` (alinear, sumar y redondear), seguidos con los bits de `x[10000000]` en un sumador hecho con 2116 NAND que suma la lista entera y da los mismos bits que el procesador.',
    },
    {
      id: 'de-vuelta-a-la-pantalla',
      compromiso:
        'Cómo vuelve el total desde `xmm0` hasta los ojos: el registro acordado para devolver un `float`, su paso a texto decimal, la llamada `write` y el terminal que pinta cada letra.',
    },
    {
      id: 'el-orden-cambia-los-bits',
      compromiso:
        'Por qué la misma lista da un error de 1223 en orden, 17 con 16 carriles, −21 con ocho trozos y menos de uno por parejas, y por qué el mismo orden da los mismos bits en C, en Java y en un sumador hecho a mano.',
    },
    {
      id: 'permiso-para-reordenar',
      compromiso:
        'Por qué GCC no vectoriza una suma de `float` sin permiso, qué permiso da `#pragma omp simd reduction`, y por qué con ocho hilos el mismo programa da dos resultados distintos en doscientas veces.',
    },
    {
      id: 'los-datos-tienen-que-llegar',
      compromiso:
        'De dónde sale el número: los 16 384 fallos de página de la primera escritura, la línea en la que viaja y el circuito que la pide por adelantado cuando se lee en orden.',
    },
    {
      id: 'la-suma-en-un-interprete',
      compromiso:
        'Qué hace CPython en cada vuelta con objetos `float` de 64 bits, por qué tarda decenas de veces más que C y por qué con estos datos da el valor exacto.',
    },
    {
      id: 'la-suma-en-la-jvm',
      compromiso:
        'Cómo la JVM pasa del bytecode `fadd` interpretado a código compilado en caliente, por qué da los mismos bits que C y por qué la especificación no le deja reordenar.',
    },
    {
      id: 'la-suma-en-la-gpu',
      compromiso:
        'Cómo suma la GPU la lista por parejas, qué hilo de qué bloque coge el número diez millones, por qué el bloque cae en un SM distinto cada vez y el total no cambia, y por qué con un atómico según llegan sí cambia.',
    },
    {
      id: 'cuando-la-copia-decide',
      compromiso:
        'Por qué llevar la lista a la GPU cuesta unas quince veces más que sumarla allí, y qué tiene que pasar para que merezca la pena el viaje.',
    },
    {
      id: 'sumar-entre-muchas-maquinas',
      compromiso:
        'Cómo se suma cuando los datos están repartidos entre varias GPU (AllReduce) o entre muchas máquinas (MapReduce), y por qué el problema del orden y de los bits sigue ahí.',
    },
    {
      id: 'la-energia-de-una-suma',
      compromiso:
        'Cuánta energía gasta una operación de coma flotante (unos 20 pJ) frente a traer 64 bits de la DRAM (unos 1200 pJ), según la lección 20 de CMU, y qué consecuencias tiene para el diseño de un programa.',
    },
    {
      id: 'una-maquina-con-varios-procesadores',
      compromiso:
        'Por qué los sistemas actuales mezclan núcleos de latencia, núcleos de caudal y unidades fijas, cuánto ganan en rendimiento por vatio y qué trabajo dejan al programador.',
    },
    {
      id: 'la-suma-de-1936-a-hoy',
      compromiso:
        'Cómo ha cambiado quién hace la suma y cómo se escribe, de la máquina de Turing y el EDVAC a FORTRAN, C, LLVM, CUDA y los tensor cores, con el problema que resolvió cada paso y el límite que dejó.',
    },
    {
      id: 'la-tabla-de-esta-maquina',
      compromiso:
        'Qué tiempo y qué resultado da la misma suma en C, con permiso para reordenar, con hilos, en Java, en Python y en la GPU con y sin copia, y de qué parte del sistema sale cada diferencia.',
    },
    {
      id: 'cursos-abiertos-de-sistemas-paralelos',
      compromiso:
        'Qué enseñan los cursos abiertos de Stanford (CS149) y CMU (15-418) y las lecciones de GPU MODE, y cuál trata cada pieza de la GPU: reducciones, atención, NCCL, Triton o CUTLASS.',
    },
  ],
  prerrequisitos: ['reduccion', 'error-numerico'],
  dialogaCon: [
    'que-es-calcular',
    'transistores-y-puertas',
    'coma-flotante',
    'segmentacion',
    'analisis-sintactico',
    'bajar-a-llvm',
    'maquina-virtual',
    'pyobject',
    'compilacion-jit',
    'simd',
    'fallos-de-pagina',
    'lo-que-hace-el-compilador',
    'latencia-o-caudal',
    'cruzar-el-bus',
    'ocupacion-y-techos',
    'varias-gpu',
    'gfs-mapreduce-y-bigtable',
    'rutas-y-especialidades',
  ],
  laminas: ['lam-una-suma-capa-a-capa', 'lam-la-suma-de-1936-a-hoy'],
  instrumentos: ['ins-la-misma-suma-en-cada-orden'],
  rayosx: ['rx-una-suma-en-la-cpu'],
  terminos: ['especializacion-del-hardware', 'reduccion-determinista', 'energia-por-operacion'],
  fuentes: [
    '17-2023-cmu-15418-lec20-heterogeneity',
    '17-2025-stanford-cs149-syllabus',
    '17-2026-nvidia-cuda-programming-guide-13-5',
    'agner-fog-2025-instruction-tables',
    'amd-2023-sog-zen4-57647',
    '09-2026-jls27',
    '17-2025-gpu-mode-lectures-index',
  ],
  hiperaristas: [
    'he-causal-evolutionary-spine-1936-2026',
    'he-performance-microarch-simd-and-roofline',
    'he-gpu-cuda-simt-and-ai-kernels',
  ],
});

interface EscenaDeLaboratorio {
  readonly capitulo: IdCapitulo;
  readonly laboratorio: IdLaboratorio;
  readonly escena: string;
  readonly queEnsena: string;
}

/**
 * Las escenas de lab12 repartidas por capítulo. El contrato del plan todavía no tiene campo para
 * ellas. El detalle de cada una está en el expediente de su capítulo.
 */
export const escenasDelVolumen8: readonly EscenaDeLaboratorio[] = [
  {
    capitulo: 'simt',
    laboratorio: 'lab12',
    escena: 'rejilla-en-el-sm',
    queEnsena:
      'La rejilla se reparte en bloques, los bloques en warps y los warps en las cuatro particiones de un SM de Ada.',
  },
  {
    capitulo: 'simt',
    laboratorio: 'lab12',
    escena: 'divergencia',
    queEnsena:
      'El lector edita la condición de un if/else y ve las máscaras de carriles activos y los dos caminos ejecutados uno tras otro.',
  },
  {
    capitulo: 'simt',
    laboratorio: 'lab12',
    escena: 'latencia-oculta',
    queEnsena:
      'El lector añade warps a un SM y ve cómo el planificador rellena con otros warps las esperas a memoria.',
  },
  {
    capitulo: 'memoria-compartida-de-gpu',
    laboratorio: 'lab12',
    escena: 'bancos',
    queEnsena:
      'El lector edita el patrón de acceso a memoria compartida (paso, relleno, XOR) y ve qué banco pide cada carril y cuántas pasadas necesita el warp.',
  },
  {
    capitulo: 'memoria-global-de-gpu',
    laboratorio: 'lab12',
    escena: 'agrupamiento',
    queEnsena:
      'El lector cambia el paso, el desplazamiento y el tamaño del elemento y ve qué sectores de 32 bytes pide el warp y cuántos bytes se tiran.',
  },
  {
    capitulo: 'cruzar-el-bus',
    laboratorio: 'lab12',
    escena: 'copia-por-etapas',
    queEnsena:
      'El lector lanza la misma copia desde memoria paginable y desde memoria fijada y ve el paso por el búfer intermedio y el momento en que el programa recupera el control.',
  },
  {
    capitulo: 'streams-y-grafos',
    laboratorio: 'lab12',
    escena: 'solapamiento',
    queEnsena:
      'El lector reparte el trabajo en trozos y streams, con memoria fijada o paginable, y ve en una línea de tiempo cuándo se solapan subidas, kernels y bajadas en los dos motores de copia y los SM.',
  },
  {
    capitulo: 'reduccion',
    laboratorio: 'lab12',
    escena: 'arbol-de-reduccion',
    queEnsena:
      'El lector avanza paso a paso por las tres primeras versiones de la reducción dentro de un bloque y ve qué carriles de cada warp trabajan y a qué banco de memoria compartida va cada acceso.',
  },
  {
    capitulo: 'multiplicar-matrices',
    laboratorio: 'lab12',
    escena: 'teselado-gemm',
    queEnsena:
      'El lector elige las teselas de bloque, de warp y de hilo y ve qué parte de A y de B sube a memoria compartida y a registros en cada paso, cuántas veces se reutiliza cada valor y dónde queda la versión en el gráfico de techos.',
  },
  {
    capitulo: 'tensor-cores-y-atencion',
    laboratorio: 'lab12',
    escena: 'teselado-atencion',
    queEnsena:
      'El lector recorre las teselas de K y V para un bloque de consultas y ve qué se carga desde la memoria global, qué se queda en la memoria compartida, cómo se corrigen el máximo y la suma de la softmax y cuántos bytes se han movido frente a la versión estándar.',
  },
  {
    capitulo: 'ocupacion-y-techos',
    laboratorio: 'lab12',
    escena: 'roofline',
    queEnsena:
      'El lector coloca los kernels medidos en el gráfico de techos de esta GPU, medido con un kernel de intensidad variable, y ve qué techo limita a cada uno y cuánto le falta.',
  },
  {
    capitulo: 'ocupacion-y-techos',
    laboratorio: 'lab12',
    escena: 'ocupacion-registros',
    queEnsena:
      'El lector mueve registros por hilo, hilos por bloque y memoria compartida, y ve cuántos bloques caben por SM, la ocupación teórica y el tiempo medido de las seis versiones de la multiplicación de matrices.',
  },
];

export const volumen8: PlanDeVolumen = {
  numero: 8,
  nombre: 'GPU',
  titulo: 'GPU: CUDA desde C++, los kernels por dentro y la computación heterogénea',
  resumen:
    'Por qué una GPU gana o pierde frente a la CPU, cómo se programa en CUDA desde C++ y qué ejecuta de verdad el hardware: warps, registros, memoria compartida y global, el bus, los streams, PTX y SASS. Después, los grandes kernels construidos versión a versión y medidos (reducción, scan, histograma, multiplicación de matrices, unidades de matrices y atención), las bibliotecas, varias GPU, las alternativas a CUDA, el proyecto de partículas en la GPU y una suma seguida por todas las capas.',
  carpetas: ['17_gpu_cuda_y_computacion_heterogenea'],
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
  ],
};

export default volumen8;
