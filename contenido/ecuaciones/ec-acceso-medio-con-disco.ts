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
      paso: 10,
      inicial: 100,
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
        'Lo que tarda en llegar una página que no estaba. Unos 10 000 000 ns en un disco que gira y del orden de 100 000 en un SSD.',
      unidad: 'ns',
      minimo: 10000,
      maximo: 10000000,
      paso: 10000,
      inicial: 10000000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'tiempo medio de acceso',
    seLee: 'te',
    unidad: 'ns',
    queEs: 'Lo que tarda un acceso cualquiera, repartiendo entre todos lo que han costado los fallos.',
  },
  calcular: ({ m = 100, p = 0.001, d = 10000000 }) => m + p * d,
  ejemplo: {
    valores: { m: 100, p: 0.001, d: 10000000 },
    desarrollo: ['100 + 0,001 · 10 000 000', '100 + 10 000', '10 100'],
  },
  limites:
    'Supone que mientras se espera al disco no se hace nada más. Si el sistema pide varias páginas a la vez o las adelanta, la espera se reparte y la media baja. Tampoco cuenta lo que tarda el sistema operativo en atender el fallo ni en elegir a quién echa.',
  cita: { recurso: '03-libro-2023-ostep-22-vm-beyondphys-policy', lugar: '§22.1' },
};

export default ecuacion;
