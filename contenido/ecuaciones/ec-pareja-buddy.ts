import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-pareja-buddy',
  titulo: 'Dónde está la pareja de un bloque',
  tex: 'p = b \\oplus 2^{o}, \\quad b = i \\cdot 2^{o}',
  seLee:
    'La pareja del bloque que empieza en la página be está donde diga be después de cambiarle el bit número o. Be es i por dos elevado a o.',
  simbolos: [
    {
      id: 'o',
      tex: 'o',
      nombre: 'orden',
      seLee: 'o',
      queEs: 'Cuántas veces se ha doblado el bloque. Uno de orden 0 es una página y uno de orden 3, ocho.',
      unidad: null,
      minimo: 0,
      maximo: 4,
      paso: 1,
      inicial: 2,
      escala: 'lineal',
    },
    {
      id: 'i',
      tex: 'i',
      nombre: 'número de bloque',
      seLee: 'i',
      queEs:
        'Qué bloque de ese orden es, contando desde cero. Multiplicado por el tamaño da la página en la que empieza, que es la be de la fórmula.',
      unidad: null,
      minimo: 0,
      maximo: 15,
      paso: 1,
      inicial: 1,
      escala: 'lineal',
    },
  ],
  resultado: {
    tex: 'p',
    nombre: 'página en la que empieza la pareja',
    seLee: 'pe',
    unidad: null,
    queEs:
      'Un número de página, contado desde el principio del terreno. Si a la pareja se le aplica la misma cuenta, sale otra vez el bloque del que partiste.',
  },
  calcular: ({ o = 0, i = 0 }) => (i * 2 ** o) ^ (2 ** o),
  ejemplo: {
    valores: { o: 2, i: 1 },
    desarrollo: [
      'b = 1 · 2² = 4, que en binario es 0100',
      '2² = 4, o sea 0100',
      '0100 ⊕ 0100 = 0000',
      'La pareja del bloque que empieza en la página 4 empieza en la 0',
    ],
  },
  limites:
    'Solo vale si el terreno empieza en la página 0 de la cuenta y cada bloque empieza en un múltiplo de su tamaño, que es como los deja siempre un sistema buddy al partirlos. Los bloques del tamaño del terreno entero no tienen pareja, aunque la cuenta dé un número.',
  cita: { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: 'p. 15' },
};

export default ecuacion;
