import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'byte',
  nombre: 'byte',
  ingles: 'byte',
  variantes: ['bytes', 'octeto', 'octetos'],
  necesidad:
    'Dar una dirección a cada bit gastaría direcciones para nada, porque casi nunca se quiere uno solo. Hace falta un trozo mínimo, el mismo para todos los programas de la máquina.',
  definicion:
    'El trozo más pequeño de memoria que tiene dirección propia. En las máquinas de hoy son ocho [[bit|bits]], dos cifras en [[hexadecimal]].',
  frontera:
    'Que tenga ocho bits es lo normal, y C solo exige que tenga ocho como mínimo. En 1975, los caracteres de C ocupaban nueve bits en las máquinas con GCOS.',
  falsosAmigos: [
    {
      palabra: 'carácter',
      idioma: 'es',
      aclaracion:
        'En C, `char` es un byte y se llama así porque guardaba una letra. Una letra puede ocupar varios bytes: la «ñ», en UTF-8, ocupa dos.',
    },
    {
      palabra: 'octet',
      idioma: 'en',
      aclaracion:
        'En los documentos de redes se dice octeto para que nadie dude de que son ocho bits. El byte de cada máquina era cosa suya.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es lo que ocupa un `char` y la unidad en la que cuenta `sizeof`. `CHAR_BIT` dice cuántos bits tiene.',
      codigo: '#include <limits.h>\nint bits = CHAR_BIT; /* al menos 8 */',
    },
    cpp: {
      como: 'Igual que en C, y además hay un tipo `std::byte` para guardar bytes que no son letras ni números.',
    },
    java: { como: 'El tipo `byte` tiene ocho bits y lleva signo, así que va de −128 a 127.' },
    python: { como: '`bytes` es una sucesión de números de 0 a 255.' },
    rust: { como: 'Se usa `u8`, un entero sin signo de ocho bits.' },
    cuda: { como: 'Como en C++. En la GPU un `char` ocupa también ocho bits.' },
  },
  vecinos: [
    {
      termino: 'palabra',
      vinculo: 'parte-de',
      explicacion: 'Una palabra se compone de varios bytes, hoy casi siempre ocho o cuatro.',
    },
    {
      termino: 'bit',
      vinculo: 'se-distingue-de',
      explicacion:
        'El bit es la cifra. El byte es el grupo de bits al que se puede llegar con una dirección.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.7 y §5.2.5.3.2' },
    { recurso: '05-1975-ritchie-c-reference-manual', lugar: 'apéndice 2, B.3' },
    { recurso: '09-2026-jls27', lugar: '§4.2.1' },
  ],
});
