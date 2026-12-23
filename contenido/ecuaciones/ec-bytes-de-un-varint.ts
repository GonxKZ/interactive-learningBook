import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const bits = (n: number) => (n < 1 ? 1 : Math.floor(Math.log2(n)) + 1);

const ecuacion: Ecuacion = {
  id: 'ec-bytes-de-un-varint',
  titulo: 'Lo que ocupa un número escrito como varint',
  tex: 'B = \\left\\lceil \\frac{\\left\\lfloor \\log_2 n \\right\\rfloor + 1}{7} \\right\\rceil',
  seLee:
    'Los bytes son las cifras que tiene el número en binario, repartidas de siete en siete, y si sobra alguna, un byte más.',
  simbolos: [
    {
      id: 'n',
      tex: 'n',
      nombre: 'el número',
      seLee: 'ene',
      queEs: 'Un entero sin signo. El cero no tiene logaritmo, y ocupa un byte.',
      unidad: null,
      minimo: 1,
      maximo: 4294967295,
      paso: 1,
      inicial: 300,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'B',
    nombre: 'bytes',
    seLee: 'be',
    unidad: 'bytes',
    queEs: 'Lo que ocupa en el mensaje, sin contar la etiqueta.',
  },
  calcular: ({ n = 1 }) => Math.ceil(bits(n) / 7),
  ejemplo: {
    valores: { n: 300 },
    desarrollo: [
      '300 es 100101100 en binario, nueve cifras.',
      'Siete caben en el primer byte y dos van al segundo.',
      'Son 2 bytes, los de la edad de nuestra partícula.',
    ],
  },
  limites:
    'Vale para números sin signo de hasta 64 bits, que ocupan como mucho 10 bytes. Un negativo escrito como int32 se pasa antes a 64 bits, y por eso ocupa los 10.',
  cita: { recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Base 128 Varints»' },
};

export default ecuacion;
