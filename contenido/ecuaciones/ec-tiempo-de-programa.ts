import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-tiempo-de-programa',
  titulo: 'Lo que tarda un programa',
  tex: 't = N \\cdot \\mathit{CPI} \\cdot T',
  seLee:
    'El tiempo es el número de instrucciones ejecutadas, por los ciclos que cuesta cada una de media, por lo que dura un ciclo.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'instrucciones ejecutadas',
      seLee: 'ene',
      queEs:
        'Las que ejecuta el procesador, no las que hay escritas. Un bucle de seis instrucciones que da mil vueltas cuenta seis mil.',
      unidad: 'millones',
      minimo: 1,
      maximo: 200,
      paso: 0.1,
      inicial: 63.7,
      escala: 'lineal',
    },
    {
      id: 'cpi',
      tex: '\\mathit{CPI}',
      nombre: 'ciclos por instrucción',
      seLee: 'ce pe i',
      queEs: 'Cuántos ciclos cuesta cada instrucción, de media.',
      unidad: ['ciclo', 'ciclos'],
      minimo: 0.1,
      maximo: 4,
      paso: 0.05,
      inicial: 1.1,
      escala: 'lineal',
    },
    {
      id: 'T',
      tex: 'T',
      nombre: 'periodo',
      seLee: 'te mayúscula',
      queEs: 'Lo que dura un ciclo. Es uno partido por la frecuencia.',
      unidad: 'ns',
      minimo: 0.1,
      maximo: 2,
      paso: 0.01,
      inicial: 0.26,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'tiempo del programa',
    seLee: 'te',
    unidad: 'ms',
    queEs:
      'Lo que tarda. Millones de instrucciones por nanosegundos dan milésimas de segundo, y por eso las unidades cuadran sin más.',
  },
  calcular: ({ N = 63.7, cpi = 1.1, T = 0.26 }) => N * cpi * T,
  ejemplo: {
    valores: { N: 10, cpi: 1.5, T: 0.5 },
    desarrollo: ['10 · 1,5 · 0,5', '15 · 0,5', '7,5'],
  },
  limites:
    'Es una igualdad exacta, porque el CPI se calcula dividiendo los ciclos entre las instrucciones. El peligro está en cambiar un número y suponer que los otros se quedan quietos. Al subir la frecuencia, la memoria no se da más prisa, así que cada espera cuesta más ciclos y el CPI sube.',
  cita: { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
};

export default ecuacion;
