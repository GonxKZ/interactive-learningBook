import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cmu = (lugar: string) => ({ recurso: '17-2023-cmu-15418-lec08-perf2', lugar });

const tarda = (milisegundos: string, matiz: string): Cifra => ({
  nombre: 'Con un millón de partículas',
  valor: `${milisegundos} ms`,
  categoria: 'observacion',
  matiz,
});

const EN_CALMA = 'medido en la RTX 4070 de este portátil';

const lamina: Lamina = {
  id: 'lam-un-paso-en-la-gpu',
  titulo: 'Un paso de la caja, kernel a kernel',
  pregunta: '¿Qué lee y qué escribe cada kernel, y cuánto tarda?',
  omite: [
    'Los kernels que lanza CUB por dentro para ordenar. Aquí van como uno solo.',
    'El primer paso, que tarda más porque las partículas empiezan desordenadas.',
    'Las copias entre la CPU y la tarjeta.',
  ],
  fuentes: [cmu('págs. 55 a 61')],
  piezas: [
    {
      id: 'particulas',
      padre: null,
      nombre: 'Las partículas',
      categoria: 'implementacion',
      queEs: 'Cinco vectores con el identificador, la posición y la velocidad de cada una.',
      porQue: 'Con un vector por campo, un kernel que solo necesita `x` no trae lo demás.',
      cifras: [
        { nombre: 'Por partícula', valor: '20 bytes', categoria: 'ilustracion', matiz: 'cinco números de 4' },
      ],
    },
    {
      id: 'calcular-celdas',
      padre: null,
      nombre: 'Calcular la celda',
      categoria: 'implementacion',
      queEs: 'Cada hilo quita los decimales a `x` y a `y` de una partícula y saca el número de su celda.',
      porQue: 'Después se va a ordenar por ese número.',
      cifras: [tarda('0,03', EN_CALMA)],
    },
    {
      id: 'celdas-y-numeros',
      padre: null,
      nombre: 'Celda y número',
      categoria: 'implementacion',
      queEs: 'Dos vectores de enteros. Uno dice la celda de cada partícula, y el otro, qué partícula es.',
      porQue: 'Mover 8 bytes en cada pasada de la ordenación es más barato que mover los 20.',
    },
    {
      id: 'ordenar',
      padre: null,
      nombre: 'Ordenar por celda',
      ingles: 'radix sort',
      categoria: 'implementacion',
      queEs: 'El radix sort de CUB, sobre los bits que hacen falta para escribir la celda más alta.',
      porQue: 'Las de una misma celda tienen que quedar seguidas y en el orden que traían.',
      detalle: ['Tarda lo mismo estén como estén las partículas.'],
      cifras: [tarda('0,15', EN_CALMA)],
      termino: 'ordenacion-estable',
    },
    {
      id: 'reunir',
      padre: null,
      nombre: 'Reunir',
      ingles: 'gather',
      categoria: 'implementacion',
      queEs: 'El hilo i trae la partícula que va en el sitio i y copia sus cinco números.',
      porQue: 'Así las vecinas están juntas en la memoria cuando se leen.',
      detalle: ['Solo mueve datos. Trayendo solo `x` e `y`, tarda la cuarta parte.'],
      cifras: [tarda('0,2', EN_CALMA)],
    },
    {
      id: 'ordenadas',
      padre: null,
      nombre: 'Las partículas, ordenadas',
      categoria: 'implementacion',
      queEs: 'Otros cinco vectores con las mismas partículas, agrupadas por celda.',
      porQue: 'Nadie se mueve encima de lo que otro está leyendo.',
      termino: 'lista-de-celdas',
    },
    {
      id: 'buscar-inicios',
      padre: null,
      nombre: 'Buscar los inicios',
      categoria: 'implementacion',
      queEs: 'Cada hilo compara su celda con la de la anterior y, si cambia, apunta dónde empieza.',
      porQue: 'Para recorrer una celda hay que saber de dónde a dónde va.',
      cifras: [tarda('0,03', EN_CALMA)],
    },
    {
      id: 'inicio',
      padre: null,
      nombre: 'Los inicios',
      categoria: 'implementacion',
      queEs: 'Un entero por celda, el sitio de su primera partícula, y uno más al final.',
      porQue: 'La celda c acaba donde empieza la siguiente, así que con un vector basta.',
      cifras: [
        {
          nombre: 'Celdas',
          valor: '262 144',
          categoria: 'ilustracion',
          matiz: 'con un millón de partículas, a cuatro por celda',
        },
      ],
      termino: 'lista-de-celdas',
    },
    {
      id: 'sumar-y-mover',
      padre: null,
      nombre: 'Sumar y mover',
      categoria: 'implementacion',
      queEs: 'Cada hilo suma los empujones de las que tiene cerca y mueve su partícula.',
      porQue: 'Es lo que se quería calcular. Los otros cuatro kernels preparan este.',
      cifras: [
        tarda('0,2', EN_CALMA),
        {
          nombre: 'Mira',
          valor: '37 partículas',
          categoria: 'observacion',
          matiz: 'de media, contándose a sí misma',
        },
      ],
      termino: 'warp',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'particulas',
      hacia: 'calcular-celdas',
      explicacion: 'Lee `x` e `y`.',
    },
    {
      tipo: 'alimenta',
      desde: 'calcular-celdas',
      hacia: 'celdas-y-numeros',
      explicacion: 'Escribe la celda de la partícula i y su número, que al empezar es i.',
    },
    {
      tipo: 'alimenta',
      desde: 'celdas-y-numeros',
      hacia: 'ordenar',
      explicacion: 'Ordena los dos vectores a la vez, mirando la celda.',
    },
    {
      tipo: 'alimenta',
      desde: 'ordenar',
      hacia: 'reunir',
      explicacion: 'Le dice qué partícula va en cada sitio.',
    },
    {
      tipo: 'alimenta',
      desde: 'particulas',
      hacia: 'reunir',
      explicacion: 'Cada hilo lee los 20 bytes de la suya, esté donde esté.',
    },
    {
      tipo: 'alimenta',
      desde: 'reunir',
      hacia: 'ordenadas',
      explicacion: 'Las deja en su sitio nuevo.',
    },
    {
      tipo: 'alimenta',
      desde: 'ordenar',
      hacia: 'buscar-inicios',
      explicacion: 'Le da las celdas en orden, para ver dónde cambian.',
    },
    {
      tipo: 'alimenta',
      desde: 'buscar-inicios',
      hacia: 'inicio',
      explicacion: 'Cada casilla la escribe un solo hilo.',
    },
    {
      tipo: 'alimenta',
      desde: 'ordenadas',
      hacia: 'sumar-y-mover',
      explicacion: 'Lee la suya y las de tres tramos seguidos, uno por fila de celdas.',
    },
    {
      tipo: 'alimenta',
      desde: 'inicio',
      hacia: 'sumar-y-mover',
      explicacion: 'Le dice de dónde a dónde va cada tramo.',
    },
    {
      tipo: 'alimenta',
      desde: 'sumar-y-mover',
      hacia: 'particulas',
      explicacion: 'Escribe las posiciones nuevas, y con ellas empieza el paso siguiente.',
    },
  ],
  recorridos: [
    {
      id: 'un-paso',
      titulo: 'Un paso, de la posición vieja a la nueva',
      pasos: [
        { pieza: 'particulas', texto: 'Están en el orden en que las dejó el paso anterior.' },
        { pieza: 'calcular-celdas', texto: 'Un hilo por partícula, y ninguno necesita a los demás.' },
        {
          pieza: 'ordenar',
          texto: 'Solo se mueven la celda y el número. Las partículas siguen donde estaban.',
        },
        { pieza: 'reunir', texto: 'Ahora sí se copian, cada una a su sitio nuevo.' },
        { pieza: 'buscar-inicios', texto: 'Con las celdas en orden, empieza una donde cambia el número.' },
        {
          pieza: 'sumar-y-mover',
          texto: 'Con las vecinas seguidas en la memoria, se suman los empujones y se mueve.',
        },
      ],
    },
  ],
};

export default lamina;
