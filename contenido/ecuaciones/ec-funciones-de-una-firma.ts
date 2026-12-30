import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-funciones-de-una-firma',
  titulo: 'Cuántas funciones caben en una firma',
  tex: 'f = r^e',
  seLee: 'El número de funciones es erre elevado a e.',
  simbolos: [
    {
      id: 'r',
      tex: 'r',
      nombre: 'respuestas posibles',
      seLee: 'erre',
      queEs: 'Cuántos valores tiene el tipo que se devuelve. Con `bool` son 2.',
      unidad: null,
      minimo: 1,
      maximo: 10,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'e',
      tex: 'e',
      nombre: 'entradas distintas',
      seLee: 'e',
      queEs:
        'Cuántos casos se le pueden dar a la función. Con varios parámetros se multiplican los valores de cada uno.',
      unidad: null,
      minimo: 0,
      maximo: 16,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'f',
    nombre: 'funciones',
    seLee: 'efe',
    unidad: null,
    queEs: 'De cuántas maneras se puede contestar a todos los casos. El tipo las acepta todas.',
  },
  calcular: ({ r = 1, e = 0 }) => r ** e,
  ejemplo: {
    valores: { r: 2, e: 2 },
    desarrollo: [
      'Una función de tipo `bool(bool)` recibe `false` o `true`. Son 2 entradas.',
      'Para la primera se puede elegir entre 2 respuestas, y para la segunda, también.',
      '2 · 2 = 2² = 4 funciones.',
    ],
  },
  limites:
    'Cuenta funciones que siempre terminan y que contestan lo mismo a los mismos datos. Una que lea el reloj o que no acabe nunca tiene el mismo tipo y no está en la cuenta.',
  cita: { recurso: '08-book-2019-milewski-ctfp', lugar: '§9.3, p. 144 y 145' },
};

export default ecuacion;
