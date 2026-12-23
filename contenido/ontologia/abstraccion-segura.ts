import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'abstraccion-segura',
  nombre: 'abstracción segura',
  ingles: 'sound abstraction',
  variantes: ['abstracciones seguras', 'interfaz segura', 'interfaces seguras'],
  necesidad:
    'Si para usar un `Vec` hubiera que conocer sus punteros, todo el programa tendría que revisarse como el código `unsafe`.',
  definicion:
    'Una función o un tipo que lleva `unsafe` por dentro y que, desde fuera y sin `unsafe`, no se puede usar de ninguna manera que provoque comportamiento indefinido.',
  frontera: 'Con que haya una sola manera de usarla mal, deja de serlo, aunque nadie la use así.',
  falsosAmigos: [
    {
      palabra: 'sound',
      idioma: 'en',
      aclaracion:
        'De un código se dice que es «sound» cuando cumple esto. Viene de la lógica y no tiene que ver con el sonido.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay manera de impedir que se use mal.' },
    cpp: { como: 'Clases con los campos privados, aunque el resto del programa puede saltárselas.' },
    java: { como: 'Las clases de la biblioteca que usan memoria externa por dentro.' },
    python: { como: 'Los módulos escritos en C.' },
    rust: { como: 'Un módulo con los campos privados y funciones sin `unsafe`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'abstraccion', vinculo: 'es-un', explicacion: 'Es la que esconde código `unsafe`.' },
    {
      termino: 'invariante-de-seguridad',
      vinculo: 'presupone',
      explicacion: 'Es lo que tiene que mantener por dentro.',
    },
  ],
  citas: [
    { recurso: '10-2026-rustonomicon-print', lugar: '«Working with Unsafe»' },
    { recurso: '10-2026-unsafe-code-guidelines-print', lugar: '«Soundness (of code / of a library)»' },
  ],
});
