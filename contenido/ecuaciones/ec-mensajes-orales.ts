import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-mensajes-orales',
  titulo: 'Los mensajes que se mandan cuando todos cuentan lo que han oído',
  tex: 'M = \\sum_{k=0}^{m} (n-1)(n-2)\\cdots(n-1-k)',
  seLee:
    'Los mensajes son la suma de los de cada vuelta. En la primera hay uno por teniente, y en cada vuelta siguiente se multiplican por los generales que quedan por oírlo.',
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
    queEs: 'Los que hacen falta para repartir una sola orden.',
    escala: 'logaritmica',
  },
  calcular: ({ n = 4, m = 1 }) => {
    let deEstaVuelta = 1;
    let total = 0;
    for (let k = 0; k <= m; k += 1) {
      deEstaVuelta *= Math.max(0, n - 1 - k);
      total += deEstaVuelta;
    }
    return total;
  },
  ejemplo: {
    valores: { n: 7, m: 2 },
    desarrollo: [
      'En la primera vuelta, el comandante se lo dice a 6.',
      'En la segunda, cada uno de los 6 se lo cuenta a los otros 5. Son 30.',
      'En la tercera, de cada uno de esos 30 se habla a los 4 que faltan. Son 120.',
      '6 + 30 + 120 son 156.',
    ],
  },
  limites:
    'Cuenta cada cosa que se dice como un mensaje. Se pueden meter varias en el mismo sobre, y entonces hay menos sobres con lo mismo dentro.',
  cita: {
    recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem',
    lugar: '§3, p. 7, y §7, p. 20',
  },
};

export default ecuacion;
