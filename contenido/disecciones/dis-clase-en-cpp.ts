import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `class Particula {
public:
    Particula(std::string nombre, int v) : nombre_{nombre}, v_{v} {
        std::println("nace {}", nombre_);
    }

    ~Particula() {
        std::println("muere {}", nombre_);
    }

    void mover() { x_ = x_ + v_; }
    int x() const { return x_; }

private:
    std::string nombre_;
    int x_ = 0;
    int v_;
};
`;

const diseccion: Diseccion = {
  id: 'dis-clase-en-cpp',
  titulo: 'Una clase de C++, signo a signo',
  pregunta: '¿Qué ocurre al crear una partícula, qué se puede hacer con ella y qué ocurre al final?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Particula es una clase. Se crea con un nombre y una velocidad, avisa al nacer y al morir, se puede mover, dice en qué posición está sin cambiar nada, y guarda dentro, sin que nadie más los toque, su nombre, su posición y su velocidad.',
  tramos: {
    cabecera: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 16 }],
    publico: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 8 }],
    constructor: [{ linea: 3, columna: 5, lineaFinal: 5, columnaFinal: 6 }],
    'constructor/parametros': [{ linea: 3, columna: 14, lineaFinal: 3, columnaFinal: 41 }],
    'constructor/lista': [{ linea: 3, columna: 42, lineaFinal: 3, columnaFinal: 66 }],
    'constructor/cuerpo': [{ linea: 3, columna: 67, lineaFinal: 5, columnaFinal: 6 }],
    destructor: [{ linea: 7, columna: 5, lineaFinal: 9, columnaFinal: 6 }],
    'destructor/tilde': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 6 }],
    mover: [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 35 }],
    consulta: [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 33 }],
    'consulta/const': [{ linea: 12, columna: 13, lineaFinal: 12, columnaFinal: 18 }],
    privado: [{ linea: 14, columna: 1, lineaFinal: 14, columnaFinal: 9 }],
    'campo-nombre': [{ linea: 15, columna: 5, lineaFinal: 15, columnaFinal: 25 }],
    'campo-x': [{ linea: 16, columna: 5, lineaFinal: 16, columnaFinal: 16 }],
    'campo-x/valor-inicial': [{ linea: 16, columna: 12, lineaFinal: 16, columnaFinal: 15 }],
    'campo-v': [{ linea: 17, columna: 5, lineaFinal: 17, columnaFinal: 12 }],
  },
  piezas: [
    {
      id: 'cabecera',
      padre: null,
      nombre: '`class Particula`',
      categoria: 'norma',
      queEs: 'El principio de la declaración de un tipo nuevo, que a partir de aquí se llama `Particula`.',
      porQue:
        'Junta los datos de una partícula con las funciones que los usan. Con `struct` se podría escribir lo mismo. Cambia lo que es público y privado mientras no se diga nada.',
      sinElla: 'Sin el tipo no hay nada que construir, mover ni destruir.',
      detalle: [
        'Lo que se declara en una `class` antes del primer `public:` es privado. En una `struct` es público.',
      ],
      termino: 'clase',
      capitulo: 'clases',
      cita: { recurso: CPP23, lugar: '§11.8.1, párr. 3' },
    },
    {
      id: 'publico',
      padre: null,
      nombre: '`public:`',
      categoria: 'norma',
      queEs: 'Desde aquí hasta el siguiente aviso, lo que se declara se puede usar desde cualquier parte.',
      porQue: 'Es lo que la clase ofrece a los demás, crear una partícula, moverla y preguntarle dónde está.',
      sinElla: 'Todo sería privado y `main` no podría ni crear una partícula.',
      capitulo: 'clases',
    },
    {
      id: 'constructor',
      padre: null,
      nombre: 'El constructor',
      ingles: 'constructor',
      categoria: 'norma',
      queEs:
        'La función que se ejecuta al crear una partícula. Se llama como el tipo y no dice qué devuelve.',
      porQue:
        'Garantiza que no exista una partícula sin nombre ni velocidad, porque obliga a darlos al crearla.',
      sinElla: 'Habría que rellenar los campos después, uno a uno, y alguno se quedaría sin valor.',
      termino: 'constructor',
      capitulo: 'construir-y-destruir',
      cita: { recurso: CPP23, lugar: '§11.4.5.1, párr. 2' },
    },
    {
      id: 'constructor/parametros',
      padre: 'constructor',
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: 'Lo que hay que dar al crear una partícula, un texto y un entero.',
      porQue: 'En `Particula p1{"p1", 3}`, el texto `"p1"` llega a `nombre` y el 3, a `v`.',
    },
    {
      id: 'constructor/lista',
      padre: 'constructor',
      nombre: 'La lista de inicialización',
      ingles: 'member initializer list',
      categoria: 'norma',
      queEs:
        'Qué valor toma cada campo al nacer. `nombre_{nombre}` da al campo `nombre_` el valor del parámetro `nombre`.',
      porQue:
        'Cuando empieza el cuerpo del constructor, los campos ya existen. La lista les da su primer valor antes de ese momento.',
      detalle: [
        'Los campos se inicializan en el orden en que están declarados en la clase, aunque la lista los ponga en otro. GCC avisa si no coinciden.',
      ],
      capitulo: 'inicializacion',
      cita: { recurso: CPP23, lugar: '§11.9.3' },
    },
    {
      id: 'constructor/cuerpo',
      padre: 'constructor',
      nombre: 'El cuerpo del constructor',
      categoria: 'norma',
      queEs: 'Lo que se hace con los campos ya listos. Aquí solo escribe un aviso.',
      porQue: 'Sirve para ver en la salida en qué momento nace la partícula.',
    },
    {
      id: 'destructor',
      padre: null,
      nombre: 'El destructor',
      ingles: 'destructor',
      categoria: 'norma',
      queEs: 'La función que se ejecuta al morir la partícula. No tiene parámetros ni devuelve nada.',
      porQue: 'Es la ocasión de cerrar un archivo o liberar una memoria que el objeto tuviera a su cargo.',
      sinElla: 'La partícula moriría igual, sin avisar.',
      termino: 'destructor',
      capitulo: 'construir-y-destruir',
      cita: { recurso: CPP23, lugar: '§11.4.7' },
    },
    {
      id: 'destructor/tilde',
      padre: 'destructor',
      nombre: 'La virgulilla',
      categoria: 'norma',
      queEs: 'Delante del nombre del tipo, dice que esta función es el destructor.',
      porQue: 'El constructor ya se llama `Particula`, y había que distinguirlos.',
    },
    {
      id: 'mover',
      padre: null,
      nombre: '`mover()`',
      categoria: 'norma',
      queEs: 'Una función que cambia la partícula sobre la que se llama.',
      porQue: 'Es la única manera de mover una partícula desde fuera, porque `x_` es privado.',
      detalle: [
        '`x_` y `v_` son los de la partícula que iba delante del punto. Escrito entero sería `this->x_`.',
      ],
      termino: 'metodo',
      capitulo: 'clases',
    },
    {
      id: 'consulta',
      padre: null,
      nombre: '`x()`',
      categoria: 'norma',
      queEs: 'Una función que devuelve la posición y deja la partícula como estaba.',
      porQue: 'Quien usa la clase puede leer la posición sin poder escribirla.',
    },
    {
      id: 'consulta/const',
      padre: 'consulta',
      nombre: '`const`, detrás de los paréntesis',
      categoria: 'norma',
      queEs:
        'La promesa de que `x()` no cambia la partícula. Dentro de la función, los campos se leen y no se escriben.',
      porQue:
        'Con esa promesa se puede llamar a `x()` sobre una partícula declarada `const`. A `mover()`, no.',
      sinElla: 'Una partícula `const` no podría decir ni dónde está.',
      capitulo: 'type-id-y-const',
    },
    {
      id: 'privado',
      padre: null,
      nombre: '`private:`',
      categoria: 'norma',
      queEs: 'Desde aquí, lo que se declara solo lo pueden usar las funciones de la propia clase.',
      porQue: 'Si `p1.x_ = 1000` no compila, la única posición posible es la que resulta de mover.',
      sinElla:
        'Cualquier línea del programa podría cambiar la posición, y habría que mirarlas todas para saber quién ha sido.',
      capitulo: 'clases',
    },
    {
      id: 'campo-nombre',
      padre: null,
      nombre: '`nombre_`',
      categoria: 'norma',
      queEs: 'El campo que guarda el nombre, un texto de la biblioteca de C++.',
      porQue: 'Los avisos del constructor y del destructor lo escriben para saber de qué partícula hablan.',
      detalle: [
        'El guion bajo del final es una costumbre de quien escribe, para no confundirlo con el parámetro `nombre`.',
      ],
    },
    {
      id: 'campo-x',
      padre: null,
      nombre: '`x_`',
      categoria: 'norma',
      queEs: 'El campo que guarda la posición.',
      porQue: '`mover` lo cambia y `x()` lo devuelve.',
    },
    {
      id: 'campo-x/valor-inicial',
      padre: 'campo-x',
      nombre: 'El valor inicial',
      ingles: 'default member initializer',
      categoria: 'norma',
      queEs: 'El valor que toma `x_` si el constructor no dice otro.',
      porQue: 'Las partículas empiezan todas en 0, y así no hay que repetirlo en cada constructor.',
      sinElla: '`x_` nacería sin valor, porque la lista de inicialización no lo nombra.',
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 9 y 10' },
    },
    {
      id: 'campo-v',
      padre: null,
      nombre: '`v_`',
      categoria: 'norma',
      queEs: 'El campo que guarda la velocidad.',
      porQue: 'No tiene valor inicial aquí porque el constructor siempre le da uno.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'constructor/parametros',
      hacia: 'constructor/lista',
      explicacion:
        'Los valores que se dan al crear la partícula son los que la lista reparte por los campos.',
    },
    {
      tipo: 'alimenta',
      desde: 'constructor/lista',
      hacia: 'campo-nombre',
      explicacion: '`nombre_{nombre}` le da su primer valor.',
    },
    {
      tipo: 'alimenta',
      desde: 'constructor/lista',
      hacia: 'campo-v',
      explicacion: '`v_{v}` le da su primer valor.',
    },
    {
      tipo: 'alimenta',
      desde: 'campo-x/valor-inicial',
      hacia: 'campo-x',
      explicacion: 'Como la lista no nombra `x_`, se usa el 0 de su declaración.',
    },
    {
      tipo: 'precede',
      desde: 'constructor/lista',
      hacia: 'constructor/cuerpo',
      explicacion:
        'Los campos tienen valor antes de la primera línea del cuerpo, que por eso puede escribir el nombre.',
    },
    {
      tipo: 'precede',
      desde: 'constructor',
      hacia: 'destructor',
      explicacion: 'Entre los dos está toda la vida de la partícula.',
    },
    {
      tipo: 'controla',
      desde: 'mover',
      hacia: 'campo-x',
      explicacion: 'Es la función que cambia la posición.',
    },
    {
      tipo: 'controla',
      desde: 'consulta/const',
      hacia: 'consulta',
      explicacion: 'Impide que `x()` escriba en los campos. Si lo intentara, no compilaría.',
    },
    {
      tipo: 'protege',
      desde: 'privado',
      hacia: 'campo-x',
      explicacion: 'Desde fuera de la clase no se puede ni leer ni escribir.',
    },
    {
      tipo: 'necesita',
      desde: 'mover',
      hacia: 'publico',
      explicacion: '`main` la puede llamar porque está detrás de `public:`.',
    },
    {
      tipo: 'describe',
      desde: 'destructor/tilde',
      hacia: 'destructor',
      explicacion: 'Es lo único que lo distingue del nombre del constructor.',
    },
    {
      tipo: 'posee',
      desde: 'cabecera',
      hacia: 'campo-nombre',
      explicacion: 'Cada partícula lleva dentro su propio nombre.',
    },
  ],
  recorridos: [
    {
      id: 'una-vida',
      titulo: 'La vida de una partícula',
      pasos: [
        {
          pieza: 'constructor/parametros',
          texto: 'En `main` se escribe `Particula p1{"p1", 3}`. El texto y el 3 llegan a los parámetros.',
        },
        {
          pieza: 'constructor/lista',
          texto: 'La lista de inicialización los pasa a los campos `nombre_` y `v_`.',
        },
        {
          pieza: 'campo-x/valor-inicial',
          texto: '`x_`, que no está en la lista, toma el 0 de su declaración.',
        },
        { pieza: 'constructor/cuerpo', texto: 'Con los tres campos listos, el cuerpo escribe «nace p1».' },
        { pieza: 'mover', texto: '`p1.mover()` suma la velocidad a la posición.' },
        { pieza: 'consulta', texto: '`p1.x()` devuelve un 3 y no toca nada.' },
        {
          pieza: 'destructor',
          texto: 'Al cerrar la llave del bloque se ejecuta el destructor, que escribe «muere p1».',
        },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§11.4.5, §11.4.7, §11.8.1 y §11.9.3' }],
};

export default diseccion;
