import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PFENNING = { recurso: '06-2014-cmu-15411-pfenning-12-static-semantics', lugar: '§9' };

/** Un tramo dentro de una línea, desde una columna hasta la que va detrás de la última. */
const en = (linea: number, columna: number, columnaFinal: number) =>
  ({ linea, columna, lineaFinal: linea, columnaFinal }) as const;

const diseccion: Diseccion = {
  id: 'dis-una-regla-de-tipos',
  titulo: 'La regla de la suma, símbolo a símbolo',
  pregunta: '¿Qué dice exactamente esta escritura, y qué le pide a quien la programe?',
  gramatica: 'txt',
  texto: `Γ ⊢ a : T    Γ ⊢ b : T    T ∈ {Ent, Num}
────────────────────────────────────────
             Γ ⊢ a + b : T
`,
  seLee:
    'Si, con lo que se sabe de las variables, a y b son del mismo tipo, y ese tipo es Ent o Num, entonces a + b es también de ese tipo.',
  tramos: {
    premisas: [en(1, 1, 41)],
    'premisas/izquierda': [en(1, 1, 10)],
    'premisas/derecha': [en(1, 14, 23)],
    'premisas/clase': [en(1, 27, 41)],
    raya: [en(2, 1, 41)],
    conclusion: [en(3, 14, 27)],
    'conclusion/gamma': [en(3, 14, 15)],
    'conclusion/torniquete': [en(3, 16, 17)],
    'conclusion/expresion': [en(3, 18, 23)],
    'conclusion/tipo': [en(3, 24, 27)],
  },
  piezas: [
    {
      id: 'premisas',
      padre: null,
      nombre: 'Las premisas',
      ingles: 'premises',
      categoria: 'implementacion',
      queEs: 'Lo que tiene que cumplirse para poder usar la regla. Aquí son tres.',
      porQue: 'El tipo de una suma depende de sus partes, y las premisas dicen de cuáles y cómo.',
      sinElla: 'Sin premisas, la regla diría que cualquier suma está bien.',
      cita: PFENNING,
    },
    {
      id: 'premisas/izquierda',
      padre: 'premisas',
      nombre: 'El lado izquierdo',
      categoria: 'implementacion',
      queEs: 'Que `a`, sea la expresión que sea, tenga algún tipo. A ese tipo se le llama `T`.',
      porQue:
        'Para demostrarlo hay que buscar la regla de `a`. En el código, es una llamada con el hijo izquierdo.',
      detalle: ['`a` no es una variable del programa. Está en el lugar de cualquier expresión.'],
    },
    {
      id: 'premisas/derecha',
      padre: 'premisas',
      nombre: 'El lado derecho',
      categoria: 'implementacion',
      queEs: 'Que `b` sea del mismo tipo que `a`. Se sabe porque la letra es la misma.',
      porQue: 'L no convierte números por su cuenta. Con dos letras distintas la regla lo permitiría.',
      sinElla: '`1 + 2.0` valdría.',
    },
    {
      id: 'premisas/clase',
      padre: 'premisas',
      nombre: 'Qué tipos valen',
      ingles: 'side condition',
      categoria: 'implementacion',
      queEs: 'Que ese tipo sea `Ent` o `Num`. No habla de ninguna expresión, es una comprobación aparte.',
      porQue: 'Dos textos también son del mismo tipo, y no se suman.',
      sinElla: '`"a" + "b"` valdría, y para unir textos L tiene `++`.',
    },
    {
      id: 'raya',
      padre: null,
      nombre: 'La raya',
      categoria: 'implementacion',
      queEs: '«Si todo lo de arriba, entonces lo de abajo».',
      porQue:
        'Se puede leer en los dos sentidos. Hacia abajo demuestra algo nuevo. Hacia arriba dice qué hay que demostrar antes, y así lo lee un comprobador.',
      sinElla: 'Serían cuatro frases sueltas.',
      cita: { ...PFENNING, lugar: '§5 y §6' },
    },
    {
      id: 'conclusion',
      padre: null,
      nombre: 'La conclusión',
      ingles: 'conclusion',
      categoria: 'implementacion',
      queEs: 'Lo que se puede afirmar si se cumplen las premisas. Hay una sola.',
      porQue: 'Su forma dice cuándo se usa la regla. Esta vale para los nodos que son una suma.',
      sinElla: 'No se sabría a qué expresión se aplica.',
      cita: PFENNING,
    },
    {
      id: 'conclusion/gamma',
      padre: 'conclusion',
      nombre: 'Gamma',
      ingles: 'context, type environment',
      categoria: 'implementacion',
      queEs: 'Las variables que se ven desde ahí, cada una con su tipo.',
      porQue: 'El tipo de `precio * 2` depende de cómo se declaró `precio`.',
      sinElla: 'Solo se podría saber el tipo de las expresiones sin variables.',
      detalle: ['En esta regla es la misma arriba y abajo, porque una suma no declara nada.'],
      cita: PFENNING,
    },
    {
      id: 'conclusion/torniquete',
      padre: 'conclusion',
      nombre: 'El torniquete',
      ingles: 'turnstile',
      categoria: 'implementacion',
      queEs: 'Separa lo que se da por sabido de lo que se afirma. Se lee «con eso se demuestra que».',
      porQue: 'Lo de la izquierda no hay que demostrarlo y lo de la derecha, sí.',
      cita: PFENNING,
    },
    {
      id: 'conclusion/expresion',
      padre: 'conclusion',
      nombre: 'La expresión',
      categoria: 'implementacion',
      queEs: 'Una suma de dos expresiones cualesquiera. Para `-`, `*`, `/` y `%` la regla es igual.',
      porQue: 'En el código es el nodo que se recibe.',
    },
    {
      id: 'conclusion/tipo',
      padre: 'conclusion',
      nombre: 'El tipo que sale',
      categoria: 'implementacion',
      queEs: 'Dos puntos y `T`, el mismo de los dos lados.',
      porQue: 'En el código es lo que se devuelve. Quien usa la suma no necesita saber nada más de ella.',
      sinElla: 'La suma no podría ser parte de otra expresión.',
      detalle: ['En la regla del orden, la de `<`, aquí pone `Bool`, sean lo que sean los lados.'],
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'premisas/izquierda',
      hacia: 'conclusion/tipo',
      explicacion: 'La `T` que sale es la que se encontró aquí.',
    },
    {
      tipo: 'controla',
      desde: 'premisas/izquierda',
      hacia: 'premisas/derecha',
      explicacion: 'Cuando se sabe quién es `T`, el otro lado tiene que ser eso.',
    },
    {
      tipo: 'controla',
      desde: 'premisas/clase',
      hacia: 'conclusion',
      explicacion: 'Si `T` es otra cosa, la regla no se puede usar.',
    },
    {
      tipo: 'precede',
      desde: 'premisas',
      hacia: 'raya',
      explicacion: 'Tienen que cumplirse todas.',
    },
    {
      tipo: 'alimenta',
      desde: 'raya',
      hacia: 'conclusion',
      explicacion: 'Con las premisas cumplidas, la conclusión se puede escribir.',
    },
    {
      tipo: 'describe',
      desde: 'conclusion/gamma',
      hacia: 'conclusion/expresion',
      explicacion: 'Da el tipo de las variables que haya dentro.',
    },
    {
      tipo: 'precede',
      desde: 'conclusion/torniquete',
      hacia: 'conclusion/expresion',
      explicacion: 'De aquí en adelante es lo que se afirma.',
    },
  ],
  recorridos: [
    {
      id: 'de-abajo-arriba',
      titulo: 'Como la lee el comprobador',
      pasos: [
        { pieza: 'conclusion/expresion', texto: 'Ha llegado a una suma, así que esta es la regla.' },
        { pieza: 'premisas/izquierda', texto: 'Pregunta el tipo del lado izquierdo. Le dicen `Ent`.' },
        { pieza: 'premisas/derecha', texto: 'Pregunta el del derecho. También es `Ent`.' },
        { pieza: 'premisas/clase', texto: '`Ent` está entre los que valen.' },
        { pieza: 'conclusion/tipo', texto: 'La suma es `Ent`. Lo apunta en el nodo y lo devuelve.' },
      ],
    },
  ],
  fuentes: [{ ...PFENNING, lugar: '§5 a §10' }],
};

export default diseccion;
