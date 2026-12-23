import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prebusqueda-por-software',
  nombre: 'prebúsqueda por software',
  ingles: 'software prefetching',
  variantes: [
    'prebúsqueda',
    'prebuscar',
    'prefetch',
    'prefetching',
    'software prefetch',
    '`__builtin_prefetch`',
  ],
  necesidad:
    'El programa sabe qué línea va a hacer falta dentro de un momento, y el procesador no puede adivinarlo porque las direcciones no siguen ningún patrón.',
  definicion:
    'Instrucción que pide una línea de memoria para la caché sin esperar a que llegue y sin leer nada de ella. Si cuando se use ya ha llegado, el viaje ha salido gratis.',
  frontera:
    'Es una petición y no una orden. El procesador puede no hacerle caso, y si la dirección no existe no pasa nada. No cambia el resultado del programa, solo lo que tarda, y pedir líneas que no se van a usar gasta la memoria de los demás.',
  falsosAmigos: [
    {
      palabra: 'prebúsqueda por hardware',
      idioma: 'es',
      aclaracion:
        'La hace el procesador solo, cuando ve que las direcciones siguen un patrón sencillo, como ir hacia delante.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No está en la norma. GCC y Clang tienen `__builtin_prefetch`.',
      codigo: '__builtin_prefetch(&t[16 * k]);',
    },
    cpp: { como: 'Como en C, o con `_mm_prefetch` en x86.', codigo: '_mm_prefetch(p, _MM_HINT_T0);' },
    java: { noExiste: 'No hay manera de pedirlo desde un programa.' },
    python: { noExiste: 'No hay manera de pedirlo desde un programa.' },
    rust: { como: 'Con las funciones de cada arquitectura, como `_mm_prefetch` en `core::arch::x86_64`.' },
    cuda: {
      noExiste:
        'En la GPU se tapa la espera con otros hilos. `cudaMemPrefetchAsync` es otra cosa, y mueve páginas entre memorias.',
    },
  },
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion: 'La esconde haciendo otra cosa mientras tanto.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'presupone',
      explicacion: 'Lo que se pide es siempre una línea entera.',
    },
  ],
  citas: [{ recurso: 'slotin-2022-alg-06_prefetching', lugar: '«Software Prefetching»' }],
});
