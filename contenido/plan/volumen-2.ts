/**
 * Plan del volumen 2: sistema. El sistema operativo, la memoria virtual, la ontología de la memoria y
 * los asignadores.
 *
 * El volumen abre la caja negra que hay entre un programa y la máquina. La primera mitad cuenta qué
 * hace el núcleo del sistema operativo (procesos, hilos, llamadas al sistema, planificación) y cómo
 * funciona la memoria virtual, con recorridos de traducción que se pueden hacer a mano y comprobar.
 * Después, el programa de la partícula escrito en otros seis lenguajes enseña a leerlos, y la segunda
 * mitad fija el vocabulario de la memoria que usa el resto del libro (valor, representación, objeto,
 * almacenamiento, puntero, handle, índice, ámbito, enlace, duración y vida útil) y lo aplica a C: el
 * ejecutable cargado, las `struct`, los punteros, `malloc` y los asignadores por dentro, las reglas
 * de aliasing y procedencia, y los errores de memoria con sus detectores y sus defensas. Aloja dos
 * laboratorios: lab03 (memoria virtual y traducción) y lab04 (mapa de memoria y asignadores).
 *
 * Cambios respecto al esqueleto, que tenía 28 capítulos y ahora tiene 35 (no se ha quitado nada ni
 * cambiado el orden):
 * - `tlb` (nuevo, se parte `traducir-direcciones`): la TLB, su alcance, PCID e invalidación entre
 *   núcleos. `traducir-direcciones` se queda con las tablas, las entradas y los recorridos a mano,
 *   que solos ya llenan un capítulo.
 * - `paginas-enormes` (nuevo, se parte `medir-la-memoria`): páginas de 2 MiB y 1 GiB, THP,
 *   hugetlbfs, compactación e hinchazón. `medir-la-memoria` se queda con RSS, PSS, conjunto de
 *   trabajo, grupos de control y NUMA.
 * - `sobrevivir-a-un-apagon` (nuevo, se parte `sistemas-de-archivos`): corte de corriente, `rename`,
 *   `fsync`, `fsck`, registro por diario, LFS y argumento de extremo a extremo. `sistemas-de-archivos`
 *   se queda con discos, flash, interfaz, nombres, inodos, FFS y VFS.
 * - `virtualizacion` y `contenedores` (se parte `virtualizacion-y-contenedores`): hipervisores,
 *   traducción anidada y gestión de memoria de invitados en el primero; espacios de nombres, grupos de
 *   control y seccomp en el segundo.
 * - `leer-otros-lenguajes` (nuevo, lo pide quien coordina, justo antes de `objetos-y-valores`): el
 *   programa de la partícula que el lector ya sabe leer en C, ahora en C++, Java, Python, Rust,
 *   TypeScript y Bash, para que los capítulos que siguen puedan enseñar código en esos lenguajes.
 * - `formas-de-llegar-a-un-objeto` (nuevo, se parte `objetos-y-valores`): dirección, puntero,
 *   referencia, handle e índice, identidad e igualdad, otros lenguajes y el mito 3.
 * - `dificultar-el-ataque` (nuevo, delante de `defensas-de-memoria`): mitigaciones clásicas (canario,
 *   `_FORTIFY_SOURCE`, W⊕X, ASLR y flujo de control). `defensas-de-memoria` se queda con bibliotecas
 *   con límites, handles con generación, MTE y CHERI.
 * - `pedir-y-devolver-memoria` conserva su identificador y se titula «Pedir y liberar memoria».
 * - `seccionesOrigen` queda vacío en todo el volumen: las 49 secciones de la conversación de origen
 *   tratan de C++ y las desarrolla el volumen 4.
 * - Términos, según el reparto de quien coordina: `alineacion`, `representacion-de-valor`, `estado`,
 *   `direccion`, `numa` y `comparticion-falsa` los construye el volumen 1, que se lee antes, y aquí se
 *   usan sin definirlos otra vez. `nucleo-y-privilegios` construye `nucleo-del-sistema-operativo`,
 *   `objetos-y-valores` construye `tipo`, `detectores-de-memoria` construye `puntero-etiquetado`, y
 *   `defensas-de-memoria`, `handle-con-generacion` y `capacidad-de-cheri`.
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
        'Separar el núcleo del sistema operativo del resto del sistema (la biblioteca de C, el intérprete de órdenes, los servicios) y del núcleo del procesador, que se llama igual y es otra cosa, y decir qué parte se ejecuta con privilegio.',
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
        'Decir qué demostró seL4 en 2009 sobre unas 8700 líneas de C, qué quiere decir «probado correcto» en ese trabajo y qué quedó fuera de la prueba.',
    },
    {
      id: 'escalar-un-nucleo-monolitico',
      compromiso:
        'Resumir lo que encontraron Boyd-Wickizer y otros en 2010 con siete aplicaciones en Linux sobre 48 núcleos: los atascos del núcleo del sistema operativo se quitaron con técnicas conocidas, casi siempre repartiendo los datos para no compartir lo que no hace falta.',
    },
    {
      id: 'xv6-como-mapa',
      compromiso:
        'Orientarse en el código de xv6 (arranque, trampas, procesos, memoria, archivos) para usarlo como mapa en el resto del volumen.',
    },
  ],
  prerrequisitos: ['isa-y-microarquitectura', 'interrupciones'],
  dialogaCon: ['arranque-sin-sistema', 'llamadas-al-sistema', 'virtualizacion', 'contenedores'],
  hitos: ['ms-1995-engler-exokernel-uvm', 'ms-2009-sel4-verified-kernel', 'ms-2023-ostep-xv6-pedagogy'],
  hiperaristas: ['he-os-virtual-memory-and-isolation', 'he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-modos-del-procesador-y-puertas-de-entrada', 'lam-donde-vive-cada-servicio'],
  instrumentos: ['ins-ejecucion-directa-limitada'],
  rayosx: ['rx-instruccion-privilegiada-en-usuario'],
  terminos: ['sistema-operativo', 'nucleo-del-sistema-operativo', 'modo-privilegiado'],
  fuentes: [
    '03-libro-2023-ostep-02-intro',
    '03-libro-2023-ostep-06-cpu-mechanisms',
    '03-libro-2025-xv6-riscv-rev5',
    '03-especificacion-2021-riscv-priv',
    'intel-2026-sdm-vol3a',
    '03-especificacion-2019-arm-mmu-guide-2020',
    '03-especificacion-2025-kdoc-x86_64_mm_memory_map',
    '03-libro-2018-xv6-x86-rev11',
    '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
    '03-paper-1974-ritchie-unix-1974',
    '03-guia_curso-2024-mit-61810-l-os',
    '03-guia_curso-2024-mit-61810-l-org',
    '03-paper-1995-engler-exokernel-1995',
    '03-paper-2009-klein-sel4-2009',
    '03-paper-2010-boyd-wickizer-linux-2010',
  ],
  lecturas: [
    '03-ref-1995-liedtke-ukernel-construction',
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
        'Recorrer lo que el núcleo guarda de cada proceso, con la `struct proc` de xv6 delante, leyendo de paso lo que trae ese código (`p->state` para llegar a un campo a través de un puntero, un `enum` con los estados, un `#define` que pone nombre a un número), y decir para qué sirve cada campo.',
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
        'Explicar qué conserva un proceso al hacer `exec` (el PID, los descriptores abiertos, las credenciales) y qué pierde (todo su espacio de direcciones), leyendo en la llamada a `execvp` lo imprescindible de `char *argv[]`: una lista de direcciones de textos que termina en `NULL` (los arrays y las cadenas se cuentan enteros con los punteros).',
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
        'Explicar qué es una señal, quién la envía, qué puede hacer el proceso que la recibe y por qué `SIGKILL` no se puede atrapar, leyendo cómo se instala un manejador: se pasa el nombre de una función para que el núcleo la llame cuando llegue la señal (los punteros a función se cuentan enteros más adelante).',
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
  dialogaCon: ['hilos', 'fallos-de-pagina', 'contenedores', 'salir-del-proceso'],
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
    'Mi programa tiene un solo PID y top dice que usa el 300 % de CPU. ¿Cuántos programas hay ahí dentro?',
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
        'Crear, esperar y terminar hilos con `pthread_create` y `pthread_join`, leyendo lo imprescindible de esas dos líneas (el nombre de la función que ejecutará el hilo como argumento, `void *` como la dirección de algo cuyo tipo no se dice y `NULL` como la dirección que no apunta a nada), y decir qué pide `clone` al núcleo por debajo con sus banderas.',
    },
    {
      id: 'carrera-en-un-contador',
      compromiso:
        'Anunciar el primer riesgo de compartir memoria: con dos hilos que incrementan una variable sin coordinarse, el entrelazado de cargar, sumar y guardar pierde cuentas con `-O0`, mientras `-O2` puede reducir el bucle a `addl $10000000` y esconder la carrera, que se estudia entera en el volumen de concurrencia.',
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
  rayosx: ['rx-el-optimizador-esconde-la-carrera'],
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
    'Sabrás seguir una llamada al sistema desde la instrucción que la pide hasta el valor que devuelve, distinguirla de una excepción del procesador y de una interrupción, y explicar los trucos que existen para cruzar menos veces.',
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
        'Clasificar las entradas al núcleo por quién las provoca: la llamada al sistema (el programa), la excepción del procesador (una instrucción que falla) y la interrupción (un dispositivo), y decir cuáles llegan en un momento previsible.',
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
        'Leer en qué registros van el número de la llamada, los argumentos y el resultado en x86-64, AArch64 y RISC-V, empezando por `write(1, "hola\\n", 5)`, donde el texto entre comillas llega como la dirección de su primer byte, y qué registros puede estropear el núcleo.',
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
    'system-v-2025-amd64-psabi',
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

const memoriaVirtual = planificar({
  id: 'memoria-virtual',
  titulo: 'Un espacio de direcciones para cada uno',
  pregunta: 'Si dos programas imprimen la misma dirección, ¿por qué no se pisan los datos?',
  promesa:
    'Sabrás explicar qué es una dirección virtual, por qué cada proceso tiene su propio espacio de direcciones y qué se gana con las páginas: aislamiento, protección y compartición, que no tienen nada que ver con usar el disco como RAM.',
  bloques: ['E', 'D'],
  temas: [
    {
      id: 'un-programa-solo',
      compromiso:
        'Contar cómo se usaba la memoria con un solo programa cargado y por qué tener varios a la vez obligó a decidir dónde va cada uno.',
    },
    {
      id: 'reubicar',
      compromiso:
        'Explicar qué problema tiene un programa que no sabe en qué dirección lo van a cargar, y cómo lo resuelven la reubicación al cargar y la traducción en cada acceso.',
    },
    {
      id: 'base-y-limite',
      compromiso:
        'Traducir direcciones con un registro base y un registro límite, y decir qué protege ese esquema y cuánta memoria desperdicia.',
    },
    {
      id: 'segmentos',
      compromiso:
        'Explicar la segmentación de memoria (código, montón y pila, cada uno con su base y su límite) y por qué deja huecos inservibles entre segmentos, la fragmentación externa.',
    },
    {
      id: 'paginas-y-marcos',
      compromiso:
        'Explicar la paginación: el espacio virtual y la memoria física partidos en trozos del mismo tamaño, páginas y marcos de página, de modo que cualquier página puede ir en cualquier marco.',
    },
    {
      id: 'de-donde-viene-la-paginacion',
      compromiso:
        'Contar de dónde viene la paginación, el Atlas de Mánchester en 1962, y qué parte de aquella idea sigue igual en un procesador de hoy.',
    },
    {
      id: 'mapa-de-un-espacio',
      compromiso:
        'Describir el espacio de direcciones de un proceso de Linux en x86-64 (código, datos, montón, proyecciones, pila y la mitad que usa el núcleo) y explicar el enorme hueco que queda en medio.',
    },
    {
      id: 'una-direccion-impresa',
      compromiso:
        'Explicar por qué la dirección que imprime `printf("%p")` no dice dónde está el dato en la RAM, y dónde se ve el marco físico (`/proc/self/pagemap`) y quién tiene permiso para leerlo.',
    },
    {
      id: 'la-mmu',
      compromiso:
        'Decir qué hace la MMU en cada acceso, con qué datos trabaja y qué ocurre cuando no encuentra la traducción o el permiso no alcanza, y que los dispositivos que escriben en memoria pasan por otra unidad parecida, la IOMMU presentada en el volumen 1.',
    },
    {
      id: 'aislar',
      compromiso:
        'Explicar cómo aísla la traducción: un proceso no tiene ninguna dirección que lleve a los marcos de otro, así que no puede ni nombrarlos.',
    },
    {
      id: 'proteger',
      compromiso:
        'Explicar los permisos por página (lectura, escritura, ejecución, acceso desde modo usuario) y qué errores de programación convierten en un fallo inmediato.',
    },
    {
      id: 'compartir',
      compromiso:
        'Explicar cómo dos procesos comparten un marco sin compartir el espacio de direcciones, con el código de las bibliotecas como primer ejemplo.',
    },
    {
      id: 'lo-que-no-es',
      compromiso:
        'Refutar el mito 8: la memoria virtual no es usar el disco como RAM, ni una caché, ni la virtualización de máquinas, aunque tenga relación con las tres.',
    },
    {
      id: 'el-precio-de-traducir',
      compromiso:
        'Explicar por qué traducir cada acceso parece carísimo y presentar las dos respuestas que da el volumen: tablas en forma de árbol y una caché de traducciones.',
    },
  ],
  prerrequisitos: ['procesos'],
  dialogaCon: [
    'cache',
    'mover-datos',
    'reemplazo-de-paginas',
    'virtualizacion',
    'contenedores',
    'memoria-unificada',
  ],
  hiperaristas: ['he-os-virtual-memory-and-isolation', 'he-causal-evolutionary-spine-1936-2026'],
  mitos: [8],
  laboratorios: ['lab03'],
  laminas: ['lam-dos-espacios-una-memoria', 'lam-mapa-de-un-espacio'],
  instrumentos: ['ins-base-y-limite'],
  rayosx: ['rx-misma-direccion-dos-valores'],
  terminos: [
    'memoria-virtual',
    'espacio-de-direcciones',
    'direccion-virtual',
    'direccion-fisica',
    'pagina',
    'marco-de-pagina',
    'mmu',
  ],
  fuentes: [
    '03-libro-2023-ostep-13-vm-intro',
    '03-libro-2023-ostep-15-vm-mechanism',
    '03-libro-2023-ostep-16-vm-segmentation',
    '03-libro-2023-ostep-18-vm-paging',
    '03-especificacion-2025-linux-mm-concepts',
    '03-especificacion-2025-linux-page-tables',
    '03-especificacion-2025-kdoc-x86_64_mm_memory_map',
    '03-especificacion-2025-kdoc-admin_mm_pagemap',
    '03-especificacion-2025-kdoc-memory-model',
    '03-especificacion-2025-kdoc-mm_process_addrs',
    '03-guia_curso-2009-duarte-anatomy',
    '03-especificacion-2025-man-man5_proc_pid_maps',
    '03-especificacion-2025-man-man2_mmap',
    '03-ref-1962-kilburn-atlas-one-level-storage',
    'intel-2026-sdm-vol3a',
  ],
  lecturas: ['03-ref-1970-denning-virtual-memory', '03-libro-2023-ostep-12-vm-dialogue'],
});

const traducirDirecciones = planificar({
  id: 'traducir-direcciones',
  titulo: 'Traducir una dirección a mano',
  pregunta:
    'Mi programa lee la dirección 0x7ffd5e3c1a48. ¿Qué hace el procesador para encontrar ese byte en la RAM?',
  promesa:
    'Sabrás partir una dirección virtual en índices, bajar a mano por una tabla de páginas de cuatro o cinco niveles, leer los bits de cada entrada y decir qué dirección física sale o por qué falla.',
  bloques: ['E'],
  temas: [
    {
      id: 'la-tabla-plana-no-cabe',
      compromiso:
        'Calcular cuánto ocuparía una tabla de páginas plana para 48 bits y páginas de 4 KiB, y explicar por qué eso obliga a guardarla como un árbol del que solo existen las ramas que se usan.',
    },
    {
      id: 'partir-la-direccion',
      compromiso:
        'Partir una dirección virtual de 48 bits en cuatro índices de 9 bits y un desplazamiento de 12 con divisiones y restos, y comprobar el resultado volviendo a componerla.',
    },
    {
      id: 'registro-raiz',
      compromiso:
        'Decir dónde empieza el recorrido en cada arquitectura (CR3, `satp`, TTBR0 y TTBR1) y por qué cambiar ese registro cambia el espacio de direcciones entero.',
    },
    {
      id: 'cuatro-niveles-a-mano',
      compromiso:
        'Recorrer a mano una traducción de x86-64 de cuatro niveles (PML4, PDPT, PD y PT) con entradas de ejemplo y llegar a la dirección física, anotando cada lectura de memoria.',
    },
    {
      id: 'bits-de-una-entrada',
      compromiso:
        'Leer los bits de una entrada de tabla de páginas (presente, escritura, usuario, accedida, sucia, no ejecutable) y decir cuáles pone el hardware y cuáles el núcleo.',
    },
    {
      id: 'permiso-que-no-basta',
      compromiso:
        'Seguir un recorrido que termina en un permiso que no basta, decir qué excepción del procesador se produce y qué información recibe el núcleo para decidir qué hacer.',
    },
    {
      id: 'direcciones-canonicas',
      compromiso:
        'Explicar por qué en x86-64 los bits altos de una dirección deben copiar el bit 47, de dónde sale el hueco entre la mitad baja y la alta, y qué pasa con una dirección que no lo cumple.',
    },
    {
      id: 'cinco-niveles',
      compromiso:
        'Explicar qué añade la paginación de cinco niveles (direcciones de 57 bits) y cuándo la activa Linux.',
    },
    {
      id: 'sv39-a-mano',
      compromiso:
        'Recorrer a mano una traducción Sv39 de RISC-V con las tablas de xv6, leyendo en su función `walk` los `#define` que sacan los nueve bits de cada nivel, y comparar su formato de entrada con el de x86-64.',
    },
    {
      id: 'aarch64',
      compromiso:
        'Explicar cómo reparte AArch64 el espacio en dos mitades con dos registros raíz y qué tamaños de página y número de niveles admite.',
    },
    {
      id: 'niveles-en-linux',
      compromiso:
        'Nombrar los niveles como los llama Linux (PGD, P4D, PUD, PMD y PTE) y explicar cómo el mismo código del núcleo sirve para máquinas con dos, tres, cuatro o cinco niveles.',
    },
    {
      id: 'quien-escribe-las-tablas',
      compromiso:
        'Decir quién escribe las tablas (el núcleo) y quién las recorre (la MMU), y cómo llega el núcleo a ellas a través de su proyección directa de la memoria física.',
    },
    {
      id: 'lo-que-cuesta-un-recorrido',
      compromiso:
        'Contar cuántos accesos a memoria cuesta una traducción completa en cada formato y por qué, sin una caché de traducciones, la memoria virtual sería impagable.',
    },
    {
      id: 'tabla-invertida',
      compromiso:
        'Explicar la tabla de páginas invertida (una entrada por marco y una tabla hash para buscar) y qué ventaja tenía para máquinas con espacios virtuales enormes.',
    },
  ],
  prerrequisitos: ['memoria-virtual'],
  dialogaCon: ['tlb', 'paginas-enormes', 'virtualizacion', 'arranque-sin-sistema'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laboratorios: ['lab03'],
  laminas: ['lam-arbol-de-tablas-de-paginas', 'lam-entrada-de-tabla-de-paginas'],
  instrumentos: ['ins-arbol-de-tablas'],
  rayosx: ['rx-escribir-en-solo-lectura'],
  terminos: ['tabla-de-paginas', 'entrada-de-tabla-de-paginas', 'recorrido-de-tablas'],
  fuentes: [
    '03-libro-2023-ostep-18-vm-paging',
    '03-libro-2023-ostep-20-vm-smalltables',
    'intel-2026-sdm-vol3a',
    '03-especificacion-2021-riscv-priv',
    '03-libro-2025-xv6-riscv-rev5',
    '03-guia_curso-2024-mit-6.1810-pgtbl',
    '03-guia_curso-2024-mit-61810-l-vm',
    '03-especificacion-2019-arm-mmu-guide-2020',
    '03-especificacion-2025-linux-page-tables',
    '03-especificacion-2025-kdoc-x86_64_mm_memory_map',
    '03-especificacion-2025-kdoc-x86_64_5level_paging',
    '03-especificacion-2017-intel-5level-wp',
    '03-guia_curso-2005-lwn-4level',
    '03-guia_curso-2017-lwn-5level',
  ],
  lecturas: [
    '03-guia_curso-2023-ostep-hw-vm-paging',
    '03-guia_curso-2023-ostep-hw-vm-smalltables',
    '03-libro-2004-gorman-understand',
    '03-ref-2005-bovet-cesati-understanding-linux-kernel',
  ],
});

const tlb = planificar({
  id: 'tlb',
  titulo: 'Una caché para las traducciones',
  pregunta:
    'Si cada acceso a memoria necesita recorrer cuatro tablas, ¿cómo es que mi programa no va cinco veces más lento?',
  promesa:
    'Sabrás explicar qué guarda la TLB, calcular cuánta memoria cubre, distinguir un fallo de TLB de un fallo de página y de un fallo de caché, y decir qué hay que invalidar cuando cambia una tabla y a quién hay que avisar.',
  bloques: ['E'],
  temas: [
    {
      id: 'que-guarda-la-tlb',
      compromiso:
        'Explicar qué guarda una entrada de TLB (página virtual, marco, permisos, identificador de espacio) y por qué casi siempre acierta.',
    },
    {
      id: 'acierto-y-fallo',
      compromiso:
        'Seguir un acceso con acierto de TLB y otro con fallo, y contar cuántos accesos a memoria hace cada uno.',
    },
    {
      id: 'tres-fallos-distintos',
      compromiso:
        'Distinguir un fallo de TLB, un fallo de página y un fallo de caché: qué falta en cada caso, quién lo resuelve y cuánto tarda.',
    },
    {
      id: 'quien-rellena-la-tlb',
      compromiso:
        'Comparar la TLB que rellena el hardware recorriendo las tablas (x86-64, AArch64) con la que rellena el sistema operativo cuando falla (MIPS), qué deja libre cada diseño y qué política de reemplazo elige qué entrada expulsar cuando la TLB se llena.',
    },
    {
      id: 'alcance',
      compromiso:
        'Calcular el alcance de una TLB (número de entradas por tamaño de página) con las cifras de Zen 4, 72 entradas en el primer nivel de datos y 3072 en el segundo (288 KiB y 12 MiB con páginas de 4 KiB), y compararlo con la memoria que toca un programa real.',
    },
    {
      id: 'varias-tlb',
      compromiso:
        'Explicar por qué hay varias TLB (de instrucciones, de datos, de segundo nivel) y cachés de recorrido que guardan los niveles intermedios de la tabla.',
    },
    {
      id: 'medir-el-tamano-de-la-tlb',
      compromiso:
        'Estimar el tamaño de la TLB con un programa que toca cada vez más páginas y ver el salto de tiempo cuando dejan de caber.',
    },
    {
      id: 'orden-de-recorrido',
      compromiso:
        'Explicar por qué recorrer una matriz grande por filas o por columnas cambia los fallos de TLB, con lo imprescindible de `a[i][j]` en C (las filas van una detrás de otra en la memoria), y medir la diferencia.',
    },
    {
      id: 'al-cambiar-de-proceso',
      compromiso:
        'Explicar qué pasa con la TLB al cambiar de proceso: vaciarla entera o etiquetar cada entrada con un identificador de espacio (ASID, PCID).',
    },
    {
      id: 'paginas-globales',
      compromiso:
        'Explicar para qué sirve marcar como globales las páginas del núcleo del sistema operativo y qué cambió en eso la separación de tablas contra Meltdown.',
    },
    {
      id: 'invalidar-una-entrada',
      compromiso:
        'Decir cuándo hay que invalidar una entrada (al quitar una proyección o cambiar un permiso) y con qué instrucción se hace en cada arquitectura (INVLPG, SFENCE.VMA, TLBI).',
    },
    {
      id: 'derribo-entre-nucleos',
      compromiso:
        'Explicar por qué, al cambiar una tabla que usan varios núcleos, hay que avisarles con una interrupción (el derribo de TLB), y medir cuántas provoca un `munmap`.',
    },
    {
      id: 'evitar-derribos',
      compromiso:
        'Explicar dos maneras de ahorrarse trabajo con la TLB: llevar la cuenta de qué núcleos tienen cada traducción para avisar solo a esos (RadixVM) y no cambiar de tabla cuando el sistema operativo ejecuta un hilo suyo que no la necesita (la TLB perezosa de Linux).',
    },
  ],
  prerrequisitos: ['traducir-direcciones', 'cache'],
  dialogaCon: ['jerarquia-de-caches', 'paginas-enormes', 'llamadas-al-sistema', 'hilos'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laboratorios: ['lab03'],
  laminas: ['lam-tlb-junto-a-la-mmu'],
  instrumentos: ['ins-tlb-y-recorrido'],
  rayosx: ['rx-munmap-y-derribos-de-tlb'],
  terminos: ['tlb', 'alcance-de-la-tlb', 'invalidacion-de-tlb'],
  fuentes: [
    '03-libro-2023-ostep-19-vm-tlbs',
    'drepper-2007-memory',
    'intel-2026-sdm-vol3a',
    'amd-2023-sog-zen4-57647',
    '03-especificacion-2019-arm-mmu-guide-2020',
    '03-paper-2010-barr-pwc-2010',
    '03-paper-2013-clements-radixvm-2013',
    '03-especificacion-2025-kdoc-mm_active_mm',
    '03-especificacion-2025-kdoc-x86_pti',
    '03-especificacion-2021-riscv-priv',
    'slotin-2022-alg-04_paging_tlb',
  ],
});

const fallosDePagina = planificar({
  id: 'fallos-de-pagina',
  titulo: 'Fallos que no son errores',
  pregunta: 'Si pido un gigabyte con mmap y el sistema me lo da al instante, ¿dónde está ese gigabyte?',
  promesa:
    'Sabrás seguir un fallo de página desde la MMU hasta el núcleo, distinguir un fallo menor de uno mayor, explicar la copia en escritura y separar las direcciones reservadas, la memoria comprometida y la residente.',
  bloques: ['E', 'D'],
  temas: [
    {
      id: 'viaje-de-un-fallo',
      compromiso:
        'Seguir un fallo de página entero: la MMU no encuentra la traducción, el procesador anota la dirección y salta al núcleo, el núcleo busca la región, pone un marco y repite la instrucción.',
    },
    {
      id: 'regiones-del-proceso',
      compromiso:
        'Explicar cómo sabe el núcleo si una dirección es válida, mirando las regiones del proceso (las VMA de Linux), y qué hace cuando no pertenece a ninguna.',
    },
    {
      id: 'menor-y-mayor',
      compromiso:
        'Distinguir un fallo menor, que se resuelve sin tocar el disco, de uno mayor, que espera una lectura, y contar los dos con `getrusage`.',
    },
    {
      id: 'paginacion-por-demanda',
      compromiso:
        'Explicar la paginación por demanda (el marco llega la primera vez que se toca la página) y medir cuántos fallos da recorrer una región recién pedida con `mmap`, leyendo lo imprescindible del programa: `mmap` devuelve la dirección de la región como `void *`, se guarda en un `char *` y `p[i * 4096]` es el byte que está `i * 4096` posiciones más allá.',
    },
    {
      id: 'pagina-de-ceros',
      compromiso:
        'Explicar por qué leer memoria anónima recién pedida no gasta marcos (todas sus páginas apuntan a una página de ceros compartida) y qué pasa en la primera escritura.',
    },
    {
      id: 'copia-en-escritura',
      compromiso:
        'Explicar la copia en escritura: tras `fork`, padre e hijo comparten los marcos de página marcados como de solo lectura; el primero que escribe provoca un fallo que copia la página, y si ya nadie más la usa, porque el hijo ha muerto, el fallo se resuelve con solo volver a permitir la escritura, sin copiar.',
    },
    {
      id: 'fork-barato',
      compromiso:
        'Explicar por qué la copia en escritura abarata `fork` y en qué casos deja de hacerlo (padres con tablas de páginas enormes, hijos que escriben mucho).',
    },
    {
      id: 'fallo-mayor',
      compromiso:
        'Seguir un fallo mayor: la página está en un archivo o en el espacio de intercambio, el proceso se bloquea, otro usa el procesador mientras tanto y la instrucción se repite al volver.',
    },
    {
      id: 'reservar-comprometer-residir',
      compromiso:
        'Separar tres cantidades que se suelen confundir (direcciones reservadas, memoria comprometida y memoria residente) y medir las tres en un mismo programa.',
    },
    {
      id: 'paginas-de-guarda',
      compromiso:
        'Explicar cómo `mprotect` y las páginas de guarda convierten un acceso indebido en un fallo controlado, como la página que vigila el final de una pila.',
    },
    {
      id: 'fallos-atendidos-por-el-programa',
      compromiso:
        'Explicar qué permite `userfaultfd`, que un programa atienda los fallos de página de una región suya, y para qué se usa.',
    },
    {
      id: 'sobrecompromiso',
      compromiso:
        'Explicar el sobrecompromiso de Linux, los tres modos de `overcommit_memory` y por qué una petición de memoria casi nunca falla aunque la memoria no alcance, ni con `mmap` ni con `malloc` (la función de C que pide memoria y da su dirección o `NULL`, que se cuenta entera más adelante).',
    },
    {
      id: 'otros-nucleos',
      compromiso:
        'Comparar cómo organizan los fallos FreeBSD y UVM (objetos de memoria y cadenas de copias en sombra) con las regiones y la caché de páginas de Linux.',
    },
  ],
  prerrequisitos: ['traducir-direcciones', 'procesos'],
  dialogaCon: ['archivos-en-memoria', 'reemplazo-de-paginas', 'medir-la-memoria', 'memoria-unificada'],
  laboratorios: ['lab03'],
  laminas: ['lam-viaje-de-un-fallo-de-pagina'],
  instrumentos: ['ins-contador-de-fallos'],
  rayosx: ['rx-fallos-de-una-region-nueva', 'rx-reservar-comprometer-residir'],
  terminos: [
    'fallo-de-pagina',
    'paginacion-por-demanda',
    'copia-en-escritura',
    'memoria-comprometida',
    'memoria-residente',
    'sobrecompromiso',
  ],
  fuentes: [
    '03-libro-2023-ostep-21-vm-beyondphys',
    '03-libro-2025-xv6-riscv-rev5',
    '03-guia_curso-2024-mit-6.1810-cow',
    '03-guia_curso-2024-mit-61810-l-pgfaults',
    'intel-2026-sdm-vol3a',
    '03-especificacion-2025-man-man2_getrusage',
    '03-especificacion-2025-man-man2_mmap',
    '03-especificacion-2025-man-man2_mprotect',
    '03-especificacion-2025-man-man2_madvise',
    '03-especificacion-2025-man-man2_fork',
    '03-especificacion-2025-man-man5_proc_meminfo',
    '03-especificacion-2025-man-man5_proc_pid_smaps',
    '03-especificacion-2025-man-man5_proc_pid_status',
    '03-especificacion-2025-kdoc-mm_overcommit_accounting',
    '03-especificacion-2025-kdoc-admin_sysctl_vm',
    '03-especificacion-2025-kdoc-admin_mm_userfaultfd',
    '03-paper-1999-cranor-uvm-1999',
    '03-especificacion-2025-freebsd-vm-design',
    '03-especificacion-2025-freebsd-arch-vm',
    '03-paper-2019-baumann-fork-2019',
  ],
  lecturas: ['03-libro-2023-ostep-23-vm-complete', '03-guia_curso-2009-duarte-kernel-mm'],
});

const archivosEnMemoria = planificar({
  id: 'archivos-en-memoria',
  titulo: 'Archivos en la memoria',
  pregunta:
    '¿Por qué la segunda vez que abro el mismo archivo grande carga en un instante, y qué gano si en vez de read uso mmap?',
  promesa:
    'Sabrás explicar qué es la caché de páginas, qué le pasa al archivo cuando escribes en una proyección compartida o en una privada, cuándo llegan los datos al disco y cómo darle pistas al núcleo.',
  bloques: ['E'],
  temas: [
    {
      id: 'read-copia-dos-veces',
      compromiso:
        'Seguir `read` desde el disco hasta el búfer del programa, leyendo `char buf[4096]` como 4096 bytes seguidos y `sizeof buf` como su tamaño, y explicar por qué los datos pasan antes por la caché de páginas.',
    },
    {
      id: 'cache-de-paginas',
      compromiso:
        'Explicar la caché de páginas: trozos de archivo del tamaño de una página, compartidos por todos los procesos y expulsables cuando falta memoria.',
    },
    {
      id: 'la-segunda-lectura',
      compromiso:
        'Explicar por qué la segunda lectura de un archivo es mucho más rápida, y comprobar qué páginas de un archivo están ya en memoria con `mincore`.',
    },
    {
      id: 'proyectar-un-archivo',
      compromiso:
        'Explicar qué hace `mmap` con un archivo (las páginas virtuales del proceso apuntan a los marcos de la caché y los datos no se copian), leyendo sus banderas unidas por `|`, cada una un bit distinto, y la comprobación del resultado con `MAP_FAILED`.',
    },
    {
      id: 'compartida-o-privada',
      compromiso:
        'Distinguir `MAP_SHARED` de `MAP_PRIVATE` y predecir qué ven el archivo y los demás procesos después de escribir en cada una.',
    },
    {
      id: 'paginas-sucias',
      compromiso:
        'Explicar qué es una página sucia, cuándo la escribe el núcleo en el disco y qué aseguran `msync` y `fsync`.',
    },
    {
      id: 'read-o-mmap',
      compromiso:
        'Comparar `read` y `mmap` para leer un archivo grande por lo que cuesta cada una (copias, fallos de página, cambios en las tablas) y decir cuándo conviene cada una.',
    },
    {
      id: 'memoria-anonima',
      compromiso:
        'Distinguir las páginas que tienen un archivo detrás de las anónimas, y explicar por qué solo las anónimas necesitan el espacio de intercambio.',
    },
    {
      id: 'madvise',
      compromiso:
        'Usar `madvise` para avisar al núcleo de cómo se va a recorrer una región (en orden, al azar, ya no la necesito) y decir qué hace con cada aviso.',
    },
    {
      id: 'mlock',
      compromiso:
        'Explicar qué hace `mlock`, quién lo necesita (claves criptográficas, programas de tiempo real) y qué límites le pone el sistema.',
    },
    {
      id: 'mremap',
      compromiso:
        'Explicar cómo `mremap` agranda o mueve una proyección cambiando solo las tablas de páginas, sin copiar los datos.',
    },
    {
      id: 'memoria-entre-procesos',
      compromiso:
        'Explicar cómo comparten memoria dos procesos (proyectando el mismo archivo o una región anónima compartida antes de `fork`) y qué les falta para usarla como canal.',
    },
    {
      id: 'donde-encaja-la-cache',
      compromiso:
        'Situar la caché de páginas entre las llamadas al sistema y cada sistema de archivos concreto, en la capa VFS de Linux.',
    },
  ],
  prerrequisitos: ['fallos-de-pagina'],
  dialogaCon: ['sistemas-de-archivos', 'reemplazo-de-paginas', 'medir-la-memoria', 'salir-del-proceso'],
  laboratorios: ['lab03'],
  laminas: ['lam-read-frente-a-mmap'],
  instrumentos: ['ins-compartida-o-privada'],
  rayosx: ['rx-privada-no-llega-al-archivo'],
  terminos: ['cache-de-paginas', 'proyeccion-de-memoria'],
  fuentes: [
    '03-guia_curso-2009-duarte-pagecache',
    '03-especificacion-2025-linux-mm-concepts',
    '03-especificacion-2025-kdoc-vfs',
    '03-libro-2025-xv6-riscv-rev5',
    '03-especificacion-2025-man-man2_mmap',
    '03-especificacion-2025-man-man2_madvise',
    '03-especificacion-2025-man-man2_mincore',
    '03-especificacion-2025-man-man2_mlock',
    '03-especificacion-2025-man-man2_mremap',
    '03-especificacion-2025-kdoc-mm_page_cache',
    '03-especificacion-2025-freebsd-arch-vm',
    '03-paper-1974-ritchie-unix-1974',
    '03-libro-2023-ostep-39-file-intro',
    '03-especificacion-2025-kdoc-mm-api',
    '03-especificacion-2025-kdoc-admin_sysctl_vm',
    '03-especificacion-2025-man-man5_proc_pid_smaps',
    '16_gui_2024_cmu_15445_03_database_storage_notes',
  ],
});

const reemplazoDePaginas = planificar({
  id: 'reemplazo-de-paginas',
  titulo: 'Cuando no cabe todo',
  pregunta:
    '¿Por qué el ordenador se arrastra cuando abro una pestaña más, si el disco tiene sitio de sobra?',
  promesa:
    'Sabrás simular a mano las políticas de reemplazo de páginas, explicar el conjunto de trabajo de Denning y la hiperpaginación, y leer lo que hace Linux cuando le falta memoria.',
  bloques: ['E'],
  temas: [
    {
      id: 'la-memoria-como-cache',
      compromiso:
        'Explicar por qué la memoria física se comporta como una caché de las páginas de todos los procesos y cuánto cuesta un fallo cuando la página está en el disco.',
    },
    {
      id: 'optima-de-belady',
      compromiso:
        'Aplicar la política óptima de Belady a una secuencia de accesos y explicar por qué no se puede usar de verdad pero sirve de vara para medir a las demás.',
    },
    {
      id: 'fifo-y-su-anomalia',
      compromiso:
        'Simular FIFO con la secuencia 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5 y comprobar que falla 9 veces con 3 marcos y 10 con 4, aunque tenga más memoria.',
    },
    {
      id: 'lru',
      compromiso:
        'Explicar por qué LRU se acerca a la óptima en programas con localidad, con qué patrón falla siempre (un bucle algo mayor que la memoria) y por qué nadie la implementa exacta.',
    },
    {
      id: 'reloj',
      compromiso:
        'Simular el algoritmo del reloj con el bit de uso, explicar cómo aproxima LRU con muy poco trabajo y qué añade mirar también el bit de página modificada.',
    },
    {
      id: 'conjunto-de-trabajo',
      compromiso:
        'Definir el conjunto de trabajo W(t, τ) como lo hizo Denning en 1968 y usarlo para decidir cuántos marcos necesita un proceso para avanzar.',
    },
    {
      id: 'hiperpaginacion',
      compromiso:
        'Explicar la hiperpaginación (cuando la suma de los conjuntos de trabajo no cabe, el sistema se pasa el tiempo moviendo páginas) y reconocerla en una medida.',
    },
    {
      id: 'espacio-de-intercambio',
      compromiso:
        'Explicar qué va al espacio de intercambio y qué no, y por qué Chris Down defiende tenerlo aunque sobre memoria.',
    },
    {
      id: 'que-expulsa-linux',
      compromiso:
        'Explicar cómo decide Linux qué páginas expulsar, con listas de páginas activas e inactivas o con las generaciones de MGLRU, y qué trato distinto reciben las páginas de archivo y las anónimas.',
    },
    {
      id: 'comprimir-antes-de-escribir',
      compromiso:
        'Explicar qué hace zswap (comprimir en memoria las páginas que iban camino del intercambio) y en qué casos compensa.',
    },
    {
      id: 'leer-de-varias-en-varias',
      compromiso:
        'Explicar por qué al leer del intercambio se traen varias páginas seguidas (`page-cluster`) y qué se gana o se pierde con ello.',
    },
    {
      id: 'presion-de-memoria',
      compromiso:
        'Leer la presión de memoria con PSI (qué fracción del tiempo hubo tareas esperando memoria) y explicar por qué dice más que la memoria libre.',
    },
    {
      id: 'sin-memoria',
      compromiso:
        'Explicar qué hace Linux cuando ya no puede liberar nada: el asesino de procesos por falta de memoria, cómo elige a quién matar y cómo se le puede orientar.',
    },
    {
      id: 'recolector-contra-paginacion',
      compromiso:
        'Explicar por qué un recolector de basura, que recorre todo lo que el programa puede alcanzar para saber qué sigue vivo, convierte cada recolección en hiperpaginación si el montón está medio expulsado al disco, y qué propuso CRAMM en 2006.',
    },
  ],
  prerrequisitos: ['fallos-de-pagina'],
  dialogaCon: ['archivos-en-memoria', 'medir-la-memoria', 'cache', 'recolectar-basura'],
  hitos: ['ms-1968-denning-working-set', 'ms-2006-cramm-vm-gc-cooperation'],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026', 'he-full-stack-memory-and-ownership'],
  laboratorios: ['lab03'],
  laminas: ['lam-memoria-como-cache-de-paginas'],
  terminos: ['conjunto-de-trabajo', 'hiperpaginacion', 'espacio-de-intercambio'],
  fuentes: [
    '03-libro-2023-ostep-21-vm-beyondphys',
    '03-libro-2023-ostep-22-vm-beyondphys-policy',
    '03-paper-1968-denning-ws-1968',
    '03-guia_curso-2018-down-swap',
    '03-especificacion-2025-linux-mm-concepts',
    '03-especificacion-2025-kdoc-mglru',
    '03-especificacion-2025-kdoc-zswap',
    '03-especificacion-2025-kdoc-psi',
    '03-especificacion-2025-kdoc-admin_sysctl_vm',
    '03-paper-2006-yang-cramm-2006',
    '03-guia_curso-2023-ostep-hw-vm-beyondphys-policy',
    '03-libro-2004-gorman-understand',
  ],
  lecturas: [
    '03-ref-1980-denning-working-sets-past-present',
    '03-ref-2023-tanenbaum-bos-modern-os-5e',
    '03-paper-2022-weiner-tmo-2022',
  ],
});

const paginasEnormes = planificar({
  id: 'paginas-enormes',
  titulo: 'Páginas enormes',
  pregunta:
    '¿Por qué mi programa recorre la misma memoria casi el doble de rápido con páginas de 2 MiB, y por qué a veces gasta más memoria con ellas?',
  promesa:
    'Sabrás calcular cuánto cubre una entrada de TLB con páginas de 4 KiB, 2 MiB y 1 GiB, pedirle páginas enormes a Linux de las dos maneras que admite y explicar lo que cuestan.',
  bloques: ['E'],
  temas: [
    {
      id: 'tres-tamanos',
      compromiso:
        'Calcular cuánta memoria cubre una entrada de TLB con páginas de 4 KiB, 2 MiB y 1 GiB, y cuántas entradas hacen falta en cada caso para cubrir 1 GiB.',
    },
    {
      id: 'un-nivel-menos',
      compromiso:
        'Explicar cómo una página de 2 MiB acorta el recorrido de la tabla en un nivel (el bit de tamaño en la entrada del directorio) y qué bits de la dirección pasan a ser desplazamiento.',
    },
    {
      id: 'el-problema-en-2002',
      compromiso:
        'Resumir el problema que plantearon Navarro y otros en 2002 (un alcance de TLB de un megabyte o menos frente a memorias mucho mayores) y su propuesta de apartar marcos de página seguidos y promover después.',
    },
    {
      id: 'hugetlbfs',
      compromiso:
        'Pedir páginas enormes de forma explícita con hugetlbfs y `MAP_HUGETLB`, y explicar por qué hay que apartarlas antes de usarlas.',
    },
    {
      id: 'thp',
      compromiso:
        'Explicar las páginas enormes transparentes (THP), que el núcleo usa sin que el programa las pida, y sus modos `always`, `madvise` y `never`.',
    },
    {
      id: 'medir-la-diferencia',
      compromiso:
        'Medir los fallos de página al recorrer 2 MiB con páginas normales y con una enorme (512 frente a 1) y comprobar en `smaps` cuál se usó.',
    },
    {
      id: 'marcos-seguidos',
      compromiso:
        'Explicar por qué una página de 2 MiB necesita 512 marcos seguidos y alineados, y qué hace el núcleo cuando la memoria física está fragmentada.',
    },
    {
      id: 'khugepaged',
      compromiso:
        'Explicar qué hace `khugepaged` (juntar en segundo plano páginas pequeñas en una enorme) y qué ajustes lo controlan.',
    },
    {
      id: 'hinchazon',
      compromiso:
        'Explicar la hinchazón de memoria (una página enorme medio usada sigue ocupando 2 MiB) con la medida que hizo Ingens en Redis.',
    },
    {
      id: 'pausas-raras',
      compromiso:
        'Explicar por qué juntar o partir páginas enormes en mal momento produce pausas en un servidor, y qué propone Ingens para repartirlas con justicia.',
    },
    {
      id: 'en-aarch64',
      compromiso:
        'Comparar los tamaños de página enorme de x86-64 con los de AArch64 y su bit de entradas contiguas.',
    },
    {
      id: 'segmentos-directos',
      compromiso:
        'Explicar la propuesta de segmentos directos de Basu y otros (2013) para servidores con mucha memoria, y a qué renuncian a cambio.',
    },
    {
      id: 'asignador-que-piensa-en-paginas',
      compromiso:
        'Explicar cómo TEMERAIRE coloca los objetos de TCMalloc pensando en las páginas enormes y qué mejora midió Google en sus servidores.',
    },
  ],
  prerrequisitos: ['tlb', 'fallos-de-pagina'],
  dialogaCon: ['medir-la-memoria', 'arenas-pools-y-slabs', 'asignadores-multinucleo'],
  hitos: ['ms-2002-superpages-tlb'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  laboratorios: ['lab03'],
  laminas: ['lam-una-entrada-de-tlb-tres-tamanos'],
  instrumentos: ['ins-memoria-fisica-fragmentada'],
  rayosx: ['rx-una-region-de-512-paginas-o-de-una'],
  terminos: ['pagina-enorme'],
  fuentes: [
    '03-paper-2002-navarro-superpages-2002',
    '03-guia_curso-2011-lwn-thp',
    '03-especificacion-2025-kdoc-admin_mm_transhuge',
    '03-especificacion-2025-kdoc-admin_mm_hugetlbpage',
    '03-especificacion-2025-linux-mm-concepts',
    '03-especificacion-2025-linux-proc',
    '03-especificacion-2025-man-man2_madvise',
    'intel-2026-sdm-vol3a',
    'amd-2023-sog-zen4-57647',
    '03-especificacion-2019-arm-mmu-guide-2020',
    '03-paper-2016-kwon-ingens-2016',
    '03-paper-2013-basu-directseg-2013',
    '03-paper-2021-hunter-tcmalloc-2021',
  ],
  lecturas: ['03-paper-2019-panwar-hawkeye-2019'],
});

const medirLaMemoria = planificar({
  id: 'medir-la-memoria',
  titulo: 'Cuánta memoria usa esto',
  pregunta:
    'Cuatro copias de mi programa marcan cien megas cada una en top, pero al abrirlas la memoria libre solo baja cien. ¿Cuánto ocupa de verdad cada una?',
  promesa:
    'Sabrás leer la memoria residente, la proporcional y la única de un proceso, estimar cuánta necesita de verdad, ponerle un límite con un grupo de control y reconocer cuándo importa en qué nodo NUMA está.',
  bloques: ['E', 'D'],
  temas: [
    {
      id: 'tres-cifras-ciertas',
      compromiso:
        'Explicar por qué `top`, el monitor del sistema y un contenedor dan cifras distintas para el mismo proceso, y qué mide cada uno.',
    },
    {
      id: 'memoria-residente',
      compromiso:
        'Explicar qué cuenta la memoria residente (RSS) y por qué la suma de las de todos los procesos puede pasar de la memoria física que hay.',
    },
    {
      id: 'memoria-proporcional',
      compromiso:
        'Calcular la memoria proporcional (PSS) repartiendo cada página compartida entre quienes la comparten, y comprobar el cálculo con cuatro procesos que comparten 100 MiB.',
    },
    {
      id: 'memoria-unica',
      compromiso:
        'Calcular la memoria única de un proceso (la que se liberaría si muriera) y explicar por qué es la cifra que hay que mirar para decidir qué cerrar.',
    },
    {
      id: 'leer-smaps',
      compromiso:
        'Leer `/proc/PID/smaps` región a región (Rss, Pss, Shared, Private, Anonymous, Swap) y usar `status` y `maps` para el resumen.',
    },
    {
      id: 'libre-y-disponible',
      compromiso: 'Leer `/proc/meminfo` y explicar por qué la memoria libre y la disponible no son lo mismo.',
    },
    {
      id: 'cuanta-necesita',
      compromiso:
        'Explicar por qué la memoria residente no dice cuánta necesita un programa, y estimar su conjunto de trabajo limpiando y leyendo el bit de referencia, como propone Gregg.',
    },
    {
      id: 'paginas-ociosas',
      compromiso:
        'Explicar el seguimiento de páginas ociosas y DAMON: cómo saber qué memoria no se ha tocado en un intervalo sin parar el programa.',
    },
    {
      id: 'grupos-de-control',
      compromiso:
        'Explicar qué cuenta un grupo de control de memoria (incluida la caché de páginas de sus procesos), cómo se le pone un máximo y qué pasa al alcanzarlo.',
    },
    {
      id: 'presion-por-grupo',
      compromiso:
        'Leer la presión de memoria de un grupo con PSI y usarla para actuar antes de que tenga que hacerlo el asesino de procesos.',
    },
    {
      id: 'acceso-no-uniforme',
      compromiso:
        'Medir el acceso no uniforme a la memoria (NUMA), presentado en el volumen 1: nodos, distancias y por qué la misma lectura tarda distinto según el núcleo que la haga.',
    },
    {
      id: 'politicas-numa',
      compromiso:
        'Explicar las políticas de reparto de memoria entre nodos (local, entrelazada, ligada a un nodo, preferida) y cómo se eligen con `numactl` o `mbind`.',
    },
    {
      id: 'memoria-fisica-por-dentro',
      compromiso:
        'Explicar cómo describe Linux la memoria física (nodos, zonas y páginas) y dónde se leen sus cuentas.',
    },
  ],
  prerrequisitos: ['fallos-de-pagina'],
  dialogaCon: ['archivos-en-memoria', 'reemplazo-de-paginas', 'contenedores', 'mover-datos', 'medir'],
  laboratorios: ['lab03'],
  laminas: ['lam-cuatro-procesos-cien-megas'],
  instrumentos: ['ins-que-numero-mirar'],
  rayosx: ['rx-pss-al-morir-los-hermanos'],
  terminos: ['memoria-proporcional', 'grupo-de-control'],
  fuentes: [
    '03-especificacion-2025-man-man5_proc_pid_smaps',
    '03-especificacion-2025-man-man5_proc_pid_status',
    '03-especificacion-2025-man-man5_proc_pid_maps',
    '03-especificacion-2025-man-man5_proc_meminfo',
    '03-especificacion-2025-linux-proc',
    '03-guia_curso-2018-gregg-wss',
    '03-especificacion-2025-kdoc-admin_mm_idle_page_tracking',
    '03-especificacion-2025-kdoc-damon-design',
    '03-especificacion-2025-kdoc-psi',
    '03-especificacion-2025-kdoc-mm_numa',
    '03-especificacion-2025-kdoc-admin_mm_numa_policy',
    '03-especificacion-2025-kdoc-mm_physical_memory',
    'drepper-2007-memory',
  ],
  lecturas: ['03-ref-2020-gregg-systems-performance-2e'],
});

const sistemasDeArchivos = planificar({
  id: 'sistemas-de-archivos',
  titulo: 'Del nombre al byte en el disco',
  pregunta:
    'Si un archivo es una lista de bloques repartidos por el disco, ¿cómo llega el sistema desde su nombre hasta el primer byte?',
  promesa:
    'Sabrás explicar cómo funciona un disco duro y un SSD por dentro, qué hace la interfaz de archivos y directorios, cómo organiza un sistema de archivos sus bloques e inodos y cómo la capa VFS permite que el mismo read sirva para cualquier sistema de archivos.',
  bloques: ['E'],
  temas: [
    {
      id: 'disco-que-gira',
      compromiso:
        'Calcular el tiempo de una lectura en un disco duro (búsqueda, giro y transferencia) y explicar por qué leer al azar es cientos de veces más lento que leer seguido.',
    },
    {
      id: 'memoria-flash',
      compromiso:
        'Explicar por qué una memoria flash no puede sobrescribir una página, qué hace la capa de traducción de un SSD y por qué se desgasta.',
    },
    {
      id: 'la-interfaz',
      compromiso:
        'Usar la interfaz que ve el programa (abrir, leer, escribir, moverse con `lseek`, cerrar) y explicar qué guarda el núcleo de cada archivo abierto.',
    },
    {
      id: 'nombres-y-enlaces',
      compromiso:
        'Explicar qué es un directorio, qué son un enlace duro y uno simbólico, y por qué borrar un archivo es quitarle un nombre.',
    },
    {
      id: 'forma-en-disco',
      compromiso:
        'Dibujar la forma en disco de un sistema de archivos sencillo (superbloque, mapas de bits, tabla de inodos y datos) y calcular en qué sector está un inodo dado.',
    },
    {
      id: 'punteros-del-inodo',
      compromiso:
        'Explicar el índice de varios niveles de un inodo (punteros directos, indirectos y doblemente indirectos) y calcular el archivo más grande que admite.',
    },
    {
      id: 'ffs',
      compromiso:
        'Explicar qué cambió el Fast File System (grupos de cilindros, cada archivo cerca de su directorio) y por qué el primer sistema de archivos de UNIX aprovechaba solo un 2 % del ancho de banda del disco.',
    },
    {
      id: 'una-interfaz-muchos-sistemas',
      compromiso:
        'Explicar cómo la capa VFS de Linux consigue que el mismo `read` funcione sobre ext4, XFS o un sistema de archivos en red.',
    },
  ],
  prerrequisitos: ['llamadas-al-sistema', 'archivos-en-memoria'],
  dialogaCon: ['procesos', 'sobrevivir-a-un-apagon', 'motor-de-almacenamiento'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
  laminas: ['lam-capas-de-un-sistema-de-archivos'],
  instrumentos: ['ins-del-nombre-al-byte', 'ins-inodo-y-sus-punteros', 'ins-memoria-flash'],
  terminos: ['sistema-de-archivos', 'inodo'],
  fuentes: [
    '03-paper-1974-ritchie-unix-1974',
    '03-libro-2023-ostep-37-file-disks',
    '03-libro-2023-ostep-39-file-intro',
    '03-libro-2023-ostep-40-file-implementation',
    '03-libro-2023-ostep-41-file-ffs',
    '03-libro-2023-ostep-44-file-ssd',
    '03-libro-2025-xv6-riscv-rev5',
    '03-libro-2010-tlpi-04',
    '03-especificacion-2025-kdoc-vfs',
  ],
  lecturas: ['03-ref-2014-mckusick-freebsd-design-2e'],
});

const sobrevivirAUnApagon = planificar({
  id: 'sobrevivir-a-un-apagon',
  titulo: 'Sobrevivir a un apagón',
  pregunta:
    'Si se va la luz justo cuando guardo un archivo, ¿qué encuentro al encender: el viejo, el nuevo o basura?',
  promesa:
    'Sabrás explicar qué queda a medias en un disco si se corta la corriente durante una escritura y cómo protegen la coherencia fsck, el registro por diario, la escritura sin sobrescribir y fsync.',
  bloques: ['E'],
  temas: [
    {
      id: 'el-apagon',
      compromiso:
        'Explicar por qué añadir un bloque a un archivo exige tres escrituras (el mapa de libres, el inodo y los datos) y qué contradicción queda en el disco si solo llegan una o dos.',
    },
    {
      id: 'guardar-renombrando',
      compromiso:
        'Explicar por qué los programas guardan escribiendo un archivo temporal y renombrándolo después, y qué garantiza `rename`.',
    },
    {
      id: 'fsync',
      compromiso:
        'Explicar qué asegura `fsync` y qué no, y por qué después de un `rename` también hay que sincronizar el directorio.',
    },
    {
      id: 'fsck',
      compromiso:
        'Explicar qué comprueba `fsck` al arrancar y por qué tarda más cuanto mayor es el disco, aunque solo haya un error.',
    },
    {
      id: 'registro-por-diario',
      compromiso:
        'Seguir una escritura con registro por diario (escribir en el diario, confirmar, escribir en su sitio y liberar) y decir qué se recupera si el corte llega en cada paso.',
    },
    {
      id: 'diario-de-metadatos',
      compromiso:
        'Distinguir el diario de datos del de metadatos y explicar en qué orden escribe ext4 en su modo habitual para no dejar basura dentro de un archivo.',
    },
    {
      id: 'no-sobrescribir',
      compromiso:
        'Explicar el sistema de archivos por registro (LFS): escribir siempre al final, el mapa de inodos y la limpieza, y por qué un SSD hace lo mismo por dentro.',
    },
    {
      id: 'de-extremo-a-extremo',
      compromiso:
        'Aplicar el argumento de Saltzer, Reed y Clark (1984) a guardar archivos: la única comprobación que asegura que los datos llegaron bien es la que hace la aplicación.',
    },
  ],
  prerrequisitos: ['sistemas-de-archivos'],
  dialogaCon: ['archivos-en-memoria', 'motor-de-almacenamiento', 'arboles-lsm', 'transacciones'],
  hiperaristas: ['he-distributed-systems-and-system-design'],
  instrumentos: ['ins-corte-de-luz-en-el-diario'],
  terminos: ['registro-por-diario'],
  fuentes: [
    '03-especificacion-2025-kdoc-vfs',
    '03-libro-2023-ostep-39-file-intro',
    '03-libro-2023-ostep-42-file-journaling',
    '03-libro-2023-ostep-43-file-lfs',
    '03-libro-2023-ostep-44-file-ssd',
    '03-libro-2025-xv6-riscv-rev5',
    '03-paper-1984-saltzer-end2end-1984',
  ],
});

const virtualizacion = planificar({
  id: 'virtualizacion',
  titulo: 'Máquinas virtuales',
  pregunta:
    '¿Cómo puede correr un sistema operativo entero dentro de otro creyendo que controla el procesador y la memoria física?',
  promesa:
    'Sabrás explicar cómo un hipervisor atrapa y emula a un sistema operativo invitado, cómo se traducen sus direcciones dos veces y cómo le recupera memoria sin que se entere.',
  bloques: ['E'],
  temas: [
    {
      id: 'un-piso-mas-arriba',
      compromiso:
        'Explicar qué hace un hipervisor (darle a un sistema operativo entero la ilusión de tener el hardware) y en qué se distingue de la memoria virtual que tiene cada proceso.',
    },
    {
      id: 'atrapar-y-emular',
      compromiso:
        'Explicar cómo el núcleo invitado ejecuta instrucciones privilegiadas que el hipervisor atrapa y emula, y qué tiene que hacer el procesador para que eso funcione.',
    },
    {
      id: 'tres-clases-de-direcciones',
      compromiso:
        'Distinguir la dirección virtual del invitado, su dirección «física» y la dirección de máquina, con la terminología que usa Waldspurger.',
    },
    {
      id: 'tablas-en-sombra',
      compromiso:
        'Explicar las tablas de páginas en sombra, en las que el hipervisor traduce directamente de virtual del invitado a máquina, y cuánto le cuesta tenerlas al día.',
    },
    {
      id: 'traduccion-anidada',
      compromiso:
        'Recorrer una traducción anidada (EPT de Intel) y contar hasta 24 lecturas de memoria en un fallo de TLB cuando hay cuatro niveles en cada dimensión.',
    },
    {
      id: 'globo',
      compromiso:
        'Explicar el globo de memoria: un controlador dentro del invitado que pide memoria para que el hipervisor pueda quitársela sin que el invitado lo sepa.',
    },
    {
      id: 'impuesto-a-la-memoria-ociosa',
      compromiso:
        'Explicar el impuesto a la memoria ociosa de VMware ESX (cobrar más por la memoria que un invitado no usa) y cómo se estima qué parte usa.',
    },
    {
      id: 'compartir-por-contenido',
      compromiso:
        'Explicar cómo se comparten páginas idénticas entre invitados buscándolas por su contenido (ESX en 2002, KSM en Linux) y qué cuesta buscarlas.',
    },
  ],
  prerrequisitos: ['traducir-direcciones', 'tlb'],
  dialogaCon: ['nucleo-y-privilegios', 'memoria-virtual', 'contenedores', 'maquina-virtual'],
  hitos: ['ms-2002-waldspurger-virtualization-memory'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laminas: ['lam-globo-de-memoria'],
  instrumentos: ['ins-recorrido-bidimensional'],
  terminos: ['hipervisor', 'maquina-virtual-de-sistema', 'traduccion-anidada'],
  fuentes: [
    '03-libro-2023-ostep-b-vmm-intro',
    '03-paper-2002-waldspurger-esx-2002',
    '03-especificacion-2017-intel-5level-wp',
    '03-paper-2010-barr-pwc-2010',
    '03-especificacion-2025-kdoc-ksm',
  ],
});

const contenedores = planificar({
  id: 'contenedores',
  titulo: 'Contenedores',
  pregunta:
    '¿Qué diferencia hay de verdad entre correr mi servicio en una máquina virtual y en un contenedor, si los dos parecen un ordenador aparte?',
  promesa:
    'Sabrás explicar cómo un contenedor aísla procesos corrientes sobre el mismo núcleo del sistema operativo con espacios de nombres, grupos de control y filtros seccomp, y comparar qué comparte y qué puede romper frente a un proceso y a una máquina virtual.',
  bloques: ['E'],
  temas: [
    {
      id: 'un-contenedor-por-dentro',
      compromiso:
        'Explicar que un contenedor no virtualiza el hardware: es un grupo de procesos corrientes sobre el mismo núcleo, con una vista recortada, unos límites y un filtro.',
    },
    {
      id: 'espacios-de-nombres',
      compromiso:
        'Enumerar los espacios de nombres de Linux (PID, montajes, red, usuarios, UTS, IPC, cgroup) y decir qué recorta cada uno.',
    },
    {
      id: 'limites-de-un-contenedor',
      compromiso:
        'Explicar cómo usa un contenedor los grupos de control para limitar memoria y procesador, con lo aprendido al medir la memoria de un grupo.',
    },
    {
      id: 'seccomp',
      compromiso:
        'Explicar cómo filtra seccomp las llamadas al sistema de un proceso, y leer en `/proc` qué procesos de una máquina tienen un filtro puesto.',
    },
    {
      id: 'espacios-sin-privilegio',
      compromiso:
        'Explicar por qué algunas distribuciones impiden que un usuario corriente cree espacios de nombres de usuario y qué se ve al intentarlo con `unshare` y `sysctl`.',
    },
    {
      id: 'montar-un-contenedor-a-mano',
      compromiso:
        'Construir a mano un contenedor mínimo con `unshare` y sus opciones sobre un directorio temporal sin privilegios, ver qué cambia en los PID y en los montajes, y comprobar qué permite y qué bloquea la política del sistema.',
    },
    {
      id: 'que-comparte-cada-forma',
      compromiso:
        'Comparar procesos, contenedores y máquinas virtuales por lo que comparten (núcleo del sistema operativo, hardware, memoria física) y por lo que deja pasar un fallo de aislamiento en cada caso.',
    },
  ],
  prerrequisitos: ['procesos', 'medir-la-memoria', 'virtualizacion'],
  dialogaCon: ['nucleo-y-privilegios', 'memoria-virtual', 'llamadas-al-sistema'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laminas: ['lam-tres-formas-de-aislar'],
  terminos: ['espacio-de-nombres-de-linux', 'contenedor-de-linux'],
  fuentes: [
    '03-especificacion-2025-man-man2_clone',
    '03-especificacion-2025-man-man5_proc_pid_status',
    '03-especificacion-2025-kdoc-psi',
    '16_pap_2015_verma_borg_cluster_management_google_eurosys',
    'linux-2025-control-group-v2-6-18',
    '16_pap_2019_axboe_efficient_io_with_io_uring',
  ],
});

const leerOtrosLenguajes = planificar({
  id: 'leer-otros-lenguajes',
  titulo: 'El mismo programa en otros seis lenguajes',
  pregunta: 'Sé leer este programa en C. ¿Cuánto me falta para leerlo en C++, en Rust o en Python?',
  promesa:
    'Sabrás leer, pieza a pieza, un programa corto en C++, Java, Python, Rust, TypeScript y Bash: cómo se declara cada cosa, qué marca dónde empieza y acaba un bloque, cómo se imprime, qué hace el lenguaje sin que nadie lo escriba y en qué capítulo se cuenta entera cada construcción.',
  bloques: ['C'],
  temas: [
    {
      id: 'programa-de-partida',
      compromiso:
        'Leer una versión corta del primer programa de las partículas en C, con una sola partícula que avanza tres pasos de 3 en 3, nombrar sus piezas (`struct particula`, `mover`, `&p`, `for`, `printf` y llaves) y fijar las cinco preguntas que se le harán a cada lenguaje nuevo: cómo se declara una variable y una función, qué marca un bloque, cómo se imprime y por dónde empieza a ejecutarse.',
    },
    {
      id: 'cpp-funciones-dentro-del-tipo',
      compromiso:
        'Leer la partícula en C++ con una `struct` que lleva dentro su función: `p.mover()` donde C escribía `mover(&p)`, `x` y `v` usados sin `p->` dentro de `mover`, `Particula p{0, 3}` con llaves y `std::println` con `{}` donde `printf` ponía `%d`.',
    },
    {
      id: 'cpp-clase-que-nace-y-muere',
      compromiso:
        'Leer una `class` de C++ con su parte `public` y su parte `private`, un constructor con lista de inicialización (`: nombre_{nombre}, v_{v}`), un valor inicial escrito junto al campo (`int x_ = 0;`), un destructor (`~Particula`) y una función marcada `const`, y predecir en qué línea se imprimen «nace p1» y «muere p1».',
    },
    {
      id: 'cpp-nombres-y-angulos',
      compromiso:
        'Leer `sim::Particula` y `std::vector` como nombres que viven dentro de un espacio de nombres, con `::` para entrar en él, y los ángulos de `std::vector<int>` y de `static_cast<double>` como el hueco donde se escribe un tipo.',
    },
    {
      id: 'cpp-referencias-auto-y-lambda',
      compromiso:
        'Leer `const std::vector<int>& valores` como un parámetro que es otro nombre del vector de quien llama, sin copiarlo, `for (int valor : valores)` como un bucle que pasa por todos los elementos, `auto` como un tipo que escribe el compilador y `[](int paso, int x) { … }` como una función sin nombre guardada en una variable.',
    },
    {
      id: 'cpp-new-delete-y-molde',
      compromiso:
        'Leer `new sim::Particula{"p1", 3}` como la expresión que pide memoria y construye en ella el objeto, `delete p` como la que lo destruye y libera esa memoria, `nullptr` como el puntero nulo y `static_cast<double>(suma)` como una conversión pedida por escrito, y comprobar que sin ese molde la media sale 4 y no 4,5 sin un solo aviso del compilador.',
    },
    {
      id: 'java',
      compromiso:
        'Leer la partícula en Java: todo el código dentro de clases, `public static void main(String[] args)` como el punto de entrada, `new Particula(0, 3)` para crear el objeto, el constructor con `this.x = x` y el `+` de `System.out.println`, que convierte los números en texto y lo une.',
    },
    {
      id: 'python',
      compromiso:
        'Leer la partícula en Python: dos puntos y sangría donde C pone llaves, `def` y `class`, `self` como el objeto que llega primero a cada método, `__init__` como el constructor, `range(1, 4)`, que se para antes del 4, y las cadenas `f"…{paso}…"`, sin un solo tipo escrito.',
    },
    {
      id: 'rust',
      compromiso:
        'Leer la partícula en Rust: `fn`, `let` y `let mut`, el tipo detrás del nombre (`x: i32`), `impl Particula` para las funciones del tipo, `&self` y `&mut self`, el `&p` que presta la partícula a `informar`, el `!` de `println!`, que avisa de que es una macro, y el rango `1..=3`, que incluye el 3.',
    },
    {
      id: 'buscar-y-no-encontrar',
      compromiso:
        'Leer en Java, en Python y en Rust la función `buscar`, que recorre una lista y puede no encontrar nada: los arrays y las listas, el `for` que pasa por todos los elementos, `if` y `else`, `null`, `None` y `Option`, `match`, y qué pasa en cada uno cuando se usa el resultado sin comprobarlo.',
    },
    {
      id: 'typescript',
      compromiso:
        'Leer la partícula en TypeScript: los tipos escritos tras dos puntos, que se borran antes de ejecutar, `const` y `let`, la flecha `=>` de una función sin nombre, `new` y `this` como en Java y el texto entre comillas invertidas con `${}`.',
    },
    {
      id: 'bash',
      compromiso:
        'Leer la partícula en Bash: la primera línea `#!`, que elige el intérprete, variables sin tipo que se leen con `$`, `x=0` sin espacios junto al igual, `local`, `$1` y `$2` dentro de una función, `$(( x + v ))` para la cuenta, `$( … )` para recoger lo que imprime una orden, `do … done` donde C pone llaves y una función que entrega su resultado imprimiéndolo, porque su `return` solo da el código de salida, que tiene 8 bits.',
    },
    {
      id: 'lo-que-no-se-escribe',
      compromiso:
        'Señalar en cada versión lo que ocurre sin estar escrito (el objeto que llega a `mover` sin aparecer entre los paréntesis, la llamada al destructor dentro de `delete`, la conversión de los números a texto en el `+` de Java, los tipos que TypeScript borra antes de ejecutar y el proceso hijo que Bash crea para cada `$( … )`) y comprobar cada cosa con la herramienta que la enseña.',
    },
    {
      id: 'lo-que-contesta-el-compilador',
      compromiso:
        'Quitar una pieza en cada lenguaje y leer lo que contesta su compilador o su intérprete (`let` sin `mut` en Rust, un cuerpo sin sangrar en Python, un objeto `const` al que se le pide `mover()` en C++, `x = 0` con espacios en Bash) para saber qué exige cada uno.',
    },
    {
      id: 'tabla-de-construcciones',
      compromiso:
        'Reunir en una tabla todas las construcciones que han salido y, al lado de cada una, el capítulo del libro que la desmonta entera, para volver a ella cuando un programa posterior traiga algo que no se reconoce.',
    },
    {
      id: 'falsos-amigos',
      compromiso:
        'Separar los signos que se escriben igual y significan otra cosa según el lenguaje: `&` en C, en C++, en Rust y en Bash, `const` en C++ y en TypeScript, `new` en C++ y en Java, `let` en Rust y en TypeScript, los dos puntos de C++, Python, Rust y TypeScript, y el `=` entre dos partículas, que en C y en C++ copia, en Java y en Python hace que dos nombres lleven a la misma y en Rust la cambia de dueña.',
    },
  ],
  prerrequisitos: ['leer-un-programa'],
  dialogaCon: [
    'procesos',
    'ambito-y-vida',
    'objetos-y-abstraccion',
    'criterios-de-diseno-de-lenguajes',
    'unidades-de-traduccion',
    'simbolos-y-contexto',
    'clases',
    'construir-y-destruir',
    'referencias',
    'deduccion-con-auto',
    'paquetes-y-lambdas',
    'conversiones',
    'de-cpp20-a-cpp23',
    'genericos-comparados',
    'jvm',
    'cadenas-en-java',
    'nombres-en-python',
    'prestamos',
  ],
  instrumentos: ['ins-lo-que-no-se-escribe'],
  terminos: [],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
    '09-2026-jls27',
    '06-2026-python-full-grammar-specification',
    '09-2026-python-glossary',
    '09-2015-downey-think-python-2nd-edition',
    '10-2026-the-rust-programming-language-print',
    '08-guide-2026-typescript-handbook-generics',
    '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
  ],
  lecturas: ['07-ref-2022-stroustrup-tour-cpp3', '10-2026-rust-by-example-print'],
  hilos: ['particulas'],
});

const objetosYValores = planificar({
  id: 'objetos-y-valores',
  titulo: 'Qué hay en la memoria',
  pregunta: 'Si 0.0 y -0.0 son iguales, ¿por qué memcmp dice que sus bytes son distintos?',
  promesa:
    'Sabrás distinguir valor, representación de objeto, tipo, almacenamiento, objeto, subobjeto, instancia y variable, y explicar la distinción de Strachey entre el sitio y lo que contiene.',
  bloques: ['D'],
  temas: [
    {
      id: 'valor-y-representacion',
      compromiso:
        'Distinguir el valor (lo que significa) de la representación de objeto (los bytes que lo guardan) con `0.0` y `-0.0`, y explicar por qué dos valores iguales pueden tener bytes distintos.',
    },
    {
      id: 'representacion-de-valor',
      compromiso:
        'Separar la representación de valor (los bits que cuentan) de los bytes de relleno, y explicar por qué dos `struct` iguales miembro a miembro pueden dar distinto en `memcmp`.',
    },
    {
      id: 'ver-los-bytes',
      compromiso:
        'Leer los bytes de cualquier objeto a través de `unsigned char` y compararlos con `memcmp`, que mira dos trozos de memoria byte a byte, y decir qué garantiza la norma de C cuando se hace.',
    },
    {
      id: 'tipo',
      compromiso:
        'Definir el tipo como lo que dice qué significan unos bytes y qué se puede hacer con ellos, y comprobar con los mismos cuatro bytes leídos como `int`, como `float` y como cuatro `unsigned char` que los bytes no guardan su tipo: lo pone la expresión que los lee, y la norma de C limita qué expresiones pueden hacerlo, como se verá con el tipo efectivo.',
    },
    {
      id: 'almacenamiento',
      compromiso:
        'Definir el almacenamiento como bytes con dirección, y explicar con la norma de C por qué un objeto es una región de almacenamiento cuyo contenido puede representar valores.',
    },
    {
      id: 'objeto-en-c-y-en-cpp',
      compromiso:
        'Comparar la definición de objeto de C (una región de almacenamiento) con la de C++ (algo que se crea, con tipo, tamaño y vida) y decir qué cambia en la práctica.',
    },
    {
      id: 'subobjetos',
      compromiso:
        'Explicar qué es un subobjeto (un miembro, un elemento de un array, la base de una clase) y cómo se relaciona su vida con la del objeto que lo contiene.',
    },
    {
      id: 'instancia',
      compromiso:
        'Explicar qué se añade al llamar «instancia» a un objeto (verlo como ejemplar de un tipo) y por qué en C un `int` es tan objeto como cualquier instancia de una clase.',
    },
    {
      id: 'variable',
      compromiso:
        'Definir una variable como un objeto, o una referencia, que tiene nombre, y señalar lo que guarda valores sin ser una variable: temporales, objetos dinámicos, elementos de un array.',
    },
    {
      id: 'el-sitio-y-lo-que-contiene',
      compromiso:
        'Explicar la distinción de Strachey de 1967 entre el sitio (L-value) y lo que hay dentro (R-value), y reconocerla en los dos lados de `x = x + 1`.',
    },
  ],
  prerrequisitos: ['bytes-y-texto', 'coma-flotante', 'memoria-virtual', 'leer-otros-lenguajes'],
  dialogaCon: ['formas-de-llegar-a-un-objeto', 'que-es-un-tipo', 'categorias-de-valor'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  laminas: ['lam-objeto-valor-y-representacion'],
  instrumentos: ['ins-bytes-de-un-valor'],
  rayosx: ['rx-mismo-valor-distintos-bytes'],
  terminos: [
    'objeto',
    'instancia',
    'variable',
    'valor',
    'representacion-de-objeto',
    'tipo',
    'almacenamiento',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
    '05-1967-strachey-fundamental-concepts-in-programming-languages',
    '04-libro-2024-modern-c',
  ],
  hilos: ['particulas'],
});

const formasDeLlegarAUnObjeto = planificar({
  id: 'formas-de-llegar-a-un-objeto',
  titulo: 'Cómo se llega a un objeto',
  pregunta:
    'Guardo la dirección de un elemento, el array crece y la dirección deja de servir. ¿Qué podía haber guardado en su lugar?',
  promesa:
    'Sabrás comparar dirección, puntero, referencia, handle e índice por lo que guardan y por lo que sobrevive al mover un objeto, distinguir identidad de igualdad y explicar qué significa «objeto» en C, C++, Java, Python y Rust.',
  bloques: ['D'],
  temas: [
    {
      id: 'direccion-y-puntero',
      compromiso:
        'Distinguir una dirección (un número) de un puntero (un valor con tipo que guarda una dirección y, como se verá más adelante, de dónde viene), y explicar por qué no son intercambiables.',
    },
    {
      id: 'handle-e-indice',
      compromiso:
        'Explicar qué es un handle (un número que solo entiende quien lo emitió) y qué es un índice (una posición en una colección), y qué ganan frente a un puntero cuando el array se mueve.',
    },
    {
      id: 'cinco-formas-de-llegar',
      compromiso:
        'Comparar las cinco maneras de llegar a un objeto (dirección, puntero, referencia, handle e índice) por lo que guardan, lo que se puede hacer con ellas y lo que sigue valiendo cuando el objeto cambia de sitio.',
    },
    {
      id: 'objetos-sin-sitio',
      compromiso:
        'Explicar por qué un objeto del programa puede no ocupar memoria al ejecutarse (vive en un registro o el compilador lo elimina) y por qué eso no cambia lo que el programa significa, con la máquina abstracta de la norma de C.',
    },
    {
      id: 'identidad-e-igualdad',
      compromiso:
        'Distinguir identidad de igualdad, y explicar por qué en CPython dos enteros iguales calculados por separado son el mismo objeto si son pequeños y dos objetos distintos si no, con una frontera que cambia con la versión y que el lenguaje no promete.',
    },
    {
      id: 'objeto-en-otros-lenguajes',
      compromiso:
        'Explicar qué es un objeto en Java (una instancia de una clase o un array, y las referencias son punteros a ellos), en Python (algo con identidad, tipo y valor) y en Rust (que habla de lugares y valores), y qué cambia respecto a C.',
    },
    {
      id: 'mito-del-objeto-en-el-monton',
      compromiso:
        'Refutar el mito 3 («todo objeto es una instancia de una clase en el montón») con un `int` local de C, un objeto de C++ con duración automática y un valor de Rust que nunca pasa por el montón.',
    },
  ],
  prerrequisitos: ['objetos-y-valores'],
  dialogaCon: ['referencias', 'objetos-en-java', 'pyobject', 'propiedad-en-rust', 'procedencia-de-punteros'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  mitos: [3],
  laboratorios: ['lab04'],
  laminas: ['lam-cinco-formas-de-llegar'],
  instrumentos: ['ins-cinco-maneras-de-llegar'],
  rayosx: ['rx-identidad-o-igualdad'],
  terminos: ['puntero', 'handle', 'indice'],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
    '09-2026-jls27',
    '08-guide-2026-python-datamodel',
    '10-2026-the-rust-reference-print',
    '04-guia_curso-2018-floooh-handles',
    '04-guia_curso-2018-ralfj-ptr1',
    '04-paper-2008-leroy-compcert-2008',
  ],
  hilos: ['particulas'],
});

const ambitoYVida = planificar({
  id: 'ambito-y-vida',
  titulo: 'Cuatro preguntas sobre un nombre',
  pregunta: 'Si un nombre deja de verse, ¿deja de existir lo que nombraba?',
  promesa:
    'Sabrás decir de cualquier declaración dónde se ve, quién más puede referirse a lo mismo, cuánto dura su sitio y cuándo hay algo vivo en él.',
  bloques: ['D'],
  temas: [
    {
      id: 'nombre-y-entidad',
      compromiso:
        'Distinguir un identificador, un nombre y lo que nombra, y decir qué queda de cada uno en el ejecutable.',
    },
    {
      id: 'ambito-es-texto',
      compromiso:
        'Señalar la región exacta del texto en la que un nombre se puede usar, dónde empieza y dónde acaba.',
    },
    {
      id: 'ocultacion',
      compromiso: 'Explicar qué le ocurre a una variable cuando otra, más adentro, usa su nombre.',
    },
    {
      id: 'ambito-dinamico',
      compromiso: 'Distinguir el ámbito léxico del dinámico y reconocer el segundo en un programa real.',
    },
    {
      id: 'enlace',
      compromiso: 'Decidir si dos declaraciones en sitios distintos hablan de la misma entidad.',
    },
    {
      id: 'duraciones',
      compromiso:
        'Nombrar las cuatro duraciones de almacenamiento y decir qué las decide, cuándo empiezan y cuándo acaban.',
    },
    {
      id: 'anidamiento-y-pila',
      compromiso: 'Explicar por qué las variables automáticas caben en una pila y la memoria dinámica no.',
    },
    {
      id: 'un-nombre-muchos-objetos',
      compromiso:
        'Explicar cómo un solo nombre designa varios objetos a la vez en la recursión y entre hilos.',
    },
    {
      id: 'vida-util',
      compromiso: 'Separar el almacenamiento del objeto vivo y contar en qué difieren C y C++.',
    },
    {
      id: 'desajustes',
      compromiso:
        'Clasificar un puntero colgante, una fuga, una variable oculta y un sitio sin objeto según la pregunta que falla.',
    },
    {
      id: 'static-segun-donde',
      compromiso: 'Decir a qué pregunta contesta `static` en cada posición.',
    },
    {
      id: 'otros-lenguajes',
      compromiso:
        'Responder a las cuatro preguntas en Java, Python y Rust, y no confundir el lifetime de Rust con la vida útil.',
    },
    {
      id: 'interrogar-una-declaracion',
      compromiso: 'Aplicar el procedimiento completo a una declaración desconocida.',
    },
  ],
  prerrequisitos: ['objetos-y-valores', 'llamadas-y-pila'],
  dialogaCon: [
    'algol-y-bloques',
    'de-cpl-a-c',
    'unidades-de-traduccion',
    'clausuras',
    'categorias-de-valor',
    'construir-y-destruir',
    'raii',
    'lifetimes',
    'recolectar-basura',
  ],
  mitos: [6],
  instrumentos: ['ins-texto-y-tiempo'],
  rayosx: ['rx-nombre-desaparece'],
  terminos: [
    'identificador',
    'nombre',
    'ambito',
    'ocultacion',
    'enlace',
    'duracion-de-almacenamiento',
    'vida-util',
  ],
  fuentes: [
    '05-1960-naur-backus-report-algol60',
    '05-1967-richards-bcpl-reference-manual-mac-m-352',
    '05-1967-strachey-fundamental-concepts-in-programming-languages',
    '05-2005-wirth-good-ideas-through-the-looking-glass',
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
    '09-2026-python-executionmodel',
    '10-2017-rfc-2094-nll',
    '05-1979-mccarthy-hopl1-history-of-lisp',
  ],
});

const delArchivoAlProceso = planificar({
  id: 'del-archivo-al-proceso',
  titulo: 'De un archivo a un proceso',
  pregunta:
    'Mi ejecutable ocupa 16 KB en el disco. ¿Cómo se convierte en un proceso con su pila, su montón y sus bibliotecas?',
  promesa:
    'Sabrás leer un ELF como secciones y como segmentos, seguir lo que hacen `execve` y el enlazador dinámico hasta llegar a `main`, y explicar de dónde sale cada línea del mapa de memoria de un proceso.',
  bloques: ['D', 'E'],
  temas: [
    {
      id: 'dos-lecturas-de-un-elf',
      compromiso:
        'Leer un archivo ELF de las dos maneras que admite (como secciones, que es lo que usa el enlazador, y como segmentos, que es lo que usa el cargador) con la figura 1-1 de la especificación de 1995.',
    },
    {
      id: 'secciones',
      compromiso:
        'Explicar qué guarda cada sección habitual (`.text`, `.rodata`, `.data`, `.bss`, `.tdata`, `.tbss`) y por qué `.bss` no ocupa sitio en el archivo.',
    },
    {
      id: 'segmentos-y-permisos',
      compromiso:
        'Leer los segmentos `LOAD` de un ejecutable con `readelf` y explicar por qué se agrupan las secciones según sus permisos de lectura, escritura y ejecución.',
    },
    {
      id: 'execve',
      compromiso:
        'Seguir lo que hace `execve`: tirar el espacio de direcciones viejo, proyectar los segmentos del archivo y preparar la pila inicial.',
    },
    {
      id: 'la-pila-inicial',
      compromiso:
        'Dibujar la pila inicial de un proceso según la ABI de System V (`argc`, `argv`, el entorno y el vector auxiliar) y leer el vector auxiliar de un proceso real.',
    },
    {
      id: 'enlazador-dinamico',
      compromiso:
        'Explicar qué pasa cuando un ejecutable pide un intérprete (`PT_INTERP`): el enlazador dinámico carga las bibliotecas compartidas y resuelve sus símbolos antes de saltar al punto de entrada.',
    },
    {
      id: 'got-y-plt',
      compromiso:
        'Explicar cómo llega una llamada a una función de una biblioteca compartida a través de la PLT y la GOT, y qué cambia si los símbolos se resuelven al cargar o en la primera llamada.',
    },
    {
      id: 'ejecutable-independiente-de-la-posicion',
      compromiso:
        'Explicar qué es un ejecutable independiente de la posición (PIE) y por qué hace falta para colocarlo en una dirección distinta en cada ejecución.',
    },
    {
      id: 'relro-y-pila-no-ejecutable',
      compromiso:
        'Encontrar en un ejecutable las marcas `GNU_RELRO` y `GNU_STACK` y explicar qué protege cada una.',
    },
    {
      id: 'aleatorizacion',
      compromiso:
        'Explicar la aleatorización de direcciones (ASLR), decir qué partes del mapa mueve y comprobar que dos ejecuciones del mismo programa no comparten direcciones.',
    },
    {
      id: 'una-variable-por-hilo',
      compromiso:
        'Explicar cómo tiene cada hilo su propia copia de una variable `_Thread_local`: el segmento TLS, el bloque de cada hilo y el registro `%fs`, en las dos variantes que describe Drepper.',
    },
    {
      id: 'pila-monton-y-monticulo',
      compromiso:
        'Distinguir la pila, el montón donde vive la memoria dinámica y el montículo que es una estructura de datos, y explicar por qué una variable local no siempre está en la pila ni una global en un sitio fijo.',
    },
    {
      id: 'leer-el-mapa',
      compromiso:
        'Explicar cada columna de `/proc/self/maps` (direcciones, permisos, desplazamiento, dispositivo, inodo y ruta) y decir de qué parte del archivo o de qué llamada sale cada línea.',
    },
  ],
  prerrequisitos: ['procesos', 'archivos-en-memoria', 'ambito-y-vida'],
  dialogaCon: [
    'hilos',
    'archivos-objeto',
    'enlazador',
    'abi-y-ffi',
    'arranque-sin-sistema',
    'defensas-de-memoria',
  ],
  hitos: ['ms-1995-tis-elf-format'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laboratorios: ['lab04'],
  laminas: ['lam-de-secciones-a-segmentos'],
  instrumentos: ['ins-mapa-del-proceso'],
  rayosx: ['rx-codigo-en-cualquier-direccion', 'rx-una-variable-por-hilo'],
  terminos: [
    'cargador',
    'biblioteca-compartida',
    'almacenamiento-local-de-hilo',
    'aleatorizacion-de-direcciones',
  ],
  fuentes: [
    '03-especificacion-1995-tis-elf-1.2',
    '03-especificacion-2025-man-man5_elf',
    '03-especificacion-2025-man-man2_execve',
    'system-v-2025-amd64-psabi',
    '03-especificacion-2013-drepper-tls',
    '03-especificacion-2011-drepper-dsohowto',
    '03-libro-2025-xv6-riscv-rev5',
    '03-guia_curso-2009-duarte-anatomy',
    '03-especificacion-2025-man-man5_proc_pid_maps',
  ],
  lecturas: ['03-ref-2015-bryant-ohallaron-csapp-3e'],
});

const structsPorDentro = planificar({
  id: 'structs-por-dentro',
  titulo: 'Una struct por dentro',
  pregunta: '¿Por qué sizeof dice 24 si los campos de mi struct suman 10 bytes?',
  promesa:
    'Sabrás calcular a mano el tamaño, la alineación y el relleno de cualquier struct en x86-64, ordenar sus campos para que ocupe menos y explicar uniones, campos de bits y miembros de array flexibles.',
  bloques: ['G', 'D'],
  temas: [
    {
      id: 'lo-que-dice-la-norma',
      compromiso:
        'Separar lo que fija la norma de C sobre una `struct` (el orden de los miembros, el relleno que puede haber entre ellos y al final pero nunca al principio, el puntero que apunta a la vez a la `struct` y a su primer miembro) de lo que deja en manos de la ABI.',
    },
    {
      id: 'alineacion',
      compromiso:
        'Explicar qué es la alineación de un tipo, por qué el hardware la exige o la premia y dónde se consulta la de cada tipo en x86-64.',
    },
    {
      id: 'calcular-una-struct',
      compromiso:
        'Calcular a mano el desplazamiento de cada miembro, el tamaño y la alineación de una `struct` con la regla de la ABI de System V, y comprobarlo con `offsetof` y `sizeof`.',
    },
    {
      id: 'de-donde-sale-el-relleno',
      compromiso:
        'Explicar de dónde sale cada byte de relleno y por qué el tamaño de una `struct` es múltiplo de su alineación, que es lo que hace funcionar los arrays de `struct`.',
    },
    {
      id: 'ordenar-campos',
      compromiso:
        'Reordenar los campos de una `struct` para quitarle relleno y comprobar el ahorro, de 24 a 16 bytes en el ejemplo del capítulo.',
    },
    {
      id: 'empaquetar',
      compromiso:
        'Explicar qué hace `__attribute__((packed))`, por qué la `struct` del ejemplo baja a 10 bytes y qué cuesta leer miembros desalineados.',
    },
    {
      id: 'pedir-mas-alineacion',
      compromiso:
        'Usar `alignas` y el atributo `aligned` para pedir más alineación, por ejemplo para que un objeto empiece al principio de una línea de caché.',
    },
    {
      id: 'campos-de-bits',
      compromiso:
        'Explicar los campos de bits, por qué el orden de los bits dentro de la palabra lo fija la ABI y no la norma, y leer los bytes de uno en x86-64.',
    },
    {
      id: 'uniones',
      compromiso:
        'Explicar la unión (todos los miembros en el mismo sitio, con el tamaño del mayor) y para qué se usa: guardar un dato que unas veces es una cosa y otras veces otra.',
    },
    {
      id: 'miembro-flexible',
      compromiso:
        'Explicar el miembro de array flexible, por qué no cuenta en `sizeof` y cómo se pide memoria para una `struct` que termina en uno.',
    },
    {
      id: 'pensar-en-la-cache',
      compromiso:
        'Ordenar los campos pensando en la caché (los que se usan juntos, juntos) y examinar la estructura con `pahole`, como propone Drepper.',
    },
    {
      id: 'no-volcar-structs',
      compromiso:
        'Explicar por qué un formato de archivo o de red no debe ser una `struct` escrita tal cual (relleno, orden de los bytes, tamaños que cambian de una plataforma a otra).',
    },
    {
      id: 'la-particula-en-bytes',
      compromiso:
        'Diseñar la `struct` de una partícula del simulador del libro y justificar el orden de sus campos por su tamaño y por cómo se recorren.',
    },
  ],
  prerrequisitos: ['objetos-y-valores'],
  dialogaCon: ['cache', 'clases', 'datos-y-cache', 'serializacion'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laboratorios: ['lab04'],
  laminas: ['lam-struct-en-bytes'],
  instrumentos: ['ins-campos-de-bits', 'ins-leida-en-otra-maquina'],
  rayosx: ['rx-tres-tamanos-de-struct'],
  terminos: ['relleno', 'campo-de-bits', 'union', 'miembro-de-array-flexible'],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    'system-v-2025-amd64-psabi',
    '04-especificacion-2025-gcc-type-attrs',
    'drepper-2007-memory',
    '04-libro-2024-modern-c',
    '04-libro-2026-beej-c',
  ],
  hilos: ['particulas'],
});

const punterosYArrays = planificar({
  id: 'punteros-y-arrays',
  titulo: 'Punteros y arrays en C',
  pregunta: '¿Por qué una función no sabe cuántos elementos tiene el array que le paso?',
  promesa:
    'Sabrás explicar cuándo un array se convierte en un puntero y cuándo no, hacer aritmética de punteros sin salirte de lo permitido, recorrer arrays de varias dimensiones y cadenas, y decir qué promete `restrict`.',
  bloques: ['G'],
  temas: [
    {
      id: 'de-bcpl-a-c',
      compromiso:
        'Contar por qué en B y en BCPL el nombre de un array guardaba un puntero y por qué Ritchie lo quitó cuando quiso meter arrays dentro de estructuras.',
    },
    {
      id: 'conversion-de-array-a-puntero',
      compromiso:
        'Aplicar la regla de conversión de array a puntero y los casos en que no se aplica (`sizeof`, `typeof`, `&` y el literal de cadena que inicializa un array) y predecir el tipo de cada expresión.',
    },
    {
      id: 'parametros-array',
      compromiso:
        'Explicar por qué un parámetro declarado como array es un puntero, qué información se pierde y qué añade escribir `[static 10]` en el parámetro.',
    },
    {
      id: 'aritmetica-de-punteros',
      compromiso:
        'Explicar por qué sumar 1 a un puntero avanza un elemento y no un byte, restar dos punteros del mismo array y decir de qué tipo es el resultado.',
    },
    {
      id: 'corchetes',
      compromiso:
        'Explicar por qué `a[i]` es por definición `*(a + i)` y por qué, en consecuencia, compila `3[a]`.',
    },
    {
      id: 'uno-mas-alla-del-final',
      compromiso:
        'Explicar la regla del uno más allá del final: se puede calcular y comparar la dirección que sigue al último elemento pero no leerla, y salir más lejos ya es comportamiento indefinido aunque no se lea nada.',
    },
    {
      id: 'comparar-punteros',
      compromiso:
        'Decir qué comparaciones entre punteros están definidas (la igualdad entre punteros válidos, el orden solo dentro del mismo objeto o array) y por qué comparar con `<` dos objetos sueltos es comportamiento indefinido.',
    },
    {
      id: 'puntero-al-array-entero',
      compromiso:
        'Distinguir `&a` de `a` (mismo valor, distinto tipo) y comprobar que `&a + 1` salta el array entero.',
    },
    {
      id: 'varias-dimensiones',
      compromiso:
        'Explicar un array de varias dimensiones como un array de arrays, calcular la dirección de `m[i][j]` y por qué `m + 1` salta una fila entera.',
    },
    {
      id: 'array-de-punteros',
      compromiso:
        'Distinguir una matriz de verdad de un array de punteros a filas, como `argv`, por cómo están en memoria y por cómo se recorren.',
    },
    {
      id: 'cadenas',
      compromiso:
        'Explicar las cadenas de C (arrays de `char` terminados en cero), qué pasa cuando falta el cero y por qué `strlen` recorre la cadena entera cada vez que se llama.',
    },
    {
      id: 'literales-de-cadena',
      compromiso:
        'Explicar por qué un literal de cadena no se puede modificar, dónde lo coloca el compilador y qué pasa cuando se intenta.',
    },
    {
      id: 'aliasing-y-restrict',
      compromiso:
        'Explicar qué es el aliasing (dos expresiones que llegan al mismo objeto), qué promete `restrict` y cómo cambia el código que genera el compilador cuando se cumple la promesa.',
    },
    {
      id: 'puntero-a-void',
      compromiso:
        'Explicar qué es `void *`, por qué no admite aritmética en C estándar y por qué se convierte sin molde a cualquier puntero a objeto.',
    },
    {
      id: 'puntero-nulo',
      compromiso:
        'Explicar qué es un puntero nulo, qué añade `nullptr` en C23 y por qué desreferenciarlo es comportamiento indefinido aunque en Linux suela terminar en una violación de segmento.',
    },
  ],
  prerrequisitos: ['objetos-y-valores', 'formas-de-llegar-a-un-objeto'],
  dialogaCon: [
    'de-cpl-a-c',
    'comportamiento-indefinido',
    'declaradores',
    'tipo-efectivo-y-aliasing',
    'procedencia-de-punteros',
    'arrays-vectores-y-listas',
  ],
  hiperaristas: ['he-c-and-cpp-evolution-1972-2026'],
  laminas: ['lam-array-y-puntero-al-primero', 'lam-matriz-de-tres-por-cuatro'],
  instrumentos: ['ins-aritmetica-de-punteros'],
  rayosx: ['rx-sizeof-de-un-parametro-array', 'rx-escribir-en-un-literal', 'rx-restrict-en-ensamblador'],
  terminos: [
    'conversion-de-array-a-puntero',
    'aritmetica-de-punteros',
    'uno-mas-alla-del-final',
    'cadena',
    'aliasing',
    'restrict',
  ],
  fuentes: [
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    '04-especificacion-2024-wg14-c23-n3220',
    '04-especificacion-2003-wg14-c99-rationale',
    '04-libro-2024-modern-c',
    '04-libro-2026-beej-c',
    '04-libro-2026-beej-clr',
  ],
  lecturas: ['04-ref-1988-kernighan-ritchie-c-2e', '04-ref-1994-van-der-linden-deep-c-secrets'],
});

const pedirYDevolverMemoria = planificar({
  id: 'pedir-y-devolver-memoria',
  titulo: 'Pedir y liberar memoria',
  pregunta:
    'Si malloc casi nunca falla, ¿por qué todo el mundo insiste en comprobar si devuelve NULL, y quién tiene que llamar a free?',
  promesa:
    'Sabrás usar malloc, calloc, realloc y free con lo que dice la norma y lo que hace glibc, escribir los caminos de error sin perder memoria y decidir de cada bloque quién es su dueño y cuándo se libera.',
  bloques: ['G', 'H'],
  temas: [
    {
      id: 'por-que-hace-falta',
      compromiso:
        'Explicar qué datos no caben ni en el almacenamiento estático ni en el automático (los que tienen un tamaño o una vida que no se conocen al compilar) y por qué necesitan memoria dinámica.',
    },
    {
      id: 'malloc',
      compromiso:
        'Explicar qué promete `malloc` según la norma (sitio para un objeto del tamaño pedido, alineado para cualquier tipo con alineación fundamental, o un puntero nulo) y qué no promete (ni el contenido inicial ni dónde estará el bloque).',
    },
    {
      id: 'lo-que-da-glibc',
      compromiso:
        'Medir lo que da de verdad glibc (24 bytes útiles para `malloc(1)`, alineación a 16) con `malloc_usable_size`, y explicar por qué un programa no debe contar con ello.',
    },
    {
      id: 'calloc',
      compromiso:
        'Explicar lo que añade `calloc` a `malloc` (la memoria a cero y la comprobación de que `n * tamaño` no se desborda) y por qué `malloc(n * sizeof *p)` puede pedir muy poca memoria cuando `n` es grande, cosa que evitan `calloc` y `reallocarray`.',
    },
    {
      id: 'realloc',
      compromiso:
        'Explicar qué hace `realloc` (crecer en el sitio o mover y copiar), por qué la dirección vieja deja de valer, escribir su camino seguro con el resultado en otra variable para no perder el bloque si falla, y por qué `realloc(p, 0)` es comportamiento indefinido en C23.',
    },
    {
      id: 'crecer-duplicando',
      compromiso:
        'Explicar por qué un array dinámico crece multiplicando su capacidad y no sumándole una cantidad fija, y contar cuántas veces se mueve hasta llegar a 16 MiB.',
    },
    {
      id: 'free',
      compromiso:
        'Explicar qué hace `free` con un bloque, qué le pasa al puntero después (sigue guardando lo mismo y ya no se puede usar) y qué añaden `free_sized` y `free_aligned_sized` en C23.',
    },
    {
      id: 'alineacion-a-medida',
      compromiso:
        'Pedir memoria con una alineación concreta con `aligned_alloc` o `posix_memalign`, y decir qué condiciones pone cada una al tamaño y a la alineación.',
    },
    {
      id: 'alloca',
      compromiso:
        'Explicar qué hace `alloca` (pedir memoria en la pila de la función que la llama) y por qué es peligrosa con tamaños que no se controlan.',
    },
    {
      id: 'vida-de-un-bloque',
      compromiso:
        'Separar los pasos de la vida de un bloque (reservar sitio, inicializar, usar, destruir, liberar y, a veces, entregar sus páginas al sistema operativo) y decir cuáles hace `malloc`, cuáles el programa y cuáles no hace nadie.',
    },
    {
      id: 'propiedad',
      compromiso:
        'Explicar la propiedad como una convención que C no comprueba (cada bloque tiene un dueño, que lo libera o lo cede) y dejarla escrita en la interfaz de una función.',
    },
    {
      id: 'fugas',
      compromiso:
        'Explicar qué es una fuga de memoria, qué pasa con la memoria de un proceso cuando termina y por qué una fuga hace mucho más daño en un programa que no termina nunca.',
    },
    {
      id: 'defer',
      compromiso:
        'Explicar qué propone la especificación técnica de `defer` para C, todavía en borrador, y qué errores de los caminos de salida evitaría.',
    },
    {
      id: 'dos-preguntas-distintas',
      compromiso:
        'Distinguir cómo se reparte la memoria (el trabajo del asignador) de cómo se decide cuándo liberarla (a mano, por propiedad, con conteo de referencias o con un recolector de basura), y ver que se combinan de muchas formas.',
    },
  ],
  prerrequisitos: ['punteros-y-arrays', 'ambito-y-vida'],
  dialogaCon: [
    'asignador-por-dentro',
    'errores-de-memoria',
    'raii',
    'recolectar-basura',
    'propiedad-en-rust',
    'cuatro-regimenes-de-memoria',
  ],
  hiperaristas: ['he-full-stack-memory-and-ownership', 'he-c-and-cpp-evolution-1972-2026'],
  laboratorios: ['lab04'],
  laminas: ['lam-vida-de-un-bloque'],
  instrumentos: ['ins-quien-libera'],
  rayosx: ['rx-multiplicar-antes-de-pedir', 'rx-realloc-mueve-el-bloque'],
  terminos: ['memoria-dinamica', 'propiedad', 'fuga-de-memoria'],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '04-especificacion-2011-wg14-c11-n1570',
    '04-especificacion-2025-man3-malloc',
    '04-especificacion-2025-man3-malloc_usable_size',
    '04-especificacion-2025-man3-posix_memalign',
    '04-especificacion-2025-man3-alloca',
    '04-especificacion-2026-gnu-glibc-memory-manual',
    '04-libro-2024-modern-c',
    '04-guia_curso-2019-gingerbill-1',
    '04-especificacion-2026-wg14-defer-n3928',
    '04-libro-2026-beej-c',
    '04-libro-2026-beej-clr',
    '03-libro-2023-ostep-14-vm-api',
  ],
  hilos: ['particulas'],
});

const datosYOperaciones = planificar({
  id: 'datos-y-operaciones',
  titulo: 'Datos y operaciones',
  pregunta:
    '¿Cómo consigue Linux que el mismo read sirva para un archivo, un socket o una tubería, si está escrito en C y C no tiene clases?',
  promesa:
    'Sabrás esconder la representación de un tipo detrás de un puntero opaco o de un handle, construir una tabla de operaciones con punteros a función y despachar con ella a mano, y distinguir el estado guardado en los datos del estado guardado en el control.',
  bloques: ['G'],
  temas: [
    {
      id: 'tipo-opaco',
      compromiso:
        'Declarar una `struct` sin cuerpo en la cabecera y explicar por qué así quien la usa solo puede manejarla por puntero y quien la escribe puede cambiarla sin obligar a recompilar a sus usuarios.',
    },
    {
      id: 'un-modulo-en-c',
      compromiso:
        'Organizar un módulo de C en cabecera y fuente, con funciones públicas, funciones `static` y un estado privado, y decir qué parte es la interfaz.',
    },
    {
      id: 'handle-o-puntero-opaco',
      compromiso:
        'Esconder un objeto detrás de un handle en vez de un puntero opaco y comparar las dos formas por quién controla la memoria, qué pasa si el objeto muere y cuánto cuesta cada acceso.',
    },
    {
      id: 'puntero-a-funcion',
      compromiso:
        'Declarar, asignar y llamar un puntero a función, y leer su tipo sin perderse en la sintaxis de los declaradores de C.',
    },
    {
      id: 'funciones-que-reciben-funciones',
      compromiso:
        'Explicar el patrón de `qsort`, una función que recibe la función con la que comparar, y lo que se pierde cuando la comparación no se puede escribir en línea.',
    },
    {
      id: 'tabla-de-operaciones',
      compromiso:
        'Construir una tabla de operaciones (una `struct` de punteros a función) y explicar cómo convierte una llamada en una elección que se hace al ejecutar.',
    },
    {
      id: 'file-operations',
      compromiso:
        'Leer la `struct file_operations` de Linux y explicar cómo decide el sistema de archivos que abrió un archivo qué funciones hay detrás de su `read` y su `write`.',
    },
    {
      id: 'despacho-sin-clases',
      compromiso:
        'Escribir un ejemplo mínimo de datos más tabla de operaciones (figuras que saben calcular su área y su perímetro) que elige la función sin usar clases.',
    },
    {
      id: 'lo-que-cuesta-despachar',
      compromiso:
        'Medir lo que cuesta una llamada indirecta (casi nada si el destino es siempre el mismo, varios nanosegundos si cambia al azar) y explicar qué papel tiene el predictor de saltos.',
    },
    {
      id: 'cambiar-un-puntero-a-funcion',
      compromiso:
        'Explicar que cambiar un puntero a función solo cambia un dato que decidirá llamadas futuras, y por qué eso por sí solo no hace orientado a objetos a un programa.',
    },
    {
      id: 'estado-en-datos-y-en-control',
      compromiso:
        'Separar el estado que un programa guarda como datos (un campo `estado` y un `switch`) del que guarda en el control (por dónde va el programa y qué hay en su pila).',
    },
    {
      id: 'maquina-de-estados-o-hilo',
      compromiso:
        'Escribir el mismo protocolo como máquina de estados y como hilo que se bloquea, y comparar lo que cuesta cada versión en memoria y en cambios de contexto.',
    },
    {
      id: 'lo-que-viene-despues',
      compromiso:
        'Comparar lo construido a mano con lo que hará C++ con `virtual` y con las corrutinas, que guardan el estado de control como datos.',
    },
  ],
  prerrequisitos: ['punteros-y-arrays', 'structs-por-dentro'],
  dialogaCon: [
    'que-es-calcular',
    'hilos',
    'llamadas-al-sistema',
    'prediccion-de-saltos',
    'objetos-y-abstraccion',
    'herencia-y-despacho',
    'corutinas',
  ],
  laminas: ['lam-tabla-de-operaciones'],
  instrumentos: ['ins-maquina-de-estados-o-hilo'],
  rayosx: ['rx-llamada-indirecta-impredecible'],
  terminos: ['tipo-opaco', 'puntero-a-funcion', 'tabla-de-operaciones'],
  fuentes: [
    '03-especificacion-2025-kdoc-vfs',
    '04-especificacion-2024-wg14-c23-n3220',
    '04-libro-2024-modern-c',
    '04-guia_curso-2018-floooh-handles',
    '03-guia_curso-2024-mit-61810-l-threads',
    '03-paper-2019-amit-abis-2019',
  ],
  lecturas: ['04-ref-1996-hanson-c-interfaces-implementations'],
  hilos: ['particulas'],
});

const asignadorPorDentro = planificar({
  id: 'asignador-por-dentro',
  titulo: 'Un asignador por dentro',
  pregunta:
    'Libero cien megas con free y unas veces top baja al momento y otras no se mueve. ¿De qué depende?',
  promesa:
    'Sabrás seguir un malloc desde la llamada hasta el núcleo del sistema operativo, explicar con qué estructuras guarda un asignador sus huecos libres, medir la fragmentación y decir cuándo vuelve de verdad la memoria al sistema.',
  bloques: ['H', 'E'],
  temas: [
    {
      id: 'lo-dificil-de-asignar',
      compromiso:
        'Explicar qué hace difícil asignar memoria: tamaños variados, un orden de peticiones que no se controla y la prohibición de mover lo que ya se entregó.',
    },
    {
      id: 'estrategia-politica-mecanismo',
      compromiso:
        'Separar estrategia, política y mecanismo como hicieron Wilson y sus coautores en 1995, y explicar por qué defendían que la política importa más que el mecanismo.',
    },
    {
      id: 'cabecera-del-bloque',
      compromiso:
        'Explicar qué guarda la cabecera que va delante de cada bloque (el tamaño y alguna marca) y por qué a `free` no hace falta decirle el tamaño.',
    },
    {
      id: 'lista-libre',
      compromiso:
        'Explicar cómo se guarda la lista de huecos libres dentro de los propios huecos, sin gastar memoria aparte.',
    },
    {
      id: 'partir-y-fusionar',
      compromiso:
        'Partir un hueco al servir una petición y fusionar vecinos al liberar, siguiendo a mano la secuencia de figuras de OSTEP.',
    },
    {
      id: 'etiquetas-de-frontera',
      compromiso:
        'Explicar las etiquetas de frontera de Knuth, que permiten encontrar al vecino de atrás de un bloque para fusionarlo sin recorrer la lista.',
    },
    {
      id: 'politicas-de-ajuste',
      compromiso:
        'Comparar el primer ajuste, el siguiente, el mejor y el peor con la misma secuencia de peticiones, y ver qué gana y qué pierde cada uno en tiempo de búsqueda y en huecos que ya no sirven.',
    },
    {
      id: 'listas-por-tamano',
      compromiso:
        'Explicar las listas segregadas, una por clase de tamaño, con los 128 contenedores de dlmalloc como ejemplo.',
    },
    {
      id: 'fragmentacion',
      compromiso:
        'Distinguir la fragmentación interna (dentro de un bloque) de la externa (entre bloques) y medir las dos en un ejemplo.',
    },
    {
      id: 'de-donde-sale-la-fragmentacion',
      compromiso:
        'Explicar la observación de Wilson de que la fragmentación nace cuando objetos vecinos mueren en momentos distintos, el resultado de Robson que él recoge (en el peor caso ningún asignador la evita) y lo que midieron Johnstone y Wilson en 1998 en programas reales, donde casi no aparece.',
    },
    {
      id: 'dlmalloc-y-glibc',
      compromiso:
        'Recorrer las piezas del asignador de glibc, que deriva de ptmalloc y este de dlmalloc: contenedores por tamaño, el trozo superior, varias arenas para los hilos y la caché por hilo, que no fusiona al liberar y a la que nombra el mensaje «double free detected in tcache 2». Decir que los fastbins de `mallopt` ya no están en glibc 2.43.',
    },
    {
      id: 'brk-o-mmap',
      compromiso:
        'Explicar cuándo pide memoria glibc con `brk` y cuándo con `mmap` (a partir de 128 KiB, con un umbral que se ajusta solo) y los dos umbrales que deciden qué pasa al liberar, `M_MMAP_THRESHOLD` y `M_TRIM_THRESHOLD`, los dos de 128 KiB por defecto.',
    },
    {
      id: 'viaje-de-un-malloc',
      compromiso:
        'Seguir un `malloc` entero, desde la llamada hasta el marco que pone el núcleo del sistema operativo en el primer acceso, y comprobar con `strace` y `getrusage` que un millón de `malloc` y `free` le cuestan dos llamadas al sistema (una para preguntar dónde acaba el montón y otra para ampliarlo) y muy pocos fallos de página, porque se reutiliza el mismo bloque.',
    },
    {
      id: 'free-y-el-sistema',
      compromiso:
        'Refutar el mito 7 con sus tres casos: un bloque servido con `mmap` vuelve al sistema operativo en el acto con `munmap`. Uno pequeño se queda en las listas del asignador, y solo cuando el hueco libre de la cima del montón pasa de `M_TRIM_THRESHOLD` lo recorta el propio `free` con `brk`. Y un solo bloque ocupado en la cima retiene todo lo de debajo, que únicamente sale con `malloc_trim`. Puede ser uno que nadie ha pedido a propósito, como el de un `fopen` o las tablas de la propia caché por hilo.',
    },
    {
      id: 'soltar-paginas-tambien-cuesta',
      compromiso:
        'Explicar por qué un asignador puede preferir quedarse la memoria libre (lo que cuestan `munmap` y los derribos de TLB que provoca, con el caso que cuenta RadixVM) y la vía intermedia de soltar solo las páginas con `madvise`, sin deshacer la proyección, que es lo que hace `malloc_trim`.',
    },
  ],
  prerrequisitos: ['pedir-y-devolver-memoria', 'fallos-de-pagina'],
  dialogaCon: [
    'tlb',
    'arenas-pools-y-slabs',
    'asignadores-multinucleo',
    'recolectar-basura',
    'cuatro-regimenes-de-memoria',
  ],
  hitos: ['ms-1995-wilson-dynamic-allocation'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  mitos: [7],
  laboratorios: ['lab04'],
  laminas: ['lam-un-malloc-de-principio-a-fin'],
  instrumentos: ['ins-asignador-de-lista-libre', 'ins-quien-fija-la-cima'],
  rayosx: ['rx-que-fija-la-cima-del-monton'],
  terminos: ['asignador', 'fragmentacion'],
  fuentes: [
    '04-paper-1995-wilson-alloc-1995',
    '04-paper-1998-johnstone-frag-1998',
    '03-libro-2023-ostep-17-vm-freespace',
    '03-guia_curso-2023-ostep-hw-vm-freespace',
    '04-especificacion-2000-dlmalloc-lea',
    '04-especificacion-2026-gnu-glibc-memory-manual',
    '04-especificacion-2025-man3-mallopt',
    '04-especificacion-2025-man3-malloc_trim',
    '03-especificacion-2025-man-man2_brk',
    '04-guia_curso-2021-gingerbill-5',
    '04-guia_curso-2021-gingerbill-6',
    '03-paper-2013-clements-radixvm-2013',
  ],
  lecturas: ['04-ref-2023-jones-hosking-moss-gc-handbook-2e'],
});

const arenasPoolsYSlabs = planificar({
  id: 'arenas-pools-y-slabs',
  titulo: 'Asignadores con un propósito',
  pregunta:
    'Si sé que todos mis objetos mueren a la vez al final de cada fotograma, ¿por qué tengo que liberarlos uno a uno?',
  promesa:
    'Sabrás elegir entre una arena, un asignador en pila, un pool, un slab y un sistema buddy según lo que sepas de tus objetos (cuánto viven, cuánto miden, cuánto cuesta construirlos) y medir lo que ganas frente a malloc.',
  bloques: ['H'],
  temas: [
    {
      id: 'lo-que-malloc-no-sabe',
      compromiso:
        'Explicar qué no sabe `malloc` de los bloques que entrega (cuánto vivirán, si miden lo mismo) y qué parte de eso usa cada asignador especializado.',
    },
    {
      id: 'arena',
      compromiso:
        'Explicar la arena de Hanson (1988): pedir avanzando un puntero y liberarlo todo de golpe, y por qué la usó en `lcc` para las tablas y los árboles de cada función.',
    },
    {
      id: 'escribir-una-arena',
      compromiso:
        'Escribir una arena en C que respete la alineación, que crezca de una de dos formas (encadenando bloques nuevos, o reservando direcciones de golpe y comprometiendo páginas según avanza, como propone Fleury) y que permita volver a un punto anterior.',
    },
    {
      id: 'asignador-en-pila',
      compromiso:
        'Explicar el asignador en pila, en el que lo último pedido es lo primero que se libera, y en qué programas encaja.',
    },
    {
      id: 'pool',
      compromiso:
        'Explicar el pool de bloques iguales: una lista de huecos sin cabeceras en la que pedir y liberar es quitar o poner el primero.',
    },
    {
      id: 'medir-frente-a-malloc',
      compromiso:
        'Medir la misma secuencia de peticiones con `malloc`, con una arena y con un pool, y explicar de dónde sale cada diferencia.',
    },
    {
      id: 'slab',
      compromiso:
        'Explicar el slab de Bonwick (SunOS 5.4, 1994): cachés de objetos ya construidos, repartidos en slabs, y por qué así se ahorra inicializarlos cada vez.',
    },
    {
      id: 'colorear-slabs',
      compromiso:
        'Explicar por qué Bonwick colorea los slabs, desplazando el primer objeto de cada uno, para que no caigan todos en las mismas líneas de caché.',
    },
    {
      id: 'magazines-y-vmem',
      compromiso:
        'Explicar lo que añadió Bonwick en 2001: una capa por procesador (los magazines) y un asignador de rangos de direcciones (vmem).',
    },
    {
      id: 'buddy',
      compromiso:
        'Explicar el sistema buddy (bloques de potencias de dos que se parten y se vuelven a juntar con su pareja) y calcular la pareja de un bloque con una operación de bits.',
    },
    {
      id: 'buddy-en-linux',
      compromiso:
        'Leer `/proc/buddyinfo`, explicar cómo reparte Linux sus páginas físicas con un sistema buddy y situar el asignador de arranque del núcleo y `vmalloc` cuando hacen falta direcciones contiguas sin marcos contiguos.',
    },
    {
      id: 'regiones',
      compromiso:
        'Explicar las regiones, que el programa crea y borra cuando quiere, lo que costó en el sistema de Gay y Aiken (2001) comprobar que borrar una es seguro y por qué consumen más memoria cuando un objeto no se puede liberar suelto.',
    },
    {
      id: 'asignadores-por-capas',
      compromiso:
        'Explicar la idea de Heap Layers: construir un asignador apilando capas pequeñas (una lista por tamaño, un umbral, una caché) como si fueran piezas.',
    },
    {
      id: 'la-advertencia-de-berger',
      compromiso:
        'Explicar lo que encontraron Berger y otros en 2002: en seis de ocho programas con asignador propio, el de Lea era igual o mejor, y solo las regiones ganaban.',
    },
    {
      id: 'cinco-asignadores-una-secuencia',
      compromiso:
        'Comparar una arena, un pool, un slab, un buddy y unas listas segregadas sobre la misma secuencia de peticiones, por fragmentación interna, fragmentación externa y páginas ocupadas.',
    },
  ],
  prerrequisitos: ['asignador-por-dentro'],
  dialogaCon: [
    'paginas-enormes',
    'medir-la-memoria',
    'datos-y-cache',
    'bucle-del-juego',
    'patrones-de-juegos',
  ],
  hitos: [
    'ms-1988-hanson-arenas',
    'ms-1994-bonwick-slab-allocator',
    'ms-2001-berger-heap-layers-custom-allocators',
  ],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  laboratorios: ['lab04'],
  laminas: ['lam-cinco-asignadores-una-secuencia', 'lam-slab-con-colores'],
  instrumentos: ['ins-sistema-buddy', 'ins-arena-que-reserva-direcciones'],
  rayosx: ['rx-arena-frente-a-malloc'],
  terminos: ['arena', 'pool', 'slab', 'sistema-buddy'],
  fuentes: [
    '04-paper-1988-hanson-arena-1990',
    '04-paper-1994-bonwick-slab-1994',
    '04-paper-2001-bonwick-vmem-2001',
    '04-paper-2001-berger-heaplayers-2001',
    '04-paper-2002-berger-custom-2002',
    '04-paper-2001-gay-aiken-regions-2001',
    '03-libro-2023-ostep-17-vm-freespace',
    '04-guia_curso-2019-gingerbill-2',
    '04-guia_curso-2019-gingerbill-3',
    '04-guia_curso-2019-gingerbill-4',
    '04-guia_curso-2022-fleury-arena',
    '03-especificacion-2025-linux-proc',
    '03-especificacion-2025-kdoc-mm_physical_memory',
  ],
  lecturas: ['03-especificacion-2025-kdoc-mm-slab', '03-especificacion-2025-kdoc-mm-api'],
  hilos: ['particulas'],
});

const asignadoresMultinucleo = planificar({
  id: 'asignadores-multinucleo',
  titulo: 'Asignadores para muchos núcleos',
  pregunta:
    'Mi servidor va bien con un hilo y se atasca con dieciséis, y el perfilador señala a malloc. ¿Qué le pasa?',
  promesa:
    'Sabrás explicar por qué un asignador con un solo cerrojo se atasca con muchos hilos, qué arreglan los montones por procesador y las cachés por hilo y por CPU, y cómo lo resuelven glibc, jemalloc, TCMalloc, mimalloc y snmalloc.',
  bloques: ['H'],
  temas: [
    {
      id: 'un-cerrojo-para-todos',
      compromiso:
        'Explicar por qué un asignador con un solo cerrojo deja de ir más rápido al añadir hilos, y medir que el `malloc` de glibc sí sigue ganando hasta 16 hilos en una prueba sencilla.',
    },
    {
      id: 'comparticion-falsa-en-el-asignador',
      compromiso:
        'Explicar cómo un asignador provoca compartición falsa al dar a dos hilos objetos de la misma línea de caché, y cómo lo evita.',
    },
    {
      id: 'productor-consumidor',
      compromiso:
        'Explicar el patrón productor y consumidor (un hilo pide, otro libera) y por qué hacía crecer sin límite la memoria de los asignadores con un montón por hilo.',
    },
    {
      id: 'hoard',
      compromiso:
        'Explicar la solución de Hoard en 2000: un montón por procesador más uno global, y superbloques que vuelven al global cuando un montón se vacía.',
    },
    {
      id: 'arenas-de-glibc',
      compromiso:
        'Explicar cómo reparte glibc los hilos entre arenas, con un límite de ocho por núcleo en los sistemas de 64 bits, y medir cuántas arenas crea un programa con ocho hilos.',
    },
    {
      id: 'cache-por-hilo',
      compromiso:
        'Explicar la caché por hilo con el diseño original de TCMalloc: los objetos pequeños salen sin cerrojo de una lista del propio hilo, y pasan entre esa lista y las centrales en lotes.',
    },
    {
      id: 'jemalloc',
      compromiso:
        'Explicar el diseño de jemalloc, que Evans escribió en 2006 para FreeBSD: varias arenas repartidas entre los hilos, clases de tamaño y la entrega al sistema operativo, con un retraso que se ajusta (`decay`), de las páginas que se quedan libres.',
    },
    {
      id: 'tcmalloc',
      compromiso:
        'Explicar las tres partes de TCMalloc (una caché delante, listas centrales en medio y el montón de páginas detrás), por qué añadió cachés por CPU (con una por hilo, la memoria crecía con el número de hilos) y cómo las toca sin cerrojos gracias a las secuencias reiniciables (`rseq`) de Linux.',
    },
    {
      id: 'mimalloc',
      compromiso:
        'Explicar cómo mimalloc reparte la lista libre de cada página en tres y por qué así el camino rápido de `malloc` no necesita ni cerrojos ni operaciones atómicas.',
    },
    {
      id: 'snmalloc',
      compromiso:
        'Explicar cómo snmalloc convierte liberar un objeto de otro hilo en mandarle un mensaje a ese hilo, y qué gana con ello.',
    },
    {
      id: 'diehard',
      compromiso:
        'Explicar DieHard (2006): colocar los objetos al azar en un montón al menos el doble de grande para que muchos errores de memoria no lleguen a hacer daño.',
    },
    {
      id: 'mesh',
      compromiso:
        'Explicar cómo Mesh (2019) junta dos páginas medio vacías en una sola cuando sus objetos no se pisan, y así compacta la memoria de un programa en C sin mover ningún puntero.',
    },
    {
      id: 'probar-otro-asignador',
      compromiso:
        'Cambiar el asignador de un programa sin recompilarlo poniendo una variable de entorno delante de la orden (`LD_PRELOAD=… programa`), y medir a la vez tiempo y memoria para decidir si compensa.',
    },
  ],
  prerrequisitos: ['arenas-pools-y-slabs', 'hilos', 'coherencia'],
  dialogaCon: ['paginas-enormes', 'datos-y-cache', 'sin-cerrojos', 'reciclar-memoria-compartida'],
  hitos: ['ms-2000-scalable-multicore-allocators', 'ms-2019-berger-diehard-mesh-compaction'],
  hiperaristas: ['he-concurrency-and-memory-models', 'he-full-stack-memory-and-ownership'],
  laminas: ['lam-tres-capas-de-un-asignador-moderno', 'lam-mesh-dos-paginas-en-una'],
  instrumentos: ['ins-productor-consumidor'],
  rayosx: ['rx-arenas-de-glibc'],
  terminos: ['cache-por-hilo'],
  fuentes: [
    '04-paper-2000-berger-hoard-2000',
    '04-paper-2006-evans-jemalloc-2006',
    '04-especificacion-2024-jemalloc-man',
    '04-especificacion-2007-tcmalloc-original-2007',
    '04-especificacion-2024-tcmalloc-design',
    '04-paper-2019-leijen-mimalloc-2019',
    '04-especificacion-2025-snmalloc-address-space',
    '04-paper-2006-berger-diehard-2006',
    '04-paper-2019-powers-mesh-2019',
    '04-paper-2005-feng-vam-2005',
    '04-paper-2002-berger-phd-2002',
    '04-especificacion-2026-gnu-glibc-memory-manual',
  ],
});

const tipoEfectivoYAliasing = planificar({
  id: 'tipo-efectivo-y-aliasing',
  titulo: 'Qué puede apuntar a qué',
  pregunta: 'Mi función devuelve 0 compilada sin optimizar y 1 con -O2. ¿Es un error del compilador?',
  promesa:
    'Sabrás decir qué tipo efectivo tiene cada objeto y con qué tipos se le puede acceder, por qué el compilador da por hecho que un int y un float no comparten memoria y cómo leer los bytes de un tipo como si fueran de otro sin caer en comportamiento indefinido.',
  bloques: ['H'],
  temas: [
    {
      id: 'el-programa-que-cambia',
      compromiso:
        'Reproducir una función que devuelve 0 sin optimizar y 1 con `-O2`, y leer en el ensamblador que el compilador ni siquiera vuelve a leer la memoria.',
    },
    {
      id: 'tipo-efectivo',
      compromiso:
        'Explicar qué es el tipo efectivo de un objeto (el declarado o, en la memoria dinámica, el que dejó la última escritura) y cómo cambia al copiar con `memcpy`.',
    },
    {
      id: 'accesos-permitidos',
      compromiso:
        'Aplicar a ejemplos concretos la lista de tipos con los que la norma de C deja acceder a un objeto: el compatible, sus versiones con o sin signo o calificadas, un agregado que lo contenga y el tipo carácter.',
    },
    {
      id: 'aliasing-estricto',
      compromiso:
        'Explicar la regla de aliasing estricto como lo que permite al compilador dar por hecho que dos punteros de tipos distintos no llegan al mismo objeto, y qué optimizaciones saca de ahí.',
    },
    {
      id: 'el-memset-de-lattner',
      compromiso:
        'Explicar cómo un bucle que pone ceros se convierte en una llamada a `memset` solo porque la regla lo permite, y qué pasa si el puntero cae sobre el contador.',
    },
    {
      id: 'por-que-existe-la-regla',
      compromiso:
        'Contar por qué la norma de C restringió los tipos con los que se accede a un objeto, según la justificación de C99: para que el optimizador no tenga que suponer siempre lo peor.',
    },
    {
      id: 'memcpy',
      compromiso:
        'Leer los bytes de un `float` como un `uint32_t` con `memcpy` y comprobar que el compilador lo convierte en una sola instrucción.',
    },
    {
      id: 'uniones-para-reinterpretar',
      compromiso:
        'Explicar por qué leer otro miembro de una unión está permitido en C, que lo llama *type punning*, y es comportamiento indefinido en C++, aunque GCC lo admita como extensión.',
    },
    {
      id: 'bit-cast',
      compromiso:
        'Usar `std::bit_cast` de C++20 para reinterpretar bytes, incluso al compilar, y decir qué condiciones pone a los dos tipos.',
    },
    {
      id: 'el-tipo-caracter',
      compromiso:
        'Explicar por qué `unsigned char` puede leer los bytes de cualquier objeto y qué le cuesta ese permiso al optimizador.',
    },
    {
      id: 'opciones-y-atributos',
      compromiso:
        'Explicar qué cambian `-fno-strict-aliasing` y el atributo `may_alias`, y comprobar que `-Wstrict-aliasing` en su nivel por defecto no avisa del programa del principio del capítulo.',
    },
    {
      id: 'la-regla-en-cpp',
      compromiso:
        'Comparar la regla de C++ ([basic.lval]) con la de C y decir en qué se diferencian para las clases y las uniones.',
    },
    {
      id: 'cuando-falla-el-compilador',
      compromiso:
        'Seguir los accesos de un programa correcto que Clang 21 compila mal, porque invierte dos escrituras de tipos distintos en memoria de `malloc`, y saber distinguirlo de un programa que se salta la regla.',
    },
    {
      id: 'tres-reglas-distintas',
      compromiso:
        'Separar el tipo efectivo, el aliasing estricto y la procedencia de los punteros como tres reglas distintas que a menudo se confunden en una.',
    },
    {
      id: 'aliasing-en-rust',
      compromiso:
        'Explicar cómo convierte Rust el aliasing en una regla del sistema de tipos (muchas lecturas o una escritura) y qué intenta precisar Stacked Borrows para el código `unsafe`.',
    },
    {
      id: 'comprobaciones-que-desaparecen',
      compromiso:
        'Explicar, con STACK (2013) y los textos de Regehr y Lattner, por qué el compilador puede borrar comprobaciones que dependen de comportamiento indefinido y cómo escribirlas para que no pase.',
    },
  ],
  prerrequisitos: ['punteros-y-arrays', 'pedir-y-devolver-memoria'],
  dialogaCon: [
    'comportamiento-indefinido',
    'optimizacion',
    'que-es-un-tipo',
    'prestamos',
    'unsafe-rust',
    'lo-que-hace-el-compilador',
  ],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  laminas: ['lam-quien-puede-leer-este-objeto'],
  instrumentos: ['ins-el-compilador-supone', 'ins-tipo-efectivo'],
  rayosx: ['rx-el-compilador-supone-que-no'],
  terminos: ['tipo-efectivo', 'aliasing-estricto'],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
    '04-especificacion-2025-gcc-optimize-strict-aliasing',
    '04-especificacion-2025-gcc-type-attrs',
    '04-guia_curso-2019-shafik-strict-aliasing',
    '04-guia_curso-2011-lattner-ub',
    '04-guia_curso-2010-regehr-ub',
    '04-paper-2013-wang-stack-2013',
    '04-paper-2020-jung-stacked-borrows-2020',
    '04-especificacion-2003-wg14-c99-rationale',
    '04-paper-2016-memarian-pldi-2016',
  ],
  lecturas: ['04-paper-2018-lee-llvm-mem-2018', '04-especificacion-2023-c23-n3096'],
});

const procedenciaDePunteros = planificar({
  id: 'procedencia-de-punteros',
  titulo: 'De dónde viene un puntero',
  pregunta:
    'Tengo dos punteros con los mismos bytes, escribo por uno y leo por el otro, y el valor no ha cambiado. ¿Cómo puede ser?',
  promesa:
    'Sabrás explicar qué es la procedencia de un puntero, por qué los compiladores la usaban antes de que la norma la definiera, qué dice el modelo PNVI-ae-udi de la especificación técnica TS 6010 y qué le pasa a un puntero que se convierte en entero y vuelve.',
  bloques: ['H'],
  temas: [
    {
      id: 'mismos-bytes-distinto-puntero',
      compromiso:
        'Reproducir el programa en el que `&x + 1` y `&y` tienen los mismos bytes y escribir por uno no cambia lo que se lee por el otro, y explicar por qué el compilador está en su derecho.',
    },
    {
      id: 'que-es-la-procedencia',
      compromiso:
        'Definir la procedencia como la memoria de la que viene un puntero y a la que tiene permiso de acceder, algo que el puntero lleva junto a su dirección.',
    },
    {
      id: 'reconocida-sin-definir',
      compromiso:
        'Contar cómo WG14 reconoció la procedencia en 2004, al discutir el informe de defecto DR260, sin llegar a definirla, y por qué los compiladores ya la usaban para analizar el aliasing.',
    },
    {
      id: 'bloques-y-desplazamientos',
      compromiso:
        'Explicar el modelo de memoria de CompCert (bloques separados, y punteros que son un bloque más un desplazamiento) y qué prohíbe que un modelo de direcciones planas permitiría.',
    },
    {
      id: 'punteros-y-enteros',
      compromiso:
        'Explicar qué problema plantean las conversiones entre punteros y enteros a cualquier modelo con procedencia, con la propuesta de Kang y otros en 2015.',
    },
    {
      id: 'lo-que-cree-cada-uno',
      compromiso:
        'Resumir lo que encontraron Memarian y otros en 2016 al comparar lo que dice la norma, lo que hacen los compiladores y lo que creen los programadores de C, y dónde no coinciden.',
    },
    {
      id: 'dos-familias-de-modelos',
      compromiso:
        'Distinguir con un mismo programa las dos familias de modelos que estudiaron Memarian, Sewell y otros: la procedencia viaja por los enteros o no viaja.',
    },
    {
      id: 'pnvi-ae-udi',
      compromiso:
        'Explicar el modelo elegido, PNVI-ae-udi: los enteros no llevan procedencia, convertir un puntero en entero expone su memoria y, al volver, el puntero toma la procedencia de una de las memorias expuestas.',
    },
    {
      id: 'uno-mas-alla-y-el-vecino',
      compromiso:
        'Explicar por qué un puntero uno más allá del final de un objeto puede coincidir con el principio del siguiente y cómo deja PNVI-ae-udi que sea el programa el que decida a cuál se refería.',
    },
    {
      id: 'la-ts-6010',
      compromiso:
        'Leer las definiciones de la TS 6010 (procedencia, instancia de almacenamiento, exposición) y decir qué cambia respecto a C23 y qué deja fuera, como los subobjetos.',
    },
    {
      id: 'optimizaciones-que-chocan',
      compromiso:
        'Cambiar en un programa un entero por otro que vale lo mismo, ver que imprime otra cosa y explicar por qué dos optimizaciones que parecen correctas no pueden estar permitidas a la vez, como contó Ralf Jung.',
    },
    {
      id: 'procedencia-en-llvm',
      compromiso:
        'Explicar qué propusieron Lee y otros en 2018 para que las optimizaciones de LLVM, la parte de clang que transforma el programa antes de generar código, no se contradigan con el código que convierte punteros en enteros.',
    },
    {
      id: 'rust-tiene-procedencia',
      compromiso:
        'Explicar qué dejó escrito la RFC 3559 («Rust has provenance»), qué es la procedencia estricta y por qué convertir un puntero en entero no es una operación inocente.',
    },
    {
      id: 'procedencia-en-el-hardware',
      compromiso:
        'Explicar cómo lleva CHERI la procedencia dentro del propio puntero y qué tiene que cuidar un asignador, como snmalloc, para respetarla.',
    },
    {
      id: 'trucos-con-punteros',
      compromiso:
        'Decir qué pasa bajo cada modelo con trucos como guardar el XOR de dos punteros en una lista doblemente enlazada, y cuándo un programa deja de estar definido por hacerlo.',
    },
  ],
  prerrequisitos: ['punteros-y-arrays', 'tipo-efectivo-y-aliasing'],
  dialogaCon: [
    'objetos-y-valores',
    'comportamiento-indefinido',
    'optimizacion',
    'unsafe-rust',
    'defensas-de-memoria',
  ],
  hitos: ['ms-2024-c-pointer-provenance-ts6010'],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  laminas: ['lam-direccion-y-procedencia'],
  instrumentos: ['ins-cuatro-modelos-de-procedencia'],
  rayosx: ['rx-mismos-bytes-distinto-puntero'],
  terminos: ['procedencia'],
  fuentes: [
    '04-especificacion-2024-wg14-ts6010-n3231',
    '04-paper-2021-wg14-n2676',
    '04-paper-2022-wg14-n3005',
    '04-paper-2019-memarian-popl-2019',
    '04-paper-2016-memarian-pldi-2016',
    '04-paper-2008-leroy-compcert-2008',
    '04-paper-2015-kang-intptrcast-2015',
    '04-paper-2018-lee-llvm-mem-2018',
    '04-guia_curso-2018-ralfj-ptr1',
    '04-guia_curso-2020-ralfj-ptr2',
    '04-guia_curso-2022-ralfj-ptr3',
    '10-2023-rfc-3559-rust-has-provenance',
    '04-especificacion-2025-snmalloc-strict-provenance',
  ],
  lecturas: ['04-paper-2019-cheriabi-asplos-2019'],
});

const erroresDeMemoria = planificar({
  id: 'errores-de-memoria',
  titulo: 'Catálogo de errores de memoria',
  pregunta:
    '¿Por qué mi programa funciona durante meses y un día se cae en una línea que no tiene nada de raro?',
  promesa:
    'Sabrás reconocer cada error de memoria (desbordamiento, uso tras liberar, doble liberación, lectura sin inicializar, fuga, ciclo, ABA), decir qué pregunta sobre un nombre falla en cada uno y qué hace glibc cuando ocurre, y leer casos reales desde el lado de quien defiende.',
  bloques: ['H'],
  temas: [
    {
      id: 'errores-con-malloc',
      compromiso:
        'Recorrer la lista de errores comunes con `malloc` de OSTEP (olvidar pedir memoria, pedir de menos, no inicializar, no liberar, liberar antes de tiempo, liberar dos veces, pasar a `free` lo que no toca) con un ejemplo de cada uno.',
    },
    {
      id: 'espaciales-y-temporales',
      compromiso:
        'Clasificar los errores de memoria en espaciales (el puntero sale de su objeto) y temporales (el objeto ya no existe), como hicieron Szekeres y otros en 2013.',
    },
    {
      id: 'desbordamiento-de-bufer',
      compromiso:
        'Explicar el desbordamiento de búfer en la pila y en el montón (qué machaca y por qué el mensaje con el que glibc aborta puede hablar de otra cosa) y por qué leer fuera de los límites, sin escribir nada, también es un error grave que puede exponer datos ajenos.',
    },
    {
      id: 'puntero-colgante',
      compromiso:
        'Explicar el puntero colgante, que apunta a un objeto que ya terminó, en sus tres formas: memoria liberada, variable local de una función que ya volvió y bloque movido por `realloc`.',
    },
    {
      id: 'uso-tras-liberar',
      compromiso:
        'Explicar paso a paso un uso tras liberar: se libera un bloque, el asignador se lo entrega a otro dueño y el puntero viejo lee o escribe datos ajenos.',
    },
    {
      id: 'doble-liberacion',
      compromiso:
        'Explicar qué le pasa a un asignador cuando se libera dos veces el mismo bloque y en qué casos lo detecta glibc.',
    },
    {
      id: 'sin-inicializar',
      compromiso:
        'Explicar por qué leer una variable sin inicializar y cualquier error de memoria son comportamiento indefinido: lo que ocurre cambia con el compilador y las opciones, y el compilador puede transformar el programa dando por hecho que nunca pasa.',
    },
    {
      id: 'fugas-y-ciclos',
      compromiso:
        'Distinguir una fuga por olvido de un ciclo de objetos que se apuntan entre sí y que el conteo de referencias nunca libera.',
    },
    {
      id: 'problema-aba',
      compromiso:
        'Explicar el problema ABA con una dirección reutilizada: se guarda un puntero, el objeto se libera, `malloc` entrega la misma dirección a otro y comparar direcciones da por bueno un objeto que ya es otro; y cómo lo evita un contador de generación. La versión con hilos, en una pila sin cerrojos, se cuenta en el volumen de concurrencia.',
    },
    {
      id: 'seguridad-de-tipos',
      compromiso:
        'Explicar la seguridad de tipos como la tercera, junto a la espacial y la temporal, y reconocer una confusión de tipos (usar un objeto como si fuera de otro tipo) como la forma de romperla.',
    },
    {
      id: 'la-pregunta-que-falla',
      compromiso:
        'Ordenar los errores según la pregunta sobre un nombre que falla en cada uno (dónde se ve, cuánto dura, cuándo está vivo) y usar esa clasificación para depurar.',
    },
    {
      id: 'del-error-al-ataque',
      compromiso:
        'Seguir el modelo de ataque de Szekeres (un error de memoria, un puntero corrompido, un salto desviado) sin recetas, para entender qué paso corta cada defensa.',
    },
    {
      id: 'treinta-y-cinco-anos',
      compromiso:
        'Leer los casos que cita el informe de la Casa Blanca de 2024 (Morris en 1988, Slammer en 2003, Heartbleed en 2014 y BLASTPASS en 2023) y las cifras de Chromium (un 70 % de sus fallos graves de seguridad son de memoria y la mitad de ellos usos tras liberar), sabiendo de qué muestra sale cada cifra.',
    },
  ],
  prerrequisitos: ['pedir-y-devolver-memoria', 'asignador-por-dentro'],
  dialogaCon: [
    'ambito-y-vida',
    'hilos',
    'comportamiento-indefinido',
    'sin-cerrojos',
    'reciclar-memoria-compartida',
    'recolectar-basura',
  ],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  laboratorios: ['lab04'],
  laminas: ['lam-mapa-de-errores-de-memoria', 'lam-la-misma-direccion-otro-objeto'],
  instrumentos: ['ins-errores-paso-a-paso'],
  rayosx: [
    'rx-uso-tras-liberar-lee-otro-dueno',
    'rx-desbordamiento-con-mensaje-enganoso',
    'rx-luz-sin-valor',
  ],
  terminos: [
    'error-espacial',
    'error-temporal',
    'puntero-colgante',
    'uso-tras-liberar',
    'doble-liberacion',
    'desbordamiento-de-bufer',
    'problema-aba',
  ],
  fuentes: [
    '04-paper-2013-szekeres-sok-2013',
    '04-guia_curso-2024-chromium-memsafety',
    '04-paper-2024-whitehouse-oncd-2024',
    '03-libro-2023-ostep-14-vm-api',
    'drepper-2007-memory',
    '04-especificacion-2025-valgrind-mc-manual',
    '04-paper-2009-nagarakatte-softbound-2009',
    '04-paper-2010-nagarakatte-cets-2010',
    '04-guia_curso-2010-regehr-ub',
  ],
  lecturas: [
    '04-ref-1989-koenig-c-traps-and-pitfalls',
    '04-ref-2025-seacord-effective-c-2e',
    '03-guia_curso-2024-mit-61810-l-rcu',
  ],
});

const detectoresDeMemoria = planificar({
  id: 'detectores-de-memoria',
  titulo: 'Detectarlos',
  pregunta:
    'Mi programa pasa todas las pruebas con AddressSanitizer. ¿Puedo dar por hecho que no tiene errores de memoria?',
  promesa:
    'Sabrás explicar cómo vigilan la memoria Valgrind y los sanitizadores, calcular a mano qué byte de memoria sombra mira AddressSanitizer en cada acceso, elegir el detector para cada clase de error y decir qué no ve ninguno.',
  bloques: ['H'],
  temas: [
    {
      id: 'vigilar-cada-acceso',
      compromiso:
        'Explicar que para ver un error de memoria hay que vigilar cada acceso, y las dos maneras de hacerlo: traducir el binario mientras se ejecuta o añadir comprobaciones al compilar.',
    },
    {
      id: 'memcheck',
      compromiso:
        'Explicar la idea de valor sombra de Valgrind (guardar junto a cada byte y cada registro otro valor que lo describe), cómo sigue Memcheck bit a bit qué partes están definidas, por qué solo lo comprueba en tres sitios (al formar una dirección, al decidir un salto y al pasar a una llamada al sistema) y leer sus mensajes.',
    },
    {
      id: 'clases-de-fuga',
      compromiso:
        'Distinguir las clases de fuga que informa Memcheck (perdida con seguridad, perdida a través de otra, posiblemente perdida, todavía alcanzable) y decidir cuáles hay que arreglar.',
    },
    {
      id: 'memoria-sombra',
      compromiso:
        'Calcular a mano la dirección sombra de un acceso con `(Addr >> 3) + Offset`, leer cada valor del byte sombra (cero, de uno a siete o negativo) y explicar las zonas rojas envenenadas que ASan pone alrededor de cada bloque, de cada variable de la pila y de cada global.',
    },
    {
      id: 'cuarentena',
      compromiso:
        'Explicar la cuarentena de ASan (los bloques liberados esperan antes de volver a entregarse) y por qué se escapa un uso tras liberar si entre medias se asigna mucha memoria.',
    },
    {
      id: 'lo-que-asan-no-ve',
      compromiso:
        'Enumerar los falsos negativos que reconocen los autores de ASan (el acceso que salta a otro bloque válido, el acceso desalineado que solo se sale en parte, la cuarentena ya vaciada) y reproducir el primero.',
    },
    {
      id: 'msan',
      compromiso:
        'Explicar cómo sigue MemorySanitizer la inicialización de cada bit con memoria sombra y por qué necesita que todo el programa esté compilado con él.',
    },
    {
      id: 'ubsan',
      compromiso:
        'Recorrer las comprobaciones de UndefinedBehaviorSanitizer (alineación, límites conocidos, división por cero, desbordamiento con signo, conversiones) y decir qué comportamientos indefinidos quedan fuera.',
    },
    {
      id: 'tsan',
      compromiso:
        'Explicar qué detecta ThreadSanitizer (dos accesos a la misma memoria desde hilos distintos, al menos uno de escritura, sin orden entre ellos) con el contador del capítulo de hilos.',
    },
    {
      id: 'hwasan-y-kasan',
      compromiso:
        'Explicar qué es un puntero etiquetado (uno que guarda información en bits que la dirección no usa, como el byte alto que AArch64 permite ignorar), cómo usa HWASan ese byte como etiqueta y cómo lleva KASAN estas técnicas al núcleo de Linux en sus tres modos.',
    },
    {
      id: 'el-optimizador-borra-el-error',
      compromiso:
        'Explicar por qué un error que ASan detecta con `-O0` puede desaparecer con `-O1`: el compilador quita el código que lo provocaba antes de que el detector llegue a verlo.',
    },
    {
      id: 'lo-que-cuesta-vigilar',
      compromiso:
        'Medir lo que cuesta cada detector con un mismo programa, explicar por qué las cifras publicadas, como el 73 % de media de ASan, no valen para cualquier programa, y decidir qué detectores se pueden juntar en un mismo binario y cómo organizar las pruebas para pasar por todos.',
    },
    {
      id: 'en-verde-no-es-correcto',
      compromiso:
        'Refutar el mito 20: pasar los sanitizadores dice que en esas ejecuciones no apareció nada de lo que miran, y un programa que rompe el aliasing estricto pasa en verde.',
    },
  ],
  prerrequisitos: ['errores-de-memoria'],
  dialogaCon: [
    'hilos',
    'tipo-efectivo-y-aliasing',
    'comportamiento-indefinido',
    'pruebas-que-buscan',
    'perfilar',
  ],
  hitos: ['ms-2012-asan-dynamic-memory-detection'],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  mitos: [20],
  laminas: ['lam-memoria-sombra-de-asan', 'lam-que-ve-cada-detector'],
  instrumentos: ['ins-calcular-la-sombra'],
  rayosx: ['rx-asan-nombra-el-error', 'rx-el-optimizador-borra-el-error', 'rx-sanitizadores-en-verde'],
  terminos: ['memoria-sombra', 'zona-roja', 'sanitizador', 'puntero-etiquetado'],
  fuentes: [
    '04-paper-2012-serebryany-asan-2012',
    '04-especificacion-2025-clang-asan',
    '04-paper-2015-stepanov-msan-2015',
    '04-especificacion-2025-clang-msan',
    '04-especificacion-2025-clang-ubsan',
    '06-2026-clang-thread-sanitizer',
    '04-especificacion-2025-clang-hwasan',
    '04-especificacion-2025-kdoc-kasan',
    '04-paper-2007-nethercote-valgrind-2007',
    '04-paper-2005-seward-memcheck-2005',
    '04-especificacion-2025-valgrind-mc-manual',
  ],
  lecturas: ['04-paper-2009-akritidis-baggy-2009'],
});

const dificultarElAtaque = planificar({
  id: 'dificultar-el-ataque',
  titulo: 'Ponérselo difícil al atacante',
  pregunta:
    'Si C deja escribir fuera de un array, ¿por qué no entra un atacante en cada programa que tiene un fallo así?',
  promesa:
    'Sabrás distinguir las defensas que solo dificultan aprovechar un error de las que lo impiden, explicar cómo funcionan el canario, _FORTIFY_SOURCE, W⊕X, ASLR y la integridad del flujo de control, y decir qué ataque esquiva cada una.',
  bloques: ['H'],
  temas: [
    {
      id: 'dificultar-o-impedir',
      compromiso:
        'Distinguir una defensa que dificulta aprovechar un error de una que lo impide, y explicar por qué con la primera el programa sigue teniendo el error.',
    },
    {
      id: 'canario',
      compromiso:
        'Explicar el canario de pila (un valor que se comprueba antes de volver de la función) y qué escrituras fuera de sitio ve y cuáles no.',
    },
    {
      id: 'tres-finales',
      compromiso:
        'Compilar el mismo desbordamiento sin protección, con canario y con `_FORTIFY_SOURCE`, y explicar por qué cada versión termina de una forma distinta.',
    },
    {
      id: 'escribir-o-ejecutar',
      compromiso:
        'Explicar la regla de que ninguna página sea a la vez escribible y ejecutable (W⊕X), y por qué la reutilización de código, ROP, la esquiva.',
    },
    {
      id: 'aslr-como-defensa',
      compromiso:
        'Explicar qué gana la aleatorización de direcciones como defensa y por qué deja de servir en cuanto el atacante consigue leer una sola dirección.',
    },
    {
      id: 'flujo-de-control',
      compromiso:
        'Explicar la integridad del flujo de control (comprobar adónde salta una llamada indirecta o un retorno) y la pila sombra, que guarda aparte las direcciones de retorno.',
    },
    {
      id: 'lo-que-se-despliega',
      compromiso:
        'Explicar el argumento de Szekeres y otros: solo se despliegan las defensas que cuestan poco, y por eso todas las que estaban desplegadas en 2013 se podían esquivar.',
    },
  ],
  prerrequisitos: ['errores-de-memoria', 'del-archivo-al-proceso'],
  dialogaCon: ['especulacion-y-spectre', 'detectores-de-memoria', 'defensas-de-memoria'],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  laminas: ['lam-defensas-sobre-un-marco-de-llamada'],
  rayosx: ['rx-tres-finales-para-un-desbordamiento'],
  terminos: ['canario'],
  fuentes: ['04-paper-2013-szekeres-sok-2013', '04-paper-2024-whitehouse-oncd-2024', 'intel-2026-sdm-vol1'],
});

const defensasDeMemoria = planificar({
  id: 'defensas-de-memoria',
  titulo: 'Que el hardware compruebe cada puntero',
  pregunta:
    '¿Se puede conseguir que un puntero que ya no vale falle siempre, en vez de leer lo que haya en esa dirección?',
  promesa:
    'Sabrás explicar cómo quitan clases enteras de errores las bibliotecas con límites, los handles con generación, el etiquetado de memoria (MTE) y las capacidades de CHERI, y qué limita a cada enfoque frente a los lenguajes con seguridad de memoria.',
  bloques: ['H'],
  temas: [
    {
      id: 'bibliotecas-con-limites',
      compromiso:
        'Explicar qué ganan las bibliotecas de C++ que comprueban los límites, una de las vías que prueba Chromium, y por qué no protegen de los errores temporales.',
    },
    {
      id: 'handles-con-generacion',
      compromiso:
        'Explicar cómo un handle con contador de generación detecta el uso de un objeto que se borró y cuyo hueco se reutilizó, y escribir una tabla que lo haga.',
    },
    {
      id: 'etiquetas-de-memoria',
      compromiso:
        'Explicar el etiquetado de memoria como una cerradura y una llave: cuatro bits por cada 16 bytes de memoria y los mismos cuatro bits en el puntero, y qué pasa si no coinciden.',
    },
    {
      id: 'mte-por-probabilidad',
      compromiso:
        'Calcular la probabilidad de que MTE detecte un error con etiquetas elegidas al azar (15 de cada 16) y explicar los modos síncrono, asíncrono y asimétrico que usa Android.',
    },
    {
      id: 'punteros-etiquetados',
      compromiso:
        'Volver a los punteros etiquetados del capítulo anterior para ver qué hace el hardware con los bits que la dirección no necesita (el byte alto que AArch64 permite ignorar) y por qué rompen la idea de que un puntero es un entero con una dirección.',
    },
    {
      id: 'capacidades',
      compromiso:
        'Explicar qué es una capacidad de CHERI: un puntero de 128 bits con límites, permisos y una etiqueta de validez que el hardware guarda aparte y que no se puede falsificar.',
    },
    {
      id: 'solo-se-puede-estrechar',
      compromiso:
        'Explicar por qué de una capacidad solo se pueden sacar otras con menos permisos o límites más estrechos, y qué pasa con su etiqueta si se sobrescribe con datos.',
    },
    {
      id: 'cheri-y-el-tiempo',
      compromiso:
        'Explicar cómo añade Cornucopia la seguridad temporal a CHERI, revocando las capacidades que apuntan a memoria liberada, y lo que costó en su prototipo.',
    },
    {
      id: 'lenguajes-con-seguridad-de-memoria',
      compromiso:
        'Explicar lo que recomienda el informe de la Casa Blanca de 2024 (lenguajes con seguridad de memoria desde el principio, y el hardware como vía complementaria que no se debe tomar por una solución completa) y las vías que prueba Chromium, de Rust a prohibir los punteros crudos.',
    },
  ],
  prerrequisitos: ['dificultar-el-ataque', 'detectores-de-memoria'],
  dialogaCon: [
    'procedencia-de-punteros',
    'punteros-inteligentes',
    'propiedad-en-rust',
    'datos-y-cache',
    'cinco-arquitecturas',
  ],
  hitos: ['ms-2014-cheri-mte-hardware-safety', 'ms-2024-oncd-memory-safety-mandate'],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety', 'he-c-and-cpp-evolution-1972-2026'],
  laboratorios: ['lab04'],
  laminas: ['lam-una-capacidad-cheri'],
  instrumentos: ['ins-etiquetas-de-memoria'],
  rayosx: ['rx-limites-que-sobran', 'rx-handle-caducado', 'rx-etiquetar-y-leer'],
  terminos: ['etiquetado-de-memoria', 'handle-con-generacion', 'capacidad-de-cheri'],
  fuentes: [
    '04-paper-2018-serebryany-mte-2018',
    '04-especificacion-2019-arm-mte-wp',
    '04-guia_curso-2024-arm-mte-guide',
    '04-especificacion-2025-clang-hwasan',
    '04-paper-2014-woodruff-cheri-2014',
    '04-paper-2019-watson-cheri-intro-2019',
    '04-paper-2019-cheriabi-asplos-2019',
    '04-paper-2020-watson-cheri-c-2020',
    '04-paper-2020-filardo-cornucopia-2020',
    '04-paper-2024-whitehouse-oncd-2024',
    '04-guia_curso-2024-chromium-memsafety',
    '04-guia_curso-2018-floooh-handles',
    '07-spec-2026-wg21-cpp26-n5050',
  ],
  lecturas: ['04-paper-2014-woodruff-cheri-tr850-2014', '04-paper-2015-chisnall-cheri-tr876-2015'],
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
export const escenasDelVolumen2: readonly EscenaDeLaboratorio[] = [
  {
    capitulo: 'memoria-virtual',
    laboratorio: 'lab03',
    escena: 'dos-procesos-misma-direccion',
    queEnsena: 'La misma dirección virtual lleva a dos marcos de página distintos en dos procesos.',
  },
  {
    capitulo: 'memoria-virtual',
    laboratorio: 'lab03',
    escena: 'compartir-un-marco',
    queEnsena: 'Dos páginas de dos procesos apuntan a un mismo marco de página de solo lectura.',
  },
  {
    capitulo: 'traducir-direcciones',
    laboratorio: 'lab03',
    escena: 'traduccion-a-mano-4-niveles',
    queEnsena: 'Una dirección de 48 bits partida en índices y bajada nivel a nivel hasta el marco de página.',
  },
  {
    capitulo: 'traducir-direcciones',
    laboratorio: 'lab03',
    escena: 'permiso-denegado',
    queEnsena: 'Un recorrido que llega a una entrada sin permiso de escritura y termina en fallo.',
  },
  {
    capitulo: 'traducir-direcciones',
    laboratorio: 'lab03',
    escena: 'cinco-niveles',
    queEnsena: 'El mismo recorrido con un nivel más y direcciones de 57 bits.',
  },
  {
    capitulo: 'traducir-direcciones',
    laboratorio: 'lab03',
    escena: 'sv39-de-xv6',
    queEnsena: 'La traducción de RISC-V con las tablas de páginas de xv6.',
  },
  {
    capitulo: 'tlb',
    laboratorio: 'lab03',
    escena: 'acierto-de-tlb',
    queEnsena: 'Un acceso que encuentra la traducción en la TLB y no toca las tablas.',
  },
  {
    capitulo: 'tlb',
    laboratorio: 'lab03',
    escena: 'fallo-de-tlb',
    queEnsena: 'Un acceso que no está en la TLB, el recorrido de las tablas y la entrada nueva.',
  },
  {
    capitulo: 'tlb',
    laboratorio: 'lab03',
    escena: 'cambio-de-contexto-con-y-sin-pcid',
    queEnsena: 'Lo que queda en la TLB al cambiar de proceso con PCID y sin él.',
  },
  {
    capitulo: 'fallos-de-pagina',
    laboratorio: 'lab03',
    escena: 'demanda-cero',
    queEnsena: 'La primera escritura en memoria anónima nueva trae un marco de página lleno de ceros.',
  },
  {
    capitulo: 'fallos-de-pagina',
    laboratorio: 'lab03',
    escena: 'copia-en-escritura-tras-fork',
    queEnsena: 'Padre e hijo comparten marcos de página hasta que uno escribe y la página se copia.',
  },
  {
    capitulo: 'fallos-de-pagina',
    laboratorio: 'lab03',
    escena: 'fallo-mayor',
    queEnsena: 'Una página que está en el disco: el proceso espera y la instrucción se repite.',
  },
  {
    capitulo: 'fallos-de-pagina',
    laboratorio: 'lab03',
    escena: 'reservado-comprometido-residente',
    queEnsena: 'Las tres cantidades de memoria de un proceso, contadas mientras crece.',
  },
  {
    capitulo: 'fallos-de-pagina',
    laboratorio: 'lab03',
    escena: 'sobrecompromiso',
    queEnsena: 'Lo que pasa cuando los procesos tocan más memoria de la que el sistema prometió.',
  },
  {
    capitulo: 'archivos-en-memoria',
    laboratorio: 'lab03',
    escena: 'archivo-proyectado-compartido-y-privado',
    queEnsena: 'Qué ve el archivo después de escribir en una proyección compartida y en una privada.',
  },
  {
    capitulo: 'archivos-en-memoria',
    laboratorio: 'lab03',
    escena: 'fallo-menor-por-cache-de-paginas',
    queEnsena: 'Un fallo que se resuelve con una página que ya estaba en la caché de páginas.',
  },
  {
    capitulo: 'reemplazo-de-paginas',
    laboratorio: 'lab03',
    escena: 'presion-y-expulsion',
    queEnsena: 'Un proceso que no cabe: qué páginas salen, cuáles vuelven y cuánto tarda.',
  },
  {
    capitulo: 'paginas-enormes',
    laboratorio: 'lab03',
    escena: 'pagina-enorme-de-2-mib',
    queEnsena: 'Un recorrido que termina un nivel antes y una sola entrada de TLB para 2 MiB.',
  },
  {
    capitulo: 'medir-la-memoria',
    laboratorio: 'lab03',
    escena: 'rss-frente-a-pss',
    queEnsena: 'Cuatro procesos que comparten memoria y cómo cambian RSS y PSS cuando mueren.',
  },
  {
    capitulo: 'formas-de-llegar-a-un-objeto',
    laboratorio: 'lab04',
    escena: 'punteros-handles-e-indices',
    queEnsena: 'Un array que se mueve y qué sigue valiendo: el puntero, el handle o el índice.',
  },
  {
    capitulo: 'del-archivo-al-proceso',
    laboratorio: 'lab04',
    escena: 'mapa/donde-cae-cada-una',
    queEnsena:
      'Variables de todas las clases y la región del mapa en la que cae cada una: código, datos, TLS, pila o montón.',
  },
  {
    capitulo: 'structs-por-dentro',
    laboratorio: 'lab04',
    escena: 'struct/libre',
    queEnsena: 'De dónde sale cada byte de relleno de una struct, y cuánto se ahorra al mover sus miembros.',
  },
  {
    capitulo: 'structs-por-dentro',
    laboratorio: 'lab04',
    escena: 'struct/un-millon-de-estas',
    queEnsena: 'Cuántas líneas de caché hay que traer para recorrer un millón de structs, según su orden.',
  },
  {
    capitulo: 'structs-por-dentro',
    laboratorio: 'lab04',
    escena: 'struct/la-union',
    queEnsena: 'Los miembros de una unión en el mismo sitio, y de quién es su tamaño y su alineación.',
  },
  {
    capitulo: 'pedir-y-devolver-memoria',
    laboratorio: 'lab04',
    escena: 'realloc-mueve-el-bloque',
    queEnsena: 'Un array que crece con realloc y las veces que el bloque cambia de sitio.',
  },
  {
    capitulo: 'asignador-por-dentro',
    laboratorio: 'lab04',
    escena: 'lista-libre-primer-ajuste-y-fusion',
    queEnsena: 'Peticiones y liberaciones sobre una lista libre, con huecos que se parten y se fusionan.',
  },
  {
    capitulo: 'asignador-por-dentro',
    laboratorio: 'lab04',
    escena: 'brk-frente-a-mmap',
    queEnsena: 'Qué bloques salen del montón y cuáles de mmap, y cuáles vuelven al sistema al liberarlos.',
  },
  {
    capitulo: 'arenas-pools-y-slabs',
    laboratorio: 'lab04',
    escena: 'misma-secuencia-cinco-asignadores',
    queEnsena:
      'La misma secuencia de peticiones sobre una arena, un pool, un slab, un buddy y unas listas segregadas, con su fragmentación interna y externa.',
  },
  {
    capitulo: 'errores-de-memoria',
    laboratorio: 'lab04',
    escena: 'uso-tras-liberar',
    queEnsena: 'Un puntero viejo que lee los datos del nuevo dueño de un bloque.',
  },
  {
    capitulo: 'errores-de-memoria',
    laboratorio: 'lab04',
    escena: 'doble-liberacion',
    queEnsena: 'Lo que le pasa a la lista libre cuando el mismo bloque se libera dos veces.',
  },
  {
    capitulo: 'errores-de-memoria',
    laboratorio: 'lab04',
    escena: 'desbordamiento',
    queEnsena: 'Una escritura que se sale de su bloque y estropea el siguiente.',
  },
  {
    capitulo: 'defensas-de-memoria',
    laboratorio: 'lab04',
    escena: 'handles-generacionales',
    queEnsena:
      'Una tabla de cuatro huecos en la que el handle viejo deja de valer cuando su hueco se reutiliza.',
  },
];

/**
 * Disecciones del volumen. Cada una desmonta símbolo a símbolo una línea de código o, en
 * `leer-otros-lenguajes`, un programa corto entero. Las ocho de ese capítulo dan el mismo nombre a la
 * misma pieza en todos los lenguajes, para que tocar una lleve a sus equivalentes.
 */
export const diseccionesDelVolumen2: Readonly<Partial<Record<IdCapitulo, readonly IdDiseccion[]>>> = {
  'leer-otros-lenguajes': [
    'dis-particula-en-c',
    'dis-particula-en-cpp',
    'dis-clase-particula-en-cpp',
    'dis-particula-en-java',
    'dis-particula-en-python',
    'dis-particula-en-rust',
    'dis-particula-en-typescript',
    'dis-particula-en-bash',
  ],
  'llamadas-al-sistema': ['dis-write-en-registros'],
  'ambito-y-vida': ['dis-static'],
  'punteros-y-arrays': ['dis-array-de-punteros-y-puntero-a-array'],
};

/**
 * Hitos que el volumen menciona sin contar su historia. Los declara un capítulo de otro volumen. El de
 * los cursos de 2025 lo relata `rutas-y-especialidades` (volumen 3), según el reparto.
 */
export const hitosQueSoloMencionaElVolumen2: Readonly<Partial<Record<IdCapitulo, readonly IdHito[]>>> = {
  'nucleo-y-privilegios': [
    'ms-1968-dijkstra-the-layered-os',
    'ms-2025-mit-stanford-cmu-parallel-systems-courses',
  ],
  hilos: ['ms-2011-futexes-tricky'],
  'llamadas-al-sistema': ['ms-2018-meltdown-spectre'],
  tlb: ['ms-2007-drepper-memory'],
  'medir-la-memoria': ['ms-2007-drepper-memory'],
  'ambito-y-vida': [
    'ms-1960-algol60-bnf-blocks',
    'ms-1967-bcpl-systems-portability',
    'ms-1960-mccarthy-lisp-gc',
  ],
  'pedir-y-devolver-memoria': ['ms-2024-c99-c11-c23-evolution'],
  'asignador-por-dentro': ['ms-2006-wilson-okasaki-boehm-memory-reclamation-bridge'],
  'procedencia-de-punteros': ['ms-2018-rustbelt-stacked-tree-borrows'],
};

export const volumen2: PlanDeVolumen = {
  numero: 2,
  nombre: 'Sistema',
  titulo: 'Sistema: el sistema operativo, la memoria virtual y la memoria de un programa',
  resumen:
    'Qué hace el núcleo del sistema operativo entre un programa y la máquina y cómo se traduce cada dirección, con recorridos que se pueden hacer a mano. Después, el vocabulario exacto de la memoria (valor, objeto, almacenamiento, puntero, ámbito, vida) aplicado a C, hasta los asignadores por dentro, los errores de memoria, sus detectores y sus defensas.',
  carpetas: ['03_sistema_operativo_y_memoria_virtual', '04_ontologia_y_gestion_de_memoria'],
  capitulos: [
    nucleoYPrivilegios,
    procesos,
    hilos,
    llamadasAlSistema,
    planificacion,
    memoriaVirtual,
    traducirDirecciones,
    tlb,
    fallosDePagina,
    archivosEnMemoria,
    reemplazoDePaginas,
    paginasEnormes,
    medirLaMemoria,
    sistemasDeArchivos,
    sobrevivirAUnApagon,
    virtualizacion,
    contenedores,
    leerOtrosLenguajes,
    objetosYValores,
    formasDeLlegarAUnObjeto,
    ambitoYVida,
    delArchivoAlProceso,
    structsPorDentro,
    punterosYArrays,
    pedirYDevolverMemoria,
    datosYOperaciones,
    asignadorPorDentro,
    arenasPoolsYSlabs,
    asignadoresMultinucleo,
    tipoEfectivoYAliasing,
    procedenciaDePunteros,
    erroresDeMemoria,
    detectoresDeMemoria,
    dificultarElAtaque,
    defensasDeMemoria,
  ],
};

export default volumen2;
