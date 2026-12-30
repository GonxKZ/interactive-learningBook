import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const DECLTYPE = '08-spec-2026-eel-dcl-type-decltype';

const texto = `std::pair<int, double> par{1, 2.5};
auto& [veces, largo] = par;
`;

const diseccion: Diseccion = {
  id: 'dis-ligadura-estructurada',
  titulo: 'Dos nombres y un objeto que no se ve',
  pregunta: '¿Cuántas variables declara esta línea?',
  gramatica: 'cpp',
  texto,
  seLee: 'Veces y largo son las dos partes de par.',
  tramos: {
    par: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 27 }],
    auto: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 5 }],
    ampersand: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 6 }],
    nombres: [{ linea: 2, columna: 7, lineaFinal: 2, columnaFinal: 21 }],
    'nombres/primero': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 13 }],
    'nombres/segundo': [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 20 }],
    valor: [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 27 }],
  },
  piezas: [
    {
      id: 'par',
      padre: null,
      nombre: '`par`',
      categoria: 'norma',
      queEs: 'Un objeto con dos partes, un `int` y un `double`.',
      porQue: 'Es lo que se va a abrir.',
      sinElla: 'No habría nada a lo que poner nombre.',
    },
    {
      id: 'auto',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'El tipo del objeto que no se ve. Aquí, `std::pair<int, double>`.',
      porQue:
        'Se deduce del valor inicial, como en cualquier otra variable. No es el tipo de `veces` ni el de `largo`.',
      sinElla: 'No compila. Delante de los corchetes solo puede ir `auto`.',
      termino: 'especificador-auto',
      cita: { recurso: N4950, lugar: '§9.6, párr. 1' },
    },
    {
      id: 'ampersand',
      padre: null,
      nombre: '`&`',
      categoria: 'norma',
      queEs: 'El objeto que no se ve es una referencia a `par`.',
      porQue: 'Escribir en `veces` cambia `par.first`.',
      sinElla: 'Se copiaría el par entero, y `veces` sería parte de la copia.',
      termino: 'referencia',
    },
    {
      id: 'nombres',
      padre: null,
      nombre: '`[veces, largo]`',
      categoria: 'norma',
      queEs: 'Un nombre para cada parte, en orden.',
      porQue: 'Tienen que ser tantos como partes haya.',
      sinElla: 'Habría que escribir `par.first` y `par.second`.',
      termino: 'ligadura-estructurada',
    },
    {
      id: 'nombres/primero',
      padre: 'nombres',
      nombre: '`veces`',
      categoria: 'norma',
      queEs: 'El primero, `par.first`.',
      porQue: '`decltype(veces)` es `int`, sin `&`, aunque escribir en él cambie el par.',
      cita: { recurso: DECLTYPE, lugar: 'párr. 1.1' },
    },
    {
      id: 'nombres/segundo',
      padre: 'nombres',
      nombre: '`largo`',
      categoria: 'norma',
      queEs: 'El segundo, `par.second`.',
      porQue: 'Los tipos pueden ser distintos, porque `auto` no habla de ellos.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`= par`',
      categoria: 'norma',
      queEs: 'De dónde sale el objeto que se abre.',
      porQue: 'Puede ser un array, una tupla o una clase con los miembros a la vista.',
      sinElla: 'No compila. Hay que abrir algo.',
      cita: { recurso: N4950, lugar: '§9.6, párrs. 3, 4 y 5' },
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'valor', hacia: 'par', explicacion: 'Es el objeto de la línea de arriba.' },
    {
      tipo: 'alimenta',
      desde: 'valor',
      hacia: 'auto',
      explicacion: 'De su tipo sale el del objeto que no se ve.',
    },
    { tipo: 'necesita', desde: 'nombres', hacia: 'valor', explicacion: 'Son nombres de sus partes.' },
    {
      tipo: 'necesita',
      desde: 'nombres/primero',
      hacia: 'ampersand',
      explicacion: 'Por el `&`, escribir en él cambia `par`.',
    },
    {
      tipo: 'necesita',
      desde: 'ampersand',
      hacia: 'valor',
      explicacion: 'Una referencia nace ligada a algo.',
    },
    {
      tipo: 'precede',
      desde: 'nombres/primero',
      hacia: 'nombres/segundo',
      explicacion: 'Van en el orden en que están las partes.',
    },
  ],
  recorridos: [
    {
      id: 'contar',
      titulo: 'Contar los objetos',
      pasos: [
        { pieza: 'par', texto: 'Uno, `par`.' },
        { pieza: 'ampersand', texto: 'La línea de abajo no crea otro. Se liga a este.' },
        { pieza: 'nombres', texto: 'Y los dos nombres son partes de él.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§9.6' },
    { recurso: DECLTYPE, lugar: 'párr. 1' },
  ],
};

export default diseccion;
