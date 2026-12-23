import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP = '07-spec-2023-wg21-cpp23-n4950';
const OSTEP = '03-libro-2023-ostep-30-threads-cv';

const texto = `std::unique_lock cogido{cerrojo};
while (!listo) aviso.wait(cogido);
usa(dato);
`;

const diseccion: Diseccion = {
  id: 'dis-esperar-un-dato',
  titulo: 'Esperar a que otro hilo tenga listo un dato',
  pregunta: '¿Qué hace cada trozo de una espera, y cuál es el que se suele olvidar?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Coge el cerrojo. Mientras no esté listo, suéltalo y duérmete hasta que avisen, y al despertar vuelve a cogerlo y vuelve a mirar. Cuando esté listo, úsalo.',
  fuentes: [
    { recurso: CPP, lugar: '§33.7.4, párr. 7 a 9' },
    { recurso: OSTEP, lugar: 'p. 3 a 5' },
  ],
  tramos: {
    coger: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 34 }],
    'coger/cogido': [{ linea: 1, columna: 18, lineaFinal: 1, columnaFinal: 24 }],
    bucle: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 15 }],
    'bucle/pregunta': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 14 }],
    esperar: [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 35 }],
    'esperar/aviso': [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 21 }],
    'esperar/cogido': [{ linea: 2, columna: 27, lineaFinal: 2, columnaFinal: 33 }],
    usar: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 11 }],
  },
  piezas: [
    {
      id: 'coger',
      padre: null,
      nombre: 'Coger el cerrojo',
      categoria: 'norma',
      queEs: 'Lo coge ahora y lo soltará cuando acabe el bloque.',
      porQue: 'Desde que se mira `listo` hasta que se usa el dato no puede cambiar nada.',
      sinElla:
        'El otro hilo podría poner `listo` y avisar entre la pregunta y el sueño, y nadie oiría el aviso.',
      cita: { recurso: OSTEP, lugar: 'p. 5' },
    },
    {
      id: 'coger/cogido',
      padre: 'coger',
      nombre: 'Un `unique_lock`',
      categoria: 'norma',
      queEs: 'El objeto que sabe si el cerrojo está cogido. Deja soltarlo y volverlo a coger.',
      porQue: '`wait` tiene que hacer esas dos cosas, y un `scoped_lock` no las permite.',
      sinElla: '`wait` no tendría qué soltar, y el otro hilo se quedaría fuera.',
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'Mientras, y no si',
      categoria: 'norma',
      queEs: 'Vuelve a preguntar cada vez que `wait` vuelve.',
      porQue:
        'Entre el aviso y el momento en que se recupera el cerrojo, otro hilo ha podido llevarse el dato.',
      sinElla: 'Se usaría un dato que a veces ya no está. Es lo que más se olvida.',
      cita: { recurso: OSTEP, lugar: 'p. 9 y 10' },
    },
    {
      id: 'bucle/pregunta',
      padre: 'bucle',
      nombre: 'El dato que se mira',
      categoria: 'implementacion',
      queEs: 'Una variable corriente, que cambia siempre con el cerrojo cogido.',
      porQue: 'Es quien se acuerda de lo que ha pasado. Si ya está listo, no se duerme nadie.',
      sinElla: 'Un aviso que llegara antes que la espera se perdería.',
      cita: { recurso: OSTEP, lugar: 'p. 4' },
    },
    {
      id: 'esperar',
      padre: null,
      nombre: 'Dormirse',
      categoria: 'norma',
      queEs: 'Suelta el cerrojo y se duerme en un solo paso. Cuando vuelve, lo tiene cogido otra vez.',
      porQue: 'Si fueran dos pasos, el aviso cabría en medio.',
      sinElla: 'Habría que girar preguntando.',
      termino: 'variable-de-condicion',
      cita: { recurso: CPP, lugar: '§33.7.4, párr. 8' },
    },
    {
      id: 'esperar/aviso',
      padre: 'esperar',
      nombre: 'La variable de condición',
      categoria: 'norma',
      queEs: 'Donde duermen los que esperan. No tiene ningún valor.',
      porQue: 'Quien avisa dice por cuál, y así no despierta a los que esperan otra cosa.',
      sinElla: 'El sistema no sabría a quién despertar.',
    },
    {
      id: 'esperar/cogido',
      padre: 'esperar',
      nombre: 'El cerrojo que se suelta',
      categoria: 'norma',
      queEs: 'El mismo de la primera línea.',
      porQue: 'Tiene que ser el que protege `listo`. Es el que va a coger quien lo cambie.',
      sinElla: 'El otro hilo esperaría a que lo soltáramos, y nosotros a que nos avisara.',
    },
    {
      id: 'usar',
      padre: null,
      nombre: 'Usar el dato',
      categoria: 'implementacion',
      queEs: 'Se llega aquí con el cerrojo cogido y con `listo` a verdadero.',
      porQue: 'Las dos cosas a la vez son lo que hace falta para tocarlo.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'coger',
      hacia: 'bucle',
      explicacion: 'Se pregunta con el cerrojo ya cogido, porque quien cambia la respuesta también lo coge.',
    },
    {
      tipo: 'controla',
      desde: 'bucle/pregunta',
      hacia: 'esperar',
      explicacion: 'Solo se duerme si no está listo. Si ya lo estaba, no se llama a `wait` ni una vez.',
    },
    {
      tipo: 'equivale',
      desde: 'coger/cogido',
      hacia: 'esperar/cogido',
      explicacion: 'Es el mismo objeto. `wait` lo suelta, y lo devuelve cogido.',
    },
    {
      tipo: 'alimenta',
      desde: 'esperar',
      hacia: 'bucle',
      explicacion: 'Al volver no se sabe si está listo. Solo que merece la pena preguntar otra vez.',
    },
    {
      tipo: 'necesita',
      desde: 'usar',
      hacia: 'bucle/pregunta',
      explicacion:
        'Que se haya salido del bucle quiere decir que está listo, y con el cerrojo cogido no deja de estarlo.',
    },
    {
      tipo: 'necesita',
      desde: 'esperar/aviso',
      hacia: 'esperar/cogido',
      explicacion: 'Todos los que esperan en la misma tienen que usar el mismo cerrojo.',
    },
  ],
  recorridos: [
    {
      id: 'no-esta-listo',
      titulo: 'Todavía no está listo',
      pasos: [
        { pieza: 'coger', texto: 'Coges el cerrojo.' },
        { pieza: 'bucle/pregunta', texto: 'No está listo.' },
        {
          pieza: 'esperar',
          texto: 'Sueltas el cerrojo y te duermes, en un paso. Ahora el otro hilo puede entrar.',
        },
        {
          pieza: 'esperar/cogido',
          texto: 'Pone el dato, avisa y suelta. Tú despiertas y vuelves a coger el cerrojo.',
        },
        { pieza: 'bucle/pregunta', texto: 'Preguntas otra vez, y ya está.' },
        { pieza: 'usar', texto: 'Lo usas, con el cerrojo cogido.' },
      ],
    },
    {
      id: 'ya-estaba',
      titulo: 'Ya estaba listo',
      pasos: [
        { pieza: 'coger', texto: 'El otro hilo acabó hace rato. Avisó, y no había nadie.' },
        { pieza: 'bucle/pregunta', texto: '`listo` se acuerda. No hace falta dormir.' },
        { pieza: 'usar', texto: 'Lo usas sin haber esperado nada.' },
      ],
    },
  ],
};

export default diseccion;
