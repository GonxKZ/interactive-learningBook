import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const JLS = '09-2026-jls27';

const texto = `public static void main(String[] args) {
`;

const diseccion: Diseccion = {
  id: 'dis-main-de-java',
  titulo: 'La línea por la que empieza un programa de Java',
  pregunta: '¿Por qué hacen falta tantas palabras para decir «empieza aquí»?',
  gramatica: 'java',
  texto,
  seLee:
    'main es una función que se puede llamar desde fuera de su clase y sin crear ningún objeto, que no devuelve nada y que recibe los textos escritos detrás del nombre del programa.',
  tramos: {
    public: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    static: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 14 }],
    void: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 19 }],
    main: [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 24 }],
    argumentos: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 39 }],
    'argumentos/tipo': [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 33 }],
    'argumentos/tipo/corchetes': [{ linea: 1, columna: 31, lineaFinal: 1, columnaFinal: 33 }],
    'argumentos/nombre': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 38 }],
  },
  piezas: [
    {
      id: 'public',
      padre: null,
      nombre: '`public`',
      categoria: 'norma',
      queEs: 'La función se puede llamar desde cualquier clase, también desde fuera del programa.',
      porQue: 'Quien llama a `main` es la máquina virtual de Java, que no forma parte de tu clase.',
      detalle: ['Desde Java 25 basta con que no sea `private`.'],
      cita: { recurso: JLS, lugar: '§12.1.4' },
    },
    {
      id: 'static',
      padre: null,
      nombre: '`static`',
      categoria: 'norma',
      queEs:
        'La función es de la clase y no de un objeto. Se llama sin poner ninguno delante, y dentro no hay `this`.',
      porQue: 'Cuando el programa arranca no existe todavía ningún objeto `Principal` sobre el que llamarla.',
      sinElla:
        'Hasta Java 24, la máquina virtual se negaba a arrancar el programa. Desde Java 25 crea ella el objeto.',
      cita: { recurso: JLS, lugar: '§12.1.4' },
    },
    {
      id: 'void',
      padre: null,
      nombre: '`void`',
      categoria: 'norma',
      queEs: 'No devuelve nada, como en C.',
      porQue:
        'El código de salida de un programa de Java no lo devuelve `main`. Es 0 si acaba bien y 1 si lo para una excepción que nadie ha atendido. Para dar otro se llama a `System.exit(n)`.',
    },
    {
      id: 'main',
      padre: null,
      nombre: '`main`',
      categoria: 'norma',
      queEs: 'El nombre que busca la máquina virtual al arrancar.',
      porQue:
        'La orden `java Principal` dice en qué clase empezar. El nombre de la función es siempre el mismo.',
      sinElla:
        'La clase compila, y al ejecutarla la máquina virtual dice que no encuentra por dónde empezar.',
      capitulo: 'jvm',
    },
    {
      id: 'argumentos',
      padre: null,
      nombre: 'El parámetro',
      categoria: 'norma',
      queEs: 'Los textos que se escriben detrás del nombre de la clase, como los `argv` de C.',
      porQue:
        'Con `java Principal rojo 7`, `args` lleva dentro `"rojo"` y `"7"`. Aquí no se usan, pero había que declararlo.',
      detalle: [
        'En C, `argv[0]` es el nombre del programa. En Java, `args[0]` es ya el primer argumento.',
        'El array sabe cuántos elementos tiene, `args.length`, y no hace falta un `argc`.',
      ],
    },
    {
      id: 'argumentos/tipo',
      padre: 'argumentos',
      nombre: '`String[]`',
      categoria: 'norma',
      queEs: 'Un array de textos. `String` es el tipo de los textos en Java.',
      porQue: 'Todo lo que se escribe en la terminal llega como texto, también un 7.',
      capitulo: 'cadenas-en-java',
    },
    {
      id: 'argumentos/tipo/corchetes',
      padre: 'argumentos/tipo',
      nombre: 'Los corchetes',
      categoria: 'norma',
      queEs: 'Detrás de un tipo, dicen que es un array de ese tipo.',
      porQue: 'En C van detrás del nombre, `char *argv[]`. En Java forman parte del tipo.',
    },
    {
      id: 'argumentos/nombre',
      padre: 'argumentos',
      nombre: '`args`',
      categoria: 'norma',
      queEs: 'El nombre del parámetro. Lo elige quien escribe el programa.',
      porQue: 'Casi todo el mundo pone `args`, y en algún libro verás `argumentos` o `argv`.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'public',
      hacia: 'main',
      explicacion: 'Dice quién puede llamarla.',
    },
    {
      tipo: 'describe',
      desde: 'static',
      hacia: 'main',
      explicacion: 'Dice que se llama sin objeto.',
    },
    {
      tipo: 'describe',
      desde: 'void',
      hacia: 'main',
      explicacion: 'Dice qué devuelve, que es nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'argumentos',
      hacia: 'main',
      explicacion: 'Lleva a la función lo que se escribió en la terminal.',
    },
    {
      tipo: 'describe',
      desde: 'argumentos/tipo/corchetes',
      hacia: 'argumentos/nombre',
      explicacion: 'Por ellos, `args` es una fila de textos y no uno solo.',
    },
  ],
  recorridos: [
    {
      id: 'al-escribir-java-principal',
      titulo: 'Qué pasa al escribir java Principal',
      pasos: [
        {
          pieza: 'main',
          texto: 'La máquina virtual carga la clase `Principal` y busca en ella una función `main`.',
        },
        { pieza: 'public', texto: 'Comprueba que la puede llamar desde fuera.' },
        { pieza: 'static', texto: 'Como es `static`, no hace falta crear ningún objeto.' },
        {
          pieza: 'argumentos',
          texto: 'Le pasa un array con los textos de la orden. Aquí no hay ninguno, así que está vacío.',
        },
        {
          pieza: 'void',
          texto:
            'Cuando `main` termina no recoge nada, y si no quedan otros hilos trabajando, el programa acaba.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: JLS, lugar: '§12.1.4' }],
};

export default diseccion;
