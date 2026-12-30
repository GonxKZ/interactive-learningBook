import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hpack',
  nombre: 'HPACK',
  ingles: 'HPACK',
  variantes: [],
  necesidad:
    'Un navegador repite medio kilobyte de cabeceras casi iguales en cada petición, y comprimirlas con un método corriente permitía adivinar las cookies.',
  definicion:
    'Compresión de cabeceras de HTTP/2. Junta una tabla fija, otra que los dos lados van llenando igual y un código de Huffman para lo que hay que escribir.',
  frontera:
    'Solo sirve para cabeceras, el cuerpo se comprime aparte. Obliga a leerlo todo en orden, porque cada bloque de cabeceras puede cambiar la tabla.',
  falsosAmigos: [
    {
      palabra: 'QPACK',
      idioma: 'en',
      aclaracion: 'Es la versión para HTTP/3, donde los flujos pueden llegar desordenados.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'trama-http2',
      vinculo: 'presupone',
      explicacion: 'Lo que comprime viaja dentro de las tramas HEADERS y CONTINUATION.',
    },
    {
      termino: 'conexion-persistente',
      vinculo: 'presupone',
      explicacion: 'La tabla vive lo mismo que la conexión. Al abrir otra se empieza de cero.',
    },
  ],
  citas: [
    { recurso: 'peon-2015-rfc7541-hpack', lugar: '§1, §2 y §4' },
    { recurso: '16_lib_2013_grigorik_hpbn_12_http2', lugar: '«Header Compression»' },
  ],
});
