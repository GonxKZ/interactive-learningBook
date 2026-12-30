import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::lock_guard<std::mutex>{cerrojo};
std::unique_lock<std::mutex>(cerrojo);
std::lock_guard<std::mutex> guardian{cerrojo};
`;

const diseccion: Diseccion = {
  id: 'dis-lock-guard-sin-nombre',
  titulo: 'Tres líneas que parecen echar el cerrojo',
  pregunta: '¿Hasta cuándo está echado el cerrojo en cada una?',
  gramatica: 'cpp',
  texto,
  seLee:
    'La primera crea un guardián temporal con el cerrojo. La segunda declara una variable llamada cerrojo. La tercera declara un guardián llamado guardian y le da el cerrojo.',
  tramos: {
    temporal: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 38 }],
    'temporal/tipo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 28 }],
    'temporal/llaves': [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 37 }],
    'temporal/final': [{ linea: 1, columna: 37, lineaFinal: 1, columnaFinal: 38 }],
    declaracion: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 39 }],
    'declaracion/tipo': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 29 }],
    'declaracion/nombre': [{ linea: 2, columna: 29, lineaFinal: 2, columnaFinal: 38 }],
    guardian: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 47 }],
    'guardian/tipo': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 28 }],
    'guardian/nombre': [{ linea: 3, columna: 29, lineaFinal: 3, columnaFinal: 37 }],
    'guardian/llaves': [{ linea: 3, columna: 37, lineaFinal: 3, columnaFinal: 46 }],
  },
  piezas: [
    {
      id: 'temporal',
      padre: null,
      nombre: 'Un guardián sin nombre',
      categoria: 'norma',
      queEs: 'Una expresión que crea un objeto temporal y no hace nada más con él.',
      porQue: 'Es la manera de escribir un objeto en medio de una cuenta, como en `f(std::string{"hola"})`.',
      detalle: ['Echa el cerrojo y lo abre en la misma línea. Lo que venga debajo va sin proteger.'],
      cita: { recurso: CPP23, lugar: '§6.7.7, párr. 4' },
    },
    {
      id: 'temporal/tipo',
      padre: 'temporal',
      nombre: 'El tipo',
      categoria: 'norma',
      queEs: 'La clase del guardián, para cerrojos de tipo `std::mutex`.',
      porQue: 'Un tipo seguido de llaves crea un objeto de ese tipo.',
    },
    {
      id: 'temporal/llaves',
      padre: 'temporal',
      nombre: '`{cerrojo}`',
      categoria: 'norma',
      queEs: 'Lo que recibe el constructor, que llama a `cerrojo.lock()`.',
      porQue: 'Hay que decirle al guardián qué cerrojo tiene que cuidar.',
      cita: { recurso: CPP23, lugar: '§33.6.5.2, párr. 2' },
    },
    {
      id: 'temporal/final',
      padre: 'temporal',
      nombre: 'El punto y coma',
      categoria: 'norma',
      queEs: 'El final de la expresión, donde mueren los temporales que haya creado.',
      porQue: 'Aquí se ejecuta el destructor, y el cerrojo se abre.',
      detalle: ['GCC y Clang avisan porque libstdc++ marca este constructor con `[[nodiscard]]`.'],
    },
    {
      id: 'declaracion',
      padre: null,
      nombre: 'Una variable nueva',
      categoria: 'norma',
      queEs: 'La declaración de un `std::unique_lock` que se llama `cerrojo` y que no cuida ningún cerrojo.',
      porQue: 'Si una línea puede ser una declaración o una expresión, C++ la toma por declaración.',
      detalle: ['Por ese motivo aquí no se echa nada, ni siquiera un instante.'],
      cita: { recurso: CPP23, lugar: '§8.9, párr. 1' },
    },
    {
      id: 'declaracion/tipo',
      padre: 'declaracion',
      nombre: 'El tipo',
      categoria: 'norma',
      queEs: '`std::unique_lock`, un guardián que se puede abrir antes de tiempo.',
      porQue: 'Se puede crear sin darle ningún cerrojo. Con `std::lock_guard` esta línea no compilaría.',
      sinElla: '`(cerrojo);` a secas nombraría el cerrojo de fuera y no haría nada.',
    },
    {
      id: 'declaracion/nombre',
      padre: 'declaracion',
      nombre: '`(cerrojo)`',
      categoria: 'norma',
      queEs: 'El nombre de la variable, entre unos paréntesis que sobran.',
      porQue: '`int (x);` es lo mismo que `int x;`. Hacen falta en `int (*p)[3]` y se permiten siempre.',
      detalle: ['Tapa al `cerrojo` de fuera hasta el final del bloque.'],
    },
    {
      id: 'guardian',
      padre: null,
      nombre: 'Un guardián con nombre',
      categoria: 'norma',
      queEs: 'La declaración de una variable, que dura hasta la llave que cierra el bloque.',
      porQue: 'Es la que se quería escribir. El cerrojo sigue echado hasta esa llave.',
      cita: { recurso: CPP23, lugar: '§33.6.5.2, párr. 1' },
    },
    {
      id: 'guardian/tipo',
      padre: 'guardian',
      nombre: 'El tipo',
      categoria: 'norma',
      queEs: 'El mismo de la primera línea.',
      porQue: 'Se puede abreviar. En `std::lock_guard guardian{cerrojo};` el compilador deduce `std::mutex`.',
    },
    {
      id: 'guardian/nombre',
      padre: 'guardian',
      nombre: '`guardian`',
      categoria: 'norma',
      queEs: 'Un nombre que no se va a usar en ninguna otra línea.',
      porQue: 'Con él, el objeto es una variable del bloque y no un temporal.',
      sinElla: 'Es la primera línea, y el cerrojo se abre en el punto y coma.',
    },
    {
      id: 'guardian/llaves',
      padre: 'guardian',
      nombre: '`{cerrojo}`',
      categoria: 'norma',
      queEs: 'El cerrojo que cuida, el de fuera.',
      porQue: 'Con llaves no se puede confundir con el nombre de una variable.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'temporal/llaves',
      hacia: 'temporal/tipo',
      explicacion: 'El constructor recibe el cerrojo y lo echa.',
    },
    {
      tipo: 'invalida',
      desde: 'temporal/final',
      hacia: 'temporal/tipo',
      explicacion: 'El guardián muere aquí, y su destructor abre el cerrojo.',
    },
    {
      tipo: 'equivale',
      desde: 'declaracion/nombre',
      hacia: 'guardian/nombre',
      explicacion: 'Los dos son el nombre de la variable que se declara. En la segunda línea no lo parece.',
    },
    {
      tipo: 'equivale',
      desde: 'guardian/tipo',
      hacia: 'temporal/tipo',
      explicacion:
        'Es la misma clase. Lo que cambia entre las dos líneas es que una le pone nombre al objeto.',
    },
    {
      tipo: 'describe',
      desde: 'declaracion/tipo',
      hacia: 'declaracion/nombre',
      explicacion:
        'Delante de un nombre, un tipo declara una variable, aunque el nombre vaya entre paréntesis.',
    },
    {
      tipo: 'alimenta',
      desde: 'guardian/llaves',
      hacia: 'guardian/nombre',
      explicacion: 'La variable nace con el cerrojo echado.',
    },
  ],
  recorridos: [
    {
      id: 'hasta-cuando',
      titulo: 'Hasta cuándo dura cada guardián',
      pasos: [
        { pieza: 'temporal/llaves', texto: 'El primero echa el cerrojo al construirse.' },
        { pieza: 'temporal/final', texto: 'Y lo abre en el punto y coma de esa misma línea.' },
        { pieza: 'declaracion/nombre', texto: 'En la segunda línea, `cerrojo` es el nombre de otra cosa.' },
        { pieza: 'declaracion', texto: 'Esa variable dura todo el bloque sin cuidar nada.' },
        { pieza: 'guardian/nombre', texto: 'En la tercera hay un nombre delante de las llaves.' },
        { pieza: 'guardian', texto: 'El cerrojo se abre en la llave que cierra el bloque.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§6.7.7, §8.9 y §33.6.5.2' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'CP.44' },
  ],
};

export default diseccion;
