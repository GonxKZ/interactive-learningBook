import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-calculo-de-servilleta',
  titulo: 'Una cuenta de servilleta',
  tex: 'C = n \\cdot (l \\cdot f + k)',
  seLee:
    'Los elementos, por lo que cuesta cada uno, que es lo que se espera por sus líneas y lo que se tarda en calcular.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'los elementos',
      seLee: 'ene',
      queEs: 'Cuántos se recorren en un fotograma.',
      unidad: null,
      minimo: 1,
      maximo: 10000000,
      paso: 1,
      inicial: 400000,
      escala: 'logaritmica',
    },
    {
      id: 'l',
      tex: 'l',
      nombre: 'las líneas de cada uno',
      seLee: 'ele',
      queEs:
        'Las que hay que traer de la memoria, de media. Los objetos desordenados son 2,13, los objetos seguidos 1,75 y lo justo 0,31.',
      unidad: 'líneas',
      minimo: 0,
      maximo: 8,
      paso: 0.01,
      inicial: 2.13,
      escala: 'lineal',
    },
    {
      id: 'f',
      tex: 'f',
      nombre: 'lo que se espera por una',
      seLee: 'efe',
      queEs: 'Acton redondea a 200 ciclos.',
      unidad: 'ciclos',
      minimo: 1,
      maximo: 500,
      paso: 1,
      inicial: 200,
      escala: 'lineal',
    },
    {
      id: 'k',
      tex: 'k',
      nombre: 'lo que se calcula',
      seLee: 'ka',
      queEs: 'Diez ciclos por cada multiplicar y sumar, y cinco por una suma suelta.',
      unidad: 'ciclos',
      minimo: 0,
      maximo: 1000,
      paso: 1,
      inicial: 35,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'lo que cuesta un fotograma',
    seLee: 'ce',
    unidad: 'ciclos',
    queEs: 'A 3 GHz y 60 imágenes por segundo, un fotograma tiene 50 millones.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 400000, l = 2.13, f = 200, k = 35 }) => Math.round(n * (l * f + k)),
  ejemplo: {
    valores: { n: 400000, l: 2.13, f: 200, k: 35 },
    desarrollo: ['400 000 · (2,13 · 200 + 35)', '400 000 · (426 + 35)', '184 400 000 ciclos'],
  },
  limites:
    'Supone que cada línea se espera entera antes de pedir la siguiente. Un procesador espera varias a la vez y se adelanta a las que van seguidas, así que la cifra de verdad es menor, y mucho menor cuando se recorre en orden.',
  cita: { recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 94 a 99' },
};

export default ecuacion;
