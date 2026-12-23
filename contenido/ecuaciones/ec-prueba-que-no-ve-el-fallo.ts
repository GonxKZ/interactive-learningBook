import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-prueba-que-no-ve-el-fallo',
  titulo: 'Lo probable que es que una prueba no vea el fallo',
  tex: 'P = 100 \\left(1 - \\frac{1}{f}\\right)^{n}',
  seLee:
    'La probabilidad de no ver el fallo ni una vez es la de librarse en una repetición, multiplicada por sí misma tantas veces como repeticiones haya. El cien la pasa a tanto por ciento.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'uno de cada cuántos',
      seLee: 'efe',
      queEs:
        'De cada cuántas repeticiones sale mal una, por término medio. Cuanto mayor es, más raro es el fallo.',
      unidad: 'repeticiones por fallo',
      minimo: 10,
      maximo: 1000000000,
      paso: 1,
      inicial: 500000,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'n',
      nombre: 'repeticiones de la prueba',
      seLee: 'ene',
      queEs: 'Cuántas veces se ejecuta lo que se quiere probar antes de darlo por bueno.',
      unidad: 'repeticiones',
      minimo: 1,
      maximo: 10000000000,
      paso: 1,
      inicial: 50000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'P',
    nombre: 'probabilidad de no ver nada',
    seLee: 'pe',
    unidad: '%',
    queEs: 'De cada cien pruebas de ese tamaño, cuántas acabarían bien con el fallo dentro.',
  },
  calcular: ({ f = 10, n = 1 }) => 100 * Math.exp(n * Math.log1p(-1 / f)),
  ejemplo: {
    valores: { f: 500000, n: 50000 },
    desarrollo: ['1 − 1/500 000 = 0,999998', '0,999998 elevado a 50 000 = 0,905', 'por 100, 90,5 %'],
  },
  limites:
    'Supone que cada repetición falla o no por su cuenta. Los fallos de concurrencia suelen venir juntos, cuando los hilos coinciden de cierta manera, así que las pruebas que no ven nada son todavía más de las que dice la fórmula.',
  cita: { recurso: 'dpv-2006-ch06', lugar: 'ejercicio 6.23' },
};

export default ecuacion;
