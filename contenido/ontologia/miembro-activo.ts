import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'miembro-activo',
  nombre: 'miembro activo',
  ingles: 'active member',
  variantes: ['miembros activos', 'active member of a union'],
  necesidad:
    'En una unión hay varios nombres para los mismos bytes. Para saber cuál se puede leer hay que decir cuál de ellos tiene ahora un objeto.',
  definicion:
    'En una `union` de C++, el miembro cuya [[vida-util|vida]] ha empezado y no ha terminado. Como mucho hay uno en cada momento.',
  frontera:
    'La unión no lo apunta en ninguna parte, y el programa tiene que recordarlo. Se puede leer el principio de otro miembro si los dos son `struct` que empiezan igual. En C se puede leer por cualquiera, y lo que sale son los mismos bytes con otro tipo.',
  falsosAmigos: [
    {
      palabra: 'union',
      idioma: 'en',
      aclaracion:
        'En una consulta de bases de datos o en teoría de conjuntos junta los elementos de dos grupos. La de C y C++ da varios nombres a un mismo sitio.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se habla del último miembro escrito, y leer otro está permitido.' },
    cpp: {
      como: 'Se cambia asignando si es un número, y destruyendo y construyendo si tiene constructor.',
      codigo: 'std::destroy_at(&u.texto);\nstd::construct_at(&u.numero, 8);',
    },
    java: {
      noExiste:
        'No hay uniones. Para una de varias cosas se usa una interfaz `sealed` con un `record` por caso.',
    },
    python: {
      noExiste: 'Una variable puede señalar a un objeto de cualquier tipo, y el objeto sabe cuál es el suyo.',
    },
    rust: {
      como: 'Existe `union`, y leer un campo exige `unsafe`. Lo corriente es un `enum`, que guarda él mismo cuál es el caso.',
    },
    cuda: { como: 'Vale lo de C++.' },
  },
  vecinos: [
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion: 'Estar activo es estar vivo.',
    },
    {
      termino: 'reutilizacion-de-almacenamiento',
      vinculo: 'se-implementa-con',
      explicacion: 'Al activar otro miembro se usa el mismo sitio y acaba la vida del anterior.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.5.1, párr. 2 y 5' }],
});
