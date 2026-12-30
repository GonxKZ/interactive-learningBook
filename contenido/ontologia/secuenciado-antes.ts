import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'secuenciado-antes',
  nombre: 'secuenciado antes',
  ingles: 'sequenced before',
  variantes: ['secuenciada antes', 'secuenciación', 'secuenciado'],
  necesidad:
    'Dentro de una línea hay varias cuentas y varios cambios. Hace falta decir cuáles van antes de cuáles sin obligar al compilador a hacerlo todo en fila.',
  definicion:
    'Una relación entre dos evaluaciones del mismo hilo. Si A está secuenciada antes que B, todo lo de A ha acabado cuando empieza B.',
  frontera:
    'Es una regla del lenguaje sobre lo que se puede observar. El procesador y el optimizador pueden hacerlo en otro orden mientras nadie del mismo hilo lo note. Entre hilos no dice nada.',
  falsosAmigos: [
    {
      palabra: 'secuencia',
      idioma: 'es',
      aclaracion:
        'Suele ser una lista de cosas en fila. Esta relación va por parejas, y hay parejas que se quedan sin ella.',
    },
  ],
  lenguajes: {
    c: { como: 'La misma relación, con menos reglas. En `v[i] = f();` no dice qué lado va primero.' },
    cpp: {
      como: 'C++17 añadió las de las asignaciones, los desplazamientos, los corchetes y las llamadas.',
      codigo: 'm[0] = m.size();  // la derecha, antes',
    },
    java: { noExiste: 'No hace falta. El lenguaje fija un orden, de izquierda a derecha, para todo.' },
    python: {
      noExiste:
        'El orden está fijado, de izquierda a derecha, y en una asignación el lado derecho va primero.',
    },
    rust: {
      noExiste:
        'Los operandos y los argumentos se evalúan de izquierda a derecha, y en una asignación el lado derecho va primero.',
    },
    cuda: { como: 'Como en C++, dentro de cada hilo.' },
  },
  vecinos: [{ termino: 'expresion', vinculo: 'presupone', explicacion: 'Se habla de las partes de una.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.9.1, párrs. 8 a 10' }],
});
