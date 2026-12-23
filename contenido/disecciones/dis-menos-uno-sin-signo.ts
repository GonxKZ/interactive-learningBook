import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `bool menor = -1 < 0u;
`;

const diseccion: Diseccion = {
  id: 'dis-menos-uno-sin-signo',
  titulo: 'Una comparación entre un entero y uno sin signo',
  pregunta: '¿Por qué da `false`?',
  gramatica: 'cpp',
  texto,
  seLee: 'Menos uno se convierte en un entero sin signo, y el resultado se compara con cero.',
  tramos: {
    uno: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 16 }],
    'menor-que': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 18 }],
    cero: [{ linea: 1, columna: 19, lineaFinal: 1, columnaFinal: 20 }],
    sufijo: [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 21 }],
    resultado: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
  },
  piezas: [
    {
      id: 'uno',
      padre: null,
      nombre: '`-1`',
      categoria: 'norma',
      queEs: 'Un `int`. Es el literal `1` con un signo menos delante.',
      porQue: 'No hay literales negativos.',
      detalle: ['Se convierte en 4294967295, que es −1 más 2³².'],
      termino: 'literal',
      cita: { recurso: CPP23, lugar: '§7.3.9, párr. 3' },
    },
    {
      id: 'menor-que',
      padre: null,
      nombre: '`<`',
      categoria: 'norma',
      queEs: 'Compara dos números del mismo tipo.',
      porQue: 'Aquí le llegan dos distintos, así que antes hay que elegir uno.',
      sinElla: 'No habría nada que convertir.',
      detalle: [
        'El procesador hace la misma resta con signo y sin él. Cambia la instrucción que mira el resultado.',
      ],
      termino: 'conversiones-aritmeticas-habituales',
      cita: { recurso: CPP23, lugar: '§7.4, párr. 1' },
    },
    {
      id: 'cero',
      padre: null,
      nombre: '`0`',
      categoria: 'norma',
      queEs: 'El otro operando.',
      porQue: 'Ningún número sin signo es menor que él, y por eso el resultado es siempre `false`.',
    },
    {
      id: 'sufijo',
      padre: null,
      nombre: '`u`',
      categoria: 'norma',
      queEs: 'Hace que el literal sea `unsigned`.',
      porQue: 'Decide el tipo de toda la comparación.',
      sinElla: 'Se compararían dos `int` y daría `true`.',
      termino: 'entero-sin-signo',
      cita: { recurso: CPP23, lugar: '§5.13.2' },
    },
    {
      id: 'resultado',
      padre: null,
      nombre: '`bool menor`',
      categoria: 'norma',
      queEs: 'Vale `false`.',
      porQue: 'Una comparación siempre da un `bool`, sean cuales sean los operandos.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'sufijo',
      hacia: 'menor-que',
      explicacion: '`int` y `unsigned` miden lo mismo, y entonces gana el que no tiene signo.',
    },
    { tipo: 'transforma', desde: 'menor-que', hacia: 'uno', explicacion: 'Pide un `unsigned`.' },
    { tipo: 'alimenta', desde: 'cero', hacia: 'menor-que', explicacion: 'Ya es `unsigned`.' },
    { tipo: 'alimenta', desde: 'menor-que', hacia: 'resultado', explicacion: 'Da `false`.' },
  ],
  recorridos: [
    {
      id: 'la-conversion',
      titulo: 'De dónde sale el `false`',
      pasos: [
        { pieza: 'sufijo', texto: 'La `u` hace que el cero sea `unsigned`.' },
        { pieza: 'menor-que', texto: 'Un `int` y un `unsigned` se comparan como `unsigned`.' },
        { pieza: 'uno', texto: 'El −1 pasa a ser 4294967295.' },
        { pieza: 'cero', texto: 'Y 4294967295 no es menor que 0.' },
        { pieza: 'resultado', texto: 'Da `false`.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.3.9 y §7.4' }],
};

export default diseccion;
