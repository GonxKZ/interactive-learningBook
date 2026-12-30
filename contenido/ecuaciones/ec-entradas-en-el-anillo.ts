import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const VUELTA = 2 ** 32;

const ecuacion: Ecuacion = {
  id: 'ec-entradas-en-el-anillo',
  titulo: 'Cuántas entradas hay en el anillo',
  tex: 'n = (t - h) \\bmod 2^{32}',
  seLee: 'Las entradas que hay son la cola menos la cabeza, en módulo dos elevado a treinta y dos.',
  simbolos: [
    {
      id: 't',
      tex: 't',
      nombre: 'cola',
      seLee: 'te',
      queEs: 'Cuántas entradas se han metido desde que se creó el anillo. Es la *t* de *tail*.',
      unidad: null,
      minimo: 0,
      maximo: VUELTA - 1,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'h',
      tex: 'h',
      nombre: 'cabeza',
      seLee: 'hache',
      queEs: 'Cuántas entradas se han sacado. Es la *h* de *head*.',
      unidad: null,
      minimo: 0,
      maximo: VUELTA - 1,
      paso: 1,
      inicial: VUELTA - 2,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'n',
    nombre: 'entradas que hay',
    seLee: 'ene',
    unidad: null,
    queEs:
      'Las que alguien ha metido y nadie ha sacado. Con 0 está vacío, y con el tamaño del anillo, lleno.',
  },
  calcular: ({ t = 0, h = 0 }) => (((t - h) % VUELTA) + VUELTA) % VUELTA,
  ejemplo: {
    valores: { t: 3, h: VUELTA - 2 },
    desarrollo: [
      'La cabeza es 4\u202F294\u202F967\u202F294, dos menos que 2³². La cola ya ha dado la vuelta y vale 3.',
      '3 − 4\u202F294\u202F967\u202F294 da −4\u202F294\u202F967\u202F291.',
      'Se le suma 2³², que son 4\u202F294\u202F967\u202F296, y quedan 5.',
      'Contadas una a una son las de los contadores 4\u202F294\u202F967\u202F294, 4\u202F294\u202F967\u202F295, 0, 1 y 2.',
    ],
  },
  limites:
    'Vale mientras el que mete respete el tamaño. Si mete en un anillo lleno, la cuenta sale mayor que el tamaño y se han pisado entradas sin leer. En C la hace sola la resta de dos `unsigned` de 32 bits, porque en ellos dar la vuelta está definido. Con `int`, no.',
  cita: { recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar: '§4.2, pág. 5' },
};

export default ecuacion;
