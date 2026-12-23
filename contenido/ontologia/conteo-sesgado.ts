import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conteo-sesgado',
  nombre: 'conteo sesgado',
  ingles: 'biased reference counting',
  variantes: ['conteo sesgado de referencias'],
  necesidad:
    'Si varios hilos suman a la vez en el mismo contador hacen falta instrucciones atómicas, que son más caras. Pagarlas en cada referencia hace más lento todo el programa, y a la mayoría de los objetos solo los toca un hilo.',
  definicion:
    'Conteo de referencias con dos contadores por objeto. El hilo que lo creó suma y resta en el suyo con instrucciones corrientes, y los demás hilos, en el otro, con instrucciones atómicas. El objeto se puede destruir cuando la suma de los dos es cero.',
  frontera:
    'Con un solo hilo sigue habiendo que sumar y restar, así que no ahorra escrituras en memoria. Lo que ahorra es que sean atómicas. El conteo diferido es otra técnica, la de no contar algunas referencias, y CPython sin GIL usa las dos.',
  falsosAmigos: [
    {
      palabra: 'sesgo',
      idioma: 'es',
      aclaracion:
        'Aquí no hay ningún error de medida. El nombre dice que el contador está inclinado a favor de un hilo, para el que contar sale más barato.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No está en la biblioteca estándar. CPython lo tiene escrito en C.' },
    cpp: {
      noExiste: '`std::shared_ptr` lleva un solo contador de dueños para todos los hilos.',
    },
    java: { noExiste: 'La JVM no cuenta referencias.' },
    python: {
      como: 'Lo usa CPython desde la 3.13 cuando se compila sin GIL. Los campos son `ob_tid`, `ob_ref_local` y `ob_ref_shared`.',
    },
    rust: {
      noExiste:
        'La biblioteca estándar da a elegir entre `Rc`, que no se puede pasar a otro hilo, y `Arc`, que cuenta con operaciones atómicas.',
    },
    cuda: { noExiste: 'En el código de la GPU no hay conteo de referencias.' },
  },
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'es-un',
      explicacion: 'Es una variante para programas con varios hilos.',
    },
    {
      termino: 'operacion-atomica',
      vinculo: 'se-implementa-con',
      explicacion: 'Las usan los hilos que no crearon el objeto. El que lo creó se las ahorra.',
    },
  ],
  citas: [
    { recurso: '09-2023-pep-0703-making-gil-optional', lugar: '«Biased Reference Counting»' },
    { recurso: '09-2026-cpython-include-object', lugar: '`struct _object`, con `Py_GIL_DISABLED`' },
  ],
});
