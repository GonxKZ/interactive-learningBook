/** Los tres servidores del club, con las mismas jugadas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { contar, describir } from './narracion.ts';
import { examinar, piezas, todas } from './piezas.ts';
import { alternativas, HILOS, iniciar, reducir, siguiente } from './turnos.ts';
import type { Accion, Configuracion, Estado, Reparto } from './turnos.ts';

export interface SucesoContado {
  readonly texto: string;
  /** Las piezas que este paso deja distintas. */
  readonly cambian: readonly IdPieza[];
}

export const NOMBRE: Readonly<Record<Reparto, string>> = {
  mitades: 'Uno lee y cuatro contestan',
  lider: 'Por turnos',
  todos: 'Los cuatro a la vez',
};

const jugadasDe = ({ nucleo, cola, hilos, contestadas }: Estado): readonly number[] => [
  ...[...nucleo, ...cola, ...contestadas].map(({ de }) => de),
  ...hilos.flatMap(({ con }) => (con === null ? [] : [con.de])),
];

const motor: Motor<Configuracion, Estado, Accion, SucesoContado> = {
  id: 'ins-turnos-de-lider',
  iniciar,
  reducir: (antes, accion) => {
    const { estado, sucesos } = reducir(antes, accion);
    const cambian = todas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return { estado, sucesos: sucesos.map((suceso) => ({ texto: contar(suceso, estado), cambian })) };
  },
  siguiente,
  alternativas,
  describir,
  narrar: ({ texto, cambian }) => ({ texto, piezas: cambian }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada jugada está en un solo sitio',
      seCumple: (estado) => {
        const estan = jugadasDe(estado);
        return new Set(estan).size === estan.length;
      },
    },
    {
      nombre: 'por turnos, en el puesto hay como mucho uno',
      seCumple: ({ reparto, hilos }) =>
        reparto === 'todos' || hilos.filter(({ donde }) => donde === 'puesto').length <= 1,
    },
  ],
};

const DE_UNA_EN_UNA = [1, 1, 1] as const;
const CINCO = [5] as const;
/** Lo que esperó la que más, contado en hilos que se despiertan. */
const elQueMasEspera = ({ contestadas }: Estado): number =>
  Math.max(0, ...contestadas.map(({ despertares }) => despertares));

export const mesaDeLosTurnos: Mesa<Configuracion, Estado, Accion, SucesoContado> = {
  ficha: {
    id: 'ins-turnos-de-lider',
    titulo: '¿Quién espera a que se despierte un hilo?',
    resumen:
      'Llegan jugadas al club, y las contestan cuatro hilos. Se reparten el trabajo con una cola, por turnos o esperando todos a la vez.',
    representa: [
      'Las llamadas al sistema, las veces que un hilo se duerme y la memoria que se pide son las de los tres programas del capítulo.',
      'De una en una salen las cuentas que se midieron. Siete entradas al núcleo por jugada con la cola y con los turnos, y cuatro si esperan todos.',
      'Si te avisan y llegas tarde, te vuelves a dormir.',
    ],
    omite: [
      'El tiempo. Un paso puede ser un microsegundo o un análisis de medio minuto, y por eso puedes elegir quién sigue.',
      'Cuando dos hilos quieren el cerrojo a la vez, el segundo también se duerme un momento. No se cuenta.',
      'Las conexiones que se abren y se cierran. Aquí ya están todos sentados.',
    ],
    fuentes: [
      { recurso: '16_pap_2000_schmidt_pyarali_leader_followers_pattern', lugar: '§2, p. 2, y §13, p. 14' },
      { recurso: '16_pap_1995_schmidt_cranor_half_sync_half_async_pattern', lugar: 'p. 1 y 10' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'de-una-en-una',
      titulo: 'Tres jugadas, de una en una',
      invitacion:
        'Cada punto debajo de una jugada es un hilo que se ha tenido que despertar mientras ella esperaba. Compara los puntos, y compara las cuentas de abajo.',
      configuracion: { reparto: 'mitades', tandas: DE_UNA_EN_UNA },
      horizonte: 12,
      fotogramas: [0, 2, 4, 12],
      comparar: {
        rotulos: ['Con una cola', 'Por turnos'],
        configuracion: { reparto: 'lider', tandas: DE_UNA_EN_UNA },
      },
      prediccion: {
        pregunta:
          '¿A cuántos hilos que se despiertan espera cada jugada con los turnos, si con la cola espera a dos?',
        opciones: ['A ninguno', 'A uno', 'A los mismos dos'],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => Math.min(2, elQueMasEspera(estado)),
        explicacion: ([{ estado: cola }, { estado: turnos }]) =>
          `A ${elQueMasEspera(turnos) === 1 ? 'uno' : elQueMasEspera(turnos)}, el que la lee, que también la contesta. Dormirse, se duermen igual, ${cola.cuentas.duerme} veces en cada historia. Pero al que se despierta para ocupar el puesto ya no lo espera nadie. Y no se pide memoria, que con la cola han sido ${cola.cuentas.pide} veces.`,
      },
    },
    {
      id: 'cinco-a-la-vez',
      titulo: 'Cinco a la vez para cuatro hilos',
      invitacion:
        'La quinta tiene que esperar en los dos servidores. Fíjate en dónde espera, y en si queda alguien en `epoll_wait`.',
      configuracion: { reparto: 'lider', tandas: CINCO },
      horizonte: 16,
      fotogramas: [0, 3, 8, 14],
      comparar: {
        rotulos: ['Por turnos', 'Con una cola'],
        configuracion: { reparto: 'mitades', tandas: CINCO },
      },
      prediccion: {
        pregunta: '¿Cuántos hilos se despiertan antes de que alguien lea la cuarta, si se turnan?',
        opciones: ['Uno', 'Dos', 'Cuatro'],
        segun: 'las-dos-historias',
        correcta: ([{ estado }]) => Math.max(0, [1, 2, 4].indexOf(elQueMasEspera(estado))),
        explicacion: ([{ estado: turnos }, { estado: cola }]) =>
          `${elQueMasEspera(turnos) === 4 ? 'Cuatro' : elQueMasEspera(turnos)}. Cada líder despierta al siguiente, y ascienden de uno en uno. Con la cola, el que lee los avisa a todos seguidos, y ninguna espera a más de ${elQueMasEspera(cola) === 2 ? 'dos' : elQueMasEspera(cola)}. La quinta la recoge en las dos historias el primero que acaba.`,
      },
    },
    {
      id: 'sin-turnos',
      titulo: 'Esperar todos a la vez',
      invitacion:
        '`epoll` le da cada aviso a uno solo, así que pueden esperar los cuatro en el mismo sitio. No hay puesto, ni cerrojo, ni a quién avisar.',
      configuracion: { reparto: 'lider', tandas: DE_UNA_EN_UNA },
      horizonte: 12,
      fotogramas: [0, 2, 3, 12],
      comparar: {
        rotulos: ['Por turnos', 'Los cuatro a la vez'],
        configuracion: { reparto: 'todos', tandas: DE_UNA_EN_UNA },
      },
      prediccion: {
        pregunta: `¿Cuántas veces se duerme un hilo con tres jugadas si esperan los ${HILOS === 4 ? 'cuatro' : HILOS} a la vez?`,
        opciones: ['Tres', 'Seis, como por turnos', 'Doce, porque se despiertan todos'],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => Math.max(0, [3, 6, 12].indexOf(estado.cuentas.duerme)),
        explicacion: ([{ estado: turnos }, { estado: todos }]) =>
          `Se duermen ${todos.cuentas.duerme} veces, una por jugada, porque el núcleo solo despierta a uno. Por turnos son ${turnos.cuentas.duerme}. Y entran en el núcleo ${todos.cuentas.entra} veces en lugar de ${turnos.cuentas.entra}, porque no hay que avisar a nadie.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Decide quién sigue',
      invitacion:
        'Elige cómo se reparten el trabajo y cuántas jugadas llegan juntas. Prueba a que el líder conteste antes de que se despierte el que iba a ocupar su puesto.',
      configuracion: { reparto: 'lider', tandas: [2, 2, 2] },
      horizonte: 30,
      fotogramas: [0, 2, 5],
    },
  ],
};

export default registrar(mesaDeLosTurnos);
