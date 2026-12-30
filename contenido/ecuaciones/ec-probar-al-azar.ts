import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-probar-al-azar',
  titulo: 'Casillas que se miran para encontrar una clave, probando al azar',
  tex: 'E = \\dfrac{1}{\\alpha}\\,\\ln\\dfrac{1}{1 - \\alpha}',
  seLee:
    'Uno partido por alfa, por el logaritmo natural de uno partido por la parte de la tabla que está vacía.',
  simbolos: [
    {
      id: 'a',
      tex: '\\alpha',
      nombre: 'factor de carga',
      seLee: 'alfa',
      queEs: 'Claves entre casillas. Con 0,9 están ocupadas nueve de cada diez.',
      unidad: null,
      minimo: 0.05,
      maximo: 0.99,
      paso: 0.01,
      inicial: 0.9,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'casillas miradas',
    seLee: 'e',
    unidad: null,
    queEs: 'La media entre las claves que están en la tabla.',
  },
  calcular: ({ a = 0.9 }) => Math.log(1 / (1 - a)) / a,
  ejemplo: {
    valores: { a: 0.5 },
    desarrollo: ['1 / 0,5 · ln(1 / (1 − 0,5))', '2 · ln 2', '1,39'],
  },
  limites:
    'Vale si cada intento cae en una casilla al azar. El doble hash se le parece mucho. El sondeo lineal, que prueba las de al lado, mira bastantes más cuando la tabla se llena.',
  cita: { recurso: 'celis-1986-robin-hood', lugar: '§1.3, p. 4' },
};

export default ecuacion;
