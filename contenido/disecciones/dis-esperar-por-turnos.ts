import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `void por_turnos() {
    for (;;) {
        {
            std::unique_lock cerrojo{mutex};
            vacante.wait(cerrojo, [] { return !hay_lider; });
            hay_lider = true;
        }
        epoll_event e;
        epoll_wait(epoll_fd, &e, 1, -1);
        {
            const std::lock_guard cerrojo{mutex};
            hay_lider = false;
        }
        vacante.notify_one();
        atiende(static_cast<Jugador*>(e.data.ptr));
    }
}
`;

const diseccion: Diseccion = {
  id: 'dis-esperar-por-turnos',
  titulo: 'Lo que hacen todos los hilos',
  pregunta: '¿En qué línea está cada hilo mientras llega una jugada y se atiende otra?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para siempre, espera a que no haya líder y ocupa el puesto. Espera a que llegue algo, deja el puesto, avisa a otro y atiende lo que ha llegado.',
  tramos: {
    ocupar: [{ linea: 3, columna: 9, lineaFinal: 7, columnaFinal: 10 }],
    'ocupar/dormir': [{ linea: 5, columna: 13, lineaFinal: 5, columnaFinal: 62 }],
    'ocupar/puesto': [{ linea: 6, columna: 13, lineaFinal: 6, columnaFinal: 30 }],
    sitio: [{ linea: 8, columna: 9, lineaFinal: 8, columnaFinal: 23 }],
    esperar: [{ linea: 9, columna: 9, lineaFinal: 9, columnaFinal: 41 }],
    dejar: [{ linea: 10, columna: 9, lineaFinal: 13, columnaFinal: 10 }],
    avisar: [{ linea: 14, columna: 9, lineaFinal: 14, columnaFinal: 30 }],
    atender: [{ linea: 15, columna: 9, lineaFinal: 15, columnaFinal: 52 }],
  },
  piezas: [
    {
      id: 'ocupar',
      padre: null,
      nombre: 'Conseguir el puesto',
      categoria: 'norma',
      queEs: 'Un bloque que coge el cerrojo, espera si hace falta y lo suelta al salir.',
      porQue: 'Entre mirar si hay líder y decir «soy yo» no puede colarse otro.',
      sinElla:
        'Con `select`, dos hilos se despertarían para la misma jugada. Con `epoll` no pasa, porque despierta a uno solo.',
    },
    {
      id: 'ocupar/dormir',
      padre: 'ocupar',
      nombre: 'Aquí duermen los seguidores',
      categoria: 'norma',
      queEs: 'La espera en una condición, que suelta el cerrojo mientras duerme.',
      porQue: 'Con cuatro hilos y ninguna jugada, tres están en esta línea.',
      detalle: ['Al despertar vuelve a mirar, porque otro ha podido quitarle el puesto.'],
      sinElla: 'Los seguidores preguntarían sin parar.',
      termino: 'variable-de-condicion',
    },
    {
      id: 'ocupar/puesto',
      padre: 'ocupar',
      nombre: 'Ya hay líder',
      categoria: 'norma',
      queEs: 'El `bool` que dice que el puesto está ocupado.',
      porQue: 'Lo mira quien venga detrás, con el mismo cerrojo.',
      sinElla: 'El siguiente creería que puede pasar.',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'Donde aparecerá el aviso',
      categoria: 'norma',
      queEs: 'Doce bytes en la pila de este hilo, con lo que ha pasado y de quién es.',
      porQue: 'Solo los va a leer él, así que no hay que pedir memoria ni protegerlos.',
      sinElla: 'Haría falta un mensaje en el montón, como en la versión con cola.',
    },
    {
      id: 'esperar',
      padre: null,
      nombre: 'Aquí duerme el líder',
      categoria: 'implementacion',
      queEs: 'Espera a que alguna conexión tenga algo, sin límite de tiempo.',
      porQue: 'Se pide un solo aviso, porque este hilo solo va a atender uno.',
      detalle: ['El cerrojo ya está suelto. Dormirse con él cogido pararía a los que vuelven de atender.'],
      sinElla: 'Nadie se enteraría de que ha llegado una jugada.',
    },
    {
      id: 'dejar',
      padre: null,
      nombre: 'Dejar el puesto',
      categoria: 'norma',
      queEs: 'El mismo `bool`, al revés y con el cerrojo.',
      porQue: 'Se hace antes de atender. Si la jugada tarda, otro ya está esperando la siguiente.',
      sinElla: 'El club se pararía con cada análisis, como con un solo hilo.',
    },
    {
      id: 'avisar',
      padre: null,
      nombre: 'Que suba el siguiente',
      categoria: 'norma',
      queEs: 'Despierta a un seguidor, a uno solo.',
      porQue: 'Hay un puesto. Despertar a los tres serviría para que dos volvieran a dormirse.',
      detalle: ['Despertarlo es un cambio de contexto, y la jugada no lo espera.'],
      sinElla: 'El puesto quedaría libre y todos dormidos.',
    },
    {
      id: 'atender',
      padre: null,
      nombre: 'Atender la jugada',
      categoria: 'norma',
      queEs: 'Leer, contestar y pedir que se vuelva a vigilar esa conexión.',
      porQue: 'Lo hace el mismo hilo que la recibió, sin pasársela a nadie.',
      sinElla: 'No se contestaría a nadie.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'ocupar',
      hacia: 'esperar',
      explicacion: 'Solo el que tiene el puesto llega a `epoll_wait`.',
    },
    {
      tipo: 'controla',
      desde: 'ocupar/dormir',
      hacia: 'ocupar/puesto',
      explicacion: 'Hasta que el puesto no está libre, no se sigue.',
    },
    {
      tipo: 'alimenta',
      desde: 'esperar',
      hacia: 'sitio',
      explicacion: 'El núcleo escribe ahí de quién es la jugada.',
    },
    {
      tipo: 'precede',
      desde: 'dejar',
      hacia: 'atender',
      explicacion: 'Primero se deja el puesto y luego se trabaja. Al revés no habría turnos.',
    },
    {
      tipo: 'controla',
      desde: 'avisar',
      hacia: 'ocupar/dormir',
      explicacion: 'Despierta a uno de los que están en esa línea.',
    },
    { tipo: 'alimenta', desde: 'sitio', hacia: 'atender', explicacion: 'Le dice qué jugador es.' },
  ],
  recorridos: [
    {
      id: 'dos-jugadas',
      titulo: 'Llega una jugada y, enseguida, otra',
      pasos: [
        { pieza: 'ocupar/dormir', texto: 'Tres hilos duermen aquí.' },
        { pieza: 'esperar', texto: 'El cuarto es el líder, y duerme aquí. Llega la jugada de Ana.' },
        { pieza: 'dejar', texto: 'El líder se despierta y deja el puesto.' },
        { pieza: 'avisar', texto: 'Uno de los tres empieza a despertarse.' },
        { pieza: 'atender', texto: 'Mientras tanto, a Ana ya se le está contestando.' },
        {
          pieza: 'ocupar/puesto',
          texto: 'El que se ha despertado ocupa el puesto. La jugada de Luis, que acaba de llegar, es suya.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: '16_pap_2000_schmidt_pyarali_leader_followers_pattern', lugar: '§5, p. 2 y 5' }],
};

export default diseccion;
