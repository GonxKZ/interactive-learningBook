import type { Lamina } from '#dominio/anatomia/lamina.ts';

/** Todo sale del artículo de Tomasulo; las páginas son las de la revista. */
const tomasulo = (lugar: string) => ({ recurso: 'tomasulo-1967-multiple-arithmetic-units', lugar });

const lamina: Lamina = {
  id: 'lam-maquina-de-tomasulo',
  titulo: 'La unidad de coma flotante del Model 91',
  pregunta: '¿Cómo encontraba cada instrucción sus operandos en una máquina con cuatro registros?',
  omite: [
    'La unidad de instrucciones, que calcula las direcciones y pide los datos a la memoria, se queda fuera del dibujo.',
    'Cada operación tenía que pedir el bus dos ciclos antes de acabar. El recorrido no lo cuenta.',
    'Las instrucciones de precisión simple, que solo cambian la mitad de un registro y obligaban a esperar.',
  ],
  fuentes: [tomasulo('fig. 4, pág. 31'), tomasulo('págs. 29 a 32')],
  piezas: [
    {
      id: 'pila',
      padre: null,
      nombre: 'Cola de operaciones',
      ingles: 'floating-point operand stack (FLOS)',
      categoria: 'implementacion',
      queEs: 'Las instrucciones de coma flotante que esperan a ser decodificadas, en el orden del programa.',
      porQue:
        'La unidad de instrucciones prepara las operaciones más deprisa de lo que se ejecutan, y aquí se acumulan.',
      cita: tomasulo('fig. 1, pág. 26'),
    },
    {
      id: 'decodificador',
      padre: null,
      nombre: 'Decodificador',
      ingles: 'decoder',
      categoria: 'implementacion',
      queEs:
        'Saca una instrucción de la cola, le busca una estación libre y cambia la etiqueta de su destino.',
      porQue: 'Es donde se decide a quién va a esperar cada una.',
      sinElla: 'Las instrucciones no saldrían de la cola.',
      cita: tomasulo('pág. 30'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Registros de coma flotante',
      ingles: 'floating-point registers (FLR)',
      categoria: 'norma',
      queEs: 'Los cuatro registros que define la arquitectura System/360 y que nombran los programas.',
      porQue: 'Son pocos porque los fija la arquitectura, y de ahí viene todo el problema.',
      cifras: [{ nombre: 'Cuántos', valor: '4', categoria: 'norma', cita: tomasulo('pág. 26') }],
      termino: 'registro-arquitectonico',
      cita: tomasulo('pág. 26'),
    },
    {
      id: 'f0',
      padre: 'registros',
      nombre: 'F0',
      categoria: 'norma',
      queEs: 'Uno de los cuatro registros, con su valor, su bit de ocupado y su etiqueta.',
      porQue: 'En los ejemplos del artículo todas las instrucciones escriben en él, a propósito.',
      familia: { cuantas: 4, seDistinguenPor: 'su nombre: F0, F2, F4 y F6' },
    },
    {
      id: 'ocupado',
      padre: 'f0',
      nombre: 'Bit de ocupado',
      ingles: 'busy bit',
      categoria: 'implementacion',
      queEs: 'Está encendido mientras el valor del registro todavía no ha llegado.',
      porQue:
        'Fue la primera protección que se pensó: con el bit encendido no salía otra instrucción que escribiera en el mismo registro.',
      detalle: [
        'Con las etiquetas dejó de hacer falta. Bastaba con reservar un número que no fuera de nadie. Una nota al pie dice que se conservó por comodidad.',
      ],
      cita: tomasulo('págs. 28 y 30'),
    },
    {
      id: 'etiqueta-f0',
      padre: 'f0',
      nombre: 'Etiqueta',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'Un número de 4 bits que dice quién va a escribir en el registro.',
      porQue:
        'El bit de ocupado dice que alguien va a escribir. La etiqueta dice quién, y con eso una instrucción nueva puede salir y quedarse esperando a ese.',
      sinElla: 'Habría que parar cada vez que se repitiera un registro.',
      familia: {
        cuantas: 17,
        seDistinguenPor: 'dónde van: una por registro, dos por estación y una por búfer de guardado',
      },
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '4 bits',
          categoria: 'implementacion',
          matiz: 'para distinguir once productores',
          cita: tomasulo('pág. 30'),
        },
      ],
      cita: tomasulo('pág. 30'),
    },
    {
      id: 'bufer-de-carga',
      padre: null,
      nombre: 'Búferes de carga',
      ingles: 'floating-point buffers (FLB)',
      categoria: 'implementacion',
      queEs: 'Los huecos en los que caen los números que llegan de la memoria.',
      porQue:
        'Un dato de memoria tarda en llegar. Con un hueco reservado, la carga puede salir y la instrucción que lo usa puede quedarse esperándolo.',
      familia: { cuantas: 6, seDistinguenPor: 'su número, del 1 al 6, que es también su etiqueta' },
      cita: tomasulo('págs. 26 y 30'),
    },
    {
      id: 'bufer-de-guardado',
      padre: null,
      nombre: 'Búferes de guardado',
      ingles: 'store data buffers (SDB)',
      categoria: 'implementacion',
      queEs: 'Los huecos en los que un resultado espera para escribirse en memoria.',
      porQue:
        'Guardar es otra instrucción que espera un valor, así que también escucha el bus con su etiqueta.',
      familia: { cuantas: 3, seDistinguenPor: 'su número' },
      cita: tomasulo('págs. 26 y 30'),
    },
    {
      id: 'sumador',
      padre: null,
      nombre: 'Sumador',
      ingles: 'adder',
      categoria: 'implementacion',
      queEs: 'El circuito que suma y resta números en coma flotante.',
      porQue:
        'Sumar y multiplicar en circuitos distintos permite hacerlos a la vez, y que cada uno sea más rápido.',
      cifras: [
        {
          nombre: 'Una suma',
          valor: '2 ciclos',
          categoria: 'implementacion',
          cita: tomasulo('pág. 25, nota al pie'),
        },
      ],
      cita: tomasulo('pág. 25'),
    },
    {
      id: 'estaciones-de-suma',
      padre: 'sumador',
      nombre: 'Estaciones de suma',
      ingles: 'reservation stations',
      categoria: 'implementacion',
      queEs: 'Tres huecos delante del sumador, cada uno con una operación y sus dos operandos.',
      porQue:
        'La instrucción espera aquí y no dentro del sumador, que queda libre para la primera que esté completa.',
      sinElla: 'El sumador estaría parado mientras a la única suma que cabe le falta un operando.',
      familia: { cuantas: 3, seDistinguenPor: 'su etiqueta: 10, 11 y 12' },
      termino: 'estacion-de-reserva',
      cita: tomasulo('págs. 29 y 30'),
    },
    {
      id: 'operando',
      padre: 'estaciones-de-suma',
      nombre: 'Operando y su etiqueta',
      ingles: 'source and tag',
      categoria: 'implementacion',
      queEs: 'El valor, si ya se conoce. Si no, la etiqueta de quien lo va a producir.',
      porQue: 'Es lo que permite instalar una instrucción antes de que existan sus datos.',
      sinElla: 'La estación no sabría qué recoger de todo lo que pasa por el bus.',
      familia: { cuantas: 10, seDistinguenPor: 'la estación y si es el primer operando o el segundo' },
      cita: tomasulo('págs. 30 y 31'),
    },
    {
      id: 'multiplicador',
      padre: null,
      nombre: 'Multiplicador y divisor',
      ingles: 'multiply/divide unit',
      categoria: 'implementacion',
      queEs: 'Un solo circuito que multiplica y divide.',
      porQue: 'Son las operaciones largas, las que más dejan esperando a las demás.',
      cifras: [
        {
          nombre: 'Una multiplicación',
          valor: '3 ciclos',
          categoria: 'implementacion',
          cita: tomasulo('pág. 25, nota al pie'),
        },
        {
          nombre: 'Una división',
          valor: '12 ciclos',
          categoria: 'implementacion',
          cita: tomasulo('pág. 25, nota al pie'),
        },
      ],
      cita: tomasulo('pág. 25'),
    },
    {
      id: 'estaciones-de-multiplicar',
      padre: 'multiplicador',
      nombre: 'Estaciones de multiplicar',
      ingles: 'reservation stations',
      categoria: 'implementacion',
      queEs: 'Dos huecos delante del multiplicador, iguales que los del sumador.',
      porQue:
        'Una división que espera un dato no impide que entre una multiplicación que ya tiene los suyos.',
      familia: { cuantas: 2, seDistinguenPor: 'su etiqueta: 8 y 9' },
      termino: 'estacion-de-reserva',
      cita: tomasulo('págs. 29 y 30'),
    },
    {
      id: 'bus',
      padre: null,
      nombre: 'Bus común de datos',
      ingles: 'common data bus (CDB)',
      categoria: 'implementacion',
      queEs:
        'El camino por el que salen todos los resultados, cada uno con la etiqueta de quien lo ha producido.',
      porQue:
        'Quien produce no sabe quién espera. Al enviarlo a todos a la vez, lo recogen los que tengan esa etiqueta, sean uno o cinco.',
      sinElla: 'Un resultado tendría que pasar primero por su registro, y desde allí a quien lo necesita.',
      detalle: ['Lleva un resultado en cada turno. Si dos unidades acaban a la vez, una tiene que esperar.'],
      cita: tomasulo('págs. 30 y 31'),
    },
    {
      id: 'prioridad',
      padre: 'bus',
      nombre: 'Control de prioridad',
      ingles: 'priority control',
      categoria: 'implementacion',
      queEs: 'Decide quién usa el bus en cada turno y anuncia su etiqueta.',
      porQue: 'Hay once productores y un solo camino.',
      sinElla: 'Dos resultados podrían salir a la vez y mezclarse.',
      cita: tomasulo('págs. 30 y 31'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'pila',
      hacia: 'decodificador',
      explicacion: 'Entrega las instrucciones de una en una y en orden.',
    },
    {
      tipo: 'necesita',
      desde: 'pila',
      hacia: 'decodificador',
      explicacion: 'Sin nadie que las saque, las instrucciones se quedan en la cola.',
    },
    {
      tipo: 'controla',
      desde: 'decodificador',
      hacia: 'etiqueta-f0',
      explicacion: 'Apunta en el registro de destino la etiqueta de la estación que acaba de ocupar.',
    },
    {
      tipo: 'alimenta',
      desde: 'decodificador',
      hacia: 'estaciones-de-suma',
      explicacion: 'Instala las sumas en la primera estación libre.',
    },
    {
      tipo: 'alimenta',
      desde: 'decodificador',
      hacia: 'estaciones-de-multiplicar',
      explicacion: 'Instala las multiplicaciones y las divisiones.',
    },
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'operando',
      explicacion: 'Si el registro no está ocupado, la estación copia su valor al instalarse la instrucción.',
    },
    {
      tipo: 'copia',
      desde: 'operando',
      hacia: 'etiqueta-f0',
      explicacion: 'Si el registro está ocupado, la estación copia su etiqueta y espera a quien ella dice.',
    },
    {
      tipo: 'espera',
      desde: 'operando',
      hacia: 'bus',
      explicacion: 'Compara su etiqueta con la de cada resultado que pasa. Si coinciden, se queda el valor.',
    },
    {
      tipo: 'espera',
      desde: 'etiqueta-f0',
      hacia: 'bus',
      explicacion: 'El registro recoge solo el resultado de la última instrucción que lo nombró.',
    },
    {
      tipo: 'espera',
      desde: 'bufer-de-guardado',
      hacia: 'bus',
      explicacion: 'Escucha igual que una estación, hasta que pasa el valor que hay que guardar.',
    },
    {
      tipo: 'alimenta',
      desde: 'bufer-de-carga',
      hacia: 'bus',
      explicacion: 'El número que llega de memoria sale con la etiqueta del búfer, del 1 al 6.',
    },
    {
      tipo: 'alimenta',
      desde: 'sumador',
      hacia: 'bus',
      explicacion: 'El resultado sale con la etiqueta de la estación que lo pidió, del 10 al 12.',
    },
    {
      tipo: 'alimenta',
      desde: 'multiplicador',
      hacia: 'bus',
      explicacion: 'El resultado sale con la etiqueta 8 o 9.',
    },
    {
      tipo: 'necesita',
      desde: 'bus',
      hacia: 'prioridad',
      explicacion: 'Con once productores y un camino, alguien tiene que dar la vez.',
    },
    {
      tipo: 'necesita',
      desde: 'operando',
      hacia: 'etiqueta-f0',
      explicacion: 'Si el registro no dijera quién lo va a escribir, la estación no sabría a quién esperar.',
    },
    {
      tipo: 'describe',
      desde: 'ocupado',
      hacia: 'f0',
      explicacion: 'Dice si el valor que hay en el registro es el bueno o está por llegar.',
    },
  ],
  recorridos: [
    {
      id: 'la-suma-adelanta-a-la-division',
      titulo: 'La suma del final acaba antes que la división',
      pasos: [
        {
          pieza: 'etiqueta-f0',
          texto:
            'Sale la primera carga. El número caerá en el búfer 1, así que la etiqueta de F0 pasa a ser 1.',
        },
        {
          pieza: 'estaciones-de-multiplicar',
          texto:
            'La división ocupa la estación 8. F0 no tiene valor, y la estación se lleva su etiqueta: espera al 1. La de F0 pasa a ser 8.',
        },
        {
          pieza: 'bufer-de-guardado',
          texto: 'El guardado se instala en su búfer y copia la etiqueta de F0. Espera al 8.',
        },
        {
          pieza: 'bufer-de-carga',
          texto:
            'Sale la segunda carga, hacia el búfer 3. La etiqueta de F0 pasa a ser 3 sin mirar cuál había, y aquí empieza una cadena nueva.',
        },
        {
          pieza: 'estaciones-de-suma',
          texto: 'La suma ocupa la estación 10 y espera al 3. La etiqueta de F0 se queda en 10.',
        },
        {
          pieza: 'bus',
          texto:
            'Llegan los dos números de memoria, uno detrás de otro. Cada uno pasa por el bus con su etiqueta, y las dos estaciones recogen el que esperaban.',
        },
        {
          pieza: 'sumador',
          texto: 'La suma tarda dos ciclos. Sale con un 10 y F0 la recoge, porque es la que esperaba.',
        },
        {
          pieza: 'multiplicador',
          texto:
            'Bastante después termina la división y sale con un 8. La recoge el búfer de guardado. F0 la ve pasar y no la toma.',
        },
      ],
    },
  ],
};

export default lamina;
