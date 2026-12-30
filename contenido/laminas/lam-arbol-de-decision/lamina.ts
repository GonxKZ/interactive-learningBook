import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-arbol-de-decision',
  titulo: 'Ordenar tres, pregunta a pregunta',
  pregunta: '¿Se puede ordenar cualquier trío con dos preguntas?',
  omite: [
    'Es el árbol de la ordenación por inserción. Otro algoritmo pregunta en otro orden y tiene otro árbol, con las mismas seis hojas o más.',
    'Los cambios de sitio se ven, pero aquí solo se cuentan las preguntas.',
  ],
  fuentes: [
    { recurso: 'dpv-2006-ch02', lugar: 'p. 63' },
    { recurso: 'mehlhorn-sanders-2007-toolbox', lugar: 'pp. 107 y 108' },
    { recurso: '08-spec-2026-eel-alg-sorting', lugar: '§26.8.1, párr. 3 y 4' },
  ],
  piezas: [
    {
      id: 'primera',
      padre: null,
      nombre: 'La primera pregunta',
      categoria: 'ilustracion',
      queEs: 'Si `a` es menor que `b`. Es siempre la misma.',
      porQue: 'Todavía no se sabe nada, y los tres pueden venir de seis maneras.',
      cita: { recurso: 'dpv-2006-ch02', lugar: 'p. 63' },
    },
    {
      id: 'si',
      padre: null,
      nombre: 'La segunda, tras un sí',
      categoria: 'ilustracion',
      queEs: 'Si `b` es menor que `c`.',
      porQue: '`b` es el mayor de los dos que ya están en orden. Si `c` lo es más, se ha acabado.',
    },
    {
      id: 'no',
      padre: null,
      nombre: 'La segunda, tras un no',
      categoria: 'ilustracion',
      queEs: 'Si `a` es menor que `c`.',
      porQue: 'Los dos primeros se han cambiado de sitio, y ahora el mayor de ellos es `a`.',
    },
    {
      id: 'si-no',
      padre: null,
      nombre: 'La tercera, tras sí y no',
      categoria: 'ilustracion',
      queEs: 'Si `a` es menor que `c`. Se pregunta cuando los dos van antes que `b`.',
      porQue: 'Se sabe quién es el último, y falta saber quién es el primero.',
    },
    {
      id: 'no-no',
      padre: null,
      nombre: 'La tercera, tras dos noes',
      categoria: 'ilustracion',
      queEs: 'Si `b` es menor que `c`. Se pregunta cuando los dos van antes que `a`.',
      porQue: 'Ya se sabe que el último es `a`.',
    },
    {
      id: 'abc',
      padre: null,
      nombre: 'La hoja a, b, c',
      categoria: 'ilustracion',
      queEs: 'Donde acaban los que ya venían en orden. Se llega con dos preguntas.',
      porQue: 'Si `a` va antes que `b` y `b` antes que `c`, no hay que preguntar por `a` y `c`.',
    },
    {
      id: 'acb',
      padre: null,
      nombre: 'La hoja a, c, b',
      categoria: 'ilustracion',
      queEs: 'Donde acaban 47, 61 y 52. Se llega con tres preguntas.',
      porQue: '`c` ha pasado delante de `b`.',
    },
    {
      id: 'cab',
      padre: null,
      nombre: 'La hoja c, a, b',
      categoria: 'ilustracion',
      queEs: 'Donde acaban 52, 61 y 47. Se llega con tres preguntas.',
      porQue: '`c` ha pasado delante de los otros dos.',
    },
    {
      id: 'bac',
      padre: null,
      nombre: 'La hoja b, a, c',
      categoria: 'ilustracion',
      queEs: 'Donde acaban 52, 47 y 61. Se llega con dos preguntas.',
      porQue: 'Se han cambiado los dos primeros y `c` ya estaba en su sitio.',
    },
    {
      id: 'bca',
      padre: null,
      nombre: 'La hoja b, c, a',
      categoria: 'ilustracion',
      queEs: 'Donde acaban 61, 47 y 52. Se llega con tres preguntas.',
      porQue: '`a` ha ido hacia atrás hasta el final.',
    },
    {
      id: 'cba',
      padre: null,
      nombre: 'La hoja c, b, a',
      categoria: 'ilustracion',
      queEs: 'Donde acaban los que venían del revés. Se llega con tres preguntas.',
      porQue: 'Se han comparado y cambiado las tres parejas.',
    },
  ],
  relaciones: [
    { tipo: 'precede', desde: 'primera', hacia: 'si', explicacion: 'Si la respuesta es que sí.' },
    { tipo: 'precede', desde: 'primera', hacia: 'no', explicacion: 'Si es que no.' },
    { tipo: 'precede', desde: 'si', hacia: 'abc', explicacion: 'Sí. Los tres están en su sitio.' },
    { tipo: 'precede', desde: 'si', hacia: 'si-no', explicacion: 'No. El último es `b`.' },
    { tipo: 'precede', desde: 'no', hacia: 'bac', explicacion: 'Sí. El último es `c`.' },
    { tipo: 'precede', desde: 'no', hacia: 'no-no', explicacion: 'No. El último es `a`.' },
    { tipo: 'precede', desde: 'si-no', hacia: 'acb', explicacion: 'Sí.' },
    { tipo: 'precede', desde: 'si-no', hacia: 'cab', explicacion: 'No.' },
    { tipo: 'precede', desde: 'no-no', hacia: 'bca', explicacion: 'Sí.' },
    { tipo: 'precede', desde: 'no-no', hacia: 'cba', explicacion: 'No.' },
  ],
  recorridos: [
    {
      id: 'tres-preguntas',
      titulo: 'Ordenar 47, 61 y 52',
      pasos: [
        { pieza: 'primera', texto: '47 es menor que 61. Se va por el sí, y los dos se quedan donde están.' },
        { pieza: 'si', texto: '61 no es menor que 52. Se va por el no, y se cambian de sitio.' },
        {
          pieza: 'si-no',
          texto: 'El 61 ya está el último. Ahora se comparan los dos primeros, y 47 es menor que 52.',
        },
        { pieza: 'acb', texto: '47, 52 y 61, con tres preguntas y un cambio.' },
      ],
    },
    {
      id: 'dos-preguntas',
      titulo: 'Acabar en dos preguntas',
      pasos: [
        { pieza: 'primera', texto: '52 no es menor que 47. Se va por el no, y se cambian de sitio.' },
        { pieza: 'no', texto: 'El mayor de los dos es el 52, y es menor que 61. No hay nada más que mover.' },
        { pieza: 'bac', texto: '47, 52 y 61. Han bastado dos preguntas, y eso no se sabía al empezar.' },
      ],
    },
    {
      id: 'ya-en-orden',
      titulo: 'Tres que ya venían en orden',
      pasos: [
        { pieza: 'primera', texto: '47 es menor que 52.' },
        { pieza: 'si', texto: '52 es menor que 61.' },
        {
          pieza: 'abc',
          texto: 'No se ha movido ninguno. 47 y 61 no se han comparado, porque el 52 está entre los dos.',
        },
      ],
    },
    {
      id: 'al-reves',
      titulo: 'Tres del revés',
      pasos: [
        { pieza: 'primera', texto: '61 no es menor que 52. Se cambian.' },
        { pieza: 'no', texto: '61 tampoco es menor que 47. Se cambian, y el 61 ya está el último.' },
        { pieza: 'no-no', texto: 'Quedan los dos primeros, y 52 no es menor que 47.' },
        { pieza: 'cba', texto: 'Se han comparado las tres parejas, y las tres venían del revés.' },
      ],
    },
    {
      id: 'el-ultimo-el-primero',
      titulo: 'Traer el último al principio',
      pasos: [
        { pieza: 'primera', texto: '52 es menor que 61. De momento están bien.' },
        { pieza: 'si', texto: '61 no es menor que 47, y el 47 pasa delante de él.' },
        { pieza: 'si-no', texto: '52 tampoco es menor que 47, y el 47 pasa delante también.' },
        { pieza: 'cab', texto: 'El último ha adelantado a los otros dos, de uno en uno.' },
      ],
    },
    {
      id: 'el-primero-el-ultimo',
      titulo: 'Llevar el primero al final',
      pasos: [
        { pieza: 'primera', texto: '61 no es menor que 47, y pasa detrás de él.' },
        { pieza: 'no', texto: '61 tampoco es menor que 52. Pasa detrás, y ya está el último.' },
        { pieza: 'no-no', texto: '47 y 52 no se habían comparado. 47 es menor, y se quedan como están.' },
        { pieza: 'bca', texto: '47, 52 y 61, con dos cambios.' },
      ],
    },
    {
      id: 'dos-iguales',
      titulo: 'Dos que empatan',
      pasos: [
        { pieza: 'primera', texto: '47 no es menor que 47. Los empates se van por el no.' },
        { pieza: 'no', texto: 'Se han cambiado de sitio y eran iguales. 47 es menor que 61.' },
        {
          pieza: 'bac',
          texto: '47, 47 y 61 están en orden. Pero `b`, que venía detrás de `a`, ha quedado delante.',
        },
      ],
    },
    {
      id: 'quedarse-en-dos',
      titulo: 'Quitar las terceras preguntas',
      pasos: [
        {
          pieza: 'acb',
          texto:
            'Donde había una tercera pregunta hay que poner una hoja, y solo cabe una. Las otras dos se quedan fuera del árbol.',
        },
        { pieza: 'si', texto: 'Llegan 47, 61 y 52. La primera pregunta dice que sí y la segunda, que no.' },
        { pieza: 'acb', texto: 'Se acaba en a, c, b. Sale 47, 52 y 61, y está bien.' },
        {
          pieza: 'acb',
          texto:
            'Llegan 52, 61 y 47. También contestan sí y no, acaban en la misma hoja y se les hace el mismo cambio. Sale 52, 47 y 61, y está mal.',
        },
      ],
    },
    {
      id: 'una-que-se-contradice',
      titulo: 'Comparar horas en un reloj',
      pasos: [
        {
          pieza: 'primera',
          texto:
            'De dos horas va antes la que tiene a la otra a menos de medio reloj. De las 10 a las 2 hay cuatro horas, así que las 10 van antes.',
        },
        { pieza: 'si', texto: 'De las 2 a las 6 hay otras cuatro. Las 2 van antes.' },
        {
          pieza: 'abc',
          texto:
            'Sale 10, 2 y 6. Nadie ha preguntado por las 10 y las 6. De las 6 a las 10 hay cuatro horas, y las 6 tendrían que ir antes.',
        },
        {
          pieza: 'abc',
          texto:
            'Las mismas tres horas, si llegan como 2, 6 y 10, se quedan como 2, 6 y 10. El resultado depende de cómo vinieran.',
        },
      ],
    },
  ],
};

export default lamina;
