import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const api = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-runtime-api-13-5', lugar });
const practicas = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar });
const HARRIS = { recurso: '17-2012-harris-optimize-data-transfers', lugar: '§Pinned Host Memory' };
const PCIE = { recurso: 'sigcomm-2018-neugebauer-understanding-pcie', lugar: '§3, pág. 330' };
const MOVER = {
  recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm',
  lugar: 'compact_unevictable_allowed',
};

const lamina: Lamina = {
  id: 'lam-camino-de-una-copia',
  titulo: 'De la memoria de la CPU a la de la GPU',
  pregunta: '¿Por qué una copia da un rodeo y otra no?',
  omite: [
    'Las cachés de la CPU, por las que pasa la parte que hace ella.',
    'Cuánto mide el búfer del controlador y en cuántos trozos lo reparte. NVIDIA no lo cuenta.',
    'Las colas por las que le llegan las órdenes a la GPU. Aquí la orden es un letrero que cruza.',
    'Cuánto es un cubo cambia de un caso a otro, desde un número hasta 32 MiB, y se dice en su primer paso.',
  ],
  fuentes: [HARRIS, api('pág. 3'), guia('§2.6.3'), practicas('§10.1.2'), PCIE, MOVER],
  piezas: [
    {
      id: 'cpu',
      padre: null,
      nombre: 'La memoria de la CPU',
      categoria: 'implementacion',
      queEs: 'La RAM del ordenador, partida en páginas. Aquí nacen los datos.',
      porQue: 'La GPU tiene la suya aparte, y lo que haya que calcular tiene que llegar hasta ella.',
      cita: guia('§2.6.3'),
    },
    {
      id: 'cpu/paginable',
      padre: 'cpu',
      nombre: 'Un búfer de malloc',
      ingles: 'pageable memory',
      categoria: 'implementacion',
      queEs: 'Memoria corriente. El sistema operativo puede cambiar de sitio sus páginas cuando le convenga.',
      porQue: 'Casi todo lo que usa un programa es así, y a la GPU no se le puede dar tal cual.',
      termino: 'memoria-paginable',
      cita: HARRIS,
    },
    {
      id: 'cpu/tabla',
      padre: 'cpu',
      nombre: 'La tabla de la CPU',
      ingles: 'page table',
      categoria: 'implementacion',
      queEs: 'Dice en qué marco de la RAM está cada página. Cuando una se mueve, el sistema la corrige.',
      porQue: 'La CPU pasa por ella en cada lectura, y por eso los programas no notan las mudanzas.',
      termino: 'tabla-de-paginas',
      cita: guia('§4.1.1.2, pág. 193'),
    },
    {
      id: 'cpu/procesador',
      padre: 'cpu',
      nombre: 'La CPU',
      categoria: 'implementacion',
      queEs: 'Copia a mano lo que sale de malloc, con el hilo del programa que ha pedido la copia.',
      porQue: 'Es la única que siempre sabe dónde está cada página.',
      cita: api('pág. 3'),
    },
    {
      id: 'cpu/intermedio',
      padre: 'cpu',
      nombre: 'El búfer intermedio',
      ingles: 'staging buffer',
      categoria: 'implementacion',
      queEs: 'Un trozo de memoria fijada que el controlador tiene para él.',
      porQue: 'La CPU deja aquí los datos, y de aquí los coge la GPU.',
      sinElla: 'No se podría copiar a la GPU desde memoria corriente.',
      cita: HARRIS,
    },
    {
      id: 'cpu/fijada',
      padre: 'cpu',
      nombre: 'Un búfer de cudaMallocHost',
      ingles: 'page-locked memory',
      categoria: 'implementacion',
      queEs: 'Memoria que el sistema operativo ha prometido no mover. Los clavos son esa promesa.',
      porQue: 'La GPU la lee directamente, y la CPU no toca los datos.',
      sinElla: 'Todas las copias darían el rodeo.',
      termino: 'memoria-fijada',
      cita: guia('§2.6.3'),
    },
    {
      id: 'orden',
      padre: null,
      nombre: 'La orden de copiar',
      categoria: 'implementacion',
      queEs: 'Lo que la CPU le manda a la GPU: de dónde, a dónde y cuántos bytes.',
      porQue: 'Con eso la GPU puede copiar sola, cuando le toque, y la CPU seguir con otra cosa.',
      sinElla: 'La CPU tendría que llevar los datos ella misma.',
      cita: api('pág. 3'),
    },
    {
      id: 'bus',
      padre: null,
      nombre: 'Ocho carriles de PCIe',
      categoria: 'observacion',
      queEs: 'El enlace entre la CPU y la GPU de este portátil, de cuarta generación.',
      porQue: 'Todo lo que va de una memoria a otra pasa por él, y es lo más estrecho del camino.',
      sinElla: 'No habría por dónde llevar los datos.',
      cifras: [
        {
          nombre: 'En cada sentido',
          valor: '13,4 GB/s',
          categoria: 'observacion',
          matiz: 'medidos con copias de 256 MiB',
        },
      ],
      termino: 'pcie',
      cita: PCIE,
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'La GPU',
      categoria: 'implementacion',
      queEs: 'La tarjeta que está al otro lado del bus, con su propia memoria.',
      porQue: 'Copia ella. La CPU solo le dice de dónde a dónde.',
      cita: practicas('§10.1.2'),
    },
    {
      id: 'gpu/tabla',
      padre: 'gpu',
      nombre: 'La tabla de la GPU',
      categoria: 'implementacion',
      queEs: 'Dice en qué marco de la RAM está cada página que la GPU puede leer por el bus.',
      porQue: 'La GPU no puede usar la de la CPU, y necesita saber de antemano dónde están los datos.',
      cita: guia('§4.1.1.2, pág. 193'),
    },
    {
      id: 'gpu/motor',
      padre: 'gpu',
      nombre: 'Un motor de copia',
      ingles: 'copy engine',
      categoria: 'implementacion',
      queEs: 'La parte de la GPU que solo mueve datos. Esta tiene dos.',
      porQue: 'Lee la RAM por el bus mientras los núcleos calculan otra cosa.',
      sinElla: 'Los kernels tendrían que parar para copiar.',
      termino: 'motor-de-copia',
      cita: practicas('§10.1.2, pág. 34'),
    },
    {
      id: 'gpu/memoria',
      padre: 'gpu',
      nombre: 'La memoria global',
      categoria: 'implementacion',
      queEs: 'Donde acaban los datos, listos para el kernel.',
      porQue: 'Desde aquí se leen a unos 250 GB/s, casi veinte veces más deprisa que por el bus.',
      termino: 'memoria-global',
      cita: guia('§2.3.3.1'),
    },
    {
      id: 'gpu/nucleos',
      padre: 'gpu',
      nombre: 'Los núcleos',
      categoria: 'implementacion',
      queEs: 'Lo que ejecuta los kernels.',
      porQue: 'Mientras copian los motores, siguen calculando. También pueden leer la RAM por su cuenta.',
      termino: 'nucleo-cuda',
      cita: guia('§2.6.3.1'),
    },
    {
      id: 'reloj',
      padre: null,
      nombre: 'Lo que va tardando',
      categoria: 'observacion',
      queEs: 'El tiempo que ha pasado desde que el programa pide la copia, medido en este portátil.',
      porQue: 'Los mismos bytes tardan 21 o 65 milisegundos según el camino que cojan.',
      cita: HARRIS,
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'cpu/tabla',
      hacia: 'cpu/paginable',
      explicacion: 'Dice en qué marco está ahora cada una de sus páginas.',
      cita: MOVER,
    },
    {
      tipo: 'traduce',
      desde: 'cpu/tabla',
      hacia: 'cpu/procesador',
      explicacion: 'Cada dirección que usa un programa pasa por ella.',
      cita: guia('§4.1.1.2, pág. 193'),
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/paginable',
      hacia: 'cpu/procesador',
      explicacion: 'Lo lee el hilo del programa que ha pedido la copia.',
      cita: api('pág. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/procesador',
      hacia: 'cpu/intermedio',
      explicacion: 'Deja ahí los datos para que los coja la GPU.',
      cita: HARRIS,
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/intermedio',
      hacia: 'bus',
      explicacion: 'Desde aquí ya puede leer la GPU.',
      cita: HARRIS,
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/fijada',
      hacia: 'bus',
      explicacion: 'Sin rodeo.',
      cita: HARRIS,
    },
    {
      tipo: 'controla',
      desde: 'orden',
      hacia: 'gpu/motor',
      explicacion: 'Le dice de dónde, a dónde y cuántos bytes.',
      cita: api('pág. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'bus',
      hacia: 'gpu/motor',
      explicacion: 'El motor es quien pide los datos.',
      cita: PCIE,
    },
    {
      tipo: 'describe',
      desde: 'gpu/tabla',
      hacia: 'cpu/fijada',
      explicacion: 'Sus marcos se apuntan una vez, al fijarla, y ya no cambian.',
      cita: api('pág. 445'),
    },
    {
      tipo: 'traduce',
      desde: 'gpu/tabla',
      hacia: 'gpu/motor',
      explicacion: 'Con ella sabe el motor a qué marcos de la RAM tiene que ir.',
      cita: guia('§4.1.1.2, pág. 193'),
    },
    {
      tipo: 'alimenta',
      desde: 'gpu/motor',
      hacia: 'gpu/memoria',
      explicacion: 'Los va escribiendo según llegan.',
      cita: practicas('§10.1.2, pág. 34'),
    },
    {
      tipo: 'alimenta',
      desde: 'gpu/memoria',
      hacia: 'gpu/nucleos',
      explicacion: 'De aquí lee un kernel casi todo lo que usa.',
      cita: guia('§2.3.3.1'),
    },
    {
      tipo: 'alimenta',
      desde: 'cpu/fijada',
      hacia: 'gpu/nucleos',
      explicacion: 'Un kernel la puede leer por el bus, sin copiarla antes.',
      cita: guia('§2.6.3.1'),
    },
    {
      tipo: 'describe',
      desde: 'reloj',
      hacia: 'orden',
      explicacion: 'Cuenta lo que pasa desde que el programa la da hasta que se ha cumplido.',
      cita: { recurso: HARRIS.recurso, lugar: '§Measuring Data Transfer Times' },
    },
  ],
  recorridos: [
    {
      id: 'con-rodeo',
      titulo: 'Desde malloc, con un rodeo',
      pasos: [
        {
          pieza: 'cpu/paginable',
          texto:
            'Cada cubo son 32 MiB, y entre los ocho, 256. Están en memoria de `malloc`, desperdigados por la RAM, y el programa pide que se copien a la GPU.',
        },
        {
          pieza: 'cpu/procesador',
          texto:
            'La CPU los va leyendo y los escribe en el búfer del controlador. Tarda 44 milisegundos, y mientras tanto el hilo que ha pedido la copia no puede hacer otra cosa.',
        },
        {
          pieza: 'bus',
          texto: 'Ese búfer sí lo puede leer la GPU, porque está fijado. Los datos empiezan a cruzar el bus.',
        },
        {
          pieza: 'gpu/motor',
          texto:
            'Al otro lado los recibe un motor de copia, que los va dejando en la memoria de la tarjeta. A los 55 ha pasado la mitad.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'A los 65 están todos, y dos de cada tres milisegundos se han ido en la CPU. Aquí ha ido una mitad detrás de la otra. A `cudaMemcpy` le salen 42, y lo más probable es que las solape.',
        },
      ],
    },
    {
      id: 'sin-rodeo',
      titulo: 'Desde memoria fijada, derecho',
      pasos: [
        {
          pieza: 'cpu/fijada',
          texto:
            'Los mismos 256 MiB, ahora en memoria de `cudaMallocHost`. El sistema operativo ha prometido que no los va a mover de donde están.',
        },
        {
          pieza: 'orden',
          texto:
            'La CPU le manda a la GPU una orden que dice de dónde, a dónde y cuántos bytes. A los 24 microsegundos ya está con otra cosa.',
        },
        {
          pieza: 'gpu/motor',
          texto:
            'El motor va leyendo la RAM a su paso. A los 10 milisegundos ha pasado la mitad, y la CPU no ha tocado ni un dato.',
        },
        {
          pieza: 'gpu/memoria',
          texto: 'A los 21 han llegado todos, en la mitad de lo que tarda `cudaMemcpy` desde `malloc`.',
        },
      ],
    },
    {
      id: 'se-muda',
      titulo: 'Una página se muda a mitad de copia',
      pasos: [
        {
          pieza: 'cpu/paginable',
          texto:
            'Supón que la GPU leyera directamente de aquí, sin rodeo. Ahora cada cubo es una página de 4 KiB, y la G está en el marco 10.',
        },
        {
          pieza: 'gpu/tabla',
          texto:
            'Para que las encuentre hay que apuntarle antes en qué marco está cada una. En su tabla pone lo mismo que en la de la CPU.',
        },
        {
          pieza: 'gpu/motor',
          texto: 'Empieza a leer, y las cuatro primeras llegan bien.',
        },
        {
          pieza: 'cpu/tabla',
          texto:
            'A media copia, el sistema operativo quiere juntar sitio libre y se lleva la G al marco 14. Copia sus 4096 bytes y corrige la tabla de la CPU.',
        },
        {
          pieza: 'cpu/paginable',
          texto: 'El marco 10 se lo queda otro programa, que empieza a escribir en él.',
        },
        {
          pieza: 'bus',
          texto:
            'A la GPU no la ha avisado nadie. En su tabla la G sigue en el 10, así que lee ese marco, con lo que haya dentro.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Han llegado siete páginas nuestras y una de otro, y no ha saltado ningún error. Por esto el controlador da el rodeo.',
        },
      ],
    },
    {
      id: 'clavar',
      titulo: 'Clavar las páginas donde están',
      pasos: [
        {
          pieza: 'cpu/paginable',
          texto:
            'Con `cudaHostRegister`, el sistema promete no mover unas páginas que ya existían. Va de una en una, y a la mitad de los 256 MiB lleva 46 milisegundos.',
        },
        {
          pieza: 'gpu/tabla',
          texto: 'De cada una se apunta además el marco en la tabla de la GPU. A los 92 están todas.',
        },
        {
          pieza: 'bus',
          texto:
            'Ahora la GPU las puede leer aunque anden desperdigadas, porque lo que tiene apuntado no se va a quedar viejo.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Con el viaje son 112 milisegundos, y con el rodeo habrían sido 42. Para una sola copia no compensa. Si se van a hacer cinco desde el mismo búfer, sí.',
        },
      ],
    },
    {
      id: 'por-turnos',
      titulo: 'El rodeo, por turnos',
      pasos: [
        {
          pieza: 'cpu/intermedio',
          texto:
            'Supón que en el búfer del controlador solo cupiera la mitad. La CPU copia cuatro cubos en 22 milisegundos, y la GPU no tiene nada que hacer.',
        },
        {
          pieza: 'gpu/motor',
          texto:
            'Ahora se los lleva la GPU, que tarda 10 y medio. La que espera es la CPU, porque no puede escribir donde están leyendo.',
        },
        {
          pieza: 'cpu/procesador',
          texto: 'Con el búfer libre van los otros cuatro, y son otros 22.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Y otros 10 y medio para cruzar. Suman 65, lo mismo que de una vez, porque siempre ha habido una de las dos parada.',
        },
      ],
    },
    {
      id: 'a-la-vez',
      titulo: 'Una llena mientras la otra vacía',
      pasos: [
        {
          pieza: 'cpu/intermedio',
          texto: 'Ahora el búfer tiene dos mitades. La CPU llena la primera en 22 milisegundos.',
        },
        {
          pieza: 'bus',
          texto: 'Mientras la GPU se lleva esa, la CPU ya está llenando la segunda.',
        },
        {
          pieza: 'cpu/procesador',
          texto: 'La GPU ha acabado antes y la está esperando. A los 44 la segunda mitad está llena.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Falta que cruce, y son 55 en vez de 65. Con trozos de 1 MiB lo único que no se solapa es el último, y entonces se tarda lo que tarda la CPU. Hemos medido 44.',
        },
      ],
    },
    {
      id: 'juntar',
      titulo: 'Ocho copias pequeñas, o una sola',
      pasos: [
        {
          pieza: 'cpu/paginable',
          texto:
            'Cada cubo es ahora un trozo de 4 KiB que el programa pidió por su cuenta. Hay ocho, cada uno en un sitio de la RAM, y los ocho hacen falta en la tarjeta.',
        },
        {
          pieza: 'orden',
          texto:
            'Lo más corto de escribir es una copia por trozo. La del A tarda 8,3 microsegundos, y en cruzar el bus solo se le van 0,3.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Los otros siete cuestan lo mismo, porque cada uno lleva su orden. Son 67 microsegundos, y en 64 de ellos por el bus no ha pasado ningún dato.',
        },
        {
          pieza: 'cpu/procesador',
          texto:
            'Volvamos a empezar. Antes de pedir nada, la CPU recoge los ocho y los deja seguidos en un búfer fijado. Le lleva 6 microsegundos.',
        },
        {
          pieza: 'orden',
          texto:
            'Ahora basta con una orden. Darla cuesta lo mismo que cualquiera de las de antes, y esta manda copiar los 32 KiB.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'A los 17 han llegado todos, en la cuarta parte del tiempo. Y cuantos más sean, más se gana. Con 1024 trozos se tarda casi ocho veces menos.',
        },
      ],
    },
    {
      id: 'un-dos-fijada',
      titulo: 'Cambiar un 1 con la copia ya pedida',
      pasos: [
        {
          pieza: 'cpu/fijada',
          texto:
            'En el búfer hay ocho unos, y la GPU está con un kernel que dura 20 milisegundos. Cada cubo es ahora un número.',
        },
        {
          pieza: 'orden',
          texto:
            'El programa pide la copia. La orden se pone detrás del kernel, y lleva la dirección del búfer, pero no lo que hay en él.',
        },
        {
          pieza: 'cpu/procesador',
          texto: 'La llamada ya ha vuelto, así que el programa sigue y escribe un 2 encima de cada uno.',
        },
        {
          pieza: 'gpu/motor',
          texto: 'El kernel acaba, y el motor va a esa dirección y se lleva lo que encuentra.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'A la GPU le han llegado los doses. El búfer no se puede volver a usar hasta saber que la copia ha terminado.',
        },
      ],
    },
    {
      id: 'un-dos-malloc',
      titulo: 'El mismo cambio, desde malloc',
      pasos: [
        {
          pieza: 'cpu/paginable',
          texto: 'Los unos están ahora en memoria de `malloc`, y la GPU vuelve a estar ocupada.',
        },
        {
          pieza: 'cpu/intermedio',
          texto:
            'Al pedir la copia, el controlador se guarda los datos en su búfer, y hasta entonces no deja seguir al programa.',
        },
        {
          pieza: 'cpu/procesador',
          texto:
            'El programa escribe los doses en su búfer. En el del controlador siguen los unos, que no los ha tocado nadie.',
        },
        {
          pieza: 'gpu/motor',
          texto: 'Cuando acaba el kernel, el motor lee el del controlador.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'Llegan los unos. Un programa que escriba así puede ir bien mucho tiempo, y fallar el día que alguien cambie `malloc` por `cudaMallocHost`.',
        },
      ],
    },
    {
      id: 'traer',
      titulo: 'Traer 4 KiB a memoria de malloc',
      pasos: [
        {
          pieza: 'orden',
          texto:
            'Ahora se va al revés. El programa pide 4 KiB de resultados con `cudaMemcpyAsync`, y la GPU todavía los está calculando.',
        },
        {
          pieza: 'gpu/memoria',
          texto: 'A los 20 milisegundos acaba el kernel, y los resultados ya existen.',
        },
        {
          pieza: 'cpu/intermedio',
          texto:
            'Un motor los lleva a la RAM, pero tampoco puede escribir en memoria de `malloc`, así que los deja en el búfer del controlador.',
        },
        {
          pieza: 'cpu/procesador',
          texto:
            'Falta llevarlos al nuestro, y eso lo hace el hilo que llamó. No ha podido irse en todo este tiempo, aunque la función acabe en `Async`.',
        },
      ],
    },
    {
      id: 'ida-y-vuelta',
      titulo: 'Subir, bajar y calcular a la vez',
      pasos: [
        {
          pieza: 'gpu/motor',
          texto: 'Un motor empieza a subir cuatro cubos, 128 MiB. Él solo tardaría 10 milisegundos.',
        },
        {
          pieza: 'bus',
          texto:
            'El otro baja mientras tanto lo que ha dejado el kernel anterior. Cada carril tiene unos cables para ir y otros para volver, así que los datos no se estorban.',
        },
        {
          pieza: 'gpu/nucleos',
          texto:
            'Los núcleos no están copiando nada, y pueden ir calculando con lo que ya había en la tarjeta.',
        },
        {
          pieza: 'reloj',
          texto:
            'A los 12,3 milisegundos han acabado las tres cosas. Una detrás de otra serían 10, 10,2 y 8, que son 28.',
        },
      ],
    },
    {
      id: 'cuatro-bytes',
      titulo: 'Traer un solo número',
      pasos: [
        {
          pieza: 'orden',
          texto:
            'Un solo número tiene que ir de la tarjeta a la RAM. En dar la orden se van 4,7 microsegundos, y todavía no se ha movido nada.',
        },
        {
          pieza: 'cpu/fijada',
          texto: 'A los 6,4 aparece en el búfer. Han sido 1,7 para ir hasta la memoria, cogerlo y traerlo.',
        },
        {
          pieza: 'cpu/procesador',
          texto: 'La CPU no se entera hasta los 8, que es cuando le llega que la copia ha terminado.',
        },
        {
          pieza: 'reloj',
          texto:
            'Con 1 MiB, la orden y el aviso cuestan lo mismo. Lo que crece es lo de en medio, que pasa de 1,7 a 80 microsegundos, y ahora sí se va casi todo en llevar datos.',
        },
      ],
    },
    {
      id: 'sin-copia',
      titulo: 'Un kernel que lee la RAM',
      pasos: [
        {
          pieza: 'gpu/nucleos',
          texto:
            'Un hilo del kernel lee una dirección que está en la RAM. Nadie ha pedido una copia. Esta vez cada cubo es un sector de 32 bytes.',
        },
        {
          pieza: 'bus',
          texto: 'El sector que la contiene cruza el bus él solo, sin que intervenga ningún motor.',
        },
        {
          pieza: 'gpu/nucleos',
          texto:
            'El hilo lo tiene a los 1,4 microsegundos. De la memoria de la tarjeta le habría llegado en 0,3.',
        },
        {
          pieza: 'gpu/memoria',
          texto:
            'En la tarjeta no se ha guardado nada. Si vuelve a hacer falta, el sector tiene que cruzar otra vez, y serán otros 1,4.',
        },
      ],
    },
  ],
};

export default lamina;
