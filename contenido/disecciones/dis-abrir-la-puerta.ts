import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const DIAPOSITIVA = {
  recurso: '16_gui_2023_van_steen_tanenbaum_distributed_systems_4ed_slides',
  lugar: 'slides.04.pdf, diapositiva 21',
};

const texto = `struct sockaddr_in aqui = {
    .sin_family = AF_INET,
    .sin_port = htons(7777),
    .sin_addr.s_addr =
        htonl(INADDR_LOOPBACK),
};
int puerta =
    socket(AF_INET, SOCK_STREAM, 0);
bind(puerta,
     (struct sockaddr *)&aqui,
     sizeof aqui);
listen(puerta, 16);
`;

const diseccion: Diseccion = {
  id: 'dis-abrir-la-puerta',
  titulo: 'Abrir una puerta en el puerto 7777',
  pregunta: '¿Qué le dice al núcleo cada parte de las líneas con las que un servidor empieza a escuchar?',
  gramatica: 'c',
  texto,
  seLee:
    'Prepara unas señas de internet, con el puerto 7777 de esta misma máquina. Crea un socket para conexiones, ponle esas señas y ábrelo, con sitio para que esperen dieciséis.',
  tramos: {
    direccion: [{ linea: 1, columna: 1, lineaFinal: 6, columnaFinal: 3 }],
    'direccion/familia': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 26 }],
    'direccion/puerto': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 28 }],
    'direccion/puerto/vuelta': [{ linea: 3, columna: 17, lineaFinal: 3, columnaFinal: 22 }],
    'direccion/maquina': [{ linea: 4, columna: 5, lineaFinal: 5, columnaFinal: 31 }],
    crear: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 36 }],
    'crear/familia': [{ linea: 8, columna: 12, lineaFinal: 8, columnaFinal: 19 }],
    'crear/clase': [{ linea: 8, columna: 21, lineaFinal: 8, columnaFinal: 32 }],
    'crear/protocolo': [{ linea: 8, columna: 34, lineaFinal: 8, columnaFinal: 35 }],
    puerta: [
      { linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 11 },
      { linea: 9, columna: 6, lineaFinal: 9, columnaFinal: 12 },
      { linea: 12, columna: 8, lineaFinal: 12, columnaFinal: 14 },
    ],
    atar: [{ linea: 9, columna: 1, lineaFinal: 11, columnaFinal: 18 }],
    'atar/conversion': [{ linea: 10, columna: 6, lineaFinal: 10, columnaFinal: 30 }],
    'atar/tamano': [{ linea: 11, columna: 6, lineaFinal: 11, columnaFinal: 17 }],
    escuchar: [{ linea: 12, columna: 1, lineaFinal: 12, columnaFinal: 19 }],
    'escuchar/cuantas': [{ linea: 12, columna: 16, lineaFinal: 12, columnaFinal: 18 }],
  },
  piezas: [
    {
      id: 'direccion',
      padre: null,
      nombre: 'La dirección',
      categoria: 'implementacion',
      queEs: 'La ficha que dice en qué máquina y en qué puerto se va a escuchar.',
      porQue:
        'Un socket recién creado no está en ningún sitio. Para que un cliente lo encuentre hay que darle unas señas, y son estas.',
      sinElla:
        '`bind` no tendría qué poner. El socket serviría para conectarse a otros y nadie podría conectarse a él.',
      detalle: [
        'El `in` de `sockaddr_in` es de *internet*. Hay otras fichas para otras clases de dirección, como la de IPv6 y la de los sockets con nombre de archivo.',
        'Los campos que no se nombran quedan a cero. Es lo que hace C con lo que falta entre las llaves, y aquí hace falta.',
      ],
    },
    {
      id: 'direccion/familia',
      padre: 'direccion',
      nombre: '`.sin_family`',
      categoria: 'implementacion',
      queEs: 'Qué clase de dirección es. `AF_INET` son las de IPv4, de 32 bits.',
      porQue:
        '`bind` recibe solo el principio de la ficha y su tamaño. Mira primero este campo y con él decide cómo leer lo demás.',
      sinElla:
        'El núcleo leería un 0 en ese campo, que quiere decir «sin especificar», y con esta dirección `bind` fallaría.',
    },
    {
      id: 'direccion/puerto',
      padre: 'direccion',
      nombre: '`.sin_port`',
      categoria: 'implementacion',
      queEs: 'El puerto, un número de 16 bits que distingue unos servidores de otros en la misma máquina.',
      porQue:
        'En una máquina puede haber muchos programas escuchando. El cliente dice con el puerto a cuál llama.',
      detalle: [
        'Con un 0, el núcleo elige uno libre, y se pregunta después cuál ha sido con `getsockname`.',
        'Por debajo del 1024 hacen falta permisos especiales en Linux, si nadie lo ha cambiado.',
      ],
    },
    {
      id: 'direccion/puerto/vuelta',
      padre: 'direccion/puerto',
      nombre: '`htons`',
      categoria: 'implementacion',
      queEs: 'Da la vuelta a los dos bytes del número si la máquina los guarda al revés que la red.',
      porQue:
        'En la red va delante el byte más alto. Un x86-64 guarda delante el más bajo, así que 7777, que es `0x1e61`, está en su memoria como `61 1e`.',
      sinElla:
        'El servidor escucharía en el puerto 24862, que es `0x611e`, y los clientes que llamen al 7777 no encontrarían a nadie.',
      detalle: [
        'El nombre es *host to network short*, «de la máquina a la red, un entero corto». `htonl` hace lo mismo con cuatro bytes.',
      ],
      termino: 'orden-de-red',
    },
    {
      id: 'direccion/maquina',
      padre: 'direccion',
      nombre: '`.sin_addr`',
      categoria: 'implementacion',
      queEs:
        'En qué dirección de la máquina se escucha. `INADDR_LOOPBACK` es 127.0.0.1, la que lleva a la propia máquina.',
      porQue:
        'Un ordenador suele tener varias direcciones, una por cada red a la que está unido. Con esta, solo pueden conectarse programas de aquí.',
      detalle: [
        'Con `INADDR_ANY` se escucha en todas, y entonces puede conectarse cualquiera que llegue por la red.',
      ],
      termino: 'orden-de-red',
    },
    {
      id: 'crear',
      padre: null,
      nombre: '`socket(…)`',
      categoria: 'implementacion',
      queEs: 'Pide al núcleo un socket nuevo y devuelve su descriptor.',
      porQue:
        'Un proceso no puede fabricarlo, porque las colas y el estado de la conexión están en la memoria del núcleo.',
      detalle: ['Si algo va mal devuelve −1. Pasa cuando ya no quedan descriptores.'],
      termino: 'socket',
      cita: DIAPOSITIVA,
    },
    {
      id: 'crear/familia',
      padre: 'crear',
      nombre: '`AF_INET`',
      categoria: 'implementacion',
      queEs: 'La clase de direcciones que va a usar, la misma que la de la ficha.',
      porQue:
        'El núcleo prepara un socket distinto para cada clase. Uno de IPv4 no admite direcciones de otra.',
    },
    {
      id: 'crear/clase',
      padre: 'crear',
      nombre: '`SOCK_STREAM`',
      categoria: 'implementacion',
      queEs: 'Pide una conexión que entrega todos los bytes y en orden. Con IPv4, eso es TCP.',
      porQue:
        'Casi cualquier programa quiere que lo que manda llegue entero. Quien prefiera mensajes sueltos, que pueden perderse, pide `SOCK_DGRAM`.',
      detalle: [
        '*Stream* es un chorro. Los bytes llegan seguidos y sin marcas que digan dónde acababa cada `write`.',
      ],
    },
    {
      id: 'crear/protocolo',
      padre: 'crear',
      nombre: '`0`',
      categoria: 'implementacion',
      queEs: 'Con qué protocolo. El 0 deja que lo elija el sistema.',
      porQue: 'Para esta pareja de clases el corriente es TCP, y no hace falta decirlo.',
    },
    {
      id: 'puerta',
      padre: null,
      nombre: '`puerta`',
      categoria: 'implementacion',
      queEs: 'El número con el que el programa se refiere al socket que escucha.',
      porQue: 'Es la fila de la tabla de descriptores en la que el núcleo ha apuntado el socket.',
      sinElla: 'No habría manera de decirle a `bind` y a `listen` de qué socket se habla.',
      detalle: ['En el servidor vale 3, porque 0, 1 y 2 ya estaban cogidos.'],
      termino: 'descriptor-de-archivo',
    },
    {
      id: 'atar',
      padre: null,
      nombre: '`bind(…)`',
      categoria: 'implementacion',
      queEs: 'Le pone al socket la dirección de la ficha.',
      porQue: 'Mientras no tenga una, los clientes no saben a dónde llamar.',
      sinElla:
        '`listen` pondría el socket a escuchar en un puerto libre cualquiera, y habría que averiguar cuál.',
      detalle: [
        'Falla si otro programa ya escucha en ese puerto, y también durante un rato si acaba de cerrarse una conexión que lo usaba. Por eso el servidor comprueba lo que devuelve.',
      ],
      cita: DIAPOSITIVA,
    },
    {
      id: 'atar/conversion',
      padre: 'atar',
      nombre: '`(struct sockaddr *)&aqui`',
      categoria: 'implementacion',
      queEs: 'La dirección de la ficha, presentada como si fuera de otro tipo.',
      porQue:
        '`bind` vale para todas las clases de dirección, y C no tiene cómo decir «una ficha de cualquiera de estos tipos». La interfaz pide un puntero a un tipo general y cada uno convierte el suyo.',
    },
    {
      id: 'atar/tamano',
      padre: 'atar',
      nombre: '`sizeof aqui`',
      categoria: 'implementacion',
      queEs: 'Cuánto mide la ficha, 16 bytes.',
      porQue:
        'Una dirección de IPv6 ocupa más. El núcleo copia exactamente lo que se le dice y necesita saber dónde acaba.',
    },
    {
      id: 'escuchar',
      padre: null,
      nombre: '`listen(…)`',
      categoria: 'implementacion',
      queEs:
        'Convierte el socket en una puerta. Desde aquí el núcleo admite conexiones, aunque el programa no haga nada más.',
      porQue:
        'Hasta este momento el mismo socket podría haber servido para conectarse a otro. Hay que decir cuál de los dos papeles va a tener.',
      sinElla: '`accept` fallaría, y los clientes recibirían un «conexión rechazada».',
      cita: { recurso: 'man-pages-2026-listen', lugar: '«NOTES»' },
    },
    {
      id: 'escuchar/cuantas',
      padre: 'escuchar',
      nombre: '`16`',
      categoria: 'implementacion',
      queEs: 'Cuántas conexiones pueden esperar ya hechas a que alguien llame a `accept`.',
      porQue:
        'Si llegan muchas de golpe, el programa necesita un rato para recogerlas. Las que no caben tienen que volver a intentarlo.',
      detalle: ['Linux lo recorta sin avisar si pasa del máximo del sistema.'],
      cita: { recurso: 'man-pages-2026-listen', lugar: '«NOTES»' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'direccion/puerto/vuelta',
      hacia: 'direccion/puerto',
      explicacion: 'Decide en qué orden quedan sus dos bytes, que es lo que el núcleo lee.',
    },
    {
      tipo: 'controla',
      desde: 'direccion/maquina',
      hacia: 'escuchar',
      explicacion:
        'Con esta dirección solo se admiten programas de la propia máquina, aunque la puerta esté abierta.',
    },
    {
      tipo: 'acuerda',
      desde: 'crear/clase',
      hacia: 'crear/protocolo',
      explicacion:
        'Una conexión que entrega todo y en orden, sobre IPv4, es TCP. Con las dos primeras palabras ya no queda nada que elegir.',
    },
    {
      tipo: 'controla',
      desde: 'escuchar/cuantas',
      hacia: 'escuchar',
      explicacion: 'Limita la cola de conexiones terminadas que el núcleo guarda para esta puerta.',
    },
    {
      tipo: 'acuerda',
      desde: 'direccion/familia',
      hacia: 'crear/familia',
      explicacion: 'Las dos dicen `AF_INET`. Si no coinciden, `bind` falla.',
    },
    {
      tipo: 'alimenta',
      desde: 'crear',
      hacia: 'puerta',
      explicacion: 'El descriptor que devuelve `socket` se guarda aquí, y con él se le habla después.',
    },
    {
      tipo: 'necesita',
      desde: 'atar',
      hacia: 'puerta',
      explicacion: 'Hay que decirle a qué socket se le pone la dirección.',
    },
    {
      tipo: 'necesita',
      desde: 'escuchar',
      hacia: 'puerta',
      explicacion: 'Es el socket que se va a convertir en puerta.',
    },
    {
      tipo: 'necesita',
      desde: 'atar',
      hacia: 'direccion',
      explicacion: 'Copia de ella el puerto y la dirección.',
    },
    {
      tipo: 'apunta',
      desde: 'atar/conversion',
      hacia: 'direccion',
      explicacion: 'Es la dirección de memoria de la ficha. El tipo cambia y los bytes son los mismos.',
    },
    {
      tipo: 'describe',
      desde: 'atar/tamano',
      hacia: 'direccion',
      explicacion: 'Dice cuántos bytes hay que leer a partir del puntero.',
    },
    {
      tipo: 'precede',
      desde: 'atar',
      hacia: 'escuchar',
      explicacion:
        'Primero se pone la dirección y después se abre la puerta. Al revés, `listen` elegiría un puerto por su cuenta.',
    },
  ],
  recorridos: [
    {
      id: 'de-nada-a-una-puerta',
      titulo: 'De no tener nada a que puedan conectarse',
      pasos: [
        { pieza: 'crear', texto: 'El núcleo crea un socket sin dirección y da un número para usarlo.' },
        {
          pieza: 'direccion',
          texto: 'El programa prepara en su memoria las señas en las que quiere que lo encuentren.',
        },
        {
          pieza: 'atar',
          texto: 'El núcleo copia las señas y las apunta en el socket, si nadie las tenía ya.',
        },
        {
          pieza: 'escuchar',
          texto:
            'El socket pasa a ser una puerta. Un cliente que llame ahora queda conectado, aunque el programa no haya llegado a `accept`.',
        },
      ],
    },
    {
      id: 'el-puerto-del-reves',
      titulo: 'Lo que pasa si se olvida `htons`',
      pasos: [
        {
          pieza: 'direccion/puerto',
          texto: 'Se escribe 7777 tal cual. En la memoria quedan los bytes `61 1e`.',
        },
        {
          pieza: 'direccion/puerto/vuelta',
          texto: 'El núcleo los lee como los leería la red, con el alto delante, y entiende `0x611e`.',
        },
        {
          pieza: 'escuchar',
          texto: 'La puerta se abre sin ningún error, en el 24862. Los clientes del 7777 reciben un rechazo.',
        },
      ],
    },
  ],
  fuentes: [DIAPOSITIVA, { recurso: 'man-pages-2026-listen', lugar: '«NOTES»' }],
};

export default diseccion;
