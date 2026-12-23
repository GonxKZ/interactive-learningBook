import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comportamiento-erroneo',
  nombre: 'comportamiento erróneo',
  ingles: 'erroneous behavior',
  variantes: ['erroneous behavior', 'erroneous behaviour', 'valor erróneo'],
  necesidad:
    'Una variable a la que se olvidó dar valor tenía dentro lo que hubiera en la memoria, y el compilador podía suponer que nadie la leía. Prohibir la declaración rompería mucho código que está bien. Ponerla a cero haría que el descuido pareciera hecho a propósito.',
  definicion:
    'El de un programa que hace algo mal y al que, aun así, la norma le dice qué pasa. Está definido, y además se recomienda a los compiladores que avisen. El programa puede pararse al llegar ahí.',
  frontera:
    'Es un fallo del programa aunque el resultado esté definido. Solo cubre lo que la norma llama así, que en C++26 es sobre todo leer una variable local sin valor, y no alcanza a la memoria que se pide con `new`.',
  falsosAmigos: [
    {
      palabra: 'datos erróneos',
      idioma: 'es',
      aclaracion:
        'El valor erróneo no lo ha calculado nadie mal. Lo pone el compilador donde el programa no puso ninguno.',
    },
    {
      palabra: 'error',
      idioma: 'en',
      aclaracion: 'Un *error* de compilación impide que haya programa. Aquí lo hay, y se ejecuta.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No existe. C23 llama indeterminado a lo que hay en la variable, y según el caso leerla es indefinido.',
    },
    cpp: {
      como: 'Desde C++26. `[[indeterminate]]` en la declaración devuelve lo de antes, para una variable que se vaya a rellenar enseguida.',
      codigo: 'int puntos;  // tiene un valor erróneo',
    },
    java: { como: 'No hace falta. Leer una variable local sin valor no compila.' },
    python: { como: 'Leer una variable local que aún no tiene valor lanza `UnboundLocalError`.' },
    rust: {
      como: 'No compila. Para dejar memoria sin rellenar hay que pedirlo con `MaybeUninit`.',
      codigo: 'let puntos: i32;',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos señalan un programa que está mal. En este, la norma dice qué hace, y el compilador no puede suponer que no ocurre.',
    },
    {
      termino: 'comportamiento-definido-por-la-implementacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquel es de programas correctos. Un programa puede apoyarse en él, y en un valor erróneo no.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§3.21 y §6.8.5, párr. 1 y 2' },
    {
      recurso: '07-paper-2024-koppe-p2795r5-erroneous-behavior',
      lugar: '«Proposal: reading an uninitialized variable is erroneous»',
    },
  ],
});
