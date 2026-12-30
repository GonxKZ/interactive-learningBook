/**
 * Lo que se lee de cada pieza. Lo que contesta CUDA, los permisos de Linux y las dos equivocaciones salen de los ejemplos
 * del capítulo; las direcciones de la lámina, del 0 al 30, son inventadas para poder seguirlas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  guia: '17-2026-nvidia-cuda-programming-guide-13-5',
  manual: '17-2026-nvidia-cuda-runtime-api-13-5',
  practicas: '17-2026-nvidia-cuda-best-practices-13-5',
  mapas: '03-especificacion-2025-man-man5_proc_pid_maps',
  linux: '03-especificacion-2025-kdoc-x86_64_mm_memory_map',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  proceso: {
    apartados: [
      {
        parrafos: [
          'Un puntero es un número, y en esta regla están todos los que puede usar el programa. Aquí van del 0 al 30. En un ordenador como el nuestro son unos 140 billones, porque Linux deja a cada proceso las direcciones de 47 bits,{linux §30.2.1} y casi todas están sin usar.',
        ],
      },
      {
        titulo: 'Una sola cuenta para dos memorias',
        parrafos: [
          'El trozo de la izquierda lleva a la [RAM](proceso/cpu) y el de la derecha, a los chips de la [tarjeta](proceso/gpu). Donde acaban los números de una siguen los de la otra, y ninguno sale dos veces.{guia §2.6.1} Por eso se puede coger uno cualquiera y [decir de quién es](caso:de-quien-es).',
        ],
      },
      {
        titulo: 'Con dos ceros había que apuntarlo todo',
        parrafos: [
          'Si cada memoria empieza a contar por su lado, el 2 de una y [el 2 de la otra](caso:antes) son el mismo número, y el programa tenía que llevar aparte de qué memoria era cada puntero.{practicas §10.1.4, pág. 35} El compilador no ayudaba, porque para él los dos eran `int *`.',
        ],
      },
      {
        titulo: 'Sitio hay de sobra',
        parrafos: [
          'Una tarjeta de 8 GiB gasta 8590 millones de números. En 140 billones caben 16\u202f384 como ella, así que cada una que se conecte puede tener su tramo sin mover los demás.',
        ],
      },
      {
        titulo: 'Los datos no se han juntado',
        parrafos: [
          'El nombre se confunde con el de la memoria unificada, en la que los datos se mudan solos de un lado a otro. Aquí lo único común son los números, y para que el 5 cambie de sitio hace falta [una copia](copia).',
        ],
      },
    ],
  },

  'proceso/permisos': {
    apartados: [
      {
        parrafos: [
          'Linux tiene una lista con los tramos de direcciones de cada proceso, y en cada uno apunta lo que se puede hacer. La `r` es leer, la `w` escribir y la `x` ejecutar. La última letra dice si el tramo es privado, `p`, o compartido, `s`.{mapas «perms»}',
        ],
      },
      {
        titulo: 'Un tramo en el que no se puede hacer nada',
        parrafos: [
          'Al llamar a `cudaMalloc`, el controlador aparta en esa lista los números de la tarjeta sin ningún permiso, y quedan tres rayas donde iban la `r`, la `w` y la `x`. Como el tramo ya es de alguien, Linux no se lo da a nadie más, y si [la CPU lo usa por error](caso:la-cpu-la-usa) se nota en el acto.',
        ],
      },
      {
        titulo: 'Se puede mirar con `cat`',
        parrafos: [
          'La lista del propio proceso está en `/proc/self/maps`. Hemos buscado en ella las cuatro direcciones, y las dos que salieron de `malloc` están en un tramo con `rw-p`, la de [cudaMallocHost](proceso/cpu/fijado) en uno con `rw-s` y la de la tarjeta en uno con `---p`.',
        ],
      },
      {
        titulo: 'Solo obligan a la CPU',
        parrafos: [
          'La GPU usa sus propias tablas y no pasa por esta lista. Un kernel lee [la 26](proceso/gpu/cudamalloc) aunque aquí ponga que no se puede, porque a él no se lo prohíbe nadie.',
        ],
      },
      {
        titulo: 'Si no se apartaran',
        parrafos: [
          'Casi siempre iría bien, porque quedan billones de números libres. Pero el día que a `malloc` le tocara devolver el 26 habría otra vez [dos cosas con el mismo número](caso:antes), y nadie podría decir cuál es cuál.',
        ],
      },
    ],
  },

  'proceso/cpu': {
    apartados: [
      {
        parrafos: [
          'Los chips de la RAM y los números que llevan a ellos, que no están todos juntos. El tramo de la izquierda es el montón, de donde saca `malloc` los trozos pequeños. El otro lo ha pedido CUDA para la memoria que da ya fijada.',
        ],
      },
      {
        titulo: 'Tres punteros iguales para la CPU',
        parrafos: [
          'El [2](proceso/cpu/malloc), el [9](proceso/cpu/registrado) y el [19](proceso/cpu/fijado) están en la misma RAM, y la [CPU](cpu) los lee igual de deprisa. Para CUDA son distintos, porque [del primero no sabe nada](caso:de-quien-es) y los otros dos los tiene apuntados.',
        ],
      },
      {
        titulo: 'La tarjeta también llega',
        parrafos: [
          'Un kernel puede leer [la 19 y la 9](caso:desde-un-kernel) sin copiarlas antes. Los datos cruzan el bus en cada lectura, y de los 250 GB/s que da la memoria de la tarjeta se pasa a 13.',
        ],
      },
      {
        titulo: 'Los números que quedan libres',
        parrafos: [
          '`malloc` los reparte sin preguntarle nada a CUDA, y no le hace falta, porque los de la tarjeta [están ya apartados](caso:la-cpu-la-usa) en la lista de Linux, que no se los va a dar.',
        ],
      },
    ],
  },

  'proceso/cpu/malloc': {
    apartados: [
      {
        parrafos: [
          'Lo ha dado la biblioteca de C, que es muy anterior a las GPU. Busca un hueco en el montón, se apunta que está ocupado y devuelve un número. A CUDA no la avisa.',
        ],
      },
      {
        titulo: '«No es de CUDA» también sirve de respuesta',
        parrafos: [
          'Si una dirección no está entre las que conoce, CUDA la trata como memoria corriente de la CPU. Para [copiar](caso:de-quien-es) le basta con eso, porque la otra es un 26 y de esa sí sabe.',
        ],
      },
      {
        titulo: 'Lo mismo contesta de un número inventado',
        parrafos: [
          'CUDA no comprueba si allí hay algo. Le hemos preguntado por una dirección que no existe y ha dicho también que no es suya, sin dar ningún error, así que el fallo viene después, al copiar, cuando la CPU va a leerla y el programa se para.',
        ],
      },
      {
        titulo: 'Un kernel no siempre lo entiende',
        parrafos: [
          'En algunos ordenadores, y este es uno, el controlador puede seguir la tabla de Linux y [la lectura funciona](caso:desde-un-kernel). En los demás la GPU no tiene apuntada esa dirección, y el kernel se para en el primer acceso.{guia §4.1.1}',
        ],
      },
      {
        titulo: 'Cuando la copia va lenta',
        parrafos: [
          'Las páginas de `malloc` se pueden mover, así que la GPU no las lee por su cuenta y los datos pasan antes por la CPU. Se arregla pidiendo la memoria [ya fijada](proceso/cpu/fijado) o [registrando esta](proceso/cpu/registrado).',
        ],
      },
    ],
  },

  'proceso/cpu/registrado': {
    apartados: [
      {
        parrafos: [
          'Una biblioteca que lee imágenes pide su memoria con `malloc`, y casi nunca se puede cambiar su código. Para eso está `cudaHostRegister`, que se llama después, con el puntero que haya devuelto y el tamaño, clava esas páginas donde están y hace que [CUDA responda de ellas](caso:registrar).{guia §2.6.3} Desde entonces, para [copiar](copia) lo que hay ahí ya no tiene que llevarlo antes la CPU a otro búfer.',
        ],
      },
      {
        titulo: 'Lo que no cambia',
        parrafos: [
          'El número sigue siendo el 9 y los datos siguen dentro, así que valen todos los punteros que la biblioteca tuviera guardados. Tampoco la CPU nota nada al leer.',
        ],
      },
      {
        titulo: 'Las páginas van enteras, y la respuesta no',
        parrafos: [
          'Linux clava de 4096 en 4096 bytes. Aunque se registren 4, no se mueve ninguno de los que comparten página con ellos. CUDA, en cambio, solo se apunta los 4, y [de la 10, que está al lado](caso:registrar), contesta que no es suya.',
        ],
      },
      {
        titulo: 'Puede tener otro número para la GPU',
        parrafos: [
          'Es la excepción a todo lo demás. La misma memoria se lee desde la CPU en una dirección y [desde un kernel](caso:desde-un-kernel) quizá en otra, que no coincide con ninguna de las de la CPU.{manual §6.36.6, pág. 584} Se pregunta con `cudaHostGetDevicePointer`. Aquí sale el mismo 9, y un programa probado solo en este portátil puede olvidarse de preguntar y fallar en otro.',
        ],
      },
      {
        titulo: 'Se suelta antes de devolverla',
        parrafos: [
          '`cudaHostUnregister` quita los clavos y la deja como estaba,{manual pág. 447} y después ya se puede llamar a `free`.',
        ],
      },
    ],
  },

  'proceso/cpu/fijado': {
    apartados: [
      {
        parrafos: [
          '`cudaMallocHost` pide las páginas, las clava y las apunta para la GPU antes de devolver el número. Por eso CUDA la conoce [desde el primer momento](caso:de-quien-es), y no hace falta registrar nada.',
        ],
      },
      {
        titulo: 'El 19 vale en los dos lados',
        parrafos: [
          'La CPU escribe en la 19 y [un kernel la lee](caso:desde-un-kernel) con ese mismo número.{manual §6.36.4, pág. 583} Se puede guardar dentro de una estructura y pasarla de un lado a otro sin traducir nada.',
        ],
      },
      {
        titulo: 'Que valga no quiere decir que esté cerca',
        parrafos: [
          'Los datos siguen en la RAM. Cada lectura del kernel tarda 1,4 microsegundos en ir y volver por el bus, y si va a usarlos muchas veces compensa [copiarlos](copia) antes.',
        ],
      },
      {
        titulo: 'La que se pide para escribir deprisa',
        parrafos: [
          'Con `cudaHostAllocWriteCombined` la memoria también sale fijada, pero la GPU puede verla en otra dirección, como le pasa a la [registrada](proceso/cpu/registrado).{manual §6.36.6, pág. 584}',
        ],
      },
      {
        titulo: 'Para recoger resultados',
        parrafos: [
          'La GPU puede [dejarlos aquí directamente](caso:la-vuelta), y la CPU los lee como si los hubiera escrito ella.',
        ],
      },
    ],
  },

  'proceso/gpu': {
    apartados: [
      {
        parrafos: [
          'Los chips que van en la tarjeta y los números que llevan a ellos. Con dos tarjetas habría dos tramos, y mirando un puntero se sabría también de cuál de las dos es.{guia §2.6.1}',
        ],
      },
      {
        titulo: 'El 19 y el 26 no son vecinos',
        parrafos: [
          'En la regla los separan siete números, pero en el ordenador hay un bus en medio, por el que pasan 13 GB/s, y a un lado y a otro, dos memorias que no se parecen. Un puntero dice dónde está algo, pero no cuánto cuesta llegar.',
        ],
      },
      {
        titulo: 'Una reserva sin nada detrás',
        parrafos: [
          'Linux tiene este tramo [en su lista](proceso/permisos) aunque ahí no haya RAM. Solo le sirve para no repartir esos números.',
        ],
      },
      {
        titulo: 'La CPU no puede entrar',
        parrafos: [
          'En un ordenador como este, CUDA no le abre camino, y si lo intenta [el programa se para](caso:la-cpu-la-usa). Lo que haya calculado un kernel se recoge [con una copia](caso:la-vuelta).',
        ],
      },
    ],
  },

  'proceso/gpu/cudamalloc': {
    apartados: [
      {
        parrafos: [
          'La variable está en la CPU, y lo que guarda es un número de la tarjeta. Para el compilador es un `int *` como los otros tres.',
        ],
      },
      {
        titulo: 'Lo que la CPU puede hacer con él',
        parrafos: [
          'Puede guardarlo, sumarle 4, compararlo con otro o dárselo a [un kernel](kernel). Lo único que le está prohibido es [ir a ver qué hay](caso:la-cpu-la-usa).',
        ],
      },
      {
        titulo: 'Un `if` que compila y se cae',
        parrafos: [
          'Pasa mucho al empezar. Se lanza un kernel, se quiere comprobar el resultado y se escribe `if (p[0] > 0)`, y como el tipo está bien, el compilador no dice nada y el programa se para al ejecutarlo. Hay que traer antes ese número con una copia, aunque sean cuatro bytes.',
        ],
      },
      {
        titulo: 'Lo que contesta CUDA',
        parrafos: [
          'Dice que [es de la GPU](caso:de-quien-es), de cuál de ellas, y que no hay ninguna dirección con la que la CPU lo pueda leer.{manual §6.36.7, págs. 584-585}',
        ],
      },
    ],
  },

  'proceso/pregunta': {
    apartados: [
      {
        parrafos: [
          'A `cudaPointerGetAttributes` se le da un puntero y dice de qué memoria es.{manual §6.36.3, pág. 583} No va a leer lo que hay allí, así que se le puede preguntar por cualquiera sin que se caiga nada.',
        ],
      },
      {
        titulo: 'Contesta de memoria',
        parrafos: [
          'NVIDIA no explica cómo lo guarda, pero algo se ve desde fuera, porque si en la 26 se han pedido 4 bytes, de los 4 siguientes dice que no son suyos, aunque el tramo de la tarjeta siga. Tiene que estar mirando lo que ha ido dando y registrando, [cada cosa con su principio y su final](caso:registrar).',
        ],
      },
      {
        titulo: 'Las cuatro respuestas',
        parrafos: [
          'Puede decir que es memoria de la GPU, memoria [fijada](proceso/cpu/fijado) de la CPU, memoria gestionada, que va de una a otra, o que no es suya. Antes de CUDA 11, lo último era un error.{manual §6.36.7, pág. 585}',
        ],
      },
      {
        titulo: 'Quién pregunta',
        parrafos: [
          'El programa casi nunca lo necesita, porque [cada copia](caso:al-reves) pregunta por su cuenta. Viene bien en una función que recibe un puntero y no sabe de dónde ha salido.',
        ],
      },
    ],
  },

  copia: {
    apartados: [
      {
        parrafos: [
          'A `cudaMemcpy` se le dice a dónde, de dónde y cuántos bytes. Los dos primeros son números, y en ellos no pone de qué memoria son.',
        ],
      },
      {
        titulo: 'Sube, baja o se queda',
        parrafos: [
          'Con `cudaMemcpyDefault` [pregunta por los dos](proceso/pregunta). Si el origen es de la CPU y el destino de la GPU, [sube](caso:de-quien-es), y si es al contrario, [baja](caso:la-vuelta). También puede tocarle ir de la RAM a la RAM, y entonces no usa el bus.',
        ],
      },
      {
        titulo: 'Por qué hay tanto código que lo dice',
        parrafos: [
          'Cuando [los números se repetían](caso:antes) no había otra manera, así que en cada copia se escribía `cudaMemcpyHostToDevice` o el contrario, y así sigue en muchos programas aunque el manual recomiende ya no decir nada.{manual pág. 472}',
        ],
      },
      {
        titulo: 'Decirlo al revés',
        parrafos: [
          'Uno espera un error, o que los datos vayan en el sentido que se ha escrito. En este portátil [no pasa ninguna de las dos cosas](caso:al-reves), porque CUDA hace caso a los números y la copia sale bien. Como el manual dice que el comportamiento no está definido, el mismo programa podría fallar con otro controlador, y nadie sabría que llevaba años mal escrito.',
        ],
      },
      {
        titulo: 'Con el tamaño no hay ayuda',
        parrafos: [
          'El sentido lo puede averiguar, pero los bytes son los que se le digan. Si se piden más de los que hay, copiará lo que venga detrás o se parará.',
        ],
      },
    ],
  },

  cpu: {
    apartados: [
      {
        parrafos: [
          'El programa guarda los cuatro números en sus variables, y hasta que la CPU usa uno no hay diferencia entre ellos.',
        ],
      },
      {
        titulo: 'Lo que hace al leer',
        parrafos: [
          'Busca la dirección en la tabla del proceso, que le dice en qué sitio de la RAM están los datos. Si no la encuentra o no tiene [permiso](proceso/permisos), se para y avisa a Linux. Con la 2, la 9 y la 19 siempre la encuentra.',
        ],
      },
      {
        titulo: 'Dos motivos para parar un programa',
        parrafos: [
          'Linux mira entonces en su lista. Si la dirección no es de ningún tramo, el motivo es `SEGV_MAPERR`, y si es de uno que no lo permite, `SEGV_ACCERR`. [Con la 26 sale el segundo](caso:la-cpu-la-usa), y es una buena pista, porque dice que ese número tiene dueño.',
        ],
      },
      {
        titulo: 'Cada una se devuelve a quien la dio',
        parrafos: [
          'La 2 se suelta con `free`, la 19 con `cudaFreeHost` y la 26 con `cudaFree`. Si se le da la 26 a `free`, el programa se para, porque `free` va a mirar unos bytes que él suele guardar justo delante de cada trozo. Al contrario es menos grave, y `cudaFree` devuelve un error si se le da la 2.',
        ],
      },
    ],
  },

  kernel: {
    apartados: [
      {
        parrafos: [
          'La CPU le pasa los punteros como le pasaría un entero, por copia. Al kernel le llega el número, y con él va a la memoria.',
        ],
      },
      {
        titulo: 'Con cuáles puede contar',
        parrafos: [
          'La [26](proceso/gpu/cudamalloc) le vale siempre, y es la única que [lee a toda velocidad](caso:desde-un-kernel). La [19](proceso/cpu/fijado) también le vale, pero por el bus. La [9](proceso/cpu/registrado) hay que pasársela con el número que dé `cudaHostGetDevicePointer`, y con la [2](proceso/cpu/malloc) hay que saber en qué ordenador se está.',
        ],
      },
      {
        titulo: 'Un puntero malo no tira el programa',
        parrafos: [
          'Le hemos dado una dirección que no existe, y aunque el lanzamiento ha dicho que todo iba bien, el error, `cudaErrorIllegalAddress`, ha salido al esperar a que el kernel acabara. Desde ahí todas las llamadas a CUDA devuelven lo mismo, y para volver a usar la GPU hay que cerrar el programa y abrirlo otra vez.{manual pág. 128}',
        ],
      },
      {
        titulo: 'La CPU se cae donde él no',
        parrafos: [
          'También pasa al revés, porque cada procesador traduce las direcciones con sus tablas. A un kernel no le afectan [las tres rayas](proceso/permisos), y en cambio puede no encontrar un número que la CPU lee sin problema.',
        ],
      },
    ],
  },
};
