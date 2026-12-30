import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-acceso-medio-con-disco',
  titulo: 'Lo que cuesta de media tocar una página',
  tex: 'T = M + p \\cdot D',
  seLee:
    'El tiempo medio de un acceso es lo que tarda la memoria, más la proporción de veces que falla por lo que tarda el disco.',
  simbolos: [
    {
      id: 'm',
      tex: 'M',
      nombre: 'la memoria',
      seLee: 'eme',
      queEs: 'Lo que tarda un acceso cuando la página ya está en un marco. Se paga siempre.',
      unidad: 'ns',
      minimo: 10,
      maximo: 200,
      paso: 2,
      inicial: 16,
      escala: 'lineal',
    },
    {
      id: 'p',
      tex: 'p',
      nombre: 'proporción de fallos',
      seLee: 'pe',
      queEs: 'De cada acceso, qué parte acaba en el disco. Con 0,001 falla uno de cada mil.',
      unidad: null,
      minimo: 0.000001,
      maximo: 1,
      paso: 0.000001,
      inicial: 0.001,
      escala: 'logaritmica',
    },
    {
      id: 'd',
      tex: 'D',
      nombre: 'el disco',
      seLee: 'de',
      queEs:
        'Lo que tarda en llegar una página que no estaba. Unos 34 000 ns en el SSD de `vueltas.c` y unos 10 000 000 en un disco que gira.',
      unidad: 'ns',
      minimo: 10000,
      maximo: 10000000,
      paso: 1000,
      inicial: 34000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'tiempo medio de acceso',
    seLee: 'te',
    unidad: 'ns',
    queEs: 'Lo que tarda un acceso cualquiera, repartiendo entre todos lo que han costado los fallos.',
    escala: 'logaritmica',
  },
  calcular: ({ m = 16, p = 0.001, d = 34000 }) => m + p * d,
  ejemplo: {
    valores: { m: 16, p: 0.001, d: 34000 },
    desarrollo: ['16 + 0,001 · 34 000', '16 + 34', '50'],
  },
  limites:
    'Supone que mientras se espera al disco no se hace nada más. Si el sistema pide varias páginas a la vez o las adelanta, la espera se reparte y la media baja. Con un tiempo sacado de la ficha de un disco faltaría sumar lo que tarda el sistema operativo en atender el fallo. Los 34 000 ns de `vueltas.c` ya lo llevan dentro.',
  cita: { recurso: '03-libro-2023-ostep-22-vm-beyondphys-policy', lugar: '§22.1' },
};

export default ecuacion;
