import type { Lamina } from '#dominio/anatomia/lamina.ts';

const OSTEP = '03-libro-2023-ostep-26-threads-intro';
const CLONE = '03-especificacion-2025-man-man2_clone';
const C23 = '04-especificacion-2024-wg14-c23-n3220';

const lamina: Lamina = {
  id: 'lam-un-proceso-con-tres-hilos',
  titulo: 'El programa `cuenta`, a mitad de dos sumas',
  pregunta: '¿Qué tiene cada hilo para él solo, y qué están tocando los tres?',
  omite: [
    'Los tamaños no están a escala. Cada pila mide 8 MiB y el contador, cuatro bytes.',
    'Las funciones y la variable están donde menos estorban. En la memoria van las dos funciones seguidas y después el contador.',
    'El 41 es un número cualquiera. Dos hilos pueden leer el mismo valor con el contador en cualquier punto.',
    'Faltan el montón, la biblioteca y las funciones suyas que han llamado a `suma` y a `main`.',
    'De los registros se dibujan cuatro. En x86-64 son dieciséis de uso general, el contador de programa, las banderas, los vectoriales y alguno más.',
    'Cada hilo tiene otra pila, pequeña, que usa el núcleo mientras lo atiende. Tampoco sale.',
    'Lo que apunta el núcleo se ha partido en lo de cada hilo y lo de todos. En Linux hay un `struct` por hilo, con punteros a unos cuantos más que pueden ser compartidos.',
  ],
  fuentes: [
    { recurso: OSTEP, lugar: '§26.1 a §26.4, figuras 26.1 y 26.7' },
    { recurso: '03-libro-2023-ostep-27-threads-api', lugar: '§27.1 y §27.2' },
    {
      recurso: CLONE,
      lugar:
        '«CLONE_CHILD_CLEARTID», «CLONE_FILES», «CLONE_FS», «CLONE_SETTLS», «CLONE_SIGHAND», «CLONE_THREAD» y «CLONE_VM»',
    },
    {
      recurso: '03-especificacion-2025-man-man7_signal',
      lugar: '«Execution of signal handlers» y «Signal mask and pending signals»',
    },
    { recurso: '03-especificacion-2025-man-man7_sched', lugar: '«The autogroup feature»' },
    { recurso: '03-especificacion-2025-man-man2_madvise', lugar: '«MADV_GUARD_INSTALL»' },
    { recurso: 'linux-2026-man7-futex', lugar: '«DESCRIPTION»' },
    { recurso: '06-2026-gcc-instrumentation-options', lugar: '«-fstack-clash-protection»' },
    { recurso: C23, lugar: '§6.2.4, párr. 4, p. 38, y §7.26.5.9, p. 383' },
    { recurso: '16_pap_1997_harrison_schmidt_thread_specific_storage_pattern', lugar: '§2.2, p. 2' },
    { recurso: '03-especificacion-2013-drepper-tls', lugar: 'p. 6' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.1, p. 27' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.2.1, p. 3-15' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§11.1.2.2, p. 11-4' },
    { recurso: '03-paper-2013-clements-radixvm-2013', lugar: 'p. 3' },
  ],
  piezas: [
    {
      id: 'memoria',
      padre: null,
      nombre: 'La memoria del proceso',
      ingles: 'address space',
      categoria: 'implementacion',
      queEs:
        'Un solo espacio de direcciones para los tres. La misma dirección lleva al mismo byte, la use quien la use.',
      porQue: 'Para pasarse un dato basta con escribirlo. No hay que copiarlo ni pedírselo al núcleo.',
      sinElla: 'Serían tres procesos, y cada uno sumaría en su propio contador.',
      capitulo: 'memoria-virtual',
    },
    {
      id: 'memoria/instrucciones',
      padre: 'memoria',
      nombre: 'Las instrucciones',
      categoria: 'implementacion',
      queEs: '`suma` y `main`. A y B ejecutan la misma función, y cada uno va por su renglón.',
      porQue: 'Nadie las cambia mientras el programa corre, así que con una copia hay para todos.',
      detalle: [
        'Sin optimizar, cada suma son tres instrucciones: cargar el contador, sumarle uno y guardarlo.',
      ],
    },
    {
      id: 'memoria/contador',
      padre: 'memoria',
      nombre: 'La variable global, `contador`',
      categoria: 'implementacion',
      queEs: 'Donde suman los dos. Ahora vale 41.',
      porQue: 'Está declarada fuera de las funciones, y de esas hay una para todo el proceso.',
      cifras: [
        {
          nombre: 'Vale',
          valor: '41',
          categoria: 'ilustracion',
          matiz: 'los dos hilos lo han leído ya',
        },
        { nombre: 'Ocupa', valor: '4 bytes', categoria: 'implementacion', matiz: 'un `int` en x86-64' },
      ],
      capitulo: 'concurrencia-y-paralelismo',
      cita: { recurso: OSTEP, lugar: '§26.3 y §26.4' },
    },
    {
      id: 'memoria/pila-a',
      padre: 'memoria',
      nombre: 'La pila de A',
      categoria: 'implementacion',
      queEs: 'Un trozo de memoria corriente que ha pedido `pthread_create`. Dentro está la `i` de A.',
      porQue: 'A y B están dentro de llamadas distintas, y cada uno tiene que acordarse de las suyas.',
      sinElla: 'El primer `call` de B escribiría encima de las variables de A.',
      cifras: [
        {
          nombre: 'Mide',
          valor: '8 MiB',
          categoria: 'observacion',
          matiz: 'glibc 2.43 toma el límite de la pila del proceso',
        },
      ],
      termino: 'pila',
      cita: { recurso: OSTEP, lugar: 'pág. 2, figura 26.1' },
    },
    {
      id: 'memoria/guarda-a',
      padre: 'memoria',
      nombre: 'La página prohibida',
      ingles: 'guard page',
      categoria: 'implementacion',
      queEs: '4096 bytes al final de la pila que nadie puede leer ni escribir.',
      porQue: 'Si A se pasa del final, el procesador lo para en ese momento.',
      sinElla: 'A seguiría escribiendo en lo que hubiera debajo, que suele ser la pila de otro hilo.',
    },
    {
      id: 'memoria/propio-a',
      padre: 'memoria',
      nombre: 'El bloque propio de A',
      ingles: 'thread-local storage',
      categoria: 'implementacion',
      queEs: 'Las variables que tienen un nombre para todos y un valor para cada hilo. `errno` es de estas.',
      porQue: 'El último error que le ha dado el sistema a A no le sirve a nadie más.',
      sinElla: 'Un hilo leería en `errno` el error de otro.',
      capitulo: 'del-archivo-al-proceso',
    },
    {
      id: 'memoria/pila-b',
      padre: 'memoria',
      nombre: 'La pila de B',
      categoria: 'implementacion',
      queEs: 'Otro trozo igual, pegado al de A por debajo, con su página prohibida y su bloque propio.',
      porQue: 'La `i` de B es otra variable, aunque en el programa se llame igual.',
      cifras: [
        {
          nombre: 'De la `i` de A a la de B',
          valor: '8 392 704 bytes',
          categoria: 'observacion',
          matiz: 'una pila de 8 MiB y una página de 4096 bytes',
        },
      ],
    },
    {
      id: 'memoria/pila-main',
      padre: 'memoria',
      nombre: 'La pila de `main`',
      categoria: 'implementacion',
      queEs: 'La que preparó el núcleo al cargar el programa. `main` está dentro de `pthread_join`.',
      porQue: 'Un proceso nace con un hilo, y ese hilo ya necesitaba una pila antes de crear a los demás.',
      detalle: ['Es la única que crece según hace falta. Las otras dos se piden enteras.'],
    },
    {
      id: 'procesador-1',
      padre: null,
      nombre: 'Un procesador, con A',
      categoria: 'implementacion',
      queEs: 'Un juego de registros con los valores de A.',
      porQue: 'Mientras A tenga el turno son suyos, y ningún otro hilo puede leerlos.',
      termino: 'registro',
    },
    {
      id: 'procesador-1/siguiente',
      padre: 'procesador-1',
      nombre: 'Por dónde va A',
      categoria: 'implementacion',
      queEs: 'La dirección de lo que A va a hacer ahora, que es sumarle uno a lo que ha leído.',
      porQue: 'Con un número así cada uno, A y B pueden ir por renglones distintos de la misma función.',
      termino: 'contador-de-programa',
    },
    {
      id: 'procesador-1/pila',
      padre: 'procesador-1',
      nombre: 'La cima de la pila de A',
      categoria: 'implementacion',
      queEs: 'La dirección de la última hoja que se ha puesto en su pila.',
      porQue: 'El procesador no sabe cuántas pilas hay. Trabaja en la que diga este registro.',
      termino: 'puntero-de-pila',
    },
    {
      id: 'procesador-1/propio',
      padre: 'procesador-1',
      nombre: 'La dirección del bloque propio de A',
      categoria: 'implementacion',
      queEs: 'El registro `fs`, que en Linux señala el bloque de lo que es solo de ese hilo.',
      porQue: 'La misma instrucción tiene que encontrar en A el `errno` de A, y en B, el de B.',
    },
    {
      id: 'procesador-1/eax',
      padre: 'procesador-1',
      nombre: 'El `eax` de A',
      categoria: 'implementacion',
      queEs: 'Un 41, que A acaba de leer del contador.',
      porQue:
        'Con estas instrucciones no se suma en la memoria. Se trae el número, se cambia aquí y se devuelve.',
    },
    {
      id: 'procesador-2',
      padre: null,
      nombre: 'Otro procesador, con B',
      categoria: 'implementacion',
      queEs: 'Otro juego de registros, con los valores de B, en este mismo instante.',
      porQue: 'Con dos procesadores, dos hilos avanzan a la vez de verdad.',
      sinElla:
        'A y B se turnarían. Se cruzarían muchas menos veces, y en cada una se podría perder un turno entero de sumas.',
    },
    {
      id: 'procesador-2/eax',
      padre: 'procesador-2',
      nombre: 'El `eax` de B',
      categoria: 'implementacion',
      queEs: 'Otro 41. B ha leído antes de que A guardara.',
      porQue: 'Nada le ha dicho a B que A tiene una suma a medias.',
    },
    {
      id: 'comun',
      padre: null,
      nombre: 'Lo que el núcleo apunta una vez',
      categoria: 'implementacion',
      queEs: 'Lo que es del proceso. Las tres fichas llevan aquí.',
      porQue: 'Si un hilo abre un archivo, los otros tienen que poder usarlo.',
      termino: 'proceso',
    },
    {
      id: 'comun/tablas',
      padre: 'comun',
      nombre: 'Las tablas de páginas',
      categoria: 'implementacion',
      queEs: 'Dicen en qué sitio de la memoria está cada página. Los dos procesadores usan las mismas.',
      porQue: 'De aquí sale que los tres vean lo mismo.',
      detalle: ['Al pasar de un hilo a otro del mismo proceso no hay que tocarlas.'],
      capitulo: 'traducir-direcciones',
      cita: { recurso: CLONE, lugar: '«CLONE_VM»' },
    },
    {
      id: 'comun/descriptores',
      padre: 'comun',
      nombre: 'Los descriptores',
      categoria: 'implementacion',
      queEs: 'Una sola tabla de lo que está abierto. El 3 de A es el 3 de B.',
      porQue: 'Uno acepta una conexión y otro la atiende con el mismo número.',
      sinElla: 'Habría que mandar cada archivo abierto de un hilo a otro.',
      detalle: ['Si A cierra el 3, se cierra para todos, y la próxima vez que B lo use le dará un error.'],
      termino: 'descriptor-de-archivo',
      cita: { recurso: CLONE, lugar: '«CLONE_FILES»' },
    },
    {
      id: 'comun/carpeta',
      padre: 'comun',
      nombre: 'La carpeta de trabajo',
      categoria: 'implementacion',
      queEs: 'También es una. Si A llama a `chdir`, se mueven los tres.',
      porQue: 'Las rutas que no empiezan por `/` se buscan desde aquí, las pida el hilo que las pida.',
      cita: { recurso: CLONE, lugar: '«CLONE_FS»' },
    },
    {
      id: 'comun/manejadores',
      padre: 'comun',
      nombre: 'Qué hacer con cada señal',
      categoria: 'implementacion',
      queEs: 'Qué función atiende cada señal. Lo que diga un hilo vale para todos.',
      porQue: 'Una señal al proceso la atiende el hilo que elija el núcleo, y tiene que dar igual cuál sea.',
      termino: 'senal',
      cita: { recurso: CLONE, lugar: '«CLONE_SIGHAND»' },
    },
    {
      id: 'comun/numero',
      padre: 'comun',
      nombre: 'El número del proceso',
      ingles: 'PID',
      categoria: 'implementacion',
      queEs: 'Uno para los tres. Es lo que devuelve `getpid` en cualquiera de ellos.',
      porQue: 'Desde fuera, esto es un solo programa.',
      cita: { recurso: CLONE, lugar: '«CLONE_THREAD»' },
    },
    {
      id: 'fichas',
      padre: null,
      nombre: 'Lo que el núcleo apunta de cada hilo',
      categoria: 'implementacion',
      queEs: 'Una ficha para cada uno. El núcleo reparte los procesadores entre fichas.',
      porQue: 'Así uno puede estar esperando mientras los otros dos siguen.',
    },
    {
      id: 'fichas/a',
      padre: 'fichas',
      nombre: 'La de A',
      categoria: 'implementacion',
      queEs: 'Dice que está corriendo. Su número, el 9, es el del hilo, y no el del proceso.',
      porQue: 'Cada hilo tiene su estado, su turno y sus señales bloqueadas.',
    },
    {
      id: 'fichas/b',
      padre: 'fichas',
      nombre: 'La de B',
      categoria: 'implementacion',
      queEs: 'También corriendo, en el otro procesador.',
      porQue: 'Para repartir los turnos, A y B son tan distintos como dos programas.',
    },
    {
      id: 'fichas/main',
      padre: 'fichas',
      nombre: 'La de `main`',
      categoria: 'implementacion',
      queEs: 'Está esperando a que A termine, y el núcleo no le da turno mientras tanto.',
      porQue: 'El `printf` del final tiene que salir cuando ya no sume nadie.',
    },
    {
      id: 'fichas/main/registros',
      padre: 'fichas/main',
      nombre: 'Los registros de `main`',
      categoria: 'implementacion',
      queEs: 'Guardados aquí desde que dejó el procesador.',
      porQue: 'Con esto basta para seguirlo donde estaba. Su pila no se ha movido.',
      termino: 'cambio-de-contexto',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'procesador-1/siguiente',
      hacia: 'memoria/instrucciones',
      explicacion: 'A y B van por la misma función, cada uno por su instrucción.',
    },
    {
      tipo: 'apunta',
      desde: 'procesador-1/pila',
      hacia: 'memoria/pila-a',
      explicacion: 'Todo lo que A tiene a medias se encuentra a partir de aquí.',
    },
    {
      tipo: 'apunta',
      desde: 'procesador-1/propio',
      hacia: 'memoria/propio-a',
      explicacion: 'De ahí saca A su `errno`.',
    },
    {
      tipo: 'apunta',
      desde: 'procesador-2',
      hacia: 'memoria/pila-b',
      explicacion: 'Los registros de B señalan la pila de B, su bloque propio y su renglón de `suma`.',
    },
    {
      tipo: 'copia',
      desde: 'procesador-1/eax',
      hacia: 'memoria/contador',
      explicacion: 'Lo que había al leerlo. Si el contador cambia, este se queda como estaba.',
    },
    {
      tipo: 'copia',
      desde: 'procesador-2/eax',
      hacia: 'memoria/contador',
      explicacion: 'El mismo 41. Uno de los dos va a escribir encima del otro.',
    },
    {
      tipo: 'compite',
      desde: 'procesador-1/eax',
      hacia: 'procesador-2/eax',
      explicacion: 'Los dos guardarán un 42, y se habrán hecho dos sumas.',
    },
    {
      tipo: 'protege',
      desde: 'memoria/guarda-a',
      hacia: 'memoria/pila-b',
      explicacion: 'Está entre las dos. Si A se pasa de la suya, tropieza aquí antes de llegar a la de B.',
    },
    {
      tipo: 'traduce',
      desde: 'comun/tablas',
      hacia: 'memoria',
      explicacion: 'La misma traducción para los tres.',
    },
    {
      tipo: 'describe',
      desde: 'comun/numero',
      hacia: 'comun',
      explicacion: 'Es como los demás programas nombran a este.',
    },
    {
      tipo: 'necesita',
      desde: 'fichas',
      hacia: 'comun/descriptores',
      explicacion: 'Las tres fichas llevan a la misma tabla.',
    },
    {
      tipo: 'necesita',
      desde: 'fichas',
      hacia: 'comun/manejadores',
      explicacion: 'Las tres comparten la lista de funciones, y cada una tiene sus señales bloqueadas.',
    },
    {
      tipo: 'necesita',
      desde: 'fichas',
      hacia: 'comun/carpeta',
      explicacion: 'Por eso `chdir` en un hilo se nota en todos.',
    },
    {
      tipo: 'describe',
      desde: 'fichas/a',
      hacia: 'procesador-1',
      explicacion: 'Dice que A está corriendo. Sus registros están ahí, y el sitio de la ficha, vacío.',
    },
    {
      tipo: 'describe',
      desde: 'fichas/b',
      hacia: 'procesador-2',
      explicacion: 'Lo mismo para B.',
    },
    {
      tipo: 'espera',
      desde: 'fichas/main',
      hacia: 'memoria/propio-a',
      explicacion: 'Al lado del `errno` de A hay una casilla que dirá cuándo ha terminado.',
    },
    {
      tipo: 'apunta',
      desde: 'fichas/main/registros',
      hacia: 'memoria/pila-main',
      explicacion: 'Entre los registros guardados está la cima de su pila.',
    },
  ],
  recorridos: [
    {
      id: 'una-suma-perdida',
      titulo: 'Dos sumas, y el contador sube una',
      pasos: [
        {
          pieza: 'procesador-1/eax',
          texto:
            'Los dos han leído ya un 41. A le suma uno y en su `eax` queda un 42. La memoria sigue diciendo 41, porque la suma se hace aquí.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'A guarda su 42. Hasta aquí todo está bien: había 41 sumas hechas y esta es la siguiente.',
        },
        {
          pieza: 'procesador-2/eax',
          texto: 'B le suma uno a su 41, el que leyó antes. Nadie le ha dicho que el contador va ya por 42.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'Y guarda otro 42 encima del de A. Mirando la memoria no se nota que haya pasado nada.',
        },
        {
          pieza: 'memoria/pila-a',
          texto:
            'Cada uno apunta en su `i` que ha hecho una más: 21 A y 22 B. Son 43 sumas, y el contador se ha quedado en 42.',
        },
      ],
    },
    {
      id: 'una-detras-de-otra',
      titulo: 'Si B llega un poco más tarde',
      pasos: [
        {
          pieza: 'procesador-2/eax',
          texto:
            'Esta vez B se retrasa y no ha leído todavía. En su `eax` queda un 39 de la suma anterior, que ya no le sirve.',
        },
        { pieza: 'memoria/contador', texto: 'A suma y guarda su 42.' },
        { pieza: 'procesador-2/eax', texto: 'Ahora lee B, y se lleva el 42.' },
        {
          pieza: 'memoria/contador',
          texto: 'Le suma uno y guarda un 43. Las dos `i` dicen 21 y 22, que también suman 43.',
        },
      ],
    },
    {
      id: 'con-un-solo-procesador',
      titulo: 'Con un solo procesador también se pierde',
      pasos: [
        {
          pieza: 'procesador-1',
          texto:
            'Solo hay un procesador y lo tiene A, que ha leído un 41 y le ha sumado uno. Le falta guardarlo. B espera su turno.',
        },
        {
          pieza: 'fichas/a',
          texto: 'El reloj interrumpe justo ahí. El 42 se va con A a su ficha, y el contador se queda en 41.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'Le toca a B, y en su turno le da tiempo a hacer 350 000 sumas. El contador va por 350 041.',
        },
        {
          pieza: 'procesador-1/eax',
          texto:
            'Se acaba el turno de B y vuelve A. Sus registros salen de la ficha como entraron, con el 42.',
        },
        {
          pieza: 'memoria/contador',
          texto:
            'A hace lo que le faltaba, que era guardarlo. El contador vuelve a 42, y todo el turno de B se ha perdido.',
        },
      ],
    },
    {
      id: 'entra-otro-programa',
      titulo: 'Le toca a un programa distinto',
      pasos: [
        {
          pieza: 'fichas/a',
          texto:
            'A se ha quedado sin turno y sus registros bajan a la ficha. Le toca a `hola`, que es otro proceso.',
        },
        {
          pieza: 'comun/tablas',
          texto:
            'Las direcciones de `hola` llevan a otra memoria, así que lo primero es cambiar las tablas de este procesador.',
        },
        {
          pieza: 'procesador-1',
          texto: 'Después se ponen sus registros, como se habrían puesto los de cualquier hilo.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'El otro procesador tiene todavía las tablas de `cuenta`. Ahí B ha hecho veinte sumas más.',
        },
      ],
    },
    {
      id: 'uno-espera-al-teclado',
      titulo: 'A espera una tecla y B sigue',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto: 'En este programa las sumas las hace B solo. A va a leer una tecla con `read`.',
        },
        {
          pieza: 'fichas/a',
          texto:
            'Nadie ha pulsado nada, así que el núcleo duerme a A y lo apunta en su ficha. El procesador queda libre.',
        },
        { pieza: 'memoria/contador', texto: 'B tiene la suya, y ha seguido. Lleva mil sumas más.' },
        {
          pieza: 'procesador-1/eax',
          texto:
            'Se pulsa una tecla. A sigue donde estaba y encuentra en `eax` un 1, los bytes que ha leído.',
        },
      ],
    },
    {
      id: 'a-abre-un-archivo',
      titulo: 'A abre un archivo y escribe B',
      pasos: [
        {
          pieza: 'comun/descriptores',
          texto:
            'A abre `uno.txt` y el núcleo lo apunta en la primera fila libre, la 3. B duerme hasta que haya archivo.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'A deja el 3 en una variable global, `f`, y despierta a B. No tiene que darle nada más.',
        },
        {
          pieza: 'comun/descriptores',
          texto: 'B escribe diez bytes en el 3. Como la tabla es la misma, van a parar a `uno.txt`.',
        },
      ],
    },
    {
      id: 'a-cierra-el-3',
      titulo: 'A cierra el archivo que usa B',
      pasos: [
        { pieza: 'comun/descriptores', texto: 'B escribe de vez en cuando en el 3, y todo va bien.' },
        { pieza: 'comun/descriptores', texto: 'A lo cierra. La fila 3 se queda vacía para los tres.' },
        {
          pieza: 'memoria/pila-b',
          texto:
            'La siguiente escritura de B devuelve −1. En su `errno` hay un 9: ese descriptor no está abierto.',
        },
        {
          pieza: 'comun/descriptores',
          texto: 'A abre `dos.txt`. El núcleo da siempre la primera fila libre, que vuelve a ser la 3.',
        },
        {
          pieza: 'comun/descriptores',
          texto: 'B escribe otra vez en el 3. Ahora funciona, y sus diez bytes acaban en `dos.txt`.',
        },
      ],
    },
    {
      id: 'dos-errores-a-la-vez',
      titulo: 'Los dos fallan a la vez',
      pasos: [
        {
          pieza: 'memoria/propio-a',
          texto: 'A abre un archivo que no existe. `open` devuelve −1 y en el `errno` de A queda un 2.',
        },
        {
          pieza: 'memoria/pila-b',
          texto:
            'Antes de que A lo mire, B escribe en el descriptor 7, que no está abierto. Su error es el 9, y va a su bloque.',
        },
        {
          pieza: 'procesador-1/propio',
          texto: 'A mira `errno`. Su registro `fs` lo lleva a su bloque, y ahí sigue el 2.',
        },
      ],
    },
    {
      id: 'un-errno-para-todos',
      titulo: 'Si solo hubiera un `errno`',
      pasos: [
        {
          pieza: 'memoria/contador',
          texto:
            'Aquí `errno` es una variable global como las demás. A no encuentra su archivo, y queda apuntado un 2.',
        },
        { pieza: 'procesador-2', texto: 'B falla por otra cosa y escribe un 9 encima.' },
        {
          pieza: 'procesador-1/eax',
          texto:
            'A lo mira ahora y lee el 9. Cree que ha usado un descriptor cerrado, y va a buscar el fallo donde no está.',
        },
      ],
    },
    {
      id: 'a-cambia-de-carpeta',
      titulo: 'A cambia de carpeta y se mueven todos',
      pasos: [
        {
          pieza: 'comun/carpeta',
          texto: 'A llama a `chdir("/")`. Como la carpeta es una, ha cambiado la de los tres.',
        },
        {
          pieza: 'comun/carpeta',
          texto: 'B abre `datos.txt`, que estaba en `/tmp`. El núcleo lo busca en `/`, y no está.',
        },
      ],
    },
    {
      id: 'llega-un-aviso',
      titulo: 'Llega una señal al proceso',
      pasos: [
        {
          pieza: 'comun/manejadores',
          texto:
            'El programa ha dicho que la señal 10 la atiende su función `avisa`. Llega una para el proceso 8.',
        },
        {
          pieza: 'fichas/main',
          texto:
            'Tiene que atenderla uno de los tres. El núcleo se la ofrece primero a `main`, que estaba dormido, y lo despierta.',
        },
        {
          pieza: 'memoria/pila-main',
          texto:
            'Con el procesador que tenía A, `main` ejecuta `avisa`. Lo hace en su propia pila, encima de lo que ya tenía a medias.',
        },
        {
          pieza: 'fichas/main',
          texto: 'Al acabar vuelve a dormirse en `pthread_join`, y A sigue con su suma.',
        },
      ],
    },
    {
      id: 'main-no-la-quiere',
      titulo: '`main` ha bloqueado la señal',
      pasos: [
        {
          pieza: 'fichas/main',
          texto: '`main` ha pedido que no le llegue la 10. Esa lista es suya, y A y B tienen otra cada uno.',
        },
        { pieza: 'comun/manejadores', texto: 'Llega una para el proceso, igual que antes.' },
        { pieza: 'fichas/a', texto: 'A no la ha bloqueado, así que el núcleo se la da a A.' },
        {
          pieza: 'memoria/pila-a',
          texto:
            'Guarda en su pila los registros que tenía, con el 41, y le pone encima una llamada a `avisa`.',
        },
        {
          pieza: 'procesador-1/eax',
          texto: 'Cuando `avisa` vuelve, el núcleo se los devuelve. A sigue por donde iba, con su 41.',
        },
      ],
    },
    {
      id: 'a-le-da-su-i',
      titulo: 'A le da a B la dirección de su `i`',
      pasos: [
        {
          pieza: 'memoria/pila-a',
          texto:
            'Aquí solo suma A, que lleva veinte. En `p`, que es global, ha guardado la dirección de su `i`.',
        },
        {
          pieza: 'memoria/pila-a',
          texto:
            'B escribe un 0 en el sitio que dice `p`. La pila de A está en la misma memoria, y nada se lo impide.',
        },
        {
          pieza: 'memoria/contador',
          texto: 'A sigue sumando. El contador dice que van 21, y su `i`, que ha hecho una.',
        },
      ],
    },
    {
      id: 'a-se-pasa-del-final',
      titulo: 'A llega al final de su pila',
      pasos: [
        {
          pieza: 'memoria/pila-a',
          texto:
            'La función `baja` se llama a sí misma. Cada llamada ocupa algo más de 1 KiB de la pila, y ninguna ha vuelto.',
        },
        {
          pieza: 'memoria/guarda-a',
          texto:
            'Con casi ocho mil a medias no queda sitio. La siguiente escribe en la página prohibida, y el procesador la para.',
        },
        { pieza: 'fichas/a', texto: 'El núcleo le da la señal 11 a A, que es quien se ha salido.' },
        {
          pieza: 'fichas/main',
          texto:
            'Nadie ha dicho qué hacer con ella, y entonces se acaba el proceso entero, con B sumando y `main` a la espera.',
        },
      ],
    },
    {
      id: 'salta-por-encima',
      titulo: 'Una variable que pasa por encima',
      pasos: [
        {
          pieza: 'memoria/pila-a',
          texto:
            'A está casi al final de su pila y llama a `grande`, que tiene un vector de 65 536 bytes. Empieza en la pila de A y acaba en la de B.',
        },
        {
          pieza: 'memoria/pila-b',
          texto:
            'Escribe en `v[0]`, que es la punta de abajo. Por la página prohibida, que mide 4096 bytes, ha pasado sin tocarla.',
        },
        {
          pieza: 'memoria/guarda-a',
          texto:
            'Si el compilador reserva el vector página a página y toca cada una, la primera que se sale es la prohibida, y ahí se para.',
        },
      ],
    },
    {
      id: 'como-nace-b',
      titulo: 'Cómo nace B',
      pasos: [
        {
          pieza: 'memoria/pila-b',
          texto:
            '`main` llama a `pthread_create`, y la biblioteca pide sitio para una pila de 8 MiB y una página más. A existe ya, y no para de sumar.',
        },
        {
          pieza: 'memoria/pila-b',
          texto:
            'En un extremo prohíbe la última página, y en el otro prepara el bloque propio de B, con un `errno` a cero.',
        },
        {
          pieza: 'fichas/b',
          texto:
            'Entonces pide al núcleo la ficha, con `clone3`. B ya existe. Espera su turno, y empezará por el principio de `suma`.',
        },
        {
          pieza: 'procesador-2',
          texto: '`main` se duerme en `pthread_join` y le deja el procesador. B empieza con su `i` a cero.',
        },
      ],
    },
    {
      id: 'a-acaba',
      titulo: 'A acaba y `main` lo recoge',
      pasos: [
        {
          pieza: 'memoria/pila-a',
          texto:
            'A ha dado diez millones de vueltas y sale de `suma`. En su pila no queda ninguna llamada. B va por la 6 127 388.',
        },
        {
          pieza: 'memoria/propio-a',
          texto:
            'El núcleo tira su ficha y pone a cero la casilla `vivo`, que es la que estaba mirando `main`.',
        },
        {
          pieza: 'fichas/main',
          texto: '`main` se despierta. `pthread_join` vuelve, y toca la línea siguiente.',
        },
        {
          pieza: 'fichas/main',
          texto: 'Ahora espera a B, al que le quedan 3 872 612 sumas. Las hará sin que nadie lo estorbe.',
        },
        {
          pieza: 'memoria/contador',
          texto:
            'Ya no suma nadie, y `main` lee el contador para escribirlo. De veinte millones, 11 690 645.',
        },
      ],
    },
    {
      id: 'nace-otro-en-su-sitio',
      titulo: 'Un hilo nuevo en la pila de A',
      pasos: [
        {
          pieza: 'memoria/pila-a',
          texto:
            'A se ha acabado, y en `p` sigue la dirección de su `i`. La biblioteca no devuelve la pila: se la guarda para otro.',
        },
        {
          pieza: 'memoria/pila-a',
          texto: '`main` crea un hilo más, C, y le toca la pila que había guardada.',
        },
        {
          pieza: 'procesador-1/eax',
          texto:
            '`main` lee lo que señala `p` y encuentra un 300. Es la `i` de C, que está en la misma dirección.',
        },
      ],
    },
    {
      id: 'main-no-espera',
      titulo: '`main` vuelve sin esperar',
      pasos: [
        {
          pieza: 'memoria/instrucciones',
          texto:
            'En este programa no hay ningún `pthread_join`. `main` acaba de crear a B y su siguiente línea es `return`.',
        },
        {
          pieza: 'fichas/main',
          texto:
            'Cuando `main` vuelve se acaba el proceso. A llevaba veinte sumas, y B no había hecho ninguna.',
        },
      ],
    },
    {
      id: 'main-se-va',
      titulo: '`main` se acaba y los otros siguen',
      pasos: [
        {
          pieza: 'fichas/main',
          texto:
            '`main` llama a `pthread_exit` y se acaba él solo. Su ficha no se puede tirar todavía, porque lleva el número del proceso.',
        },
        {
          pieza: 'comun',
          texto:
            'Al acabar el último de los otros dos se acaba el proceso, y el núcleo suelta lo que quedaba.',
        },
      ],
    },
    {
      id: 'b-llama-a-execve',
      titulo: 'B llama a `execve`',
      pasos: [
        { pieza: 'procesador-2', texto: 'B va a convertir el proceso en otro programa, con `execve`.' },
        {
          pieza: 'fichas/b',
          texto:
            'Lo primero que hace el núcleo es acabar con los demás hilos. El que queda se lleva el número del proceso, el 8.',
        },
        { pieza: 'memoria', texto: 'Después suelta toda la memoria, y con ella las tres pilas.' },
        {
          pieza: 'memoria/instrucciones',
          texto: 'Y carga `pwd`, que empieza como todos: con un hilo y con la pila que prepara el núcleo.',
        },
      ],
    },
    {
      id: 'a-llama-a-fork',
      titulo: 'A llama a `fork`',
      pasos: [
        {
          pieza: 'fichas/a',
          texto:
            'Este es el hijo, el proceso 11. La memoria está copiada entera, y hay un solo hilo: el que ha llamado a `fork`.',
        },
        {
          pieza: 'memoria/contador',
          texto:
            'A hace diez sumas en su copia. De B ha quedado la pila, con una suma a medias que nadie va a acabar.',
        },
      ],
    },
  ],
};

export default lamina;
