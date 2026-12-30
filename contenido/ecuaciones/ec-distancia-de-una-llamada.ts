import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-distancia-de-una-llamada',
  titulo: 'Los cuatro bytes de una llamada',
  tex: 'd = f - (c + 5)',
  seLee:
    'La distancia es la dirección de la función menos la de la instrucción que va detrás de la llamada, que está cinco bytes más allá de donde empieza.',
  simbolos: [
    {
      id: 'f',
      tex: 'f',
      nombre: 'dirección de la función',
      seLee: 'efe',
      queEs: 'Dónde ha puesto el enlazador la primera instrucción de la función llamada.',
      unidad: 'byte',
      minimo: 4096,
      maximo: 8192,
      paso: 1,
      inicial: 4784,
      escala: 'lineal',
    },
    {
      id: 'c',
      tex: 'c',
      nombre: 'dirección de la llamada',
      seLee: 'ce',
      queEs: 'Dónde está el byte `e8`. Muévela más allá de la función y la distancia se hará negativa.',
      unidad: 'byte',
      minimo: 4096,
      maximo: 8192,
      paso: 1,
      inicial: 4479,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'd',
    nombre: 'distancia',
    seLee: 'de',
    unidad: 'byte',
    queEs: 'El número que se escribe detrás del `e8`, en 32 bits con signo y con el byte pequeño delante.',
  },
  calcular: ({ f = 0, c = 0 }) => f - (c + 5),
  ejemplo: {
    valores: { f: 4784, c: 4479 },
    desarrollo: [
      'La primera llamada a `avanza` está en `117f`, que es 4479, y ocupa cinco bytes.',
      'La instrucción siguiente está en 4479 + 5 = 4484, o `1184`.',
      '`avanza` está en `12b0`, que es 4784.',
      '4784 − 4484 = 300, en hexadecimal `12c`. En la memoria, `2c 01 00 00`.',
    ],
  },
  limites:
    'Con 32 bits y signo se llega a unos 2 GiB hacia cada lado. Un programa con más código que eso no puede llamar así a todas sus funciones, y hay que compilarlo de otra manera. El 5 es lo que ocupa esta forma de `call`; la que lee la dirección de un registro o de la memoria mide otra cosa y no lleva distancia.',
  cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§4.4.1, tabla 4.9' },
};

export default ecuacion;
