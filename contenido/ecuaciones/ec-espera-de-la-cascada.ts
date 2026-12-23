import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-espera-de-la-cascada',
  titulo: 'Lo que hay que esperar a un sumador en cascada',
  tex: 'T = (2 \\cdot n + 4) \\cdot t',
  seLee: 'La espera es el doble del número de cifras más cuatro, multiplicado por lo que tarda una puerta.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'cifras',
      seLee: 'ene',
      queEs: 'Cuántas cifras binarias tienen los números que se suman. Hay un sumador completo por cada una.',
      unidad: 'cifras',
      minimo: 2,
      maximo: 128,
      paso: 1,
      inicial: 64,
      escala: 'logaritmica',
    },
    {
      id: 't',
      tex: 't',
      nombre: 'retardo de una puerta',
      seLee: 'te minúscula',
      queEs: 'Lo que tarda una NAND en poner en su salida la respuesta a lo que le acaba de llegar.',
      unidad: 'ps',
      minimo: 1,
      maximo: 100,
      paso: 1,
      inicial: 10,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'T',
    nombre: 'espera',
    seLee: 'te mayúscula',
    unidad: 'ps',
    queEs: 'El tiempo que hay que dejar pasar antes de leer el resultado, sean cuales sean los números.',
  },
  calcular: ({ n = 0, t = 0 }) => (2 * n + 4) * t,
  ejemplo: {
    valores: { n: 64, t: 10 },
    desarrollo: ['(2 · 64 + 4) · 10', '(128 + 4) · 10', '132 · 10', '1320 ps'],
  },
  limites:
    'Vale para sumadores completos de nueve NAND con acarreo de entrada, y supone que todas las puertas tardan lo mismo. Con otras puertas cambian el 2 y el 4, pero la espera sigue creciendo en proporción al número de cifras.',
  cita: { recurso: 'dpv-2006-ch01', lugar: 'ejercicio 1.30, p. 50, profundidad de una suma con acarreo' },
};

export default ecuacion;
