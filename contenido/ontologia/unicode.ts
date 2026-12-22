import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'unicode',
  nombre: 'Unicode',
  ingles: 'Unicode',
  variantes: ['The Unicode Standard', 'ISO/IEC 10646'],
  necesidad:
    'Con un juego de caracteres para cada idioma no se pueden mezclar dos en el mismo texto, y nadie sabe con cuál se guardó un archivo.',
  definicion:
    'La norma que da un número, el [[punto-de-codigo|punto de código]], a cada carácter de casi todas las escrituras, y que dice además cómo se comporta cada uno.',
  frontera:
    'El número de un carácter no dice cómo se guarda. La misma norma define aparte las codificaciones, UTF-8, UTF-16 y UTF-32, que lo convierten en bytes.',
  falsosAmigos: [
    {
      palabra: 'UTF-8',
      idioma: 'es',
      aclaracion:
        'Es una de las maneras de guardar en bytes los números de Unicode. Decir que un archivo «está en Unicode» deja sin contestar cuál.',
    },
  ],
  lenguajes: {
    c: { como: 'Hay constantes para cada codificación.', codigo: "char32_t letra = U'\\u00F1'; /* 0xF1 */" },
    cpp: { como: '`char8_t`, `char16_t` y `char32_t` son tipos distintos, uno por codificación.' },
    java: {
      como: 'Un `char` es una unidad de UTF-16, y hay caracteres que necesitan dos. Para puntos de código se usa `int`.',
    },
    python: {
      como: 'Un `str` es una sucesión de puntos de código.',
      codigo: "ord('\\u20ac')  # 8364, o sea 0x20AC",
    },
    rust: { como: '`char` guarda un punto de código que no sea un sustituto, en cuatro bytes.' },
    cuda: { como: 'Como en C++. `char32_t` guarda un punto de código.' },
  },
  vecinos: [
    {
      termino: 'utf-8',
      vinculo: 'se-distingue-de',
      explicacion: 'Unicode reparte los números y UTF-8 los escribe en bytes.',
    },
  ],
  citas: [
    { recurso: 'pike-thompson-1993-utf8-plan9', lugar: 'pág. 2' },
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§1' },
    { recurso: '09-2026-jls27', lugar: '§3.1' },
  ],
});
