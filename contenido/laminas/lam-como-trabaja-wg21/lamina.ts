import type { Lamina } from '#dominio/anatomia/lamina.ts';

const HOPL4 = '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020';
const INDICE = '07-spec-2026-wg21-papers-index';
const P0847 = '07-paper-2021-azman-revzin-p0847r7-deducing-this';
const P2900 = '08-paper-2025-berne-p2900r14-contracts';
const P2996 = '08-paper-2025-childers-p2996r13-reflection';
const N5050 = '07-spec-2026-wg21-cpp26-n5050';
const N5051 = '07-spec-2026-wg21-n5051-editors-report';
const N5054 = '07-spec-2026-wg21-cpp29-n5054';
const N5055 = '07-spec-2026-wg21-n5055-editors-report';
const GCC = '07-spec-2026-gcc-cxx-status';
const CLANG = '07-spec-2026-clang-cxx-status';

const lamina: Lamina = {
  id: 'lam-como-trabaja-wg21',
  titulo: 'Por qué manos pasa una propuesta de C++',
  pregunta: '¿Quién decide que una idea sea C++?',
  omite: [
    'Los nombres de quienes dirigen cada grupo, que cambian cada pocos años.',
    'Los demás grupos de estudio. En 2019 había doce, y aquí tienen mesa los tres que se nombran en el capítulo.',
    'El grupo de dirección, que aconseja y no vota.',
    'Las reuniones por internet que hay entre una reunión y otra.',
    'El recuento de casi todas las votaciones. El de una propuesta sin nombre y el de los cuarenta son ejemplos, y los demás números son los que cuenta Stroustrup.',
  ],
  fuentes: [
    { recurso: HOPL4, lugar: 'pp. 18 a 23, 87, 88, 112 y 126 a 128' },
    { recurso: INDICE, lugar: '«P3668R4», «P3856R8», «P0876R24» y «P5000R1»' },
    { recurso: P0847, lugar: '§2, §6.2, §6.5 y §8' },
    { recurso: P2900, lugar: 'p. 1 y «Revision History», pp. 4 a 7' },
    { recurso: P2996, lugar: '«Revision History» y §4.1.1' },
    { recurso: N5055, lugar: '«Core working group polls» y «Library working group polls»' },
    { recurso: N5051, lugar: '«New papers»' },
    { recurso: N5050, lugar: '§6.10.2.2, §15.12, §16.3.2.4, §21.4.1 y el anexo C' },
    { recurso: N5054, lugar: '§12.4.7.2, p. 411, y §24.5.1.7, p. 1227' },
    { recurso: GCC, lugar: 'las filas de P0734R0, P0847R7, P2900R14, P2996R13 y P3668R4' },
    { recurso: CLANG, lugar: 'las mismas filas' },
  ],
  piezas: [
    {
      id: 'papel',
      padre: null,
      nombre: 'El documento P',
      categoria: 'norma',
      queEs: 'La idea por escrito, con su número y su versión.',
      porQue: 'Nadie vota lo que no puede leer con calma antes de la reunión.',
      sinElla: 'No hay propuesta. Las ideas que se cuentan en un pasillo no se votan.',
      termino: 'documento-p',
      cita: { recurso: HOPL4, lugar: 'p. 20' },
    },
    {
      id: 'papel/numero',
      padre: 'papel',
      nombre: 'El número',
      categoria: 'norma',
      queEs: 'El 3668 de P3668R4. No cambia nunca.',
      porQue: 'Así se le puede seguir la pista durante años.',
      cita: { recurso: INDICE, lugar: '«P3668R4»' },
    },
    {
      id: 'papel/version',
      padre: 'papel',
      nombre: 'La versión',
      categoria: 'norma',
      queEs: 'El R4 de P3668R4. Se empieza en R0.',
      porQue: 'Cada vez que un grupo pide cambios sale otra, y hay que saber cuál se votó.',
      cita: { recurso: INDICE, lugar: '«P3668R4»' },
    },
    {
      id: 'estudio',
      padre: null,
      nombre: 'Grupos de estudio',
      categoria: 'norma',
      queEs: 'Donde empiezan las propuestas grandes. Cada uno lleva un tema y se disuelve cuando acaba.',
      porQue: 'Una idea grande necesita gente que solo se dedique a ella.',
      sinElla: 'Las pequeñas ya se los saltan y van directas a los grupos de diseño.',
      cita: { recurso: HOPL4, lugar: 'pp. 19 y 20' },
    },
    {
      id: 'estudio/sg1',
      padre: 'estudio',
      nombre: 'SG1',
      categoria: 'norma',
      queEs: 'Concurrencia y paralelismo.',
      porQue: 'Un fallo entre dos hilos no sale al probar el programa, y hay que saber verlo en el papel.',
      cita: { recurso: HOPL4, lugar: 'pp. 19 y 20' },
    },
    {
      id: 'estudio/sg7',
      padre: 'estudio',
      nombre: 'SG7',
      categoria: 'norma',
      queEs: 'Reflexión y todo lo que se hace al compilar.',
      porQue: 'La reflexión fue su primer encargo, en 2013.',
      cita: { recurso: HOPL4, lugar: 'pp. 19 y 128' },
    },
    {
      id: 'estudio/sg16',
      padre: 'estudio',
      nombre: 'SG16',
      categoria: 'norma',
      queEs: 'Unicode y el tratamiento de texto.',
      porQue: 'Saber de codificaciones es un oficio aparte.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'diseno',
      padre: null,
      nombre: '¿Conviene tenerlo?',
      categoria: 'ilustracion',
      queEs: 'El primer filtro. Se discute si la idea merece la pena y cómo debería usarse.',
      porQue: 'Escribir el texto exacto de algo que nadie quiere sería perder el tiempo.',
      sinElla:
        'Los grupos que repasan el texto tendrían que mirar palabra por palabra también lo que nadie quiere.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'diseno/ewg',
      padre: 'diseno',
      nombre: 'EWG',
      categoria: 'norma',
      queEs: '*Evolution Working Group*. Decide qué novedades del lenguaje siguen adelante.',
      porQue: 'Alguien tiene que mirar que lo nuevo encaje con lo que ya hay.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'diseno/lewg',
      padre: 'diseno',
      nombre: 'LEWG',
      categoria: 'norma',
      queEs: '*Library Evolution Working Group*. Lo mismo para la biblioteca.',
      porQue: 'Una función nueva se diseña de otra manera que una regla del lenguaje.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'texto',
      padre: null,
      nombre: '¿Con qué palabras?',
      categoria: 'ilustracion',
      queEs: 'El segundo filtro. Se repasa frase por frase el texto que irá en la norma.',
      porQue:
        'Quien hace un compilador solo tiene esas palabras. Si se pueden leer de dos maneras, habrá dos compiladores distintos.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'texto/cwg',
      padre: 'texto',
      nombre: 'CWG',
      categoria: 'norma',
      queEs: '*Core Working Group*. Escribe el texto del lenguaje.',
      porQue: 'Conoce los rincones de la norma en los que choca cada cambio.',
      cita: { recurso: HOPL4, lugar: 'p. 19' },
    },
    {
      id: 'texto/lwg',
      padre: 'texto',
      nombre: 'LWG',
      categoria: 'norma',
      queEs: '*Library Working Group*. Escribe el texto de la biblioteca.',
      porQue: 'En el último borrador de C++26, la biblioteca ocupa 1833 páginas, y el lenguaje, 538.',
      cita: { recurso: N5050, lugar: 'pp. 539 a 2371' },
    },
    {
      id: 'pleno',
      padre: null,
      nombre: 'La votación general',
      categoria: 'norma',
      queEs:
        'Al final, la reunión entera vota lo que han preparado los grupos. Hay un voto por organización, y se cuentan aparte los países.',
      porQue: 'Así una empresa que manda a quince personas no tiene quince votos.',
      sinElla: 'El texto se quedaría en propuesta. Solo lo que se vota aquí entra en el borrador.',
      cifras: [
        {
          nombre: 'Asuntos del lenguaje votados en Brno',
          valor: '20',
          categoria: 'observacion',
          matiz: 'junio de 2026',
          cita: { recurso: N5055, lugar: '«Core working group polls»' },
        },
      ],
      cita: { recurso: HOPL4, lugar: 'pp. 20 y 21' },
    },
    {
      id: 'borrador',
      padre: null,
      nombre: 'El borrador',
      categoria: 'norma',
      queEs:
        'La norma entera con lo que se acaba de votar. Los editores la publican unas semanas después de cada reunión.',
      porQue: 'Los compiladores trabajan con él sin esperar a la edición.',
      sinElla: 'Cada equipo programaría la versión de la propuesta que tuviera a mano.',
      termino: 'borrador-de-trabajo',
      cita: { recurso: N5055, lugar: '«New papers»' },
    },
    {
      id: 'paises',
      padre: null,
      nombre: 'Los países',
      categoria: 'norma',
      queEs:
        'Cuando la edición está completa, la votan los organismos de cada país. Pueden mandar comentarios.',
      porQue: 'Es una norma de ISO, y en ISO votan los países.',
      cita: { recurso: INDICE, lugar: '«P3856R4»' },
    },
    {
      id: 'compilador',
      padre: null,
      nombre: 'Los compiladores',
      categoria: 'implementacion',
      queEs:
        'Cada equipo lo programa cuando puede. A veces antes de la votación, porque el comité pide que alguien lo haya probado.',
      porQue: 'Hasta aquí todo es papel.',
      sinElla: 'La novedad existe en la norma y nadie puede usarla.',
      cita: { recurso: P0847, lugar: '§2, «Changes since r3»' },
    },
    {
      id: 'compilador/clang',
      padre: 'compilador',
      nombre: 'Clang',
      categoria: 'implementacion',
      queEs: 'El compilador de LLVM, con la versión desde la que hace lo que pide la carpeta.',
      porQue: 'Su equipo tiene su propio orden, y no coincide con el de GCC.',
      cita: { recurso: CLANG, lugar: '«C++29 implementation status»' },
    },
    {
      id: 'compilador/gcc',
      padre: 'compilador',
      nombre: 'GCC',
      categoria: 'implementacion',
      queEs: 'El compilador de GNU. Lo que está a medias lo deja usar si se le pide con una opción.',
      porQue: 'Es el que compila casi todos los ejemplos del libro.',
      cita: { recurso: GCC, lugar: '«C++26 Language Features»' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'papel/numero',
      hacia: 'papel',
      explicacion: 'Dice de qué propuesta se habla.',
    },
    { tipo: 'describe', desde: 'papel/version', hacia: 'papel', explicacion: 'Dice cuál de sus textos es.' },
    { tipo: 'alimenta', desde: 'papel', hacia: 'estudio', explicacion: 'Si es grande, empieza aquí.' },
    { tipo: 'alimenta', desde: 'papel', hacia: 'diseno', explicacion: 'Si es pequeña, va directa.' },
    {
      tipo: 'alimenta',
      desde: 'estudio/sg1',
      hacia: 'diseno/lewg',
      explicacion: 'Los hilos y los atómicos son casi todos biblioteca.',
    },
    {
      tipo: 'alimenta',
      desde: 'estudio/sg7',
      hacia: 'diseno/ewg',
      explicacion: 'La reflexión cambia el lenguaje.',
    },
    {
      tipo: 'alimenta',
      desde: 'estudio/sg16',
      hacia: 'diseno/lewg',
      explicacion: 'Mucho de lo suyo son funciones y tipos para texto.',
    },
    {
      tipo: 'precede',
      desde: 'diseno/ewg',
      hacia: 'texto/cwg',
      explicacion: 'Con el diseño aceptado, toca escribirlo.',
    },
    {
      tipo: 'precede',
      desde: 'diseno/lewg',
      hacia: 'texto/lwg',
      explicacion: 'Con el diseño aceptado, toca escribirlo.',
    },
    { tipo: 'alimenta', desde: 'texto/cwg', hacia: 'pleno', explicacion: 'Lleva el texto terminado.' },
    { tipo: 'alimenta', desde: 'texto/lwg', hacia: 'pleno', explicacion: 'Lleva el texto terminado.' },
    {
      tipo: 'necesita',
      desde: 'texto',
      hacia: 'diseno',
      explicacion: 'Repasar cada frase es un trabajo largo, y solo se hace con lo que ya ha gustado.',
    },
    { tipo: 'controla', desde: 'pleno', hacia: 'borrador', explicacion: 'Solo entra lo que gana aquí.' },
    {
      tipo: 'acuerda',
      desde: 'paises',
      hacia: 'pleno',
      explicacion: 'Se cuentan aparte, y tiene que salir lo mismo en los dos recuentos.',
    },
    {
      tipo: 'precede',
      desde: 'borrador',
      hacia: 'paises',
      explicacion: 'El último de cada edición se manda a votar.',
    },
    {
      tipo: 'controla',
      desde: 'paises',
      hacia: 'borrador',
      explicacion: 'Sus comentarios obligan a hacer cambios antes de publicar.',
    },
    {
      tipo: 'alimenta',
      desde: 'borrador',
      hacia: 'compilador',
      explicacion: 'Es el texto que siguen los equipos.',
    },
    {
      tipo: 'necesita',
      desde: 'compilador/clang',
      hacia: 'borrador',
      explicacion: 'De ahí saca lo que tiene que hacer.',
    },
    { tipo: 'necesita', desde: 'compilador/gcc', hacia: 'borrador', explicacion: 'Sigue el mismo texto.' },
    {
      tipo: 'necesita',
      desde: 'diseno',
      hacia: 'compilador',
      explicacion: 'A menudo se pide que alguien lo haya programado antes de seguir.',
    },
  ],
  recorridos: [
    {
      id: 'por-los-grupos',
      titulo: 'Una propuesta pasa por todas las mesas',
      pasos: [
        {
          pieza: 'papel',
          texto: 'Alguien escribe su idea, le dan un número y la manda. Es la R0, la primera versión.',
        },
        {
          pieza: 'estudio',
          texto:
            'Como es grande, pasa antes por un grupo que solo lleva ese tema. Le piden cambios, así que el papel que sale de allí ya es la R1.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'EWG discute si C++ la quiere. Vota cada persona que está en la sala. Pongamos que salen 36 a favor y 4 en contra, de sobra para seguir.',
        },
        {
          pieza: 'texto/cwg',
          texto:
            'CWG repasa una a una las palabras que se van a añadir a la norma. Cambia unas cuantas, y por eso lo que sigue adelante es la R2.',
        },
        {
          pieza: 'pleno',
          texto:
            'Vota la reunión entera, y ahora cada organización tiene un solo voto. Si los cuarenta de antes son de veinte organizaciones, puede salir 18 a 2.',
        },
        {
          pieza: 'borrador',
          texto:
            'Los editores copian el texto en el borrador, que se publica unas semanas después de la reunión.',
        },
        {
          pieza: 'paises',
          texto:
            'Cuando la edición está completa la votan los países, que antes de decir que sí pueden pedir cambios.',
        },
        {
          pieza: 'compilador',
          texto: 'Falta que alguien la programe, y mientras aquí ponga «todavía no», nadie puede usarla.',
        },
      ],
    },
    {
      id: 'p0847',
      titulo: 'P0847, de `X& this self` a tu compilador',
      pasos: [
        {
          pieza: 'papel/version',
          texto: 'La R0 pone `this` en medio, entre el tipo del objeto y su nombre, `void f(X& this self)`.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'A Rapperswil, en junio de 2018, llega ya con `this` delante, pero EWG pide que prueben a poner el tipo detrás de los paréntesis.',
        },
        {
          pieza: 'papel',
          texto:
            'La R1 lleva a San Diego, en noviembre, cuatro formas de escribirlo, y al discutirlas se ve que no todas valen para las lambdas.',
        },
        {
          pieza: 'estudio',
          texto:
            'La R2 se queda con `this` delante. A principios de 2019 la mira en Kona EWGI, un grupo previo a EWG, y gusta.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'En Belfast, EWG contesta a la R3 «tiene buena pinta, volved con la redacción y un compilador que lo haga».',
        },
        {
          pieza: 'compilador',
          texto:
            'La R5 ya trae las dos cosas. La han programado en el compilador de EDG, y no ha dado problemas.',
        },
        {
          pieza: 'texto/cwg',
          texto: 'CWG la repasa por teléfono, y con los retoques que pide sale la R7, de julio de 2021.',
        },
        {
          pieza: 'pleno',
          texto: 'Se vota en octubre de ese año, según la fecha que lleva su macro, 202110.',
        },
        { pieza: 'compilador', texto: 'Clang la tiene desde la versión 18, y GCC, desde la 14.' },
      ],
    },
    {
      id: 'dos-papeles',
      titulo: 'Para `turno++` hicieron falta dos papeles',
      pasos: [
        {
          pieza: 'papel',
          texto:
            'P3668 pide que `turno++` se pueda escribir con `= default`. Un mes antes de la reunión de Brno va por la R3.',
        },
        {
          pieza: 'texto/cwg',
          texto: 'Como cambia el lenguaje, el texto lo repasa CWG, y de ahí sale la R4, del 9 de junio.',
        },
        {
          pieza: 'texto/lwg',
          texto:
            'La biblioteca tiene casi cincuenta de esas funciones, y cambiarlas va en otro papel, P3785, que repasa LWG.',
        },
        {
          pieza: 'pleno',
          texto:
            'Se votan en la misma reunión, cada uno en su lista. P3668 es el quinto de veinte, y P3785, el último de diecinueve.',
        },
        { pieza: 'borrador', texto: 'N5054, el borrador del 16 de julio, ya lleva lo de los dos.' },
        { pieza: 'compilador', texto: 'Clang lo tiene desde la versión 24, y GCC, todavía no.' },
      ],
    },
    {
      id: 'comentario-49',
      titulo: 'Un comentario de Estados Unidos que acaba en la norma',
      pasos: [
        {
          pieza: 'paises',
          texto:
            'C++26 está completo y los países lo revisan. El comentario 49 de Estados Unidos pide una función más para la reflexión.',
        },
        {
          pieza: 'papel',
          texto:
            'Se contesta con un papel, como todo lo demás, y en enero de 2026 ese papel, P3856, va por la R4.',
        },
        {
          pieza: 'diseno/lewg',
          texto: 'La función es de la biblioteca, y en febrero la R5 la tienen a la vez LEWG y LWG.',
        },
        {
          pieza: 'texto/lwg',
          texto: 'En marzo salen tres versiones en una semana, y la última, la R8, ya es solo para LWG.',
        },
        { pieza: 'pleno', texto: 'Se vota ese mismo mes, en la última reunión de C++26.' },
        {
          pieza: 'borrador',
          texto:
            '`is_structural_type` está en N5050, el borrador que votan los países para dar por buena la edición.',
        },
      ],
    },
    {
      id: 'consenso',
      titulo: 'Seis a cuatro es mayoría, y no basta',
      pasos: [
        {
          pieza: 'pleno',
          texto:
            'Seis votos a favor y cuatro en contra. En unas elecciones habría ganado, pero aquí hace falta consenso.',
        },
        {
          pieza: 'papel',
          texto: 'Se queda fuera, aunque quien la ha escrito puede volver con otra versión.',
        },
        { pieza: 'pleno', texto: 'Vuelve con la R4, y esta vez salen ocho a dos, que suele bastar.' },
        {
          pieza: 'paises',
          texto:
            'Con esos mismos votos, si los que se oponen son jefes de delegación de algún país, quien convoca la reunión puede decir que no hay consenso.',
        },
      ],
    },
    {
      id: 'cuarenta-votos',
      titulo: 'Una empresa manda a cuarenta personas',
      pasos: [
        {
          pieza: 'diseno/ewg',
          texto:
            'Las cuarenta dicen que sí, y otras diez, cada una de una organización, dicen que no. En un grupo vota cada persona, y salen 40 a 10.',
        },
        {
          pieza: 'pleno',
          texto:
            'En la reunión entera vota cada organización, así que las cuarenta son un solo voto, y salen 1 a 10.',
        },
        {
          pieza: 'paises',
          texto:
            'Lo que dice cada país se cuenta aparte, y los dos recuentos tienen que coincidir. Aquí solo uno ha dicho que sí.',
        },
      ],
    },
    {
      id: 'conceptos',
      titulo: 'Los conceptos pierden en 2016 y entran en C++20',
      pasos: [
        {
          pieza: 'diseno/ewg',
          texto:
            'En febrero de 2016, en Jacksonville, EWG vota a favor de pasar a C++17 los conceptos, que estaban escritos en un documento aparte.',
        },
        {
          pieza: 'pleno',
          texto:
            'Esa misma semana vota la reunión entera. Salen 25 a favor, 31 en contra y 8 abstenciones, y C++17 se publica sin ellos.',
        },
        {
          pieza: 'borrador',
          texto:
            'En 2017 entra, ya para C++20, la parte en la que había acuerdo, con `requires` y `template <Sortable S>`.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'Falta decidir si un concepto puede ir solo, como si fuera un tipo. A mediados de 2018 EWG aprueba por mucho dos respuestas, la P1079 de Stroustrup y la P0745 de Herb Sutter, y las dos no caben en el mismo lenguaje.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'En noviembre pasa una tercera, y ahora sí están casi todos de acuerdo. Pone un `auto` detrás del concepto, `void sort(Sortable auto& x)`.',
        },
        {
          pieza: 'pleno',
          texto:
            'C++20 se vota entero en Praga, en febrero de 2020, con los conceptos dentro. Salen 79 a 0, con una abstención.',
        },
        { pieza: 'compilador', texto: 'GCC y Clang tienen los de C++20 desde la versión 10.' },
      ],
    },
    {
      id: 'contratos',
      titulo: 'Votados en 2018, quitados en 2019 y vueltos a votar en 2025',
      pasos: [
        {
          pieza: 'borrador',
          texto: 'En junio de 2018 entran en el borrador de C++20, escritos `[[expects: n > 0]]`.',
        },
        {
          pieza: 'diseno/ewg',
          texto:
            'Ya fuera de plazo llegan otras maneras de hacerlos, y aunque son docenas, ninguna pone de acuerdo a más gente.',
        },
        { pieza: 'pleno', texto: 'En julio de 2019, P1823 pide quitarlos, y C++20 sale sin ellos.' },
        {
          pieza: 'estudio',
          texto:
            'Se forma un grupo solo para ellos, el SG21, que en 2023 empieza a juntar en P2900 lo que va acordando.',
        },
        {
          pieza: 'papel',
          texto:
            'La R2 los escribe como han quedado, detrás de los parámetros y sin corchetes, `pre(n > 0)`.',
        },
        {
          pieza: 'pleno',
          texto: 'La R14 se vota en febrero de 2025, más de seis años después de la primera vez.',
        },
        { pieza: 'compilador', texto: 'GCC los tiene desde la versión 16, y Clang, todavía no.' },
      ],
    },
    {
      id: 'reflexion',
      titulo: '`^int` acaba siendo `^^int`',
      pasos: [
        {
          pieza: 'estudio/sg7',
          texto:
            'SG7 se formó en 2013 para la reflexión, y diez años después llega P2996, que la escribe con un signo delante, `^int`.',
        },
        {
          pieza: 'compilador/clang',
          texto:
            'Clang ya usa ese signo para otra cosa, los bloques de Apple, que se escriben `^(int n) { … }`.',
        },
        {
          pieza: 'diseno/ewg',
          texto: 'En Wrocław, en 2024, SG7 y EWG votan poner dos, y la R8 ya sale con `^^int`.',
        },
        {
          pieza: 'texto',
          texto: 'Como trae un operador y una biblioteca, la R13 la tienen a la vez CWG y LWG.',
        },
        { pieza: 'borrador', texto: 'Entra en C++26 en junio de 2025, según la fecha que lleva su macro.' },
        {
          pieza: 'compilador',
          texto: 'GCC 16 la tiene si se compila con `-freflection`. Clang, todavía no.',
        },
      ],
    },
    {
      id: 'sin-votar',
      titulo: 'Veinticinco versiones y todavía sin votar',
      pasos: [
        {
          pieza: 'papel/version',
          texto:
            'P0876 pide fibras, que son hilos que se pasan el turno entre ellos. En julio de 2026 va por la R24, y ninguna otra de las que se mueven ese año lleva tantas.',
        },
        {
          pieza: 'texto',
          texto: 'La tienen a la vez CWG y LWG, porque añade cosas al lenguaje y a la biblioteca.',
        },
        {
          pieza: 'pleno',
          texto: 'A finales de septiembre todavía no se había votado, y sigue en las dos mesas.',
        },
      ],
    },
  ],
};

export default lamina;
