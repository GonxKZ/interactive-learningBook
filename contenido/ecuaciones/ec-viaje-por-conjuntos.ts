import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-viaje-por-conjuntos',
  titulo: 'Lo que se tarda en encontrar el mejor viaje apuntando conjuntos',
  tex: 't = \\frac{(n - 1) \\cdot (n - 2) \\cdot 2^{n - 3} + (n - 1)}{v}',
  seLee:
    'Para cada conjunto de ciudades, cada ciudad en la que se puede haber acabado y cada una a la que se puede ir después. Dividido entre lo que se hace por segundo.',
  simbolos: [
    {
      id: 'ciudades',
      tex: 'n',
      nombre: 'las ciudades',
      seLee: 'ene',
      queEs: 'Por cuántas hay que pasar, contando aquella de la que se sale.',
      unidad: 'ciudades',
      minimo: 3,
      maximo: 60,
      paso: 1,
      inicial: 20,
      escala: 'lineal',
    },
    {
      id: 'velocidad',
      tex: 'v',
      nombre: 'la velocidad',
      seLee: 'uve',
      queEs: 'Cuántas veces por segundo se alarga un viaje a medias.',
      unidad: 'por segundo',
      minimo: 1000000,
      maximo: 1000000000000,
      paso: 1000000,
      inicial: 1000000000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'el tiempo',
    seLee: 'te',
    unidad: 'segundos',
    queEs: 'Lo que se tarda en rellenar la tabla entera.',
  },
  calcular: ({ ciudades = 20, velocidad = 1e9 }) =>
    ((ciudades - 1) * (ciudades - 2) * 2 ** (ciudades - 3) + (ciudades - 1)) / velocidad,
  ejemplo: {
    valores: { ciudades: 20, velocidad: 1000000000 },
    desarrollo: [
      'Con 20 ciudades, 19 · 18 · 2¹⁷ son 44 826 624.',
      'Y 19 más, las salidas de la primera ciudad.',
      'Son 44 826 643 pasos, los mismos que contó el programa.',
      'A mil millones por segundo, 45 milésimas.',
    ],
  },
  limites:
    'Con cada ciudad más se tarda algo más del doble. Antes que el tiempo suele acabarse la memoria, porque la tabla también se dobla.',
  cita: { recurso: 'dpv-2006-ch06', lugar: '§6.6, p. 21' },
};

export default ecuacion;
