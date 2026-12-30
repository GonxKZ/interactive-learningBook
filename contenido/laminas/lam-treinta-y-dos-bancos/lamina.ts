import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const ajuste = { recurso: '17-2026-nvidia-ada-tuning-guide-13-5', lugar: '§1.4.2.2' };
const ada = { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' };

const lamina: Lamina = {
  id: 'lam-treinta-y-dos-bancos',
  titulo: 'Los 32 bancos de la memoria compartida',
  pregunta: '¿Cuántas veces tiene que dar la memoria para servir a los 32 carriles de un warp?',
  omite: [
    'Los demás warps. Mientras uno repite pasadas, los otros esperan para usar la memoria compartida y pueden seguir haciendo cuentas.',
    'Las cargas de 8 y de 16 bytes, en las que los carriles van por grupos de 16 y de 8.',
    'Las escrituras. Siguen la misma regla, salvo que si varios carriles escriben en la misma palabra se queda la de uno cualquiera.',
    'Cómo se reparten los 128 KB entre la L1 y la memoria compartida.',
  ],
  fuentes: [guia('§2.3.4.2'), ajuste, ada],
  piezas: [
    {
      id: 'compartida',
      padre: null,
      nombre: 'La memoria compartida',
      ingles: 'shared memory',
      categoria: 'implementacion',
      queEs: 'Una tabla con 32 columnas. En cada fila hay 32 palabras de 4 bytes seguidas.',
      porQue: 'Los hilos del bloque dejan aquí lo que van a usar varios, y de aquí lo leen.',
      sinElla: 'Para pasarse un dato, dos hilos tendrían que escribirlo en la memoria de la tarjeta.',
      cifras: [
        { nombre: 'En cada SM', valor: '100 KB', categoria: 'implementacion', cita: ajuste },
        {
          nombre: 'Para un bloque',
          valor: 'hasta 99 KB',
          categoria: 'implementacion',
          matiz: 'CUDA se queda 1 KB por bloque',
          cita: ajuste,
        },
      ],
      termino: 'memoria-compartida-de-bloque',
    },
    {
      id: 'banco',
      padre: 'compartida',
      nombre: 'Un banco',
      ingles: 'bank',
      categoria: 'implementacion',
      queEs: 'Una columna de la tabla, con una sola salida. Entrega una palabra en cada ciclo.',
      porQue: 'Con 32 salidas pueden salir 32 palabras a la vez, una para cada carril.',
      sinElla: 'Con una salida para todo, un warp recibiría sus 32 palabras de una en una.',
      familia: {
        cuantas: 32,
        seDistinguenPor: 'el resto de dividir entre 32 el número de la palabra',
      },
      detalle: ['Son cinco bits de la dirección, los que van detrás de los dos primeros.'],
      termino: 'banco-de-memoria-compartida',
      cita: guia('§2.3.4.2'),
    },
    {
      id: 'palabra',
      padre: 'banco',
      nombre: 'Una palabra',
      categoria: 'implementacion',
      queEs: 'Cuatro bytes, un `float` o un `int`.',
      porQue: 'Es lo que un banco puede dar de una vez. Uno de 8 bytes ocupa dos bancos seguidos.',
      familia: {
        cuantas: 800,
        seDistinguenPor:
          'la fila en la que están. En los 100 KB, a cada banco le tocan 800, que van de 32 en 32',
      },
      cita: guia('§2.3.4.2'),
    },
    {
      id: 'relleno',
      padre: 'compartida',
      nombre: 'La columna de relleno',
      ingles: 'padding',
      categoria: 'implementacion',
      queEs: 'Una palabra que no guarda nada, al final de cada fila de una matriz de 32 × 32.',
      porQue:
        'Hace que cada fila mida 33 y empiece un banco más allá que la anterior. La columna de la matriz queda en diagonal y toca los 32 bancos.',
      sinElla: 'Todas las filas empiezan en el banco 0, y una columna entera cae en un solo banco.',
      cita: guia('§2.3.4.2.2'),
    },
    {
      id: 'carril',
      padre: null,
      nombre: 'Un carril del warp',
      ingles: 'lane',
      categoria: 'norma',
      queEs: 'Un hilo. En una carga, cada uno pide la palabra de su dirección.',
      porQue:
        'Los 32 piden con la misma instrucción, y la instrucción no acaba hasta que están todos servidos.',
      familia: { cuantas: 32, seDistinguenPor: 'la dirección que ha calculado cada uno' },
      termino: 'warp',
    },
    {
      id: 'pasada',
      padre: null,
      nombre: 'Una pasada',
      categoria: 'implementacion',
      queEs: 'Una palabra de cada banco al que alguien ha llamado, todas a la vez.',
      porQue:
        'Si a un banco le piden dos palabras distintas hacen falta dos pasadas. Si le piden la misma, sirve una para todos los que la quieren.',
      familia: {
        cuantas: 32,
        seDistinguenPor:
          'el orden. Se hacen tantas como palabras distintas le piden al banco más solicitado, 32 en el peor caso',
      },
      termino: 'conflicto-de-bancos',
      cita: guia('§2.3.4.2'),
    },
    {
      id: 'unidades',
      padre: null,
      nombre: 'Las unidades de carga',
      ingles: 'load/store units',
      categoria: 'implementacion',
      queEs: 'Por donde pasan las palabras camino de los registros. Hay 16 y los carriles son 32.',
      porQue: 'Ponen un mínimo. Una carga ocupa dos ciclos aunque le baste con una pasada.',
      cifras: [
        { nombre: 'En cada SM', valor: '16', categoria: 'implementacion', cita: ada },
        {
          nombre: 'Una carga de 4 bytes',
          valor: '2 ciclos',
          categoria: 'observacion',
          matiz: 'como poco, medido en la RTX 4070 Laptop con 16 warps',
        },
      ],
      cita: ada,
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'carril',
      hacia: 'palabra',
      explicacion: 'Cada carril calcula una dirección. De ella salen el banco y la fila.',
    },
    {
      tipo: 'alimenta',
      desde: 'banco',
      hacia: 'pasada',
      explicacion: 'En cada pasada, un banco da una palabra como mucho.',
    },
    {
      tipo: 'alimenta',
      desde: 'pasada',
      hacia: 'unidades',
      explicacion: 'Lo que sale de los bancos pasa por estas unidades.',
    },
    {
      tipo: 'alimenta',
      desde: 'unidades',
      hacia: 'carril',
      explicacion: 'La palabra acaba en un registro del hilo que la pidió.',
    },
    {
      tipo: 'espera',
      desde: 'carril',
      hacia: 'pasada',
      explicacion: 'El warp no puede usar el dato hasta que ha terminado la última.',
    },
    {
      tipo: 'controla',
      desde: 'relleno',
      hacia: 'banco',
      explicacion: 'Una palabra de más en cada fila cambia el banco en el que empieza la siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'una-fila',
      titulo: 'Leer una fila, de uno en uno',
      pasos: [
        { pieza: 'carril', texto: 'El carril 0 pide la palabra 0, el 1 la 1, y así hasta el 31.' },
        { pieza: 'banco', texto: 'Cada uno ha llamado a un banco distinto.' },
        { pieza: 'pasada', texto: 'Salen las 32 palabras en una pasada.' },
        { pieza: 'unidades', texto: 'Aun así tardan dos ciclos en llegar, porque hay 16 unidades.' },
      ],
    },
    {
      id: 'de-dos-en-dos',
      titulo: 'De dos en dos',
      pasos: [
        { pieza: 'carril', texto: 'Piden las palabras 0, 2, 4 y así hasta la 62.' },
        {
          pieza: 'banco',
          texto: 'El carril 16 pide la 32, que está otra vez en el banco 0. Los impares no trabajan.',
        },
        { pieza: 'pasada', texto: 'Hacen falta dos, con 16 palabras en cada una.' },
        { pieza: 'unidades', texto: 'Son dos ciclos, los mismos que antes. Aquí el conflicto no se nota.' },
      ],
    },
    {
      id: 'una-columna',
      titulo: 'Leer una columna',
      pasos: [
        {
          pieza: 'carril',
          texto: 'En una matriz de 32 × 32, los de la columna 0 piden las palabras 0, 32, 64…',
        },
        { pieza: 'banco', texto: 'Todas están en el banco 0. Los otros 31 no tienen nada que hacer.' },
        { pieza: 'pasada', texto: 'Hacen falta 32, y en cada una sale una sola palabra.' },
      ],
    },
    {
      id: 'con-relleno',
      titulo: 'La misma columna, con relleno',
      pasos: [
        { pieza: 'relleno', texto: 'Cada fila lleva una palabra de más, así que mide 33.' },
        { pieza: 'carril', texto: 'Los de la columna 0 piden ahora las palabras 0, 33, 66…' },
        { pieza: 'banco', texto: 'Caen en los bancos 0, 1, 2… Hay uno para cada carril.' },
        { pieza: 'pasada', texto: 'Vuelve a bastar con una.' },
      ],
    },
    {
      id: 'todos-la-misma',
      titulo: 'Todos la misma palabra',
      pasos: [
        { pieza: 'carril', texto: 'Los 32 piden la palabra 5.' },
        { pieza: 'banco', texto: 'El banco 5 la lee una vez.' },
        { pieza: 'pasada', texto: 'Con esa pasada quedan servidos todos.' },
      ],
    },
  ],
};

export default lamina;
