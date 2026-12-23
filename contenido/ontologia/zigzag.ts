import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'zigzag',
  nombre: 'ZigZag',
  ingles: 'ZigZag encoding',
  variantes: ['zigzag', 'codificación ZigZag', 'zig-zag'],
  necesidad: 'Un −1 en complemento a dos son 64 unos seguidos. Escrito como varint ocupa diez bytes.',
  definicion:
    'Manera de numerar los enteros alternando positivos y negativos, 0, −1, 1, −2, 2, para que los que están cerca del cero salgan pequeños y sin signo.',
  frontera:
    'No comprime nada por sí sola. Es un cambio de nombre que después aprovecha el varint. Quien lee tiene que saber que se ha hecho, porque los bytes son los de un número cualquiera.',
  falsosAmigos: [
    {
      palabra: 'zigzag',
      idioma: 'es',
      aclaracion:
        'En compresión de imágenes, el recorrido en zigzag es el orden en que se leen los números de un cuadrado. Aquí el que va y viene es el signo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'varint',
      vinculo: 'presupone',
      explicacion: 'Sirve para que un varint salga corto también con los negativos.',
    },
    {
      termino: 'complemento-a-dos',
      vinculo: 'se-distingue-de',
      explicacion: 'En complemento a dos un negativo pequeño tiene casi todos los bits a 1.',
    },
  ],
  citas: [{ recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Signed Integers»' }],
});
