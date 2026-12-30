import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const n5050 = (lugar: string) => ({ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar });
const p2300 = (lugar: string) => ({ recurso: '08-paper-2024-dominiak-p2300r10-std-execution', lugar });

const texto = `namespace ex = std::execution;
auto empieza = ex::schedule(ex::get_parallel_scheduler());
auto trece = ex::then(empieza, [] { return 13; });
auto suma = ex::then(trece, [](int x) { return x + 42; });
auto [total] = std::this_thread::sync_wait(suma).value();
`;

const diseccion: Diseccion = {
  id: 'dis-cadena-de-emisores',
  titulo: 'Una cadena que todavía no ha empezado',
  pregunta: '¿Qué línea hace trabajar a alguien, y por dónde le llega el 13 a la que lo suma?',
  gramatica: 'cpp',
  texto,
  seLee:
    'En los hilos que ofrezca el sistema, haz un 13 y después súmale 42. Este hilo espera hasta que el resultado esté hecho y lo guarda en `total`.',
  tramos: {
    empieza: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 59 }],
    'empieza/emisor': [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 28 }],
    'empieza/planificador': [{ linea: 2, columna: 29, lineaFinal: 2, columnaFinal: 57 }],
    trece: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 51 }],
    'trece/anterior': [{ linea: 3, columna: 23, lineaFinal: 3, columnaFinal: 30 }],
    'trece/funcion': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 49 }],
    suma: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 59 }],
    'suma/anterior': [{ linea: 4, columna: 22, lineaFinal: 4, columnaFinal: 27 }],
    'suma/entrada': [{ linea: 4, columna: 32, lineaFinal: 4, columnaFinal: 37 }],
    'suma/salida': [{ linea: 4, columna: 48, lineaFinal: 4, columnaFinal: 54 }],
    espera: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 58 }],
    'espera/reparto': [{ linea: 5, columna: 6, lineaFinal: 5, columnaFinal: 13 }],
    'espera/sync-wait': [{ linea: 5, columna: 16, lineaFinal: 5, columnaFinal: 43 }],
    'espera/value': [{ linea: 5, columna: 49, lineaFinal: 5, columnaFinal: 57 }],
  },
  piezas: [
    {
      id: 'empieza',
      padre: null,
      nombre: 'Dónde se trabaja',
      categoria: 'norma',
      queEs:
        'Un emisor que no trae ningún valor. Solo dice que lo que venga detrás se ejecuta en otro sitio.',
      porQue: 'El sitio se elige una vez, aquí, y las demás líneas no lo nombran.',
      cita: p2300('§1.3.1'),
    },
    {
      id: 'empieza/emisor',
      padre: 'empieza',
      nombre: 'Pedir turno',
      categoria: 'norma',
      queEs: 'Convierte un planificador en un emisor.',
      porQue: 'Con un emisor ya se pueden encadenar cosas.',
      sinElla: 'No habría cadena que empezar, y el trabajo se haría en el hilo que llama.',
      cita: n5050('§33.9.11.1'),
    },
    {
      id: 'empieza/planificador',
      padre: 'empieza',
      nombre: 'El planificador',
      categoria: 'norma',
      queEs: 'Un objeto pequeño que representa los hilos que el sistema tenga preparados.',
      porQue:
        'El programa no crea hilos ni decide cuántos. En su lugar puede ir otro planificador, y lo de abajo no cambia.',
      sinElla: 'Hay que traer otro, por ejemplo el de unos hilos propios.',
      cita: n5050('§33.15'),
    },
    {
      id: 'trece',
      padre: null,
      nombre: 'El primer paso',
      categoria: 'norma',
      queEs: 'Otro emisor. Es el anterior con una función detrás.',
      porQue: 'Se apunta lo que hay que hacer, y todavía no se hace.',
      cita: n5050('§33.9.12.9, párr. 1'),
    },
    {
      id: 'trece/anterior',
      padre: 'trece',
      nombre: 'Lo de antes',
      categoria: 'norma',
      queEs: 'El emisor del que se espera la señal para empezar.',
      porQue: 'Así cada eslabón lleva dentro los que tiene delante.',
    },
    {
      id: 'trece/funcion',
      padre: 'trece',
      nombre: 'Qué se hace',
      categoria: 'norma',
      queEs: 'Una función sin parámetros, porque el emisor de antes no manda ningún valor.',
      porQue: 'Lo que devuelva es lo que manda este emisor.',
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'El segundo paso',
      categoria: 'norma',
      queEs: 'La cadena entera, con tres eslabones.',
      porQue: 'Se puede guardar, pasar a una función o alargar, como cualquier valor.',
      cita: n5050('§33.9.12.9, párr. 1'),
    },
    {
      id: 'suma/anterior',
      padre: 'suma',
      nombre: 'Lo de antes',
      categoria: 'norma',
      queEs: 'El emisor que mandará el 13.',
      porQue: 'De él sale el tipo que tiene que aceptar la función.',
    },
    {
      id: 'suma/entrada',
      padre: 'suma',
      nombre: 'Lo que llega',
      categoria: 'norma',
      queEs: 'El 13, cuando esté hecho.',
      porQue:
        'No hay ninguna variable compartida entre los dos pasos, y por eso no hace falta proteger nada.',
    },
    {
      id: 'suma/salida',
      padre: 'suma',
      nombre: 'Lo que sale',
      categoria: 'norma',
      queEs: 'El 55 que manda la cadena.',
      porQue: 'Si en vez de devolver algo lanza una excepción, por la cadena baja un error.',
    },
    {
      id: 'espera',
      padre: null,
      nombre: 'Empezar y esperar',
      categoria: 'norma',
      queEs: 'La única línea que pone a trabajar a alguien.',
      porQue: 'Hasta aquí solo se han construido objetos.',
      cita: p2300('§1.3.1'),
    },
    {
      id: 'espera/reparto',
      padre: 'espera',
      nombre: 'Lo que se guarda',
      categoria: 'norma',
      queEs: 'Se saca el único valor de una tupla.',
      porQue: 'Una cadena puede mandar varios valores a la vez, y por eso vienen en una tupla.',
      termino: 'ligadura-estructurada',
    },
    {
      id: 'espera/sync-wait',
      padre: 'espera',
      nombre: 'El que espera',
      categoria: 'norma',
      queEs: 'Une la cadena a un receptor suyo, la pone en marcha y para este hilo hasta que contesten.',
      porQue: 'Es el paso de lo que va por su cuenta a un programa corriente, que va línea a línea.',
      sinElla: 'La cadena se destruye al final sin que se haya ejecutado nada.',
      cita: n5050('§33.9.13.1, párr. 10'),
    },
    {
      id: 'espera/value',
      padre: 'espera',
      nombre: 'Si ha llegado algo',
      categoria: 'norma',
      queEs: 'Abre el `optional` que devuelve `sync_wait`.',
      porQue:
        'Si alguien cancela el trabajo no hay ningún valor, y el `optional` viene vacío. Un error no pasa por aquí, porque `sync_wait` lo vuelve a lanzar.',
      cita: n5050('§33.9.13.1, párrs. 3 y 9'),
    },
  ],
  fuentes: [n5050('§33.9'), p2300('§1.3.1')],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'empieza/planificador',
      hacia: 'empieza/emisor',
      explicacion: 'El planificador es el que sabe dónde hay un hilo libre.',
    },
    {
      tipo: 'alimenta',
      desde: 'empieza',
      hacia: 'trece/anterior',
      explicacion: 'Manda una señal sin valor, y con ella empieza el primer paso.',
    },
    {
      tipo: 'espera',
      desde: 'trece/funcion',
      hacia: 'trece/anterior',
      explicacion: 'No se llama hasta que el emisor de antes ha acabado.',
    },
    {
      tipo: 'alimenta',
      desde: 'trece',
      hacia: 'suma/anterior',
      explicacion: 'Lo que devuelve la primera función lo recibe la segunda.',
    },
    {
      tipo: 'alimenta',
      desde: 'trece/funcion',
      hacia: 'suma/entrada',
      explicacion: 'El 13 pasa de una a otra como un argumento corriente.',
    },
    {
      tipo: 'transforma',
      desde: 'suma/entrada',
      hacia: 'suma/salida',
      explicacion: 'Entra un 13 y sale un 55.',
    },
    {
      tipo: 'controla',
      desde: 'espera/sync-wait',
      hacia: 'empieza',
      explicacion: 'Al ponerse en marcha, lo primero que se despierta es el principio de la cadena.',
    },
    {
      tipo: 'espera',
      desde: 'espera',
      hacia: 'suma',
      explicacion: 'El hilo se queda parado hasta que contesta el último eslabón.',
    },
    {
      tipo: 'alimenta',
      desde: 'suma/salida',
      hacia: 'espera/value',
      explicacion: 'El 55 llega dentro de una tupla, y la tupla dentro de un `optional`.',
    },
    {
      tipo: 'alimenta',
      desde: 'espera/value',
      hacia: 'espera/reparto',
      explicacion: 'De la tupla se saca su único elemento.',
    },
  ],
  recorridos: [
    {
      id: 'por-donde-baja-el-trece',
      titulo: 'Por dónde baja el 13',
      pasos: [
        { pieza: 'espera/sync-wait', texto: 'Se empieza por abajo. Hasta esta línea nadie ha trabajado.' },
        { pieza: 'empieza/planificador', texto: 'El planificador busca un hilo libre.' },
        { pieza: 'trece/funcion', texto: 'En ese hilo se llama a la primera función, que devuelve 13.' },
        { pieza: 'suma/entrada', texto: 'El 13 entra en la segunda, en el mismo hilo.' },
        { pieza: 'suma/salida', texto: 'Sale un 55.' },
        { pieza: 'espera/value', texto: 'El hilo que esperaba despierta y abre lo que le han dejado.' },
        { pieza: 'espera/reparto', texto: 'Y el 55 acaba en `total`.' },
      ],
    },
  ],
};

export default diseccion;
