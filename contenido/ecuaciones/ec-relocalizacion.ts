import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-relocalizacion',
  titulo: 'Lo que se escribe en un hueco `R_X86_64_PC32`',
  tex: 'v = S + A - P',
  seLee: 'El valor es la dirección del símbolo, más el sumando de la nota, menos la dirección del hueco.',
  simbolos: [
    {
      id: 'S',
      tex: 'S',
      nombre: 'dirección del símbolo',
      seLee: 'ese',
      queEs: 'Dónde ha puesto el enlazador aquello que se nombra. Al empezar, `pasos_dados`.',
      unidad: 'byte',
      minimo: 4096,
      maximo: 20480,
      paso: 1,
      inicial: 16420,
      escala: 'lineal',
    },
    {
      id: 'A',
      tex: 'A',
      nombre: 'sumando',
      seLee: 'a',
      queEs: 'Lo que dice la nota. Es −4 cuando el hueco está justo al final de la instrucción.',
      unidad: 'byte',
      minimo: -16,
      maximo: 16,
      paso: 1,
      inicial: -4,
      escala: 'lineal',
    },
    {
      id: 'P',
      tex: 'P',
      nombre: 'dirección del hueco',
      seLee: 'pe',
      queEs: 'Dónde ha quedado el primero de los cuatro bytes que hay que rellenar.',
      unidad: 'byte',
      minimo: 4096,
      maximo: 20480,
      paso: 1,
      inicial: 4876,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'v',
    nombre: 'valor',
    seLee: 'uve',
    unidad: 'byte',
    queEs: 'La distancia que lee el procesador, en 32 bits con signo y con el byte pequeño delante.',
  },
  calcular: ({ S = 0, A = 0, P = 0 }) => S + A - P,
  ejemplo: {
    valores: { S: 16420, A: -4, P: 4876 },
    desarrollo: [
      '`pasos_dados` ha quedado en `4024`, que es 16 420.',
      'El hueco está en `130c`, que es 4876.',
      '16 420 − 4 − 4876 = 11 540, en hexadecimal `2d14`.',
      'En la memoria se escribe `14 2d 00 00`.',
    ],
  },
  limites:
    'Vale para las notas que piden una distancia. En una de clase `R_X86_64_64` no se resta P, porque lo que va en el hueco es una dirección. Y si el resultado no cabe en 32 bits con signo, el enlazador da un error en vez de escribirlo.',
  cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§4.4.1, tabla 4.9' },
};

export default ecuacion;
