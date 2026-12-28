import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const HOARE = { recurso: '06-1969-hoare-axiomatic-basis-computer-programming', lugar: '§3, pág. 577' };

const TRIPLE = `{ a == r + b * q  y  r >= b }
  r = r - b;
  q = q + 1;
{ a == r + b * q  y  r >= 0 }
`;

/** Un tramo dentro de una línea, desde una columna hasta la que va detrás de la última. */
const en = (linea: number, columna: number, columnaFinal: number) =>
  ({ linea, columna, lineaFinal: linea, columnaFinal }) as const;

const diseccion: Diseccion = {
  id: 'dis-un-triple-de-hoare',
  titulo: 'Lo que asegura una vuelta de la división',
  pregunta: '¿Qué dice este triple, y qué se deja sin decir?',
  gramatica: 'txt',
  texto: TRIPLE,
  seLee:
    'Si antes se cumple que a es r más b por q, y r es al menos b, y se ejecutan las dos asignaciones hasta el final, después a sigue siendo r más b por q, y r no es negativo.',
  tramos: {
    antes: [en(1, 1, 30)],
    'antes/igualdad': [en(1, 3, 17)],
    'antes/condicion': [en(1, 22, 28)],
    programa: [en(2, 3, 13), en(3, 3, 13)],
    despues: [en(4, 1, 30)],
    'despues/igualdad': [en(4, 3, 17)],
    'despues/resto': [en(4, 22, 28)],
  },
  piezas: [
    {
      id: 'antes',
      padre: null,
      nombre: 'Lo de antes',
      ingles: 'precondition',
      categoria: 'implementacion',
      queEs: 'Lo que se da por cierto al llegar aquí. Quien usa el triple tiene que haberlo comprobado.',
      porQue: 'Casi ningún trozo de programa hace lo que debe con cualquier dato.',
      sinElla:
        'Habría que demostrar el resultado para todos los valores, y con `r` menor que `b` no es verdad.',
      cita: HOARE,
    },
    {
      id: 'antes/igualdad',
      padre: 'antes',
      nombre: 'La igualdad',
      categoria: 'implementacion',
      queEs: 'Lo que se ha repartido ya, `b * q`, y lo que queda, `r`, suman lo que había.',
      porQue: 'Está también detrás. Es lo que conserva cada vuelta.',
      termino: 'invariante-de-bucle',
    },
    {
      id: 'antes/condicion',
      padre: 'antes',
      nombre: 'Lo que dice el si',
      categoria: 'implementacion',
      queEs: 'Queda bastante para dar otra vez `b`.',
      porQue: 'Se sabe porque estas dos sentencias están dentro de `si r >= b`.',
      sinElla: '`r` podría acabar siendo negativo.',
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'implementacion',
      queEs: 'Dos asignaciones de L.',
      porQue: 'Es lo único que se ejecuta. Lo que hay entre llaves no lo mira nadie al ejecutar.',
      sinElla: 'Quedaría una frase de lógica, sin ningún programa del que hablar.',
      cita: HOARE,
    },
    {
      id: 'despues',
      padre: null,
      nombre: 'Lo de después',
      ingles: 'postcondition',
      categoria: 'implementacion',
      queEs: 'Lo que se asegura, si se llega hasta aquí.',
      porQue: 'Es lo que puede usar el trozo de programa que venga detrás.',
      sinElla: 'El triple no serviría para demostrar nada.',
      detalle: [
        'No habla de si se llega. En L, `r - b` o `q + 1` podrían no caber, y el programa se pararía.',
      ],
      cita: { ...HOARE, lugar: '§4, pág. 579' },
    },
    {
      id: 'despues/igualdad',
      padre: 'despues',
      nombre: 'La misma igualdad',
      categoria: 'implementacion',
      queEs: 'Las letras son las de antes, y los valores de `r` y de `q`, otros.',
      porQue: '`r` ha bajado `b` y `b * q` ha subido `b`.',
    },
    {
      id: 'despues/resto',
      padre: 'despues',
      nombre: 'Lo que queda no es negativo',
      categoria: 'implementacion',
      queEs: 'El `r` de ahora es el de antes menos `b`.',
      porQue: 'Como el de antes era al menos `b`, la resta no baja de 0.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'antes/condicion',
      hacia: 'despues/resto',
      explicacion: 'De `r - b >= 0` se pasa a `r >= b` sumando `b` a los dos lados.',
    },
    {
      tipo: 'alimenta',
      desde: 'antes/igualdad',
      hacia: 'despues/igualdad',
      explicacion: 'Lo que pierde un sumando lo gana el otro.',
    },
    { tipo: 'precede', desde: 'antes', hacia: 'programa', explicacion: 'Tiene que ser verdad al empezar.' },
    {
      tipo: 'precede',
      desde: 'programa',
      hacia: 'despues',
      explicacion: 'Es verdad cuando se ha ejecutado la última sentencia.',
    },
  ],
  recorridos: [
    {
      id: 'de-atras-adelante',
      titulo: 'Cómo se demuestra',
      pasos: [
        { pieza: 'despues/resto', texto: 'Se empieza por el final. Queremos `r >= 0`.' },
        {
          pieza: 'programa',
          texto: '`q = q + 1;` no toca `r`. Antes de `r = r - b;` tiene que cumplirse `r - b >= 0`.',
        },
        { pieza: 'antes/condicion', texto: 'Es lo mismo que `r >= b`, y eso ya lo teníamos.' },
      ],
    },
  ],
  fuentes: [HOARE],
};

export default diseccion;
