import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-niveles-de-un-indice',
  titulo: 'Cuántas páginas hay que leer para llegar a una fila',
  tex: 'L = 1 + \\left\\lceil \\log_{h} \\frac{n}{f} \\right\\rceil',
  seLee:
    'Las páginas que se leen son la hoja y tantos nodos como veces haya que dividir las hojas entre los hijos de cada nodo hasta que quede uno.',
  simbolos: [
    {
      id: 'filas',
      tex: 'n',
      nombre: 'las filas',
      seLee: 'ene',
      queEs: 'Cuántas hay en la tabla.',
      unidad: ['fila', 'filas'],
      minimo: 1000,
      maximo: 1e12,
      paso: 1000,
      inicial: 1_000_000,
      escala: 'logaritmica',
    },
    {
      id: 'porHoja',
      tex: 'f',
      nombre: 'las filas de cada hoja',
      seLee: 'efe',
      queEs: 'Las que caben en una página, contando con que no esté llena del todo.',
      unidad: ['fila', 'filas'],
      minimo: 1,
      maximo: 1000,
      paso: 1,
      inicial: 115,
      escala: 'logaritmica',
    },
    {
      id: 'hijos',
      tex: 'h',
      nombre: 'los hijos de cada nodo',
      seLee: 'hache',
      queEs: 'Cuántas páginas de debajo puede señalar una.',
      unidad: ['hijo', 'hijos'],
      minimo: 2,
      maximo: 2000,
      paso: 1,
      inicial: 393,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'L',
    nombre: 'las páginas que se leen',
    seLee: 'ele',
    unidad: ['página', 'páginas'],
    queEs: 'De la raíz a la hoja, si no hay ninguna en la memoria.',
    escala: 'lineal',
  },
  calcular: ({ filas = 1, porHoja = 1, hijos = 2 }) =>
    // La resta es por el redondeo: el logaritmo de una potencia exacta puede salir un pelo por encima.
    1 + Math.max(0, Math.ceil(Math.log(filas / porHoja) / Math.log(hijos) - 1e-9)),
  ejemplo: {
    valores: { filas: 1_000_000, porHoja: 115, hijos: 393 },
    desarrollo: [
      'Un millón de filas, a 115 por hoja, son unas 8696 hojas.',
      'Con 393 hijos por nodo hacen falta 23 nodos para señalarlas, y uno más para señalar esos 23.',
      'Son dos niveles de nodos y uno de hojas, 3 páginas.',
    ],
  },
  limites:
    'Supone que todos los nodos tienen los mismos hijos. En un árbol de verdad unos están más llenos que otros, y cerca del límite puede salir un nivel más.',
  cita: { recurso: '16_pap_1979_comer_the_ubiquitous_b_tree', lugar: '§2, p. 7' },
};

export default ecuacion;
