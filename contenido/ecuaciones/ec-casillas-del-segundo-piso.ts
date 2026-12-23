import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-casillas-del-segundo-piso',
  titulo: 'Casillas que hacen falta en el segundo piso',
  tex: 'E = n + \\dfrac{n\\,(n - 1)}{m}',
  seLee: 'Una por clave, y una más por cada pareja ordenada que se espera que choque arriba.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'claves',
      seLee: 'ene',
      queEs: 'Cuántas claves hay que guardar.',
      unidad: null,
      minimo: 1,
      maximo: 2000,
      paso: 1,
      inicial: 1000,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'casillas de arriba',
      seLee: 'eme',
      queEs: 'Las del primer piso, que es donde se hacen los grupos.',
      unidad: null,
      minimo: 1,
      maximo: 4000,
      paso: 1,
      inicial: 1000,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'E',
    nombre: 'casillas de abajo',
    seLee: 'e',
    unidad: null,
    queEs: 'La suma de los cuadrados de los grupos, de media entre las funciones de la familia.',
  },
  calcular: ({ n = 1000, m = 1000 }) => n + (n * (n - 1)) / m,
  ejemplo: {
    valores: { n: 1000, m: 1000 },
    desarrollo: ['1000 + 1000 · 999 / 1000', '1000 + 999', '1999'],
  },
  limites:
    'Es un tope para la media. Una función concreta puede dar más, y por eso se cuentan las casillas y se saca otra si salen demasiadas.',
  cita: { recurso: 'mit-6046j-2015-lec08', lugar: 'p. 7' },
};

export default ecuacion;
