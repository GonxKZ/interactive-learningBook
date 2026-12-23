import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-estructural',
  nombre: 'tipo estructural',
  ingles: 'structural type',
  variantes: ['tipos estructurales', 'structural type'],
  necesidad:
    'Si un valor puede ser argumento de plantilla, el compilador tiene que saber cuándo dos valores son el mismo, porque de eso depende que los dos tipos lo sean.',
  definicion:
    'Un tipo cuyos valores pueden ser argumentos de plantilla. Lo son los números, los punteros, los `enum`, las referencias y las clases literales que tienen todos sus miembros y sus bases públicos, sin `mutable` y también estructurales.',
  frontera: 'Una clase con un dato privado no lo es, aunque se pueda construir y comparar al compilar.',
  falsosAmigos: [
    {
      palabra: 'tipado estructural',
      idioma: 'es',
      aclaracion:
        'Es otra cosa. En un lenguaje con tipado estructural, dos tipos son compatibles si tienen los mismos miembros, se llamen como se llamen.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'tipo', vinculo: 'es-un', explicacion: 'Uno con sus partes a la vista.' },
    {
      termino: 'tipo-literal',
      vinculo: 'presupone',
      explicacion: 'Una clase tiene que ser literal, y además tenerlo todo público.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.2, párr. 7' },
    { recurso: '08-paper-2018-sutter-p0732r2-class-nttp', lugar: '§4, pág. 3' },
  ],
});
