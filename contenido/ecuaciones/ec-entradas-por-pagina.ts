import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-entradas-por-pagina',
  titulo: 'Cuántas entradas nuevas comparten el viaje de una página',
  tex: 'M = \\frac{P}{e} \\cdot \\frac{1}{1 + r}',
  seLee:
    'Las entradas nuevas de cada página son las que caben en ella, por la parte de todas las entradas que está en la memoria.',
  simbolos: [
    {
      id: 'P',
      tex: 'P',
      nombre: 'tamaño de la página',
      seLee: 'pe',
      queEs: 'Lo que se lee y se vuelve a escribir para meter entradas nuevas en una hoja.',
      unidad: 'bytes',
      minimo: 1024,
      maximo: 65_536,
      paso: 1024,
      inicial: 4096,
      escala: 'logaritmica',
    },
    {
      id: 'e',
      tex: 'e',
      nombre: 'tamaño de la entrada',
      seLee: 'e',
      queEs:
        'Lo que ocupa una entrada. Con entradas grandes caben pocas en la página, y hay menos entre las que repartir.',
      unidad: 'bytes',
      minimo: 8,
      maximo: 1024,
      paso: 8,
      inicial: 16,
      escala: 'logaritmica',
    },
    {
      id: 'r',
      tex: 'r',
      nombre: 'veces mayor',
      seLee: 'erre',
      queEs: 'Cuántas veces mayor es el árbol del disco que el de la memoria.',
      unidad: null,
      minimo: 1,
      maximo: 10_000,
      paso: 1,
      inicial: 25,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'entradas nuevas por página',
    seLee: 'eme',
    unidad: null,
    queEs:
      'Entre cuántas entradas se reparte leer una página y volver a escribirla. En un árbol B que no cabe en la memoria es 1.',
  },
  calcular: ({ P = 4096, e = 16, r = 25 }) => P / e / (1 + r),
  ejemplo: {
    valores: { P: 4096, e: 16, r: 25 },
    desarrollo: [
      'En una página de 4096 bytes caben 4096 / 16 = 256 entradas.',
      'Si el árbol del disco es 25 veces mayor que el de la memoria, de cada 26 entradas una está en la memoria.',
      '256 / 26 = 9,8. Cada página que se escribe lleva casi diez entradas nuevas.',
    ],
  },
  limites:
    'Es una media, y supone que las claves nuevas se reparten por igual entre todas las páginas. Si llegan agrupadas, unas páginas reciben muchas y otras ninguna.',
  cita: { recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree', lugar: '§3.2, p. 13' },
};

export default ecuacion;
