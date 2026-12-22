import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `int (*comparar)(const void *a, const void *b);

int *comparar(const void *a, const void *b);
`;

const diseccion: Diseccion = {
  id: 'dis-puntero-a-funcion',
  titulo: 'Un par de paréntesis de diferencia',
  pregunta: '¿Qué es `comparar` en cada una de estas dos líneas?',
  gramatica: 'cpp',
  texto,
  seLee:
    'En la primera, comparar es un puntero a una función que recibe dos direcciones sin tipo y devuelve un entero. En la segunda, comparar es una función que recibe dos direcciones sin tipo y devuelve un puntero a entero.',
  tramos: {
    puntero: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 47 }],
    'puntero/devuelve': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    'puntero/parentesis': [
      { linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 },
      { linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 16 },
    ],
    'puntero/asterisco': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    'puntero/nombre': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 15 }],
    'puntero/parametros': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 46 }],
    'puntero/parametros/a': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 30 }],
    'puntero/parametros/b': [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 45 }],
    funcion: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 45 }],
    'funcion/devuelve': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 6 }],
    'funcion/devuelve/asterisco': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 6 }],
    'funcion/nombre': [{ linea: 3, columna: 6, lineaFinal: 3, columnaFinal: 14 }],
    'funcion/parametros': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 44 }],
  },
  piezas: [
    {
      id: 'puntero',
      padre: null,
      nombre: 'Con paréntesis',
      categoria: 'norma',
      queEs: 'Declara una variable. Guarda qué función hay que llamar.',
      porQue: '`qsort` recibe así la comparación, porque no sabe qué va a ordenar.',
      detalle: [
        'Con `typedef int comparacion(const void *, const void *);` se le puede poner nombre al tipo de la función, y entonces la línea queda en `comparacion *comparar;`.',
      ],
      termino: 'puntero-a-funcion',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 15' },
    },
    {
      id: 'puntero/nombre',
      padre: 'puntero',
      nombre: '`comparar`',
      categoria: 'norma',
      queEs: 'El nombre de la variable. Por aquí se empieza a leer.',
      porQue: 'Una declaración de C está escrita alrededor del nombre, y el tipo se reparte a los dos lados.',
    },
    {
      id: 'puntero/asterisco',
      padre: 'puntero',
      nombre: 'El asterisco',
      categoria: 'norma',
      queEs: 'Dice que `comparar` es un puntero. Es lo primero que se lee después del nombre.',
      porQue: 'Una variable de C no puede contener una función. Lo que se puede guardar es dónde está.',
      sinElla:
        '`int (comparar)(const void *a, const void *b);` declara una función llamada `comparar`, con unos paréntesis que sobran.',
    },
    {
      id: 'puntero/parentesis',
      padre: 'puntero',
      nombre: 'Los paréntesis que rodean al asterisco',
      categoria: 'norma',
      queEs: 'Encierran el asterisco con el nombre, para que se lean juntos antes que lo demás.',
      porQue:
        'Lo que va a la derecha del nombre se lee antes que lo que va a su izquierda. Sin los paréntesis, la lista de parámetros se leería primero y `comparar` sería una función.',
      sinElla: 'Queda la segunda línea, que declara otra cosa.',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 15' },
    },
    {
      id: 'puntero/parametros',
      padre: 'puntero',
      nombre: 'Lo que recibe la función',
      categoria: 'norma',
      queEs: 'Los parámetros de la función señalada. Al llamar hay que pasar dos argumentos que encajen.',
      porQue:
        'Quien llama tiene que dejar cada argumento en su registro, y no sabe de la función más que lo que pone aquí.',
      sinElla:
        'Con los paréntesis vacíos, `int (*comparar)();` quiere decir desde C23 que la función no recibe nada.',
      capitulo: 'llamadas-y-pila',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 13' },
    },
    {
      id: 'puntero/parametros/a',
      padre: 'puntero/parametros',
      nombre: '`const void *a`',
      categoria: 'norma',
      queEs:
        'La dirección de un elemento, sin decir de qué tipo es y con la promesa de no cambiarlo a través de ella.',
      porQue: '`void *` acepta la dirección de cualquier objeto, y `qsort` tiene que servir para todos.',
      detalle: ['El nombre `a` no hace falta. Está para quien lee.'],
      capitulo: 'punteros-y-arrays',
    },
    {
      id: 'puntero/parametros/b',
      padre: 'puntero/parametros',
      nombre: '`const void *b`',
      categoria: 'norma',
      queEs: 'La dirección del otro elemento.',
      porQue:
        '`qsort` pregunta siempre por una pareja. Con saber cuál de los dos va antes le basta para ordenar el array entero.',
      capitulo: 'punteros-y-arrays',
    },
    {
      id: 'puntero/devuelve',
      padre: 'puntero',
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función señalada.',
      porQue:
        'Un número da para tres respuestas, negativo, cero o positivo, y al comparar hay que poder decir que dos elementos empatan.',
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'Sin paréntesis',
      categoria: 'norma',
      queEs: 'Declara una función. No reserva ninguna variable.',
      porQue:
        'Está aquí para compararla con la de arriba. El compilador no protesta por el cambio hasta que intentas usar `comparar` como variable.',
      cita: { recurso: C23, lugar: '§6.7.7.4, párr. 15' },
    },
    {
      id: 'funcion/nombre',
      padre: 'funcion',
      nombre: '`comparar`, la función',
      categoria: 'norma',
      queEs: 'El nombre de una función que tendrá que estar escrita en alguna parte.',
      porQue: 'A su derecha hay un paréntesis, y eso se lee antes que el asterisco de su izquierda.',
    },
    {
      id: 'funcion/parametros',
      padre: 'funcion',
      nombre: 'Lo que recibe',
      categoria: 'norma',
      queEs: 'Los mismos parámetros de arriba, esta vez de la propia `comparar`.',
      porQue: 'Convierten a `comparar` en una función, porque son lo primero que se lee tras el nombre.',
    },
    {
      id: 'funcion/devuelve',
      padre: 'funcion',
      nombre: '`int *`',
      categoria: 'norma',
      queEs: 'Lo que devuelve, que es la dirección de un entero.',
      porQue: 'Es lo que queda a la izquierda cuando ya se han leído los parámetros.',
    },
    {
      id: 'funcion/devuelve/asterisco',
      padre: 'funcion/devuelve',
      nombre: 'El asterisco, ahora del resultado',
      categoria: 'norma',
      queEs: 'Forma parte del tipo que devuelve la función.',
      porQue: 'Sin nada que lo ate al nombre, se queda con el `int`.',
      detalle: ['Pegarlo al nombre, como aquí, o al `int` es cuestión de gusto. El compilador lee lo mismo.'],
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'puntero/parentesis',
      hacia: 'puntero/asterisco',
      explicacion: 'Lo atan al nombre. Por ellos se lee antes que los parámetros.',
    },
    {
      tipo: 'necesita',
      desde: 'puntero/asterisco',
      hacia: 'puntero/parentesis',
      explicacion: 'Sin ellos se iría con el `int` y diría lo que devuelve una función.',
    },
    {
      tipo: 'describe',
      desde: 'puntero/asterisco',
      hacia: 'puntero/nombre',
      explicacion: 'Dice que esa variable es un puntero.',
    },
    {
      tipo: 'necesita',
      desde: 'puntero',
      hacia: 'puntero/parametros',
      explicacion: 'Sin ellos no se sabría cómo llamar a la función.',
    },
    {
      tipo: 'describe',
      desde: 'puntero/devuelve',
      hacia: 'puntero',
      explicacion: 'Cierra el tipo. Quien llame por el puntero recogerá un entero.',
    },
    {
      tipo: 'equivale',
      desde: 'puntero/parametros/a',
      hacia: 'puntero/parametros/b',
      explicacion: '`qsort` decide cuál de los dos elementos llega primero, así que valen lo mismo.',
    },
    {
      tipo: 'describe',
      desde: 'funcion/parametros',
      hacia: 'funcion/nombre',
      explicacion: 'Son lo que hace de ese nombre una función.',
    },
    {
      tipo: 'transforma',
      desde: 'puntero/asterisco',
      hacia: 'funcion/devuelve/asterisco',
      explicacion: 'Es el mismo carácter. Al quitar los paréntesis cambia de dueño.',
    },
  ],
  recorridos: [
    {
      id: 'de-dentro-afuera',
      titulo: 'Leer la primera línea desde el nombre',
      pasos: [
        { pieza: 'puntero/nombre', texto: 'Se empieza por el nombre. `comparar` es…' },
        {
          pieza: 'puntero/parentesis',
          texto:
            'A la derecha hay un paréntesis que cierra. No se puede salir todavía, así que toca mirar a la izquierda.',
        },
        { pieza: 'puntero/asterisco', texto: '…un puntero a…' },
        {
          pieza: 'puntero/parametros',
          texto:
            'Fuera ya de los paréntesis, a la derecha hay una lista de parámetros. …una función que recibe dos direcciones…',
        },
        { pieza: 'puntero/devuelve', texto: '…y devuelve un `int`.' },
      ],
    },
    {
      id: 'sin-los-parentesis',
      titulo: 'Leer la segunda línea desde el nombre',
      pasos: [
        { pieza: 'funcion/nombre', texto: 'Otra vez desde el nombre. `comparar` es…' },
        {
          pieza: 'funcion/parametros',
          texto:
            'A la derecha no hay nada que cierre, sino la lista de parámetros. …una función que recibe dos direcciones…',
        },
        { pieza: 'funcion/devuelve', texto: '…y devuelve un puntero a `int`.' },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§6.7.7.4, párr. 13 a 18' }],
};

export default diseccion;
