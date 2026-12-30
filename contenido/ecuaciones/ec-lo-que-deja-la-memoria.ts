import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-lo-que-deja-la-memoria',
  titulo: 'Las operaciones por segundo que deja hacer la memoria al multiplicar por teselas',
  tex: 'P = \\dfrac{b\\,r\\,M}{4}',
  seLee:
    'Las operaciones por segundo son el lado de la tesela, por las veces que se aprovecha cada dato en la L2, por lo que da la memoria, partido por cuatro.',
  simbolos: [
    {
      id: 'b',
      tex: 'b',
      nombre: 'lado de la tesela',
      seLee: 'be',
      queEs:
        'Los resultados que calcula un bloque de hilos son un cuadrado con este lado. Para sumarles una columna de A y una fila de B se leen 2b números y se hacen b² multiplicaciones con su suma.',
      unidad: null,
      minimo: 8,
      maximo: 512,
      paso: 8,
      inicial: 32,
      escala: 'logaritmica',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'veces que se aprovecha en la L2',
      seLee: 'erre',
      queEs:
        'Cuántos bloques usan cada número que llega de la memoria mientras sigue en la L2. Si cada bloque trae los suyos, uno.',
      unidad: null,
      minimo: 1,
      maximo: 16,
      paso: 0.5,
      inicial: 1,
      escala: 'lineal',
    },
    {
      id: 'M',
      tex: 'M',
      nombre: 'lo que da la memoria',
      seLee: 'eme',
      queEs: 'Los bytes por segundo que da la memoria de la GPU cuando solo se lee.',
      unidad: 'GB/s',
      minimo: 20,
      maximo: 4000,
      paso: 10,
      inicial: 250,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'P',
    nombre: 'operaciones por segundo',
    seLee: 'pe',
    unidad: 'GFLOP/s',
    queEs: 'A lo que se podría llegar si lo único que contara fuera traer los datos.',
  },
  // 2b² operaciones por cada 2b números de 4 bytes son b / 4 operaciones por byte.
  calcular: ({ b = 32, r = 1, M = 250 }) => (b * r * M) / 4,
  ejemplo: {
    valores: { b: 128, r: 2, M: 250 },
    desarrollo: [
      'Con teselas de 128, cada byte sirve para 128 / 4 = 32 operaciones',
      'Si lo usan dos bloques, para 64',
      '64 operaciones por byte × 250 GB/s = 16 000 GFLOP/s',
    ],
  },
  limites:
    'Es un tope, y solo el de la memoria global. Las unidades de cálculo tienen el suyo, y la memoria compartida también. Supone teselas cuadradas y matrices grandes, en las que escribir el resultado no se nota.',
  cita: {
    recurso: '17-2022-boehm-cuda-matmul-worklog',
    lugar: '§Lower Bounding the Fastest Possible Runtime',
  },
};

export default ecuacion;
