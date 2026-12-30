import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'permutacion-xor',
  nombre: 'permutación con XOR',
  ingles: 'XOR permutation',
  variantes: ['XOR swizzle', 'barajar con XOR'],
  necesidad:
    'Una columna de relleno quita los conflictos, pero gasta memoria y descoloca las direcciones. Con teselas grandes puede no haber sitio.',
  definicion:
    'Guardar el elemento de la fila f y la columna c en el sitio c XOR f de su fila. Cada fila queda en un orden distinto, así que los elementos de una columna caen en bancos distintos.',
  frontera:
    'No gasta ni un byte de más, pero todo el que lea la matriz tiene que saber el truco y hacer el XOR. Vale con lados que sean potencia de dos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'conflicto-de-bancos', vinculo: 'presupone', explicacion: 'Es para lo que sirve.' },
    {
      termino: 'banco-de-memoria-compartida',
      vinculo: 'presupone',
      explicacion: 'Funciona porque el banco son cinco bits de la dirección, y el XOR los cambia.',
    },
  ],
  citas: [
    { recurso: '17-2022-mao-shared-memory-banks', lugar: '§Memory Bank Conflicts' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.2' },
  ],
});
