import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const KOWALSKI = '09-1974-kowalski-predicate-logic-as-programming-language';
const lugar = (en: string) => ({ recurso: KOWALSKI, lugar: en });

const diseccion: Diseccion = {
  id: 'dis-clausula-de-junta',
  titulo: 'La segunda cláusula de junta, leída de las dos maneras',
  pregunta: '¿Qué parte es la afirmación, y qué parte es el procedimiento?',
  gramatica: 'txt',
  texto: 'junta([X|R], Y, [X|S]) :- junta(R, Y, S).\n',
  seLee:
    'Juntar una lista que empieza por X y sigue con R, con otra lista Y, da una que empieza por X y sigue con S, si juntar R con Y da S.',
  tramos: {
    cabeza: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 23 }],
    'cabeza/nombre': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    'cabeza/primera': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 12 }],
    'cabeza/segunda': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 15 }],
    'cabeza/resultado': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 22 }],
    si: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 26 }],
    cuerpo: [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 41 }],
    'cuerpo/resto': [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 34 }],
    'cuerpo/lo-que-falta': [{ linea: 1, columna: 39, lineaFinal: 1, columnaFinal: 40 }],
    punto: [{ linea: 1, columna: 41, lineaFinal: 1, columnaFinal: 42 }],
  },
  piezas: [
    {
      id: 'cabeza',
      padre: null,
      nombre: 'La cabeza',
      ingles: 'head',
      categoria: 'ilustracion',
      queEs: 'Lo que la cláusula afirma. Como procedimiento, es su nombre y sus parámetros.',
      porQue: 'Con ella se compara cada llamada. Si se pueden hacer iguales, la cláusula sirve.',
      cita: lugar('§6, p. 570'),
    },
    {
      id: 'cabeza/nombre',
      padre: 'cabeza',
      nombre: '`junta`',
      categoria: 'ilustracion',
      queEs: 'El nombre de la relación entre tres listas.',
      porQue: 'La otra cláusula empieza por el mismo. Son dos casos del mismo procedimiento.',
    },
    {
      id: 'cabeza/primera',
      padre: 'cabeza',
      nombre: '`[X|R]`',
      categoria: 'ilustracion',
      queEs: 'Una lista que empieza por `X` y sigue con `R`, que es otra lista.',
      porQue:
        'Hace dos trabajos. Comprueba que la lista no está vacía y pone nombre a sus dos partes, sin ningún `if`.',
      sinElla: 'Haría falta una función que diera el primero y otra que diera los demás.',
      detalle: ['Con `[a, b]`, `X` es `a` y `R` es `[b]`. Con `[]` no se puede, y se usa la otra cláusula.'],
      cita: lugar('§9, p. 571'),
    },
    {
      id: 'cabeza/segunda',
      padre: 'cabeza',
      nombre: '`Y`',
      categoria: 'ilustracion',
      queEs: 'La segunda lista, que pasa tal cual a la llamada siguiente.',
      porQue: 'No se mira por dentro en ningún momento.',
    },
    {
      id: 'cabeza/resultado',
      padre: 'cabeza',
      nombre: '`[X|S]`',
      categoria: 'ilustracion',
      queEs: 'El resultado empieza por el mismo `X` que la primera lista.',
      porQue: 'Al repetir la letra se dice que son iguales. Nadie copia nada de un sitio a otro.',
      detalle: [
        'Si el resultado es lo que se da, `X` se averigua por aquí. Por eso el programa funciona del revés.',
      ],
      cita: lugar('§10, p. 572'),
    },
    {
      id: 'si',
      padre: null,
      nombre: '`:-`',
      categoria: 'ilustracion',
      queEs: 'Se lee «si».',
      porQue: 'Imita una flecha hacia la izquierda, que es lo que escribe Kowalski.',
      sinElla: 'La cláusula sería un hecho, y diría que cualquier `S` vale.',
      cita: lugar('§2, p. 569'),
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      ingles: 'body',
      categoria: 'ilustracion',
      queEs: 'Lo que tiene que cumplirse. Como procedimiento, las llamadas que hay que hacer.',
      porQue: 'Es la misma relación con una lista más corta, así que acaba llegando a la vacía.',
      sinElla: 'No se sabría nada de `S`.',
      cita: lugar('§6, p. 570'),
    },
    {
      id: 'cuerpo/resto',
      padre: 'cuerpo',
      nombre: '`R`',
      categoria: 'ilustracion',
      queEs: 'Lo que queda de la primera lista al quitarle `X`.',
      porQue: 'Es la incógnita de la cabeza, con la misma letra. Vale lo que valiera allí.',
    },
    {
      id: 'cuerpo/lo-que-falta',
      padre: 'cuerpo',
      nombre: '`S`',
      categoria: 'ilustracion',
      queEs: 'Lo que falta del resultado.',
      porQue: 'La llamada lo rellena, y al hacerlo completa la lista de la cabeza, que ya está entregada.',
    },
    {
      id: 'punto',
      padre: null,
      nombre: 'El punto',
      categoria: 'ilustracion',
      queEs: 'Aquí acaba la cláusula.',
      porQue: 'Una cláusula puede ocupar varias líneas. El final de la línea no quiere decir nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'cabeza',
      hacia: 'cuerpo',
      explicacion: 'La cabeza es cierta cuando lo es el cuerpo.',
    },
    { tipo: 'describe', desde: 'si', hacia: 'cuerpo', explicacion: 'Lo de detrás es una condición.' },
    {
      tipo: 'equivale',
      desde: 'cabeza/primera',
      hacia: 'cabeza/resultado',
      explicacion: 'Las dos listas empiezan por el mismo elemento.',
    },
    {
      tipo: 'alimenta',
      desde: 'cabeza/primera',
      hacia: 'cuerpo/resto',
      explicacion: 'El resto de la lista.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuerpo/lo-que-falta',
      hacia: 'cabeza/resultado',
      explicacion: 'Los elementos que faltan del resultado.',
    },
    {
      tipo: 'alimenta',
      desde: 'cabeza/segunda',
      hacia: 'cuerpo',
      explicacion: 'La segunda lista, sin tocar.',
    },
    {
      tipo: 'controla',
      desde: 'cabeza/nombre',
      hacia: 'cuerpo',
      explicacion: 'El cuerpo llama otra vez a la misma relación.',
    },
    {
      tipo: 'precede',
      desde: 'cuerpo',
      hacia: 'punto',
      explicacion: 'Después del cuerpo no hay más llamadas.',
    },
  ],
  recorridos: [
    {
      id: 'como-procedimiento',
      titulo: 'Como procedimiento, con `junta([a, b], [c], Z)`',
      pasos: [
        { pieza: 'cabeza/primera', texto: '`[a, b]` encaja. `X` pasa a ser `a` y `R`, `[b]`.' },
        { pieza: 'cabeza/segunda', texto: '`Y` es `[c]`.' },
        {
          pieza: 'cabeza/resultado',
          texto: '`Z` ya se sabe a medias: empieza por `a`. Falta `S`.',
        },
        { pieza: 'cuerpo', texto: 'Se llama a `junta([b], [c], S)`, que tiene un elemento menos.' },
        {
          pieza: 'cuerpo/lo-que-falta',
          texto: 'Cuando acaba, `S` es `[b, c]`, y `Z` está completa: `[a, b, c]`.',
        },
      ],
    },
    {
      id: 'como-afirmacion',
      titulo: 'Como afirmación, con `junta(X, Y, [a, b, c])`',
      pasos: [
        { pieza: 'cabeza/resultado', texto: 'Se da el resultado. `X` es `a` y `S`, `[b, c]`.' },
        { pieza: 'cabeza/primera', texto: 'Así que la primera lista empieza por `a`. Falta `R`.' },
        {
          pieza: 'cuerpo',
          texto:
            'Las listas que se buscan son las que juntas dan `[b, c]`. Hay tres maneras, y el motor las encuentra todas.',
        },
      ],
    },
  ],
  fuentes: [lugar('§5 a §10, pp. 570 a 572')],
};

export default diseccion;
