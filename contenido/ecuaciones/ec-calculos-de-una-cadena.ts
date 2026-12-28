import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-calculos-de-una-cadena',
  titulo: 'Rehacerlo todo cada vez que algo se mueve',
  tex: 'C = \\frac{m \\cdot (m + 1)}{2} + m \\cdot q',
  seLee:
    'Los productos de matrices son la suma de uno hasta las que se mueven, y además una vez por cada movimiento las que cuelgan del final.',
  simbolos: [
    {
      id: 'm',
      tex: 'm',
      nombre: 'las piezas que se mueven',
      seLee: 'eme',
      queEs: 'Cada una lleva a la siguiente, y se mueven todas en el mismo fotograma, en cualquier orden.',
      unidad: ['pieza', 'piezas'],
      minimo: 1,
      maximo: 30,
      paso: 1,
      inicial: 5,
      escala: 'lineal',
    },
    {
      id: 'q',
      tex: 'q',
      nombre: 'las que cuelgan y no se mueven',
      seLee: 'cu',
      queEs: 'Las lleva la última de las que se mueven. En la grúa, el contenedor.',
      unidad: ['pieza', 'piezas'],
      minimo: 0,
      maximo: 30,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'C',
    nombre: 'los productos de matrices',
    seLee: 'ce',
    unidad: ['producto', 'productos'],
    queEs: 'Los que se hacen en un fotograma. Con la bandera serían m + q.',
    escala: 'lineal',
  },
  calcular: ({ m = 5, q = 1 }) => (m * (m + 1)) / 2 + m * q,
  ejemplo: {
    valores: { m: 5, q: 1 },
    desarrollo: ['5 · 6 / 2 + 5 · 1', '15 + 5', '20 productos'],
  },
  limites:
    'Cuenta los productos si al mover una pieza se rehacen ella y todas las que lleva, y si cada una lleva solo a otra. En Nystrom son cuatro que se mueven y ninguna más, y salen diez.',
  cita: { recurso: '15_lib_2014_nystrom_gpp_dirty_flag', lugar: '«Cached world transforms»' },
};

export default ecuacion;
