import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-datos-en-cadena',
  titulo: 'Lo que tardan los datos en llegar a todas las copias',
  tex: 't = \\frac{8 \\cdot B}{T} \\cdot 1000 + R \\cdot L',
  seLee:
    'Los megabytes, por ocho para tenerlos en megabits, entre los megabits por segundo de la red, por mil para tenerlo en milisegundos, y a eso se le suma el número de copias por lo que tarda cada salto.',
  simbolos: [
    {
      id: 'datos',
      tex: 'B',
      nombre: 'lo que se escribe',
      seLee: 'be',
      queEs: 'Los datos que manda el cliente en esta escritura.',
      unidad: 'MB',
      minimo: 0.1,
      maximo: 64,
      paso: 0.1,
      inicial: 1,
      escala: 'logaritmica',
    },
    {
      id: 'red',
      tex: 'T',
      nombre: 'la velocidad de la red',
      seLee: 'te',
      queEs: 'Lo que puede mandar cada máquina, que es lo mismo que puede recibir a la vez.',
      unidad: 'Mb/s',
      minimo: 10,
      maximo: 100000,
      paso: 10,
      inicial: 100,
      escala: 'logaritmica',
    },
    {
      id: 'copias',
      tex: 'R',
      nombre: 'las copias',
      seLee: 'erre',
      queEs: 'En cuántas máquinas se guarda. Cada una es un salto más.',
      unidad: ['copia', 'copias'],
      minimo: 1,
      maximo: 10,
      paso: 1,
      inicial: 3,
      escala: 'lineal',
    },
    {
      id: 'salto',
      tex: 'L',
      nombre: 'lo que tarda un salto',
      seLee: 'ele',
      queEs: 'Lo que tarda un byte en llegar de una máquina a la siguiente.',
      unidad: 'ms',
      minimo: 0.05,
      maximo: 100,
      paso: 0.05,
      inicial: 0.5,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 't',
    nombre: 'lo que se tarda',
    seLee: 'te',
    unidad: 'ms',
    queEs: 'Desde que sale el primer byte hasta que la última copia tiene el último.',
  },
  calcular: ({ datos = 1, red = 100, copias = 3, salto = 0.5 }) =>
    ((8 * datos) / red) * 1000 + copias * salto,
  ejemplo: {
    valores: { datos: 1, red: 100, copias: 3, salto: 0.5 },
    desarrollo: [
      'Un megabyte son 8 megabits, y a 100 por segundo son 80 ms.',
      'Tres saltos de medio milisegundo son 1,5 ms.',
      'En total, 81,5 ms. Mandándolo tres veces desde el cliente serían más de 240.',
    ],
  },
  limites:
    'Es el caso ideal, con la red libre y sin que ninguna máquina se retrase al reenviar. En las pruebas de 2003 un cliente solo escribía a la mitad de esa velocidad.',
  cita: {
    recurso: '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp',
    lugar: '§3.2, p. 6',
  },
};

export default ecuacion;
