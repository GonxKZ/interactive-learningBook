import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero',
  nombre: 'puntero',
  ingles: 'pointer',
  variantes: ['pointer', 'punteros'],
  necesidad:
    'Una función tiene que cambiar un dato que no es suyo, o una lista tiene que saber dónde está su siguiente elemento. En los dos casos hay que guardar dónde está algo y poder ir allí después.',
  definicion:
    'Un [[valor]] que dice dónde está un [[objeto]] o una función. Su [[tipo]] dice además qué hay allí, menos en un `void *`, que solo guarda el sitio. Se puede copiar, guardar y comparar, y si se sabe qué hay allí, seguir.',
  frontera:
    'No basta con que contenga una dirección. Un puntero puede ser nulo, apuntar justo detrás del final de un array, donde no se puede leer, o haberse quedado apuntando a un objeto que ya no existe. En los tres casos seguirlo deja el comportamiento sin definir.',
  falsosAmigos: [
    {
      palabra: 'smart pointer',
      idioma: 'en',
      aclaracion:
        'En C++ y en Rust, un objeto que envuelve un puntero y decide cuándo se libera lo apuntado. Se usa como un puntero, pero es otro tipo.',
    },
  ],
  lenguajes: {
    c: {
      como: '`T *` es el tipo de los punteros a `T`. `&x` da uno, `*p` lo sigue, y sumarle 1 lo lleva al elemento siguiente: avanza tantos bytes como ocupe uno.',
      codigo:
        'int v[3] = {10, 20, 30};\nint *p = v;\np++;          /* avanza sizeof(int) bytes */\n*p = 21;      /* cambia v[1] */',
    },
    cpp: {
      como: 'Los de C. La norma dice que todo puntero es una de cuatro cosas: a un objeto o función, justo detrás del final de un objeto, nulo o inválido.',
    },
    java: {
      noExiste:
        'No hay punteros con los que calcular. La norma dice que las referencias lo son («pointers to these objects»), pero solo se pueden copiar, comparar y seguir.',
    },
    python: {
      noExiste:
        'El lenguaje no los tiene. Cada nombre se refiere a un objeto, y `id()` solo sirve para distinguir unos de otros.',
    },
    rust: {
      como: 'Hay referencias (`&T`, `&mut T`), que el compilador vigila, y punteros crudos (`*const T`, `*mut T`), que solo se pueden seguir dentro de `unsafe`.',
    },
    cuda: {
      como: 'Los de C++. Un puntero a memoria de la GPU y otro a la del procesador tienen el mismo tipo, así que hay que saber cuál es cuál.',
    },
  },
  vecinos: [
    {
      termino: 'direccion',
      vinculo: 'presupone',
      explicacion: 'Es lo que guarda: el número con el que se llega a un byte.',
    },
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Un puntero sirve mientras exista el objeto al que apunta.',
    },
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion:
        'Si el suyo dice qué hay allí, dice también cuántos bytes hay que leer al seguirlo, y cómo.',
    },
    {
      termino: 'referencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'En C++, un puntero puede ser nulo y apuntar después a otra cosa. Una referencia se refiere siempre a lo mismo desde que se declara.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.5, párr. 25, y §6.3.2.3' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.4, párr. 3' },
    { recurso: '09-2026-jls27', lugar: '§4.3.1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Pointer types»' },
  ],
});
