import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const RUST = '10-2026-rustonomicon-print';

const texto = `#[link(name = "fisica")]
unsafe extern "C" {
    fn rapidez(p: *const Particula) -> f32;
}
`;

const tramo = (linea: number, columna: number, columnaFinal: number) =>
  [{ linea, columna, lineaFinal: linea, columnaFinal }] as const;

const diseccion: Diseccion = {
  id: 'dis-funcion-de-c-en-rust',
  titulo: 'Una función de C, declarada en Rust',
  pregunta: '¿Qué parte de esto comprueba el compilador de Rust y qué parte se cree?',
  gramatica: 'rust',
  texto,
  seLee:
    'Enlaza con `libfisica`. Doy mi palabra de que ahí hay una función `rapidez`, que se llama como en C, recibe la dirección de una partícula y devuelve un `f32`.',
  tramos: {
    enlace: tramo(1, 1, 25),
    'enlace/nombre': tramo(1, 15, 23),
    bloque: tramo(2, 1, 20),
    'bloque/promesa': tramo(2, 1, 7),
    'bloque/abi': tramo(2, 15, 18),
    funcion: tramo(3, 5, 44),
    'funcion/nombre': tramo(3, 8, 15),
    'funcion/puntero': tramo(3, 19, 35),
    'funcion/devuelve': tramo(3, 37, 43),
  },
  piezas: [
    {
      id: 'enlace',
      padre: null,
      nombre: 'Con qué se enlaza',
      categoria: 'implementacion',
      queEs: 'Hace que `rustc` le pase `-lfisica` al enlazador.',
      porQue: 'La función no está en este programa, y alguien tiene que decir en qué biblioteca buscarla.',
      sinElla: 'El enlazador diría que falta `rapidez`, si no se nombra la biblioteca en la orden.',
      cita: { recurso: RUST, lugar: '«Calling foreign functions»' },
    },
    {
      id: 'enlace/nombre',
      padre: 'enlace',
      nombre: 'El nombre de la biblioteca',
      categoria: 'implementacion',
      queEs: '`fisica`, sin el `lib` de delante ni el `.so` de detrás.',
      porQue: 'Es la costumbre de `-l`.',
    },
    {
      id: 'bloque',
      padre: null,
      nombre: 'Lo que hay dentro viene de fuera',
      categoria: 'norma',
      queEs: 'Un bloque de declaraciones sin cuerpo.',
      porQue: 'Hace el papel de la cabecera de C, que Rust no sabe leer.',
      sinElla: 'Rust pediría el cuerpo de `rapidez`.',
      termino: 'ffi',
    },
    {
      id: 'bloque/promesa',
      padre: 'bloque',
      nombre: 'La promesa de quien escribe',
      categoria: 'norma',
      queEs: '`unsafe` delante del bloque. Desde la edición 2024 es obligatorio.',
      porQue: 'Si la declaración está mal, el error no se ve hasta que el programa corre.',
      sinElla: 'En la edición 2024, el programa no compila.',
      cita: { recurso: RUST, lugar: '«Calling foreign functions»' },
    },
    {
      id: 'bloque/abi',
      padre: 'bloque',
      nombre: 'La ABI',
      categoria: 'abi',
      queEs: '`"C"`, la de C en la plataforma para la que se compila.',
      porQue: 'La de Rust puede cambiar con cada versión del compilador, y una biblioteca de C no la conoce.',
      sinElla: '`extern` a secas significa lo mismo, y el compilador pide que se escriba.',
      termino: 'abi',
      cita: { recurso: RUST, lugar: '«Foreign calling conventions»' },
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La declaración',
      categoria: 'norma',
      queEs: 'Nombre, parámetros y resultado, como en cualquier función de Rust.',
      porQue: 'Con ella Rust comprueba tus llamadas. A la función de C no la puede comprobar.',
      sinElla: 'No habría nada que llamar.',
    },
    {
      id: 'funcion/nombre',
      padre: 'funcion',
      nombre: 'El símbolo que se busca',
      categoria: 'abi',
      queEs: '`rapidez`, sin decorar.',
      porQue: 'Dentro de un bloque `extern "C"`, el nombre es el del símbolo.',
      sinElla: 'El enlazador no sabría qué buscar.',
      termino: 'decoracion-de-nombres',
    },
    {
      id: 'funcion/puntero',
      padre: 'funcion',
      nombre: 'Una dirección sin garantías',
      categoria: 'norma',
      queEs: '`*const Particula` es el `const struct particula *` de C.',
      porQue:
        'Una referencia de Rust promete que apunta a algo vivo y bien formado. Un puntero de C no promete nada.',
      sinElla: 'Con otro tipo, `rapidez` leería bytes que no son de una partícula.',
    },
    {
      id: 'funcion/devuelve',
      padre: 'funcion',
      nombre: 'Lo que vuelve',
      categoria: 'abi',
      queEs: '`f32`, el `float` de C. Dice que el resultado está en `xmm0`.',
      porQue: 'La biblioteca no lleva apuntado qué devuelve cada función.',
      sinElla: 'Rust entendería que no devuelve nada.',
      cita: { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.3, «Returning of Values»' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'bloque/abi',
      hacia: 'funcion',
      explicacion: 'Decide en qué registros van el puntero y el resultado.',
    },
    {
      tipo: 'describe',
      desde: 'funcion/nombre',
      hacia: 'enlace/nombre',
      explicacion: 'Es uno de los símbolos de esa biblioteca, y lo comprueba el enlazador.',
    },
    {
      tipo: 'controla',
      desde: 'bloque/abi',
      hacia: 'funcion/puntero',
      explicacion: 'Con la de C, es el primer argumento y va en `rdi`.',
    },
    {
      tipo: 'protege',
      desde: 'bloque/promesa',
      hacia: 'funcion/devuelve',
      explicacion: 'Avisa de que el tipo escrito aquí es la única noticia que tendrá Rust.',
    },
  ],
  fuentes: [{ recurso: RUST, lugar: '«Foreign Function Interface»' }],
  recorridos: [
    {
      id: 'lo-que-se-comprueba',
      titulo: 'Lo que alguien comprueba',
      pasos: [
        { pieza: 'enlace/nombre', texto: 'Si la biblioteca no está, lo dice el enlazador.' },
        { pieza: 'funcion/nombre', texto: 'Si no tiene esa función, también.' },
        { pieza: 'funcion', texto: 'Si la llamas con otra cosa, lo dice `rustc`.' },
      ],
    },
    {
      id: 'lo-que-se-cree',
      titulo: 'Lo que hay que creer',
      pasos: [
        { pieza: 'funcion/puntero', texto: 'Que C espera una partícula, y con esta forma.' },
        { pieza: 'funcion/devuelve', texto: 'Que devuelve un `float`.' },
        { pieza: 'bloque/promesa', texto: 'De lo anterior responde quien ha escrito `unsafe`.' },
      ],
    },
  ],
};

export default diseccion;
