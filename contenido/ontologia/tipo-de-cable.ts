import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-de-cable',
  nombre: 'tipo de cable',
  ingles: 'wire type',
  variantes: ['tipos de cable', 'wire types'],
  necesidad:
    'Un programa viejo recibe un campo que no conoce. Para pasar al siguiente le basta con saber dónde acaba.',
  definicion:
    'Los tres bits de la etiqueta de un campo de Protobuf que dicen cuánto ocupa el valor. Hay un varint, 4 bytes, 8 bytes, o tantos como diga un número que va delante.',
  frontera:
    'No dice qué es el valor. Un entero, un booleano y una enumeración llevan el mismo, y un texto, unos bytes y un mensaje, también. Eso está en el esquema, que no viaja.',
  falsosAmigos: [
    {
      palabra: 'cable',
      idioma: 'es',
      aclaracion:
        'Es el nombre que se da en inglés a lo que viaja, *on the wire*, aunque acabe en un archivo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'varint',
      vinculo: 'se-distingue-de',
      explicacion: 'Es uno de los seis tipos, y la etiqueta entera se escribe también como un varint.',
    },
  ],
  citas: [{ recurso: '16_esp_2026_protobuf_binary_wire_encoding', lugar: '«Message Structure»' }],
});
