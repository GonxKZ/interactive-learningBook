import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-preguntas-por-mitades',
  titulo: 'Cuántas preguntas hacen falta partiendo por la mitad',
  tex: 'p = \\lfloor \\log_2 n \\rfloor + 1',
  seLee: 'Las preguntas son el logaritmo en base dos del tamaño de la lista, sin sus decimales, y una más.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'tamaño de la lista',
      seLee: 'ene',
      queEs:
        'Cuántos números hay en la lista, que tiene que estar ordenada. El mando dobla el tamaño cada vez que avanza lo mismo.',
      unidad: ['número', 'números'],
      minimo: 1,
      maximo: 1073741824,
      paso: 1,
      inicial: 1000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'preguntas',
    seLee: 'pe',
    unidad: ['pregunta', 'preguntas'],
    queEs: 'Los números que hay que mirar en el peor caso, cuando el que se busca sale el último o no está.',
  },
  calcular: ({ n = 1 }) => Math.floor(Math.log2(n)) + 1,
  ejemplo: {
    valores: { n: 1000 },
    desarrollo: ['log₂ 1000 = 9,97', 'sin los decimales queda 9', '9 + 1 = 10'],
  },
  limites:
    'Vale para una lista ordenada en la que se puede ir directamente al elemento del medio. Cuenta preguntas y no tiempo. Con listas pequeñas, mirar los números de uno en uno puede ser más rápido.',
  cita: { recurso: 'dpv-2006-ch02', lugar: 'p. 60' },
};

export default ecuacion;
