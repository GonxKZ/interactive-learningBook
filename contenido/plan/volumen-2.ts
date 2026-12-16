/**
 * Plan del volumen 2: sistema. El sistema operativo, la memoria virtual, la ontología de la memoria y
 * los asignadores.
 *
 * El volumen abre la caja negra que hay entre un programa y la máquina. La primera mitad cuenta qué
 * hace el núcleo (procesos, hilos, llamadas al sistema, planificación) y cómo funciona la memoria
 * virtual, con recorridos de traducción que se pueden hacer a mano y comprobar. La segunda mitad fija
 * el vocabulario de la memoria que usa el resto del libro (valor, representación, objeto,
 * almacenamiento, puntero, handle, índice, ámbito, enlace, duración y vida útil) y lo aplica a C: el
 * ejecutable cargado, las `struct`, los punteros, `malloc` y los asignadores por dentro, las reglas
 * de aliasing y procedencia, y los errores de memoria con sus detectores y sus defensas. Aloja dos
 * laboratorios: lab03 (memoria virtual y traducción) y lab04 (mapa de memoria y asignadores).
 *
 * Cambios respecto al esqueleto (no se ha quitado nada ni cambiado el orden):
 * - `seccionesOrigen` queda vacío en todo el volumen: las 49 secciones de la conversación de origen
 *   tratan de C++ y las desarrolla el volumen 4.
 * - Al final del archivo hay tres listas que el contrato todavía no recoge: las escenas de lab03 y
 *   lab04 repartidas por capítulo, las disecciones y los hitos que el volumen menciona sin contar.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { IdCapitulo, IdDiseccion, IdHito, IdLaboratorio } from '#dominio/compartido/identificadores.ts';

const nucleoYPrivilegios = planificar({
  id: 'nucleo-y-privilegios',
  titulo: 'Alguien tiene que repartir',
  pregunta:
    '¿Por qué mi programa no puede escribir directamente en el disco ni apagar las interrupciones, si el procesador sabe hacerlo?',
  promesa:
    'Sabrás explicar qué hace el núcleo que no puede hacer un programa, cómo se lo impide el procesador y por qué los sistemas operativos no se ponen de acuerdo sobre qué debe correr con privilegio.',
  bloques: ['E'],
  temas: [
    {
      id: 'de-los-lotes-al-nucleo',
      compromiso:
        'Contar cómo se pasó de los monitores por lotes, que cargaban un trabajo detrás de otro, a un núcleo que reparte la máquina entre varios programas a la vez, y qué problema apareció en cada paso.',
    },
    {
      id: 'que-reparte-el-nucleo',
      compromiso:
        'Enumerar lo que reparte un sistema operativo (procesador, memoria, dispositivos) y explicar por qué ese reparto no lo puede hacer uno de los programas que compiten por ellos.',
    },
    {
      id: 'nucleo-y-resto-del-sistema',
      compromiso:
        'Separar el núcleo del resto del sistema operativo (la biblioteca de C, el intérprete de órdenes, los servicios) y decir qué parte se ejecuta con privilegio.',
    },
    {
      id: 'dos-modos',
      compromiso:
        'Explicar qué cambia en el procesador entre el modo usuario y el modo privilegiado: qué instrucciones quedan prohibidas, qué registros no se pueden tocar y qué pasa si un programa lo intenta.',
    },
    {
      id: 'anillos-y-niveles',
      compromiso:
        'Comparar los anillos de x86, de los que se usan dos, con los modos U, S y M de RISC-V y los niveles de excepción de AArch64, y decir en cuál corre el núcleo en cada arquitectura.',
    },
    {
      id: 'puertas-de-entrada',
      compromiso:
        'Explicar por qué un programa solo puede entrar al núcleo por las direcciones que el núcleo fijó al arrancar, en la tabla de trampas, y qué se rompería si pudiera elegir el punto de entrada.',
    },
    {
      id: 'ejecucion-directa-limitada',
      compromiso:
        'Seguir el protocolo de ejecución directa limitada de OSTEP: el programa corre a toda velocidad sobre el procesador y el núcleo recupera el control en los momentos que él decide.',
    },
    {
      id: 'el-reloj-devuelve-la-cpu',
      compromiso:
        'Explicar por qué, sin una interrupción de reloj, un bucle infinito se quedaría con el procesador para siempre, y cómo el reloj cambia la cooperación por la expropiación.',
    },
    {
      id: 'mecanismo-y-politica',
      compromiso:
        'Separar mecanismo y política con ejemplos del propio núcleo (cómo se cambia de proceso frente a cuál se elige) y explicar por qué esa separación deja cambiar una sin tocar la otra.',
    },
    {
      id: 'nucleo-monolitico',
      compromiso:
        'Explicar qué gana Linux al meter casi todo en el núcleo (llamadas baratas entre sus partes) y qué arriesga (un fallo en un controlador puede tumbar la máquina entera).',
    },
    {
      id: 'micronucleo',
      compromiso:
        'Explicar qué deja un micronúcleo de la familia L4 dentro del modo privilegiado (espacios de direcciones, hilos y mensajes) y qué saca fuera como procesos corrientes.',
    },
    {
      id: 'exonucleo',
      compromiso:
        'Explicar la propuesta del exonúcleo de MIT en 1995: el núcleo solo reparte y protege el hardware, y las abstracciones como los archivos o los procesos viven en bibliotecas.',
    },
    {
      id: 'nucleo-verificado',
      compromiso:
        'Decir qué demostró seL4 en 2009 sobre unas 8 700 líneas de C, qué quiere decir «probado correcto» en ese trabajo y qué quedó fuera de la prueba.',
    },
    {
      id: 'xv6-como-mapa',
      compromiso:
        'Orientarse en el código de xv6 (arranque, trampas, procesos, memoria, archivos) para usarlo como mapa en el resto del volumen.',
    },
  ],
  prerrequisitos: ['isa-y-microarquitectura', 'interrupciones'],
  dialogaCon: ['arranque-sin-sistema', 'llamadas-al-sistema', 'virtualizacion-y-contenedores'],
  hitos: ['ms-1995-engler-exokernel-uvm', 'ms-2009-sel4-verified-kernel', 'ms-2023-ostep-xv6-pedagogy'],
  hiperaristas: ['he-os-virtual-memory-and-isolation', 'he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-modos-del-procesador-y-puertas-de-entrada', 'lam-donde-vive-cada-servicio'],
  instrumentos: ['ins-ejecucion-directa-limitada'],
  rayosx: ['rx-instruccion-privilegiada-en-usuario'],
  terminos: ['sistema-operativo', 'nucleo', 'modo-privilegiado'],
  fuentes: [
    '03-libro-2023-ostep-02-intro',
    '03-libro-2023-ostep-06-cpu-mechanisms',
    '03-libro-2025-xv6-riscv-rev5',
    '03-especificacion-2021-riscv-priv',
    'intel-2026-sdm-vol3a',
    '03-guia_curso-2024-mit-61810-l-os',
    '03-guia_curso-2024-mit-61810-l-org',
    '03-paper-1995-engler-exokernel-1995',
    '03-paper-2009-klein-sel4-2009',
  ],
  lecturas: [
    '03-ref-1995-liedtke-ukernel-construction',
    '03-libro-2018-xv6-x86-rev11',
    '03-ref-2018-silberschatz-os-concepts-10e',
    '03-libro-2023-ostep-00-toc',
    '03-libro-2023-ostep-00-preface',
    '03-libro-2023-ostep-03-cpu-dialogue',
  ],
});

const procesos = planificar({
  id: 'procesos',
  titulo: 'Un programa en marcha',
  pregunta:
    '¿Por qué un printf escrito antes de fork sale una vez en la terminal y dos veces si mando la salida a un archivo?',
  promesa:
    'Sabrás explicar qué guarda el núcleo de cada proceso, cómo nace, cambia de programa y muere, y cómo combina el intérprete de órdenes esas piezas para redirigir y entubar.',
  bloques: ['E'],
  temas: [
    {
      id: 'programa-y-proceso',
      compromiso:
        'Distinguir un programa, que es un archivo, de un proceso, que es ese programa en marcha con su memoria, sus registros, sus archivos abiertos y un dueño, a partir de la definición de Ritchie y Thompson de 1974.',
    },
    {
      id: 'lo-que-guarda-el-nucleo',
      compromiso:
        'Recorrer lo que el núcleo guarda de cada proceso, con la `struct proc` de xv6 delante, y decir para qué sirve cada campo.',
    },
    {
      id: 'estados-de-un-proceso',
      compromiso:
        'Dibujar los estados de un proceso (listo, en ejecución, bloqueado, zombi) y decir qué suceso provoca cada paso de uno a otro.',
    },
    {
      id: 'fork',
      compromiso:
        'Explicar qué copia `fork` y qué comparte, por qué devuelve dos veces y cómo se reconocen el padre y el hijo por el valor devuelto.',
    },
    {
      id: 'exec',
      compromiso:
        'Explicar qué conserva un proceso al hacer `exec` (el PID, los descriptores abiertos, las credenciales) y qué pierde (todo su espacio de direcciones).',
    },
    {
      id: 'wait-y-zombis',
      compromiso:
        'Explicar por qué un proceso que termina se queda como zombi hasta que su padre recoge el estado con `wait`, y qué hace el sistema con los huérfanos.',
    },
    {
      id: 'descriptores',
      compromiso:
        'Explicar qué es un descriptor de archivo, por qué es un número pequeño y cómo lo heredan los hijos apuntando al mismo archivo abierto y a la misma posición.',
    },
    {
      id: 'redirigir-y-entubar',
      compromiso:
        'Seguir lo que hace el intérprete de órdenes con `ls > f` y con `ls | wc`, y explicar por qué separar `fork` de `exec` permite ambas cosas sin que los programas se enteren.',
    },
    {
      id: 'bufer-y-fork',
      compromiso:
        'Explicar por qué un `printf` hecho antes de `fork` sale una o dos veces según la salida vaya a la terminal o a un archivo, y cómo evitarlo.',
    },
    {
      id: 'senales',
      compromiso:
        'Explicar qué es una señal, quién la envía, qué puede hacer el proceso que la recibe y por qué `SIGKILL` no se puede atrapar.',
    },
    {
      id: 'dueno-y-limites',
      compromiso:
        'Decir qué identifica al dueño de un proceso (usuario y grupo, reales y efectivos) y cómo se limitan sus recursos con `setrlimit`.',
    },
    {
      id: 'aislamiento-entre-procesos',
      compromiso:
        'Explicar qué impide que un proceso lea la memoria o los archivos de otro, y qué parte de esa protección pone el hardware y qué parte el núcleo.',
    },
    {
      id: 'lo-que-cuesta-fork',
      compromiso:
        'Resumir la crítica de Baumann y otros en 2019: por qué `fork` cuesta más cuanto mayor es el padre, qué complica en programas con hilos y qué alternativas proponen (`posix_spawn`, `vfork`, `clone`).',
    },
  ],
  prerrequisitos: ['nucleo-y-privilegios'],
  dialogaCon: ['hilos', 'fallos-de-pagina', 'virtualizacion-y-contenedores', 'salir-del-proceso'],
  hitos: ['ms-1974-ritchie-thompson-unix'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laminas: ['lam-anatomia-de-un-proceso'],
  instrumentos: ['ins-arbol-de-procesos'],
  rayosx: ['rx-printf-antes-de-fork'],
  terminos: ['proceso', 'descriptor-de-archivo', 'senal'],
  fuentes: [
    '03-paper-1974-ritchie-unix-1974',
    '03-libro-2023-ostep-04-cpu-intro',
    '03-libro-2023-ostep-05-cpu-api',
    '03-libro-2025-xv6-riscv-rev5',
    '03-libro-2010-tlpi-24',
    '03-libro-2010-tlpi-04',
    '03-paper-2019-baumann-fork-2019',
    '03-especificacion-2025-man-man2_fork',
    '03-especificacion-2025-man-man2_execve',
    '03-especificacion-2025-man-man7_signal',
    '03-especificacion-2025-man-man2_getrlimit',
    '03-libro-2023-ostep-53-security-intro',
  ],
  lecturas: ['03-libro-2015-thinkos'],
});

const hilos = planificar({
  id: 'hilos',
  titulo: 'Hilos y cambios de contexto',
  pregunta:
    'Si dos hilos suman uno a la misma variable diez millones de veces cada uno, ¿por qué no llego a veinte millones?',
  promesa:
    'Sabrás decir qué comparte un hilo con los demás de su proceso y qué es solo suyo, qué ocurre exactamente cuando el núcleo cambia de un hilo a otro y cuánto cuesta ese cambio.',
  bloques: ['E'],
  temas: [
    {
      id: 'que-es-un-hilo',
      compromiso:
        'Definir un hilo como un contador de programa, unos registros y una pila que avanzan por su cuenta, y ver el proceso de siempre como el caso de un solo hilo.',
    },
    {
      id: 'que-se-comparte',
      compromiso:
        'Separar lo que comparten los hilos de un proceso (la memoria, los descriptores, los manejadores de señales) de lo que tiene cada uno (registros, pila, almacenamiento local).',
    },
    {
      id: 'una-pila-por-hilo',
      compromiso:
        'Explicar dónde se colocan las pilas de los hilos en el espacio de direcciones, por qué tienen un tamaño fijo y qué ocurre cuando una se desborda.',
    },
    {
      id: 'crear-y-esperar',
      compromiso:
        'Crear, esperar y terminar hilos con `pthread_create` y `pthread_join`, y decir qué pide `clone` al núcleo por debajo con sus banderas.',
    },
    {
      id: 'carrera-en-un-contador',
      compromiso:
        'Explicar con las tres instrucciones de `contador++` (cargar, sumar, guardar) por qué dos hilos pierden sumas, y reproducirlo en una máquina real.',
    },
    {
      id: 'que-hay-que-guardar',
      compromiso:
        'Decir qué hay que guardar y restaurar para cambiar de hilo y por qué bastan los registros cuando la memoria se queda donde está.',
    },
    {
      id: 'swtch-de-xv6',
      compromiso:
        'Seguir en xv6 un cambio de contexto entero: la interrupción de reloj, el trapframe, `swtch` hacia el planificador y `swtch` hacia el hilo siguiente.',
    },
    {
      id: 'hilo-o-proceso-al-cambiar',
      compromiso:
        'Explicar qué añade cambiar de proceso a cambiar de hilo (otra tabla de páginas y, con ella, la TLB) y por qué cuesta más.',
    },
    {
      id: 'coste-de-un-cambio',
      compromiso:
        'Medir cuánto cuesta un cambio de contexto y separar el coste directo (guardar y restaurar) del indirecto (las cachés y la TLB que se quedan frías).',
    },
    {
      id: 'hilos-del-nucleo-y-de-usuario',
      compromiso:
        'Distinguir los hilos que gestiona el núcleo de los que reparte una biblioteca sobre pocos hilos del núcleo (los modelos 1:1, N:1 y M:N), y decir qué gana y qué pierde cada modelo.',
    },
    {
      id: 'hilos-hardware',
      compromiso:
        'Explicar qué es un hilo hardware (SMT): dos juegos de registros sobre las mismas unidades de ejecución, que el sistema operativo ve como dos procesadores.',
    },
    {
      id: 'esperar-sin-girar',
      compromiso:
        'Explicar qué hace un futex: resolver sin el núcleo el caso en que nadie compite, con una operación atómica en la memoria del proceso, y dormir dentro del núcleo solo cuando hay que esperar.',
    },
    {
      id: 'hilos-o-procesos',
      compromiso:
        'Decidir cuándo conviene repartir un trabajo entre hilos y cuándo entre procesos, con lo que cuesta y lo que comparte cada opción.',
    },
  ],
  prerrequisitos: ['procesos'],
  dialogaCon: [
    'planificacion',
    'del-archivo-al-proceso',
    'coherencia',
    'concurrencia-y-paralelismo',
    'exclusion-mutua',
  ],
  hiperaristas: ['he-concurrency-and-memory-models'],
  laminas: ['lam-un-proceso-con-tres-hilos'],
  instrumentos: ['ins-cambio-de-contexto-paso-a-paso', 'ins-contador-compartido'],
  rayosx: ['rx-dos-hilos-pierden-sumas'],
  terminos: ['hilo', 'cambio-de-contexto'],
  fuentes: [
    '03-libro-2023-ostep-26-threads-intro',
    '03-libro-2023-ostep-27-threads-api',
    '03-libro-2025-xv6-riscv-rev5',
    '03-guia_curso-2024-mit-61810-l-threads',
    '03-especificacion-2025-man-man2_clone',
    'drepper-2007-memory',
    '03-paper-2010-soares-flexsc-2010',
    '03-paper-2011-drepper-futex-2011',
  ],
  lecturas: [
    '03-libro-2023-ostep-28-threads-locks',
    '03-libro-2023-ostep-30-threads-cv',
    '03-libro-2023-ostep-31-threads-sema',
    '03-libro-2023-ostep-32-threads-bugs',
  ],
});

const llamadasAlSistema = planificar({
  id: 'llamadas-al-sistema',
  titulo: 'Cruzar al núcleo',
  pregunta:
    '¿Qué pasa entre que mi programa llama a write y los bytes salen por la terminal, y por qué esa llamada cuesta cien veces más que llamar a una función?',
  promesa:
    'Sabrás seguir una llamada al sistema desde la instrucción que la pide hasta el valor que devuelve, distinguirla de una excepción y de una interrupción, y explicar los trucos que existen para cruzar menos veces.',
  bloques: ['E'],
  temas: [
    {
      id: 'no-es-una-funcion',
      compromiso:
        'Explicar por qué un programa no puede llamar al núcleo como llama a una función y qué comprobaciones se saltaría si pudiera elegir dónde entra.',
    },
    {
      id: 'tres-formas-de-entrar',
      compromiso:
        'Clasificar las entradas al núcleo por quién las provoca: la llamada al sistema (el programa), la excepción (una instrucción que falla) y la interrupción (un dispositivo), y decir cuáles llegan en un momento previsible.',
    },
    {
      id: 'la-trampa',
      compromiso:
        'Describir lo que hace el procesador en una trampa, en x86-64 y en RISC-V: cambiar de modo, guardar el contador de programa y saltar al vector que fijó el núcleo.',
    },
    {
      id: 'una-llamada-en-xv6',
      compromiso:
        'Seguir `write` en xv6 desde `ecall` hasta `sys_write` y de vuelta, con el trapframe, la tabla de llamadas y el registro en el que vuelve el resultado.',
    },
    {
      id: 'registros-de-una-llamada',
      compromiso:
        'Leer en qué registros van el número de la llamada, los argumentos y el resultado en x86-64, AArch64 y RISC-V, y qué registros puede estropear el núcleo.',
    },
    {
      id: 'errores-de-una-llamada',
      compromiso:
        'Explicar cómo vuelve un error desde el núcleo y cómo la biblioteca de C lo convierte en un -1 y un valor en `errno`.',
    },
    {
      id: 'excepciones-del-procesador',
      compromiso:
        'Enumerar las excepciones que lanza el procesador (división por cero, instrucción inválida, fallo de página, protección general) y qué hace el núcleo con cada una.',
    },
    {
      id: 'interrupciones-de-dispositivo',
      compromiso:
        'Explicar cómo una interrupción de un dispositivo entra al núcleo por el mismo mecanismo y por qué su manejador tiene que terminar pronto.',
    },
    {
      id: 'sondeo-o-interrupcion',
      compromiso:
        'Comparar sondear un dispositivo con esperar su interrupción, y explicar cómo un exceso de interrupciones puede dejar a la máquina sin hacer nada útil y cómo se evita.',
    },
    {
      id: 'medir-el-cruce',
      compromiso:
        'Medir el coste de una llamada al sistema que no hace nada frente al de una llamada a función, y explicar de dónde sale la diferencia.',
    },
    {
      id: 'vdso',
      compromiso:
        'Explicar cómo `clock_gettime` puede contestar sin entrar al núcleo gracias al vDSO, y qué llamadas se prestan a ese truco.',
    },
    {
      id: 'cruzar-menos',
      compromiso:
        'Explicar qué cambian FlexSC (2010) e io_uring (2019): dejar las peticiones en memoria compartida y que el núcleo las recoja, en vez de cruzar una vez por petición.',
    },
    {
      id: 'meltdown-y-kpti',
      compromiso:
        'Explicar por qué Meltdown obligó a separar las tablas de páginas del núcleo y del usuario (KPTI) y qué le añadió eso a cada cruce.',
    },
    {
      id: 'retpolines',
      compromiso:
        'Explicar contra qué protege una retpoline y por qué las llamadas indirectas se encarecieron, con la medida de Amit y otros en 2019.',
    },
  ],
  prerrequisitos: ['nucleo-y-privilegios', 'interrupciones'],
  dialogaCon: [
    'procesos',
    'especulacion-y-spectre',
    'fallos-de-pagina',
    'datos-y-operaciones',
    'salir-del-proceso',
  ],
  hitos: ['ms-2019-iouring-and-fork-rethink'],
  laminas: ['lam-tres-puertas-al-nucleo'],
  instrumentos: ['ins-anatomia-de-una-llamada', 'ins-sondeo-o-interrupcion'],
  rayosx: ['rx-write-por-dentro'],
  terminos: ['llamada-al-sistema', 'trampa', 'excepcion-del-procesador'],
  fuentes: [
    '03-libro-2025-xv6-riscv-rev5',
    '03-guia_curso-2024-mit-6.1810-traps',
    '03-guia_curso-2024-mit-61810-l-interrupt',
    '03-guia_curso-2024-mit-61810-l-meltdown',
    '03-libro-2023-ostep-36-file-devices',
    '03-especificacion-2025-man-man2_syscall',
    '03-especificacion-2025-man-man7_vdso',
    'intel-2026-sdm-vol3a',
    '03-paper-2010-soares-flexsc-2010',
    '03-paper-2017-gruss-kaiser-2017',
    '03-especificacion-2025-kdoc-x86_pti',
    '03-guia_curso-2017-lwn-pti',
    '03-paper-2019-amit-abis-2019',
    '16_pap_2019_axboe_efficient_io_with_io_uring',
    'lipp-2018-meltdown',
  ],
  lecturas: [
    '03-ref-2010-kerrisk-tlpi-full-book',
    '03-libro-2010-tlpi-toc',
    '03-libro-2010-tlpi-00',
    '03-paper-2022-didona-iouring-2022',
  ],
});

const planificacion = planificar({
  id: 'planificacion',
  titulo: 'A quién le toca',
  pregunta:
    'Si tengo ocho núcleos y doscientos hilos listos, ¿quién decide cuál corre ahora y durante cuánto?',
  promesa:
    'Sabrás simular a mano las políticas clásicas de planificación, decir qué mide cada una y dónde falla, y leer lo que hace Linux hoy con CFS y EEVDF.',
  bloques: ['E'],
  temas: [
    {
      id: 'que-se-mide',
      compromiso:
        'Definir el tiempo de retorno, el tiempo de respuesta y la equidad, y explicar por qué mejorar uno suele empeorar otro.',
    },
    {
      id: 'fifo-y-convoy',
      compromiso: 'Simular FIFO con un trabajo largo delante de dos cortos y explicar el efecto convoy.',
    },
    {
      id: 'el-mas-corto-primero',
      compromiso:
        'Explicar por qué atender primero al trabajo más corto (SJF) y expropiar por el que menos tiempo necesita (STCF) dan el mejor retorno, y por qué ningún sistema sabe cuánto va a durar un trabajo.',
    },
    {
      id: 'turno-rotatorio',
      compromiso:
        'Simular el turno rotatorio con cuantos de distinto tamaño y explicar cómo mejora la respuesta a cambio del retorno, y qué cuesta un cuanto demasiado corto.',
    },
    {
      id: 'solapar-la-espera',
      compromiso:
        'Explicar por qué un trabajo que espera al disco debe soltar el procesador y cómo eso solapa el cálculo de unos con la entrada y salida de otros.',
    },
    {
      id: 'mlfq',
      compromiso:
        'Aplicar las reglas de la cola multinivel con realimentación (MLFQ) y explicar cómo adivina qué trabajos son interactivos sin que nadie se lo diga.',
    },
    {
      id: 'enganar-a-mlfq',
      compromiso:
        'Explicar cómo un programa puede engañar a MLFQ soltando el procesador justo antes de que acabe su cuanto, por qué los trabajos largos pueden quedarse sin turno y qué arreglan la cuenta por nivel y el impulso periódico.',
    },
    {
      id: 'loteria-y-paso',
      compromiso:
        'Repartir el procesador en proporción con billetes de lotería y con la planificación por pasos, y comparar el reparto al azar con el determinista.',
    },
    {
      id: 'cfs',
      compromiso:
        'Explicar cómo reparte CFS por tiempo virtual, con pesos según el valor `nice` y un árbol rojinegro, y calcular a qué tarea le toca después.',
    },
    {
      id: 'eevdf',
      compromiso:
        'Explicar qué cambió en Linux 6.6 con EEVDF: cada tarea tiene, junto a la parte que le toca, un plazo, y eso favorece a las tareas que piden poco tiempo cada vez.',
    },
    {
      id: 'politicas-de-tiempo-real',
      compromiso:
        'Distinguir las políticas normales de Linux de las de tiempo real (`SCHED_FIFO`, `SCHED_RR`, `SCHED_DEADLINE`) y decir qué garantiza cada una.',
    },
    {
      id: 'varios-procesadores',
      compromiso:
        'Explicar por qué con varios núcleos no basta una cola compartida (el cerrojo y las cachés que se enfrían) y qué resuelven las colas por núcleo y la afinidad.',
    },
    {
      id: 'equilibrar-la-carga',
      compromiso:
        'Explicar cómo se equilibra la carga entre colas por núcleo, migrando hilos o robando trabajo, y qué cuesta mover un hilo de un núcleo a otro.',
    },
    {
      id: 'nucleos-parados',
      compromiso:
        'Contar los cuatro errores que Lozi y otros encontraron en el planificador de Linux en 2016, que dejaban núcleos parados con hilos esperando, y cómo los detectaron.',
    },
  ],
  prerrequisitos: ['hilos'],
  dialogaCon: ['nucleo-y-privilegios', 'tiempo-real', 'robo-de-trabajo'],
  laminas: ['lam-colas-de-mlfq'],
  instrumentos: ['ins-simulador-de-planificacion', 'ins-arbol-de-tiempo-virtual'],
  terminos: ['planificador', 'expropiacion'],
  fuentes: [
    '03-libro-2023-ostep-07-cpu-sched',
    '03-libro-2023-ostep-08-cpu-sched-mlfq',
    '03-libro-2023-ostep-09-cpu-sched-lottery',
    '03-libro-2023-ostep-10-cpu-sched-multi',
    '03-especificacion-2025-man-man7_sched',
    '03-paper-2016-lozi-linux-sched-2016',
  ],
  lecturas: ['03-ref-2010-love-linux-kernel-development'],
});

/** Una escena de un laboratorio y el capítulo que la usa. */
interface EscenaDeLaboratorio {
  readonly capitulo: IdCapitulo;
  readonly laboratorio: IdLaboratorio;
  readonly escena: string;
  readonly queEnsena: string;
}

/**
 * Las escenas de lab03 y lab04 repartidas por capítulo. El contrato del plan todavía no tiene campo
 * para ellas. El detalle de cada una está en el expediente de su capítulo.
 */
export const escenasDelVolumen2: readonly EscenaDeLaboratorio[] = [];

/** Disecciones del volumen: cada una desmonta una sola línea de código. */
export const diseccionesDelVolumen2: Readonly<Partial<Record<IdCapitulo, readonly IdDiseccion[]>>> = {};

/**
 * Hitos que el volumen menciona sin contar su historia. Los declara un capítulo de otro volumen. El de
 * los cursos de 2025 se ha pedido a `rutas-y-especialidades` (volumen 3), que todavía no lo tiene.
 */
export const hitosQueSoloMencionaElVolumen2: Readonly<Partial<Record<IdCapitulo, readonly IdHito[]>>> = {
  'nucleo-y-privilegios': ['ms-2025-mit-stanford-cmu-parallel-systems-courses'],
  hilos: ['ms-2011-futexes-tricky'],
  'llamadas-al-sistema': ['ms-2018-meltdown-spectre'],
};

export const volumen2: PlanDeVolumen = {
  numero: 2,
  nombre: 'Sistema',
  titulo: 'Sistema: el núcleo, la memoria virtual y la memoria de un programa',
  resumen:
    'Qué hace el núcleo entre un programa y la máquina y cómo se traduce cada dirección, con recorridos que se pueden hacer a mano. Después, el vocabulario exacto de la memoria (valor, objeto, almacenamiento, puntero, ámbito, vida) aplicado a C, hasta los asignadores por dentro, los errores de memoria, sus detectores y sus defensas.',
  carpetas: ['03_sistema_operativo_y_memoria_virtual', '04_ontologia_y_gestion_de_memoria'],
  capitulos: [nucleoYPrivilegios, procesos, hilos, llamadasAlSistema, planificacion],
};

export default volumen2;
