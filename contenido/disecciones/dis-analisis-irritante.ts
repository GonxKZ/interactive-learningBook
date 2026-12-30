import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `Partida d(Reloj());
Partida e{Reloj()};
`;

const diseccion: Diseccion = {
  id: 'dis-analisis-irritante',
  titulo: 'Dos líneas que se diferencian en un signo',
  pregunta: '¿Por qué la primera es una función?',
  gramatica: 'cpp',
  texto,
  seLee:
    'D es una función que recibe otra función, sin parámetros y que devuelve un Reloj, y devuelve una Partida. E es una Partida hecha con un Reloj.',
  tramos: {
    tipo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 8 }],
    nombre: [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 7 }],
    parentesis: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 19 }],
    'parentesis/reloj': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 18 }],
    llaves: [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 19 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: '`Partida`',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función `d`.',
      porQue: 'Se lee así porque lo que sigue es un declarador de función.',
      detalle: ['Quien lo escribió pensaba en el tipo de una variable.'],
      termino: 'declaracion',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`d`',
      categoria: 'norma',
      queEs: 'El nombre de la función.',
      porQue: 'Aquí solo se declara. El cuerpo no está en ningún sitio, y si nadie la llama no se nota.',
      detalle: ['Al escribir `d.jugar()` el compilador dice que `d` no es de una clase.'],
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Los paréntesis de fuera',
      categoria: 'norma',
      queEs: 'La lista de parámetros.',
      porQue: 'Si algo se puede leer como una declaración, la norma manda leerlo como una declaración.',
      sinElla: 'Sin esa regla, la misma línea tendría dos significados.',
      termino: 'analisis-mas-irritante',
      cita: { recurso: CPP23, lugar: '§9.3.3, párr. 1' },
    },
    {
      id: 'parentesis/reloj',
      padre: 'parentesis',
      nombre: '`Reloj()`',
      categoria: 'norma',
      queEs: 'Un parámetro sin nombre, del tipo «función sin parámetros que devuelve un `Reloj`».',
      porQue: 'Escrito en otro sitio crearía un `Reloj`. Donde se espera un parámetro, es un tipo.',
      detalle: [
        'Una función no se puede pasar entera, así que el parámetro es un puntero a función.',
        'Con otro par de paréntesis, `d((Reloj()))`, ya no puede ser un parámetro.',
      ],
      cita: { recurso: CPP23, lugar: '§9.3.4.6, párr. 5' },
    },
    {
      id: 'llaves',
      padre: null,
      nombre: 'Las llaves',
      categoria: 'norma',
      queEs: 'El valor inicial de `e`.',
      porQue: 'Una lista de parámetros no se escribe nunca con llaves, así que no hay duda.',
      detalle: ['`Reloj()` vuelve a ser aquí un objeto que se crea.'],
      termino: 'inicializacion-de-lista',
      cita: { recurso: CPP23, lugar: '§9.3.3, párr. 1, nota 1' },
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'tipo', hacia: 'nombre', explicacion: 'Es lo que se obtendría al llamarla.' },
    { tipo: 'controla', desde: 'parentesis', hacia: 'nombre', explicacion: 'Lo convierten en una función.' },
    {
      tipo: 'describe',
      desde: 'parentesis/reloj',
      hacia: 'nombre',
      explicacion: 'Dice qué habría que darle.',
    },
    {
      tipo: 'compite',
      desde: 'llaves',
      hacia: 'parentesis',
      explicacion: 'Quien escribe la primera línea quería la segunda.',
    },
  ],
  recorridos: [
    {
      id: 'como-lo-lee',
      titulo: 'Cómo lo lee el compilador',
      pasos: [
        { pieza: 'tipo', texto: '`Partida` es un tipo, así que empieza una declaración.' },
        { pieza: 'nombre', texto: 'Se va a llamar `d`.' },
        { pieza: 'parentesis', texto: 'Unos paréntesis detrás de un nombre pueden ser parámetros.' },
        { pieza: 'parentesis/reloj', texto: 'Y lo de dentro puede ser el tipo de uno. Entonces lo es.' },
        { pieza: 'llaves', texto: 'Con llaves no hay nada que decidir.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.3.3 y §9.4.1' }],
};

export default diseccion;
