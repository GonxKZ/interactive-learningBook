import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-altura-de-un-arbol-b',
  titulo: 'Lo más alto que puede ser un árbol B',
  tex: 'H = 1 + \\log_{k + 1} \\dfrac{n + 1}{2}',
  seLee:
    'El tope de la altura es uno más el logaritmo, en base ka más uno, de la mitad del número de claves más uno.',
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
    {
      id: 'k',
      tex: 'k',
      nombre: 'claves como mínimo',
      seLee: 'ka',
      queEs: 'Las claves que tiene un nodo cuando está a la mitad. Lleno tiene el doble.',
      unidad: null,
      minimo: 1,
      maximo: 500,
      paso: 1,
      inicial: 60,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'H',
    nombre: 'tope de la altura',
    seLee: 'hache',
    unidad: null,
    queEs: 'Los pisos que tendría el árbol si todos sus nodos estuvieran a medias.',
  },
  calcular: ({ n = 1_000_000, k = 60 }) => 1 + Math.log((n + 1) / 2) / Math.log(k + 1),
  ejemplo: {
    valores: { n: 1_000_000, k: 60 },
    desarrollo: ['1 + log₆₁(500 000,5)', '1 + 13,12 / 4,111', '4,192'],
  },
  limites:
    'Es el peor caso, con un solo separador en la raíz y todos los demás nodos a la mitad. La altura es un número entero, así que con un millón de claves son cuatro pisos como mucho.',
  cita: { recurso: 'bayer-mccreight-1970-btrees', lugar: 'p. 117' },
};

export default ecuacion;
