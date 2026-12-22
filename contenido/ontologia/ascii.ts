import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ascii',
  nombre: 'ASCII',
  ingles: 'ASCII',
  variantes: ['US-ASCII', 'American Standard Code for Information Interchange'],
  necesidad: 'Para guardar una letra hace falta que todos estén de acuerdo en qué número le toca.',
  definicion:
    'Una lista de 128 caracteres con un número de 0 a 127 para cada uno: las letras del inglés, las cifras, la puntuación y 33 códigos de control. Caben en siete [[bit|bits]].',
  frontera:
    'No tiene eñe ni acentos. Un byte de 128 a 255 no es ASCII, y qué carácter sea depende de con qué juego se escribió.',
  falsosAmigos: [
    {
      palabra: 'extended ASCII',
      idioma: 'en',
      aclaracion:
        'No existe un ASCII extendido. Hubo decenas de juegos de ocho bits que compartían los primeros 128 caracteres y discrepaban en el resto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no obliga a usarlo. Solo pide que las cifras tengan números seguidos.',
      codigo: "int valor = '7' - '0'; /* vale en cualquier juego */",
    },
    cpp: { como: 'Como en C.' },
    java: { como: 'Los primeros 128 valores de `char` son los de ASCII.' },
    python: {
      como: '`str.isascii` dice si un texto cabe, y codificar otra cosa da un error.',
      codigo: "'caf\\u00e9'.encode('ascii')  # UnicodeEncodeError",
    },
    rust: { como: '`char::is_ascii` y toda una familia de métodos con `ascii` en el nombre.' },
    cuda: { como: 'Un `char` es como el de C++, y `printf` escribe también desde un kernel.' },
  },
  vecinos: [
    {
      termino: 'utf-8',
      vinculo: 'parte-de',
      explicacion: 'Un texto en ASCII es también UTF-8, con los mismos bytes.',
    },
    {
      termino: 'unicode',
      vinculo: 'parte-de',
      explicacion: 'Son los primeros 128 puntos de código de Unicode.',
    },
  ],
  citas: [
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§1' },
    { recurso: '09-2026-jls27', lugar: '§3.1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.2.1' },
  ],
});
