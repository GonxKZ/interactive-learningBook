import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const TIPOS = '09-2026-python-library-stdtypes';
const GLOSARIO = '09-2026-python-glossary';
const EJECUCION = '09-2026-python-executionmodel';

const texto = `it = iter(caja)
while True:
    try:
        x = next(it)
    except StopIteration:
        break
    print(x)
`;

const diseccion: Diseccion = {
  id: 'dis-un-for-por-dentro',
  titulo: 'Lo que hace for x in caja',
  pregunta: '¿Quién sabe por dónde va el recorrido, y quién dice que se ha acabado?',
  gramatica: 'python',
  texto,
  seLee:
    'Pídele a la caja un iterador. Repite sin parar: pídele el siguiente y ponle el nombre x. Si contesta que no hay más, sal del bucle. Si lo ha dado, imprímelo.',
  tramos: {
    pedir: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 16 }],
    'pedir/iterador': [
      { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 3 },
      { linea: 4, columna: 18, lineaFinal: 4, columnaFinal: 20 },
    ],
    'pedir/iter': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 16 }],
    bucle: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 12 }],
    siguiente: [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 21 }],
    'siguiente/x': [
      { linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 10 },
      { linea: 7, columna: 11, lineaFinal: 7, columnaFinal: 12 },
    ],
    'siguiente/next': [{ linea: 4, columna: 13, lineaFinal: 4, columnaFinal: 21 }],
    fin: [
      { linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 9 },
      { linea: 5, columna: 5, lineaFinal: 6, columnaFinal: 14 },
    ],
    'fin/aviso': [{ linea: 5, columna: 12, lineaFinal: 5, columnaFinal: 25 }],
    'fin/salir': [{ linea: 6, columna: 9, lineaFinal: 6, columnaFinal: 14 }],
    cuerpo: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 13 }],
  },
  piezas: [
    {
      id: 'pedir',
      padre: null,
      nombre: 'Pedir el iterador',
      categoria: 'norma',
      queEs: 'Se hace una vez, antes de la primera vuelta.',
      porQue:
        'La lista no lleva apuntado por dónde va nadie. Si lo llevara, dos bucles sobre la misma lista se estorbarían.',
      sinElla: 'No habría a quién pedirle los elementos. `next(caja)` con una lista da un `TypeError`.',
      cita: { recurso: TIPOS, lugar: '«Iterables»' },
    },
    {
      id: 'pedir/iterador',
      padre: 'pedir',
      nombre: '`it`',
      ingles: 'iterator',
      categoria: 'norma',
      queEs: 'El nombre del iterador, el objeto que sabe por dónde va.',
      porQue: 'Hace falta en cada vuelta. En un `for` de verdad también está, pero no tiene nombre.',
      sinElla: 'Llamar a `iter(caja)` en cada vuelta daría un iterador nuevo cada vez, parado en el primero.',
      detalle: [
        'Se refiere a la misma lista que `caja`. Si la lista cambia a mitad del recorrido, él lo nota.',
      ],
      cita: { recurso: GLOSARIO, lugar: '«iterable»' },
    },
    {
      id: 'pedir/iter',
      padre: 'pedir',
      nombre: '`iter(caja)`',
      categoria: 'norma',
      queEs: 'Llama al método `__iter__` de la caja y devuelve lo que este le dé.',
      porQue:
        'Cada tipo sabe cómo se recorre lo suyo. Un diccionario da sus claves, y un archivo, sus líneas.',
      cita: { recurso: TIPOS, lugar: '«Iterables»' },
    },
    {
      id: 'bucle',
      padre: null,
      nombre: '`while True`',
      categoria: 'norma',
      queEs: 'Repite lo que lleva dentro hasta que algo lo saque de ahí.',
      porQue:
        'Nadie le ha preguntado a la caja cuántos elementos tiene. Con un archivo o con un cálculo que no acaba no se podría contestar.',
      sinElla: 'Se vería un elemento y nada más.',
    },
    {
      id: 'siguiente',
      padre: null,
      nombre: 'Pedir el siguiente',
      categoria: 'norma',
      queEs: 'Pide un elemento y liga `x` a él. Pasa en todas las vueltas.',
      porQue: 'Se pide de uno en uno, y así un recorrido larguísimo no obliga a tenerlo todo en la memoria.',
      sinElla: 'El bucle daría vueltas sin avanzar.',
    },
    {
      id: 'siguiente/x',
      padre: 'siguiente',
      nombre: '`x`',
      categoria: 'norma',
      queEs: 'La variable del `for`. En cada vuelta se liga al objeto que toca.',
      porQue: 'Es otro nombre del elemento de la lista, y no una copia.',
      detalle: ['Escribir `x = 0` aquí dentro liga `x` a un 0 y deja la lista como estaba.'],
      termino: 'ligadura-de-nombre',
      cita: { recurso: EJECUCION, lugar: '§4.2.1' },
    },
    {
      id: 'siguiente/next',
      padre: 'siguiente',
      nombre: '`next(it)`',
      categoria: 'norma',
      queEs: 'Llama al método `__next__` del iterador, que da un elemento y avanza.',
      porQue: 'Dar y avanzar van juntos, y nadie puede olvidarse de una de las dos cosas.',
      sinElla: 'No llegaría ningún elemento.',
      cita: { recurso: TIPOS, lugar: '«Iterators»' },
    },
    {
      id: 'fin',
      padre: null,
      nombre: 'Enterarse de que se ha acabado',
      categoria: 'norma',
      queEs:
        '`try` vigila lo que tiene dentro. Si salta la excepción que dice `except`, se ejecuta esto otro.',
      porQue:
        '`next` puede devolver cualquier objeto, también un `None`. No queda ningún valor libre que quiera decir «no hay más», y por eso se avisa con una excepción.',
      sinElla: 'El programa se pararía con un error después del último elemento.',
    },
    {
      id: 'fin/aviso',
      padre: 'fin',
      nombre: '`StopIteration`',
      categoria: 'norma',
      queEs: 'La excepción con la que el iterador dice que no le queda nada.',
      porQue: 'El `for` la recoge sin decir nada, y por eso casi nunca se ve.',
      sinElla: 'El bucle no sabría cuándo parar.',
      detalle: ['Un iterador que la ha lanzado una vez tiene que lanzarla todas las siguientes.'],
      cita: { recurso: TIPOS, lugar: '«Iterators»' },
    },
    {
      id: 'fin/salir',
      padre: 'fin',
      nombre: '`break`',
      categoria: 'norma',
      queEs: 'Sale del `while`, y el programa sigue por debajo.',
      porQue: 'Con `while True` es la única salida normal.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo del `for`',
      categoria: 'norma',
      queEs: 'Lo que habías escrito dentro del `for`.',
      porQue:
        'Está fuera del `try`, y así un `StopIteration` que saliera de aquí no se confunde con el final.',
      sinElla: 'La caja se recorrería sin hacer nada con ella.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'pedir/iter',
      hacia: 'pedir/iterador',
      explicacion: 'Da el iterador, que se queda con el nombre `it`.',
    },
    {
      tipo: 'necesita',
      desde: 'siguiente/next',
      hacia: 'pedir/iterador',
      explicacion: 'Le pide el elemento a él, y él recuerda cuál dio antes.',
    },
    {
      tipo: 'alimenta',
      desde: 'siguiente/next',
      hacia: 'siguiente/x',
      explicacion: 'El objeto que sale se queda con el nombre `x`.',
    },
    {
      tipo: 'alimenta',
      desde: 'siguiente/x',
      hacia: 'cuerpo',
      explicacion: 'El cuerpo trabaja con el elemento de esta vuelta.',
    },
    {
      tipo: 'transforma',
      desde: 'siguiente/next',
      hacia: 'fin/aviso',
      explicacion: 'Cuando no queda nada, en lugar de un elemento sale la excepción.',
    },
    {
      tipo: 'controla',
      desde: 'fin/salir',
      hacia: 'bucle',
      explicacion: 'Lo termina.',
    },
    {
      tipo: 'controla',
      desde: 'fin/aviso',
      hacia: 'fin/salir',
      explicacion: 'Solo se sale si ha llegado este aviso.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Una vuelta con elemento',
      pasos: [
        { pieza: 'siguiente/next', texto: 'Se le pide al iterador el que toca. Lo da y avanza una casilla.' },
        { pieza: 'siguiente/x', texto: 'El elemento recibe el nombre `x`.' },
        { pieza: 'cuerpo', texto: 'Se imprime, y el `while` vuelve a empezar.' },
      ],
    },
    {
      id: 'la-ultima',
      titulo: 'La vuelta en la que no queda nada',
      pasos: [
        { pieza: 'siguiente/next', texto: 'Se le pide otro, y ya no hay. No devuelve nada.' },
        {
          pieza: 'fin/aviso',
          texto: 'Lanza `StopIteration`, y el programa salta al `except`. `x` conserva el último.',
        },
        { pieza: 'fin/salir', texto: 'Se sale del bucle sin pasar por el cuerpo.' },
      ],
    },
  ],
  fuentes: [
    { recurso: TIPOS, lugar: '«Iterables» e «Iterators»' },
    { recurso: GLOSARIO, lugar: '«iterable» e «iterator»' },
  ],
};

export default diseccion;
