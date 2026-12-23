import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-mensajes-orales',
  titulo: 'Los mensajes de la última vuelta, que son casi todos',
  tex: 'M = \\frac{(n - 1)!}{(n - m - 2)!}',
  seLee:
    'Los mensajes son el producto de los tenientes que hay, por los que quedan por oírlo en la vuelta siguiente, y así una vez por cada traidor.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'los generales',
      seLee: 'ene',
      queEs: 'Cuántos hay, con el comandante.',
      unidad: ['general', 'generales'],
      minimo: 4,
      maximo: 20,
      paso: 1,
      inicial: 4,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'los traidores que se quieren aguantar',
      seLee: 'eme',
      queEs: 'Para que valga, los generales tienen que ser por lo menos 3m + 1.',
      unidad: ['traidor', 'traidores'],
      minimo: 0,
      maximo: 6,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'M',
    nombre: 'los mensajes',
    seLee: 'eme mayúscula',
    unidad: ['mensaje', 'mensajes'],
    queEs: 'Los de la última vuelta. En las de antes se mandan muchos menos.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 4, m = 1 }) => {
    if (n - m - 2 < 0) return 0;
    let mensajes = 1;
    for (let quedan = n - 1; quedan > n - m - 2; quedan -= 1) mensajes *= quedan;
    return mensajes;
  },
  ejemplo: {
    valores: { n: 7, m: 2 },
    desarrollo: [
      'En la primera vuelta, el comandante se lo dice a 6.',
      'En la segunda, cada uno de los 6 se lo cuenta a los otros 5. Son 30.',
      'En la tercera, de cada uno de esos 30 se habla a los 4 que faltan. Son 120, que es lo que da la fórmula.',
      'Entre las tres vueltas, 6 + 30 + 120 son 156.',
    ],
  },
  limites:
    'Cuenta cada cosa que se dice como un mensaje. Se pueden meter varias en el mismo sobre, y entonces hay menos sobres con lo mismo dentro.',
  cita: {
    recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem',
    lugar: '§7, p. 20',
  },
};

export default ecuacion;
