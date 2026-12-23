import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vtable-de-flatbuffers',
  nombre: 'vtable de FlatBuffers',
  ingles: 'vtable',
  variantes: ['tabla de sitios'],
  necesidad:
    'Se quiere leer un campo sin recorrer los anteriores, y en cada versión del programa puede haber más campos o faltar alguno.',
  definicion:
    'Lista de números de 16 bits que dice a qué distancia del principio de la tabla está cada campo. Un 0 quiere decir que no está, y entonces vale lo que diga el esquema.',
  frontera:
    'La comparten todas las tablas que tengan los mismos campos en los mismos sitios, así que con un millón de objetos iguales hay una sola.',
  falsosAmigos: [
    {
      palabra: 'vtable',
      idioma: 'en',
      aclaracion:
        'La de C++ es una lista de direcciones de funciones, y sirve para saber a cuál llamar. Esta guarda sitios de datos y no tiene nada que ver con herencia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'desplazamiento-de-bits',
      vinculo: 'se-distingue-de',
      explicacion: 'Lo que guarda son desplazamientos en bytes, distancias desde el principio de la tabla.',
    },
  ],
  citas: [
    { recurso: '16_esp_2026_flatbuffers_internals', lugar: '«Tables»' },
    { recurso: '16_esp_2026_flatbuffers_white_paper', lugar: '«Tables»' },
  ],
});
