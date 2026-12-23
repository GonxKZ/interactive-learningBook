import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N5050 = '07-spec-2026-wg21-cpp26-n5050';
const GCC = '07-spec-2026-gcc-cxx-status';

const texto = `#if defined(__cpp_pack_indexing) && __cpp_pack_indexing >= 202311L
    return cosas...[0];
#else
    int todas[] = {cosas...};
    return todas[0];
#endif
`;

const diseccion: Diseccion = {
  id: 'dis-macro-de-rasgo',
  titulo: 'Escribirlo de dos maneras y que elija el compilador',
  pregunta: '¿Cómo se usa algo nuevo sin dejar fuera a los compiladores que no lo tienen?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si el compilador sabe indexar un paquete, y como se votó en noviembre de 2023 o después, devuelve la primera de las cosas. Si no, mételas en un array y devuelve su primer elemento.',
  tramos: {
    condicion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 67 }],
    'condicion/definida': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 33 }],
    'condicion/nombre': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 56 }],
    'condicion/fecha': [{ linea: 1, columna: 60, lineaFinal: 1, columnaFinal: 67 }],
    nuevo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 24 }],
    'nuevo/puntos': [{ linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 20 }],
    'nuevo/posicion': [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 23 }],
    viejo: [{ linea: 4, columna: 5, lineaFinal: 5, columnaFinal: 21 }],
    fin: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 7 }],
  },
  piezas: [
    {
      id: 'condicion',
      padre: null,
      nombre: 'La pregunta',
      categoria: 'norma',
      queEs:
        'Una pregunta que se contesta antes de compilar. Según la respuesta, el compilador solo verá una de las dos partes.',
      porQue:
        'La parte que no se elige puede tener una sintaxis que ese compilador no conoce. Con un `if` corriente tendría que leer las dos.',
      cita: { recurso: N5050, lugar: '§15.2' },
    },
    {
      id: 'condicion/definida',
      padre: 'condicion',
      nombre: '`defined(…)`',
      categoria: 'norma',
      queEs: 'Pregunta si el nombre existe.',
      porQue: 'Un compilador que no sabe hacerlo no lo define.',
      sinElla: 'Funcionaría igual. En un `#if`, un nombre que no existe vale 0, y 0 no llega a 202311.',
      detalle: [
        'Mucha gente la omite y escribe solo la comparación. Con ella se ve a la primera qué se pregunta, y no salta el aviso de GCC `-Wundef`.',
      ],
      cita: { recurso: N5050, lugar: '§15.2, párr. 10' },
    },
    {
      id: 'condicion/nombre',
      padre: 'condicion',
      nombre: '`__cpp_pack_indexing`',
      categoria: 'norma',
      queEs: 'La macro de esta novedad, la de sacar un elemento de un paquete por su posición.',
      porQue: 'Cada novedad tiene la suya, porque ningún compilador las programa todas a la vez.',
      detalle: [
        'Las del lenguaje empiezan por `__cpp_` y ya están definidas. Las de la biblioteca empiezan por `__cpp_lib_` y hay que incluir `<version>`.',
      ],
      termino: 'macro-de-prueba-de-rasgo',
      cita: { recurso: N5050, lugar: '§15.12, tabla 22' },
    },
    {
      id: 'condicion/fecha',
      padre: 'condicion',
      nombre: '`202311L`',
      categoria: 'norma',
      queEs: 'Noviembre de 2023, el mes en que se votó.',
      porQue:
        'La misma novedad puede ampliarse después, y entonces el número sube. Para esta ya hay otro en la lista de C++29, 202606, que añade los paquetes de plantillas.',
      sinElla: 'Un `#ifdef` diría que sí hay algo, sin decir qué versión.',
      detalle: ['No es la edición. Se votó en 2023 y salió en C++26.'],
      cita: { recurso: GCC, lugar: '«Pack Indexing» y «Pack indexing for template names»' },
    },
    {
      id: 'nuevo',
      padre: null,
      nombre: 'El camino nuevo',
      categoria: 'norma',
      queEs: 'Devuelve el primer argumento de los que haya.',
      porQue: 'El compilador va directo al que se le pide, sin crear nada por el camino.',
      cita: { recurso: N5050, lugar: '§7.5.5.4' },
    },
    {
      id: 'nuevo/puntos',
      padre: 'nuevo',
      nombre: '`...`',
      categoria: 'norma',
      queEs: 'Dice que `cosas` es un paquete, varios argumentos bajo un nombre.',
      porQue: '`cosas` a secas no es ninguna de ellas, y `cosas[0]` no compila.',
      capitulo: 'paquetes-y-lambdas',
    },
    {
      id: 'nuevo/posicion',
      padre: 'nuevo',
      nombre: '`[0]`',
      categoria: 'norma',
      queEs: 'Cuál se quiere. El primero es el 0.',
      porQue:
        'Tiene que saberse al compilar, porque cada argumento puede ser de un tipo distinto y de él depende el tipo del resultado.',
      cita: { recurso: N5050, lugar: '§7.5.5.4' },
    },
    {
      id: 'viejo',
      padre: null,
      nombre: 'El camino de siempre',
      categoria: 'norma',
      queEs: 'Hace lo mismo con lo que hay desde C++11. Copia los argumentos en un array y lee el primero.',
      porQue: 'Los compiladores que contestan que no también tienen que compilar el programa.',
      sinElla: 'Habría que escribir `#error` y dejar fuera a quien no pueda actualizar.',
      detalle: ['No es idéntico. El array los convierte todos en `int`, así que con textos no serviría.'],
    },
    {
      id: 'fin',
      padre: null,
      nombre: '`#endif`',
      categoria: 'norma',
      queEs: 'Cierra lo que abrió el `#if`.',
      porQue: 'Lo que venga detrás se compila siempre.',
      sinElla: 'El compilador llegaría al final del archivo buscándolo y daría un error.',
      cita: { recurso: N5050, lugar: '§15.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'condicion',
      hacia: 'condicion/definida',
      explicacion: 'La pregunta empieza por si el nombre existe.',
    },
    {
      tipo: 'describe',
      desde: 'condicion/nombre',
      hacia: 'nuevo',
      explicacion: 'Es el nombre oficial de lo que se usa en esa línea.',
    },
    {
      tipo: 'controla',
      desde: 'condicion/fecha',
      hacia: 'condicion/nombre',
      explicacion: 'Pide una versión de la novedad, y no cualquiera.',
    },
    {
      tipo: 'controla',
      desde: 'condicion',
      hacia: 'nuevo',
      explicacion: 'Si la respuesta es sí, se compila esta parte.',
    },
    {
      tipo: 'controla',
      desde: 'condicion',
      hacia: 'viejo',
      explicacion: 'Si la respuesta es no, se compila esta otra.',
    },
    {
      tipo: 'equivale',
      desde: 'nuevo',
      hacia: 'viejo',
      explicacion: 'Las dos devuelven el primer argumento cuando todos son `int`.',
    },
    {
      tipo: 'controla',
      desde: 'nuevo/posicion',
      hacia: 'nuevo/puntos',
      explicacion: 'Elige uno de los que hay en el paquete.',
    },
    {
      tipo: 'precede',
      desde: 'viejo',
      hacia: 'fin',
      explicacion: 'Aquí acaba la parte que depende de la respuesta.',
    },
  ],
  recorridos: [
    {
      id: 'gcc-con-veinte',
      titulo: 'GCC 15.2 cuando se le pide C++20',
      pasos: [
        { pieza: 'condicion/definida', texto: 'GCC solo define la macro en C++26. La respuesta es no.' },
        { pieza: 'viejo', texto: 'Se compila esta parte. La otra ni se mira.' },
        { pieza: 'fin', texto: 'Desde aquí sigue el programa.' },
      ],
    },
    {
      id: 'gcc-con-veintiseis',
      titulo: 'El mismo GCC con C++26',
      pasos: [
        { pieza: 'condicion/definida', texto: 'Ahora la macro existe.' },
        { pieza: 'condicion/fecha', texto: 'Vale 202311, que es lo que se pedía.' },
        { pieza: 'nuevo', texto: 'Se compila esta línea.' },
        { pieza: 'fin', texto: 'El array ni se crea ni se mira.' },
      ],
    },
  ],
  fuentes: [{ recurso: N5050, lugar: '§15.2 y §15.12' }],
};

export default diseccion;
