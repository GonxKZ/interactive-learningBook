import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `struct IdUsuario {
    explicit IdUsuario(int v) : valor{v} {}
    int valor;
};
`;

const diseccion: Diseccion = {
  id: 'dis-envoltorio-explicit',
  titulo: 'Un tipo alrededor de un entero',
  pregunta: '¿Qué hace cada palabra de estas cuatro líneas?',
  gramatica: 'cpp',
  texto,
  seLee:
    'IdUsuario es una clase con un entero dentro, que se llama valor. Se construye a partir de un int, y hay que escribir su nombre para que ocurra.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 17 }],
    crear: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 44 }],
    'crear/explicit': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 13 }],
    'crear/parametro': [{ linea: 2, columna: 24, lineaFinal: 2, columnaFinal: 29 }],
    'crear/lista': [{ linea: 2, columna: 33, lineaFinal: 2, columnaFinal: 41 }],
    'crear/cuerpo': [{ linea: 2, columna: 42, lineaFinal: 2, columnaFinal: 44 }],
    valor: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 15 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: '`struct IdUsuario`',
      categoria: 'norma',
      queEs: 'Crea un tipo nuevo que se llama `IdUsuario`.',
      porQue:
        'Cada clase que se escribe es un tipo distinto de todos los demás, aunque lleve dentro lo mismo que otra.',
      sinElla: 'Con `using IdUsuario = int;` habría un nombre más y ningún tipo más.',
      cita: { recurso: N4950, lugar: '§9.2.4, párr. 1' },
    },
    {
      id: 'crear',
      padre: null,
      nombre: 'El constructor',
      categoria: 'norma',
      queEs: 'La función que se ejecuta al crear un `IdUsuario`. Se llama como la clase y no devuelve nada.',
      porQue: 'Dice con qué se puede crear uno. Aquí, con un `int`.',
      sinElla:
        'La clase sería un agregado y se rellenaría entre llaves. `eliminar_usuario({10})` compilaría.',
    },
    {
      id: 'crear/explicit',
      padre: 'crear',
      nombre: '`explicit`',
      categoria: 'norma',
      queEs:
        'Prohíbe que el compilador use este constructor para convertir un `int` en un `IdUsuario` sin que nadie lo haya escrito.',
      porQue:
        'Un constructor que se puede llamar con un argumento es también una conversión, y las conversiones se aplican solas.',
      sinElla: '`eliminar_usuario(10)` compilaría.',
      cita: { recurso: N4950, lugar: '§11.4.8.2, párrs. 1 y 2' },
    },
    {
      id: 'crear/parametro',
      padre: 'crear',
      nombre: '`int v`',
      categoria: 'norma',
      queEs: 'El número que llega de fuera.',
      porQue: 'Tiene otro nombre que el miembro para que al leerlo no se confundan.',
    },
    {
      id: 'crear/lista',
      padre: 'crear',
      nombre: '`valor{v}`',
      categoria: 'norma',
      queEs:
        'Crea el miembro `valor` con lo que hay en `v`. Los dos puntos de antes abren la lista de miembros que se crean así.',
      porQue:
        'El miembro nace ya con su valor. Con las llaves, además, no se admite nada que pierda información.',
    },
    {
      id: 'crear/cuerpo',
      padre: 'crear',
      nombre: '`{}`',
      categoria: 'norma',
      queEs: 'El cuerpo, que está vacío.',
      porQue: 'Con guardar el número basta. Aquí iría la comprobación si hubiera números que no valen.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`int valor;`',
      categoria: 'norma',
      queEs: 'El único miembro, un entero.',
      porQue: 'Es lo que ocupa memoria. Un `IdUsuario` mide lo mismo que un `int`.',
      sinElla: 'No habría número que guardar.',
      cifras: [
        {
          nombre: 'Ocupa',
          valor: '4 bytes',
          categoria: 'observacion',
          matiz: 'con GCC 15.2 y Clang 21 en x86-64',
        },
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'crear/explicit',
      hacia: 'crear',
      explicacion: 'Decide que solo se use cuando se escribe su nombre.',
    },
    {
      tipo: 'alimenta',
      desde: 'crear/parametro',
      hacia: 'crear/lista',
      explicacion: 'Le da el número.',
    },
    { tipo: 'alimenta', desde: 'crear/lista', hacia: 'valor', explicacion: 'Lo guarda en el miembro.' },
    {
      tipo: 'necesita',
      desde: 'crear',
      hacia: 'clase',
      explicacion: 'Se llama igual que ella, y así sabe el compilador que es un constructor.',
    },
    {
      tipo: 'precede',
      desde: 'crear/lista',
      hacia: 'crear/cuerpo',
      explicacion: 'Los miembros están creados antes de que empiece el cuerpo.',
    },
  ],
  recorridos: [
    {
      id: 'crear-uno',
      titulo: 'Qué pasa con `IdUsuario{10}`',
      pasos: [
        { pieza: 'crear/explicit', texto: 'Has escrito el nombre del tipo, así que se puede usar.' },
        { pieza: 'crear/parametro', texto: '`v` vale 10.' },
        { pieza: 'crear/lista', texto: '`valor` se crea con un 10.' },
        { pieza: 'crear/cuerpo', texto: 'No hay nada más que hacer.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§11.4.8.2 y §9.2.4' }],
};

export default diseccion;
