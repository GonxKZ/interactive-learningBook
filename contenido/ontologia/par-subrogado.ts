import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'par-subrogado',
  nombre: 'par sustituto',
  ingles: 'surrogate pair',
  variantes: ['pares sustitutos', 'par subrogado', 'pares subrogados', 'sustituto', 'surrogate'],
  necesidad:
    'Las unidades de UTF-16 tienen 16 bits, y con 16 bits no hay números para todos los caracteres de Unicode.',
  definicion:
    'Las dos unidades de 16 bits con las que UTF-16 escribe un [[punto-de-codigo|punto de código]] mayor que U+FFFF. La primera está siempre entre D800 y DBFF, y la segunda, entre DC00 y DFFF.',
  frontera:
    'Una mitad suelta no es ningún carácter. En UTF-8 no hay pares de estos, porque un carácter ocupa ahí de uno a cuatro bytes sin pasar por UTF-16.',
  falsosAmigos: [
    {
      palabra: 'combining character',
      idioma: 'en',
      aclaracion:
        'Es un carácter entero que se dibuja encima del anterior, como una tilde suelta. También hace que una letra ocupe dos lugares, y cada uno de ellos tiene sentido por separado.',
    },
  ],
  lenguajes: {
    c: { como: 'Salen al guardar en `char16_t` un carácter de los que no caben.' },
    cpp: { como: 'Como en C, con `char16_t` y `std::u16string`.' },
    java: {
      como: 'Un `char` es una unidad, así que cada mitad ocupa un `char`. `length()` las cuenta por separado.',
      codigo: '"\\uD834\\uDD1E".length() // 2',
    },
    python: {
      como: 'Un `str` guarda puntos de código, y un carácter no necesita un par. Admite mitades sueltas si se le dan escritas, y falla al convertirlas a UTF-8.',
    },
    rust: {
      noExiste: '`char` no puede valer la mitad de un par, y `String` es UTF-8.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'unicode',
      vinculo: 'presupone',
      explicacion: 'La norma reservó 2048 números para esto, y no se los da a ningún carácter.',
    },
    {
      termino: 'utf-8',
      vinculo: 'alternativa-a',
      explicacion: 'Es otra manera de escribir los mismos puntos de código.',
    },
  ],
  citas: [{ recurso: '09-2026-jls27', lugar: '§3.1, pp. 19 y 20' }],
});
