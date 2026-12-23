import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'canal-lateral',
  nombre: 'canal lateral',
  ingles: 'side channel',
  variantes: ['side channel', 'canales laterales', 'canal encubierto'],
  necesidad:
    'Un programa puede guardar bien un secreto y no escribirlo en ningún sitio, y que otro lo averigüe mirando cuánto tarda.',
  definicion:
    'Camino por el que sale información de un sistema sin pasar por los datos que entrega, por ejemplo en lo que tarda, en lo que consume o en el ruido que hace.',
  frontera:
    'No hay una intrusión ni un fallo de programación. Quien mira usa algo que el sistema enseña a cualquiera. Si quien emite lo hace a propósito, para comunicarse a escondidas, se habla de *canal encubierto*, aunque el medio sea el mismo.',
  falsosAmigos: [
    {
      palabra: 'canal',
      idioma: 'es',
      aclaracion:
        'En redes es algo construido para comunicar. Este es un efecto del funcionamiento que, además, lleva información.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'isa',
      vinculo: 'se-distingue-de',
      explicacion:
        'La ISA dice qué resultado da cada instrucción. Un canal lateral aprovecha lo que la ISA no dice, como el tiempo.',
    },
  ],
  citas: [
    { recurso: 'kocher-2019-spectre', lugar: '§I, pág. 1' },
    { recurso: 'kocher-2019-spectre', lugar: '§II.E, pág. 4' },
  ],
});
