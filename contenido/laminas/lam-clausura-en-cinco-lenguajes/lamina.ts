import type { Lamina } from '#dominio/anatomia/lamina.ts';

const LUA = '06-2005-ierusalimschy-implementation-of-lua-5-0';
const lua = { recurso: LUA, lugar: '§5, pp. 8 a 10' };
const historiaDeLua = {
  recurso: '05-2007-ierusalimschy-et-al-hopl3-evolution-of-lua',
  lugar: '§6.6, pp. 14 y 15',
};
const goetz = {
  recurso: '09-2013-goetz-translation-of-lambda-expressions',
  lugar: '«Desugaring example -- lambdas capturing immutable values»',
};
const jls = { recurso: '09-2026-jls27', lugar: '§15.27.2, p. 734' };
const python = { recurso: '08-guide-2026-python-datamodel', lugar: '«function.__closure__»' };
const nombres = { recurso: '09-2026-python-executionmodel', lugar: '§4.2.1' };
const rust = {
  recurso: '10-2026-the-rust-programming-language-print',
  lugar: 'cap. 13, «Capturing References or Moving Ownership»',
};
const referencia = { recurso: '10-2026-the-rust-reference-print', lugar: '«Closure types»' };
const malloc = { recurso: '04-especificacion-2025-man3-malloc', lugar: '«free()»' };
const nystrom = { recurso: '06-2021-nystrom-crafting-interpreters-25-closures', lugar: '§25.2 a §25.4' };
const gcc = { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§6.12.4, p. 797' };
const hilos = { recurso: '03-libro-2023-ostep-27-threads-api', lugar: 'pp. 2 y 10' };

const lamina: Lamina = {
  id: 'lam-clausura-en-cinco-lenguajes',
  titulo: 'Dónde se guarda lo que recuerda una función',
  pregunta: '¿Qué hay dentro de la función, y qué hay fuera?',
  omite: [
    'Cada lenguaje guarda además cosas suyas que aquí no salen, como el nombre de la función o la cabecera de los objetos.',
    'C++ no está. Con `[n]` guarda una copia, como Rust con `move`. Con `[&n]`, una dirección que nadie comprueba, como C.',
    'En C y en Rust la función puede estar en la pila de quien la use. Aquí está siempre en el mismo escalón, para poder comparar.',
  ],
  fuentes: [lua, historiaDeLua, nystrom, goetz, jls, python, nombres, rust, referencia, malloc, gcc, hilos],
  piezas: [
    {
      id: 'codigo',
      padre: null,
      nombre: 'El código',
      categoria: 'ilustracion',
      queEs: 'Las instrucciones de la función. Hay una sola copia, aunque se fabriquen mil funciones.',
      porQue: 'No cambia de una a otra, así que a cada una le basta con saber dónde está.',
      capitulo: 'interprete',
    },
    {
      id: 'marco',
      padre: null,
      nombre: 'El marco de quien la crea',
      categoria: 'ilustracion',
      queEs:
        'El trozo de pila de la llamada a `contador`, con sus variables. Se va cuando la llamada vuelve.',
      porQue: 'La función que ha creado puede seguir usándose después, y necesita su `n`.',
      termino: 'marco-de-llamada',
      capitulo: 'llamadas-y-pila',
    },
    {
      id: 'en-c',
      padre: null,
      nombre: 'C',
      categoria: 'ilustracion',
      queEs: 'Dos direcciones que van juntas porque alguien las ha puesto en una estructura.',
      porQue:
        'El lenguaje no sabe que forman una función. Es un acuerdo entre quien las guarda y quien las usa.',
      capitulo: 'funciones',
    },
    {
      id: 'en-c/puntero',
      padre: 'en-c',
      nombre: 'La dirección del código',
      ingles: 'function pointer',
      categoria: 'ilustracion',
      queEs: 'Dónde empiezan las instrucciones de la función. Son 8 bytes.',
      porQue: 'Permite llamar a una función sin saber cuál es.',
      termino: 'puntero-a-funcion',
    },
    {
      id: 'en-c/contexto',
      padre: 'en-c',
      nombre: 'El contexto',
      ingles: 'context',
      categoria: 'ilustracion',
      queEs: 'La dirección de lo que la función recuerda, sin decir de qué tipo es.',
      porQue: 'En cada llamada hay que pasárselo como un argumento más.',
      sinElla: 'La función solo podría usar sus parámetros y las variables globales.',
      capitulo: 'errores-de-memoria',
      cita: malloc,
    },
    {
      id: 'en-java',
      padre: null,
      nombre: 'Java',
      categoria: 'implementacion',
      queEs: 'Un objeto con un campo por cada variable capturada.',
      porQue: 'Se le llama por el único método de su interfaz, y ese método pasa los campos al código.',
      capitulo: 'jvm',
      cita: goetz,
    },
    {
      id: 'en-java/copia',
      padre: 'en-java',
      nombre: 'La copia',
      categoria: 'implementacion',
      queEs: 'El valor que tenía la variable al crear la lambda.',
      porQue: 'La variable no puede cambiar después, así que la copia y ella no se distinguen.',
      cita: jls,
    },
    {
      id: 'en-cpython',
      padre: null,
      nombre: 'CPython',
      categoria: 'implementacion',
      queEs: 'Un objeto función con la dirección de una tupla, que lleva a las celdas.',
      porQue: 'La función no guarda valores. Guarda cómo llegar a las variables.',
      capitulo: 'cpython-en-marcha',
      cita: nombres,
    },
    {
      id: 'en-cpython/tupla',
      padre: 'en-cpython',
      nombre: 'La tupla de celdas',
      categoria: 'implementacion',
      queEs: 'Una casilla por cada variable de fuera que usa la función.',
      porQue: 'Van en un orden fijo, y las instrucciones llegan a cada una por su número.',
      cita: python,
    },
    {
      id: 'en-cpython/celda',
      padre: 'en-cpython',
      nombre: 'La celda',
      ingles: 'cell',
      categoria: 'implementacion',
      queEs: 'Un objeto con un solo hueco. La variable está ahí desde el principio.',
      porQue: 'Dos funciones que llevan la misma celda usan la misma variable.',
      sinElla: 'Cada función tendría su copia, y no vería lo que cambia la otra.',
      capitulo: 'pyobject',
      cita: python,
    },
    {
      id: 'en-lua',
      padre: null,
      nombre: 'Lua, clox y L',
      categoria: 'implementacion',
      queEs: 'Una función con las direcciones de sus enlaces.',
      porQue: 'La variable empieza en la pila, y solo se muda si alguien la sigue necesitando.',
      capitulo: 'maquina-virtual',
      cita: lua,
    },
    {
      id: 'en-lua/enlace',
      padre: 'en-lua',
      nombre: 'El enlace',
      ingles: 'upvalue',
      categoria: 'implementacion',
      queEs:
        'Un objeto que primero guarda en qué ranura de la pila está la variable, y después, la variable.',
      porQue: 'Quien lo usa pregunta siempre al enlace, y no nota la mudanza.',
      termino: 'upvalue',
      cita: lua,
    },
    {
      id: 'en-rust',
      padre: null,
      nombre: 'Rust',
      categoria: 'implementacion',
      queEs: 'Un valor cuyos únicos campos son lo capturado.',
      porQue: 'Su tipo ya dice qué código le toca, así que no guarda su dirección.',
      capitulo: 'rasgos-en-rust',
      cita: referencia,
    },
    {
      id: 'en-rust/prestado',
      padre: 'en-rust',
      nombre: 'Lo prestado',
      ingles: 'borrow',
      categoria: 'implementacion',
      queEs: 'La dirección de una variable de otro.',
      porQue: 'El compilador comprueba que la variable siga ahí mientras se use la clausura.',
      termino: 'prestamo',
      capitulo: 'prestamos',
      cita: rust,
    },
    {
      id: 'en-rust/llevado',
      padre: 'en-rust',
      nombre: 'Lo que se lleva',
      ingles: 'move',
      categoria: 'implementacion',
      queEs: 'El valor entero, con `move`.',
      porQue: 'La clausura puede durar más que la función que la creó.',
      capitulo: 'propiedad-en-rust',
      cita: rust,
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'en-c/puntero', hacia: 'codigo', explicacion: 'Es su dirección.' },
    { tipo: 'alimenta', desde: 'en-c/contexto', hacia: 'codigo', explicacion: 'Va como argumento.' },
    { tipo: 'alimenta', desde: 'marco', hacia: 'en-java/copia', explicacion: 'De ahí sale la copia.' },
    { tipo: 'alimenta', desde: 'en-java/copia', hacia: 'codigo', explicacion: 'Va como argumento.' },
    { tipo: 'apunta', desde: 'en-cpython', hacia: 'en-cpython/tupla', explicacion: '`__closure__`.' },
    {
      tipo: 'apunta',
      desde: 'en-cpython/tupla',
      hacia: 'en-cpython/celda',
      explicacion: 'Una casilla por celda.',
    },
    {
      tipo: 'apunta',
      desde: 'marco',
      hacia: 'en-cpython/celda',
      explicacion: 'En CPython, quien la crea también pasa por la celda.',
    },
    { tipo: 'apunta', desde: 'en-lua', hacia: 'en-lua/enlace', explicacion: 'Uno por variable.' },
    {
      tipo: 'apunta',
      desde: 'en-lua/enlace',
      hacia: 'marco',
      explicacion: 'Mientras la llamada no vuelve, mira a su ranura.',
    },
    {
      tipo: 'equivale',
      desde: 'en-cpython/celda',
      hacia: 'en-lua/enlace',
      explicacion: 'Ya cerrado, es lo mismo: un objeto aparte con la variable dentro.',
    },
    {
      tipo: 'apunta',
      desde: 'en-rust/prestado',
      hacia: 'marco',
      explicacion: 'Con permiso del compilador.',
    },
    {
      tipo: 'equivale',
      desde: 'en-rust/prestado',
      hacia: 'en-c/contexto',
      explicacion: 'Las dos son una dirección. En C nadie mira si sigue valiendo.',
    },
    {
      tipo: 'equivale',
      desde: 'en-rust/llevado',
      hacia: 'en-java/copia',
      explicacion: 'Con un entero son lo mismo, una copia dentro de la propia función.',
    },
  ],
  recorridos: [
    {
      id: 'vuelve',
      titulo: 'Vuelve la función que las creó',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto:
            '`contador` vuelve y su marco se va de la pila. En C no se pierde nada, porque la `n` está en memoria pedida con `malloc`.',
        },
        {
          pieza: 'en-java/copia',
          texto: 'En Java se va la variable. En el objeto queda el 3 que se copió.',
        },
        {
          pieza: 'en-cpython/celda',
          texto: 'En CPython el marco solo tenía la dirección de la celda. El 3 no se ha movido.',
        },
        {
          pieza: 'en-lua/enlace',
          texto: 'En Lua el 3 estaba en la pila. Justo antes de irse el marco, pasa al enlace.',
        },
        {
          pieza: 'en-rust/llevado',
          texto:
            'En Rust, la que se lo llevó tiene el suyo. La otra apuntaba a la pila, y el compilador no la habría dejado salir.',
        },
      ],
    },
    {
      id: 'sin-capturar',
      titulo: 'Una función que no usa nada de fuera',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto: 'No hay contexto que guardar. En C el sitio sigue ahí, con una dirección nula.',
        },
        {
          pieza: 'en-java',
          texto:
            'En Java el objeto no tiene campos. Todos saldrían iguales, así que la máquina virtual hace uno y lo usa siempre.',
        },
        {
          pieza: 'en-cpython',
          texto:
            'En CPython no hay tupla ni celda. En su sitio pone `None`, y la `n` de `contador` es una variable como las demás.',
        },
        {
          pieza: 'en-lua',
          texto: 'En Lua no hay enlace. La variable está en la pila, y nadie ha pagado nada por ella.',
        },
        { pieza: 'en-rust', texto: 'En Rust no queda nada que guardar. Esta clausura mide 0 bytes.' },
      ],
    },
    {
      id: 'dos-variables',
      titulo: 'Una función que usa dos variables',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto:
            'Hay además una `m` que vale 4. En C crece la estructura de detrás, y la función sigue llevando una sola dirección.',
        },
        { pieza: 'en-java/copia', texto: 'En Java, el objeto tiene un campo más.' },
        {
          pieza: 'en-cpython/tupla',
          texto: 'En CPython hay otra celda, y una casilla más en la tupla para llegar a ella.',
        },
        { pieza: 'en-lua', texto: 'En Lua hay otro enlace. Cada uno mira a su ranura.' },
        {
          pieza: 'en-rust/llevado',
          texto: 'En Rust, otro campo. Con dos enteros de 4 bytes, la clausura mide 8.',
        },
      ],
    },
    {
      id: 'c-en-la-pila',
      titulo: 'En C, el contexto se queda en la pila',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto: 'Suponte que `contador` no llama a `malloc`, y da la dirección de una variable suya.',
        },
        {
          pieza: 'en-c/contexto',
          texto:
            'Vuelve. El 3 sigue escrito donde estaba, y si se llama ahora a la función da 4. Parece que está bien.',
        },
        {
          pieza: 'en-c/contexto',
          texto: 'Otra llamada ocupa ese sitio, y pone un 70 en una variable suya.',
        },
        {
          pieza: 'en-c/contexto',
          texto: 'Se llama otra vez a la función, y da 71. Ha cambiado una variable de otro.',
        },
      ],
    },
    {
      id: 'c-sin-liberar',
      titulo: 'En C, nadie llama a free',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto:
            'Se tira la estructura, y con ella la única dirección que quedaba. El bloque sigue apartado.',
        },
        {
          pieza: 'en-c/contexto',
          texto: 'Con otras dos funciones que acaben igual, son tres bloques que nadie puede liberar.',
        },
      ],
    },
    {
      id: 'c-dos-copias',
      titulo: 'En C, dos copias de la misma función',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto: 'Otra parte del programa se guarda una copia. Las dos llevan la misma dirección.',
        },
        {
          pieza: 'en-c/contexto',
          texto: 'Quien tenía la primera acaba y llama a `free`. La copia no se entera.',
        },
        {
          pieza: 'en-c/contexto',
          texto:
            'Alguien pide memoria, le toca ese bloque y guarda un 900. La copia lo tomaría por su cuenta, y daría 901.',
        },
      ],
    },
    {
      id: 'c-otro-contexto',
      titulo: 'En C, un contexto que no es el suyo',
      pasos: [
        {
          pieza: 'en-c/contexto',
          texto:
            'Pon en el contexto la dirección de un texto. El compilador no dice nada, porque un `void *` puede ser de cualquier cosa.',
        },
        {
          pieza: 'en-c/contexto',
          texto:
            '`suma` toma esos cuatro bytes por un entero y le suma 1. El primero era una `h`, y ahora es una `i`.',
        },
      ],
    },
    {
      id: 'java-la-copia',
      titulo: 'En Java, el 3 se copia',
      pasos: [
        { pieza: 'en-java/copia', texto: '`contador` tiene su `n`, y todavía no ha creado la lambda.' },
        {
          pieza: 'en-java/copia',
          texto: 'Al crearla, el 3 se copia en un campo del objeto. Nada une ya el uno con el otro.',
        },
        {
          pieza: 'en-java/copia',
          texto:
            'Suponte que después se pudiera escribir `n = 4`. Fuera habría un 4, y dentro seguiría el 3.',
        },
        {
          pieza: 'en-java/copia',
          texto: 'Por eso `javac` no compila un programa que lo haga. Es como si `n` llevara `final`.',
        },
      ],
    },
    {
      id: 'java-un-array',
      titulo: 'En Java, un array para poder cambiar',
      pasos: [
        {
          pieza: 'en-java/copia',
          texto: 'Ahora `n` es un array de un elemento, y lo que se copia en el campo es su dirección.',
        },
        {
          pieza: 'en-java/copia',
          texto: 'La lambda pone un 4 en el array. Las dos direcciones siguen siendo la misma.',
        },
        {
          pieza: 'en-java/copia',
          texto: 'Vuelve `contador`. El array está en el montón, y ahí sigue.',
        },
      ],
    },
    {
      id: 'python-comparten',
      titulo: 'En CPython, una suma y la otra lo ve',
      pasos: [
        {
          pieza: 'en-cpython/celda',
          texto: 'Se llama a `suma`. Por su tupla llega a la celda, y pone un 4.',
        },
        {
          pieza: 'en-cpython',
          texto: 'Se llama a `lee`. Su tupla es otra y la celda es la misma, así que da 4.',
        },
      ],
    },
    {
      id: 'python-otra-llamada',
      titulo: 'En CPython, se llama dos veces a contador',
      pasos: [
        {
          pieza: 'en-cpython',
          texto:
            'Deja `lee` a un lado y llama otra vez a `contador`. Sale otra `suma`, con el mismo código y una celda nueva.',
        },
        {
          pieza: 'en-cpython/celda',
          texto: 'Se llama dos veces a la primera, y va por 5. La segunda sigue en 3.',
        },
      ],
    },
    {
      id: 'python-se-sueltan',
      titulo: 'En CPython, se dejan de usar',
      pasos: [
        {
          pieza: 'en-cpython/celda',
          texto: 'Se borra `suma`, y su tupla se va con ella. A la celda todavía llega `lee`.',
        },
        {
          pieza: 'en-cpython/celda',
          texto: 'Se borra `lee`. A la celda ya no llega nadie, y se libera en ese momento.',
        },
      ],
    },
    {
      id: 'python-vacia',
      titulo: 'En CPython, una celda todavía vacía',
      pasos: [
        {
          pieza: 'en-cpython/celda',
          texto: 'Crea `lee` antes de darle valor a `n`. La celda ya está, y no tiene nada dentro.',
        },
        { pieza: 'en-cpython', texto: 'Si se la llama ahora, falla con un `NameError`.' },
        {
          pieza: 'en-cpython/celda',
          texto: 'Se ejecuta `n = 3`. La función es la misma de antes, y ahora da 3.',
        },
      ],
    },
    {
      id: 'lua-se-muda',
      titulo: 'En Lua, la variable se muda',
      pasos: [
        {
          pieza: 'en-lua/enlace',
          texto:
            '`contador` sigue en marcha y pone un 4 en su `n`. El enlace mira ahí, así que `lee` daría 4.',
        },
        {
          pieza: 'en-lua/enlace',
          texto: 'Vuelve. Antes de que se vaya su marco, el 4 se copia en el enlace.',
        },
        {
          pieza: 'en-lua/enlace',
          texto: 'Otra llamada deja un 70 en esa ranura. El enlace ya no mira a la pila.',
        },
        {
          pieza: 'en-lua/enlace',
          texto: 'Se llama a `suma`. Cambia lo que hay en el enlace, y `lee` lo ve.',
        },
      ],
    },
    {
      id: 'lua-dos-enlaces',
      titulo: 'En Lua, si cada función se hiciera su enlace',
      pasos: [
        {
          pieza: 'en-lua',
          texto:
            'Suponte que cada función se hace un enlace para ella. Los dos miran a la misma ranura, y nadie nota nada.',
        },
        { pieza: 'en-lua', texto: 'Vuelve `contador`, y cada enlace se queda con un 3.' },
        {
          pieza: 'en-lua',
          texto: '`suma` pone un 4 en el suyo. `lee` sigue viendo un 3, y ya no comparten nada.',
        },
      ],
    },
    {
      id: 'rust-no-sale',
      titulo: 'En Rust, una dirección que no puede salir',
      pasos: [
        {
          pieza: 'en-rust/prestado',
          texto:
            'Suponte que `contador` devuelve la que lleva `&n`. Al volver, esa dirección sería de un sitio que ya no es suyo.',
        },
        {
          pieza: 'en-rust/prestado',
          texto:
            'El compilador compara cuánto dura cada cosa, y no deja. Su mensaje propone escribir `move`.',
        },
      ],
    },
    {
      id: 'rust-prestada',
      titulo: 'En Rust, cambiar lo que está prestado',
      pasos: [
        {
          pieza: 'en-rust/prestado',
          texto:
            'Si a la clausura se la va a llamar después, escribir `n = 10` no compila. Cambiaría lo que ella tiene que leer.',
        },
        {
          pieza: 'en-rust/prestado',
          texto: 'Detrás de la última llamada, sí. El préstamo ha terminado.',
        },
      ],
    },
    {
      id: 'rust-un-entero',
      titulo: 'En Rust, move con un entero',
      pasos: [
        {
          pieza: 'en-rust/llevado',
          texto: 'Esta cuenta, y se la ha llamado dos veces. La suya va por 5, y fuera sigue habiendo un 3.',
        },
        {
          pieza: 'en-rust/llevado',
          texto: 'Se le suman 100 a la de fuera. Dentro sigue habiendo un 5. Son dos variables.',
        },
      ],
    },
    {
      id: 'rust-un-vector',
      titulo: 'En Rust, move con un vector',
      pasos: [
        {
          pieza: 'en-rust/llevado',
          texto:
            'Un `Vec` son tres números: una dirección, lo que cabe y lo que hay. Sus elementos están en el montón.',
        },
        {
          pieza: 'en-rust/llevado',
          texto:
            'Con `move`, los tres pasan a la clausura y los elementos no se tocan. Usar `v` fuera ya no compila.',
        },
      ],
    },
  ],
};

export default lamina;
