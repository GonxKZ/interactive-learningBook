import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-falsos-positivos-de-bloom',
  titulo: 'Cuántas veces dice «quizá» sin que esté',
  tex: 'f = 100 \\cdot \\left(1 - e^{-k/b}\\right)^k',
  seLee:
    'La parte de bits que están a uno, multiplicada por sí misma tantas veces como sitios se miran, y por cien para que salga en tanto por ciento. Los bits a uno son los que no se han librado de ninguna clave.',
  simbolos: [
    {
      id: 'bits',
      tex: 'b',
      nombre: 'los bits por clave',
      seLee: 'be',
      queEs: 'Lo que mide el filtro, en bits, entre las claves que se le han metido.',
      unidad: 'bits',
      minimo: 2,
      maximo: 24,
      paso: 1,
      inicial: 10,
      escala: 'lineal',
    },
    {
      id: 'sitios',
      tex: 'k',
      nombre: 'los sitios por clave',
      seLee: 'ka',
      queEs: 'Cuántos bits pone a uno cada clave, y cuántos se miran al preguntar.',
      unidad: 'sitios',
      minimo: 1,
      maximo: 16,
      paso: 1,
      inicial: 7,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'f',
    nombre: 'la tasa de falsos positivos',
    seLee: 'efe',
    unidad: '%',
    queEs: 'De cada cien preguntas por algo que no está, cuántas contesta con un «quizá».',
  },
  calcular: ({ bits = 10, sitios = 7 }) => 100 * (1 - Math.exp(-sitios / bits)) ** sitios,
  ejemplo: {
    valores: { bits: 10, sitios: 7 },
    desarrollo: [
      'Con siete sitios y diez bits por clave, un bit se queda a cero con probabilidad e elevado a −0,7, que es 0,497.',
      'Están a uno los demás, 0,503.',
      'Que lo estén los siete que se miran es 0,503 elevado a siete, 0,0082, un 0,82 %.',
    ],
  },
  limites:
    'Da por hecho que cada sitio cae al azar y sin relación con los demás. Con filtros de unas decenas de bits se queda corta.',
  cita: { recurso: 'broder-mitzenmacher-2005-bloom', lugar: 'pp. 3-4' },
};

export default ecuacion;
