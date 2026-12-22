import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const HANSON = '04-paper-1988-hanson-arena-1990';

const texto = `p = arena[t]->avail;
if ((arena[t]->avail += k) > arena[t]->limit)
        p = allocate(k, &arena[t]);
`;

const diseccion: Diseccion = {
  id: 'dis-peticion-de-hanson',
  titulo: 'Pedir memoria en tres líneas',
  pregunta: '¿Qué hace cada parte de la petición de Hanson, y cuál se ejecuta casi nunca?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Quédate con la dirección que hay en avail. Avanza avail ka bytes y, si se ha pasado de limit, olvida lo anterior y que allocate se ocupe.',
  tramos: {
    apuntar: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 21 }],
    'apuntar/p': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    'apuntar/avail': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 20 }],
    avanzar: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 46 }],
    'avanzar/suma': [{ linea: 2, columna: 6, lineaFinal: 2, columnaFinal: 26 }],
    'avanzar/suma/k': [{ linea: 2, columna: 25, lineaFinal: 2, columnaFinal: 26 }],
    'avanzar/mayor': [{ linea: 2, columna: 28, lineaFinal: 2, columnaFinal: 29 }],
    'avanzar/limit': [{ linea: 2, columna: 30, lineaFinal: 2, columnaFinal: 45 }],
    'sin-sitio': [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 36 }],
    'sin-sitio/allocate': [{ linea: 3, columna: 13, lineaFinal: 3, columnaFinal: 21 }],
    'sin-sitio/direccion': [{ linea: 3, columna: 25, lineaFinal: 3, columnaFinal: 34 }],
  },
  piezas: [
    {
      id: 'apuntar',
      padre: null,
      nombre: 'La respuesta',
      categoria: 'implementacion',
      queEs: 'Guarda en `p` la primera dirección que nadie ha usado.',
      porQue:
        'Va antes que la suma porque el objeto empieza donde está el puntero ahora, y no donde estará después.',
    },
    {
      id: 'apuntar/p',
      padre: 'apuntar',
      nombre: '`p`',
      categoria: 'implementacion',
      queEs: 'La dirección que se lleva quien ha pedido la memoria.',
      porQue: 'Es lo único que recibe. En ningún sitio queda escrito cuánto medía lo que pidió.',
    },
    {
      id: 'apuntar/avail',
      padre: 'apuntar',
      nombre: '`arena[t]->avail`',
      categoria: 'implementacion',
      queEs: 'El primer byte libre de la arena en la que se está sirviendo.',
      porQue:
        'Todo lo de antes está entregado y todo lo de después, hasta `limit`, está libre. Con un puntero basta para saberlo.',
      sinElla: 'Habría que buscar un hueco en cada petición, que es lo que hacen los asignadores generales.',
      detalle: [
        '`arena` es un array con un puntero por cada grupo de vida, y `t` elige el grupo. En `lcc` había dos, uno para lo que dura toda la compilación y otro para lo que dura una función.',
        'Como `t` suele ser una constante, el compilador convierte `arena[t]` en una dirección fija y no hay que calcular nada.',
      ],
      cita: { recurso: HANSON, lugar: 'pp. 2 y 4' },
    },
    {
      id: 'avanzar',
      padre: null,
      nombre: 'El avance y la comprobación',
      categoria: 'implementacion',
      queEs: 'Mueve `avail` y mira en la misma línea si se ha salido.',
      porQue:
        'En C una suma con `+=` también es un valor, así que se puede comparar sin volver a leer la memoria.',
    },
    {
      id: 'avanzar/suma',
      padre: 'avanzar',
      nombre: '`avail += k`',
      categoria: 'implementacion',
      queEs: 'Adelanta el puntero `k` bytes. Desde aquí, esos bytes tienen dueño.',
      porQue: 'Es todo lo que hace falta apuntar para que la siguiente petición no dé los mismos.',
      detalle: [
        'Con la norma de C de hoy, esta línea tiene un defecto. Si `k` no cabe, `avail` pasa más allá del final de su trozo, y calcular ese puntero ya es comportamiento indefinido. Se evita comparando `k` con lo que queda.',
      ],
      cita: { recurso: HANSON, lugar: 'p. 2' },
    },
    {
      id: 'avanzar/suma/k',
      padre: 'avanzar/suma',
      nombre: '`k`',
      categoria: 'implementacion',
      queEs: 'Los bytes que se piden, ya redondeados.',
      porQue: 'Si no se redondea antes, el objeto siguiente puede empezar en una dirección que no le sirve.',
    },
    {
      id: 'avanzar/mayor',
      padre: 'avanzar',
      nombre: '`>`',
      categoria: 'implementacion',
      queEs: 'La única pregunta de toda la petición, si se ha acabado el sitio.',
      porQue: 'Es el salto condicional que verás en el ensamblador. Casi siempre sale que no.',
      detalle: ['Si `avail` queda justo en `limit`, el último byte está dentro. Por eso es `>` y no `>=`.'],
    },
    {
      id: 'avanzar/limit',
      padre: 'avanzar',
      nombre: '`arena[t]->limit`',
      categoria: 'implementacion',
      queEs: 'La dirección del primer byte que ya no es de esta arena.',
      porQue: 'La arena no sabe cuántos objetos ha dado ni de qué tamaño, pero sí dónde acaba.',
      sinElla: 'El puntero seguiría avanzando por memoria de otro.',
      cita: { recurso: HANSON, lugar: 'p. 2' },
    },
    {
      id: 'sin-sitio',
      padre: null,
      nombre: 'El camino que casi nunca se toma',
      categoria: 'implementacion',
      queEs: 'Lo que pasa cuando los `k` bytes no caben.',
      porQue:
        'Al sacar lo raro a una función aparte, lo corriente queda en un puñado de instrucciones que se pueden copiar en el sitio de la llamada.',
    },
    {
      id: 'sin-sitio/allocate',
      padre: 'sin-sitio',
      nombre: '`allocate`',
      categoria: 'implementacion',
      queEs: 'Busca la arena siguiente de la cadena o pide una nueva, y da de ella los `k` bytes.',
      porQue: 'Un solo trozo de memoria se acaba tarde o temprano.',
      sinElla: 'La petición devolvería una dirección de más allá del final.',
      detalle: [
        'En `lcc` cada arena nueva tenía al menos 10 KB, y la petición media no llegaba a 100 bytes, de modo que se llamaba muy pocas veces.',
      ],
      cita: { recurso: HANSON, lugar: 'pp. 3 y 4' },
    },
    {
      id: 'sin-sitio/direccion',
      padre: 'sin-sitio',
      nombre: '`&arena[t]`',
      categoria: 'implementacion',
      queEs: 'La dirección del puntero a la arena actual.',
      porQue:
        '`allocate` tiene que cambiar cuál es la arena actual, y para eso necesita saber dónde está escrito.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'apuntar/avail',
      hacia: 'apuntar/p',
      explicacion: 'El valor de antes de la suma es la dirección del objeto.',
    },
    {
      tipo: 'precede',
      desde: 'apuntar',
      hacia: 'avanzar',
      explicacion: 'Si se cambian de orden, quien pide recibe la dirección del objeto siguiente.',
    },
    {
      tipo: 'transforma',
      desde: 'apuntar/avail',
      hacia: 'avanzar/suma',
      explicacion: 'Es el mismo puntero. Aquí se lee y en la línea siguiente cambia.',
    },
    {
      tipo: 'alimenta',
      desde: 'avanzar/suma/k',
      hacia: 'avanzar/suma',
      explicacion: 'Dice cuánto se mueve el puntero.',
    },
    {
      tipo: 'alimenta',
      desde: 'avanzar/suma',
      hacia: 'avanzar/mayor',
      explicacion: 'Da el valor nuevo de `avail` para compararlo.',
    },
    {
      tipo: 'alimenta',
      desde: 'avanzar/limit',
      hacia: 'avanzar/mayor',
      explicacion: 'Es el valor que no se puede pasar.',
    },
    {
      tipo: 'controla',
      desde: 'avanzar/mayor',
      hacia: 'sin-sitio',
      explicacion: 'Solo se entra ahí si el resultado es verdadero.',
    },
    {
      tipo: 'alimenta',
      desde: 'sin-sitio/direccion',
      hacia: 'sin-sitio/allocate',
      explicacion: 'Con ella puede dejar apuntada la arena nueva como la actual.',
    },
    {
      tipo: 'invalida',
      desde: 'sin-sitio/allocate',
      hacia: 'apuntar/p',
      explicacion:
        'Sustituye la dirección que se había apuntado en la primera línea, porque ahí no cabía el objeto.',
    },
  ],
  recorridos: [
    {
      id: 'cabe',
      titulo: 'Una petición que cabe',
      pasos: [
        {
          pieza: 'apuntar',
          texto: '`p` se queda con la dirección que había en `avail`. Es ya el resultado.',
        },
        { pieza: 'avanzar/suma', texto: '`avail` avanza `k` bytes, que dejan de estar libres.' },
        {
          pieza: 'avanzar/mayor',
          texto: 'El valor nuevo no pasa de `limit`. La comparación da falso y se ha terminado.',
        },
      ],
    },
    {
      id: 'no-cabe',
      titulo: 'Una petición que no cabe',
      pasos: [
        {
          pieza: 'apuntar',
          texto: '`p` apunta a un sitio donde el objeto no va a caber. Todavía no se sabe.',
        },
        { pieza: 'avanzar/suma', texto: 'El puntero se pasa del final.' },
        { pieza: 'avanzar/limit', texto: 'La comparación con `limit` lo descubre.' },
        {
          pieza: 'sin-sitio/allocate',
          texto: '`allocate` encuentra o pide otra arena y devuelve una dirección de ella.',
        },
        {
          pieza: 'apuntar/p',
          texto: 'Esa dirección sustituye a la primera. Quien pidió la memoria no nota la diferencia.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: HANSON, lugar: 'pp. 2 a 5' }],
};

export default diseccion;
