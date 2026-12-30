import type { Lamina } from '#dominio/anatomia/lamina.ts';

const evolucion = (lugar: string) => ({ recurso: '05-1993-steele-gabriel-hopl2-evolution-of-lisp', lugar });
const articulo = (lugar: string) => ({
  recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions',
  lugar,
});
const historia = (lugar: string) => ({ recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar });
const libro = (lugar: string) => ({ recurso: '05-1990-steele-common-lisp-the-language-2ed-html', lugar });

const lamina: Lamina = {
  id: 'lam-familia-lisp-con-cuatro-fechas',
  titulo: 'Seis Lisp y sus fechas',
  pregunta:
    '¿Cuándo empieza un lenguaje: cuando se piensa, cuando funciona, cuando se escribe su norma o cuando lo usan otros?',
  omite: [
    'Hubo muchos más. Aquí están los que cuenta el capítulo.',
    'Donde falta una fecha es porque las fuentes citadas no la dan, o porque eso no llegó a pasar. No se ha puesto ninguna a ojo.',
    'Las líneas dicen de cuál salió cada uno. Unos Lisp copiaban de otros sin parar, y esas copias no se dibujan.',
  ],
  fuentes: [evolucion('pp. 6, 7, 11, 33 a 41, 54 y 56'), historia('pp. 2 a 9'), libro('nodo 2')],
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
      ],
      detalle: [
        'Cuándo se pensó, y cuándo lo usó alguien de fuera por primera vez, no lo dicen las fuentes citadas.',
      ],
      cita: evolucion('pp. 6 y 19'),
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
        { nombre: 'Primer informe', valor: '1975', categoria: 'observacion', cita: evolucion('p. 34') },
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
          categoria: 'observacion',
          cita: evolucion('p. 41'),
        },
        { nombre: 'El libro', valor: '1984', categoria: 'observacion', cita: libro('nodo 2') },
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
  ],
  recorridos: [
    {
      id: 'separarse-y-juntarse',
      titulo: 'Separarse y volver a juntarse',
      pasos: [
        { pieza: 'lisp', texto: 'Hasta 1965 había muchos y eran casi el mismo.' },
        { pieza: 'maclisp', texto: 'El del MIT crece por su lado.' },
        { pieza: 'interlisp', texto: 'El de BBN y Xerox, por el suyo.' },
        { pieza: 'maquinas-lisp', texto: 'Del MIT sale otra rama, con ordenador propio.' },
        { pieza: 'scheme', texto: 'Y otra más, pequeña, para entender una idea.' },
        { pieza: 'common-lisp', texto: 'En 1981 empiezan a acordar uno común los que venían de MacLisp.' },
      ],
    },
  ],
};

export default lamina;
