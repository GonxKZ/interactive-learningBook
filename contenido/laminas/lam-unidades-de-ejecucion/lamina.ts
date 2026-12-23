import type { Lamina } from '#dominio/anatomia/lamina.ts';

const GYRLING = '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers';
const OSTEP = '03-libro-2023-ostep-26-threads-intro';
const ZEN4 = 'amd-2023-sog-zen4-57647';
const CPP = '07-spec-2023-wg21-cpp23-n4950';

const lamina: Lamina = {
  id: 'lam-unidades-de-ejecucion',
  titulo: 'Un programa con todo a la vez, parado en un instante',
  pregunta: '¿Qué guarda cada cosa que se puede ejecutar, y quién decide cuándo se para?',
  omite: [
    'Ningún programa sensato junta todo esto. Se han puesto en el mismo para poder compararlos.',
    'Los tamaños no están a escala. La pila de un hilo reserva 8 MiB, y el marco de la corutina ocupa 40 bytes.',
    'Se dibuja un núcleo de los ocho que tiene el procesador de las medidas.',
    'Los costes se tomaron a 1,4 GHz, con el portátil ahorrando batería. Sirven para compararlos entre sí.',
  ],
  fuentes: [
    { recurso: GYRLING, lugar: 'diapositivas 6, 7 y 12 a 17' },
    { recurso: OSTEP, lugar: '§26, pp. 1 y 2, figura 26.1' },
    { recurso: ZEN4, lugar: '§2.14, tabla 4, p. 45' },
  ],
  piezas: [
    {
      id: 'nucleo',
      padre: null,
      nombre: 'Un núcleo del procesador',
      ingles: 'core',
      categoria: 'implementacion',
      queEs: 'El sitio donde se ejecutan las instrucciones. Tiene las cachés y las unidades de cálculo.',
      porQue: 'Sin un sitio donde ejecutarse, nada de lo demás avanza.',
      sinElla: 'Todo lo que hay en la memoria se quedaría como está.',
      termino: 'nucleo-de-procesador',
    },
    {
      id: 'nucleo/hermano-0',
      padre: 'nucleo',
      nombre: 'Un hilo hardware, ocupado',
      ingles: 'hardware thread',
      categoria: 'implementacion',
      queEs: 'Un juego de registros. Ahora mismo tiene los del hilo A.',
      porQue: 'Con dos juegos, el núcleo puede ir ejecutando instrucciones de dos hilos a la vez.',
      sinElla: 'El núcleo se pararía entero cada vez que su único hilo esperase a la memoria.',
      detalle: [
        'Comparte con su hermano las cachés y las unidades de cálculo. La cola de escrituras se parte por la mitad.',
        'Nadie decide un cambio. El núcleo mezcla las instrucciones de los dos en cada ciclo.',
      ],
      termino: 'hilo-hardware',
      cita: { recurso: ZEN4, lugar: '§2.14, tabla 4, p. 45' },
    },
    {
      id: 'nucleo/hermano-1',
      padre: 'nucleo',
      nombre: 'El otro, libre',
      categoria: 'implementacion',
      queEs: 'Otro juego de registros. Linux lo ve como un procesador más y puede poner aquí al hilo B.',
      porQue: 'Aprovecha lo que el primero deja sin usar.',
      termino: 'hilo-hardware',
    },
    {
      id: 'planificador',
      padre: null,
      nombre: 'El planificador del sistema',
      ingles: 'scheduler',
      categoria: 'implementacion',
      queEs: 'La parte del núcleo del sistema operativo que decide qué hilo va en cada procesador.',
      porQue: 'Hay más hilos que procesadores, y alguno podría no soltar nunca el suyo.',
      sinElla: 'Un hilo que no quisiera parar se quedaría el procesador para siempre.',
      detalle: ['Conoce a los hilos A y B. De las fibras, las corutinas y las tareas no sabe nada.'],
      termino: 'planificador',
      capitulo: 'planificacion',
    },
    {
      id: 'proceso',
      padre: null,
      nombre: 'El proceso',
      ingles: 'process',
      categoria: 'implementacion',
      queEs: 'Un programa en marcha, con su memoria. Lo de dentro lo ven todos sus hilos.',
      porQue: 'Separa este programa de los demás, que no pueden leer nada de aquí.',
      termino: 'proceso',
      capitulo: 'procesos',
    },
    {
      id: 'proceso/hilo-a',
      padre: 'proceso',
      nombre: 'El hilo A, en ejecución',
      ingles: 'thread',
      categoria: 'implementacion',
      queEs: 'Una pila y unos registros que el sistema operativo coloca en un procesador.',
      porQue: 'Es lo que el sistema sabe poner y quitar.',
      sinElla:
        'No avanzaría nada. Las fibras, las corutinas y las tareas necesitan que algún hilo las ejecute.',
      detalle: ['Sus registros están ahora en el núcleo. En la memoria queda su pila.'],
      cifras: [
        {
          nombre: 'Crearlo y esperarlo',
          valor: 'unos 80 µs',
          categoria: 'observacion',
          matiz: 'vacío, a 1,4 GHz',
        },
      ],
      termino: 'hilo',
      cita: { recurso: OSTEP, lugar: '§26, pp. 1 y 2' },
    },
    {
      id: 'proceso/hilo-b',
      padre: 'proceso',
      nombre: 'El hilo B, esperando turno',
      categoria: 'implementacion',
      queEs: 'Otra pila, y otros registros que guarda el núcleo del sistema.',
      porQue: 'Con los registros guardados puede seguir por donde iba en cuanto le toque.',
      cifras: [
        {
          nombre: 'Pasarse el turno y que vuelva',
          valor: 'de 13 a 15 µs',
          categoria: 'observacion',
          matiz: 'los dos en un procesador, a 1,4 GHz',
        },
        {
          nombre: 'Lo mismo entre dos núcleos',
          valor: '1,7 µs',
          categoria: 'observacion',
          matiz: 'sin que ninguno se duerma, a 1,4 GHz',
        },
      ],
      termino: 'cambio-de-contexto',
    },
    {
      id: 'proceso/fibra',
      padre: 'proceso',
      nombre: 'Una fibra a medias',
      ingles: 'fiber',
      categoria: 'implementacion',
      queEs:
        'Una pila y unos registros guardados, sin hilo. Aquí está el fotograma, esperando a sus animaciones.',
      porQue: 'El trabajo se para y el hilo se va a hacer otro.',
      sinElla: 'El hilo A se quedaría parado con él.',
      detalle: [
        'Decide pararse su propio código. Nadie le quita el turno.',
        'Puede esperar desde el fondo de muchas llamadas, porque la pila se queda como estaba.',
      ],
      cifras: [
        {
          nombre: 'Cambiar de una a otra',
          valor: '23 ns',
          categoria: 'observacion',
          matiz: 'con las quince instrucciones de «hilos», a 1,4 GHz',
        },
        {
          nombre: 'Su pila en el motor del juego',
          valor: '64 o 512 KiB',
          categoria: 'implementacion',
          cita: { recurso: GYRLING, lugar: 'diapositiva 7' },
        },
      ],
      termino: 'fibra',
      cita: { recurso: GYRLING, lugar: 'diapositivas 6 y 13' },
    },
    {
      id: 'proceso/corutina',
      padre: 'proceso',
      nombre: 'Una corutina parada',
      ingles: 'coroutine',
      categoria: 'implementacion',
      queEs: 'Un marco con las variables que va a volver a usar y por dónde iba.',
      porQue: 'Guardar cuarenta bytes permite tener un millón a medias.',
      sinElla: 'Haría falta una pila entera para cada espera.',
      detalle: [
        'Solo puede pararse en su propio cuerpo. Lo que hubiera en la pila de una función llamada desde ella se perdería.',
        'Qué va en el marco lo decide el compilador, y no todos guardan lo mismo.',
      ],
      cifras: [
        {
          nombre: 'Reanudarla y que se pare otra vez',
          valor: 'entre 5 y 8 ns',
          categoria: 'observacion',
          matiz: 'a 1,4 GHz',
        },
      ],
      capitulo: 'corutinas-en-cpp',
      cita: { recurso: 'wg21-2018-n4775-coroutines', lugar: '§11.4.4, p. 10' },
    },
    {
      id: 'proceso/cola',
      padre: 'proceso',
      nombre: 'La cola de tareas',
      categoria: 'implementacion',
      queEs: 'Trabajos encargados que nadie ha cogido todavía.',
      porQue: 'Quien encarga no tiene que saber quién lo hará ni cuándo.',
      sinElla: 'Habría que crear un hilo por trabajo, y crearlo cuesta más que muchos trabajos.',
    },
    {
      id: 'proceso/cola/tarea',
      padre: 'proceso/cola',
      nombre: 'Una tarea sin empezar',
      ingles: 'task',
      categoria: 'implementacion',
      queEs: 'Una función y sus datos. No tiene pila ni registros, porque no ha empezado.',
      porQue: 'Se puede guardar, contar y repartir como cualquier otro dato.',
      termino: 'tarea',
      cita: { recurso: CPP, lugar: '`[futures.async]`' },
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'nucleo/hermano-1',
      hacia: 'nucleo/hermano-0',
      explicacion: 'Si los dos tienen trabajo, se quitan las unidades de cálculo y la caché el uno al otro.',
    },
    {
      tipo: 'necesita',
      desde: 'proceso/corutina',
      hacia: 'proceso/hilo-a',
      explicacion: 'Para seguir hace falta que un hilo llame a `resume`. Hasta entonces es memoria quieta.',
    },
    {
      tipo: 'controla',
      desde: 'planificador',
      hacia: 'proceso/hilo-b',
      explicacion: 'Lo pondrá en un procesador cuando le toque, y se lo quitará aunque no quiera.',
    },
    {
      tipo: 'controla',
      desde: 'planificador',
      hacia: 'proceso/hilo-a',
      explicacion: 'Puede pararlo en cualquier instrucción para dejar sitio a otro.',
    },
    {
      tipo: 'posee',
      desde: 'nucleo/hermano-0',
      hacia: 'proceso/hilo-a',
      explicacion: 'Los registros de A están ahora mismo en este juego.',
    },
    {
      tipo: 'espera',
      desde: 'proceso/fibra',
      hacia: 'proceso/cola/tarea',
      explicacion: 'El fotograma no puede seguir hasta que alguien haga sus animaciones.',
    },
    {
      tipo: 'alimenta',
      desde: 'proceso/cola',
      hacia: 'proceso/hilo-a',
      explicacion: 'Cuando A acaba lo que tiene entre manos, coge de aquí lo siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'de-mas-a-menos',
      titulo: 'De lo que más pesa a lo que menos',
      pasos: [
        {
          pieza: 'proceso',
          texto:
            'Tiene la memoria entera. Pasar de un proceso a otro cambia lo que significa cada dirección.',
        },
        {
          pieza: 'proceso/hilo-b',
          texto:
            'Una pila y unos registros. Lo para y lo pone en marcha el sistema operativo, y cada vez hay que entrar en él.',
        },
        {
          pieza: 'proceso/fibra',
          texto:
            'También una pila y unos registros. El cambio lo hace el programa y el sistema no se entera.',
        },
        {
          pieza: 'proceso/corutina',
          texto: 'Se queda sin pila. Guarda las variables que van a hacer falta.',
        },
        {
          pieza: 'proceso/cola/tarea',
          texto: 'No guarda nada de una ejecución, porque no ha empezado. Le falta quien la haga.',
        },
      ],
    },
    {
      id: 'quien-lo-para',
      titulo: 'Quién decide que se pare',
      pasos: [
        {
          pieza: 'planificador',
          texto: 'A los hilos los para el sistema operativo, estén en la instrucción que estén.',
        },
        {
          pieza: 'proceso/hilo-a',
          texto: 'Le puede tocar entre leer un contador y guardarlo. De ahí salen las sumas perdidas.',
        },
        {
          pieza: 'proceso/fibra',
          texto:
            'Una fibra se para donde lo dice su código. Si no lo dice, el hilo que la lleva no hace otra cosa.',
        },
        {
          pieza: 'proceso/corutina',
          texto: 'La corutina, también donde lo dice el código, y solo en su propio cuerpo.',
        },
        {
          pieza: 'nucleo/hermano-0',
          texto: 'Los hilos hardware no se turnan. El núcleo mezcla sus instrucciones ciclo a ciclo.',
        },
      ],
    },
  ],
};

export default lamina;
