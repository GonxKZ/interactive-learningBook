import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-de-red',
  nombre: 'orden de red',
  ingles: 'network byte order',
  variantes: ['network byte order', 'network order'],
  necesidad:
    'Dos ordenadores que guardan los números al revés tienen que poder leer la misma cabecera de un paquete.',
  definicion:
    'El orden de los bytes que acordaron los protocolos de Internet para los enteros de sus cabeceras. Es big-endian, con el byte que más pesa delante.',
  frontera:
    'Obliga a las cabeceras de TCP/IP y no a lo que va dentro del paquete. El contenido lo decide cada formato, y muchos eligen little-endian.',
  falsosAmigos: [
    {
      palabra: 'host order',
      idioma: 'en',
      aclaracion:
        'Es el contrario en el nombre: el orden que use la máquina en la que estás, que puede ser cualquiera de los dos.',
    },
  ],
  lenguajes: {
    c: {
      como: '`htons`, `htonl`, `ntohs` y `ntohl`, de `<arpa/inet.h>`. No son de la norma de C, vienen con el sistema.',
      codigo: 'uint16_t puerto = htons(80);',
    },
    cpp: {
      como: 'Las mismas de C. Desde C++23 también se puede escribir con `std::byteswap` y `std::endian`.',
    },
    java: { como: '`DataOutputStream` y `ByteBuffer` escriben en big-endian si no dices otra cosa.' },
    python: {
      como: 'En `struct`, el signo `!` pide orden de red.',
      codigo: "import struct\nstruct.pack('!H', 80)  # b'\\x00P'",
    },
    rust: { como: '`to_be_bytes` y `from_be_bytes`.' },
    cuda: { noExiste: 'El código de la GPU no manda paquetes por su cuenta.' },
  },
  vecinos: [
    {
      termino: 'endianness',
      vinculo: 'es-un',
      explicacion: 'Es uno de los dos órdenes, el big-endian, fijado por acuerdo.',
    },
  ],
  citas: [
    { recurso: 'carter-2019-pc-assembly-language', lugar: '§3.5.1' },
    { recurso: 'dive-into-systems-2020-c4-byte-order', lugar: '§4.7' },
  ],
});
