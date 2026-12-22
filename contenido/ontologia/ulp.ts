import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ulp',
  nombre: 'ulp',
  ingles: 'unit in the last place',
  variantes: ['ulps'],
  necesidad:
    'Un error de una milésima es enorme en un número cercano a 0,01 e invisible en uno cercano a mil millones. Para comparar errores hace falta una vara que crezca con el número.',
  definicion:
    'Lo que vale una unidad en la última cifra del [[significando]] de un número, que es la distancia que lo separa del siguiente de su misma ventana. En binary32, un número de la ventana que empieza en 2ᵉ tiene una ulp de 2 elevado a e − 23.',
  frontera:
    'Al pasar por una potencia de dos, la distancia al vecino de abajo es la mitad que la distancia al de arriba, y hay más de una definición según cuál se tome. Tampoco es lo mismo la ulp del valor exacto que la del calculado: si los dos están en ventanas distintas, el mismo error da dos cuentas distintas.',
  falsosAmigos: [
    {
      palabra: 'épsilon',
      idioma: 'es',
      aclaracion:
        'El épsilon de un formato es una constante relativa al 1. La ulp cambia con cada número. Coinciden solo entre 1 y 2, y según qué definición de épsilon se use.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No hay una función para ella. Se calcula restando un número de su siguiente, que da `nextafter`.',
      codigo: 'nextafter(x, INFINITY) - x',
    },
    cpp: { como: 'Igual que en C, con `std::nextafter`.' },
    java: {
      como: '`Math.ulp` la da directamente.',
      codigo: 'Math.ulp(1.0);   // 2.220446049250313E-16',
    },
    python: { como: '`math.ulp(1.0)` da `2.220446049250313e-16`.' },
    rust: { como: 'Con `next_up`, restando.', codigo: 'x.next_up() - x' },
    cuda: {
      como: 'Se calcula como en C. NVIDIA da en ulps el error máximo de cada función matemática.',
    },
  },
  vecinos: [
    {
      termino: 'redondeo',
      vinculo: 'se-distingue-de',
      explicacion: 'El redondeo es la operación. La ulp es la unidad en la que se mide lo que se equivoca.',
    },
    {
      termino: 'epsilon-de-maquina',
      vinculo: 'se-distingue-de',
      explicacion:
        'El épsilon de máquina es una sola cantidad para todo el formato y sirve para acotar errores relativos.',
    },
  ],
  citas: [{ recurso: 'goldberg-1991-floating-point', lugar: '«Relative Error and Ulps», p. 176 y 177' }],
});
