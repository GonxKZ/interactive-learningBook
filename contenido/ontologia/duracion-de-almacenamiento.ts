import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'duracion-de-almacenamiento',
  nombre: 'duración de almacenamiento',
  ingles: 'storage duration',
  variantes: ['storage duration'],
  necesidad:
    'Las variables de una función desaparecen al volver de ella, las globales duran todo el programa y lo que se pide con `malloc` dura hasta que alguien lo devuelve. Hace falta una palabra para esa diferencia, que no depende del nombre sino de cómo se creó el objeto.',
  definicion:
    'Categoría que decide cuánto puede durar el almacenamiento de un [[objeto]], según la forma en que se creó. C y C++ tienen cuatro: estática, de hilo, automática y asignada, que en C++ se llama dinámica.',
  frontera:
    'La duración habla del sitio, no de quien lo ocupa. En C decide la [[vida-util|vida útil]] del objeto; en C++ solo le pone un marco, porque el sitio puede existir antes de que el objeto empiece a vivir y seguir ahí cuando ya ha muerto: mientras corre su constructor no vive todavía, y deja de vivir en cuanto empieza su destructor.',
  falsosAmigos: [
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'La palabra clave `static` de C no siempre pide duración estática. Dentro de una función, sí. Fuera de cualquier función, la variable ya la tenía, y lo que cambia es su enlace: deja de verse desde otros archivos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Cuatro: estática (todo el programa), de hilo (lo que dura su hilo), automática (lo que dura la ejecución de su bloque) y asignada (de `malloc` a `free`).',
      codigo:
        'static int veces;              /* estática */\nthread_local int propio;        /* de hilo */\nvoid f(void) {\n    int n = 0;                  /* automática */\n    int *p = malloc(sizeof *p); /* *p: asignada */\n    free(p);\n}',
    },
    cpp: {
      como: 'Las mismas cuatro, con la última llamada dinámica: la de los objetos creados con `new`. La norma la define como la vida mínima que puede tener el almacenamiento que contiene al objeto.',
    },
    java: {
      noExiste:
        'Java no clasifica así la memoria ni deja elegir. Un objeto se crea con `new`, y el recolector puede reclamar su almacenamiento cuando ningún hilo puede llegar ya a él.',
    },
    python: {
      noExiste:
        'Python tampoco la tiene. Los objetos nunca se destruyen de forma explícita: cuando ya no se puede llegar a ellos, el intérprete puede reclamarlos, y CPython lo hace casi siempre en el acto porque cuenta referencias.',
    },
    rust: {
      como: 'No usa el término, pero distingue casos parecidos: un `static` dura todo el programa, una variable local hasta el final de su bloque y lo que guarda un `Box` hasta que se destruye el `Box`.',
    },
    cuda: {
      como: 'Las de C++, más las que imponen los calificadores de memoria: una variable `__shared__` dura lo que su bloque de hilos y una `__device__`, lo que el programa o el contexto de CUDA.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'Es una propiedad de cada objeto, y la decide la forma en que se crea.',
    },
    {
      termino: 'vida-util',
      vinculo: 'se-distingue-de',
      explicacion:
        'La duración es una clase de almacenamiento; la vida útil, el intervalo concreto de un objeto concreto. Todas las variables automáticas tienen la misma duración, pero cada una vive solo mientras se ejecuta su bloque, y una función recursiva crea una nueva en cada llamada.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.5.1, párr. 1' },
  ],
});
