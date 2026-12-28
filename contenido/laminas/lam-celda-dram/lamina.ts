import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const clase = (lugar: string) => ({ recurso: 'mutlu-eth-2022-lec22-dram', lugar });
const cmu = (lugar: string) => ({ recurso: 'cmu-15213-2015-11-memory-hierarchy', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });
const escala = (lugar: string) => ({ recurso: 'mutlu-2013-memory-scaling', lugar });

const lamina: Lamina = {
  id: 'lam-celda-dram',
  titulo: 'Dos maneras de guardar un bit',
  pregunta: '¿Qué se pierde al pasar de seis transistores por bit a uno, y quién hace el trabajo que falta?',
  metros: 1e-6,
  omite: [
    'Las dos celdas se dibujan del mismo tamaño para poder compararlas. En el silicio, la de seis transistores ocupa muchas veces más.',
    'De la columna solo se ven una celda entera y la línea de palabra de su vecina. De una línea de bit cuelgan 512.',
    'La regla con las dos tensiones no está en el chip. La carga son decenas de miles de electrones, y cada bola que se ve salir es la octava parte.',
    'Las obras citadas no dicen cuánta más carga cabe en la línea de bit que en el condensador, ni cuánta pierde una celda en cada momento, ni por dónde va llenándose a los 15 ns. Aquí caben cuatro veces más, se pierde un tercio cada 64 ms y a los 15 ns va por el 70 %, para que las cuentas salgan a mano.',
    'En esta lámina, lleno es un 1. En muchos chips, una parte de las celdas lo guarda al revés.',
  ],
  fuentes: [
    drepper('§2.1.1 y §2.1.2, figuras 2.4 a 2.6, pp. 5-6'),
    salp('§2.1, §2.2 y figura 4, p. 3'),
    latencia('§2.2 y §2.3, pp. 3-4, §5.1 y §5.3, pp. 9-10, y §6, pp. 10-11'),
    escala('§IV.A y §IV.C, p. 2'),
    clase('diapositivas 120 a 125 y 152 a 156'),
    cmu('diapositiva 4'),
    rowhammer('§2.4 y §3, p. 3, tabla 4, p. 7, y §6.2 a §6.4, pp. 6-9'),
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
      porQue: 'Ocupa mucho menos que un anillo de transistores, y para usarlo basta con un interruptor.',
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
      queEs: 'El cable que recorre la fila y abre o cierra a la vez los transistores de todas sus celdas.',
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
          pieza: 'linea-de-bit',
          texto:
            'El condensador está lleno, a 1,50 V. La precarga deja la línea de bit a 0,75, justo la mitad, y la suelta.',
        },
        {
          pieza: 'linea-de-palabra',
          texto: 'Sube la línea de palabra, y el transistor empieza a conducir.',
        },
        {
          pieza: 'condensador',
          texto:
            'La carga sale a la línea hasta que los dos quedan a la misma tensión, 0,90 V. En la celda ya no hay un 1.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'La línea ha subido 0,15 V por encima de la mitad. Es todo lo que queda del 1.',
        },
        {
          pieza: 'amplificador',
          texto:
            'El amplificador cae hacia ese lado y empuja la línea. A los 15 ns de abrir la fila va por 1,35 V, y el bit ya se puede usar.',
        },
        {
          pieza: 'condensador',
          texto:
            'Como el transistor sigue conduciendo, el empujón llega también al condensador, que se llena otra vez. Van 35 ns.',
        },
        {
          pieza: 'condensador',
          texto: 'Baja la línea de palabra y el transistor corta. Dentro hay otra vez 1,50 V.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'La precarga devuelve la línea a la mitad. A los 50 ns se puede abrir otra fila.',
        },
      ],
    },
    {
      id: 'leer-un-cero',
      titulo: 'Leer un 0',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto:
            'Ahora hay un 0, y el condensador está vacío. La precarga prepara la línea igual que antes, a 0,75 V.',
        },
        {
          pieza: 'condensador',
          texto:
            'El transistor conduce y la carga va al revés, de la línea a la celda, hasta que las dos quedan a 0,60 V.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'La línea ha bajado 0,15 V. Un 0 se nota tanto como un 1.',
        },
        {
          pieza: 'amplificador',
          texto:
            'El amplificador cae hacia el otro lado y tira de la línea hacia abajo. A los 15 ns se puede usar el 0.',
        },
        {
          pieza: 'condensador',
          texto:
            'El condensador se vacía detrás de la línea. También el 0 ha habido que volver a escribirlo.',
        },
        { pieza: 'condensador', texto: 'El transistor corta, y la celda queda como estaba, a 0 V.' },
      ],
    },
    {
      id: 'escribir',
      titulo: 'Escribir un 0',
      pasos: [
        {
          pieza: 'condensador',
          texto:
            'La celda tiene un 1 y se quiere guardar un 0. Se empieza abriendo la fila, y el 1 se reparte con la línea, igual que al leer.',
        },
        {
          pieza: 'amplificador',
          texto:
            'El amplificador lee el 1 y lo repone. No se puede saltar, porque la fila tiene miles de celdas más y todas acaban de soltar su carga.',
        },
        {
          pieza: 'amplificador',
          texto: 'Llega de fuera un 0. Entra por el amplificador, y puede más que él.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'El amplificador cambia de lado y tira de la línea hasta 0,15 V.',
        },
        {
          pieza: 'condensador',
          texto: 'El condensador se vacía detrás. Hay que darle otros 15 ns antes de cerrar la fila.',
        },
        { pieza: 'condensador', texto: 'El transistor corta. En la celda hay un 0.' },
      ],
    },
    {
      id: 'leer-las-dos',
      titulo: 'Leer las dos a la vez',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto:
            'En las dos hay un 1. La línea de bit de la izquierda se deja a la mitad. Las dos de la derecha, arriba del todo.',
        },
        { pieza: 'condensador', texto: 'Suben a la vez las dos líneas de palabra.' },
        {
          pieza: 'condensador',
          texto:
            'El condensador se reparte y se queda a 0,90 V. El anillo sigue a 1,50 y a 0,00, y empieza a tirar de una de sus líneas hacia abajo.',
        },
        {
          pieza: 'accesos',
          texto:
            'A la derecha ya se sabe el bit, porque una línea se ha quedado arriba y la otra ha bajado mucho. A la izquierda hay 0,15 V de diferencia.',
        },
        {
          pieza: 'amplificador',
          texto:
            'A la izquierda, además, alguien ha tenido que decidir, empujar y volver a llenar la celda. El anillo no ha perdido nada que haya que reponer.',
        },
        {
          pieza: 'accesos',
          texto:
            'Se cierran las dos. El 1 de la derecha es el mismo de antes. El de la izquierda es una copia recién escrita.',
        },
      ],
    },
    {
      id: 'vaciarse',
      titulo: 'Llega el refresco',
      pasos: [
        { pieza: 'condensador', texto: 'La celda acaba de escribirse y está llena. Nadie va a leerla.' },
        {
          pieza: 'condensador',
          texto:
            'El transistor corta el paso, pero no del todo. A los 64 ms esta celda ha perdido un tercio de su carga y está a 1,00 V.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Llega el refresco, que abre la fila como si alguien quisiera leerla. La línea sube 0,05 V, la tercera parte de lo que subiría con la celda llena.',
        },
        {
          pieza: 'amplificador',
          texto: 'Con eso le basta. Cae hacia el 1, empuja la línea, y la celda vuelve a 1,50 V.',
        },
        { pieza: 'condensador', texto: 'Se cierra la fila, y empiezan a contar otros 64 ms.' },
      ],
    },
    {
      id: 'sin-refresco',
      titulo: 'No llega el refresco',
      pasos: [
        { pieza: 'condensador', texto: 'La celda está llena, y esta vez no va a venir nadie.' },
        {
          pieza: 'condensador',
          texto: 'A los 64 ms está a 1,00 V. Si se leyera ahora, todavía saldría un 1.',
        },
        {
          pieza: 'condensador',
          texto:
            'En los 64 ms siguientes se va un tercio de lo que quedaba. Está a 0,67 V, por debajo de la mitad.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'Ahora sí la lee alguien. La línea baja 0,02 V, como si hubiera un 0.',
        },
        {
          pieza: 'amplificador',
          texto:
            'El amplificador lee un 0 y escribe un 0. La celda se vacía del todo, y no queda nada que diga que ahí había un 1.',
        },
      ],
    },
    {
      id: 'golpear',
      titulo: 'Golpear la fila de al lado',
      pasos: [
        { pieza: 'condensador', texto: 'La celda acaba de refrescarse y está a 1,50 V.' },
        {
          pieza: 'linea-vecina',
          texto:
            'Un programa lee algo de la fila de al lado, y su línea de palabra sube. A esta celda no se le nota nada.',
        },
        {
          pieza: 'condensador',
          texto:
            'Lo repite 70\u202f000 veces, y cada vez la fila se abre y se cierra. La celda ha bajado a 1,10 V.',
        },
        {
          pieza: 'linea-vecina',
          texto:
            'Con 139\u202f000 aperturas está a 0,70 V. Han pasado menos de ocho milisegundos, y el refresco aún no ha vuelto.',
        },
        {
          pieza: 'amplificador',
          texto: 'Cuando vuelve, lee un 0 y escribe un 0. El propio refresco deja el error bien grabado.',
        },
      ],
    },
    {
      id: 'leer-sin-parar',
      titulo: 'Leer sin parar la misma dirección',
      pasos: [
        { pieza: 'condensador', texto: 'La celda acaba de refrescarse y está a 1,50 V.' },
        {
          pieza: 'linea-vecina',
          texto:
            'Un programa lee una dirección de la fila de al lado, y su línea de palabra sube. Como va a seguir leyendo ahí, se queda arriba.',
        },
        {
          pieza: 'linea-vecina',
          texto: 'Lleva 139\u202f000 lecturas, y el cable no se ha movido desde la primera.',
        },
        {
          pieza: 'condensador',
          texto: 'Al acabar, la fila se cierra. Ha habido una sola apertura, y esta celda sigue a 1,50 V.',
        },
      ],
    },
    {
      id: 'sin-precarga',
      titulo: 'Abrir sin precargar',
      pasos: [
        {
          pieza: 'linea-de-bit',
          texto:
            'La línea se ha quedado a 0 V después de leer un 0, y esta vez nadie la devuelve a la mitad.',
        },
        {
          pieza: 'condensador',
          texto:
            'Se abre una celda que guarda un 1. Reparte su carga con una línea vacía, y las dos quedan a 0,30 V.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'Son 0,45 V por debajo de la mitad. Con la línea bien preparada habrían sido 0,15 por encima.',
        },
        {
          pieza: 'amplificador',
          texto: 'El amplificador no sabe nada más. Decide que es un 0 y vacía la celda.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'La precarga devuelve la línea a la mitad, y la siguiente lectura saldrá bien. El 1 de esta celda ya se ha perdido.',
        },
      ],
    },
    {
      id: 'cerrar-pronto',
      titulo: 'Cerrar antes de tiempo',
      pasos: [
        {
          pieza: 'amplificador',
          texto:
            'A los 15 ns el bit ya se puede usar, y la celda va por 1,05 V. Le falta acabar de llenarse.',
        },
        {
          pieza: 'condensador',
          texto: 'La fila se cierra ahora, sin esperar a los 35 ns. Dentro se queda 1,05 V.',
        },
        {
          pieza: 'condensador',
          texto: 'En 64 ms pierde un tercio, lo mismo que otra cualquiera, y está a 0,70 V.',
        },
        { pieza: 'linea-de-bit', texto: 'El refresco llega a su hora, y la línea baja 0,01 V.' },
        {
          pieza: 'amplificador',
          texto:
            'Escribe un 0. Aquella lectura salió bien, y el error de haber cerrado pronto aparece ahora.',
        },
      ],
    },
    {
      id: 'un-empujon',
      titulo: 'Un empujón a cada una',
      pasos: [
        { pieza: 'condensador', texto: 'En las dos hay un 1, a 1,50 V, y nadie las está leyendo.' },
        {
          pieza: 'condensador',
          texto: 'Un poco de ruido les quita 0,30 V a las dos. Se quedan a 1,20.',
        },
        {
          pieza: 'anillo',
          texto:
            'El inversor de ese lado sigue viendo un 0 en su entrada, y empuja otra vez hasta 1,50 V. El anillo se ha corregido solo.',
        },
        {
          pieza: 'condensador',
          texto:
            'Al condensador no lo corrige nadie. Con otros dos empujones iguales está a 0,60 V, y se leería un 0.',
        },
      ],
    },
    {
      id: 'sin-corriente',
      titulo: 'Se corta la corriente',
      pasos: [
        { pieza: 'condensador', texto: 'En las dos hay un 1, y la memoria está encendida.' },
        {
          pieza: 'anillo',
          texto:
            'Se va la corriente. Los inversores dejan de empujar y el 1 del anillo se pierde al momento.',
        },
        {
          pieza: 'condensador',
          texto:
            'El condensador no la estaba usando, y sigue perdiendo carga al mismo paso que antes. Un rato después está a 1,20 V.',
        },
        {
          pieza: 'condensador',
          texto: 'Pero ya no hay quien lo refresque. Más tarde está a 0,60 V, por debajo de la mitad.',
        },
        {
          pieza: 'anillo',
          texto:
            'Vuelve la corriente. El anillo cae hacia un lado cualquiera, y esta vez le toca el 0. En el condensador también se leería un 0.',
        },
      ],
    },
  ],
};

export default lamina;
