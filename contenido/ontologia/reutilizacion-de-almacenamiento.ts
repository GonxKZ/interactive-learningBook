import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reutilizacion-de-almacenamiento',
  nombre: 'reutilización del almacenamiento',
  ingles: 'storage reuse',
  variantes: ['reutilizar el almacenamiento', 'reutilización de almacenamiento', 'storage reuse'],
  necesidad:
    'Los pools y los contenedores construyen objetos donde antes había otros. Hay que saber qué pasa con el que estaba y con los punteros que lo señalaban.',
  definicion:
    'Crear un [[objeto]] en un sitio que ocupaba otro. En ese momento termina la [[vida-util|vida]] del anterior, aunque nadie haya llamado a su [[destructor]].',
  frontera:
    'Si el nuevo es del mismo tipo y ocupa el mismo sitio, los punteros y nombres del viejo pasan a valer para él. No ocurre así si el viejo se creó `const` entero, ni si uno de los dos es la parte de otro objeto que viene de su clase base. Construir dentro de un array de `unsigned char` o de `std::byte` no acaba con el array, que solo presta el sitio.',
  falsosAmigos: [
    {
      palabra: 'assignment',
      idioma: 'en',
      aclaracion:
        'Al asignar, el objeto es el mismo y cambia de valor. Aquí uno termina y empieza otro distinto.',
    },
    {
      palabra: 'use after free',
      idioma: 'en',
      aclaracion: 'Es usar un sitio que ya no es del programa. Reutilizar es construir en uno que sí lo es.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe encima con otro tipo. En memoria de `malloc` está permitido y cambia su tipo efectivo.',
    },
    cpp: {
      como: 'Con un `new` de colocación o `std::construct_at` sobre la misma dirección.',
      codigo: 'p->~Particula();\nnew (p) Particula(3, 4);',
    },
    java: { noExiste: 'Lo hace el recolector por debajo, y ningún programa lo ve.' },
    python: {
      noExiste:
        'CPython reutiliza sitios sin parar. Desde el lenguaje solo se nota porque dos objetos que no coinciden en el tiempo pueden tener el mismo `id`.',
    },
    rust: {
      como: 'Asignar a una variable destruye el valor viejo y pone el nuevo en su sitio. `std::ptr::write` lo pone sin destruir nada.',
    },
    cuda: { como: 'Vale lo de C++.' },
  },
  vecinos: [
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion: 'Es una de las dos maneras de que termine sin destructor. La otra es liberar el sitio.',
    },
    {
      termino: 'new-de-colocacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la herramienta con la que se hace casi siempre.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.3, párr. 1, 5 y 8' }],
});
