import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'endianness',
  nombre: 'endianness',
  ingles: 'endianness',
  variantes: ['orden de los bytes', 'little-endian', 'big-endian', 'byte order'],
  necesidad:
    'Un número de cuatro bytes ocupa cuatro direcciones seguidas, y alguien tiene que decidir qué byte va en la primera.',
  definicion:
    'El orden en que una máquina guarda los [[byte|bytes]] de un valor que ocupa varios. En little-endian va primero, en la dirección más baja, el que menos pesa. En big-endian, el que más.',
  frontera:
    'Solo se nota cuando se miran los bytes de uno en uno: al leer un archivo o un paquete escrito por otra máquina, o al copiar un valor a un array de `unsigned char`. Las sumas, los desplazamientos y las máscaras hablan del valor y dan lo mismo en las dos.',
  falsosAmigos: [
    {
      palabra: 'bit order',
      idioma: 'en',
      aclaracion:
        'Es el orden de los bits dentro de un byte. En un PC un programa no puede verlo, porque los bits no tienen dirección. Sí le importa a quien diseña un cable por el que viajan de uno en uno.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma lo deja a cada implementación. C23 añade `<stdbit.h>`, que lo dice al compilar.',
      codigo:
        '#include <stdbit.h>\nconst char *orden =\n    __STDC_ENDIAN_NATIVE__ == __STDC_ENDIAN_LITTLE__ ? "little" : "otro";',
    },
    cpp: { como: '`std::endian::native` lo dice al compilar, y `std::byteswap` da la vuelta a un entero.' },
    java: { como: 'Un programa no lo ve. `ByteBuffer` empieza en big-endian y se cambia con `order`.' },
    python: {
      como: '`sys.byteorder` lo dice, y `int.to_bytes` pide que elijas.',
      codigo: "(80).to_bytes(4, 'little')  # b'P\\x00\\x00\\x00'",
    },
    rust: {
      como: '`to_le_bytes`, `to_be_bytes` y sus contrarias obligan a decir cuál quieres.',
      codigo: 'let b = 80u32.to_be_bytes(); // [0, 0, 0, 80]',
    },
    cuda: { como: 'Las GPU de NVIDIA son little-endian.' },
  },
  vecinos: [
    {
      termino: 'orden-de-red',
      vinculo: 'se-distingue-de',
      explicacion: 'El orden de red es el que acordaron los protocolos, sea cual sea el de cada máquina.',
    },
    {
      termino: 'alineacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'La alineación dice en qué direcciones puede empezar un valor. El orden, cómo van sus bytes una vez allí.',
    },
  ],
  citas: [
    { recurso: 'cohen-1980-ien137-holy-wars', lugar: '«Memory order»' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§1.3.1' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§1.5 y §2.1.6' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.1, párr. 2, y §7.18.2' },
  ],
});
