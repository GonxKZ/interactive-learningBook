import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-de-codigo',
  nombre: 'punto de código',
  ingles: 'code point',
  variantes: ['puntos de código', 'code point'],
  necesidad: 'Hace falta nombrar un carácter sin depender de su dibujo ni de cómo esté guardado.',
  definicion:
    'El número que [[unicode|Unicode]] da a un carácter. Se escribe `U+` y al menos cuatro cifras en [[hexadecimal]], y va de U+0000 a U+10FFFF.',
  frontera:
    'No es siempre lo que una persona llama una letra. Una «é» puede ser un punto de código o dos, y algunas figuras de los emojis son tres o más.',
  falsosAmigos: [
    {
      palabra: 'character',
      idioma: 'en',
      aclaracion:
        'Según quién hable es un byte, una unidad de 16 bits, un punto de código o lo que se ve en pantalla. Conviene preguntar.',
    },
    {
      palabra: 'code unit',
      idioma: 'en',
      aclaracion:
        'Es cada trozo con el que trabaja una codificación: un byte en UTF-8 y dos en UTF-16. Un punto de código puede necesitar varios.',
    },
  ],
  lenguajes: {
    c: { como: '`char32_t` guarda uno.' },
    cpp: { como: '`char32_t` guarda uno.' },
    java: { como: '`codePointAt` y `codePoints` los recorren.', codigo: '"😀".codePointCount(0, 2) // 1' },
    python: { como: '`len` los cuenta, `ord` da el número y `chr` hace lo contrario.' },
    rust: { como: '`chars` los recorre.', codigo: '"😀".chars().count() // 1' },
    cuda: { noExiste: 'En la GPU no hay más texto que bytes.' },
  },
  vecinos: [
    { termino: 'unicode', vinculo: 'parte-de', explicacion: 'Unicode es la lista de todos ellos.' },
    {
      termino: 'byte',
      vinculo: 'se-distingue-de',
      explicacion: 'Un punto de código ocupa de uno a cuatro bytes en UTF-8.',
    },
  ],
  citas: [
    { recurso: 'yergeau-2003-rfc3629-utf8', lugar: '§1 y §2' },
    { recurso: '09-2026-jls27', lugar: '§3.1' },
  ],
});
