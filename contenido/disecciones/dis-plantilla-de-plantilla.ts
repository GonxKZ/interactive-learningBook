import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const CPP17 = '07-spec-2017-wg21-cpp17-n4659';

const texto = `template <typename T, template <typename> class Contenedor>
class Pila {
    Contenedor<T> datos_;
};

Pila<int, std::vector> pila;
`;

const diseccion: Diseccion = {
  id: 'dis-plantilla-de-plantilla',
  titulo: 'Una plantilla que pide otra',
  pregunta: '¿Quién rellena el hueco del contenedor?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cualquier tipo T y cualquier plantilla Contenedor de un solo tipo hay una clase Pila, que guarda un Contenedor de T; pila es un objeto de la que sale con int y con la plantilla vector de la biblioteca.',
  tramos: {
    elemento: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    pide: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 59 }],
    'pide/forma': [{ linea: 1, columna: 32, lineaFinal: 1, columnaFinal: 42 }],
    'pide/palabra': [{ linea: 1, columna: 43, lineaFinal: 1, columnaFinal: 48 }],
    datos: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 18 }],
    relleno: [{ linea: 6, columna: 6, lineaFinal: 6, columnaFinal: 9 }],
    plantilla: [{ linea: 6, columna: 11, lineaFinal: 6, columnaFinal: 22 }],
  },
  piezas: [
    {
      id: 'elemento',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'El tipo de los elementos.',
      porQue: 'Se dice una sola vez, y la pila se lo pasa al contenedor.',
      sinElla: 'No se sabría de qué es la pila.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'pide',
      padre: null,
      nombre: '`template <typename> class Contenedor`',
      categoria: 'norma',
      queEs: 'Un hueco en el que va el nombre de una plantilla.',
      porQue: 'El `template` de dentro lo distingue de un tipo.',
      sinElla: 'Habría que dar el tipo entero, `std::vector<int>`, y repetir el `int`.',
      termino: 'parametro-plantilla-de-plantilla',
      cita: { recurso: N4950, lugar: '§13.2, párr. 1' },
    },
    {
      id: 'pide/forma',
      padre: 'pide',
      nombre: '`<typename>`',
      categoria: 'norma',
      queEs: 'Cuántos huecos tiene que tener la plantilla que se pase, y de qué clase.',
      porQue: 'Uno, y es un tipo. No lleva nombre porque no se usa.',
      sinElla: 'No se sabría cómo rellenarla.',
      detalle: [
        '`std::vector` tiene dos huecos. Vale porque el segundo tiene un valor por defecto, y eso cuenta desde C++17.',
      ],
      cita: { recurso: CPP17, lugar: '§17.3.3, párr. 3' },
    },
    {
      id: 'pide/palabra',
      padre: 'pide',
      nombre: '`class`',
      categoria: 'norma',
      queEs: 'La palabra que cierra la declaración del hueco.',
      porQue: 'Desde C++17 también puede ser `typename`. No quiere decir que haya que pasar una clase.',
    },
    {
      id: 'datos',
      padre: null,
      nombre: '`Contenedor<T>`',
      categoria: 'norma',
      queEs: 'El tipo que sale de rellenar la plantilla con `T`.',
      porQue:
        'Lo rellena la pila, y así no se puede pedir una pila de `int` guardada en un vector de `double`.',
      sinElla: 'La pila no guardaría nada.',
    },
    {
      id: 'relleno',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'El argumento para `T`, un tipo.',
      porQue: 'Llega a `datos_` a través de la pila.',
      sinElla: 'No se sabría de qué es la pila.',
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: '`std::vector`',
      categoria: 'norma',
      queEs: 'El argumento para `Contenedor`, una plantilla sin rellenar.',
      porQue: 'Con `std::vector<int>` no compilaría, porque eso ya es un tipo.',
      sinElla: 'No se sabría dónde guardar los elementos.',
      cita: { recurso: N4950, lugar: '§13.4.4, párr. 1' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'pide/forma',
      hacia: 'pide/palabra',
      explicacion: 'Es la clase de plantilla que se pide.',
    },
    { tipo: 'necesita', desde: 'datos', hacia: 'elemento', explicacion: 'Lo pone en el hueco.' },
    {
      tipo: 'necesita',
      desde: 'datos',
      hacia: 'pide/forma',
      explicacion: 'Tiene que haber un solo hueco que rellenar.',
    },
    { tipo: 'alimenta', desde: 'relleno', hacia: 'elemento', explicacion: '`T` es `int`.' },
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'pide', explicacion: '`Contenedor` es `std::vector`.' },
    { tipo: 'alimenta', desde: 'pide', hacia: 'datos', explicacion: 'Es la plantilla que se rellena.' },
  ],
  recorridos: [
    {
      id: 'quien-rellena',
      titulo: 'De los argumentos al vector de `int`',
      pasos: [
        { pieza: 'relleno', texto: 'Se pasa un tipo.' },
        { pieza: 'plantilla', texto: 'Y una plantilla, sin decir de qué.' },
        { pieza: 'pide/forma', texto: 'Se comprueba que se puede rellenar con un solo tipo.' },
        { pieza: 'datos', texto: 'La pila la rellena con su `T`, y sale `std::vector<int>`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.4.4' },
    { recurso: CPP17, lugar: '§17.3.3, párr. 3' },
  ],
};

export default diseccion;
