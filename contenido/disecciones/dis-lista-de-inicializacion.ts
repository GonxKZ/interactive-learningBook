import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `class Tramo {
public:
    Tramo(int inicio, int largo)
        : inicio_{inicio}, largo_{largo}, fin_{inicio_ + largo_} {}

private:
    int inicio_;
    const int largo_;
    int fin_;
    int pasos_ = 0;
};
`;

const diseccion: Diseccion = {
  id: 'dis-lista-de-inicializacion',
  titulo: 'La lista de un constructor',
  pregunta: '¿De dónde saca cada miembro su primer valor, y en qué orden lo recibe?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un tramo se crea con un inicio y un largo. El miembro inicio_ nace con el inicio; largo_, con el largo; fin_, con la suma de los dos miembros anteriores, y pasos_, que no está en la lista, con el cero de su declaración. El cuerpo no hace nada más.',
  tramos: {
    parametros: [{ linea: 3, columna: 10, lineaFinal: 3, columnaFinal: 33 }],
    'dos-puntos': [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 10 }],
    lista: [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 65 }],
    'lista/inicio': [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 26 }],
    'lista/inicio/miembro': [{ linea: 4, columna: 11, lineaFinal: 4, columnaFinal: 18 }],
    'lista/inicio/valor': [{ linea: 4, columna: 18, lineaFinal: 4, columnaFinal: 26 }],
    'lista/largo': [{ linea: 4, columna: 28, lineaFinal: 4, columnaFinal: 41 }],
    'lista/fin': [{ linea: 4, columna: 43, lineaFinal: 4, columnaFinal: 65 }],
    'lista/fin/lee-inicio': [{ linea: 4, columna: 48, lineaFinal: 4, columnaFinal: 55 }],
    cuerpo: [{ linea: 4, columna: 66, lineaFinal: 4, columnaFinal: 68 }],
    'campo-inicio': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 17 }],
    'campo-largo': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 22 }],
    'campo-largo/const': [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 10 }],
    'campo-fin': [{ linea: 9, columna: 5, lineaFinal: 9, columnaFinal: 14 }],
    'campo-pasos': [{ linea: 10, columna: 5, lineaFinal: 10, columnaFinal: 20 }],
    'campo-pasos/valor-inicial': [{ linea: 10, columna: 16, lineaFinal: 10, columnaFinal: 19 }],
  },
  piezas: [
    {
      id: 'parametros',
      padre: null,
      nombre: 'Los parámetros',
      categoria: 'norma',
      queEs: 'Lo que hay que dar al crear un tramo, dónde empieza y cuánto mide.',
      porQue: 'Sin ellos no se podrían crear dos tramos distintos.',
      sinElla: 'La lista no tendría de dónde sacar los valores.',
    },
    {
      id: 'dos-puntos',
      padre: null,
      nombre: 'Los dos puntos',
      categoria: 'norma',
      queEs: 'Avisan de que detrás viene la lista de inicialización y no todavía el cuerpo.',
      porQue: 'Separan lo que recibe el constructor de lo que hace con los miembros.',
      detalle: ['Solo los constructores los llevan ahí. En otra función son un error.'],
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 1' },
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La lista de inicialización',
      ingles: 'member initializer list',
      categoria: 'norma',
      queEs: 'Un miembro y su primer valor, y otro, y otro, separados por comas.',
      porQue: 'Cuando se abre la llave del cuerpo ya es tarde para inicializar, porque los miembros existen.',
      sinElla: 'Este constructor no compila, porque `largo_` es `const` y se quedaría sin valor.',
      detalle: [
        'El orden en que se escribe no cambia nada. Los miembros nacen en el orden en que están declarados más abajo.',
      ],
      capitulo: 'inicializacion',
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 13' },
    },
    {
      id: 'lista/inicio',
      padre: 'lista',
      nombre: '`inicio_{inicio}`',
      categoria: 'norma',
      queEs: 'El miembro `inicio_` nace con el valor del parámetro `inicio`.',
      porQue: 'Es el dato con el que se ha pedido el tramo, y hay que guardarlo.',
      sinElla: '`inicio_` se quedaría sin inicializar, y la suma de `fin_` leería un valor cualquiera.',
    },
    {
      id: 'lista/inicio/miembro',
      padre: 'lista/inicio',
      nombre: '`inicio_`',
      categoria: 'norma',
      queEs: 'Delante de las llaves va el nombre de lo que se inicializa, que aquí es un miembro.',
      porQue: 'Dice cuál de ellos se está inicializando.',
      detalle: [
        'El guion bajo del final es una costumbre para distinguir el miembro del parámetro. Podrían llamarse igual, porque el compilador sabe que fuera de las llaves no cabe un parámetro.',
      ],
    },
    {
      id: 'lista/inicio/valor',
      padre: 'lista/inicio',
      nombre: '`{inicio}`',
      categoria: 'norma',
      queEs: 'Dentro de las llaves va una expresión. Aquí es el parámetro.',
      porQue: 'Con llaves, el compilador protesta si al convertir el valor se puede perder una parte.',
      capitulo: 'inicializacion',
    },
    {
      id: 'lista/largo',
      padre: 'lista',
      nombre: '`largo_{largo}`',
      categoria: 'norma',
      queEs: 'Da su valor a un miembro que después no se podrá cambiar.',
      porQue: 'Un miembro `const` solo puede recibir un valor al nacer. La lista es ese momento.',
      sinElla: 'GCC dice «uninitialized const member» y no compila.',
    },
    {
      id: 'lista/fin',
      padre: 'lista',
      nombre: '`fin_{inicio_ + largo_}`',
      categoria: 'norma',
      queEs: 'Calcula un miembro con otros dos que acaban de nacer.',
      porQue:
        'La expresión puede ser cualquiera, y dentro de ella ya se pueden leer los miembros anteriores.',
      detalle: ['Con los parámetros, `inicio + largo`, daría lo mismo y no dependería del orden.'],
    },
    {
      id: 'lista/fin/lee-inicio',
      padre: 'lista/fin',
      nombre: '`inicio_`, leído',
      categoria: 'norma',
      queEs: 'Aquí no se inicializa. Se lee el valor que ya tiene.',
      porQue: 'Funciona porque `inicio_` está declarado antes que `fin_`.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Está vacío. Todo lo que había que hacer lo ha hecho la lista.',
      porQue: 'Aquí irían las comprobaciones, con los miembros ya puestos.',
      detalle: ['Escribir `fin_ = …` dentro le daría un segundo valor, no el primero.'],
    },
    {
      id: 'campo-inicio',
      padre: null,
      nombre: '`int inicio_;`',
      categoria: 'norma',
      queEs: 'El primer miembro declarado, y por eso el primero que nace.',
      porQue: 'Guarda dónde empieza el tramo.',
      sinElla: '`fin_` no tendría qué sumar.',
    },
    {
      id: 'campo-largo',
      padre: null,
      nombre: '`const int largo_;`',
      categoria: 'norma',
      queEs: 'El segundo miembro. Una vez creado el tramo, su largo ya no cambia.',
      porQue: 'Con `const` es el compilador quien impide cambiarlo, también a las funciones de la clase.',
      sinElla: '`fin_` no tendría qué sumar.',
    },
    {
      id: 'campo-largo/const',
      padre: 'campo-largo',
      nombre: '`const`',
      categoria: 'norma',
      queEs: 'Prohíbe darle otro valor después del primero.',
      porQue: 'Es lo que obliga a que esté en la lista.',
      detalle: [
        'Tiene un precio. Un tramo no se le puede asignar a otro, porque habría que cambiarle el largo.',
      ],
    },
    {
      id: 'campo-fin',
      padre: null,
      nombre: '`int fin_;`',
      categoria: 'norma',
      queEs: 'El tercero. Nace cuando los otros dos ya tienen valor.',
      porQue: 'Está debajo de los dos que necesita.',
      detalle: [
        'Si se subiera al principio de la clase, la misma lista leería dos miembros sin inicializar.',
      ],
    },
    {
      id: 'campo-pasos',
      padre: null,
      nombre: '`int pasos_ = 0;`',
      categoria: 'norma',
      queEs: 'Un miembro que la lista no nombra.',
      porQue: 'Empieza siempre igual, así que no hace falta pedirlo ni repetirlo en cada constructor.',
    },
    {
      id: 'campo-pasos/valor-inicial',
      padre: 'campo-pasos',
      nombre: '`= 0`',
      ingles: 'default member initializer',
      categoria: 'norma',
      queEs: 'El valor con el que nace si ningún constructor dice otra cosa.',
      porQue: 'Si la lista lo nombrara, valdría el de la lista y este no se usaría.',
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 9 y 10' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'dos-puntos',
      hacia: 'lista',
      explicacion: 'Todo lo que hay entre ellos y la llave del cuerpo son inicializaciones.',
    },
    {
      tipo: 'alimenta',
      desde: 'parametros',
      hacia: 'lista/inicio/valor',
      explicacion: 'El primer número que se da al crear el tramo llega aquí.',
    },
    {
      tipo: 'alimenta',
      desde: 'parametros',
      hacia: 'lista/largo',
      explicacion: 'El segundo número es el largo.',
    },
    {
      tipo: 'alimenta',
      desde: 'lista/inicio',
      hacia: 'campo-inicio',
      explicacion: 'Es su primer valor.',
    },
    {
      tipo: 'describe',
      desde: 'lista/inicio/miembro',
      hacia: 'campo-inicio',
      explicacion: 'Es su nombre, tal como está declarado más abajo.',
    },
    {
      tipo: 'alimenta',
      desde: 'lista/largo',
      hacia: 'campo-largo',
      explicacion: 'Es su primer valor y también el último.',
    },
    {
      tipo: 'alimenta',
      desde: 'lista/fin',
      hacia: 'campo-fin',
      explicacion: 'La suma, hecha en el momento de nacer.',
    },
    {
      tipo: 'necesita',
      desde: 'lista/fin/lee-inicio',
      hacia: 'campo-inicio',
      explicacion: 'Lee el miembro, así que tiene que haber nacido antes.',
    },
    {
      tipo: 'necesita',
      desde: 'campo-largo/const',
      hacia: 'lista/largo',
      explicacion: 'Un miembro `const` no admite que se le dé el valor en el cuerpo.',
    },
    {
      tipo: 'precede',
      desde: 'campo-inicio',
      hacia: 'campo-fin',
      explicacion: 'Está declarado antes, y eso es lo que decide el orden.',
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 13.3' },
    },
    {
      tipo: 'precede',
      desde: 'lista',
      hacia: 'cuerpo',
      explicacion: 'El cuerpo no empieza hasta que todos los miembros tienen valor.',
      cita: { recurso: CPP23, lugar: '§11.9.3, párr. 13.4' },
    },
    {
      tipo: 'alimenta',
      desde: 'campo-pasos/valor-inicial',
      hacia: 'campo-pasos',
      explicacion: 'Como la lista no lo nombra, se usa este 0.',
    },
  ],
  recorridos: [
    {
      id: 'nacer',
      titulo: 'Cómo nace `Tramo{100, 5}`',
      pasos: [
        { pieza: 'parametros', texto: 'Llegan un 100 y un 5.' },
        { pieza: 'lista/inicio', texto: '`inicio_` está declarado el primero, y nace con el 100.' },
        { pieza: 'lista/largo', texto: 'Después nace `largo_`, con el 5. Ya no cambiará.' },
        { pieza: 'lista/fin', texto: '`fin_` lee los dos miembros y nace con 105.' },
        { pieza: 'campo-pasos/valor-inicial', texto: '`pasos_` toma el 0 de su declaración.' },
        {
          pieza: 'cuerpo',
          texto: 'Se abre la llave con los cuatro miembros hechos, y no queda nada por hacer.',
        },
      ],
    },
    {
      id: 'por-que-funciona',
      titulo: 'Por qué la suma no lee basura',
      pasos: [
        { pieza: 'lista/fin/lee-inicio', texto: 'La suma necesita `inicio_`, el miembro.' },
        { pieza: 'campo-inicio', texto: 'Está declarado el primero, así que ya ha nacido.' },
        {
          pieza: 'campo-fin',
          texto:
            'Si esta línea estuviera arriba del todo, `fin_` nacería antes y leería un miembro sin valor.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§11.9.3' }],
};

export default diseccion;
