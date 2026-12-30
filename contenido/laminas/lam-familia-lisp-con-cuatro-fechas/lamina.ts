import type { Lamina } from '#dominio/anatomia/lamina.ts';

const evolucion = (lugar: string) => ({ recurso: '05-1993-steele-gabriel-hopl2-evolution-of-lisp', lugar });
const articulo = (lugar: string) => ({
  recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions',
  lugar,
});
const historia = (lugar: string) => ({ recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar });
const libro = (lugar: string) => ({ recurso: '05-1990-steele-common-lisp-the-language-2ed-html', lugar });
const scheme = (lugar: string) => ({
  recurso: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report',
  lugar,
});

const lamina: Lamina = {
  id: 'lam-familia-lisp-con-cuatro-fechas',
  titulo: 'Seis Lisp y sus fechas',
  pregunta:
    '¿Cuándo empieza un lenguaje: cuando se piensa, cuando funciona, cuando se escribe o cuando lo usan otros?',
  omite: [
    'Hubo muchos más. Aquí están los que cuenta el capítulo.',
    'Donde falta una fecha es porque las fuentes citadas no la dan, o porque eso no llegó a pasar. No se ha puesto ninguna a ojo.',
    'Las líneas dicen de cuál salió cada uno. Unos Lisp copiaban de otros sin parar, y esas copias no se dibujan.',
    'Donde dos fechas caen casi en el mismo sitio, una se ha corrido un poco. Vale el número que lleva escrito.',
    'La ficha de usar MacLisp no lleva número. Las fuentes dicen «finales de los sesenta», sin más.',
  ],
  fuentes: [
    evolucion('pp. 6 a 20, 22 a 45, 53, 54 y 56, y la bibliografía'),
    historia('pp. 2 a 10'),
    articulo('pp. 1 a 4, 14, 17 y 21'),
    libro('nodos 2, 6, 64 y 90'),
    scheme('pp. 1, 13 y 51'),
  ],
  piezas: [
    {
      id: 'lisp',
      padre: null,
      nombre: 'LISP',
      categoria: 'implementacion',
      queEs: 'El de McCarthy, para la IBM 704.',
      porQue: 'Hacía falta un lenguaje para programas que razonan con frases, y FORTRAN no servía.',
      sinElla: 'No habría ninguno de los demás.',
      cifras: [
        {
          nombre: 'Se piensa',
          valor: 'de 1956 a 1958',
          categoria: 'observacion',
          cita: historia('pp. 2 a 6'),
        },
        {
          nombre: 'Se empieza a hacer',
          valor: 'otoño de 1958',
          categoria: 'observacion',
          cita: historia('p. 7'),
        },
        { nombre: 'Se publica', valor: 'abril de 1960', categoria: 'observacion', cita: articulo('p. 1') },
        {
          nombre: 'Lo usan otros',
          valor: 'de 1960 a 1965',
          categoria: 'observacion',
          cita: evolucion('p. 6'),
        },
      ],
      detalle: [
        'Norma no tuvo. Quien quería uno en su máquina se lo hacía, y hasta 1965 salían casi iguales.',
      ],
    },
    {
      id: 'maclisp',
      padre: null,
      nombre: 'MacLisp',
      categoria: 'implementacion',
      queEs: 'El del laboratorio de inteligencia artificial del MIT.',
      porQue:
        'La PDP-10 guardaba dos direcciones de 18 bits en una palabra de 36, y `cons` volvía a ser una palabra.',
      sinElla: 'Common Lisp se hizo para juntar a los que habían salido de este.',
      cifras: [
        {
          nombre: 'Se usa',
          valor: 'de finales de los sesenta a principios de los ochenta',
          categoria: 'observacion',
          cita: evolucion('p. 7'),
        },
        {
          nombre: 'Manual completo',
          valor: 'abril de 1974',
          categoria: 'observacion',
          cita: evolucion('p. 11'),
        },
      ],
      cita: evolucion('pp. 6 y 7'),
    },
    {
      id: 'interlisp',
      padre: null,
      nombre: 'Interlisp',
      categoria: 'implementacion',
      queEs:
        'El que se hizo en la empresa BBN, y después también en el centro de investigación de Xerox en Palo Alto.',
      porQue: 'Quien lo usaba quería escribir y corregir el programa sin salir de él.',
      cifras: [
        {
          nombre: 'Cambia de nombre',
          valor: '1973',
          matiz: 'antes era BBN Lisp',
          categoria: 'observacion',
          cita: evolucion('p. 6'),
        },
        { nombre: 'Manual', valor: '1974', categoria: 'observacion', cita: evolucion('p. 108') },
        {
          nombre: 'Xerox lo deja',
          valor: '1989',
          categoria: 'observacion',
          cita: evolucion('p. 53'),
        },
      ],
      detalle: [
        'Cuándo se pensó, y cuándo lo usó alguien de fuera por primera vez, no lo dicen las fuentes citadas.',
      ],
      cita: evolucion('pp. 6 y 19'),
    },
    {
      id: 'maquinas-lisp',
      padre: null,
      nombre: 'Las máquinas Lisp',
      ingles: 'Lisp machines',
      categoria: 'implementacion',
      queEs: 'Ordenadores pensados para ejecutar Lisp, con su propio dialecto.',
      porQue: 'Los programas ya no cabían en las direcciones de 18 bits de la PDP-10.',
      cifras: [
        { nombre: 'Empieza el proyecto', valor: '1974', categoria: 'observacion', cita: evolucion('p. 11') },
        {
          nombre: 'Manual',
          valor: 'noviembre de 1978',
          categoria: 'observacion',
          cita: evolucion('p. 109'),
        },
        {
          nombre: 'Se venden',
          valor: 'en la primavera de 1981 había ya dos empresas',
          categoria: 'observacion',
          cita: evolucion('p. 36'),
        },
      ],
      cita: evolucion('pp. 11, 22 y 36'),
    },
    {
      id: 'scheme',
      padre: null,
      nombre: 'Scheme',
      categoria: 'implementacion',
      queEs: 'Un Lisp muy pequeño, con ámbito léxico y llamadas de cola que no gastan pila.',
      porQue:
        'Sussman y Steele querían entender una teoría de Carl Hewitt sobre objetos que se mandan mensajes.',
      cifras: [
        {
          nombre: 'Se piensa y se hace',
          valor: 'otoño de 1975',
          categoria: 'observacion',
          cita: evolucion('p. 33'),
        },
        {
          nombre: 'Primer informe',
          valor: 'diciembre de 1975',
          categoria: 'observacion',
          cita: evolucion('p. 108'),
        },
        {
          nombre: 'Norma',
          valor: 'IEEE 1178-1990',
          matiz: 'impresa en 1991',
          categoria: 'norma',
          cita: evolucion('p. 103'),
        },
      ],
      cita: evolucion('pp. 33 y 34'),
    },
    {
      id: 'common-lisp',
      padre: null,
      nombre: 'Common Lisp',
      categoria: 'implementacion',
      queEs: 'Un Lisp acordado entre varios grupos que hacían cada uno el suyo.',
      porQue: 'Los programas de un laboratorio no funcionaban en el de al lado.',
      cifras: [
        {
          nombre: 'Primera reunión',
          valor: 'abril de 1981',
          categoria: 'observacion',
          cita: evolucion('p. 36'),
        },
        {
          nombre: 'Decisiones tomadas',
          valor: 'principios de 1983',
          matiz: 'casi todas',
          categoria: 'observacion',
          cita: evolucion('p. 41'),
        },
        { nombre: 'El libro', valor: '1984', categoria: 'observacion', cita: libro('nodo 2') },
        {
          nombre: 'Se puede conseguir',
          valor: 'entre 1985 y 1986',
          categoria: 'observacion',
          cita: evolucion('p. 45'),
        },
        {
          nombre: 'Comité para la norma',
          valor: 'diciembre de 1985',
          categoria: 'observacion',
          cita: evolucion('p. 56'),
        },
      ],
      detalle: [
        'En 1993, cuando Steele y Gabriel escriben su historia, la norma de ANSI todavía no ha salido.',
      ],
      cita: evolucion('pp. 36 a 41'),
    },
    {
      id: 'pensado',
      padre: null,
      nombre: 'Pensado',
      categoria: 'ilustracion',
      queEs: 'Cuando alguien tiene claro qué lenguaje quiere, aunque no haya ningún programa que lo ejecute.',
      porQue: 'Es de donde sale lo demás, y también la fecha que menos se apunta.',
    },
    {
      id: 'hecho',
      padre: null,
      nombre: 'Hecho',
      categoria: 'ilustracion',
      queEs: 'Cuando se empieza a escribir el programa que lo ejecuta.',
      porQue: 'Hasta entonces nadie puede probar si lo pensado funciona.',
    },
    {
      id: 'escrito',
      padre: null,
      nombre: 'Escrito',
      categoria: 'ilustracion',
      queEs: 'Cuando sale un texto que lo cuenta entero: un artículo, un manual, un libro o una norma.',
      porQue: 'Con el texto delante, quien no conoce a los autores puede hacerse uno.',
      sinElla: 'Solo se sabría lo que hace el programa que hay.',
    },
    {
      id: 'usado',
      padre: null,
      nombre: 'Usado',
      categoria: 'ilustracion',
      queEs: 'Cuando trabajan con él personas que no lo han hecho.',
      porQue: 'A partir de ahí, cambiarlo es romper los programas de otros.',
    },
  ],
  relaciones: [
    { tipo: 'precede', desde: 'lisp', hacia: 'maclisp', explicacion: 'Con el Lisp de la PDP-6 en medio.' },
    {
      tipo: 'precede',
      desde: 'lisp',
      hacia: 'interlisp',
      explicacion: 'Con el de la PDP-1 y BBN Lisp en medio.',
    },
    {
      tipo: 'compite',
      desde: 'maclisp',
      hacia: 'interlisp',
      explicacion: 'Fueron los dos primeros que servían de referencia a los demás.',
    },
    {
      tipo: 'precede',
      desde: 'maclisp',
      hacia: 'maquinas-lisp',
      explicacion: 'Lo hicieron en el mismo laboratorio.',
    },
    {
      tipo: 'necesita',
      desde: 'scheme',
      hacia: 'maclisp',
      explicacion: 'El primer intérprete de Scheme era un programa de MacLisp.',
    },
    {
      tipo: 'alimenta',
      desde: 'scheme',
      hacia: 'common-lisp',
      explicacion: 'Llevaba seis años con ámbito léxico cuando Common Lisp lo puso el primero en su lista.',
    },
    {
      tipo: 'precede',
      desde: 'maclisp',
      hacia: 'common-lisp',
      explicacion: 'Los grupos que se juntaron estaban haciendo sucesores suyos.',
    },
    {
      tipo: 'alimenta',
      desde: 'maquinas-lisp',
      hacia: 'common-lisp',
      explicacion: 'De aquí vinieron los parámetros opcionales, entre otras cosas.',
    },
    {
      tipo: 'precede',
      desde: 'pensado',
      hacia: 'hecho',
      explicacion: 'Con LISP pasaron dos años. En Scheme fue a la vez.',
    },
    {
      tipo: 'precede',
      desde: 'usado',
      hacia: 'escrito',
      explicacion: 'Así fue en MacLisp. En Common Lisp el libro salió antes que casi todos los programas.',
    },
    {
      tipo: 'necesita',
      desde: 'common-lisp',
      hacia: 'escrito',
      explicacion: 'Es un acuerdo entre varios, y lo que tienen todos en común es el libro.',
    },
  ],
  recorridos: [
    {
      id: 'separarse-y-juntarse',
      titulo: 'Separarse y volver a juntarse',
      pasos: [
        { pieza: 'lisp', texto: 'Hasta 1965 había muchos y eran casi el mismo.' },
        {
          pieza: 'maclisp',
          texto: 'El del MIT crece por su lado, y lleva años usándose cuando alguien escribe el manual.',
        },
        { pieza: 'interlisp', texto: 'El de BBN también. En 1973 se le une Xerox y cambia de nombre.' },
        { pieza: 'maquinas-lisp', texto: 'Del MIT sale otra rama en 1974, con ordenador propio.' },
        { pieza: 'scheme', texto: 'Y otra más en 1975, pequeña, para entender una idea.' },
        {
          pieza: 'common-lisp',
          texto:
            'En 1981 empiezan a acordar uno común los que venían de MacLisp, y les llegan hilos de tres.',
        },
      ],
    },
    {
      id: 'cuatro-direcciones',
      titulo: 'La reunión de abril de 1981',
      pasos: [
        {
          pieza: 'interlisp',
          texto: 'Quien paga quiere saber hacia dónde van. Los de Interlisp se presentan como un solo grupo.',
        },
        {
          pieza: 'maclisp',
          texto:
            'Los que vienen de MacLisp salen uno a uno a contar su plan. Son cuatro, y van a sitios distintos.',
        },
        {
          pieza: 'common-lisp',
          texto:
            'En los meses siguientes se ponen a hacer uno entre los cuatro, y a principios de 1983 está casi todo decidido.',
        },
        {
          pieza: 'common-lisp',
          texto:
            'En 1984 sale el libro. El nombre es nuevo, porque con NIL o con Spice Lisp el mérito parecería de uno solo de los grupos.',
        },
      ],
    },
    {
      id: 'un-dato-de-menos',
      titulo: 'Llamar con un dato de menos',
      pasos: [
        {
          pieza: 'lisp',
          texto:
            '`F` espera tres datos y devuelve la lista con los tres. Se la llama con dos, y las reglas de 1960 no dicen qué pasa.',
        },
        { pieza: 'interlisp', texto: 'El que falta vale `NIL`, y sigue.' },
        { pieza: 'maclisp', texto: 'Tres son tres, y con dos es un error.' },
        {
          pieza: 'maquinas-lisp',
          texto: 'Sigue si quien escribió `F` puso `&OPTIONAL` delante del tercero, y si no, es un error.',
        },
        {
          pieza: 'scheme',
          texto: 'Es un error. Una función escrita con tres nombres recibe tres datos, ni más ni menos.',
        },
        { pieza: 'common-lisp', texto: 'Lo mismo que en las máquinas Lisp, de donde copió el `&OPTIONAL`.' },
      ],
    },
    {
      id: 'de-quien-es-la-x',
      titulo: 'La misma función, llamada en cinco sitios',
      pasos: [
        {
          pieza: 'lisp',
          texto: 'Una función devuelve `X`, que no es suya. En 1960 sale la de quien la llama, un 2.',
        },
        { pieza: 'maclisp', texto: 'Con el intérprete de MacLisp, igual.' },
        {
          pieza: 'maclisp',
          texto: 'Compilada, otra cosa. Las variables de quien llama son solo suyas, y desde aquí no se ven.',
        },
        {
          pieza: 'maquinas-lisp',
          texto: 'Sale el 1 si al guardar la función se escribe a mano que se lleve la `X`.',
        },
        { pieza: 'scheme', texto: 'Sale el 1 siempre. Es la `X` que rodea a la función donde está escrita.' },
        { pieza: 'common-lisp', texto: 'También el 1, con el intérprete y con el compilador.' },
      ],
    },
    {
      id: 'recorrer-una-lista',
      titulo: 'Hacer lo mismo con cada elemento de una lista',
      pasos: [
        {
          pieza: 'interlisp',
          texto: 'Primero la lista y después la función, como en el Lisp del principio.',
        },
        {
          pieza: 'maclisp',
          texto: 'Al revés. Un programa traído de Interlisp toma aquí la lista por la función.',
        },
        { pieza: 'common-lisp', texto: 'Se queda con el orden de MacLisp.' },
        { pieza: 'scheme', texto: 'El mismo orden, y con otro nombre.' },
      ],
    },
    {
      id: 'una-errata',
      titulo: 'Escribir `ESLE` donde iba `ELSE`',
      pasos: [
        {
          pieza: 'interlisp',
          texto: '`ESLE` no es el nombre de nada. En vez de pararse, lo compara con los que conoce.',
        },
        {
          pieza: 'interlisp',
          texto: 'El que más se parece es `ELSE`. Lo cambia en el programa, y también en el archivo.',
        },
        {
          pieza: 'maclisp',
          texto: 'Aquí da un error, y para corregirlo hay que volver al archivo donde está escrito.',
        },
      ],
    },
    {
      id: 'una-sola-fecha',
      titulo: 'Ponerlos en orden por una sola fecha',
      pasos: [
        { pieza: 'pensado', texto: 'De tres no se sabe. Van LISP, Scheme y Common Lisp.' },
        { pieza: 'hecho', texto: 'Las máquinas Lisp se ponen segundas, y Common Lisp se cae de la lista.' },
        { pieza: 'escrito', texto: 'La única que tienen los seis.' },
        { pieza: 'usado', texto: 'MacLisp adelanta a las máquinas Lisp por más de diez años.' },
        {
          pieza: 'escrito',
          texto:
            'Y si solo valiera una norma votada, el más antiguo sería Scheme, y LISP no habría empezado.',
        },
      ],
    },
  ],
};

export default lamina;
