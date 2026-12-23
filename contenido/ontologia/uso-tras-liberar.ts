import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'uso-tras-liberar',
  nombre: 'uso tras liberar',
  ingles: 'use after free',
  variantes: ['use after free', 'use-after-free', 'UAF', 'usos tras liberar'],
  necesidad:
    'Un programa puede leer datos de otro dueño sin salirse de ningún bloque y sin que nada falle. Hace falta un nombre para ese acceso, que es el que más pesa entre los fallos graves de seguridad de Chromium.',
  definicion:
    'Lectura o escritura, a través de un [[puntero-colgante|puntero colgante]], de un bloque de memoria dinámica que ya se había liberado.',
  frontera:
    'Es un error desde el momento en que se usa el puntero, aunque el bloque siga libre y conserve los datos. Que otro dueño lo haya recibido decide lo que se lee, y no si hay error.',
  falsosAmigos: [
    {
      palabra: 'use after return',
      idioma: 'en',
      aclaracion:
        'Es el mismo descuido con una variable local de una función que ya volvió. No hay ningún `free` y los detectores lo tratan aparte.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Ocurre cuando se guarda una segunda copia de la dirección y solo se anula una al liberar.',
      codigo: 'char *copia = nota;\nfree(nota);\nnota = nullptr;\nputs(copia);',
    },
    cpp: {
      como: 'Lo mismo con `delete`. `std::unique_ptr` libera por ti, pero un puntero corriente sacado con `get()` puede seguir por ahí.',
    },
    java: {
      noExiste: 'El programa no libera los objetos, lo hace el recolector cuando ya nadie llega a ellos.',
    },
    python: { noExiste: 'Nadie libera un objeto mientras quede una referencia a él.' },
    rust: {
      noExiste:
        'En código seguro no compila, porque liberar un valor exige ser su dueño y no puede haber referencias vivas en ese momento.',
    },
    cuda: {
      como: 'Se añade el orden entre colas de trabajo. `cudaFreeAsync` libera cuando le llega el turno en la suya, y un kernel de otra puede seguir leyendo el bloque.',
    },
  },
  vecinos: [
    {
      termino: 'error-temporal',
      vinculo: 'es-un',
      explicacion: 'Es el error temporal que ocurre con la memoria dinámica.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'presupone',
      explicacion: 'Hace falta que alguien conserve la dirección después del `free`.',
    },
  ],
  citas: [
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'págs. 2 a 4' },
    { recurso: '04-guia_curso-2024-chromium-memsafety', lugar: '«The problem»' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
  ],
});
