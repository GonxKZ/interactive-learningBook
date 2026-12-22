import type { Lamina } from '#dominio/anatomia/lamina.ts';

const EJEMPLO = 'en el programa `misma-direccion` del capítulo';

const lamina: Lamina = {
  id: 'lam-la-misma-direccion-otro-objeto',
  titulo: 'La misma dirección con otro objeto dentro',
  pregunta: '¿Cómo puede acertar una comparación de direcciones y equivocarse de partícula?',
  omite: [
    'Las direcciones reales tienen doce cifras hexadecimales y cambian en cada ejecución. Aquí se escribe solo la distancia desde el principio del montón, `0x10`, que se repite.',
    'La cabecera del bloque y el resto de la memoria no hacen falta para este error y no están.',
    'El contador de la lámina es único para todas las partículas. Hay diseños con un contador en cada hueco, y se cuentan en el capítulo de las defensas.',
  ],
  fuentes: [
    { recurso: 'drepper-2007-memory', lugar: 'pág. 90' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
  ],
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: 'El hueco del montón',
      categoria: 'implementacion',
      queEs:
        '24 bytes de memoria en una dirección que no cambia. Primero son de una partícula y después de otra.',
      porQue:
        'El asignador reutiliza la memoria liberada, y con esa costumbre reutiliza también las direcciones.',
      sinElla:
        'Si cada partícula estrenara dirección, comparar direcciones sería suficiente. La memoria se gastaría sin parar.',
      cifras: [
        { nombre: 'Tamaño', valor: '24 bytes', categoria: 'observacion', matiz: EJEMPLO },
        {
          nombre: 'Dirección',
          valor: '`0x10` desde el principio del montón',
          categoria: 'observacion',
          matiz: EJEMPLO,
        },
      ],
    },
    {
      id: 'siete',
      padre: 'hueco',
      nombre: 'La partícula 7',
      categoria: 'ilustracion',
      queEs: 'La primera que ocupa el hueco. Masa 2, velocidad 3.',
      porQue: 'Es de quien se calculó la energía que está guardada.',
      sinElla: 'La caché no tendría nada guardado de antes y haría la cuenta.',
      cifras: [{ nombre: 'Energía', valor: '9 J', categoria: 'observacion', matiz: EJEMPLO }],
    },
    {
      id: 'generacion-siete',
      padre: 'siete',
      nombre: 'Su generación, 1',
      categoria: 'ilustracion',
      queEs: 'Un número que se le puso al nacer y que no ha tenido ninguna otra.',
      porQue: 'La dirección dice dónde está. Este número dice cuál es.',
    },
    {
      id: 'ocho',
      padre: 'hueco',
      nombre: 'La partícula 8',
      categoria: 'ilustracion',
      queEs: 'La que nace en el mismo hueco cuando la 7 ya se ha liberado. Masa 2, velocidad 10.',
      porQue:
        'Pide lo mismo que medía la 7, y glibc le entrega el último bloque que se liberó de ese tamaño.',
      cifras: [{ nombre: 'Energía', valor: '100 J', categoria: 'observacion', matiz: EJEMPLO }],
    },
    {
      id: 'generacion-ocho',
      padre: 'ocho',
      nombre: 'Su generación, 2',
      categoria: 'ilustracion',
      queEs: 'El número siguiente del contador.',
      porQue:
        'Está escrito en el mismo sitio en el que la 7 tenía un 1, así que al mirar ahí se nota el cambio.',
      sinElla: 'Nada en la memoria distinguiría a la 8 de la 7 para quien solo tiene la dirección.',
    },
    {
      id: 'contador',
      padre: null,
      nombre: 'El contador de nacimientos',
      ingles: 'generation counter',
      categoria: 'ilustracion',
      queEs: 'Una variable global que aumenta en uno cada vez que nace una partícula. Nunca baja.',
      porQue: 'Hace falta un número que no se repita, y las direcciones se repiten.',
      sinElla: 'No habría forma de dar a cada partícula un número distinto.',
      cifras: [
        {
          nombre: 'Se agota tras',
          valor: '4 294 967 296 nacimientos',
          categoria: 'norma',
          matiz: 'con un `unsigned` de 32 bits',
        },
      ],
    },
    {
      id: 'cache',
      padre: null,
      nombre: 'Lo que recuerda `energia`',
      categoria: 'ilustracion',
      queEs: 'Tres variables globales con la última pregunta y la última respuesta.',
      porQue: 'Si le vuelven a preguntar por la misma partícula, contesta sin repetir la cuenta.',
    },
    {
      id: 'ultima',
      padre: 'cache',
      nombre: '`ultima`, la dirección guardada',
      categoria: 'norma',
      queEs: 'La dirección de la partícula por la que se preguntó la última vez.',
      porQue: 'Es la forma más barata de recordar de quién era la respuesta.',
      sinElla: 'Habría que hacer la cuenta en cada llamada.',
      detalle: [
        'En cuanto se libera la 7 es un puntero colgante. En C, hasta compararlo es comportamiento indefinido.',
      ],
      termino: 'puntero-colgante',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
    },
    {
      id: 'calculada',
      padre: 'cache',
      nombre: '`calculada`, la respuesta guardada',
      categoria: 'ilustracion',
      queEs: 'Los 9 julios de la partícula 7.',
      porQue: 'Es la cuenta que se quiere ahorrar.',
    },
    {
      id: 'generacion-vista',
      padre: 'cache',
      nombre: '`generacion_vista`',
      categoria: 'ilustracion',
      queEs: 'La generación que tenía la partícula cuando se guardó la respuesta. Vale 1.',
      porQue: 'Es la segunda mitad de la pregunta: esa dirección, pero cuando era de aquella partícula.',
      sinElla: 'Solo quedaría comparar direcciones, y volverían los 9 julios.',
    },
    {
      id: 'p',
      padre: null,
      nombre: '`p`, el puntero que llega',
      categoria: 'norma',
      queEs: 'La dirección de la partícula por la que se pregunta ahora, la 8.',
      porQue: 'Este puntero es bueno. Lleva a un objeto que existe.',
    },
    {
      id: 'mira-direccion',
      padre: null,
      nombre: '¿Es la misma dirección?',
      categoria: 'ilustracion',
      queEs: 'La comparación `p == ultima`. Sale que sí, y es verdad.',
      porQue: 'Contesta a dónde está la partícula. Se usaba como si contestara a cuál es.',
    },
    {
      id: 'mira-generacion',
      padre: null,
      nombre: '¿Es la misma generación?',
      categoria: 'ilustracion',
      queEs: 'La comparación `p->generacion == generacion_vista`. Un 2 contra un 1, así que no.',
      porQue: 'Contesta a lo que se quería saber.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'siete',
      hacia: 'ocho',
      explicacion: 'Entre las dos hay un `free` y un `malloc`. Nunca están a la vez.',
    },
    {
      tipo: 'apunta',
      desde: 'p',
      hacia: 'ocho',
      explicacion: 'Por la dirección se llega a la partícula que hay ahora.',
    },
    {
      tipo: 'apunta',
      desde: 'ultima',
      hacia: 'hueco',
      explicacion: 'Guarda la dirección del hueco. La partícula que había cuando se guardó ya no está.',
    },
    {
      tipo: 'copia',
      desde: 'calculada',
      hacia: 'siete',
      explicacion: 'Es la energía de la 7, guardada aparte.',
    },
    { tipo: 'alimenta', desde: 'contador', hacia: 'generacion-siete', explicacion: 'Le da el 1 al nacer.' },
    { tipo: 'alimenta', desde: 'contador', hacia: 'generacion-ocho', explicacion: 'Le da el 2 al nacer.' },
    {
      tipo: 'copia',
      desde: 'generacion-vista',
      hacia: 'generacion-siete',
      explicacion: 'Se apunta al mismo tiempo que la respuesta.',
    },
    {
      tipo: 'necesita',
      desde: 'mira-direccion',
      hacia: 'ultima',
      explicacion: 'Es uno de los dos lados de la comparación.',
    },
    { tipo: 'alimenta', desde: 'p', hacia: 'mira-direccion', explicacion: 'Es el otro lado.' },
    {
      tipo: 'necesita',
      desde: 'mira-generacion',
      hacia: 'generacion-ocho',
      explicacion: 'Se lee a través de `p`, en la partícula que hay ahora.',
    },
    {
      tipo: 'necesita',
      desde: 'mira-generacion',
      hacia: 'generacion-vista',
      explicacion: 'Se compara con la que había cuando se guardó la respuesta.',
    },
    {
      tipo: 'protege',
      desde: 'mira-generacion',
      hacia: 'calculada',
      explicacion: 'No deja usar la respuesta guardada si es de otra partícula.',
    },
  ],
  recorridos: [
    {
      id: 'sin-generacion',
      titulo: 'Solo con la dirección',
      pasos: [
        { pieza: 'siete', texto: 'Se pregunta por la 7 y se calculan 9 julios.' },
        { pieza: 'ultima', texto: 'Se guarda su dirección, `0x10`, junto a la respuesta.' },
        { pieza: 'hueco', texto: 'La 7 se libera. El hueco queda libre y `ultima` no cambia.' },
        { pieza: 'ocho', texto: 'Nace la 8 y recibe el mismo hueco.' },
        { pieza: 'mira-direccion', texto: '`0x10` contra `0x10`. Son iguales.' },
        { pieza: 'calculada', texto: 'Se contesta con los 9 julios de la 7. La 8 tiene 100.' },
      ],
    },
    {
      id: 'con-generacion',
      titulo: 'Con la generación',
      pasos: [
        { pieza: 'contador', texto: 'Cada partícula recibe al nacer un número nuevo.' },
        { pieza: 'generacion-siete', texto: 'La 7 lleva un 1, y la caché lo apunta con la respuesta.' },
        { pieza: 'generacion-ocho', texto: 'La 8 nace en el mismo hueco y lleva un 2.' },
        { pieza: 'mira-direccion', texto: 'Las direcciones siguen siendo iguales.' },
        { pieza: 'mira-generacion', texto: 'Las generaciones no. Es otra partícula.' },
        { pieza: 'ocho', texto: 'Se hace la cuenta con la 8 y salen 100 julios.' },
      ],
    },
  ],
};

export default lamina;
