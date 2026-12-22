import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const clase = (lugar: string) => ({ recurso: 'mutlu-eth-2022-lec22-dram', lugar });
const cmu = (lugar: string) => ({ recurso: 'cmu-15213-2015-11-memory-hierarchy', lugar });

const lamina: Lamina = {
  id: 'lam-celda-dram',
  titulo: 'Dos maneras de guardar un bit',
  pregunta: '¿Qué se pierde al pasar de seis transistores por bit a uno, y quién hace el trabajo que falta?',
  metros: 1e-6,
  omite: [
    'Las dos celdas se dibujan del mismo tamaño para poder compararlas. En el silicio, la de seis transistores ocupa muchas veces más.',
    'De la columna solo se ven una celda entera y la línea de palabra de su vecina. De una línea de bit cuelgan 512.',
    'La carga del condensador se cuenta por decenas de miles de electrones, y aquí se dibuja como un nivel.',
    'La subida de la línea de bit al repartirse la carga se ha exagerado, porque a su tamaño no se vería.',
    'En esta lámina, lleno es un 1. En muchos chips, una parte de las celdas lo guarda al revés.',
  ],
  fuentes: [
    drepper('§2.1.1 y §2.1.2, figuras 2.4 a 2.6, pp. 5-6'),
    salp('§2.1 y figura 4, p. 3'),
    clase('diapositivas 121 a 124 y 152 a 156'),
    rowhammer('§2.2, §2.4 y §3, pp. 2-3'),
  ],
  piezas: [
    {
      id: 'celda-de-uno',
      padre: null,
      nombre: 'Celda de DRAM',
      ingles: '1T1C DRAM cell',
      categoria: 'implementacion',
      termino: 'celda-dram',
      queEs: 'Un transistor y un condensador. El bit es la carga que hay en el condensador.',
      porQue:
        'La memoria principal tiene miles de millones de celdas, y su precio depende de lo que ocupa cada una.',
      sinElla: 'La memoria principal tendría que hacerse con celdas de seis transistores, mucho mayores.',
      cifras: [
        { nombre: 'Transistores', valor: '1', categoria: 'implementacion', cita: drepper('§2.1.2, p. 5') },
        {
          nombre: 'Precio por bit',
          valor: '1',
          categoria: 'implementacion',
          matiz: 'tomado como unidad; la SRAM cuesta unas 100 veces más',
          cita: cmu('diapositiva 4'),
        },
      ],
      cita: drepper('§2.1.2 y figura 2.5, p. 5'),
    },
    {
      id: 'condensador',
      padre: 'celda-de-uno',
      nombre: 'Condensador',
      ingles: 'capacitor',
      categoria: 'implementacion',
      queEs: 'Dos placas conductoras con un aislante muy fino en medio. Guarda carga, o no la guarda.',
      porQue: 'Es la manera más pequeña que se conoce de dejar un bit apuntado en el silicio y volver a él.',
      sinElla: 'La celda sería un interruptor que no lleva a ninguna parte.',
      detalle: [
        'No empuja a nadie. Todo lo que puede hacer es soltar la carga que tenga.',
        'La carga se escapa sola, por el aislante y por el transistor, aunque no se lea nunca.',
      ],
      cifras: [
        {
          nombre: 'Electrones cuando está lleno',
          valor: 'unas decenas de miles',
          categoria: 'implementacion',
          cita: drepper('§2.1.2, p. 6'),
        },
        {
          nombre: 'Tiempo que tiene que aguantar',
          valor: '64 ms',
          categoria: 'norma',
          matiz: 'lo garantiza la especificación de DDR3',
          cita: rowhammer('§2.4, p. 3'),
        },
      ],
      cita: drepper('§2.1.2, pp. 5-6'),
    },
    {
      id: 'transistor',
      padre: 'celda-de-uno',
      nombre: 'Transistor de acceso',
      ingles: 'access transistor',
      categoria: 'implementacion',
      queEs: 'El interruptor que une el condensador con la línea de bit, o los separa.',
      porQue: 'Cientos de celdas comparten la misma línea de bit, y solo una puede hablar a la vez.',
      sinElla: 'Todas las celdas de la columna mezclarían su carga y no se podría leer ninguna.',
      detalle: ['Cuando corta, no aísla del todo. Es una de las fugas que obligan a refrescar.'],
      cita: drepper('§2.1.2, p. 5'),
    },
    {
      id: 'linea-de-palabra',
      padre: null,
      nombre: 'Línea de palabra',
      ingles: 'wordline',
      categoria: 'implementacion',
      queEs: 'El cable que recorre la fila y gobierna a la vez los transistores de todas sus celdas.',
      porQue: 'Con un cable por fila basta para elegir entre miles de celdas.',
      sinElla: 'El transistor no conduce nunca, y la carga se queda encerrada hasta que se escapa.',
      detalle: [
        'Para abrir la fila sube por encima de la tensión de alimentación, y para cerrarla baja a cero.',
      ],
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'linea-de-bit',
      padre: null,
      nombre: 'Línea de bit',
      ingles: 'bitline',
      categoria: 'implementacion',
      queEs: 'El cable de la columna. Por él sale la carga al leer y entra al escribir.',
      porQue:
        'Todas las celdas de la columna comparten un solo amplificador, que está al final de este cable.',
      sinElla: 'La carga no tiene por dónde salir.',
      detalle: [
        'También ella admite carga, mucha más que el condensador. Al juntarse los dos, manda el cable, y la tensión solo se mueve un poco.',
        'Cuanto más larga es, más se tarda en llevarla a un 1 o a un 0 claros. De ahí sale buena parte de la espera de la DRAM.',
      ],
      cita: salp('§2.1 y §2.3, p. 3'),
    },
    {
      id: 'precarga',
      padre: null,
      nombre: 'Precarga',
      ingles: 'precharge',
      categoria: 'implementacion',
      queEs: 'El circuito que deja la línea de bit a media tensión antes de cada lectura.',
      porQue: 'Para notar un empujón muy pequeño hay que partir justo del medio.',
      sinElla: 'La línea conservaría lo que leyó antes, y taparía la señal de la celda.',
      cifras: [
        {
          nombre: 'Lo que tarda (tRP)',
          valor: 'unos 15 ns',
          categoria: 'implementacion',
          matiz: 'en DDR3',
          cita: salp('figura 4, p. 3'),
        },
      ],
      cita: salp('§2.1, p. 3'),
    },
    {
      id: 'amplificador',
      padre: null,
      nombre: 'Amplificador de lectura',
      ingles: 'sense amplifier',
      categoria: 'implementacion',
      queEs:
        'Dos inversores cruzados que caen hacia el lado al que se haya inclinado la línea de bit y la empujan hasta el final.',
      porQue:
        'Lo que llega de la celda es demasiado poco para mandarlo a ningún sitio. Y alguien tiene que volver a escribirlo.',
      sinElla: 'El bit se perdería en la primera lectura.',
      detalle: [
        'Es el mismo circuito que guarda el bit en la celda de seis transistores. Aquí hay uno para toda la columna, y allí, uno por bit.',
      ],
      cifras: [
        {
          nombre: 'Hasta que el dato se puede usar (tRCD)',
          valor: 'unos 15 ns',
          categoria: 'implementacion',
          matiz: 'en DDR3',
          cita: salp('figura 4, p. 3'),
        },
        {
          nombre: 'Hasta que la celda recupera su carga (tRAS)',
          valor: 'unos 35 ns',
          categoria: 'implementacion',
          matiz: 'en DDR3',
          cita: salp('figura 4, p. 3'),
        },
      ],
      cita: clase('diapositivas 152 a 156'),
    },
    {
      id: 'linea-vecina',
      padre: null,
      nombre: 'Línea de palabra de la fila de al lado',
      ingles: 'adjacent wordline',
      categoria: 'observacion',
      termino: 'rowhammer',
      queEs: 'El cable que abre y cierra la fila contigua. No toca esta celda, pero pasa muy cerca.',
      porQue:
        'Las filas se ponen lo más juntas que se puede para que quepan más. Cuando este cable sube y baja muchas veces, la celda pierde carga más deprisa.',
      cifras: [
        {
          nombre: 'Aperturas hasta el primer error',
          valor: '139\u202f000',
          categoria: 'observacion',
          matiz: 'el mínimo que se midió, refrescando cada 64 ms',
          cita: rowhammer('§6.2, p. 7'),
        },
      ],
      cita: rowhammer('§3, p. 3'),
    },
    {
      id: 'celda-de-seis',
      padre: null,
      nombre: 'Celda SRAM',
      ingles: '6T SRAM cell',
      categoria: 'implementacion',
      termino: 'celda-sram',
      capitulo: 'circuitos-con-memoria',
      queEs: 'Seis transistores. El bit es la posición en la que se sostiene un anillo de dos inversores.',
      porQue:
        'Las cachés tienen que contestar en pocos ciclos, y aquí el bit está siempre listo y con fuerza para salir.',
      cifras: [
        { nombre: 'Transistores', valor: '6', categoria: 'implementacion', cita: drepper('§2.1.1, p. 5') },
        {
          nombre: 'Tiempo de acceso',
          valor: 'la décima parte',
          categoria: 'implementacion',
          matiz: 'comparado con una DRAM, en números redondos',
          cita: cmu('diapositiva 4'),
        },
      ],
      cita: drepper('§2.1.1 y figura 2.4, p. 5'),
    },
    {
      id: 'anillo',
      padre: 'celda-de-seis',
      nombre: 'Anillo de dos inversores',
      ingles: 'cross-coupled inverters',
      categoria: 'implementacion',
      queEs: 'Cuatro transistores en dos inversores. La salida de cada uno es la entrada del otro.',
      porQue: 'Se empujan mutuamente, así que el bit aguanta sin que nadie lo repase.',
      sinElla: 'No hay nada que sostenga el bit.',
      detalle: ['Gasta corriente mientras la memoria está encendida, se use o no.'],
      cita: drepper('§2.1.1, p. 5'),
    },
    {
      id: 'accesos',
      padre: 'celda-de-seis',
      nombre: 'Los dos transistores de acceso',
      ingles: 'access transistors',
      categoria: 'implementacion',
      queEs: 'Unen el anillo con sus dos líneas de bit cuando la línea de palabra sube.',
      porQue: 'Las celdas de una columna comparten las líneas de bit y tienen que hablar por turnos.',
      sinElla: 'No se puede leer el bit ni cambiarlo.',
      cita: drepper('§2.1.1, p. 5'),
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'condensador',
      hacia: 'anillo',
      explicacion:
        'Los dos guardan el bit. El anillo lo sostiene empujando, y el condensador solo lo contiene mientras no se escape.',
    },
    {
      tipo: 'equivale',
      desde: 'transistor',
      hacia: 'accesos',
      explicacion:
        'Los dos son la puerta. La SRAM usa dos porque lee el bit y su contrario, y con esa diferencia le basta para decidir antes.',
    },
    {
      tipo: 'equivale',
      desde: 'amplificador',
      hacia: 'anillo',
      explicacion:
        'Es el mismo circuito. En la DRAM lo comparten todas las celdas de una columna, y en la SRAM hay uno en cada celda.',
    },
    {
      tipo: 'controla',
      desde: 'linea-de-palabra',
      hacia: 'transistor',
      explicacion: 'Con tensión, el transistor conduce. Sin ella, corta.',
    },
    {
      tipo: 'necesita',
      desde: 'transistor',
      hacia: 'linea-de-palabra',
      explicacion: 'Sin ese cable no hay quien le diga que conduzca.',
    },
    {
      tipo: 'alimenta',
      desde: 'condensador',
      hacia: 'transistor',
      explicacion: 'Al leer, la carga sale por él hacia la línea de bit.',
    },
    {
      tipo: 'alimenta',
      desde: 'transistor',
      hacia: 'linea-de-bit',
      explicacion: 'Le pasa la carga de la celda, y la tensión del cable sube o baja un poco.',
    },
    {
      tipo: 'alimenta',
      desde: 'linea-de-bit',
      hacia: 'amplificador',
      explicacion: 'Le lleva esa pequeña diferencia, que es todo lo que se sabe del bit.',
    },
    {
      tipo: 'copia',
      desde: 'amplificador',
      hacia: 'condensador',
      explicacion:
        'Al empujar la línea de bit hasta el final, vuelve a llenar o a vaciar del todo el condensador, que sigue unido a ella.',
    },
    {
      tipo: 'necesita',
      desde: 'condensador',
      hacia: 'amplificador',
      explicacion:
        'Cada lectura lo deja a medias. Sin alguien que vuelva a escribirlo, solo se podría leer una vez.',
    },
    {
      tipo: 'necesita',
      desde: 'amplificador',
      hacia: 'linea-de-bit',
      explicacion: 'Decide por lo que nota en ella.',
    },
    {
      tipo: 'transforma',
      desde: 'precarga',
      hacia: 'linea-de-bit',
      explicacion: 'Borra lo que quedaba de la lectura anterior y la deja a media tensión.',
    },
    {
      tipo: 'necesita',
      desde: 'amplificador',
      hacia: 'precarga',
      explicacion: 'Si la línea no parte del medio, no se puede saber hacia dónde la ha movido la celda.',
    },
    {
      tipo: 'invalida',
      desde: 'linea-vecina',
      hacia: 'condensador',
      explicacion:
        'Con muchas subidas y bajadas entre dos refrescos, le hace perder tanta carga que el bit cambia.',
      cita: rowhammer('§3, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'anillo',
      hacia: 'accesos',
      explicacion: 'Son su única salida y su única entrada.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leer un 1',
      pasos: [
        {
          pieza: 'precarga',
          texto: 'La línea de bit se deja a media tensión y se suelta. El condensador está lleno.',
        },
        {
          pieza: 'linea-de-palabra',
          texto: 'Sube la línea de palabra. Todos los transistores de la fila empiezan a conducir.',
        },
        {
          pieza: 'condensador',
          texto:
            'La carga sale hacia la línea de bit hasta que los dos quedan a la misma tensión. En este momento el dato ya no está en la celda.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'La tensión del cable ha quedado un poco por encima del medio. Eso es todo lo que queda del 1.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Se enciende y cae hacia ese lado. Empuja la línea hasta la tensión de un 1, y a los 15 ns de empezar el dato se puede usar.',
        },
        {
          pieza: 'condensador',
          texto:
            'Como la puerta sigue abierta, el empujón llega también al condensador, que se llena otra vez. Han pasado unos 35 ns.',
        },
        {
          pieza: 'transistor',
          texto: 'Baja la línea de palabra y el transistor corta. La celda vuelve a guardar un 1 entero.',
        },
      ],
    },
    {
      id: 'vaciarse',
      titulo: 'El condensador se vacía solo',
      pasos: [
        { pieza: 'condensador', texto: 'La celda acaba de reescribirse y está llena. Nadie va a leerla.' },
        {
          pieza: 'transistor',
          texto: 'Corta el paso, pero no del todo. Milisegundo a milisegundo, la carga se va escapando.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Antes de 64 ms llega el refresco. Se abre la fila, el amplificador todavía distingue un 1 y lo escribe entero.',
        },
        {
          pieza: 'condensador',
          texto:
            'Si el refresco no hubiera llegado, la tensión habría quedado del lado del 0, y eso es lo que se habría escrito.',
        },
      ],
    },
    {
      id: 'comparar',
      titulo: 'Quién hace cada trabajo',
      pasos: [
        {
          pieza: 'anillo',
          texto: 'En la SRAM, cada bit tiene su propio anillo, que lo sostiene y lo empuja al leer.',
        },
        {
          pieza: 'condensador',
          texto: 'En la DRAM, cada bit tiene un depósito de carga, que no sostiene ni empuja.',
        },
        {
          pieza: 'amplificador',
          texto: 'El anillo está al final de la columna, uno para todas las celdas que cuelgan de ella.',
        },
        {
          pieza: 'accesos',
          texto:
            'Con seis transistores por bit se lee sin estropear nada. Con uno hay que soltar la carga, amplificar y volver a escribir.',
        },
      ],
    },
    {
      id: 'golpear',
      titulo: 'Un programa golpea la fila de al lado',
      pasos: [
        {
          pieza: 'condensador',
          texto: 'La celda está llena, y el próximo refresco llegará en unos milisegundos.',
        },
        {
          pieza: 'linea-vecina',
          texto: 'La fila de al lado se abre y se cierra sin descanso, decenas de miles de veces.',
        },
        {
          pieza: 'transistor',
          texto:
            'Una explicación posible es que cada subida le contagie algo de tensión y lo entreabra un instante. Sale un poco más de carga de la que saldría sola.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Cuando llega el refresco, la carga ya no alcanza. Lee un 0 y escribe un 0, con toda su fuerza.',
        },
      ],
    },
  ],
};

export default lamina;
