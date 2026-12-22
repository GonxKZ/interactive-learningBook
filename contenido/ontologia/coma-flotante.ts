import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coma-flotante',
  nombre: 'coma flotante',
  ingles: 'floating point',
  variantes: ['floating-point', 'punto flotante'],
  necesidad:
    'El mismo programa tiene que guardar la masa de un electrón y la de una estrella, y en los dos casos con unas cuantas cifras buenas. Un entero con una escala común no llega a los dos sitios.',
  definicion:
    'Manera de representar números con un signo, un [[significando]] y un exponente de una base fija, que casi siempre es 2. El exponente coloca la coma, de modo que la cantidad de cifras es la misma para los números grandes y para los pequeños, y la distancia entre vecinos crece con el tamaño.',
  frontera:
    'Que la cantidad de cifras sea la misma vale para los números normales. Cerca del cero, los [[subnormal|subnormales]] van perdiendo cifras. Y la palabra no obliga a ningún formato concreto: IEEE 754 es el más extendido, pero hubo muchos antes y hoy los hay de 16, de 8 y de menos bits que se apartan de él en algo.',
  falsosAmigos: [
    {
      palabra: 'número real',
      idioma: 'es',
      aclaracion:
        'En Fortran y en Pascal, el tipo se llama `real`. Entre dos números reales hay siempre otro. Entre dos vecinos de coma flotante no hay nada, y la suma de dos de ellos puede no ser ninguno.',
    },
  ],
  lenguajes: {
    c: {
      como: '`float`, `double` y `long double`. La norma no fija sus formatos. Los que siguen el anexo F usan binary32 para `float` y binary64 para `double`.',
    },
    cpp: {
      como: 'Los tres de C y, desde C++23, los de anchura fija de `<stdfloat>`, como `std::float16_t`. `std::numeric_limits<double>::is_iec559` dice si `double` sigue la norma IEEE.',
    },
    java: {
      como: '`float` y `double`, que son binary32 y binary64 en todas las máquinas.',
    },
    python: {
      como: 'Un solo tipo, `float`, que por dentro es el `double` de C.',
      codigo: '(6.5).hex()   # 0x1.a000000000000p+2',
    },
    rust: {
      como: '`f32` y `f64`. `to_bits` y `from_bits` pasan de un número a sus bits y al revés.',
      codigo: '6.5f32.to_bits()   // 0x40d00000',
    },
    cuda: {
      como: '`float` y `double` siguen IEEE 754 en el dispositivo, sin trampas ni indicadores de error. Los formatos de 16 y de 8 bits tienen soporte aparte.',
    },
  },
  vecinos: [
    {
      termino: 'significando',
      vinculo: 'se-implementa-con',
      explicacion:
        'Las cifras del número van en el significando, y de cuántas caben depende la precisión del formato.',
    },
    {
      termino: 'exponente-sesgado',
      vinculo: 'se-implementa-con',
      explicacion:
        'El sitio de la coma va en el exponente, que se guarda con una cantidad fija sumada para no necesitar signo.',
    },
    {
      termino: 'redondeo',
      vinculo: 'presupone',
      explicacion:
        'Hay una cantidad finita de números, así que casi todos los resultados se tienen que llevar a uno de los que existen.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: '«Floating-point Formats», p. 173 a 175' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.2.5.3.3 y §F.2.1' },
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§4' },
  ],
});
