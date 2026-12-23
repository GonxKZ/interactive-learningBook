import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const JLS = '09-2026-jls27';

const texto = `static <T> void copia(List<? extends T> de, List<? super T> a) {
`;

const diseccion: Diseccion = {
  id: 'dis-copiar-con-comodines',
  titulo: 'Copiar de una lista a otra más ancha',
  pregunta: '¿Qué listas se pueden pasar a `copia`, y por qué hay dos comodines distintos?',
  gramatica: 'java',
  texto,
  seLee:
    'copia es un método que, para algún tipo T, recibe una lista de algo que es un T y otra en la que cabe un T, y no devuelve nada.',
  tramos: {
    variable: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 11 }],
    devuelve: [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 16 }],
    nombre: [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 22 }],
    de: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 43 }],
    'de/comodin': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 39 }],
    a: [{ linea: 1, columna: 45, lineaFinal: 1, columnaFinal: 62 }],
    'a/comodin': [{ linea: 1, columna: 50, lineaFinal: 1, columnaFinal: 59 }],
  },
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: '`<T>`',
      ingles: 'type parameter',
      categoria: 'norma',
      queEs: 'El tipo que falta por decidir. Lo elige el compilador en cada llamada.',
      porQue: 'Une los dos parámetros. Tiene que haber una `T` que valga para las dos listas.',
      sinElla: 'No habría manera de decir que lo que sale de una cabe en la otra.',
      detalle: [
        'Al copiar de una `List<Integer>` a una `List<Number>` sirven `Integer` y `Number`, y da igual cuál se elija.',
      ],
    },
    {
      id: 'devuelve',
      padre: null,
      nombre: '`void`',
      categoria: 'norma',
      queEs: 'No devuelve nada. El resultado se queda en la lista `a`.',
      porQue: 'El tipo de lo que se devuelve va detrás de los parámetros de tipo y delante del nombre.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`copia`',
      categoria: 'norma',
      queEs: 'El nombre del método.',
      porQue: 'Se llama con `copia(años, números)`, sin decir quién es `T`.',
    },
    {
      id: 'de',
      padre: null,
      nombre: 'La lista de la que se copia',
      categoria: 'norma',
      queEs: 'De aquí solo se saca.',
      porQue: 'Lo que salga, sea del tipo que sea, es un `T`.',
      sinElla: 'No habría nada que copiar.',
    },
    {
      id: 'de/comodin',
      padre: 'de',
      nombre: '`? extends T`',
      ingles: 'upper bound',
      categoria: 'norma',
      queEs: 'Un tipo que no se dice y que es un `T`.',
      porQue: 'Con `T = Number` admite listas de `Integer`, de `Double` y de `Number`.',
      sinElla: 'Con `List<T>` a secas, las dos listas tendrían que ser del mismo tipo.',
      detalle: ['En esta lista el compilador no deja meter nada, salvo `null`.'],
      cita: { recurso: JLS, lugar: '§4.5.1, p. 75' },
    },
    {
      id: 'a',
      padre: null,
      nombre: 'La lista a la que se copia',
      categoria: 'norma',
      queEs: 'Aquí solo se mete.',
      porQue: 'Sea del tipo que sea, un `T` cabe.',
      sinElla: 'No habría dónde dejar la copia.',
    },
    {
      id: 'a/comodin',
      padre: 'a',
      nombre: '`? super T`',
      ingles: 'lower bound',
      categoria: 'norma',
      queEs: 'Un tipo que no se dice y en el que cabe un `T`.',
      porQue:
        'Con `T = Integer` admite listas de `Integer`, de `Number`, de `Object` y de lo demás que tenga por encima.',
      sinElla: 'No se podría copiar una lista de enteros en una de objetos.',
      detalle: ['De esta lista se puede sacar, pero lo que sale es un `Object`.'],
      cita: { recurso: JLS, lugar: '§4.5.1, p. 76' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'variable',
      hacia: 'de/comodin',
      explicacion: 'Pone el techo. De ahí para abajo vale todo.',
    },
    {
      tipo: 'controla',
      desde: 'variable',
      hacia: 'a/comodin',
      explicacion: 'Pone el suelo. De ahí para arriba vale todo.',
    },
    {
      tipo: 'alimenta',
      desde: 'de',
      hacia: 'a',
      explicacion: 'Cada elemento que sale de la primera entra en la segunda.',
    },
    {
      tipo: 'describe',
      desde: 'devuelve',
      hacia: 'nombre',
      explicacion: 'Dice que de la llamada no sale nada.',
    },
  ],
  recorridos: [
    {
      id: 'de-enteros-a-numeros',
      titulo: 'De enteros a números',
      pasos: [
        { pieza: 'de', texto: 'Se pasa una `List<Integer>`.' },
        { pieza: 'a', texto: 'Y una `List<Number>`.' },
        { pieza: 'variable', texto: 'El compilador busca una `T`. Le vale `Number`.' },
        { pieza: 'de/comodin', texto: '`Integer` es un `Number`, y la primera lista se admite.' },
        { pieza: 'a/comodin', texto: 'En una lista de `Number` cabe un `Number`, y la segunda también.' },
      ],
    },
  ],
  fuentes: [{ recurso: JLS, lugar: '§4.5.1, pp. 75 y 76' }],
};

export default diseccion;
