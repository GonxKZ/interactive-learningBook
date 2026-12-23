import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-coste-por-celda-recuperada',
  titulo: 'Lo que cuesta cada celda que vuelve',
  tex: 'C = \\frac{V + T}{T - V}',
  seLee:
    'Las celdas que hay que mirar por cada una que se recupera son las vivas más todas, entre las que no están vivas.',
  simbolos: [
    {
      id: 't',
      tex: 'T',
      nombre: 'todas las celdas',
      seLee: 'te',
      queEs: 'Las que hay en la zona de listas. Al acabar de marcar se recorren todas, una por una.',
      unidad: null,
      minimo: 1000,
      maximo: 30000,
      paso: 500,
      inicial: 15000,
      escala: 'lineal',
    },
    {
      id: 'v',
      tex: 'V',
      nombre: 'celdas vivas',
      seLee: 'uve',
      queEs:
        'Aquellas a las que se llega desde los registros base. Se visitan al marcar, y no se recupera ninguna.',
      unidad: null,
      minimo: 0,
      maximo: 29000,
      paso: 100,
      inicial: 7500,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'visitas por celda recuperada',
    seLee: 'ce',
    unidad: null,
    queEs: 'Cuántas celdas hay que mirar para que vuelva una a la lista libre.',
  },
  calcular: ({ t = 15000, v = 7500 }) => (v < t ? (v + t) / (t - v) : Infinity),
  ejemplo: {
    valores: { t: 15000, v: 7500 },
    desarrollo: ['(7500 + 15 000) / (15 000 − 7500)', '22 500 / 7500', '3'],
  },
  limites:
    'Cuenta igual visitar una celda al marcar que al recorrer la memoria, y lo primero suele ser más lento. Si están todas vivas no vuelve ninguna, y la división deja de tener sentido. El programa se queda sin memoria.',
  cita: { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§4.c, p. 27' },
};

export default ecuacion;
