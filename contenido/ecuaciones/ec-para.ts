import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-para',
  titulo: 'La probabilidad de que una fila vecina se quede sin refresco',
  tex: 'F = \\left(1 - \\frac{p}{2}\\right)^{N}',
  seLee: 'La probabilidad de fallo es uno menos la mitad de pe, elevado al número de golpes.',
  simbolos: [
    {
      id: 'p',
      tex: 'p',
      nombre: 'probabilidad de refrescar',
      seLee: 'pe',
      queEs:
        'De cada vez que se cierra una fila, en qué proporción se refresca a una de sus dos vecinas. A cada una le toca la mitad.',
      unidad: null,
      minimo: 0.0001,
      maximo: 0.01,
      paso: 0.0001,
      inicial: 0.001,
      escala: 'logaritmica',
    },
    {
      id: 'n',
      tex: 'N',
      nombre: 'golpes',
      seLee: 'ene',
      queEs: 'Cuántas veces se abre y se cierra la fila antes de que la vecina pierda un bit.',
      unidad: null,
      minimo: 1000,
      maximo: 300000,
      paso: 1000,
      inicial: 100000,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'F',
    nombre: 'probabilidad de fallo',
    seLee: 'efe',
    unidad: null,
    queEs: 'La probabilidad de que en todos esos golpes no le toque ni un refresco a una vecina concreta.',
    escala: 'logaritmica',
  },
  calcular: ({ p = 0, n = 0 }) => (1 - p / 2) ** n,
  ejemplo: {
    valores: { p: 0.01, n: 1000 },
    desarrollo: [
      'La mitad de 0,01 es 0,005. En cada golpe, la vecina se queda sin refresco con probabilidad 0,995.',
      'Los golpes no se acuerdan unos de otros, así que se multiplica: 0,995 × 0,995 × …, mil veces.',
      '0,995 elevado a 1000 es 0,0067. Se libra de los mil golpes sin un refresco 7 veces de cada mil.',
      'Con 2000 golpes hay que multiplicar ese número por sí mismo, y ya son 4 veces de cada cien mil.',
    ],
  },
  limites:
    'Cuenta una sola ronda de golpes contra una sola vecina, y supone que el controlador sabe qué filas están al lado, que es algo que el fabricante tendría que decirle. Quien ataca durante un año hace muchas rondas, y el riesgo se acumula.',
  cita: { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§8.2 y tabla 7, p. 11' },
};

export default ecuacion;
