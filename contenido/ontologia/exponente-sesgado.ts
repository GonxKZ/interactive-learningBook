import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'exponente-sesgado',
  nombre: 'exponente sesgado',
  ingles: 'biased exponent',
  variantes: ['exponentes sesgados', 'biased exponent'],
  necesidad:
    'El exponente de un número puede ser negativo, y conviene que al comparar los bits de dos números positivos el mayor sea también el número mayor.',
  definicion:
    'Campo de un número de [[coma-flotante|coma flotante]] que guarda el exponente con una cantidad fija sumada, el sesgo, de modo que lo guardado es un entero sin signo. El sesgo es 127 en binary32 y 1023 en binary64.',
  frontera:
    'Restar el sesgo solo vale para los números normales. El campo todo a ceros marca el cero y los [[subnormal|subnormales]], cuyo exponente es el del menor normal y no uno menos. El campo todo a unos marca los infinitos y los [[nan|`NaN`]].',
  falsosAmigos: [
    {
      palabra: 'sesgo',
      idioma: 'es',
      aclaracion:
        'En estadística, un sesgo es una desviación que tira siempre hacia el mismo lado. Aquí es una constante que se suma al guardar y se resta al leer, y no desvía nada.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se saca de los bits con un desplazamiento y una máscara. `ilogb` da el exponente ya sin sesgo.',
      codigo: 'uint32_t e = (bits >> 23) & 0xff;   /* 129 para 6.5f */',
    },
    cpp: { como: 'Igual que en C, con `std::bit_cast<std::uint32_t>(x)` para obtener los bits.' },
    java: { como: '`Math.getExponent(6.5)` devuelve 2, sin sesgo.' },
    python: { como: '`struct.pack` da los bytes del número, y de ellos se separa el campo.' },
    rust: { como: 'Con `to_bits`, un desplazamiento y una máscara.' },
    cuda: { como: '`__float_as_uint` da los bits y el resto es igual que en C.' },
  },
  vecinos: [
    {
      termino: 'complemento-a-dos',
      vinculo: 'alternativa-a',
      explicacion:
        'Las dos sirven para guardar enteros con signo. Con el sesgo, el orden de los números coincide con el de sus bits leídos sin signo.',
    },
    {
      termino: 'coma-flotante',
      vinculo: 'parte-de',
      explicacion: 'Dice en qué ventana, entre dos potencias de dos, está el número.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: '«Exponent», p. 194' },
    { recurso: 'kahan-1997-ieee754-status', lugar: '«Encodings», p. 3' },
  ],
});
