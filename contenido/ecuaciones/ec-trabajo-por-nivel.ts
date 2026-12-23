import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-trabajo-por-nivel',
  titulo: 'Cuánto cambia el trabajo de un piso al siguiente',
  tex: 'r = \\frac{a}{b^d}',
  seLee: 'Erre es a partido por be elevado a de.',
  simbolos: [
    {
      id: 'a',
      tex: 'a',
      nombre: 'trozos',
      seLee: 'a',
      queEs: 'Las veces que el algoritmo se llama a sí mismo.',
      unidad: null,
      minimo: 1,
      maximo: 8,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'b',
      tex: 'b',
      nombre: 'tamaño',
      seLee: 'be',
      queEs: 'Por cuánto se divide el tamaño en cada llamada.',
      unidad: null,
      minimo: 2,
      maximo: 8,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'd',
      tex: 'd',
      nombre: 'grado',
      seLee: 'de',
      queEs:
        'Lo que cuesta partir y juntar crece como ene elevado a este número. Con un 1, un recorrido entero.',
      unidad: null,
      minimo: 0,
      maximo: 3,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'r',
    nombre: 'razón',
    seLee: 'erre',
    unidad: null,
    queEs:
      'Con un 1, todos los pisos trabajan lo mismo. Por debajo manda el primero, y por encima, el último.',
  },
  calcular: ({ a = 2, b = 2, d = 1 }) => a / b ** d,
  ejemplo: {
    valores: {
      a: 2,
      b: 2,
      d: 1,
    },
    desarrollo: ['2 / 2¹', '2 / 2', '1'],
  },
  limites:
    'Los trozos tienen que ser todos de una fracción fija del total. A un quicksort que parte mal no se le puede aplicar.',
  cita: {
    recurso: 'dpv-2006-ch02',
    lugar: 'pp. 59 y 60',
  },
};

export default ecuacion;
