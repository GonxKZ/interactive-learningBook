import type { Lamina } from '#dominio/anatomia/lamina.ts';

const ptx = (lugar: string) => ({ recurso: '17-2026-nvidia-ptx-isa-9-5', lugar });
const guia = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar });
const REPARTO = ptx('§9.7.16.5.8');

const lamina: Lamina = {
  id: 'lam-una-mma-en-un-warp',
  titulo: 'Tres matrices repartidas entre 32 hilos',
  pregunta:
    '¿Qué guarda cada hilo de un warp cuando entre todos multiplican dos matrices con una sola instrucción?',
  omite: [
    'Los demás tamaños. Con otros formatos cambia K, y con él cuántos números lleva cada hilo. La idea del reparto es la misma.',
    'Cómo llegan los números a los registros. Hay una instrucción para eso, `ldmatrix`, que los deja ya repartidos.',
    'Lo que hay dentro de la unidad. NVIDIA no ha publicado su dibujo.',
  ],
  fuentes: [REPARTO, ptx('§9.7.16.5.14'), guia('§5.4.11.1')],
  matices: [
    {
      id: 'pone',
      verbo: 'alimenta',
      directa: 'pone números en',
      inversa: 'recibe números de',
      detras: { directa: 'donde pone números esto', inversa: 'de donde recibe esto sus números' },
      queSignifica: 'Los números que un hilo tiene en sus registros son una parte de esa matriz.',
    },
  ],
  piezas: [
    {
      id: 'warp',
      padre: null,
      nombre: 'El warp',
      categoria: 'implementacion',
      queEs: 'Los 32 hilos que ejecutan la instrucción. Tienen que llegar todos.',
      porQue:
        'Ninguno tiene una fila entera de A ni una columna entera de B. Las tres matrices solo están completas entre todos.',
      sinElla:
        'Faltarían números en las tres matrices. El manual deja sin definir lo que pasa si alguno ha terminado ya.',
      cifras: [
        {
          nombre: 'Hilos',
          valor: '32',
          categoria: 'implementacion',
          matiz: 'en todas las GPU de NVIDIA hasta hoy',
          cita: guia('§3.2.2.1'),
        },
      ],
      termino: 'warp',
      cita: ptx('§9.7.16.5.14'),
    },
    {
      id: 'warp/grupo-0',
      padre: 'warp',
      nombre: 'Los hilos 0, 1, 2 y 3',
      categoria: 'implementacion',
      queEs:
        'Entre los cuatro tienen las filas 0 y 8 de A, la columna 0 de B y las filas 0 y 8 del resultado.',
      porQue: 'Con ocho grupos como este se cubren las 16 filas y las 8 columnas.',
      cita: REPARTO,
    },
    {
      id: 'warp/grupo-0/hilo-0',
      padre: 'warp/grupo-0',
      nombre: 'El hilo 0',
      categoria: 'implementacion',
      queEs: 'Lleva ocho números de A, cuatro de B y cuatro sumas, en diez registros.',
      porQue:
        'De A tiene las columnas 0, 1, 8 y 9 de sus dos filas. De B, las filas 0, 1, 8 y 9 de su columna.',
      sinElla: 'Faltaría un número de cada cuatro en las cuentas de su grupo y de todos los demás.',
      termino: 'fragmento-de-matriz',
      cita: REPARTO,
    },
    {
      id: 'warp/grupo-1',
      padre: 'warp',
      nombre: 'Los hilos 4, 5, 6 y 7',
      categoria: 'implementacion',
      queEs: 'Lo mismo, con las filas 1 y 9 de A y la columna 1 de B.',
      porQue: 'Cada grupo de cuatro baja una fila y pasa a la columna siguiente.',
      cita: REPARTO,
    },
    {
      id: 'warp/los-demas',
      padre: 'warp',
      nombre: 'Los otros 24 hilos',
      categoria: 'implementacion',
      queEs: 'Seis grupos más, hasta las filas 7 y 15 y la columna 7.',
      porQue: 'El último es el de los hilos 28 a 31.',
      cita: REPARTO,
    },
    {
      id: 'a',
      padre: null,
      nombre: 'La matriz A',
      categoria: 'implementacion',
      queEs: 'De 16 × 16, en FP16. Son 256 números y 512 bytes.',
      porQue: 'Dos números van en cada registro, así que cada hilo gasta cuatro.',
      cita: REPARTO,
    },
    {
      id: 'b',
      padre: null,
      nombre: 'La matriz B',
      categoria: 'implementacion',
      queEs: 'De 16 × 8, en FP16. La mitad que A.',
      porQue: 'Cada hilo gasta dos registros en ella.',
      cita: REPARTO,
    },
    {
      id: 'tensor-core',
      padre: null,
      nombre: 'El Tensor Core',
      categoria: 'implementacion',
      queEs:
        'La unidad que recibe los números de los 32 hilos y hace las 2048 multiplicaciones con sus sumas.',
      porQue: 'Hay uno en cada partición del SM, al lado de las unidades que suman `float`.',
      cifras: [
        {
          nombre: 'En cada SM',
          valor: '4',
          categoria: 'implementacion',
          matiz: 'en Ada, uno por partición',
          cita: { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' },
        },
      ],
      termino: 'tensor-core',
      cita: { recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'pág. 10' },
    },
    {
      id: 'c',
      padre: null,
      nombre: 'Las sumas',
      categoria: 'implementacion',
      queEs: 'De 16 × 8, en FP32. Son 128 resultados a medias.',
      porQue:
        'Cada hilo guarda cuatro, uno por registro, y la instrucción siguiente les suma dieciséis productos más.',
      cita: REPARTO,
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      matiz: 'pone',
      desde: 'warp/grupo-0/hilo-0',
      hacia: 'a',
      explicacion: 'Ocho números, en las filas 0 y 8.',
    },
    {
      tipo: 'alimenta',
      matiz: 'pone',
      desde: 'warp/grupo-0/hilo-0',
      hacia: 'b',
      explicacion: 'Cuatro números de la columna 0.',
    },
    {
      tipo: 'alimenta',
      matiz: 'pone',
      desde: 'warp/grupo-1',
      hacia: 'a',
      explicacion: 'Las filas 1 y 9 enteras, entre los cuatro.',
    },
    {
      tipo: 'alimenta',
      matiz: 'pone',
      desde: 'warp/los-demas',
      hacia: 'b',
      explicacion: 'Las seis columnas que faltan, una cada cuatro hilos.',
    },
    {
      tipo: 'alimenta',
      desde: 'a',
      hacia: 'tensor-core',
      explicacion: 'Los 256 números, a la vez que los de B.',
    },
    {
      tipo: 'alimenta',
      desde: 'b',
      hacia: 'tensor-core',
      explicacion: 'Cada columna se multiplica por las 16 filas de A.',
    },
    {
      tipo: 'transforma',
      desde: 'tensor-core',
      hacia: 'c',
      explicacion:
        'Suma a cada resultado dieciséis productos, y lo deja en los registros del hilo que lo tenía.',
    },
    {
      tipo: 'necesita',
      desde: 'tensor-core',
      hacia: 'warp',
      explicacion: 'Si un hilo no llega, los otros 31 esperan.',
    },
  ],
  recorridos: [
    {
      id: 'un-numero-del-resultado',
      titulo: 'De dónde sale el primer resultado',
      pasos: [
        {
          pieza: 'warp/grupo-0',
          texto: 'Hace falta la fila 0 de A, que está repartida entre estos cuatro hilos.',
        },
        { pieza: 'b', texto: 'También la columna 0 de B, que tienen los mismos cuatro.' },
        { pieza: 'tensor-core', texto: 'Los dieciséis productos se hacen aquí, y se suman a lo que había.' },
        {
          pieza: 'warp/grupo-0/hilo-0',
          texto: 'El resultado vuelve al hilo 0, que guarda ese número y tres más.',
        },
      ],
    },
  ],
};

export default lamina;
