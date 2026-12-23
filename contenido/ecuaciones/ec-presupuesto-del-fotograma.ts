import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-presupuesto-del-fotograma',
  titulo: 'Cuántos ciclos le tocan a cada píxel',
  tex: 'c = \\frac{1000 \\cdot f}{r \\cdot n}',
  seLee:
    'Los ciclos que hay para cada píxel son los que da el procesador en un segundo, repartidos entre las imágenes de ese segundo y entre los píxeles de cada una. El mil pasa de megahercios a miles.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'el reloj del procesador',
      seLee: 'efe',
      queEs: 'Millones de ciclos por segundo. Un 386 de 1991 iba a 20.',
      unidad: 'MHz',
      minimo: 1,
      maximo: 200,
      paso: 1,
      inicial: 20,
      escala: 'logaritmica',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'las imágenes por segundo',
      seLee: 'erre',
      queEs: 'Cuántas veces por segundo pinta el monitor la pantalla entera. En un VGA, 60 o 70.',
      unidad: 'Hz',
      minimo: 10,
      maximo: 75,
      paso: 1,
      inicial: 60,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'los píxeles de cada imagen',
      seLee: 'ene',
      queEs: 'En miles. Con 320 × 240 son 76,8, y con 320 × 200, 64.',
      unidad: ['mil', 'miles'],
      minimo: 4,
      maximo: 308,
      paso: 0.1,
      inicial: 76.8,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'c',
    nombre: 'los ciclos por píxel',
    seLee: 'ce',
    unidad: ['ciclo', 'ciclos'],
    queEs: 'Todo lo que se puede gastar en un píxel si hay que tocarlos todos en cada imagen.',
    escala: 'logaritmica',
  },
  calcular: ({ f = 20, r = 60, n = 76.8 }) => (1000 * f) / (r * n),
  ejemplo: {
    valores: { f: 20, r: 60, n: 76.8 },
    desarrollo: ['1000 · 20 / (60 · 76,8)', '20 000 / 4608', '4,34'],
  },
  limites:
    'Reparte todos los ciclos entre los píxeles, como si el juego no tuviera que leer el teclado, mover a nadie ni hacer sonar nada. Tampoco cuenta lo que se para el procesador cuando la memoria no responde a tiempo, que en la de vídeo es casi siempre.',
  cita: {
    recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
    lugar: 'cap. 49, «Works Fast, Looks Great»',
  },
};

export default ecuacion;
