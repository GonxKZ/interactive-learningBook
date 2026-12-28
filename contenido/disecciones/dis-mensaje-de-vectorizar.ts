import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

/** La segunda línea del paso `informe` de `ejemplos/lo-que-hace-el-compilador/viento`, con la que lleva debajo. */
const texto = `viento.cpp:3:37: missed: not vectorized: no vectype for stmt: _4 = *_3;
 scalar_type: float
`;

const diseccion: Diseccion = {
  id: 'dis-mensaje-de-vectorizar',
  titulo: 'Por qué no ha vectorizado un bucle, según GCC',
  pregunta: '¿A qué línea del programa se refiere, y qué dice que ha pasado?',
  gramatica: 'txt',
  texto,
  seLee:
    'En la línea 3, columna 37, hay una oportunidad perdida. No se ha vectorizado porque no hay un tipo de vector para leer un `float` de la dirección que está en `_3`.',
  tramos: {
    sitio: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 16 }],
    'sitio/archivo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
    'sitio/linea-y-columna': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 16 }],
    clase: [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 24 }],
    resultado: [{ linea: 1, columna: 26, lineaFinal: 1, columnaFinal: 40 }],
    motivo: [{ linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 61 }],
    instruccion: [{ linea: 1, columna: 63, lineaFinal: 1, columnaFinal: 72 }],
    tipo: [{ linea: 2, columna: 2, lineaFinal: 2, columnaFinal: 20 }],
  },
  piezas: [
    {
      id: 'sitio',
      padre: null,
      nombre: '`viento.cpp:3:37`',
      categoria: 'observacion',
      queEs: 'El lugar del programa del que habla.',
      porQue:
        'Un mismo bucle puede dar varios mensajes, y con esto se sabe a cuál de sus cuentas toca cada uno.',
      sinElla: 'Habría que adivinar la línea por el nombre de unas variables que tú no has escrito.',
    },
    {
      id: 'sitio/archivo',
      padre: 'sitio',
      nombre: 'Archivo',
      categoria: 'observacion',
      queEs: 'El archivo que se estaba compilando.',
      porQue: 'Con código de una cabecera, puede ser otro distinto del que has puesto en la orden.',
    },
    {
      id: 'sitio/linea-y-columna',
      padre: 'sitio',
      nombre: 'Línea y columna',
      categoria: 'observacion',
      queEs: 'La línea 3 y, dentro de ella, la columna 37. Ahí está `vx[i]`.',
      porQue:
        'En la misma línea están la vuelta del bucle, la lectura de `vx[i]` y la del viento. La columna las distingue.',
      detalle: ['El mensaje de antes, el de 3:23, habla del bucle entero.'],
    },
    {
      id: 'clase',
      padre: null,
      nombre: '`missed`',
      categoria: 'observacion',
      queEs: 'Algo que ha intentado y no ha podido hacer. Lo que sí hace lleva `optimized`.',
      porQue: 'Se puede pedir solo una de las dos clases, y en un programa grande hace falta.',
    },
    {
      id: 'resultado',
      padre: null,
      nombre: '`not vectorized`',
      categoria: 'observacion',
      queEs: 'Lo que no se ha hecho. El bucle se queda de uno en uno.',
      porQue: 'Con esto ya se sabe qué optimización habla. Otras dan otros mensajes.',
    },
    {
      id: 'motivo',
      padre: null,
      nombre: '`no vectype for stmt`',
      categoria: 'observacion',
      queEs:
        'No hay un tipo de vector para esta instrucción. *Vectype* es *vector type* y *stmt*, *statement*.',
      porQue:
        'GCC prueba varios tamaños de vector, y este es el motivo del último, el de 4 bytes. En 4 bytes solo cabe un `float`.',
      detalle: ['Los intentos anteriores se pararon por los punteros. Aquí no salen.'],
    },
    {
      id: 'instruccion',
      padre: null,
      nombre: '`_4 = *_3;`',
      categoria: 'observacion',
      queEs:
        'Una lectura de memoria, en la representación intermedia de GCC. `_3` es la dirección de `vx[i]`.',
      porQue:
        'Las optimizaciones trabajan sobre esta forma del programa, donde cada resultado tiene un nombre que empieza por una raya baja.',
      termino: 'representacion-intermedia',
    },
    {
      id: 'tipo',
      padre: null,
      nombre: '`scalar_type: float`',
      categoria: 'observacion',
      queEs: 'El tipo de lo que se lee, de uno en uno.',
      porQue: 'De él sale cuántos caben en cada tamaño de vector.',
      sinElla: 'No se vería por qué 4 bytes no dan para nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'sitio/archivo',
      hacia: 'sitio/linea-y-columna',
      explicacion: 'Dice en qué archivo hay que buscar esa línea.',
    },
    {
      tipo: 'describe',
      desde: 'clase',
      hacia: 'resultado',
      explicacion: 'Avisa de que lo que viene es algo que no se ha hecho.',
    },
    {
      tipo: 'describe',
      desde: 'sitio/linea-y-columna',
      hacia: 'instruccion',
      explicacion:
        'Es la lectura de `vx[i]`, dicha con el nombre que le has puesto tú y con el que le ha puesto GCC.',
    },
    {
      tipo: 'describe',
      desde: 'motivo',
      hacia: 'resultado',
      explicacion: 'Dice por qué se ha rendido en el último intento.',
    },
    {
      tipo: 'necesita',
      desde: 'motivo',
      hacia: 'tipo',
      explicacion: 'Con un tipo más pequeño que `float`, en 4 bytes sí habrían cabido varios.',
    },
  ],
  recorridos: [
    {
      id: 'del-mensaje-al-programa',
      titulo: 'Del mensaje a tu línea',
      pasos: [
        { pieza: 'clase', texto: 'Algo no ha salido.' },
        { pieza: 'resultado', texto: 'Lo que no ha salido es vectorizar.' },
        { pieza: 'sitio/linea-y-columna', texto: 'En la línea 3, donde se lee `vx[i]`.' },
        { pieza: 'motivo', texto: 'Con el último tamaño que ha probado no hay vector para esa lectura.' },
        {
          pieza: 'tipo',
          texto: 'Se leen `float`, de 4 bytes. Queda por saber qué pasó con los tamaños de antes.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: 'mit-6172-2018-lec09', lugar: 'p. 8' }],
};

export default diseccion;
