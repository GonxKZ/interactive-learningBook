import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const MILEWSKI = '08-book-2019-milewski-ctfp';

const texto = `struct Fallida { Fallo por; };
using Conexion = std::variant<Parada, Conectando, Conectada, Fallida>;
`;

const diseccion: Diseccion = {
  id: 'dis-variant-como-suma',
  titulo: 'Un tipo que es una suma',
  pregunta: '¿Cuántos valores distintos puede tener una `Conexion`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Una conexión es una parada, o una que está conectando, o una conectada, o una fallida.',
  tramos: {
    fallida: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 31 }],
    motivo: [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 27 }],
    nombre: [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 15 }],
    suma: [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 30 }],
    vacias: [{ linea: 2, columna: 31, lineaFinal: 2, columnaFinal: 60 }],
    ultima: [{ linea: 2, columna: 62, lineaFinal: 2, columnaFinal: 69 }],
  },
  piezas: [
    {
      id: 'fallida',
      padre: null,
      nombre: '`struct Fallida`',
      categoria: 'norma',
      queEs: 'Un caso que lleva algo dentro.',
      porQue: 'El motivo solo existe cuando ha fallado.',
      sinElla: 'Habría que guardar el motivo fuera, y tendría sentido solo a veces.',
    },
    {
      id: 'motivo',
      padre: null,
      nombre: '`Fallo por`',
      categoria: 'norma',
      queEs: 'Un `enum` con tres motivos.',
      porQue: 'Por él, `Fallida` vale por tres.',
      sinElla: '`Fallida` tendría un solo valor, como las otras.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`Conexion`',
      categoria: 'norma',
      queEs: 'Un nombre para el tipo entero.',
      porQue: 'Es el que se escribe en las firmas.',
      termino: 'alias-de-tipo',
    },
    {
      id: 'suma',
      padre: null,
      nombre: '`std::variant`',
      categoria: 'norma',
      queEs: 'El tipo suma de la biblioteca. Guarda uno de los cuatro y recuerda cuál.',
      porQue:
        'Leer el que no es lanza una excepción, y con `std::visit` hay que contestar a todos los casos.',
      sinElla: 'Con una `union` habría que acordarse de cuál se guardó.',
      termino: 'tipo-suma',
      cita: { recurso: N4950, lugar: '§22.6.3.1, párr. 1' },
    },
    {
      id: 'vacias',
      padre: null,
      nombre: '`Parada`, `Conectando`, `Conectada`',
      categoria: 'norma',
      queEs: 'Tres clases vacías.',
      porQue: 'Con saber cuál es basta. Cada una tiene un solo valor.',
      sinElla: 'Solo se podrían representar conexiones que han fallado.',
    },
    {
      id: 'ultima',
      padre: null,
      nombre: '`Fallida`',
      categoria: 'norma',
      queEs: 'El cuarto caso, con su motivo.',
      porQue: 'Suma tres valores.',
      sinElla: 'No se podría contar por qué falló.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'motivo',
      hacia: 'ultima',
      explicacion: 'Son los tres motivos los que se suman.',
    },
    {
      tipo: 'necesita',
      desde: 'ultima',
      hacia: 'fallida',
      explicacion: 'Es la clase de la línea de arriba.',
    },
    { tipo: 'necesita', desde: 'suma', hacia: 'vacias', explicacion: 'Son tres de sus cuatro casos.' },
    { tipo: 'necesita', desde: 'suma', hacia: 'ultima', explicacion: 'Es el cuarto.' },
    { tipo: 'describe', desde: 'nombre', hacia: 'suma', explicacion: 'Es otra manera de escribirlo.' },
  ],
  recorridos: [
    {
      id: 'contar',
      titulo: 'Contar los valores',
      pasos: [
        { pieza: 'vacias', texto: '1 + 1 + 1.' },
        { pieza: 'motivo', texto: 'Más los 3 motivos.' },
        {
          pieza: 'suma',
          texto:
            'Son 6. Con dos `bool` y un `std::optional<Fallo>` saldrían 2 · 2 · 4 = 16, y diez de ellos no significarían nada.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§22.6.3.1' },
    { recurso: MILEWSKI, lugar: 'cap. 6, §6.3' },
  ],
};

export default diseccion;
