import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-arbol-de-decision',
  titulo: 'Ordenar tres, pregunta a pregunta',
  pregunta: '¿Se puede ordenar cualquier trío con dos preguntas?',
  omite: [
    'Es el árbol de la ordenación por inserción. Otro algoritmo pregunta en otro orden y tiene otro árbol, con las mismas seis hojas o más.',
    'No aparecen los intercambios. Aquí solo se cuentan preguntas.',
    'Se supone que los tres son distintos.',
  ],
  fuentes: [
    {
      recurso: 'dpv-2006-ch02',
      lugar: 'p. 63',
    },
  ],
  piezas: [
    {
      id: 'primera',
      padre: null,
      nombre: '¿a < b?',
      categoria: 'ilustracion',
      queEs: 'La primera pregunta, que es siempre la misma.',
      porQue: 'Todavía no se sabe nada, y los tres pueden estar de seis maneras.',
      cita: {
        recurso: 'dpv-2006-ch02',
        lugar: 'p. 63',
      },
    },
    {
      id: 'si',
      padre: null,
      nombre: '¿b < c?',
      categoria: 'ilustracion',
      queEs: 'Lo que se pregunta si `a` va antes que `b`.',
      porQue: 'Quedan tres órdenes posibles. Si `c` es el mayor, se ha acabado.',
    },
    {
      id: 'no',
      padre: null,
      nombre: '¿a < c?',
      categoria: 'ilustracion',
      queEs: 'Lo que se pregunta si `b` va antes que `a`.',
      porQue: 'Quedan otros tres. El mayor de los dos que se conocen es `a`, y con ese se compara `c`.',
    },
    {
      id: 'si-no',
      padre: null,
      nombre: '¿a < c?, la tercera',
      categoria: 'ilustracion',
      queEs: 'Hace falta si `a` y `c` van los dos antes que `b`.',
      porQue: 'Se sabe quién es el último, y falta saber quién es el primero.',
    },
    {
      id: 'no-no',
      padre: null,
      nombre: '¿b < c?, la tercera',
      categoria: 'ilustracion',
      queEs: 'Hace falta si `b` y `c` van los dos antes que `a`.',
      porQue: 'Pasa lo mismo que al otro lado.',
    },
    {
      id: 'abc',
      padre: null,
      nombre: 'a, b, c',
      categoria: 'ilustracion',
      queEs: 'Una hoja. Se llega con dos preguntas.',
      porQue: 'Si `a` va antes que `b` y `b` antes que `c`, no hay que preguntar por `a` y `c`.',
    },
    {
      id: 'acb',
      padre: null,
      nombre: 'a, c, b',
      categoria: 'ilustracion',
      queEs: 'Una hoja a tres preguntas.',
      porQue: 'Es el orden de 47, 61 y 52.',
    },
    {
      id: 'cab',
      padre: null,
      nombre: 'c, a, b',
      categoria: 'ilustracion',
      queEs: 'Una hoja a tres preguntas.',
      porQue: '`c` va antes que los otros dos.',
    },
    {
      id: 'bac',
      padre: null,
      nombre: 'b, a, c',
      categoria: 'ilustracion',
      queEs: 'Una hoja a dos preguntas.',
      porQue: 'Es el orden de 52, 47 y 61.',
    },
    {
      id: 'bca',
      padre: null,
      nombre: 'b, c, a',
      categoria: 'ilustracion',
      queEs: 'Una hoja a tres preguntas.',
      porQue: '`c` queda en medio.',
    },
    {
      id: 'cba',
      padre: null,
      nombre: 'c, b, a',
      categoria: 'ilustracion',
      queEs: 'Una hoja a tres preguntas.',
      porQue: 'Estaban al revés.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'si',
      explicacion: 'Si la respuesta es que sí.',
    },
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'no',
      explicacion: 'Si es que no.',
    },
    {
      tipo: 'precede',
      desde: 'si',
      hacia: 'abc',
      explicacion: 'Sí. Los tres están en su sitio.',
    },
    {
      tipo: 'precede',
      desde: 'si',
      hacia: 'si-no',
      explicacion: 'No. El último es `b`.',
    },
    {
      tipo: 'precede',
      desde: 'no',
      hacia: 'bac',
      explicacion: 'Sí. El último es `c`.',
    },
    {
      tipo: 'precede',
      desde: 'no',
      hacia: 'no-no',
      explicacion: 'No. El último es `a`.',
    },
    {
      tipo: 'precede',
      desde: 'si-no',
      hacia: 'acb',
      explicacion: 'Sí.',
    },
    {
      tipo: 'precede',
      desde: 'si-no',
      hacia: 'cab',
      explicacion: 'No.',
    },
    {
      tipo: 'precede',
      desde: 'no-no',
      hacia: 'bca',
      explicacion: 'Sí.',
    },
    {
      tipo: 'precede',
      desde: 'no-no',
      hacia: 'cba',
      explicacion: 'No.',
    },
  ],
  recorridos: [
    {
      id: 'tres-preguntas',
      titulo: '47, 61 y 52',
      pasos: [
        {
          pieza: 'primera',
          texto: '47 es menor que 61. Se va por el sí.',
        },
        {
          pieza: 'si',
          texto: '61 no es menor que 52. El último es `b`.',
        },
        {
          pieza: 'si-no',
          texto: '47 es menor que 52.',
        },
        {
          pieza: 'acb',
          texto: '47, 52 y 61, con tres preguntas.',
        },
      ],
    },
    {
      id: 'dos-preguntas',
      titulo: '52, 47 y 61',
      pasos: [
        {
          pieza: 'primera',
          texto: '52 no es menor que 47. Se va por el no.',
        },
        {
          pieza: 'no',
          texto: '52 es menor que 61, así que `c` es el último.',
        },
        {
          pieza: 'bac',
          texto: '47, 52 y 61, con dos preguntas.',
        },
      ],
    },
  ],
};

export default lamina;
