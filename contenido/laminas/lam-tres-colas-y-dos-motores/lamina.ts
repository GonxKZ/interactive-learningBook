import type { Lamina } from '#dominio/anatomia/lamina.ts';

const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const HARRIS = {
  recurso: '17-2012-harris-overlap-data-transfers',
  lugar: '§Overlapping Kernel Execution and Data Transfers',
};
const STREAMS = { recurso: '17-2012-harris-overlap-data-transfers', lugar: '§CUDA Streams' };
const MOTORES = { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.2' };

const lamina: Lamina = {
  id: 'lam-tres-colas-y-dos-motores',
  titulo: 'Tres colas y las tres partes de la GPU que las atienden',
  pregunta: '¿Cómo puede la GPU subir un trozo, calcular con otro y bajar un tercero?',
  matices: [
    {
      id: 'atiende',
      verbo: 'necesita',
      directa: 'atiende a',
      inversa: 'está con',
      queSignifica: 'Esa parte de la GPU está haciendo el trabajo que hay al principio de la cola.',
      detras: { directa: 'de donde saca su trabajo', inversa: 'que le hace el trabajo' },
    },
  ],
  omite: [
    'Todo menos un instante, el momento en que sube el trozo 3, se calcula con el 2 y baja el 1.',
    'El bus y las dos memorias. Son las de la lámina de la copia.',
    'La cola por la que van las órdenes de la CPU a la GPU, que es donde se guarda lo que se ha pedido y no ha empezado.',
    'El stream por defecto, que se pondría en orden con las tres.',
  ],
  fuentes: [HARRIS, STREAMS, MOTORES, guia('§2.5.2')],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa de la CPU',
      categoria: 'implementacion',
      queEs: 'El bucle que reparte los trozos.',
      porQue: 'Solo apunta cada trabajo en su cola, y sigue con el siguiente sin esperar a que se haga.',
      sinElla: 'La GPU no hace nada que no se le haya pedido.',
      cita: guia('§2.5.2.2'),
    },
    {
      id: 'colas',
      padre: null,
      nombre: 'Los streams',
      ingles: 'CUDA streams',
      categoria: 'implementacion',
      queEs: 'Tres colas. En cada una, los trabajos se hacen en el orden en que se apuntaron.',
      porQue:
        'Le dicen a la GPU qué cosas dependen de cuáles. Lo que está en dos distintas se puede hacer a la vez.',
      sinElla: 'Todo iría en una sola fila, y dos de cada tres partes estarían siempre paradas.',
      termino: 'stream-cuda',
      cita: STREAMS,
    },
    {
      id: 'colas/uno',
      padre: 'colas',
      nombre: 'El stream 1',
      categoria: 'implementacion',
      queEs: 'Sube el trozo 1, calcula con él y lo baja. Después hará lo mismo con el 4.',
      porQue:
        'Las tres cosas usan los mismos datos, así que tienen que ir en orden, y por eso van en la misma cola.',
      sinElla: 'Los trozos 1 y 4 irían en las otras dos, detrás de los que ya hay.',
      cita: STREAMS,
    },
    {
      id: 'colas/dos',
      padre: 'colas',
      nombre: 'El stream 2',
      categoria: 'implementacion',
      queEs: 'Lo mismo con el trozo 2 y con el 5.',
      porQue: 'No comparte datos con el primero, y no tiene que esperarlo.',
      sinElla: 'El 2 y el 5 tendrían que esperar en otra cola.',
      cita: STREAMS,
    },
    {
      id: 'colas/tres',
      padre: 'colas',
      nombre: 'El stream 3',
      categoria: 'implementacion',
      queEs: 'Lo mismo con el trozo 3 y con el 6.',
      porQue: 'Con dos colas siempre queda una de las tres partes de la GPU sin nadie que le dé trabajo.',
      sinElla: 'El trozo 3 no podría subir hasta que el 1 hubiera bajado.',
      cita: HARRIS,
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'La GPU',
      categoria: 'implementacion',
      queEs: 'Por dentro tiene partes separadas para copiar y para calcular.',
      porQue: 'Cada una coge trabajo cuando acaba el que tenía, sin mirar a las otras.',
      cita: HARRIS,
    },
    {
      id: 'gpu/subida',
      padre: 'gpu',
      nombre: 'El motor que sube',
      ingles: 'copy engine',
      categoria: 'implementacion',
      queEs: 'Trae datos de la memoria de la CPU.',
      porQue: 'Lleva una copia cada vez. Dos subidas de dos streams van una detrás de otra.',
      sinElla: 'Los núcleos tendrían que traer los datos ellos, y no estarían calculando.',
      termino: 'motor-de-copia',
      cita: MOTORES,
    },
    {
      id: 'gpu/sm',
      padre: 'gpu',
      nombre: 'Los SM',
      categoria: 'implementacion',
      queEs: 'Las 36 partes de esta GPU que ejecutan kernels.',
      porQue: 'Pueden llevar varios kernels a la vez, si los bloques de todos caben.',
      sinElla: 'Se podría copiar, pero no calcular.',
      cita: HARRIS,
    },
    {
      id: 'gpu/bajada',
      padre: 'gpu',
      nombre: 'El motor que baja',
      ingles: 'copy engine',
      categoria: 'implementacion',
      queEs: 'Lleva los resultados a la memoria de la CPU.',
      porQue: 'Es otro distinto del que sube, y los dos trabajan a la vez.',
      sinElla: 'Las bajadas y las subidas se turnarían, como en la Tesla C1060.',
      termino: 'motor-de-copia',
      cita: HARRIS,
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'programa',
      hacia: 'colas',
      explicacion: 'Decide en qué cola va cada trozo.',
      cita: guia('§2.5.2.2'),
    },
    {
      tipo: 'necesita',
      matiz: 'atiende',
      desde: 'gpu/subida',
      hacia: 'colas/tres',
      explicacion: 'Está subiendo el trozo 3.',
      cita: HARRIS,
    },
    {
      tipo: 'necesita',
      matiz: 'atiende',
      desde: 'gpu/sm',
      hacia: 'colas/dos',
      explicacion: 'Calculan con el trozo 2, que ya ha subido.',
      cita: HARRIS,
    },
    {
      tipo: 'necesita',
      matiz: 'atiende',
      desde: 'gpu/bajada',
      hacia: 'colas/uno',
      explicacion: 'Se lleva los resultados del trozo 1.',
      cita: HARRIS,
    },
    {
      tipo: 'precede',
      desde: 'gpu/subida',
      hacia: 'gpu/sm',
      explicacion: 'Con un mismo trozo, el kernel no empieza hasta que ha subido entero.',
      cita: STREAMS,
    },
    {
      tipo: 'precede',
      desde: 'gpu/sm',
      hacia: 'gpu/bajada',
      explicacion: 'Y no baja hasta que el kernel ha terminado con él.',
      cita: STREAMS,
    },
  ],
  recorridos: [
    {
      id: 'en-serie',
      titulo: 'Todo en un stream',
      pasos: [
        { pieza: 'programa', texto: 'El programa apunta los cuatro trozos en la misma cola.' },
        { pieza: 'colas/uno', texto: 'Sube el 1, calcula el 1, baja el 1, sube el 2.' },
        {
          pieza: 'gpu/subida',
          texto: 'Mientras sube el 1, los SM y el motor que baja no tienen nada que hacer.',
        },
        { pieza: 'gpu/sm', texto: 'Mientras se calcula, están parados los dos motores.' },
        {
          pieza: 'gpu/bajada',
          texto: 'Y mientras baja, nadie sube el siguiente, aunque el cable de subida esté libre.',
        },
      ],
    },
    {
      id: 'con-tres-streams',
      titulo: 'Un trozo en cada stream',
      pasos: [
        {
          pieza: 'programa',
          texto: 'Ahora el programa reparte. El trozo 1 va al stream 1, el 2 al 2 y el 3 al 3.',
        },
        { pieza: 'gpu/subida', texto: 'Sube el trozo 1.' },
        { pieza: 'gpu/sm', texto: 'Los SM calculan con el 1, y a la vez sube el 2.' },
        {
          pieza: 'gpu/bajada',
          texto: 'Baja el 1, se calcula con el 2 y sube el 3. Las tres partes trabajan.',
        },
        { pieza: 'colas/uno', texto: 'El stream 1 ya está vacío, y le toca el trozo 4.' },
      ],
    },
    {
      id: 'con-dos-streams',
      titulo: 'Por qué dos no bastan',
      pasos: [
        { pieza: 'colas/uno', texto: 'El stream 1 lleva los trozos 1 y 3.' },
        { pieza: 'colas/dos', texto: 'El 2 lleva el 2 y el 4.' },
        { pieza: 'gpu/bajada', texto: 'Está bajando el 1, y los SM calculan con el 2.' },
        {
          pieza: 'gpu/subida',
          texto: 'Podría subir el 3, pero va detrás del 1 en la misma cola, y el 1 no ha acabado de bajar.',
        },
      ],
    },
  ],
};

export default lamina;
