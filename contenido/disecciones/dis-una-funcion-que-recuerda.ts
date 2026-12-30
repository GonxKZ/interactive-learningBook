import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PYTHON = '09-2026-python-executionmodel';
const lugar = (en: string) => ({ recurso: PYTHON, lugar: en });

const texto = `def mas_que(umbral):
    def pasa(v):
        return v > umbral
    return pasa

rapida = mas_que(3)
rapida(4)
`;

const diseccion: Diseccion = {
  id: 'dis-una-funcion-que-recuerda',
  titulo: 'Una función que se queda con un número',
  pregunta: '¿Dónde está el 3 cuando se llama a `rapida(4)`?',
  gramatica: 'python',
  texto,
  seLee:
    'Con `umbral`, `mas_que` fabrica otra función, que dice si un número lo supera, y la devuelve. `rapida` es la que se ha fabricado con un 3.',
  tramos: {
    fabrica: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 21 }],
    'fabrica/umbral': [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 19 }],
    dentro: [{ linea: 2, columna: 5, lineaFinal: 3, columnaFinal: 26 }],
    'dentro/v': [
      { linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 15 },
      { linea: 3, columna: 16, lineaFinal: 3, columnaFinal: 17 },
    ],
    'dentro/libre': [{ linea: 3, columna: 20, lineaFinal: 3, columnaFinal: 26 }],
    entrega: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 16 }],
    creada: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 20 }],
    llamada: [{ linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 10 }],
  },
  piezas: [
    {
      id: 'fabrica',
      padre: null,
      nombre: 'La que fabrica',
      categoria: 'ilustracion',
      queEs: 'Una función corriente. Lo que da como resultado es otra función.',
      porQue: 'Sin ella habría que escribir una función distinta para cada umbral.',
    },
    {
      id: 'fabrica/umbral',
      padre: 'fabrica',
      nombre: '`umbral`',
      categoria: 'ilustracion',
      queEs: 'Un parámetro de `mas_que`. En la llamada de abajo vale 3.',
      porQue:
        'Si fuera un parámetro como los demás, desaparecería al volver `mas_que`. Pero `pasa` lo usa, y Python lo sabe desde antes de ejecutar nada.',
      cita: lugar('§4.2.1'),
    },
    {
      id: 'dentro',
      padre: null,
      nombre: '`pasa`',
      categoria: 'ilustracion',
      queEs: 'La función de dentro. Se crea cada vez que se llama a `mas_que`.',
      porQue: 'El código es siempre el mismo. Lo que cambia de una a otra es el número que lleva consigo.',
      detalle: ['Un `def` es una orden que se ejecuta, y su efecto es crear un objeto función.'],
    },
    {
      id: 'dentro/v',
      padre: 'dentro',
      nombre: '`v`',
      categoria: 'ilustracion',
      queEs: 'Su parámetro. Es suyo, y cada llamada tiene uno nuevo.',
      porQue: 'Vive en el marco de la llamada y se va con él.',
    },
    {
      id: 'dentro/libre',
      padre: 'dentro',
      nombre: '`umbral`, usado desde dentro',
      ingles: 'free variable',
      categoria: 'ilustracion',
      queEs: 'Una variable que `pasa` usa y no define. Es la de `mas_que`.',
      porQue: 'Para encontrarla se mira en la función de alrededor, tal como está escrito el programa.',
      sinElla: '`pasa` sería una función normal, y no habría nada que recordar.',
      cita: lugar('§4.2.1 y §4.2.2'),
    },
    {
      id: 'entrega',
      padre: null,
      nombre: 'Lo que devuelve',
      categoria: 'ilustracion',
      queEs: 'La función `pasa`, sin llamarla. Con paréntesis detrás se llamaría.',
      porQue: 'Aquí acaba `mas_que` y se va su marco. Lo que `pasa` necesite tiene que irse con ella.',
    },
    {
      id: 'creada',
      padre: null,
      nombre: '`rapida`',
      categoria: 'ilustracion',
      queEs: 'La función que se ha fabricado con el 3.',
      porQue: '`mas_que(10)` daría otra, y las dos podrían usarse a la vez.',
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'ilustracion',
      queEs: 'Compara el 4 con el 3 y da `True`.',
      porQue: 'El 4 se ve en la línea. El 3 no está, y hace rato que `mas_que` acabó.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'fabrica/umbral',
      hacia: 'dentro/libre',
      explicacion: 'Es la misma variable, usada desde otra función.',
    },
    { tipo: 'necesita', desde: 'dentro', hacia: 'dentro/libre', explicacion: 'Sin ella no puede contestar.' },
    { tipo: 'precede', desde: 'fabrica', hacia: 'dentro', explicacion: 'Al llamarla se crea la de dentro.' },
    { tipo: 'alimenta', desde: 'dentro', hacia: 'entrega', explicacion: 'Se devuelve entera, con lo suyo.' },
    { tipo: 'alimenta', desde: 'entrega', hacia: 'creada', explicacion: 'Aquí se guarda.' },
    {
      tipo: 'precede',
      desde: 'creada',
      hacia: 'llamada',
      explicacion: 'Primero se fabrica y después se usa.',
    },
    { tipo: 'alimenta', desde: 'llamada', hacia: 'dentro/v', explicacion: 'El 4 pasa a ser `v`.' },
  ],
  recorridos: [
    {
      id: 'el-camino-del-tres',
      titulo: 'El camino del 3',
      pasos: [
        { pieza: 'fabrica/umbral', texto: 'Llega como argumento de `mas_que`.' },
        { pieza: 'dentro', texto: 'Se crea `pasa`, que lo usa.' },
        {
          pieza: 'entrega',
          texto: '`mas_que` acaba. El 3 tiene que estar ya en otro sitio que no sea su marco.',
        },
        { pieza: 'dentro/libre', texto: 'En `rapida(4)` vuelve a aparecer, y se compara con el 4.' },
      ],
    },
  ],
  fuentes: [lugar('§4.2.1 y §4.2.2')],
};

export default diseccion;
