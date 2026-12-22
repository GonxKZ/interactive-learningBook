import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alineacion',
  nombre: 'alineación',
  ingles: 'alignment',
  variantes: ['alineado', 'alineada', 'desalineado', 'desalineada', 'alignment'],
  necesidad:
    'La memoria se lee por bloques. Un número que empieza en cualquier sitio puede quedar repartido entre dos, y entonces hay que leer los dos.',
  definicion:
    'La condición que pone un tipo a las [[direccion|direcciones]] en las que puede empezar: tienen que ser múltiplo de un número, que en los tipos sencillos suele ser su tamaño. Un `int64_t` en Linux sobre x86-64 empieza en un múltiplo de 8.',
  frontera:
    'La fija el convenio de cada plataforma y no solo el tamaño del tipo. En los x86 de 32 bits con Linux, un `int64_t` dentro de una struct se conforma con múltiplos de 4.',
  falsosAmigos: [
    {
      palabra: 'justificación',
      idioma: 'es',
      aclaracion:
        'En un texto, alinear es colocar el margen. Aquí se trata de en qué direcciones puede empezar un dato.',
    },
  ],
  lenguajes: {
    c: {
      como: '`alignof` dice la de un tipo y `alignas` pide una mayor.',
      codigo: 'static_assert(alignof(int) == 4);\nalignas(64) char bloque[64];',
    },
    cpp: { como: 'Como en C, con `alignof` y `alignas`.' },
    java: {
      como: 'La decide la máquina virtual. HotSpot coloca los objetos en múltiplos de 8 si no le pides otra cosa.',
    },
    python: {
      como: 'En `struct`, el formato sin prefijo respeta la alineación de C y el que empieza por `=`, `<` o `>` no deja huecos.',
    },
    rust: {
      como: '`align_of` y `#[repr(align(64))]`. Crear una referencia desalineada es comportamiento indefinido.',
      codigo: 'use std::mem::align_of;\nassert_eq!(align_of::<u32>(), 4);',
    },
    cuda: {
      como: 'Los tipos con varios números tienen la suya. `float4` ocupa 16 bytes y pide múltiplos de 16. `float3` ocupa 12 y se conforma con múltiplos de 4.',
    },
  },
  vecinos: [
    {
      termino: 'endianness',
      vinculo: 'se-distingue-de',
      explicacion: 'Una dice dónde puede empezar el dato y la otra en qué orden van sus bytes.',
    },
    {
      termino: 'representacion-de-valor',
      vinculo: 'se-distingue-de',
      explicacion: 'Los huecos que deja la alineación ocupan memoria y no forman parte del valor.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.2, §6.2.8 y §6.3.2.3, párr. 7' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§4.1.1' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.6' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§3.3.5' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: 'tabla 49' },
  ],
});
