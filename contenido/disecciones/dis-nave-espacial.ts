import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct Version {
    int mayor, menor;
    auto operator<=>(const Version&) const = default;
};
`;

const diseccion: Diseccion = {
  id: 'dis-nave-espacial',
  titulo: 'Las seis comparaciones en una línea',
  pregunta: '¿Qué pide cada palabra de `auto operator<=>(const Version&) const = default;`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una versión son dos números, el mayor y el menor. Escribe tú, compilador, cómo se compara con otra, y deduce qué devuelve.',
  tramos: {
    miembros: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 22 }],
    linea: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 54 }],
    'linea/auto': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 9 }],
    'linea/nombre': [{ linea: 3, columna: 10, lineaFinal: 3, columnaFinal: 21 }],
    'linea/nombre/signo': [{ linea: 3, columna: 18, lineaFinal: 3, columnaFinal: 21 }],
    'linea/otra': [{ linea: 3, columna: 22, lineaFinal: 3, columnaFinal: 36 }],
    'linea/const': [{ linea: 3, columna: 38, lineaFinal: 3, columnaFinal: 43 }],
    'linea/default': [{ linea: 3, columna: 44, lineaFinal: 3, columnaFinal: 53 }],
  },
  piezas: [
    {
      id: 'miembros',
      padre: null,
      nombre: 'Los miembros, en su orden',
      categoria: 'norma',
      queEs: 'Los dos números que se van a comparar.',
      porQue:
        'La comparación empieza por el primero. Si es distinto ya está decidido, y si es igual pasa al siguiente.',
      detalle: [
        'Con `int menor, mayor;` compilaría igual y ordenaría mal. La versión 2.1 iría antes que la 1.3.',
      ],
      cita: cpp23('§11.10.1, párr. 5'),
    },
    {
      id: 'linea',
      padre: null,
      nombre: 'La declaración entera',
      ingles: 'defaulted three-way comparison',
      categoria: 'norma',
      queEs: 'Con ella funcionan `<`, `<=`, `>`, `>=`, `==` y `!=` entre dos versiones.',
      porQue: 'Cinco salen de `<=>` y de `==`, y ese `==` viene incluido al pedir `<=>` por defecto.',
      sinElla: 'No habría ninguna. El compilador no compara clases si nadie se lo pide.',
      cita: cpp23('§11.10.1, párr. 4'),
      termino: 'comparacion-por-defecto',
    },
    {
      id: 'linea/auto',
      padre: 'linea',
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'El tipo de lo que devuelve lo deduce el compilador a partir de los miembros.',
      porQue:
        'Con dos `int` sale `std::strong_ordering`. Con un `double` entre ellos saldría `std::partial_ordering`.',
      detalle: [
        'Se puede escribir el tipo en lugar de `auto`, y entonces los miembros tienen que dar para cumplirlo.',
      ],
      cita: cpp23('§11.10.3, párr. 2 y 4'),
      termino: 'categoria-de-orden',
    },
    {
      id: 'linea/nombre',
      padre: 'linea',
      nombre: '`operator<=>`',
      categoria: 'norma',
      queEs: 'El nombre de la función. La palabra `operator` y, pegado, el signo que implementa.',
      porQue: 'Así el compilador sabe que es a esta a la que hay que llamar cuando vea una comparación.',
    },
    {
      id: 'linea/nombre/signo',
      padre: 'linea/nombre',
      nombre: '`<=>`',
      ingles: 'three-way comparison, spaceship operator',
      categoria: 'norma',
      queEs:
        'Un solo operador de tres caracteres. Contesta de una vez si va antes, si es igual o si va después.',
      porQue: 'Con esa respuesta se pueden contestar las demás preguntas sin volver a comparar.',
      detalle: ['Lo llaman «nave espacial» por el dibujo que hacen los tres signos juntos.'],
      cita: { recurso: '07-book-2026-brokken-cpp-annotations', lugar: '§11.7.2' },
    },
    {
      id: 'linea/otra',
      padre: 'linea',
      nombre: '`const Version&`',
      categoria: 'norma',
      queEs:
        'La versión que está a la derecha del signo. No lleva nombre porque el cuerpo no lo escribes tú.',
      porQue: 'Para que el compilador la escriba, los dos operandos tienen que ser de la misma clase.',
      cita: cpp23('§11.10.1, párr. 1'),
    },
    {
      id: 'linea/const',
      padre: 'linea',
      nombre: 'El `const` del final',
      categoria: 'norma',
      queEs: 'La versión de la izquierda, que es `*this`, no se modifica.',
      porQue: 'Comparar no cambia nada, y tiene que funcionar también con versiones constantes.',
      sinElla:
        'No compilaría. En un miembro con `= default`, los dos lados tienen que ser `const Version&`. Como función amiga también puede recibir los dos por valor.',
    },
    {
      id: 'linea/default',
      padre: 'linea',
      nombre: '`= default`',
      categoria: 'norma',
      queEs: 'El cuerpo lo escribe el compilador, comparando los miembros en su orden.',
      porQue: 'Si mañana se añade un miembro, entra en la comparación sin que nadie tenga que acordarse.',
      sinElla: 'Habría que escribir el cuerpo, y además `operator==`, que ya no vendría incluido.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'miembros',
      hacia: 'linea',
      explicacion: 'La comparación recorre lo que se ha declarado arriba, en ese orden.',
    },
    {
      tipo: 'controla',
      desde: 'miembros',
      hacia: 'linea/auto',
      explicacion: 'El tipo que se deduce sale de comparar cada miembro consigo mismo.',
    },
    {
      tipo: 'describe',
      desde: 'linea/nombre',
      hacia: 'linea',
      explicacion: 'Dice qué signo se está definiendo.',
    },
    {
      tipo: 'describe',
      desde: 'linea/nombre/signo',
      hacia: 'linea/nombre',
      explicacion: 'Es el operador que queda implementado.',
    },
    {
      tipo: 'compite',
      desde: 'linea/const',
      hacia: 'linea/otra',
      explicacion: 'Son los dos lados de la comparación. Uno es `*this` y el otro llega como parámetro.',
    },
    {
      tipo: 'necesita',
      desde: 'linea/default',
      hacia: 'linea/const',
      explicacion: 'Sin él, el compilador no acepta escribirla.',
    },
    {
      tipo: 'necesita',
      desde: 'linea',
      hacia: 'linea/default',
      explicacion: 'Es lo que convierte la declaración en una función con cuerpo.',
    },
    {
      tipo: 'alimenta',
      desde: 'miembros',
      hacia: 'linea/default',
      explicacion: 'El cuerpo que escribe el compilador compara estos miembros y ningún otro.',
    },
  ],
  recorridos: [
    {
      id: 'comparar',
      titulo: 'Comparar 2.1 con 1.3',
      pasos: [
        { pieza: 'miembros', texto: 'El primer miembro es `mayor`. Son 2 y 1.' },
        { pieza: 'linea/nombre/signo', texto: '`2 <=> 1` dice «mayor», y con eso está decidido.' },
        { pieza: 'linea/default', texto: 'El `menor` no se mira.' },
        { pieza: 'linea/auto', texto: 'El resultado es un `std::strong_ordering`.' },
      ],
    },
  ],
  fuentes: [
    cpp23('§11.10.1, §11.10.3 y §12.2.2.3'),
    { recurso: '07-book-2026-brokken-cpp-annotations', lugar: '§11.7.2' },
  ],
};

export default diseccion;
