import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::integral auto resto = doble_a(7) % 4;
`;

const diseccion: Diseccion = {
  id: 'dis-auto-restringido',
  titulo: 'Una variable con una condición',
  pregunta: '¿Quién decide el tipo de `resto`, y quién lo comprueba?',
  gramatica: 'cpp',
  texto,
  seLee: 'Resto es una variable, del tipo que salga de la cuenta de la derecha, que ha de ser un entero.',
  tramos: {
    condicion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 14 }],
    hueco: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 19 }],
    nombre: [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 25 }],
    valor: [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 42 }],
  },
  piezas: [
    {
      id: 'condicion',
      padre: null,
      nombre: '`std::integral`',
      categoria: 'norma',
      queEs: 'Lo que tiene que cumplir el tipo que salga.',
      porQue:
        'Deja escrito en la línea lo que se espera, y el compilador se para si un día deja de ser verdad.',
      sinElla: 'Con `auto` a secas, `resto` podría pasar a ser un `double` sin que nadie se enterara.',
      termino: 'concepto',
      cita: { recurso: N4950, lugar: '§9.2.9.6.2, párr. 5' },
    },
    {
      id: 'hueco',
      padre: null,
      nombre: '`auto`',
      categoria: 'norma',
      queEs: 'El hueco del tipo.',
      porQue: 'Lo rellena el compilador con lo que haya a la derecha.',
      sinElla: '`std::integral` no es un tipo, y no puede ir solo.',
      termino: 'especificador-auto',
      cita: { recurso: N4950, lugar: '§9.2.9.6.1, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`resto`',
      categoria: 'norma',
      queEs: 'La variable.',
      porQue: 'Es una variable como cualquier otra. La condición no la acompaña.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`doble_a(7) % 4`',
      categoria: 'norma',
      queEs: 'La cuenta.',
      porQue: 'Es de donde sale el tipo, que aquí es `int`.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'valor', hacia: 'hueco', explicacion: 'De su tipo sale el de la variable.' },
    { tipo: 'controla', desde: 'condicion', hacia: 'hueco', explicacion: 'Comprueba el tipo que ha salido.' },
    { tipo: 'describe', desde: 'hueco', hacia: 'nombre', explicacion: 'Es su tipo.' },
  ],
  recorridos: [
    {
      id: 'que-pasa',
      titulo: 'Lo que hace el compilador',
      pasos: [
        { pieza: 'valor', texto: 'La cuenta da un `int`.' },
        { pieza: 'hueco', texto: '`auto` pasa a ser `int`.' },
        { pieza: 'condicion', texto: 'Se pregunta `std::integral<int>`, y es que sí.' },
        { pieza: 'nombre', texto: '`resto` es un `int` que vale 2.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§9.2.9.6.1' },
    { recurso: N4950, lugar: '§9.2.9.6.2' },
  ],
};

export default diseccion;
