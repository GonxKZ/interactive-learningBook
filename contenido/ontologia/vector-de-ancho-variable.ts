import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vector-de-ancho-variable',
  nombre: 'vector de ancho variable',
  ingles: 'scalable vector',
  variantes: ['vectores de ancho variable', 'vector escalable', 'vectores escalables', 'scalable vector'],
  necesidad:
    'Con registros de un ancho fijo, cada vez que salen unos más anchos hay que añadir instrucciones y volver a compilar los programas.',
  definicion:
    'Un registro vectorial cuyo ancho lo decide quien fabrica el procesador. El programa lo pregunta cuando ya está en marcha y el mismo ejecutable vale para todos.',
  frontera:
    'El ancho no cambia de una vuelta a otra. Es siempre el mismo en un procesador, y lo que varía es de uno a otro. Tampoco se puede guardar uno de estos vectores en una `struct` normal, porque al compilar no se sabe cuánto ocupa.',
  falsosAmigos: [
    {
      palabra: 'vector dinámico',
      idioma: 'es',
      aclaracion: 'Es un array que crece mientras el programa corre, como `std::vector`.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'simd',
      vinculo: 'es-un',
      explicacion: 'Se usa igual, con un ancho que no sale en el programa.',
    },
    {
      termino: 'mascara-vectorial',
      vinculo: 'se-implementa-con',
      explicacion: 'En SVE, con ella se hacen los últimos números. RISC-V lo hace con la longitud.',
    },
  ],
  citas: [
    { recurso: 'arm-2026-aapcs64', lugar: '§5.6, pág. 17' },
    { recurso: 'riscv-2021-rvv-spec', lugar: '«Vector Registers»' },
  ],
});
