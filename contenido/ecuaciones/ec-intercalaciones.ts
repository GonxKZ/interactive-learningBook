import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

/** Sin factoriales, que se salen de la cuenta mucho antes que el resultado. */
const intercalaciones = (n: number, m: number): number =>
  Array.from({ length: m }, (_, i) => i + 1).reduce((filas, i) => Math.round((filas * (n + i)) / i), 1);

const ecuacion: Ecuacion = {
  id: 'ec-intercalaciones',
  titulo: 'Cuántas filas se pueden formar con dos programas',
  tex: 'F = \\frac{(n + m)!}{n!\\, m!}',
  seLee:
    'Las filas son el factorial de ene más eme, partido por el factorial de ene y por el factorial de eme.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'operaciones del primer hilo',
      seLee: 'ene',
      queEs: 'Las lecturas y escrituras del primer hilo, que van en la fila en el orden de su programa.',
      unidad: ['operación', 'operaciones'],
      minimo: 1,
      maximo: 12,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'operaciones del segundo hilo',
      seLee: 'eme',
      queEs: 'Las del segundo hilo, también por orden.',
      unidad: ['operación', 'operaciones'],
      minimo: 1,
      maximo: 12,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'filas posibles',
    seLee: 'efe',
    unidad: ['fila', 'filas'],
    queEs: 'De cuántas maneras distintas se pueden mezclar los dos programas sin desordenar ninguno.',
  },
  calcular: ({ n = 2, m = 2 }) => intercalaciones(n, m),
  ejemplo: {
    valores: { n: 2, m: 2 },
    desarrollo: [
      'La fila tiene 2 + 2 = 4 huecos, y cuatro cosas distintas se pueden ordenar de 4! = 24 maneras.',
      'Las dos del primer hilo tienen que ir por orden, así que solo vale una de cada 2! = 2.',
      'Con las del segundo hilo pasa lo mismo, y queda una de cada 2! = 2.',
      '24 ÷ 2 ÷ 2 = 6 filas.',
    ],
  },
  limites:
    'Cuenta filas, no resultados: varias filas pueden acabar igual. Tampoco dice que todas sean igual de probables. Y vale mientras cada hilo respete su programa. Si las cuatro operaciones pudieran ir en cualquier orden, habría 24.',
  cita: { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§3.4, pp. 22-23' },
};

export default ecuacion;
