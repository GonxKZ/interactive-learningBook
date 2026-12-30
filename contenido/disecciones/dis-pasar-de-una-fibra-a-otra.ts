import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GYRLING = '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers';

const texto = `void pasar_a(Fibra* otra, Contador* c) {
    Hilo& h = este_hilo();
    Fibra* esta = h.fibra;
    esta->espera = c;
    h.dejada = esta;
    h.fibra = otra;
    cambia(&esta->cima, otra->cima);
    guardar_la_dejada();
}

void guardar_la_dejada() {
    Hilo& h = este_hilo();
    if (!h.dejada) return;
    std::lock_guard guarda{cerrojo};
    (h.dejada->espera ? en_espera : libres).push_back(h.dejada);
    h.dejada = nullptr;
}
`;

const diseccion: Diseccion = {
  id: 'dis-pasar-de-una-fibra-a-otra',
  titulo: 'Salir de una fibra y entrar en otra',
  pregunta: '¿Quién apunta en la lista a la fibra que se va, si la que se va ya no está?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Apunta en la ficha del hilo qué fibra se deja y a qué contador espera. Cambia de pila. La fibra que entra guarda a la que se ha ido, entre las que esperan o entre las libres.',
  tramos: {
    ficha: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 27 }],
    'ficha/este-hilo': [{ linea: 2, columna: 15, lineaFinal: 2, columnaFinal: 26 }],
    motivo: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 22 }],
    nota: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 21 }],
    entra: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 20 }],
    cambio: [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 37 }],
    'cambio/guarda': [{ linea: 7, columna: 12, lineaFinal: 7, columnaFinal: 23 }],
    'cambio/sigue': [{ linea: 7, columna: 25, lineaFinal: 7, columnaFinal: 35 }],
    vuelta: [{ linea: 8, columna: 5, lineaFinal: 8, columnaFinal: 25 }],
    'otra-ficha': [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 27 }],
    nada: [{ linea: 13, columna: 5, lineaFinal: 13, columnaFinal: 27 }],
    cerrojo: [{ linea: 14, columna: 5, lineaFinal: 14, columnaFinal: 37 }],
    lista: [{ linea: 15, columna: 5, lineaFinal: 15, columnaFinal: 65 }],
    'lista/cual': [{ linea: 15, columna: 6, lineaFinal: 15, columnaFinal: 43 }],
    borra: [{ linea: 16, columna: 5, lineaFinal: 16, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'ficha',
      padre: null,
      nombre: 'La ficha del hilo',
      categoria: 'ilustracion',
      queEs: 'Cada hilo tiene la suya, con la fibra que está corriendo y la que acaba de dejar.',
      porQue: 'Una fibra puede estar cada vez en un hilo distinto, y hay que preguntar en cuál está ahora.',
      sinElla: 'No se sabría qué fibra es la que quiere parar.',
      cita: { recurso: GYRLING, lugar: 'p. 7' },
    },
    {
      id: 'ficha/este-hilo',
      padre: 'ficha',
      nombre: 'Una función que no se puede ahorrar',
      categoria: 'ilustracion',
      queEs: 'Devuelve la variable `thread_local` del hilo que la llama.',
      porQue:
        'Lleva `noipa`. Sin eso, el compilador la llama una vez y recuerda la respuesta, y después de un cambio la respuesta es la de otro hilo.',
      cita: { recurso: GYRLING, lugar: 'p. 38' },
    },
    {
      id: 'motivo',
      padre: null,
      nombre: 'Por qué se para',
      categoria: 'ilustracion',
      queEs: 'El contador al que espera, o nada si ha terminado y queda libre.',
      porQue: 'Quien la guarde necesita saber en qué lista va.',
      sinElla: 'Una fibra a medias acabaría entre las libres, y otro trabajo escribiría encima de su pila.',
      termino: 'contador-de-trabajos',
    },
    {
      id: 'nota',
      padre: null,
      nombre: 'Una nota para la que entra',
      categoria: 'ilustracion',
      queEs: 'Se apunta en la ficha del hilo qué fibra se está dejando.',
      porQue: 'Todavía no se puede poner en ninguna lista, porque este código está usando su pila.',
      sinElla: 'La fibra se perdería, y lo que tenía a medias no acabaría nunca.',
    },
    {
      id: 'entra',
      padre: null,
      nombre: 'Quién corre ahora',
      categoria: 'ilustracion',
      queEs: 'La ficha pasa a decir que en este hilo está la otra.',
      porQue: 'Es la última línea que se ejecuta con las cosas todavía en su sitio.',
    },
    {
      id: 'cambio',
      padre: null,
      nombre: 'El cambio',
      categoria: 'ilustracion',
      queEs:
        'Mete seis registros en la pila de la que sale y saca otros seis de la pila de la que entra. La línea siguiente ya la ejecuta otra.',
      porQue:
        'Con los registros y la cima de la pila basta para seguir donde estaba. Las variables ya están en la pila.',
      detalle: [
        'La fibra que ha llamado a `cambia` no vuelve de esa llamada hasta que alguien la elige. Puede pasar un milisegundo, y puede volver en otro hilo.',
      ],
      termino: 'fibra',
      cita: { recurso: GYRLING, lugar: 'p. 6' },
    },
    {
      id: 'cambio/guarda',
      padre: 'cambio',
      nombre: 'Dónde queda la que sale',
      categoria: 'ilustracion',
      queEs: 'El hueco en el que se apunta la cima de su pila.',
      porQue: 'Es lo único que hace falta recordar fuera de la pila.',
    },
    {
      id: 'cambio/sigue',
      padre: 'cambio',
      nombre: 'Por dónde sigue la que entra',
      categoria: 'ilustracion',
      queEs: 'La cima que se apuntó la última vez que se fue.',
      porQue: 'Si no ha corrido nunca, es una pila preparada para que parezca que sí.',
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: 'Lo primero al volver',
      categoria: 'ilustracion',
      queEs: 'La fibra que entra guarda a la que se ha ido.',
      porQue:
        'Ahora el hilo está en otra pila. La de antes ha quedado quieta, y ya la puede coger cualquiera.',
      sinElla: 'Nadie apuntaría a la que se fue, y el programa se quedaría esperándola.',
    },
    {
      id: 'otra-ficha',
      padre: null,
      nombre: 'Otra vez la ficha',
      categoria: 'ilustracion',
      queEs: 'Se vuelve a preguntar en qué hilo se está.',
      porQue: 'La que vuelve pudo irse en el hilo 2 y estar ahora en el 5. Lo que supiera de antes no vale.',
      sinElla: 'Se leería la nota de otro hilo, y a la fibra que se ha ido en este no la guardaría nadie.',
      cita: { recurso: GYRLING, lugar: 'p. 38' },
    },
    {
      id: 'nada',
      padre: null,
      nombre: 'Si no hay nadie que guardar',
      categoria: 'ilustracion',
      queEs: 'Al arrancar un hilo no se deja ninguna fibra.',
      porQue:
        'La primera fibra de cada hilo entra desde la pila con la que nació el hilo, que no va a ninguna lista.',
    },
    {
      id: 'cerrojo',
      padre: null,
      nombre: 'El cerrojo que gira',
      categoria: 'ilustracion',
      queEs: 'Protege las dos listas, que las miran todos los hilos.',
      porQue: 'Dentro solo se hace una cosa y se suelta. No hay ninguna espera con él cogido.',
      sinElla: 'Dos hilos podrían meter una fibra en el mismo hueco.',
      cita: { recurso: GYRLING, lugar: 'p. 36' },
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'La que se ha ido, a su lista',
      categoria: 'ilustracion',
      queEs: 'Desde aquí la puede coger cualquier hilo.',
      porQue: 'Hasta esta línea solo la conocía la ficha de este hilo.',
    },
    {
      id: 'lista/cual',
      padre: 'lista',
      nombre: 'Esperando o libre',
      categoria: 'ilustracion',
      queEs: 'Va con las que esperan si tiene contador, y con las libres si no.',
      porQue:
        'La que espera se despierta cuando su contador llega a cero. La libre sirve para el próximo que se pare.',
      cita: { recurso: GYRLING, lugar: 'p. 18' },
    },
    {
      id: 'borra',
      padre: null,
      nombre: 'Ya está guardada',
      categoria: 'ilustracion',
      queEs: 'Se tacha la nota.',
      porQue:
        'Si se quedara, la misma fibra entraría dos veces en la lista y dos hilos usarían la misma pila.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'ficha/este-hilo',
      hacia: 'ficha',
      explicacion: 'Dice cuál es la ficha de este hilo.',
    },
    {
      tipo: 'alimenta',
      desde: 'ficha',
      hacia: 'cambio/guarda',
      explicacion: 'De la ficha sale qué fibra es la que se para.',
    },
    { tipo: 'controla', desde: 'motivo', hacia: 'lista/cual', explicacion: 'Decide en qué lista acaba.' },
    {
      tipo: 'alimenta',
      desde: 'nota',
      hacia: 'lista',
      explicacion: 'La que entra lee la nota que dejó la que se fue.',
    },
    { tipo: 'precede', desde: 'entra', hacia: 'cambio', explicacion: 'Después del cambio ya sería tarde.' },
    {
      tipo: 'precede',
      desde: 'cambio',
      hacia: 'vuelta',
      explicacion: 'Entre una línea y otra puede haber pasado de todo, y lo ha ejecutado otra fibra.',
    },
    {
      tipo: 'alimenta',
      desde: 'cambio/sigue',
      hacia: 'vuelta',
      explicacion: 'La que entra sigue por aquí, porque también se paró en un cambio.',
    },
    {
      tipo: 'necesita',
      desde: 'vuelta',
      hacia: 'otra-ficha',
      explicacion: 'Tiene que saber en qué hilo ha vuelto.',
    },
    { tipo: 'controla', desde: 'nada', hacia: 'lista', explicacion: 'Sin nota no hay nadie que apuntar.' },
    { tipo: 'protege', desde: 'cerrojo', hacia: 'lista', explicacion: 'Las listas son de todos los hilos.' },
    { tipo: 'invalida', desde: 'borra', hacia: 'nota', explicacion: 'La nota solo vale una vez.' },
  ],
  recorridos: [
    {
      id: 'se-para-el-jugador',
      titulo: 'El jugador espera la respuesta de un rayo',
      pasos: [
        { pieza: 'motivo', texto: 'El jugador, en la fibra 3, espera al contador del rayo.' },
        { pieza: 'nota', texto: 'El hilo 2 apunta que está dejando la 3.' },
        { pieza: 'cambio', texto: 'Salen los registros de la 3 y entran los de la 8.' },
        { pieza: 'vuelta', texto: 'Quien ejecuta esta línea es la 8.' },
        {
          pieza: 'lista',
          texto: 'La 3 queda entre las que esperan. Desde ahora la puede coger cualquier hilo.',
        },
        {
          pieza: 'cambio/sigue',
          texto: 'El rayo ha terminado. El hilo 5 encuentra la 3 y se pasa a ella.',
        },
        { pieza: 'otra-ficha', texto: 'La 3 sigue donde estaba, y ahora su hilo es el 5.' },
      ],
    },
  ],
  fuentes: [{ recurso: GYRLING, lugar: 'pp. 6, 7, 18, 36 y 38' }],
};

export default diseccion;
