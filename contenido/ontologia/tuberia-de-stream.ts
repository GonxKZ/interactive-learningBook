import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tuberia-de-stream',
  nombre: 'tubería',
  ingles: 'stream pipeline',
  variantes: ['tuberías', 'tubería de operaciones', 'stream pipeline', 'java.util.stream'],
  necesidad:
    'Filtrar una lista, transformar lo que queda y sumarlo son tres cosas. Con tres bucles se hacen dos listas de más, y con uno se mezclan las tres.',
  definicion:
    'Una fuente de elementos con una fila de operaciones detrás, que no se mueve hasta que se llama a la última. Los elementos pasan por ella y no se quedan guardados.',
  frontera:
    'No es una colección, porque no se le puede pedir el tercer elemento ni recorrerla otra vez. Tampoco es un [[flujo-de-entrada-salida|flujo de entrada y salida]], aunque puede sacar sus elementos de uno.',
  falsosAmigos: [
    {
      palabra: 'tubería',
      idioma: 'es',
      aclaracion:
        'En un sistema UNIX es un canal por el que un proceso le pasa bytes a otro, lo que hace `|` en la terminal.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se escribe el bucle.' },
    cpp: {
      como: 'Las vistas de `<ranges>`, desde C++20. Se pueden recorrer más de una vez si lo permite la fuente.',
      codigo: 'auto pares = notas | std::views::filter(es_par);',
    },
    java: {
      como: 'Un `Stream<T>`, o uno de los tres de números sin caja, como `IntStream`.',
      codigo: 'notas.stream().filter(n -> n > 1).toList();',
    },
    python: {
      como: 'Una expresión generadora dentro de otra. No se puede repartir entre hilos.',
      codigo: 'sum(n * 10 for n in notas if n > 1)',
    },
    rust: {
      como: 'Un iterador con adaptadores. Lo que lo recorre es `collect`, `sum` o un `for`.',
      codigo: 'notas.iter().filter(|n| **n > 1).count()',
    },
    cuda: {
      como: 'En la biblioteca Thrust, un iterador que transforma lo que lee y una última operación que reparte el trabajo.',
      codigo: 'thrust::reduce(it, it + n)  // it es un transform_iterator',
    },
  },
  vecinos: [
    {
      termino: 'evaluacion-perezosa',
      vinculo: 'se-implementa-con',
      explicacion: 'Poner una operación solo la apunta. No se calcula nada hasta que se pide un resultado.',
    },
    {
      termino: 'operacion-terminal',
      vinculo: 'presupone',
      explicacion: 'Sin ella, la tubería está hecha y no hace nada.',
    },
  ],
  citas: [
    {
      recurso: '09-2026-java-util-stream-package-javadoc',
      lugar: '«No storage» y «Stream operations and pipelines»',
    },
  ],
});
