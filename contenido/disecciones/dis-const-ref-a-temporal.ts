import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `int const& entera = 7.8;
`;

const diseccion: Diseccion = {
  id: 'dis-const-ref-a-temporal',
  titulo: 'Una referencia a algo sin nombre',
  pregunta: '¿A qué se liga, y cuánto dura?',
  gramatica: 'cpp',
  texto,
  seLee: 'Entera es una referencia a un int constante.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    const: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 10 }],
    ampersand: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 }],
    nombre: [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 18 }],
    valor: [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'El tipo del objeto que hay al otro lado.',
      porQue: 'A la derecha hay un `double`, así que ese objeto no puede ser el 7.8.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'const',
      padre: null,
      nombre: '`const`',
      categoria: 'norma',
      queEs: 'Por esta referencia no se escribe.',
      porQue: 'Permite ligarla a algo sin nombre.',
      sinElla:
        'No compila. Se podría escribir en un entero que nadie más va a ver, creyendo que se cambia el `double`.',
      termino: 'calificador-cv',
      cita: { recurso: N4950, lugar: '§9.4.4, párr. 5' },
    },
    {
      id: 'ampersand',
      padre: null,
      nombre: '`&`',
      categoria: 'norma',
      queEs: '`entera` es una referencia.',
      porQue: 'Por eso no se copia nada en ella. Se liga a un objeto.',
      sinElla: 'Sería un `int` corriente con un 7 dentro, que es lo que casi siempre se quiere.',
      termino: 'referencia',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`entera`',
      categoria: 'norma',
      queEs: 'El único nombre que va a tener ese entero.',
      porQue: 'Hace que el entero dure tanto como ella.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: '`7.8`',
      categoria: 'norma',
      queEs: 'Un `double`.',
      porQue:
        'Para tener un `int` hay que convertirlo, y el 7 que sale tiene que estar en algún sitio. El compilador crea un objeto temporal.',
      sinElla: 'No habría a qué ligarse.',
      termino: 'objeto-temporal',
      cita: { recurso: N4950, lugar: '§6.7.7, párrs. 1 y 2' },
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'valor',
      hacia: 'base',
      explicacion: 'El 7.8 se convierte en un 7, y el 7 se guarda en un `int` nuevo.',
    },
    {
      tipo: 'necesita',
      desde: 'ampersand',
      hacia: 'const',
      explicacion: 'Sin él no puede ligarse a un temporal.',
    },
    {
      tipo: 'protege',
      desde: 'nombre',
      hacia: 'valor',
      explicacion: 'El temporal vive hasta que acaba el bloque de `entera`.',
    },
    { tipo: 'necesita', desde: 'nombre', hacia: 'valor', explicacion: 'Una referencia nace ligada.' },
  ],
  recorridos: [
    {
      id: 'que-pasa',
      titulo: 'Qué hace el compilador',
      pasos: [
        { pieza: 'valor', texto: 'Hay un `double`.' },
        { pieza: 'base', texto: 'Se pide un `int`. Crea uno sin nombre y guarda un 7.' },
        { pieza: 'const', texto: 'Se puede ligar una referencia a él porque no se va a escribir.' },
        { pieza: 'nombre', texto: 'Y vive hasta que `entera` deje de existir.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.4.4 y §6.7.7' }],
};

export default diseccion;
