import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-memoria-por-conexion',
  titulo: 'La memoria de los que no dicen nada',
  tex: 'M = c \\cdot e + h \\cdot p',
  seLee: 'Las conexiones por lo que se recuerda de cada una, más los hilos por lo que ocupa cada hilo.',
  simbolos: [
    {
      id: 'c',
      tex: 'c',
      nombre: 'las conexiones',
      seLee: 'ce',
      queEs: 'Las que están abiertas, hablen o no.',
      unidad: ['conexión', 'conexiones'],
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 10000,
      escala: 'logaritmica',
    },
    {
      id: 'e',
      tex: 'e',
      nombre: 'lo que se recuerda de cada una',
      seLee: 'e',
      queEs: 'Por dónde va la conversación. En nuestro Reactor son 107 bytes, y en el Proactor, 352.',
      unidad: ['byte', 'bytes'],
      minimo: 0,
      maximo: 100000,
      paso: 1,
      inicial: 107,
      escala: 'lineal',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'los hilos',
      seLee: 'hache',
      queEs:
        'Uno en el Reactor, cinco con una cola y cuatro trabajadores, y tantos como conexiones en el primero.',
      unidad: ['hilo', 'hilos'],
      minimo: 1,
      maximo: 1000000,
      paso: 1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'lo que ocupa un hilo dormido',
      seLee: 'pe',
      queEs: 'Su pila y lo que guarda de él el núcleo del sistema operativo.',
      unidad: ['byte', 'bytes'],
      minimo: 1000,
      maximo: 100000,
      paso: 100,
      inicial: 34000,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'la memoria del servidor',
    seLee: 'eme',
    unidad: ['byte', 'bytes'],
    queEs: 'La que hace falta aunque nadie esté hablando.',
    escala: 'logaritmica',
  },
  calcular: ({ c = 10000, e = 107, h = 1, p = 34000 }) => c * e + h * p,
  ejemplo: {
    valores: { c: 10000, e: 107, h: 1, p: 34000 },
    desarrollo: [
      '10\u202f000 · 107 + 1 · 34\u202f000',
      '1\u202f070\u202f000 + 34\u202f000',
      '1\u202f104\u202f000 bytes',
    ],
  },
  limites:
    'No cuenta lo que guarda el sistema operativo de cada conexión, que es lo mismo en todos. Lo que ocupa un hilo depende de lo honda que haya llegado su pila. En el rastreador de Davis y van Rossum eran unos 50 KB, en Python.',
  cita: {
    recurso: '16_lib_2016_aosa_500l_web_crawler_asyncio_coroutines',
    lugar: '«The Traditional Approach»',
  },
};

export default ecuacion;
