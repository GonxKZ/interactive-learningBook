import type { Lamina } from '#dominio/anatomia/lamina.ts';

const kocher = (lugar: string) => ({ recurso: 'kocher-2019-spectre', lugar });

const lamina: Lamina = {
  id: 'lam-ataque-spectre-v1',
  titulo: 'La variante 1 de Spectre, pieza a pieza',
  pregunta: '¿Por dónde sale un dato que ninguna instrucción ha llegado a entregar?',
  omite: [
    'Es un esquema de la memoria, y los tamaños no guardan proporción. Entre dos casillas del segundo array hay 4096 bytes.',
    'Dibuja una sola caché. En un procesador de verdad hay varias, una detrás de otra.',
    'No cuenta cómo se consigue que el predictor falle justo cuando interesa, ni qué hace falta para repetirlo con cada byte.',
  ],
  fuentes: [kocher('§I.B, pág. 2'), kocher('§IV, págs. 5 y 6')],
  piezas: [
    {
      id: 'victima',
      padre: null,
      nombre: 'El programa víctima',
      ingles: 'victim',
      categoria: 'ilustracion',
      queEs:
        'Un programa correcto, con un secreto en su memoria y una función a la que se puede llamar desde fuera con un índice.',
      porQue:
        'El ataque no entra en él ni lo modifica. Le pide algo que él hace para cualquiera, y deja que el procesador se adelante.',
      cita: kocher('§IV, pág. 5'),
    },
    {
      id: 'comprobacion',
      padre: 'victima',
      nombre: 'La comprobación',
      ingles: 'bounds check',
      categoria: 'norma',
      queEs: '`if (x < array1_size)`. Rechaza los índices que se salen de `array1`.',
      porQue: 'Es la que impide que quien llama elija qué dirección se lee.',
      sinElla: 'No haría falta ningún ataque. Bastaría con pedir el índice del secreto.',
      cita: kocher('Listing 1, pág. 5'),
    },
    {
      id: 'limite',
      padre: 'victima',
      nombre: '`array1_size`',
      categoria: 'ilustracion',
      queEs: 'El número con el que se compara el índice.',
      porQue:
        'Si no está en la caché, el resultado de la comprobación tarda cientos de ciclos, y durante ese rato el procesador sigue adelante por su cuenta.',
      sinElla:
        'Con el límite a mano, la comprobación se resolvería enseguida y casi no habría rato que aprovechar.',
      cita: kocher('§IV, pág. 6'),
    },
    {
      id: 'array1',
      padre: 'victima',
      nombre: '`array1`',
      categoria: 'ilustracion',
      queEs: 'Los datos que la función deja consultar.',
      porQue:
        'Con un índice demasiado grande, `array1[x]` deja de ser uno de ellos y cae en otra parte de la memoria del programa.',
      cita: kocher('§IV, pág. 5'),
    },
    {
      id: 'secreto',
      padre: 'victima',
      nombre: 'El secreto',
      ingles: 'secret byte',
      categoria: 'ilustracion',
      queEs: 'Un byte de la memoria de la víctima que la función no entrega a nadie.',
      porQue:
        'Es de la víctima, y ella tiene permiso para leerlo. Por eso el procesador no pone ninguna pega.',
      cita: kocher('§IV, pág. 6'),
    },
    {
      id: 'array2',
      padre: 'victima',
      nombre: '`array2`',
      categoria: 'ilustracion',
      queEs:
        'Un segundo array, que se consulta en la posición que diga el valor leído del primero, multiplicado por 4096.',
      porQue:
        'Convierte un valor en una dirección. A cada valor posible del byte le toca una línea distinta, y basta con saber cuál se ha leído.',
      sinElla: 'El byte se leería y se tiraría sin que quedase nada fuera del núcleo que dependiera de él.',
      cifras: [
        {
          nombre: 'Casillas',
          valor: '256, una por cada valor de un byte',
          categoria: 'ilustracion',
          cita: kocher('§I.B, pág. 2'),
        },
      ],
      cita: kocher('§I.B, pág. 2'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo del procesador',
      categoria: 'implementacion',
      queEs: 'Donde se ejecuta la víctima. Adivina, se adelanta y deshace lo que sobra.',
      porQue: 'Hace lo mismo que con cualquier otro programa, y sus resultados son los correctos.',
      capitulo: 'fuera-de-orden',
      cita: kocher('§II, págs. 3 y 4'),
    },
    {
      id: 'predictor',
      padre: 'nucleo',
      nombre: 'Predictor de saltos',
      ingles: 'branch predictor',
      categoria: 'implementacion',
      queEs:
        'Dice por dónde seguir mientras la comprobación no tiene resultado, según lo que pasó las veces anteriores.',
      porQue: 'Si casi todos los índices han sido buenos, apostará por que este también lo es.',
      sinElla: 'El núcleo esperaría al resultado, y la lectura prohibida no llegaría a empezar.',
      termino: 'prediccion-de-saltos',
      capitulo: 'prediccion-de-saltos',
      cita: kocher('§II.C, pág. 3'),
    },
    {
      id: 'transitorias',
      padre: 'nucleo',
      nombre: 'Las instrucciones transitorias',
      ingles: 'transient instructions',
      categoria: 'implementacion',
      queEs:
        'Las dos lecturas de detrás de la comprobación, ejecutadas por adelantado y destinadas a tirarse.',
      porQue: 'Sus resultados se tiran, y lo que han traído a la caché se queda.',
      termino: 'ejecucion-especulativa',
      cita: kocher('§II.B, pág. 3'),
    },
    {
      id: 'retiro',
      padre: 'nucleo',
      nombre: 'El retiro',
      ingles: 'retirement',
      categoria: 'implementacion',
      queEs: 'Donde el trabajo se da por definitivo o se tira.',
      porQue: 'Garantiza que los registros y la memoria queden como si la apuesta no se hubiera hecho.',
      termino: 'retiro',
      capitulo: 'fuera-de-orden',
      cita: kocher('§II.A, pág. 3'),
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'La caché',
      ingles: 'cache',
      categoria: 'implementacion',
      queEs: 'Copias de las líneas de memoria que se han leído hace poco, las pidiera quien las pidiera.',
      porQue:
        'Al deshacer una apuesta fallida no se toca. Una línea de más no cambia ningún resultado, solo el tiempo.',
      sinElla: 'Todas las lecturas tardarían lo mismo, y mirar el reloj no serviría de nada.',
      capitulo: 'cache',
      cita: kocher('§II.D, pág. 4'),
    },
    {
      id: 'atacante',
      padre: null,
      nombre: 'Quien ataca',
      ingles: 'attacker',
      categoria: 'ilustracion',
      queEs:
        'Un programa que puede llamar a la función de la víctima y cronometrar lecturas de líneas que comparte con ella.',
      porQue: 'No lee el secreto en ningún momento. Lo deduce.',
      cita: kocher('§III, pág. 5'),
    },
    {
      id: 'reloj',
      padre: 'atacante',
      nombre: 'El reloj',
      ingles: 'timer',
      categoria: 'implementacion',
      queEs: 'Lo que mide cuánto tarda cada una de las 256 líneas de `array2`.',
      porQue: 'La que tarde poco es la que se ha leído, y su número es el byte.',
      sinElla: 'La huella estaría en la caché, sin que nadie pudiera verla.',
      termino: 'canal-lateral',
      cita: kocher('§II.E, pág. 4'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'comprobacion',
      hacia: 'limite',
      explicacion: 'Sin ese número no hay resultado.',
    },
    {
      tipo: 'protege',
      desde: 'comprobacion',
      hacia: 'secreto',
      explicacion: 'En el orden del programa, ningún índice llega hasta él.',
    },
    {
      tipo: 'precede',
      desde: 'array1',
      hacia: 'secreto',
      explicacion: 'Está más adelante en la misma memoria, y un índice grande lo alcanza.',
    },
    {
      tipo: 'controla',
      desde: 'predictor',
      hacia: 'transitorias',
      explicacion: 'Decide que se ejecuten antes de que la comprobación acabe.',
    },
    {
      tipo: 'espera',
      desde: 'retiro',
      hacia: 'comprobacion',
      explicacion: 'Nada de lo que va detrás es definitivo hasta que se resuelve.',
    },
    {
      tipo: 'alimenta',
      desde: 'secreto',
      hacia: 'transitorias',
      explicacion: 'La primera de las dos lecturas trae el byte a un registro.',
    },
    {
      tipo: 'transforma',
      desde: 'secreto',
      hacia: 'array2',
      explicacion: 'Multiplicado por 4096, el byte es la posición que se lee.',
    },
    {
      tipo: 'alimenta',
      desde: 'array2',
      hacia: 'cache',
      explicacion: 'La línea leída se queda en la caché.',
    },
    {
      tipo: 'invalida',
      desde: 'retiro',
      hacia: 'transitorias',
      explicacion: 'Tira sus resultados cuando la apuesta sale mal.',
    },
    { tipo: 'describe', desde: 'reloj', hacia: 'cache', explicacion: 'Dice qué línea estaba y cuáles no.' },
    {
      tipo: 'controla',
      desde: 'atacante',
      hacia: 'comprobacion',
      explicacion: 'Elige el índice con el que se llama a la función.',
    },
    {
      tipo: 'controla',
      desde: 'atacante',
      hacia: 'predictor',
      explicacion: 'Las llamadas que hace antes, con índices buenos, le enseñan qué esperar.',
    },
  ],
  recorridos: [
    {
      id: 'cuatro-tiempos',
      titulo: 'Los cuatro tiempos del ataque',
      pasos: [
        {
          pieza: 'predictor',
          texto:
            'Entrenar. La función se llama muchas veces con índices buenos, y el predictor aprende que la comprobación se pasa.',
        },
        { pieza: 'cache', texto: 'Vaciar. El límite y las líneas de `array2` salen de la caché.' },
        {
          pieza: 'comprobacion',
          texto:
            'Provocar. Llega un índice que se sale. La comparación espera el límite, que viene de la memoria principal.',
        },
        {
          pieza: 'transitorias',
          texto: 'Mientras tanto, el núcleo hace caso al predictor y ejecuta las dos lecturas.',
        },
        { pieza: 'secreto', texto: 'La primera cae en un byte que la función no debía entregar.' },
        {
          pieza: 'array2',
          texto: 'La segunda usa ese byte para elegir una línea, y la línea viene a la caché.',
        },
        {
          pieza: 'retiro',
          texto: 'Llega el límite, la apuesta era mala y se tira todo. En los registros no queda nada.',
        },
        { pieza: 'reloj', texto: 'Medir. De las 256 líneas, una tarda poco. Su número es el byte.' },
      ],
    },
    {
      id: 'que-ve-cada-uno',
      titulo: 'Qué ve cada uno',
      pasos: [
        {
          pieza: 'victima',
          texto: 'Le han pedido un índice malo y lo ha rechazado. Para ella no ha pasado nada.',
        },
        { pieza: 'nucleo', texto: 'Ha fallado una predicción, como tantas veces, y la ha corregido.' },
        { pieza: 'cache', texto: 'Tiene una línea más. No sabe quién la pidió ni si hacía falta.' },
        { pieza: 'atacante', texto: 'No ha leído ninguna dirección prohibida. Ha mirado un reloj.' },
      ],
    },
  ],
};

export default lamina;
