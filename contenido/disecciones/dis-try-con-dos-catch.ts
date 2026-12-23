import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `try {
    if (!archivo) throw std::runtime_error("no se abre");
    leer(archivo);
} catch (const std::bad_alloc&) {
    std::puts("no hay memoria");
} catch (const std::exception& e) {
    std::puts(e.what());
}
`;

const diseccion: Diseccion = {
  id: 'dis-try-con-dos-catch',
  titulo: 'Un intento y quien recoge lo que salga mal',
  pregunta: '¿Qué pasa con cada línea cuando algo lanza?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Prueba a leer el archivo. Si no está abierto, dilo. Si falta memoria, escribe eso, y si ha fallado cualquier otra cosa conocida, escribe lo que cuente ella.',
  tramos: {
    intento: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 6 }],
    'intento/lanzar': [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 57 }],
    'intento/objeto': [{ linea: 2, columna: 25, lineaFinal: 2, columnaFinal: 57 }],
    'intento/llamada': [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 18 }],
    memoria: [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 32 }],
    resto: [{ linea: 6, columna: 3, lineaFinal: 6, columnaFinal: 34 }],
    'resto/tipo': [{ linea: 6, columna: 10, lineaFinal: 6, columnaFinal: 31 }],
    'resto/nombre': [{ linea: 6, columna: 32, lineaFinal: 6, columnaFinal: 33 }],
    mensaje: [{ linea: 7, columna: 15, lineaFinal: 7, columnaFinal: 23 }],
  },
  piezas: [
    {
      id: 'intento',
      padre: null,
      nombre: '`try`',
      categoria: 'norma',
      queEs: 'Abre el bloque del que se recogen las excepciones.',
      porQue: 'Vale también para lo que se lance dentro de las funciones que se llamen desde aquí.',
      cita: cpp23('§14.1, párr. 1'),
    },
    {
      id: 'intento/lanzar',
      padre: 'intento',
      nombre: '`throw`',
      categoria: 'norma',
      queEs: 'Deja el bloque en este punto y busca quién recoge el objeto.',
      porQue:
        'La línea siguiente ya no se ejecuta, así que allí se puede dar por hecho que el archivo está abierto.',
      termino: 'excepcion',
    },
    {
      id: 'intento/objeto',
      padre: 'intento',
      nombre: 'Lo que se lanza',
      categoria: 'norma',
      queEs: 'Un objeto con un texto dentro.',
      porQue: 'Se guarda aparte, porque lo que había en la pila va a desaparecer.',
      sinElla: 'Un `throw` a secas solo vale dentro de un `catch`, y relanza la que se ha recogido.',
      cita: cpp23('§14.2, párr. 3 y 4'),
    },
    {
      id: 'intento/llamada',
      padre: 'intento',
      nombre: 'Una llamada que puede fallar',
      categoria: 'norma',
      queEs: 'Una función que quizá lance.',
      porQue: 'No se ve si lo hace. Habría que mirar su declaración.',
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'El primer `catch`',
      categoria: 'norma',
      queEs: 'Recoge las de falta de memoria y ninguna otra.',
      porQue: 'Va delante porque se prueban en orden, y el siguiente también la recogería.',
      sinElla: 'La falta de memoria caería en el otro `catch`, con el texto que trajera.',
      cita: cpp23('§14.4, párr. 4'),
    },
    {
      id: 'resto',
      padre: null,
      nombre: 'El segundo `catch`',
      categoria: 'norma',
      queEs: 'Recoge todo lo que derive de `std::exception`.',
      porQue: 'Aquí entran el `runtime_error` de arriba y casi todo lo que lanza la biblioteca.',
    },
    {
      id: 'resto/tipo',
      padre: 'resto',
      nombre: 'Por referencia',
      categoria: 'norma',
      queEs: 'Un nombre para el objeto lanzado, sin copiarlo.',
      porQue: 'Conserva la clase que tenga de verdad.',
      sinElla: 'Por valor se copiaría como `std::exception` y se perdería el mensaje.',
      termino: 'recorte',
      cita: cpp23('§14.4, párr. 14'),
    },
    {
      id: 'resto/nombre',
      padre: 'resto',
      nombre: 'Su nombre',
      categoria: 'norma',
      queEs: 'Se pone si se va a usar.',
      porQue: 'En el otro `catch` no hacía falta, y no está.',
    },
    {
      id: 'mensaje',
      padre: null,
      nombre: 'Lo que cuenta',
      categoria: 'norma',
      queEs: 'Una función virtual que da el texto.',
      porQue: 'Contesta la clase del objeto lanzado, aunque se la llame a través de la base.',
      termino: 'funcion-virtual',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'intento/objeto',
      hacia: 'resto/nombre',
      explicacion: '`e` es este mismo objeto.',
    },
    {
      tipo: 'necesita',
      desde: 'intento/lanzar',
      hacia: 'intento/objeto',
      explicacion: 'Su tipo decide quién lo recoge.',
    },
    {
      tipo: 'precede',
      desde: 'intento/lanzar',
      hacia: 'intento/llamada',
      explicacion: 'Si se lanza, no se llega a ella.',
    },
    {
      tipo: 'controla',
      desde: 'intento',
      hacia: 'memoria',
      explicacion: 'Solo recoge lo que salga de este bloque.',
    },
    { tipo: 'precede', desde: 'memoria', hacia: 'resto', explicacion: 'Se prueba antes, y es más concreto.' },
    {
      tipo: 'necesita',
      desde: 'mensaje',
      hacia: 'resto/tipo',
      explicacion: 'Sin la referencia contestaría la base.',
    },
  ],
  recorridos: [
    {
      id: 'no-se-abre',
      titulo: 'Si el archivo no se ha abierto',
      pasos: [
        { pieza: 'intento/objeto', texto: 'Se construye el objeto, con su texto.' },
        { pieza: 'intento/lanzar', texto: 'Se deja el bloque. `leer` no llega a llamarse.' },
        { pieza: 'memoria', texto: 'No es una falta de memoria. Se pasa al siguiente.' },
        { pieza: 'resto', texto: 'Un `runtime_error` deriva de `exception`, y aquí se queda.' },
        { pieza: 'mensaje', texto: 'Se escribe «no se abre» y se sigue detrás del último bloque.' },
      ],
    },
  ],
  fuentes: [cpp23('§14.1 a §14.4')],
};

export default diseccion;
