import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const SPANNER = '16_pap_2012_corbett_dean_spanner_google_osdi';
const RELOJ: Cita = { recurso: SPANNER, lugar: '§3 y tabla 1, p. 5' };
const REGLAS: Cita = { recurso: SPANNER, lugar: '§4.1.2, p. 7' };
const LECTURA: Cita = { recurso: SPANNER, lugar: '§4.1.3, p. 7, y §4.1.4, p. 7' };

const piezas: readonly Pieza[] = [
  {
    id: 'primera',
    padre: null,
    nombre: 'La transferencia',
    categoria: 'ilustracion',
    queEs: 'La primera transacción, que se confirma en Madrid en el milisegundo 0.',
    porQue: 'Termina antes de que empiece la otra, y su marca tiene que ser menor.',
    cita: REGLAS,
  },
  {
    id: 'primera/intervalo',
    padre: 'primera',
    nombre: 'Entre −3 y 5',
    ingles: 'TTinterval',
    categoria: 'ilustracion',
    queEs: 'Lo que contesta el reloj de Madrid cuando se le pregunta la hora. Son 8 ms de ancho.',
    porQue: 'El 0, que es la hora de verdad, está dentro. Madrid no sabe en qué punto.',
    termino: 'truetime',
    cita: RELOJ,
  },
  {
    id: 'primera/marca',
    padre: 'primera',
    nombre: 'La marca, 5',
    ingles: 'commit timestamp',
    categoria: 'implementacion',
    queEs: 'El extremo más tardío del intervalo. Es la hora que llevarán los datos.',
    porQue: 'Con cualquier hora más temprana se podría quedar por detrás de algo que ya ha terminado.',
    cita: REGLAS,
  },
  {
    id: 'primera/espera',
    padre: 'primera',
    nombre: 'La espera, 8 ms',
    ingles: 'commit wait',
    categoria: 'implementacion',
    queEs: 'Madrid mira el reloj hasta que el extremo más temprano pasa del 5.',
    porQue: 'Son dos veces el margen de error. Mientras tanto se está escribiendo en las copias.',
    sinElla:
      'Se contestaría en el 0, y quien preguntara enseguida en Bogotá podría recibir una marca menor que 5.',
    termino: 'espera-de-confirmacion',
    cita: REGLAS,
  },
  {
    id: 'primera/respuesta',
    padre: 'primera',
    nombre: 'Se contesta, en el 8',
    categoria: 'ilustracion',
    queEs: 'La primera vez que alguien de fuera puede saber que la transferencia está hecha.',
    porQue: 'La hora 5 ha pasado ya en todas partes, también en las máquinas que no se han enterado.',
    cita: REGLAS,
  },
  {
    id: 'segunda',
    padre: null,
    nombre: 'La retirada',
    categoria: 'ilustracion',
    queEs: 'La segunda transacción. Empieza en Bogotá en el milisegundo 9, tras ver la primera.',
    porQue: 'Spanner no sabe que la ha visto. Nadie se lo ha dicho.',
    cita: REGLAS,
  },
  {
    id: 'segunda/intervalo',
    padre: 'segunda',
    nombre: 'Entre 6 y 14',
    ingles: 'TTinterval',
    categoria: 'ilustracion',
    queEs: 'Lo que contesta el reloj de Bogotá, que va un milisegundo adelantado y no lo sabe.',
    porQue: 'La hora de verdad es 9, y el extremo más tardío no puede ser menor que ella.',
    termino: 'truetime',
    cita: RELOJ,
  },
  {
    id: 'segunda/marca',
    padre: 'segunda',
    nombre: 'La marca, 14',
    ingles: 'commit timestamp',
    categoria: 'implementacion',
    queEs: 'Mayor que 5 sin que las dos máquinas hayan hablado.',
    porQue: 'El 5 ya había pasado cuando empezó, y su marca es de ahora o de después.',
    termino: 'consistencia-externa',
    cita: REGLAS,
  },
  {
    id: 'lectura',
    padre: null,
    nombre: 'Quien lee a la hora 10',
    ingles: 'snapshot read',
    categoria: 'implementacion',
    queEs: 'Pide las dos cuentas tal como estaban a la hora 10, sin cerrojos.',
    porQue: 'Ve la transferencia, que es del 5, y no la retirada, que es del 14.',
    cita: LECTURA,
  },
];

const lamina: Lamina = {
  id: 'lam-espera-de-commit',
  titulo: 'Ocho milisegundos para no equivocarse de orden',
  pregunta: 'Las dos máquinas no se dicen nada. ¿Por qué la segunda marca sale mayor?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'primera/intervalo',
      hacia: 'primera/marca',
      explicacion: 'La marca es su extremo más tardío.',
    },
    {
      tipo: 'controla',
      desde: 'primera/marca',
      hacia: 'primera/espera',
      explicacion: 'Se espera hasta que el reloj asegure que esa hora ha pasado.',
    },
    {
      tipo: 'precede',
      desde: 'primera/espera',
      hacia: 'primera/respuesta',
      explicacion: 'Antes de que acabe no se contesta ni se enseñan los datos.',
    },
    {
      tipo: 'precede',
      desde: 'primera/respuesta',
      hacia: 'segunda/intervalo',
      explicacion: 'Alguien ve la transferencia, llama por teléfono, y entonces empieza la retirada.',
    },
    {
      tipo: 'alimenta',
      desde: 'segunda/intervalo',
      hacia: 'segunda/marca',
      explicacion: 'La misma regla, con el reloj de otra máquina.',
    },
    {
      tipo: 'precede',
      desde: 'primera/marca',
      hacia: 'segunda/marca',
      explicacion: 'El orden de las marcas es el orden en que ocurrieron las cosas.',
    },
    {
      tipo: 'alimenta',
      desde: 'primera/marca',
      hacia: 'lectura',
      explicacion: 'Un 5 es menor que 10, así que la transferencia se ve.',
    },
    {
      tipo: 'precede',
      desde: 'lectura',
      hacia: 'segunda/marca',
      explicacion: 'Un 14 es mayor que 10. La retirada queda fuera aunque ya esté hecha.',
    },
    {
      tipo: 'precede',
      desde: 'primera',
      hacia: 'segunda',
      explicacion: 'Una ha terminado cuando la otra empieza.',
    },
  ],
  recorridos: [
    {
      id: 'el-orden',
      titulo: 'De una marca a la otra',
      pasos: [
        { pieza: 'primera/intervalo', texto: 'Madrid pregunta la hora, y le contestan con dos.' },
        { pieza: 'primera/marca', texto: 'Se queda con la más tardía, el 5.' },
        { pieza: 'primera/espera', texto: 'Espera hasta estar segura de que el 5 ha pasado.' },
        { pieza: 'primera/respuesta', texto: 'En el 8 contesta. Ya puede saberlo cualquiera.' },
        { pieza: 'segunda/intervalo', texto: 'En el 9 empieza otra en Bogotá, con su reloj.' },
        { pieza: 'segunda/marca', texto: 'Su marca es 14. No podía salir menor que 9.' },
      ],
    },
  ],
  omite: [
    'Los votos y las copias. Las dos transacciones pasan por la confirmación en dos fases y por Paxos.',
    'Lo que tarda la segunda en confirmarse, que también tiene que esperar.',
  ],
  fuentes: [RELOJ, REGLAS, LECTURA],
};

export default lamina;
