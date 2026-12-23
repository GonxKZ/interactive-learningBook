import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C2Y = '07-spec-2026-wg14-c2y-n3998';

const texto = `int notas[7];
size_t n = _Countof(notas);
`;

const diseccion: Diseccion = {
  id: 'dis-countof',
  titulo: 'Contar los elementos sin dividir',
  pregunta: '¿Qué hace `_Countof` que no hiciera la división de siempre?',
  gramatica: 'cpp',
  texto,
  seLee: 'Notas es un array de siete enteros. N es cuántos elementos tiene el array notas, siete.',
  tramos: {
    array: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 14 }],
    cuenta: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 28 }],
    'cuenta/tipo': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 7 }],
    'cuenta/operador': [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 20 }],
    'cuenta/operando': [{ linea: 2, columna: 21, lineaFinal: 2, columnaFinal: 26 }],
  },
  piezas: [
    {
      id: 'array',
      padre: null,
      nombre: 'El array',
      categoria: 'norma',
      queEs: 'Siete enteros seguidos. El 7 forma parte de su tipo, que se escribe `int[7]`.',
      porQue: 'Quien sabe cuántos hay es el tipo. En la memoria no se guarda el 7 en ningún sitio.',
      capitulo: 'punteros-y-arrays',
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'norma',
      queEs: 'Guarda en `n` cuántos elementos tiene el array.',
      porQue:
        'Para recorrerlo hay que saber dónde parar, y escribir otra vez un 7 a mano es pedir que un día no coincidan.',
    },
    {
      id: 'cuenta/tipo',
      padre: 'cuenta',
      nombre: '`size_t`',
      categoria: 'norma',
      queEs: 'El tipo entero sin signo en el que caben los tamaños.',
      porQue: 'Es el tipo del resultado, igual que el de `sizeof`.',
      cita: { recurso: C2Y, lugar: '§6.5.4.5, párr. 6' },
    },
    {
      id: 'cuenta/operador',
      padre: 'cuenta',
      nombre: '`_Countof`',
      categoria: 'norma',
      queEs: 'Un operador que mira el tipo de un array y da su número de elementos.',
      porQue:
        'Hasta ahora se escribía `sizeof notas / sizeof notas[0]`, que también compila con un puntero y entonces da un número sin sentido.',
      sinElla: 'Habría que volver a la división, que se calla cuando se le da un puntero.',
      detalle: [
        'No ejecuta nada. El resultado se conoce al compilar, salvo en los arrays cuyo tamaño se decide en marcha.',
        '`<stdcountof.h>` define una macro para poder escribir `countof`.',
      ],
      cita: { recurso: C2Y, lugar: '§6.5.4.5, párr. 5' },
    },
    {
      id: 'cuenta/operando',
      padre: 'cuenta',
      nombre: '`notas`',
      categoria: 'norma',
      queEs: 'El array del que se pregunta.',
      porQue: 'Tiene que ser un array o el nombre de un tipo array entre paréntesis.',
      detalle: [
        'Un parámetro escrito `int notas[7]` es un puntero, aunque no lo parezca. Con él, `_Countof` no compila.',
      ],
      cita: { recurso: C2Y, lugar: '§6.5.4.5, párr. 1' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'array',
      hacia: 'cuenta/operando',
      explicacion: 'Le da su tipo, `int[7]`, y con él el número de elementos.',
    },
    {
      tipo: 'necesita',
      desde: 'cuenta',
      hacia: 'cuenta/operador',
      explicacion: 'Es quien saca el 7 del tipo.',
    },
    {
      tipo: 'controla',
      desde: 'cuenta/operador',
      hacia: 'cuenta/tipo',
      explicacion: 'Su resultado es siempre de este tipo.',
    },
    {
      tipo: 'describe',
      desde: 'cuenta/operador',
      hacia: 'array',
      explicacion: 'Dice cuántos elementos tiene, sin mirar qué guardan.',
    },
  ],
  recorridos: [
    {
      id: 'de-donde-sale',
      titulo: 'De dónde sale el siete',
      pasos: [
        { pieza: 'array', texto: 'El 7 se escribe una vez y pasa a ser parte del tipo.' },
        { pieza: 'cuenta/operando', texto: 'El compilador mira qué tipo tiene `notas` aquí. Es `int[7]`.' },
        { pieza: 'cuenta/operador', texto: 'El operador saca el 7 del tipo sin leer la memoria.' },
      ],
    },
  ],
  fuentes: [{ recurso: C2Y, lugar: '§6.5.4.5' }],
};

export default diseccion;
