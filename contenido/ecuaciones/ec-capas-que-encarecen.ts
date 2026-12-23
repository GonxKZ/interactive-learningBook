import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-capas-que-encarecen',
  titulo: 'Lo que cuestan varias capas, una encima de otra',
  tex: 'V = (1 + f)^{n}',
  seLee: 'Las veces que cuesta más son uno más efe, elevado al número de capas.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'recargo de cada capa',
      seLee: 'efe',
      queEs: 'Lo que cada capa gasta de más, en tanto por uno. Con 0,5 gasta la mitad más.',
      unidad: null,
      minimo: 0,
      maximo: 1,
      paso: 0.01,
      inicial: 0.5,
      escala: 'lineal',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'capas',
      seLee: 'ene',
      queEs: 'Cuántas capas hay que atravesar.',
      unidad: null,
      minimo: 0,
      maximo: 10,
      paso: 1,
      inicial: 6,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'V',
    nombre: 'veces más caro',
    seLee: 'uve',
    unidad: null,
    queEs:
      'Cuántas veces cuesta lo mismo que hecho directamente. Un 1 quiere decir que no cuesta nada de más.',
  },
  calcular: ({ f = 0.5, n = 6 }) => (1 + f) ** n,
  ejemplo: {
    valores: { f: 0.5, n: 6 },
    desarrollo: ['1,5 × 1,5 × 1,5 × 1,5 × 1,5 × 1,5', '11,4 veces'],
  },
  limites:
    'Supone que cada capa hace pasar por la de debajo todo su trabajo y que todas encarecen lo mismo. Una capa que resuelve sola la mayoría de las peticiones, como una caché, abarata en lugar de encarecer. Y si el compilador mete una capa dentro de otra, el recargo de esa frontera puede quedarse en nada.',
  cita: { recurso: '16_pap_1983_lampson_hints_for_computer_system_design', lugar: 'p. 4' },
};

export default ecuacion;
