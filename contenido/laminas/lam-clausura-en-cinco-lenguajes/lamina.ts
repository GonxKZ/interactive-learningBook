import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lua = {
  recurso: '06-2005-ierusalimschy-implementation-of-lua-5-0',
  lugar: 'pp. 8 y 9, figura 4',
};
const goetz = {
  recurso: '09-2013-goetz-translation-of-lambda-expressions',
  lugar: '«Lambda body desugaring»',
};
const rust = {
  recurso: '10-2026-the-rust-programming-language-print',
  lugar: 'cap. 13, «Capturing References or Moving Ownership»',
};
const python = { recurso: '09-2026-python-executionmodel', lugar: '§4.2.1' };

const lamina: Lamina = {
  id: 'lam-clausura-en-cinco-lenguajes',
  titulo: 'Dónde se guarda lo que recuerda una función',
  pregunta: '¿Qué hay dentro de la función, y qué hay fuera?',
  omite: [
    'Cada lenguaje guarda además cosas suyas que aquí no salen, como el nombre de la función o la cabecera de los objetos.',
    'C++ no está. Con `[n]` guarda lo mismo que Rust con `move`, y con `[&n]`, lo mismo que Rust sin él, solo que nadie comprueba que la variable siga ahí.',
    'Todas las funciones han capturado un solo entero. Con dos, en CPython habría dos celdas, y en los demás un campo más.',
  ],
  fuentes: [lua, goetz, rust, python],
  piezas: [
    {
      id: 'codigo',
      padre: null,
      nombre: 'El código',
      categoria: 'ilustracion',
      queEs: 'Las instrucciones de la función. Hay una sola copia, aunque se fabriquen mil funciones.',
      porQue: 'No cambia de una a otra. Por eso basta con que cada una guarde su dirección.',
    },
    {
      id: 'en-c',
      padre: null,
      nombre: 'C',
      categoria: 'ilustracion',
      queEs: 'Dos direcciones que van juntas porque alguien las ha puesto juntas.',
      porQue:
        'El lenguaje no sabe que forman una cosa. Es un acuerdo entre quien las guarda y quien las usa.',
    },
    {
      id: 'en-c/puntero',
      padre: 'en-c',
      nombre: 'Puntero a función',
      categoria: 'ilustracion',
      queEs: 'La dirección de las instrucciones, 8 bytes.',
      porQue: 'Permite llamar a una función sin saber cuál es.',
    },
    {
      id: 'en-c/contexto',
      padre: 'en-c',
      nombre: 'Puntero al contexto',
      categoria: 'ilustracion',
      queEs: 'Un `void *`. Solo la función sabe qué hay detrás.',
      porQue: 'La llamada tiene que pasarlo como argumento.',
      sinElla: 'La función solo podría usar sus parámetros y las variables globales.',
    },
    {
      id: 'en-java',
      padre: null,
      nombre: 'Java',
      categoria: 'implementacion',
      queEs: 'Un objeto con un campo por cada valor capturado.',
      porQue: 'Implementa una interfaz de un solo método, y al llamarlo pasa sus campos al código.',
      cita: goetz,
    },
    {
      id: 'en-java/copia',
      padre: 'en-java',
      nombre: 'La copia',
      categoria: 'implementacion',
      queEs: 'El valor que tenía la variable al crear la lambda.',
      porQue: 'La variable no puede cambiar después, así que copia y original no se distinguen.',
    },
    {
      id: 'en-cpython',
      padre: null,
      nombre: 'CPython',
      categoria: 'implementacion',
      queEs: 'Un objeto función, una tupla con sus celdas y una celda por variable.',
      porQue: 'La función apunta a la tupla, y la tupla a las celdas.',
      cita: python,
    },
    {
      id: 'en-cpython/tupla',
      padre: 'en-cpython',
      nombre: 'La tupla de celdas',
      categoria: 'implementacion',
      queEs: '`__closure__`, con una entrada por cada variable libre.',
      porQue: 'Las guarda en el orden que dice el código, y así se llega a cada una por su número.',
    },
    {
      id: 'en-cpython/celda',
      padre: 'en-cpython',
      nombre: 'La celda',
      ingles: 'cell',
      categoria: 'implementacion',
      queEs: 'Un objeto con una referencia dentro. Es la variable.',
      porQue: 'Dos funciones que comparten la celda comparten la variable.',
      sinElla: 'Cada función tendría su copia, y no vería lo que cambia la otra.',
    },
    {
      id: 'en-rust',
      padre: null,
      nombre: 'Rust',
      categoria: 'implementacion',
      queEs: 'Un valor cuyos únicos campos son lo capturado.',
      porQue: 'Su tipo ya dice qué código le toca, así que no hace falta guardar la dirección.',
      cita: rust,
    },
    {
      id: 'en-rust/prestado',
      padre: 'en-rust',
      nombre: 'Lo prestado',
      categoria: 'implementacion',
      queEs: 'La dirección de una variable de otro.',
      porQue: 'El compilador comprueba que la variable siga ahí mientras exista la clausura.',
    },
    {
      id: 'en-rust/llevado',
      padre: 'en-rust',
      nombre: 'Lo que se lleva',
      categoria: 'implementacion',
      queEs: 'El valor entero, con `move`.',
      porQue: 'La clausura puede durar más que la función que la creó.',
    },
    {
      id: 'en-lua',
      padre: null,
      nombre: 'Lua, clox y L',
      categoria: 'implementacion',
      queEs: 'Una función con referencias a *upvalues*.',
      porQue: 'La variable empieza en la pila y solo se muda si hace falta.',
      cita: lua,
    },
    {
      id: 'en-lua/abierto',
      padre: 'en-lua',
      nombre: 'El *upvalue* abierto',
      ingles: 'open upvalue',
      categoria: 'implementacion',
      queEs: 'Guarda la dirección de una ranura de la pila.',
      porQue: 'Mientras la función de fuera sigue en marcha, la variable está donde siempre.',
      cita: lua,
    },
    {
      id: 'en-lua/cerrado',
      padre: 'en-lua',
      nombre: 'El *upvalue* cerrado',
      ingles: 'closed upvalue',
      categoria: 'implementacion',
      queEs: 'El mismo objeto, con el valor ya dentro.',
      porQue:
        'Se cierra cuando la variable sale de su ámbito, por ejemplo al volver la función de fuera. Quien lo usa no nota la diferencia.',
      cita: lua,
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'en-c/puntero', hacia: 'codigo', explicacion: 'Es su dirección.' },
    { tipo: 'alimenta', desde: 'en-c/contexto', hacia: 'codigo', explicacion: 'Se pasa como argumento.' },
    { tipo: 'alimenta', desde: 'en-java/copia', hacia: 'codigo', explicacion: 'Se pasa como argumento.' },
    {
      tipo: 'apunta',
      desde: 'en-cpython/tupla',
      hacia: 'en-cpython/celda',
      explicacion: 'Una por variable.',
    },
    {
      tipo: 'alimenta',
      desde: 'en-cpython/celda',
      hacia: 'codigo',
      explicacion: 'El código la abre cada vez que lee la variable.',
    },
    {
      tipo: 'alimenta',
      desde: 'en-rust/prestado',
      hacia: 'codigo',
      explicacion: 'Se llega al valor por su dirección.',
    },
    {
      tipo: 'alimenta',
      desde: 'en-rust/llevado',
      hacia: 'codigo',
      explicacion: 'El valor está en la propia clausura.',
    },
    {
      tipo: 'transforma',
      desde: 'en-lua/abierto',
      hacia: 'en-lua/cerrado',
      explicacion: 'Cuando la variable sale de su ámbito, el valor se copia dentro.',
    },
    {
      tipo: 'alimenta',
      desde: 'en-lua/cerrado',
      hacia: 'codigo',
      explicacion: 'Desde entonces se lee de aquí.',
    },
    {
      tipo: 'equivale',
      desde: 'en-cpython/celda',
      hacia: 'en-lua/cerrado',
      explicacion:
        'Un objeto aparte, con la variable dentro y compartido por todas las funciones que la usan.',
    },
  ],
  recorridos: [
    {
      id: 'copiar-o-compartir',
      titulo: 'Copiar o compartir',
      pasos: [
        {
          pieza: 'en-java/copia',
          texto: 'Java copia. Se lo puede permitir porque prohíbe cambiar la variable.',
        },
        {
          pieza: 'en-rust/llevado',
          texto:
            'Rust, con `move`, también se queda el valor. Y la clausura lo puede cambiar, porque es la única que lo tiene.',
        },
        {
          pieza: 'en-cpython/celda',
          texto: 'CPython comparte. Quien tenga la celda ve los cambios de los demás.',
        },
        {
          pieza: 'en-lua/abierto',
          texto: 'Lua también comparte, y mientras puede deja la variable en la pila.',
        },
        { pieza: 'en-c/contexto', texto: 'En C decides tú, y nadie comprueba si has acertado.' },
      ],
    },
  ],
};

export default lamina;
