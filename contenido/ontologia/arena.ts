import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arena',
  nombre: 'arena',
  ingles: 'arena',
  variantes: ['bump allocator'],
  necesidad:
    'Un compilador crea miles de nodos para cada función y los suelta todos al terminar con ella. Liberarlos de uno en uno obliga a visitar cada nodo, y el programa ya sabía que no iba a quedar ninguno.',
  definicion:
    'Zona de memoria que se reparte avanzando un puntero y que se libera entera de una vez. Todos los objetos que salen de la misma arena terminan a la vez.',
  frontera:
    'Un objeto que tenga que durar más que los demás obliga a conservar la arena entera. Al vaciarla no se cierra lo que guardaran los objetos, y en C++ no se llama a ningún destructor. Y el lenguaje no sabe que existe. Si alguien guarda un puntero a algo de la arena y la arena se vacía y se reutiliza, ese puntero lleva a los datos de otro. Si son del mismo tipo, para C ni siquiera es un error.',
  falsosAmigos: [
    {
      palabra: 'arena',
      idioma: 'en',
      aclaracion:
        'En glibc y en jemalloc, una *arena* es uno de los montones independientes entre los que se reparten los hilos, y sus bloques sí se liberan uno a uno. En vmem, el asignador de Bonwick y Adams, es un conjunto de números enteros.',
    },
    {
      palabra: 'región',
      idioma: 'es',
      aclaracion:
        'Muchos artículos llaman *región* a una arena que el programa crea y borra cuando quiere. Las regiones de un recolector de basura como G1 son otra cosa, trozos iguales en los que divide su montón.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No la trae el lenguaje, pero cabe en una docena de líneas. En glibc, los *obstacks* se le parecen mucho.',
      codigo: 'void *p = zona + avance;\navance += n;',
    },
    cpp: {
      como: 'La biblioteca estándar trae `std::pmr::monotonic_buffer_resource`, que solo entrega y lo libera todo al destruirse. Los contenedores de `std::pmr` pueden sacar de ahí su memoria.',
      codigo: 'std::pmr::monotonic_buffer_resource arena;\nstd::pmr::vector<int> v{&arena};',
    },
    java: {
      como: '`java.lang.foreign.Arena` decide hasta cuándo vale la memoria pedida fuera del montón. Al cerrarla, sus segmentos dejan de valer, y usar uno después lanza una excepción en vez de leer lo que haya.',
      codigo:
        'try (Arena a = Arena.ofConfined()) {\n    MemorySegment s = a.allocate(100);\n}   // aquí s deja de valer',
    },
    python: {
      noExiste:
        'No hay ninguna para el programador. CPython llama *arenas* a los trozos que su asignador interno, pymalloc, pide al sistema operativo para repartir los objetos pequeños.',
    },
    rust: {
      como: 'La biblioteca estándar no tiene ninguna. Las que hay son bibliotecas aparte, y en ellas las referencias a los objetos no pueden durar más que la arena, porque el compilador no lo deja pasar.',
    },
    cuda: {
      noExiste:
        'No hay una arena en la biblioteca. Un programa puede reservar una zona con `cudaMalloc` y repartirla él mismo avanzando un número.',
    },
  },
  vecinos: [
    {
      termino: 'asignador',
      vinculo: 'es-un',
      explicacion: 'Es un asignador que ha renunciado a liberar objetos sueltos.',
    },
    {
      termino: 'pool',
      vinculo: 'alternativa-a',
      explicacion:
        'La arena sirve para objetos de cualquier tamaño que mueren juntos. El pool, para objetos del mismo tamaño que mueren cuando les toca.',
    },
    {
      termino: 'puntero-colgante',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un puntero que sobrevive a su arena hace el mismo daño que uno colgante, pero sus bytes siguen siendo del programa y los detectores no lo ven.',
    },
  ],
  citas: [
    { recurso: '04-paper-1988-hanson-arena-1990', lugar: 'pp. 1 y 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.4.6.1' },
    { recurso: '09-2024-jep-454-foreign-function-memory-api', lugar: '«Memory segments and arenas»' },
    { recurso: '09-2026-python-capi-memory', lugar: '«The pymalloc allocator»' },
  ],
});
