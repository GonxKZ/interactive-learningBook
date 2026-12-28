import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `auto leer = [c = std::move(carta)] {
    return *c;
};
`;

const diseccion: Diseccion = {
  id: 'dis-captura-con-inicializador',
  titulo: 'Llevarse un objeto que no se puede copiar',
  pregunta: '¿Quién se queda con la carta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Leer es una lambda con un miembro c, que se crea moviendo la carta. Al llamarla, devuelve lo que hay en c.',
  tramos: {
    inicializador: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 34 }],
    'inicializador/nombre': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 15 }],
    'inicializador/valor': [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 34 }],
    cuerpo: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 14 }],
  },
  piezas: [
    {
      id: 'inicializador',
      padre: null,
      nombre: '`c = …`',
      categoria: 'norma',
      queEs: 'Una captura con inicializador. Crea un miembro nuevo.',
      porQue: 'Es como escribir `auto c = std::move(carta);` y guardar la variable dentro de la lambda.',
      sinElla: '`[carta]` intentaría copiarla, y un `unique_ptr` no se puede copiar.',
      termino: 'captura',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 6' },
    },
    {
      id: 'inicializador/nombre',
      padre: 'inicializador',
      nombre: '`c`',
      categoria: 'norma',
      queEs: 'El nombre que tendrá dentro.',
      porQue: 'Puede ser otro o el mismo de fuera. No se pone el tipo, que se deduce.',
    },
    {
      id: 'inicializador/valor',
      padre: 'inicializador',
      nombre: '`std::move(carta)`',
      categoria: 'norma',
      queEs: 'Con qué se crea.',
      porQue: 'Se calcula una vez, al crear la lambda, con las variables de fuera.',
      detalle: ['Después, `carta` está vacía.'],
      capitulo: 'mover',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: '`*c`',
      categoria: 'norma',
      queEs: 'El miembro de la lambda.',
      porQue: 'La `c` de aquí es la de los corchetes, y vive lo que viva la lambda.',
      cita: { recurso: CPP23, lugar: '§7.5.5.3, párr. 6.1' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'inicializador/valor',
      hacia: 'inicializador/nombre',
      explicacion: 'Es con lo que se crea.',
    },
    {
      tipo: 'posee',
      desde: 'inicializador',
      hacia: 'cuerpo',
      explicacion: 'El objeto se destruye con la lambda.',
    },
  ],
  recorridos: [
    {
      id: 'crear-y-llamar',
      titulo: 'Crearla y llamarla',
      pasos: [
        { pieza: 'inicializador/valor', texto: 'Al crear la lambda, la carta cambia de manos.' },
        { pieza: 'inicializador/nombre', texto: 'Queda en un miembro llamado `c`.' },
        { pieza: 'cuerpo', texto: 'Al llamarla, se lee la que lleva dentro.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.5.5.3, párr. 6' }],
};

export default diseccion;
