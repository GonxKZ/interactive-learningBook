import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DAPPER = '16_pap_2010_sigelman_barroso_burrows_dapper_tracing_google';
const ARBOL: Cita = { recurso: DAPPER, lugar: 'p. 3' };
const RELOJES: Cita = { recurso: DAPPER, lugar: 'p. 4' };

const piezas: readonly Pieza[] = [
  {
    id: 'traza',
    padre: null,
    nombre: 'La traza',
    ingles: 'trace',
    categoria: 'implementacion',
    queEs: 'Todo lo que se ha apuntado de una sola petición, en las cinco máquinas por las que ha pasado.',
    porQue: 'Cada máquina escribe en su propio archivo. Juntas forman un árbol que empieza en A.',
    termino: 'traza-distribuida',
    cita: ARBOL,
  },
  {
    id: 'traza/numero',
    padre: 'traza',
    nombre: 'El número de la traza',
    ingles: 'trace id',
    categoria: 'implementacion',
    queEs: 'Un entero de 64 bits sacado al azar al llegar la petición. Aquí, e4482eff239fc724.',
    porQue: 'Con tantos números posibles, que salga dos veces el mismo es muy poco probable.',
    sinElla: 'No se sabría cuáles, de los miles de apuntes que hay en cada archivo, son de esta petición.',
    cita: ARBOL,
  },
  {
    id: 'traza/a',
    padre: 'traza',
    nombre: 'A.pedir',
    ingles: 'root span',
    categoria: 'ilustracion',
    queEs: 'El servidor que ha recibido la petición de la persona. Tarda 47 ms, que son los de la traza.',
    porQue: 'Es la raíz. No la ha llamado ningún otro tramo, así que no tiene padre.',
    termino: 'tramo-de-traza',
    cita: ARBOL,
  },
  {
    id: 'traza/b',
    padre: 'traza',
    nombre: 'B.buscar',
    ingles: 'span',
    categoria: 'ilustracion',
    queEs: 'Dura 30 ms y va a la vez que C.',
    porQue: 'Cuando B termina, C sigue. Si B tardara diez milisegundos menos, A acabaría a la misma hora.',
    termino: 'tramo-de-traza',
    cita: ARBOL,
  },
  {
    id: 'traza/c',
    padre: 'traza',
    nombre: 'C.ficha',
    ingles: 'span',
    categoria: 'ilustracion',
    queEs: 'Dura 40 ms, y 34 los pasa esperando a D y a E.',
    porQue: 'Llama primero a D y, cuando le contesta, a E.',
    termino: 'tramo-de-traza',
    cita: ARBOL,
  },
  {
    id: 'traza/d',
    padre: 'traza',
    nombre: 'D.texto',
    ingles: 'span',
    categoria: 'ilustracion',
    queEs: 'Dura 9 ms. Empieza en cuanto C ha hecho lo suyo.',
    porQue: 'Mientras D trabaja, a E no se le ha pedido todavía nada.',
    termino: 'tramo-de-traza',
    cita: ARBOL,
  },
  {
    id: 'traza/e',
    padre: 'traza',
    nombre: 'E.foto',
    ingles: 'span',
    categoria: 'ilustracion',
    queEs: 'El más largo de los de abajo, 21 ms.',
    porQue: 'Lo que tarde E de más lo tardan también C y A. Está en el camino crítico.',
    termino: 'tramo-de-traza',
    cita: ARBOL,
  },
  {
    id: 'traza/e/numero',
    padre: 'traza/e',
    nombre: 'El número del tramo',
    ingles: 'span id',
    categoria: 'implementacion',
    queEs: 'Otro entero de 64 bits al azar, distinto en cada tramo.',
    porQue: 'La misma traza puede llamar tres veces al mismo método de la misma máquina.',
    sinElla: 'Las llamadas repetidas se mezclarían en una sola.',
    cita: ARBOL,
  },
  {
    id: 'traza/e/padre',
    padre: 'traza/e',
    nombre: 'El número del padre',
    ingles: 'parent id',
    categoria: 'implementacion',
    queEs: 'El número del tramo de C, que le ha llegado con la petición.',
    porQue: 'Con uno en cada tramo se vuelve a montar el árbol, estén donde estén los apuntes.',
    sinElla: 'Se vería que han trabajado cinco máquinas y no quién ha llamado a quién.',
    cita: ARBOL,
  },
  {
    id: 'traza/e/pide',
    padre: 'traza/e',
    nombre: 'C lo pide',
    ingles: 'client send',
    categoria: 'implementacion',
    queEs: 'La hora en la que C manda la petición, según el reloj de C.',
    porQue: 'La apunta la máquina que llama, así que en un tramo hay horas de dos relojes.',
    cita: RELOJES,
  },
  {
    id: 'traza/e/recibe',
    padre: 'traza/e',
    nombre: 'E lo recibe',
    ingles: 'server recv',
    categoria: 'implementacion',
    queEs: 'La hora en la que le llega a E, según el reloj de E.',
    porQue: 'Lo que hay entre que C pide y E recibe es la red de ida, o la diferencia entre los relojes.',
    cita: RELOJES,
  },
  {
    id: 'traza/e/contesta',
    padre: 'traza/e',
    nombre: 'E contesta',
    ingles: 'server send',
    categoria: 'implementacion',
    queEs: 'La hora en la que E ha terminado, según el reloj de E.',
    porQue:
      'Las dos del medio son del mismo reloj. Lo que duró el trabajo sale bien aunque ese reloj vaya mal.',
    cita: RELOJES,
  },
  {
    id: 'traza/e/tiene',
    padre: 'traza/e',
    nombre: 'C tiene la respuesta',
    ingles: 'client recv',
    categoria: 'implementacion',
    queEs: 'La hora en la que la respuesta llega a C, otra vez según el reloj de C.',
    porQue:
      'E ha tenido que contestar antes. Con eso se sabe entre qué dos valores está la diferencia de los relojes.',
    cita: RELOJES,
  },
  {
    id: 'traza/e/anotacion',
    padre: 'traza/e',
    nombre: 'Una anotación',
    ingles: 'annotation',
    categoria: 'implementacion',
    queEs: 'Algo que ha querido apuntar quien escribió E, como que la foto no estaba en la caché.',
    porQue: 'Las horas dicen que E tardó. La anotación puede decir por qué.',
    cita: RELOJES,
  },
];

const espera = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'espera',
  desde,
  hacia,
  explicacion,
});
const precede = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'precede',
  desde,
  hacia,
  explicacion,
});

const lamina: Lamina = {
  id: 'lam-arbol-de-tramos',
  titulo: 'Cinco tramos de la misma petición',
  pregunta: '¿Cuál de las cinco máquinas hay que hacer más rápida para que la persona espere menos?',
  piezas,
  relaciones: [
    espera(
      'traza/a',
      'traza/b',
      'Le ha pedido la búsqueda. No la ocupa, porque a la vez está esperando a C.',
    ),
    espera('traza/a', 'traza/c', 'No puede contestar hasta que tenga la ficha, que es la última en llegar.'),
    espera('traza/c', 'traza/d', 'Hasta que no tiene el texto no pide la foto.'),
    espera('traza/c', 'traza/e', 'Es lo último que le falta para terminar.'),
    precede('traza/d', 'traza/e', 'E no empieza hasta que D ha contestado.'),
    {
      tipo: 'describe',
      desde: 'traza/numero',
      hacia: 'traza/a',
      explicacion: 'Se saca aquí, y va en la cabecera de todas las llamadas que salgan de esta petición.',
    },
    {
      tipo: 'describe',
      desde: 'traza/e/numero',
      hacia: 'traza/e',
      explicacion: 'Junta lo que han apuntado de esta llamada las dos máquinas.',
    },
    {
      tipo: 'apunta',
      desde: 'traza/e/padre',
      hacia: 'traza/c',
      explicacion: 'Es el número de su tramo.',
    },
    precede(
      'traza/e/pide',
      'traza/e/recibe',
      'Nadie recibe algo que no se ha mandado, digan lo que digan los relojes.',
    ),
    precede('traza/e/recibe', 'traza/e/contesta', 'Los dos con el reloj de E. Aquí está el trabajo.'),
    precede('traza/e/contesta', 'traza/e/tiene', 'La respuesta no puede llegar antes de salir.'),
    {
      tipo: 'describe',
      desde: 'traza/e/anotacion',
      hacia: 'traza/e',
      explicacion: 'Lleva la hora y el texto que haya puesto quien escribió el programa.',
    },
  ],
  recorridos: [
    {
      id: 'camino-critico',
      titulo: 'A quién se estaba esperando',
      pasos: [
        { pieza: 'traza/a', texto: 'Se empieza por el final, cuando A contesta a los 47 ms.' },
        { pieza: 'traza/c', texto: 'Lo último que le llegó fue la ficha. B había acabado bastante antes.' },
        { pieza: 'traza/e', texto: 'Y lo último que le llegó a C fue la foto.' },
        {
          pieza: 'traza/d',
          texto: 'La foto se pidió al tener el texto, así que D también está en el camino.',
        },
      ],
    },
    {
      id: 'una-llamada',
      titulo: 'Cuatro horas de dos relojes',
      pasos: [
        { pieza: 'traza/e/pide', texto: 'C apunta la hora y manda la petición.' },
        {
          pieza: 'traza/e/recibe',
          texto: 'A E le llega, y apunta la suya. Su reloj va 40 ms por delante del de C.',
        },
        { pieza: 'traza/e/contesta', texto: 'Ha terminado. Entre estas dos hay 21 ms, y esos son de fiar.' },
        { pieza: 'traza/e/tiene', texto: 'C tiene la foto y vuelve a mirar su reloj.' },
      ],
    },
  ],
  omite: [
    'Las otras miles de peticiones que las cinco máquinas estaban atendiendo a la vez.',
    'Los números y las horas de los otros cuatro tramos, que son como los de E. A no tiene más que las dos del servidor.',
  ],
  fuentes: [ARBOL, RELOJES],
};

export default lamina;
