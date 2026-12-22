import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol3a', lugar });

const lamina: Lamina = {
  id: 'lam-tlb-junto-a-la-mmu',
  titulo: 'La TLB y lo que hay detrás de ella',
  pregunta:
    '¿Por dónde pasa una dirección hasta llegar al dato, y en qué punto deja de hacer falta mirar las tablas?',
  omite: [
    'Las cantidades son las de Zen 4. En otro procesador cambian los números y puede cambiar el reparto entre niveles.',
    'La dirección, la entrada y las tablas son de papel porque no son objetos: son números guardados en circuitos. Los circuitos van en silicio y su forma no está a escala, porque AMD no publica el plano.',
    'En la entrada abierta, el número de página, el identificador y el marco miden según sus bits: 36, 12 y los 40 que como mucho admite la arquitectura. Los permisos y el bit global están agrandados para poder cogerlos.',
    'No dibuja que la L1 empieza a buscar el dato a la vez que se traduce la dirección. Se cuenta con las cachés.',
    'La TLB de segundo nivel guarda también entradas de los niveles de en medio de las tablas. En el dibujo están todas juntas.',
  ],
  fuentes: [guia('§2.7, p. 20'), intel('§5.10')],
  piezas: [
    {
      id: 'direccion',
      padre: null,
      nombre: 'Dirección virtual',
      ingles: 'virtual address',
      categoria: 'implementacion',
      queEs: 'El número que lleva la instrucción. El programa no conoce otro.',
      porQue:
        'Cada proceso tiene sus propias direcciones, y por eso este número no sirve para ir a la memoria hasta que alguien lo traduce.',
      sinElla: 'No hay nada que traducir ni nada que leer.',
      termino: 'direccion-virtual',
      capitulo: 'memoria-virtual',
    },
    {
      id: 'direccion/pagina',
      padre: 'direccion',
      nombre: 'Número de página',
      ingles: 'virtual page number',
      categoria: 'implementacion',
      queEs: 'Los 36 bits de arriba de los 48 que se usan. Dicen en qué página está el dato.',
      porQue:
        'Es lo único que hay que traducir. Dos direcciones con el mismo número de página comparten la respuesta, y en eso se apoya la TLB.',
      sinElla: 'La TLB no tendría con qué comparar.',
      cifras: [
        {
          nombre: 'Bits',
          valor: '36, del 47 al 12',
          categoria: 'implementacion',
          matiz: 'con cuatro niveles y páginas de 4 KiB',
          cita: intel('§5.5.4'),
        },
      ],
      termino: 'pagina',
    },
    {
      id: 'direccion/desplazamiento',
      padre: 'direccion',
      nombre: 'Desplazamiento',
      ingles: 'offset',
      categoria: 'implementacion',
      queEs: 'Los 12 bits de abajo. Dicen en qué byte de la página está el dato, del 0 al 4095.',
      porQue:
        'Una página y su marco miden lo mismo, así que la posición dentro de una vale para el otro. Estos bits rodean la TLB y llegan al final sin tocar.',
      cifras: [{ nombre: 'Bits', valor: '12, del 11 al 0', categoria: 'implementacion' }],
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'Un núcleo del procesador',
      ingles: 'core',
      categoria: 'implementacion',
      queEs:
        'Lo que ejecuta las instrucciones de un hilo. Un procesador tiene varios, y cada uno lleva su propia TLB.',
      porQue:
        'Que las TLB sean de cada núcleo es lo que permite que contesten deprisa, y también lo que obliga a avisar a los demás cuando cambia una tabla.',
      termino: 'nucleo-de-procesador',
    },
    {
      id: 'nucleo/tlb-1',
      padre: 'nucleo',
      nombre: 'TLB de datos, primer nivel',
      ingles: 'L1 DTLB',
      categoria: 'implementacion',
      queEs:
        '72 traducciones, las últimas que se han usado. Se comparan todas a la vez con el número de página.',
      porQue:
        'La respuesta hace falta en cada lectura y antes de dar por bueno lo que sale de la L1. Para eso tiene que ser muy pequeña y estar muy cerca.',
      sinElla:
        'Cada lectura tendría que preguntar a la de segundo nivel, y en esta máquina costaría unos 2 ns más.',
      detalle: [
        'Cualquier página puede estar en cualquiera de las 72 entradas. Hace falta un comparador en cada una, y ese es el precio de que no haya fallos de conflicto.',
        'Una entrada puede ser de una página de 4 KiB, de 2 MiB o de 1 GiB. Si cuatro páginas de 4 KiB seguidas están en marcos también seguidos, a veces caben en una sola entrada.',
      ],
      cifras: [
        { nombre: 'Entradas', valor: '72', categoria: 'implementacion', cita: guia('§2.7.1, p. 20') },
        {
          nombre: 'Alcance',
          valor: '288 KiB',
          categoria: 'implementacion',
          matiz: 'con páginas de 4 KiB',
        },
      ],
      termino: 'tlb',
      capitulo: 'tlb',
      cita: guia('§2.7.1, p. 20'),
    },
    {
      id: 'nucleo/tlb-1/entrada',
      padre: 'nucleo/tlb-1',
      nombre: 'Una entrada',
      ingles: 'TLB entry',
      categoria: 'implementacion',
      queEs: 'Una traducción ya hecha: de qué página es, en qué marco está y qué se puede hacer con ella.',
      porQue:
        'Repetir cuatro lecturas para llegar siempre a la misma respuesta es tirar el tiempo. Aquí queda apuntada.',
      sinElla: 'Una TLB sin entradas falla siempre, y cada lectura recorre las tablas.',
      familia: { cuantas: 72, seDistinguenPor: 'la página que tienen apuntada en ese momento' },
      termino: 'tlb',
      cita: intel('§5.10.2.2'),
    },
    {
      id: 'nucleo/tlb-1/entrada/etiqueta',
      padre: 'nucleo/tlb-1/entrada',
      nombre: 'Etiqueta',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'El número de página del que es esta traducción.',
      porQue: 'Como una página puede estar en cualquier entrada, hay que apuntar cuál es para reconocerla.',
      sinElla: 'La entrada diría un marco y no diría de quién.',
      cita: intel('§5.10.2.1'),
    },
    {
      id: 'nucleo/tlb-1/entrada/espacio',
      padre: 'nucleo/tlb-1/entrada',
      nombre: 'Identificador del espacio',
      ingles: 'PCID, ASID',
      categoria: 'implementacion',
      queEs: 'De qué proceso es la traducción, con un número corto que reparte el sistema operativo.',
      porQue:
        'Dos procesos usan los mismos números de página para cosas distintas. Con el identificador, sus entradas pueden estar juntas sin confundirse.',
      sinElla:
        'Hay que vaciar la TLB cada vez que se cambia de proceso. Es lo que ocurre en la máquina del libro, que no lo tiene.',
      cifras: [
        {
          nombre: 'Bits del PCID',
          valor: '12',
          categoria: 'implementacion',
          matiz: 'en Intel',
          cita: intel('§5.10.1'),
        },
      ],
      cita: intel('§5.10.1'),
    },
    {
      id: 'nucleo/tlb-1/entrada/marco',
      padre: 'nucleo/tlb-1/entrada',
      nombre: 'Marco',
      ingles: 'page frame',
      categoria: 'implementacion',
      queEs: 'En qué trozo de la memoria física está la página. Es la respuesta que se buscaba.',
      porQue: 'Con él y el desplazamiento ya se tiene la dirección física.',
      sinElla: 'Se sabría que la página está y no dónde.',
      termino: 'marco-de-pagina',
      cita: intel('§5.10.2.2'),
    },
    {
      id: 'nucleo/tlb-1/entrada/permisos',
      padre: 'nucleo/tlb-1/entrada',
      nombre: 'Permisos',
      ingles: 'access rights',
      categoria: 'implementacion',
      queEs:
        'Si se puede escribir, ejecutar o usar en modo usuario, después de juntar lo que dicen los cuatro niveles.',
      porQue:
        'Cada acceso hay que comprobarlo, también cuando la traducción ya se tiene. Con los permisos aquí no hace falta volver a la tabla.',
      sinElla: 'O se recorren las tablas para comprobar cada acceso, o se deja de comprobar.',
      detalle: [
        'Es una copia, y si el sistema operativo quita un permiso en la tabla, aquí sigue estando hasta que alguien la invalida.',
      ],
      cita: intel('§5.10.2.2'),
    },
    {
      id: 'nucleo/tlb-1/entrada/global',
      padre: 'nucleo/tlb-1/entrada',
      nombre: 'Página global',
      ingles: 'global page',
      categoria: 'implementacion',
      queEs: 'Un bit que dice que la traducción vale para todos los procesos.',
      porQue:
        'El núcleo del sistema operativo está en el mismo sitio en todas las tablas. Con este bit, sus traducciones sobreviven a un cambio de proceso.',
      cita: intel('§5.10.2.4'),
    },
    {
      id: 'nucleo/tlb-2',
      padre: 'nucleo',
      nombre: 'TLB de datos, segundo nivel',
      ingles: 'L2 DTLB',
      categoria: 'implementacion',
      queEs: '3072 traducciones, más lentas de consultar que las 72 de delante.',
      porQue:
        'Un programa corriente usa bastante más de 288 KiB. Sin otra TLB mayor detrás, casi todos los fallos de la primera acabarían recorriendo las tablas.',
      sinElla: 'Cada página que no esté entre las 72 obliga a recorrer las tablas.',
      detalle: [
        'Tiene 24 vías, así que una página puede estar en 24 sitios y no en cualquiera.',
        'Guarda también entradas del penúltimo nivel de las tablas. Con una de esas, el recorrido se salta tres lecturas.',
      ],
      cifras: [
        { nombre: 'Entradas', valor: '3072', categoria: 'implementacion', cita: guia('§2.7.2, p. 20') },
        { nombre: 'Vías', valor: '24', categoria: 'implementacion', cita: guia('§2.7.2, p. 20') },
        { nombre: 'Alcance', valor: '12 MiB', categoria: 'implementacion', matiz: 'con páginas de 4 KiB' },
      ],
      termino: 'tlb',
      cita: guia('§2.7.2, p. 20'),
    },
    {
      id: 'nucleo/recorredor',
      padre: 'nucleo',
      nombre: 'Circuito que recorre las tablas',
      ingles: 'hardware page table walker',
      categoria: 'implementacion',
      queEs:
        'Lee las tablas nivel a nivel cuando la traducción no está en ninguna TLB, y apunta lo que encuentra.',
      porQue:
        'Si lo hiciera el sistema operativo, habría que entrar en modo núcleo en cada fallo de TLB. En MIPS se hacía así.',
      sinElla: 'La TLB no se puede rellenar sola, y cada fallo tiene que atenderlo el sistema operativo.',
      detalle: ['Hay seis, así que puede haber seis fallos resolviéndose a la vez.'],
      cifras: [{ nombre: 'Cuántos', valor: '6', categoria: 'implementacion', cita: guia('§2.7.3, p. 20') }],
      termino: 'recorrido-de-tablas',
      capitulo: 'traducir-direcciones',
      cita: guia('§2.7.3, p. 20'),
    },
    {
      id: 'nucleo/cache-de-niveles',
      padre: 'nucleo',
      nombre: 'Caché de los niveles de arriba',
      ingles: 'page directory cache',
      categoria: 'implementacion',
      queEs:
        '64 entradas de los niveles más altos de las tablas, los que casi nunca cambian de una dirección a otra.',
      porQue:
        'Las páginas vecinas comparten casi todo el camino. Guardar los primeros pasos ahorra lecturas a todas.',
      sinElla: 'Un recorrido puede volver a costar las cuatro lecturas.',
      cifras: [{ nombre: 'Entradas', valor: '64', categoria: 'implementacion', cita: guia('§2.7.3, p. 20') }],
      cita: guia('§2.7.3, p. 20'),
    },
    {
      id: 'nucleo/cr3',
      padre: 'nucleo',
      nombre: 'Registro CR3',
      ingles: 'control register 3',
      categoria: 'implementacion',
      queEs: 'Dice en qué marco está la tabla de primer nivel del proceso que tiene el turno.',
      porQue: 'Un recorrido tiene que empezar en alguna parte, y esa parte es distinta para cada proceso.',
      sinElla: 'El recorrido no sabe por dónde empezar.',
      detalle: [
        'Escribir en él cambia de espacio de direcciones. Si no se usan identificadores, además borra de la TLB todo lo que no sea global.',
      ],
      cita: intel('§5.10.4.1'),
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'La memoria',
      ingles: 'memory',
      categoria: 'implementacion',
      queEs:
        'Las cachés de datos y la RAM. Reciben direcciones físicas y no distinguen una tabla de un dato.',
      porQue: 'Aquí está todo lo que se busca, y también las instrucciones para encontrarlo.',
    },
    {
      id: 'memoria/tablas',
      padre: 'memoria',
      nombre: 'Tablas de páginas',
      ingles: 'page tables',
      categoria: 'implementacion',
      queEs:
        'Un árbol de cuatro niveles que escribe el sistema operativo. Tiene las traducciones de todas las páginas del proceso.',
      porQue:
        'La TLB guarda unas pocas traducciones. La lista completa tiene que estar en algún sitio donde quepa.',
      sinElla: 'Lo que no esté en la TLB no se puede traducir.',
      termino: 'tabla-de-paginas',
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'memoria/marco',
      padre: 'memoria',
      nombre: 'El marco con el dato',
      ingles: 'page frame',
      categoria: 'implementacion',
      queEs: 'Los 4096 bytes de la memoria física donde está la página que se busca.',
      porQue: 'Es el final del camino. Todo lo demás existe para llegar aquí.',
      sinElla:
        'Si la página no tiene marco, el procesador provoca un fallo de página y decide el sistema operativo.',
      termino: 'marco-de-pagina',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'direccion/pagina',
      hacia: 'nucleo/tlb-1',
      explicacion: 'El número de página se compara con las 72 etiquetas a la vez.',
      cita: guia('§2.7.1, p. 20'),
    },
    {
      tipo: 'alimenta',
      desde: 'direccion/desplazamiento',
      hacia: 'memoria/marco',
      explicacion: 'Los 12 bits de abajo pasan sin traducir y eligen el byte dentro del marco.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/tlb-1',
      hacia: 'nucleo/tlb-1/entrada',
      explicacion: 'Una TLB es sus entradas. El resto son los cables para compararlas.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/tlb-1/entrada',
      hacia: 'nucleo/tlb-1/entrada/etiqueta',
      explicacion: 'Sin saber de qué página es, la traducción no se puede usar.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/tlb-1/entrada',
      hacia: 'nucleo/tlb-1/entrada/marco',
      explicacion: 'El marco es lo que se venía a buscar.',
    },
    {
      tipo: 'protege',
      desde: 'nucleo/tlb-1/entrada/permisos',
      hacia: 'memoria/marco',
      explicacion:
        'Se comprueban en cada acceso, y si no alcanzan no sale ninguna dirección hacia la memoria.',
    },
    {
      tipo: 'apunta',
      desde: 'nucleo/tlb-1/entrada/marco',
      hacia: 'memoria/marco',
      explicacion: 'El número de marco dice en qué sitio de la memoria física está la página.',
    },
    {
      tipo: 'describe',
      desde: 'nucleo/tlb-1/entrada/espacio',
      hacia: 'nucleo/tlb-1/entrada/etiqueta',
      explicacion: 'Dice de qué proceso es ese número de página. Una entrada sirve si coinciden los dos.',
      cita: intel('§5.10.1'),
    },
    {
      tipo: 'protege',
      desde: 'nucleo/tlb-1/entrada/global',
      hacia: 'nucleo/tlb-1/entrada',
      explicacion: 'Con el bit puesto, escribir en CR3 no borra la entrada.',
      cita: intel('§5.10.4.1'),
    },
    {
      tipo: 'copia',
      desde: 'nucleo/tlb-1/entrada',
      hacia: 'memoria/tablas',
      explicacion:
        'Repite lo que decían las tablas la última vez que se miraron. Si cambian después, la copia se queda vieja hasta que el sistema operativo la invalida.',
      cita: intel('§5.10.4'),
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/tlb-2',
      hacia: 'nucleo/tlb-1',
      explicacion:
        'Si la página no está entre las 72, se busca entre las 3072. Si está, su traducción sube al primer nivel.',
      cita: guia('§2.7.2, p. 20'),
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/recorredor',
      hacia: 'nucleo/tlb-2',
      explicacion: 'Lo que se encuentra en las tablas queda apuntado para la próxima vez.',
      cita: guia('§2.7, p. 20'),
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/recorredor',
      hacia: 'nucleo/cr3',
      explicacion: 'De aquí sale la dirección de la primera tabla.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/recorredor',
      hacia: 'memoria/tablas',
      explicacion: 'Lee una entrada de cada nivel, y con cada una sabe dónde está la siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo/cache-de-niveles',
      hacia: 'nucleo/recorredor',
      explicacion: 'Le da hechos los primeros pasos, y el recorrido empieza más abajo.',
      cita: guia('§2.7.3, p. 20'),
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/marco',
      hacia: 'nucleo',
      explicacion: 'El dato vuelve al núcleo, que lo estaba esperando.',
    },
  ],
  recorridos: [
    {
      id: 'acierto',
      titulo: 'La página ya se había usado',
      pasos: [
        { pieza: 'direccion', texto: 'La instrucción quiere leer un byte y solo sabe su dirección virtual.' },
        {
          pieza: 'direccion/pagina',
          texto: 'Se aparta el desplazamiento. El número de página es lo que hay que traducir.',
        },
        { pieza: 'nucleo/tlb-1', texto: 'Se compara con las 72 etiquetas a la vez, y una coincide.' },
        {
          pieza: 'nucleo/tlb-1/entrada/permisos',
          texto: 'La entrada dice que se puede leer. Si no, el acceso acabaría aquí.',
        },
        { pieza: 'nucleo/tlb-1/entrada/marco', texto: 'Este es el marco. Las tablas no se han tocado.' },
        {
          pieza: 'memoria/marco',
          texto: 'Con el marco y el desplazamiento se llega al byte. Una sola lectura.',
        },
      ],
    },
    {
      id: 'fallo',
      titulo: 'La página se usa por primera vez',
      pasos: [
        {
          pieza: 'direccion/pagina',
          texto: 'El mismo principio, con una página que nadie ha usado hace poco.',
        },
        { pieza: 'nucleo/tlb-1', texto: 'Ninguna de las 72 etiquetas coincide.' },
        { pieza: 'nucleo/tlb-2', texto: 'Tampoco está entre las 3072 de detrás.' },
        { pieza: 'nucleo/cr3', texto: 'Hay que ir a las tablas, y este registro dice dónde empiezan.' },
        {
          pieza: 'nucleo/cache-de-niveles',
          texto: 'Los primeros niveles suelen estar guardados aquí. Con suerte, queda una lectura por hacer.',
        },
        { pieza: 'memoria/tablas', texto: 'La entrada del último nivel dice el marco y los permisos.' },
        {
          pieza: 'nucleo/tlb-1/entrada',
          texto:
            'La traducción se apunta, y si no hay sitio se pierde otra. La próxima lectura de esta página será como la del otro recorrido.',
        },
        { pieza: 'memoria/marco', texto: 'Y por fin el dato.' },
      ],
    },
  ],
};

export default lamina;
