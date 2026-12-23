import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PTX = (lugar: string) => ({ recurso: '17-2019-lustig-formal-analysis-ptx-memory-model-asplos', lugar });

const texto = `st.relaxed.gpu.b32 [%rd12],%r6;
fence.acq_rel.cta;
st.relaxed.gpu.b32 [%rd13],%r6;
`;

const diseccion: Diseccion = {
  id: 'dis-valla-de-ptx',
  titulo: 'Un dato, una valla y un aviso',
  pregunta: '¿Dónde está el error, si el que mira va a estar en otro bloque?',
  gramatica: 'txt',
  texto,
  seLee:
    'Guarda un entero de 32 bits donde dice `%rd12`, pone una valla que vale para los hilos de su bloque, y guarda otro donde dice `%rd13`.',
  fuentes: [PTX('pp. 3 y 4, figura 3 y tabla 1')],
  tramos: {
    dato: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 32 }],
    'dato/orden': [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 11 }],
    'dato/ambito': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 15 }],
    'dato/tipo': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 19 }],
    valla: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 19 }],
    'valla/orden': [{ linea: 2, columna: 6, lineaFinal: 2, columnaFinal: 14 }],
    'valla/ambito': [{ linea: 2, columna: 14, lineaFinal: 2, columnaFinal: 18 }],
    aviso: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 32 }],
  },
  piezas: [
    {
      id: 'dato',
      padre: null,
      nombre: 'Guardar el dato',
      categoria: 'implementacion',
      queEs: 'Una escritura en la dirección que hay en el registro `%rd12`.',
      porQue: 'Es lo que el otro hilo va a leer si ve el aviso.',
      cita: PTX('p. 4, figura 3'),
    },
    {
      id: 'dato/orden',
      padre: 'dato',
      nombre: '`.relaxed`',
      categoria: 'norma',
      queEs: 'No pide ningún orden con lo que tiene alrededor.',
      porQue:
        'El orden lo pone la valla de debajo. También podría llevarlo la propia escritura, con `.release`.',
    },
    {
      id: 'dato/ambito',
      padre: 'dato',
      nombre: '`.gpu`',
      categoria: 'norma',
      queEs: 'La escritura cuenta como atómica para todos los hilos de la tarjeta.',
      porQue: 'El que mira puede estar en cualquier bloque.',
      cita: PTX('p. 4, tabla 1'),
    },
    {
      id: 'dato/tipo',
      padre: 'dato',
      nombre: '`.b32`',
      categoria: 'implementacion',
      queEs: 'Son 32 bits, sin decir si son un entero o un decimal.',
      porQue: 'A la memoria le da igual lo que signifiquen.',
    },
    {
      id: 'valla',
      padre: null,
      nombre: 'La valla',
      categoria: 'norma',
      queEs: 'Lo de arriba tiene que verse antes que lo de abajo.',
      porQue: 'Sin ella, el aviso puede llegar antes que el dato.',
      termino: 'valla-de-memoria',
      cita: PTX('p. 4, figura 3'),
    },
    {
      id: 'valla/orden',
      padre: 'valla',
      nombre: '`.acq_rel`',
      categoria: 'norma',
      queEs: 'La valla que hace de `release` y de `acquire`. La otra que hay es `.sc`.',
      porQue: 'En CUDA se había escrito solo `release`, y PTX no tiene una más floja.',
    },
    {
      id: 'valla/ambito',
      padre: 'valla',
      nombre: '`.cta`',
      ingles: 'cooperative thread array',
      categoria: 'norma',
      queEs: 'El ámbito. La promesa solo vale entre hilos del mismo bloque.',
      porQue: 'Aquí está el error. Para otro bloque es como si no hubiera valla, y debería poner `.gpu`.',
      cita: PTX('p. 4, tabla 1'),
    },
    {
      id: 'aviso',
      padre: null,
      nombre: 'Levantar el aviso',
      categoria: 'implementacion',
      queEs: 'La misma instrucción, en otra dirección.',
      porQue: 'Quien la vea dará por hecho que el dato está.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'dato',
      hacia: 'valla',
      explicacion: 'Lo que está delante de la valla queda delante.',
    },
    { tipo: 'precede', desde: 'valla', hacia: 'aviso', explicacion: 'Y lo que está detrás, detrás.' },
    {
      tipo: 'controla',
      desde: 'valla/ambito',
      hacia: 'valla',
      explicacion: 'Dice hasta qué hilos llega la promesa.',
    },
    {
      tipo: 'describe',
      desde: 'valla/orden',
      hacia: 'valla',
      explicacion: 'Dice qué parejas ata.',
    },
    {
      tipo: 'describe',
      desde: 'dato/ambito',
      hacia: 'dato',
      explicacion: 'Dice entre quiénes es atómica.',
    },
    { tipo: 'describe', desde: 'dato/orden', hacia: 'dato', explicacion: 'Dice que no ata nada.' },
    { tipo: 'describe', desde: 'dato/tipo', hacia: 'dato', explicacion: 'Dice cuánto mide.' },
  ],
  recorridos: [
    {
      id: 'donde-esta-el-error',
      titulo: 'Dónde está el error',
      pasos: [
        { pieza: 'dato/ambito', texto: 'El dato se guarda para que lo pueda leer cualquier hilo de la GPU.' },
        { pieza: 'aviso', texto: 'El aviso también.' },
        { pieza: 'valla', texto: 'Entre los dos hay una valla, y con el orden que toca.' },
        {
          pieza: 'valla/ambito',
          texto:
            'Pero solo vale para los hilos de su bloque. Uno de otro bloque puede ver el aviso y no el dato.',
        },
      ],
    },
  ],
};

export default diseccion;
