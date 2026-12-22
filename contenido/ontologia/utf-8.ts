import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'utf-8',
  nombre: 'UTF-8',
  ingles: 'UTF-8',
  variantes: ['FSS-UTF', 'UTF-2'],
  necesidad:
    'Dar cuatro bytes a cada carácter hincha los textos, los llena de bytes a cero y obliga a decir en qué orden van. Los programas que solo entendían ASCII no habrían podido leerlos.',
  definicion:
    'La codificación que guarda cada [[punto-de-codigo|punto de código]] en uno, dos, tres o cuatro bytes. El primero dice cuántos son y los demás empiezan por `10`.',
  frontera:
    'No toda fila de bytes es UTF-8. Hay que rechazar los bytes sueltos, los caracteres cortados y las formas más largas de lo necesario.',
  falsosAmigos: [
    {
      palabra: '8 bits por carácter',
      idioma: 'es',
      aclaracion:
        'El 8 es el tamaño de la unidad, y un carácter puede llevar varias. Una «ñ» ocupa 16 bits y una cara sonriente, 32.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Los literales `u8` lo usan. `strlen` cuenta bytes.',
      codigo: 'size_t n = strlen("\\u00F1"); /* 2 si los literales van en UTF-8 */',
    },
    cpp: { como: 'Los literales `u8` son arrays de `char8_t`.' },
    java: {
      como: 'Es la codificación por omisión al leer y escribir archivos desde Java 18. Por dentro, un `String` va en Latin-1 o en UTF-16.',
    },
    python: {
      como: '`encode` y `decode` lo usan si no dices otra cosa.',
      codigo: "'\\u00f1'.encode()  # b'\\xc3\\xb1'",
    },
    rust: { como: 'Un `str` es UTF-8 correcto, y `len` cuenta sus bytes.' },
    cuda: { noExiste: 'No trae nada para leer UTF-8. Un kernel recorre los bytes y los descodifica él.' },
  },
  vecinos: [
    {
      termino: 'unicode',
      vinculo: 'presupone',
      explicacion: 'Escribe en bytes los números que reparte Unicode.',
    },
    {
      termino: 'ascii',
      vinculo: 'se-distingue-de',
      explicacion: 'Todo texto en ASCII es también UTF-8, pero no al revés.',
    },
    {
      termino: 'endianness',
      vinculo: 'se-distingue-de',
      explicacion: 'Sus unidades son bytes, así que no hay orden que elegir.',
    },
  ],
  citas: [
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§3 y §4' },
    { recurso: 'pike-thompson-1993-utf8-plan9', lugar: 'pág. 3' },
    { recurso: 'pike-2003-utf8-history', lugar: 'correo del 30 de abril de 2003' },
  ],
});
