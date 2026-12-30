import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tope-de-la-lista-de-trabajo',
  titulo: 'Cuántas evaluaciones hacen falta como mucho',
  tex: 'E = b + h \\cdot a',
  seLee:
    'El tope de evaluaciones es el número de bloques más la altura del retículo por el número de flechas.',
  simbolos: [
    {
      id: 'b',
      tex: 'b',
      nombre: 'bloques',
      seLee: 'be',
      queEs:
        'Los que tiene la función. Cada uno se evalúa una vez, porque al principio están todos en la lista.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'altura del retículo',
      seLee: 'hache',
      queEs:
        'Las veces que puede cambiar lo que se sabe de un bloque. Con conjuntos de variables, cuántas variables hay.',
      unidad: null,
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 7,
      escala: 'logaritmica',
    },
    {
      id: 'a',
      tex: 'a',
      nombre: 'flechas',
      seLee: 'a',
      queEs:
        'Las del grafo. Cuando cambia un bloque hay que volver a mirar los que dependen de él, uno por flecha.',
      unidad: null,
      minimo: 1,
      maximo: 2000,
      paso: 1,
      inicial: 4,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'tope de evaluaciones',
    seLee: 'e',
    unidad: null,
    queEs: 'Más no pueden ser. Menos, casi siempre.',
  },
  calcular: ({ b = 1, h = 1, a = 1 }) => b + h * a,
  ejemplo: {
    valores: { b: 4, h: 7, a: 4 },
    desarrollo: ['7 × 4 = 28', '4 + 28 = 32'],
  },
  limites:
    'Es el peor caso, con todos los conjuntos creciendo de uno en uno. En `suma_cuadrados` han bastado seis evaluaciones. Tampoco cuenta lo que se tarda en cada una, que crece con el tamaño de los conjuntos.',
  cita: {
    recurso: '06-2026-moller-schwartzbach-static-program-analysis',
    lugar: '§5.3, págs. 60 y 61',
  },
};

export default ecuacion;
