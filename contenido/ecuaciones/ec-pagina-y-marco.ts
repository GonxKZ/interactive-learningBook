import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pagina-y-marco',
  titulo: 'De la dirección virtual a la física, con páginas',
  tex: 'f = m \\cdot T + (v \\bmod T)',
  seLee:
    'La dirección física es el número de marco por el tamaño de página, más lo que sobra al dividir la dirección virtual entre ese tamaño.',
  simbolos: [
    {
      id: 'v',
      tex: 'v',
      nombre: 'dirección virtual',
      seLee: 'uve',
      queEs:
        'La dirección que pide el programa. Al dividirla entre el tamaño, el cociente es el número de página.',
      unidad: null,
      minimo: 0,
      maximo: 49_151,
      paso: 1,
      inicial: 17_000,
      escala: 'lineal',
    },
    {
      id: 'm',
      tex: 'm',
      nombre: 'marco',
      seLee: 'eme',
      queEs:
        'Lo que dice la tabla del proceso en la línea de esa página. Lo elige el sistema operativo, y no tiene ninguna relación con el número de página.',
      unidad: null,
      minimo: 16,
      maximo: 63,
      paso: 1,
      inicial: 30,
      escala: 'lineal',
    },
    {
      id: 'T',
      tex: 'T',
      nombre: 'tamaño de página',
      seLee: 'te',
      queEs: 'Cuánto mide cada página y cada marco. Es siempre una potencia de dos.',
      unidad: ['byte', 'bytes'],
      minimo: 4096,
      maximo: 4096,
      paso: 1,
      inicial: 4096,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'f',
    nombre: 'dirección física',
    seLee: 'efe',
    unidad: null,
    queEs: 'La dirección que llega a la memoria.',
  },
  calcular: ({ v = 0, m = 0, T = 4096 }) => m * T + (v % T),
  ejemplo: {
    valores: { v: 17_000, m: 30, T: 4096 },
    desarrollo: [
      '17\u202F000 entre 4096 da 4 y sobran 616. Es el byte 616 de la página 4.',
      'La tabla dice que la página 4 está en el marco 30.',
      '30 × 4096 = 122\u202F880, que es donde empieza el marco.',
      '122\u202F880 + 616 = 123\u202F496.',
    ],
  },
  limites:
    'Vale si la página tiene un marco y el acceso está permitido. Si no, no hay dirección física que calcular y el procesador lanza una excepción. El marco no sale de la fórmula, hay que leerlo en la tabla.',
  cita: { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: '§18.1' },
};

export default ecuacion;
