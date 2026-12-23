import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'varint',
  nombre: 'varint',
  ingles: 'varint',
  variantes: ['varints', 'entero de longitud variable', 'variable-width integer'],
  necesidad: 'Casi todos los enteros que se mandan son pequeños, y un campo de 8 bytes gasta siete en ceros.',
  definicion:
    'Entero escrito en tantos bytes como necesita. Cada uno lleva siete bits del número, empezando por los de menos peso, y el octavo dice si después viene otro.',
  frontera:
    'Solo ahorra con números pequeños. A partir de 2²⁸ ocupa cinco bytes, uno más que si fuera de 32 bits, y un negativo en complemento a dos ocupa diez.',
  falsosAmigos: [
    {
      palabra: 'variante',
      idioma: 'es',
      aclaracion: 'Es la abreviatura de *variable-width integer*, un entero de anchura variable.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'utf-8',
      vinculo: 'se-distingue-de',
      explicacion:
        'También gasta más bytes cuanto mayor es el número. Allí el primer byte dice cuántos hay, y aquí hay que ir mirando uno a uno.',
    },
    {
      termino: 'zigzag',
      vinculo: 'se-distingue-de',
      explicacion:
        'El varint no sabe de signos. ZigZag cambia antes el número para que los negativos pequeños también salgan cortos.',
    },
  ],
  citas: [{ recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Base 128 Varints»' }],
});
