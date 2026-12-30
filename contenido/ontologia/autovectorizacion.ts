import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'autovectorizacion',
  nombre: 'autovectorización',
  ingles: 'auto-vectorization',
  variantes: ['auto-vectorization', 'vectorización automática', 'vectorizador'],
  necesidad:
    'Los bucles se escriben para un número cada vez, y el procesador puede con dieciséis. Reescribirlos a mano para cada familia de procesadores sería mucho trabajo.',
  definicion:
    'Lo que hace un compilador cuando convierte un bucle de un número por vuelta en otro que lleva varios, cada uno en un [[carril]], sin que nadie se lo pida.',
  frontera:
    'Solo la hace si puede asegurar que el resultado es el mismo y calcula que sale a cuenta. Que el informe diga que ha vectorizado un bucle no asegura que vaya más deprisa.',
  falsosAmigos: [
    {
      palabra: 'vectorizar',
      idioma: 'es',
      aclaracion:
        'En Python y en R se llama así a cambiar un bucle por una operación con arrays enteros. Ahí quien lo hace es quien programa.',
    },
  ],
  lenguajes: {
    c: { como: 'GCC la hace desde `-O2`, con un criterio más estricto que con `-O3`.' },
    cpp: { como: 'Igual que en C.' },
    java: { como: 'La hace el compilador de la máquina virtual, mientras el programa corre.' },
    python: { noExiste: 'CPython ejecuta el bucle instrucción a instrucción.' },
    rust: { como: 'La hace LLVM, el mismo de Clang.' },
    cuda: { noExiste: 'No hace falta. Los hilos ya van de 32 en 32.' },
  },
  vecinos: [
    { termino: 'simd', vinculo: 'presupone', explicacion: 'Lo que genera son instrucciones de esas.' },
    {
      termino: 'analisis-de-alias',
      vinculo: 'presupone',
      explicacion: 'Si no sabe a dónde llevan los punteros, tiene que comprobarlo o renunciar.',
    },
  ],
  citas: [
    { recurso: 'llvm-2026-vectorizers', lugar: '«The Loop Vectorizer»' },
    { recurso: 'slotin-2022-alg13-simd_auto_vectorization', lugar: '«Potential Problems»' },
  ],
});
