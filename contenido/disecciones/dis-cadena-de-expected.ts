import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `std::expected<std::string, Fallo> direccion =
    a_numero(letras)
        .or_else(si_esta_vacio)
        .and_then(comprobar)
        .transform([](int puerto) { return "localhost:" + std::to_string(puerto); });
`;

const diseccion: Diseccion = {
  id: 'dis-cadena-de-expected',
  titulo: 'Pasos que se saltan solos cuando algo falla',
  pregunta: '¿Qué recibe cada paso, qué devuelve y cuándo no se ejecuta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Convierte las letras en un número. Si estaban vacías, usa el de siempre. Comprueba que vale y ponle delante el nombre de la máquina. Si algo ha fallado por el camino, quédate con el motivo.',
  tramos: {
    resultado: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 44 }],
    'resultado/valor': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 26 }],
    'resultado/fallo': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 33 }],
    convertir: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 21 }],
    arreglar: [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 32 }],
    comprobar: [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 29 }],
    transformar: [{ linea: 5, columna: 9, lineaFinal: 5, columnaFinal: 85 }],
    'transformar/funcion': [{ linea: 5, columna: 20, lineaFinal: 5, columnaFinal: 84 }],
  },
  piezas: [
    {
      id: 'resultado',
      padre: null,
      nombre: 'Lo que queda al final',
      categoria: 'norma',
      queEs: 'Un texto o un fallo.',
      porQue: 'El tipo dice las dos cosas que pueden salir.',
      termino: 'tipo-resultado',
    },
    {
      id: 'resultado/valor',
      padre: 'resultado',
      nombre: 'El tipo del valor',
      categoria: 'norma',
      queEs: 'Lo que se quería.',
      porQue: 'Ha empezado siendo un `int` y lo ha cambiado el último paso.',
    },
    {
      id: 'resultado/fallo',
      padre: 'resultado',
      nombre: 'El tipo del fallo',
      categoria: 'norma',
      queEs: 'El motivo por el que no hay valor.',
      porQue: 'Es el mismo en toda la cadena. `and_then` no compila si los pasos no coinciden.',
      cita: cpp23('§22.8.6.7, párr. 3'),
    },
    {
      id: 'convertir',
      padre: null,
      nombre: 'El primer paso',
      categoria: 'norma',
      queEs: 'Una función que devuelve un `expected<int, Fallo>`.',
      porQue: 'De aquí sale el objeto del que cuelga todo lo demás.',
    },
    {
      id: 'arreglar',
      padre: null,
      nombre: '`or_else`',
      categoria: 'norma',
      queEs: 'Se ejecuta solo si hay un fallo, y lo recibe.',
      porQue: 'Puede devolver un valor y arreglarlo, o devolver otro fallo.',
      sinElla: 'Un texto vacío sería un fallo como los demás.',
      cita: cpp23('§22.8.6.7, párr. 12'),
    },
    {
      id: 'comprobar',
      padre: null,
      nombre: '`and_then`',
      categoria: 'norma',
      queEs: 'Se ejecuta solo si hay valor, con una función que también puede fallar.',
      porQue: 'Lo que devuelve la función es ya un `expected`, y se queda tal cual.',
      cita: cpp23('§22.8.6.7, párr. 4'),
    },
    {
      id: 'transformar',
      padre: null,
      nombre: '`transform`',
      categoria: 'norma',
      queEs: 'Se ejecuta solo si hay valor, con una función que no puede fallar.',
      porQue: 'La función devuelve un texto a secas, y `transform` lo mete en un `expected`.',
      cita: cpp23('§22.8.6.7, párr. 20'),
    },
    {
      id: 'transformar/funcion',
      padre: 'transformar',
      nombre: 'Lo que se hace con el número',
      categoria: 'norma',
      queEs: 'Una lambda de `int` a texto.',
      porQue: 'No sabe nada de fallos. Cuando se la llama, seguro que hay un puerto.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'convertir',
      hacia: 'arreglar',
      explicacion: 'Le llega el número o el fallo.',
    },
    {
      tipo: 'alimenta',
      desde: 'arreglar',
      hacia: 'comprobar',
      explicacion: 'Pasa el número, venga de donde venga, o el fallo.',
    },
    { tipo: 'alimenta', desde: 'comprobar', hacia: 'transformar', explicacion: 'Pasa el puerto si vale.' },
    {
      tipo: 'alimenta',
      desde: 'transformar',
      hacia: 'resultado',
      explicacion: 'Deja un texto, o el primer fallo sin arreglar.',
    },
    {
      tipo: 'transforma',
      desde: 'transformar/funcion',
      hacia: 'resultado/valor',
      explicacion: 'Decide que el valor sea un texto.',
    },
    {
      tipo: 'compite',
      desde: 'arreglar',
      hacia: 'comprobar',
      explicacion: 'Uno mira los fallos y el otro, los valores.',
    },
    {
      tipo: 'describe',
      desde: 'resultado/fallo',
      hacia: 'convertir',
      explicacion: 'Todos los pasos hablan de los mismos fallos.',
    },
  ],
  recorridos: [
    {
      id: 'mal-escrito',
      titulo: 'Con «80a80»',
      pasos: [
        { pieza: 'convertir', texto: 'No es un número, y devuelve ese fallo.' },
        { pieza: 'arreglar', texto: 'Se ejecuta. No era un texto vacío, así que devuelve el mismo fallo.' },
        { pieza: 'comprobar', texto: 'No hay valor, y se salta.' },
        { pieza: 'transformar', texto: 'También se salta.' },
        { pieza: 'resultado/fallo', texto: 'Queda el motivo de la primera línea.' },
      ],
    },
    {
      id: 'vacio',
      titulo: 'Con un texto vacío',
      pasos: [
        { pieza: 'convertir', texto: 'Falla por estar vacío.' },
        { pieza: 'arreglar', texto: 'Ese sabe arreglarlo, y devuelve 8080.' },
        { pieza: 'comprobar', texto: 'Le llega un número como otro cualquiera.' },
        { pieza: 'resultado/valor', texto: 'Acaba en «localhost:8080».' },
      ],
    },
  ],
  fuentes: [cpp23('§22.8.6.7')],
};

export default diseccion;
