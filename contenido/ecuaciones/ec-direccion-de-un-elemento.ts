import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-direccion-de-un-elemento',
  titulo: 'A qué dirección apunta `p + i`',
  tex: 'd = b + i \\cdot t',
  seLee:
    'La dirección del elemento es la del principio más el índice multiplicado por lo que mide un elemento.',
  simbolos: [
    {
      id: 'b',
      tex: 'b',
      nombre: 'principio',
      seLee: 'be',
      queEs: 'La dirección que guarda `p`, contada en bytes.',
      unidad: 'B',
      minimo: 0,
      maximo: 4096,
      paso: 8,
      inicial: 1024,
      escala: 'lineal',
    },
    {
      id: 'i',
      tex: 'i',
      nombre: 'índice',
      seLee: 'i',
      queEs: 'Cuántos elementos se avanza. Con un número negativo se retrocede.',
      unidad: null,
      minimo: -10,
      maximo: 100,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'tamaño',
      seLee: 'te',
      queEs: 'Lo que mide un elemento, `sizeof *p`. Lo pone el compilador a partir del tipo del puntero.',
      unidad: 'B',
      minimo: 1,
      maximo: 64,
      paso: 1,
      inicial: 8,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'd',
    nombre: 'dirección',
    seLee: 'de',
    unidad: 'B',
    queEs: 'El byte donde empieza el elemento.',
  },
  calcular: ({ b = 0, i = 0, t = 0 }) => b + i * t,
  ejemplo: {
    valores: { b: 1024, i: 3, t: 8 },
    desarrollo: [
      'La caja de partículas empieza en el byte 1024 y cada partícula mide 8 bytes.',
      'La cuarta partícula tiene el índice 3, así que hay 3 delante de ella.',
      '3 × 8 = 24 bytes que saltar.',
      '1024 + 24 = 1048.',
    ],
  },
  limites:
    'Da un número para cualquier índice, pero C solo permite los que caen dentro del array o una posición más allá del último. Con los demás, calcular la suma ya es comportamiento indefinido.',
  cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 9' },
};

export default ecuacion;
