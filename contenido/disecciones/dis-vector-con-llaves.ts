import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::vector<int> a(3, 7);
std::vector<int> b{3, 7};
`;

const diseccion: Diseccion = {
  id: 'dis-vector-con-llaves',
  titulo: 'Los mismos dos números',
  pregunta: '¿A qué constructor llama cada línea?',
  gramatica: 'cpp',
  texto,
  seLee: 'A es un vector con tres sietes. B es un vector con un tres y un siete.',
  tramos: {
    tipo: [
      { linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 17 },
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 17 },
    ],
    parentesis: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 25 }],
    llaves: [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 25 }],
    nombres: [
      { linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 19 },
      { linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 19 },
    ],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: '`std::vector<int>`',
      categoria: 'norma',
      queEs: 'El tipo de las dos variables.',
      porQue: 'Tiene muchos constructores, y lo que hay detrás del nombre decide cuál se usa.',
      termino: 'constructor',
      cita: { recurso: CPP23, lugar: '§24.3.11.2' },
    },
    {
      id: 'parentesis',
      padre: null,
      nombre: 'Entre paréntesis',
      categoria: 'norma',
      queEs: 'Dos argumentos, cuántos y cuál.',
      porQue: 'Los paréntesis miran todos los constructores y eligen el que mejor encaja con dos enteros.',
      detalle: ['Es `vector(size_type n, const T& value)`.'],
      cita: { recurso: CPP23, lugar: '§9.4.1, párr. 16.6.2' },
    },
    {
      id: 'llaves',
      padre: null,
      nombre: 'Entre llaves',
      categoria: 'norma',
      queEs: 'Una lista con dos elementos.',
      porQue:
        'Las llaves prueban primero solo con los constructores que reciben una lista. Si alguno vale, no miran los demás.',
      detalle: [
        'Es `vector(initializer_list<T>)`.',
        'Con `std::vector<std::string> v{10};` un 10 no vale como texto, no hay ninguno que sirva y salen diez textos vacíos.',
      ],
      termino: 'inicializacion-de-lista',
      cita: { recurso: CPP23, lugar: '§12.2.2.8, párr. 1' },
    },
    {
      id: 'nombres',
      padre: null,
      nombre: '`a` y `b`',
      categoria: 'norma',
      queEs: 'Dos vectores distintos, de tamaño 3 y 2.',
      porQue: 'El tipo es el mismo, así que ningún compilador avisa si se quería el otro.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'parentesis', hacia: 'nombres', explicacion: '`a` tiene tres elementos.' },
    { tipo: 'controla', desde: 'llaves', hacia: 'nombres', explicacion: '`b` tiene dos.' },
    {
      tipo: 'compite',
      desde: 'llaves',
      hacia: 'parentesis',
      explicacion: 'Con llaves, el constructor de «cuántos y cuál» no llega a mirarse.',
    },
    { tipo: 'posee', desde: 'tipo', hacia: 'parentesis', explicacion: 'El constructor es suyo.' },
  ],
  recorridos: [
    {
      id: 'elegir',
      titulo: 'Cómo se elige con llaves',
      pasos: [
        { pieza: 'llaves', texto: 'Hay una lista que no está vacía.' },
        { pieza: 'tipo', texto: '`vector<int>` tiene un constructor que recibe una lista.' },
        { pieza: 'nombres', texto: 'Se usa ese, y `b` guarda los dos números.' },
        { pieza: 'parentesis', texto: 'Este ni se ha mirado.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.4.5, §12.2.2.8 y §24.3.11.2' }],
};

export default diseccion;
