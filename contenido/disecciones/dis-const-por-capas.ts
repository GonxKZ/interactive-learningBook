import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int const* const* p;
`;

const diseccion: Diseccion = {
  id: 'dis-const-por-capas',
  titulo: 'Dos const y tres objetos',
  pregunta: '¿Qué cierra cada const?',
  gramatica: 'cpp',
  texto,
  seLee: 'P es un puntero a un puntero constante a un int constante.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    'const-del-int': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 }],
    'de-dentro': [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 }],
    'const-del-puntero': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 17 }],
    'de-fuera': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 18 }],
    nombre: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 20 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'El último objeto del camino, `**p`.',
      porQue: 'Es el tipo base. Lo que tiene justo a la derecha habla de él.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'const-del-int',
      padre: null,
      nombre: 'El primer `const`',
      categoria: 'norma',
      queEs: 'Cierra el `int`. `**p = 5` no compila.',
      porQue: 'Está a la derecha de `int`, y un `const` califica a lo que tiene a su izquierda.',
      sinElla: 'Se podría cambiar el entero a través de `p`.',
      termino: 'calificador-cv',
      cita: { recurso: N4950, lugar: '§9.2.9.2, párr. 3' },
    },
    {
      id: 'de-dentro',
      padre: null,
      nombre: 'El primer asterisco',
      categoria: 'norma',
      queEs: 'El puntero de en medio, `*p`.',
      porQue: 'De derecha a izquierda es el segundo que se lee.',
      sinElla: '`p` señalaría derecho al `int`.',
      termino: 'puntero',
    },
    {
      id: 'const-del-puntero',
      padre: null,
      nombre: 'El segundo `const`',
      categoria: 'norma',
      queEs: 'Cierra el puntero de en medio. `*p = &otro` no compila.',
      porQue: 'Está a la derecha de su asterisco.',
      sinElla: 'Se podría hacer que ese puntero señalara a otro sitio.',
      termino: 'calificador-cv',
      cita: { recurso: N4950, lugar: '§9.3.4.2, párr. 1' },
    },
    {
      id: 'de-fuera',
      padre: null,
      nombre: 'El segundo asterisco',
      categoria: 'norma',
      queEs: '`p` es un puntero.',
      porQue: 'Es lo que va pegado al nombre.',
      sinElla: '`p` sería el puntero de en medio, y no se podría mover.',
      termino: 'puntero',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'El único de los tres que no está cerrado. `p = q` compila.',
      porQue: 'Entre él y su asterisco no hay ningún `const`.',
    },
  ],
  relaciones: [
    {
      tipo: 'protege',
      desde: 'const-del-int',
      hacia: 'base',
      explicacion: 'Por este camino no se escribe en el entero.',
    },
    {
      tipo: 'protege',
      desde: 'const-del-puntero',
      hacia: 'de-dentro',
      explicacion: 'Ni se cambia adónde señala el de en medio.',
    },
    {
      tipo: 'apunta',
      desde: 'de-fuera',
      hacia: 'de-dentro',
      explicacion: '`p` lleva al puntero de en medio.',
    },
    { tipo: 'apunta', desde: 'de-dentro', hacia: 'base', explicacion: 'Y ese lleva al entero.' },
    { tipo: 'describe', desde: 'de-fuera', hacia: 'nombre', explicacion: 'Dice qué es `p`.' },
  ],
  recorridos: [
    {
      id: 'de-derecha-a-izquierda',
      titulo: 'De derecha a izquierda, que aquí funciona',
      pasos: [
        { pieza: 'nombre', texto: '`p` es…' },
        { pieza: 'de-fuera', texto: '…un puntero a…' },
        { pieza: 'const-del-puntero', texto: '…un constante…' },
        { pieza: 'de-dentro', texto: '…puntero a…' },
        { pieza: 'const-del-int', texto: '…un constante…' },
        { pieza: 'base', texto: '…`int`.' },
      ],
    },
    {
      id: 'que-se-puede',
      titulo: 'Qué se puede escribir',
      pasos: [
        { pieza: 'nombre', texto: '`p = q;` compila.' },
        { pieza: 'const-del-puntero', texto: '`*p = &otro;` no.' },
        { pieza: 'const-del-int', texto: '`**p = 5;` tampoco.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.2.9.2 y §9.3.4.2' }],
};

export default diseccion;
