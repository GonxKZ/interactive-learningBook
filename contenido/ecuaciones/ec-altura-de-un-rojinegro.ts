import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-altura-de-un-rojinegro',
  titulo: 'Lo más alto que puede ser un rojinegro',
  tex: 'H = 2\\,\\log_2(n + 1)',
  seLee: 'El tope de la altura es el doble del logaritmo en base dos del número de claves más uno.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'claves',
      seLee: 'ene',
      queEs: 'Cuántas claves hay en el árbol.',
      unidad: null,
      minimo: 1,
      maximo: 1_000_000_000,
      paso: 1,
      inicial: 1_000_000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'H',
    nombre: 'tope de la altura',
    seLee: 'hache',
    unidad: null,
    queEs: 'Lo más que pueden medir los caminos de arriba abajo, contando en nodos.',
  },
  calcular: ({ n = 1_000_000 }) => 2 * Math.log2(n + 1),
  ejemplo: {
    valores: { n: 1_000_000 },
    desarrollo: ['2 · log₂(1 000 001)', '2 · 19,93', '39,86'],
  },
  limites:
    'Es un tope y no una previsión. Con las claves en un orden cualquiera, un rojinegro se queda cerca de la mitad. Como la altura es un número entero, con un millón de claves son 39.',
  cita: { recurso: 'sedgewick-2008-llrb', lugar: 'p. 3' },
};

export default ecuacion;
