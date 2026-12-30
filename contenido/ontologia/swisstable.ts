import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'swisstable',
  nombre: 'SwissTable',
  ingles: 'Swiss table',
  variantes: ['SwissTables', 'Swiss table', 'Swiss tables', 'tabla suiza'],
  necesidad:
    'Una tabla hash sin nodos evita viajes a la memoria, pero cuando se llena hay que comparar muchas claves para saber que una no está.',
  definicion:
    'Tabla hash que guarda las claves en un solo array y, aparte, un [[byte-de-control]] por casilla. Las casillas van en grupos, y una búsqueda compara de una vez los bytes de un grupo entero para leer solo las claves que pueden ser.',
  frontera:
    'Al crecer muda las claves, y las direcciones que alguien tuviera apuntadas dejan de valer. Necesita una función hash que mezcle todos los bits, porque usa unos para elegir el grupo y otros para el byte de control.',
  falsosAmigos: [
    {
      palabra: 'suiza',
      idioma: 'es',
      aclaracion: 'Es el nombre que le pusieron sus autores. No dice nada de cómo funciona.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'La biblioteca estándar no trae tablas hash. Hay que usar otra o escribirla.' },
    cpp: {
      como: 'No está en la biblioteca estándar. La de Abseil es `absl::flat_hash_map`, y `absl::node_hash_map` guarda cada pareja en su nodo.',
      codigo: 'absl::flat_hash_map<std::string, int> visitas;',
    },
    java: { como: '`HashMap` es una tabla con listas.' },
    python: { como: 'El `dict` de CPython es una tabla abierta de otra clase, sin bytes de control.' },
    rust: {
      como: 'Es el `HashMap` de la biblioteca estándar, con una semilla al azar en cada tabla.',
      codigo: 'let mut visitas: HashMap<String, u32> = HashMap::new();',
    },
    cuda: { noExiste: 'No viene ninguna con CUDA.' },
  },
  vecinos: [
    {
      termino: 'byte-de-control',
      vinculo: 'se-implementa-con',
      explicacion: 'Hay uno por casilla, y con ellos se descartan las claves sin leerlas.',
    },
    {
      termino: 'estabilidad-de-punteros',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que se pierde al guardar las parejas dentro del array.',
    },
  ],
  citas: [
    { recurso: 'abseil-2026-swisstables', lugar: '«Lookup Optimizations»' },
    { recurso: 'abseil-2026-containers', lugar: '«absl::flat_hash_map and absl::flat_hash_set»' },
  ],
});
