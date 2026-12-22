import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'puntero-colgante',
  nombre: 'puntero colgante',
  ingles: 'dangling pointer',
  variantes: ['punteros colgantes', 'dangling pointer', 'puntero huérfano'],
  necesidad:
    'Al liberar un bloque, los punteros que llevaban a él no cambian. Hace falta nombrar ese puntero que guarda una dirección con buen aspecto y ya no sirve.',
  definicion: 'Puntero que guarda la dirección de un [[objeto]] cuya vida ya ha terminado.',
  frontera:
    'Un puntero nulo no es colgante, porque se puede comparar y preguntar si es nulo. Uno sin inicializar tampoco lo es, ya que nunca llevó a ningún objeto. Y ningún programa de C puede preguntarle a un puntero si está colgando.',
  falsosAmigos: [
    {
      palabra: 'dangling else',
      idioma: 'en',
      aclaracion: 'Es otra cosa: la duda de a qué `if` pertenece un `else` cuando hay dos seguidos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Aparece al devolver la dirección de una variable local, al liberar un bloque que otro sigue señalando y al mover un bloque con `realloc`.',
      codigo: 'char *q = p;\nfree(p);\np = nullptr; /* q sigue guardando la dirección antigua */',
    },
    cpp: {
      como: 'También cuelgan las referencias, los `string_view`, los iteradores de un `vector` que ha crecido y las lambdas que capturan por referencia una variable que ya murió.',
    },
    java: { noExiste: 'Una referencia lleva a un objeto que existe o es `null`.' },
    python: {
      noExiste:
        'Un nombre lleva siempre a un objeto que existe. Una referencia débil cuyo objeto ha muerto responde `None`, así que se puede preguntar.',
    },
    rust: {
      como: 'Una referencia no puede quedar colgante en código seguro, porque no compila. Un puntero crudo sí puede, y solo es un error usarlo para leer o escribir.',
    },
    cuda: {
      como: 'Igual que en C++, tanto con direcciones del dispositivo como del anfitrión.',
    },
  },
  vecinos: [
    {
      termino: 'uso-tras-liberar',
      vinculo: 'se-distingue-de',
      explicacion:
        'El puntero colgante es el estado. El uso tras liberar es lo que pasa cuando alguien lo usa.',
    },
    {
      termino: 'vida-util',
      vinculo: 'presupone',
      explicacion:
        'Se vuelve colgante en el instante en que termina la vida del objeto, sin que nadie lo toque.',
    },
  ],
  citas: [
    { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 2' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Behavior considered undefined»' },
  ],
});
