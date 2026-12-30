import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'simd',
  nombre: 'SIMD',
  ingles: 'single instruction, multiple data',
  variantes: [
    'single instruction, multiple data',
    'una instrucción, muchos datos',
    'instrucciones vectoriales',
    'instrucción vectorial',
  ],
  necesidad:
    'Leer una instrucción, descifrarla y decidir cuándo sale cuesta lo mismo si suma dos números que si suma dieciséis parejas.',
  definicion:
    'Manera de calcular en la que una instrucción hace la misma cuenta con todos los números que caben en un registro ancho, cada uno en su [[carril]].',
  frontera:
    'La cuenta es la misma para todos. Si a unos números les toca una cosa y a otros otra, hay que hacer las dos y elegir después. Repartir el trabajo entre varios núcleos es otra cosa, y se puede hacer a la vez.',
  falsosAmigos: [
    {
      palabra: 'vector',
      idioma: 'es',
      aclaracion:
        'Aquí es lo que cabe en un registro, siempre la misma cantidad. El `std::vector` de C++ es un array que crece.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo hace el compilador si puede. A mano, con intrínsecos o con los tipos vectoriales de GCC y Clang.',
    },
    cpp: { como: 'Igual que en C, y desde C++26 con `std::simd`.' },
    java: { como: 'Lo hace el compilador de la máquina virtual con los bucles que entiende.' },
    python: { como: 'Con NumPy. Las cuentas con arrays enteros las hacen funciones escritas en C.' },
    rust: { como: 'Lo hace el compilador si puede. A mano, con `std::arch`.' },
    cuda: { como: 'No se escribe. Se escribe el programa de un hilo y la GPU junta los hilos de 32 en 32.' },
  },
  vecinos: [
    {
      termino: 'simt',
      vinculo: 'se-distingue-de',
      explicacion:
        'En SIMT cada carril tiene sus registros y calcula sus propias direcciones, como si fuera un hilo.',
    },
    {
      termino: 'registro',
      vinculo: 'se-implementa-con',
      explicacion: 'Los vectoriales son más anchos que los demás y van aparte.',
    },
  ],
  citas: [
    { recurso: 'slotin-2022-alg13-simd_overview', lugar: '«SIMD Parallelism»' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§2.2.7' },
  ],
});
