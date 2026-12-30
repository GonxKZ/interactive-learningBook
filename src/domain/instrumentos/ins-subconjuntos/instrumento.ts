/**
 * Veinte clientes y doce servidores. Primero llegan los clientes, y cada uno se conecta a unos pocos. Después se apagan los
 * servidores en orden, como al poner una versión nueva, y lo que recibían se lo reparten los otros.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cargaDe, losQueSeQuedanSin, repartir, sumaDe, trozosDe, turnoDe } from './reparto.ts';
import type { Manera, Plan, Trozo, Turno } from './reparto.ts';

export const SERVIDORES = 12;
export const CLIENTES = 20;
/** Con más apagados ya no queda casi nadie. */
export const SE_APAGAN = 4;
export const CUANTOS = [3, 4, 6] as const;
export type Cuantos = (typeof CUANTOS)[number];
/** Lo que llega a recibir uno, en clientes enteros, con cualquiera de las tres maneras. */
export const COMO_MUCHO: Readonly<Record<Cuantos, number>> = { 3: 5, 4: 7, 6: 5 };

export interface Configuracion {
  readonly manera: Manera;
  readonly cuantos: Cuantos;
  /** Cuántos se apagan si no toca nadie. */
  readonly apagan: number;
}
export interface Estado extends Configuracion {
  readonly llegados: number;
  readonly apagados: number;
}

export interface Accion {
  readonly tipo: 'sigue' | 'apaga' | 'enciende';
}
export type Suceso =
  | { readonly tipo: 'llega' | 'apaga'; readonly queda: Estado }
  | { readonly tipo: 'enciende' }
  | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

export const planDe = ({ manera, cuantos }: Pick<Configuracion, 'manera' | 'cuantos'>): Plan => ({
  manera,
  servidores: SERVIDORES,
  cuantos,
});
interface Tabla {
  readonly turnos: readonly Turno[];
  readonly reparto: readonly (readonly number[])[];
  /** Lo que recibe cada servidor según van llegando clientes y, con todos, según se apagan. */
  readonly llegando: readonly (readonly (readonly Trozo[])[])[];
  readonly apagando: readonly (readonly (readonly Trozo[])[])[];
}
/** Todas las historias posibles, calculadas una vez. */
function tablaDe(manera: Manera, cuantos: Cuantos): Tabla {
  const plan = planDe({ manera, cuantos });
  const reparto = repartir(plan, CLIENTES);
  return {
    turnos: reparto.map((_, cliente) => turnoDe(plan, cliente)),
    reparto,
    llegando: Array.from({ length: CLIENTES + 1 }, (_, llegados) =>
      cargaDe(reparto.slice(0, llegados), plan, 0),
    ),
    apagando: Array.from({ length: SE_APAGAN + 1 }, (_, apagados) => cargaDe(reparto, plan, apagados)),
  };
}
const deCada = (manera: Manera): Readonly<Record<Cuantos, Tabla>> => ({
  3: tablaDe(manera, 3),
  4: tablaDe(manera, 4),
  6: tablaDe(manera, 6),
});
const TABLAS: Readonly<Record<Manera, Readonly<Record<Cuantos, Tabla>>>> = {
  azar: deCada('azar'),
  rondas: deCada('rondas'),
  orden: deCada('orden'),
};
const suTabla = ({ manera, cuantos }: Configuracion): Tabla => TABLAS[manera][cuantos];

/** La lista que mira un cliente, y qué trozo se lleva. */
export const elTurnoDe = (estado: Estado, cliente: number): Turno =>
  suTabla(estado).turnos[cliente] ?? { lista: [], ronda: 0, trozo: 0 };
export const repartoDe = (estado: Estado): readonly (readonly number[])[] =>
  suTabla(estado).reparto.slice(0, estado.llegados);
export const lasCargas = (estado: Estado): readonly (readonly Trozo[])[] => {
  const { llegando, apagando } = suTabla(estado);
  return (estado.apagados === 0 ? llegando[estado.llegados] : apagando[estado.apagados]) ?? [];
};
/** Lo que recibiría cada uno si fuera igual para todos, en clientes enteros. */
export const loNormal = ({ llegados }: Estado): number => llegados / SERVIDORES;
export interface ElQueMas {
  readonly servidor: number;
  readonly carga: number;
}
export function elQueMas(estado: Estado): ElQueMas {
  const sumas = lasCargas(estado).map(sumaDe);
  const carga = Math.max(...sumas);
  return { servidor: sumas.indexOf(carga), carga };
}
export const sinNadie = (estado: Estado): readonly number[] =>
  losQueSeQuedanSin(repartoDe(estado), estado.apagados);
export const hanLlegado = ({ llegados }: Estado): boolean => llegados === CLIENTES;
/** El último en llegar, que es de quien se enseña la lista. Antes de que llegue nadie, el que va a llegar. */
export const elUltimo = ({ llegados }: Estado): number => Math.max(0, llegados - 1);

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

const lista = (partes: readonly (string | number)[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const losNumeros = (servidores: readonly number[]): string =>
  lista(servidores.map((servidor) => `el ${servidor}`));
/** Cuánto es, comparado con lo que tocaría. */
export function enVeces(estado: Estado, carga: number): string {
  const veces = Math.round((10 * carga) / loNormal(estado)) / 10;
  if (veces === 1) return 'lo normal';
  if (veces === 2) return 'el doble';
  if (veces === 3) return 'el triple';
  return `${String(veces).replace('.', ',')} veces lo normal`;
}
const enClientes = (cuantos: number): string => (cuantos === 1 ? '1 cliente' : `${cuantos} clientes`);
const PUESTO = ['primer', 'segundo', 'tercer', 'cuarto'] as const;

function narrarLlegada(estado: Estado): string {
  const cliente = elUltimo(estado);
  const { ronda, trozo } = elTurnoDe(estado, cliente);
  const suyos = losNumeros(repartoDe(estado)[cliente] ?? []);
  if (estado.manera === 'azar')
    return `El cliente ${cliente} baraja la lista y se queda con los primeros, ${suyos}.`;
  const cierra = trozo === trozosDe(planDe(estado)) - 1;
  const empieza =
    trozo > 0
      ? ''
      : estado.manera === 'rondas'
        ? `Empieza la ronda ${ronda}, con otra baraja. `
        : `Empieza la ronda ${ronda}, con la lista en orden. `;
  return `${empieza}Al cliente ${cliente} le toca el ${PUESTO[trozo] ?? ''} trozo, ${suyos}.${cierra ? ` Se acaba la ronda, y todos los servidores tienen ${ronda + 1}.` : ''}`;
}
function narrarApagado(estado: Estado): string {
  const cual = estado.apagados - 1;
  const suyos = repartoDe(estado).filter((servidores) => servidores.includes(cual)).length;
  const { servidor, carga } = elQueMas(estado);
  const sin = sinNadie(estado).length;
  return `Se apaga el ${cual}. ${
    suyos === 0
      ? 'No tenía ningún cliente.'
      : `${suyos === 1 ? 'Su cliente reparte' : `Sus ${suyos} clientes reparten`} lo mismo entre los que les quedan.`
  } El que más recibe es el ${servidor}, ${enVeces(estado, carga)}.${
    sin === 0 ? '' : ` ${sin === 1 ? 'Hay 1 cliente' : `Hay ${sin} clientes`} sin ningún servidor.`
  }`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  if (accion.tipo === 'enciende')
    return estado.apagados === 0
      ? nada
      : { estado: { ...estado, apagados: 0, apagan: 0 }, sucesos: [{ tipo: 'enciende' }] };
  if (accion.tipo === 'sigue' && !hanLlegado(estado)) {
    const queda: Estado = { ...estado, llegados: estado.llegados + 1 };
    return { estado: queda, sucesos: [{ tipo: 'llega', queda }] };
  }
  // Solo se apagan servidores cuando han llegado todos, que antes no hay con qué comparar.
  const tope = accion.tipo === 'apaga' ? SE_APAGAN : estado.apagan;
  if (!hanLlegado(estado) || estado.apagados >= tope) return nada;
  const queda: Estado = { ...estado, apagados: estado.apagados + 1 };
  return { estado: queda, sucesos: [{ tipo: 'apaga', queda }] };
}
export const sePuedeApagar = (estado: Estado): boolean => hanLlegado(estado) && estado.apagados < SE_APAGAN;

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinarServidor(estado: Estado, servidor: number): PiezaViva {
  const suyos = lasCargas(estado)[servidor] ?? [];
  const apagado = servidor < estado.apagados;
  return {
    id: `servidor/${servidor}`,
    padre: 'armario',
    nombre: `El servidor ${servidor}`,
    valor: apagado
      ? 'apagado'
      : estado.apagados > 0
        ? `${enClientes(suyos.length)}, ${enVeces(estado, sumaDe(suyos))}`
        : enClientes(suyos.length),
    explicacion: apagado
      ? 'Sus clientes se reparten lo que le mandaban a él.'
      : suyos.length === 0
        ? 'Todavía no se ha conectado nadie.'
        : `${suyos.length === 1 ? 'Es el cliente' : 'Son los clientes'} ${lista(suyos.map(({ cliente }) => cliente))}.`,
    partes: [],
    relaciones: [],
  };
}

const COMO_SE_ELIGE: Readonly<Record<Manera, string>> = {
  azar: 'Cada cliente baraja por su cuenta y se queda con los primeros. Nadie mira lo que han elegido los demás.',
  rondas:
    'Los de una ronda barajan con la misma semilla y les sale la misma lista. Cada uno se queda con un trozo, y entre todos la gastan entera.',
  orden: 'La lista no se baraja. El primer trozo es siempre el mismo, y lo comparten los mismos clientes.',
};

function examinar(estado: Estado, id: string): PiezaViva | null {
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'lista') {
    const cliente = elUltimo(estado);
    const { ronda, lista: suya } = elTurnoDe(estado, cliente);
    return {
      ...suelta,
      nombre: estado.manera === 'azar' ? `La lista del cliente ${cliente}` : `La lista de la ronda ${ronda}`,
      valor: suya.join(', '),
      explicacion: COMO_SE_ELIGE[estado.manera],
    };
  }
  if (id === 'armario')
    return {
      ...suelta,
      nombre: 'Los doce servidores',
      valor: estado.apagados === 0 ? 'todos encendidos' : `${estado.apagados} de ${SERVIDORES} apagados`,
      explicacion:
        'Cada trozo de una barra es lo que manda un cliente, y mide más cuantos menos servidores le quedan a ese cliente.',
      partes: Array.from({ length: SERVIDORES }, (_, i) => `servidor/${i}`),
    };
  if (id === 'mas') {
    const { servidor, carga } = elQueMas(estado);
    const cuantos = lasCargas(estado)[servidor]?.length ?? 0;
    return {
      ...suelta,
      nombre: 'El que más recibe',
      valor: estado.apagados > 0 ? `el ${servidor}, ${enVeces(estado, carga)}` : enClientes(cuantos),
      explicacion:
        'Todas las máquinas tienen que aguantar lo que llega a recibir la que más, porque no se sabe cuál va a ser.',
    };
  }
  const servidor = Array.from({ length: SERVIDORES }, (_, i) => i).find((i) => id === `servidor/${i}`);
  return servidor === undefined ? null : examinarServidor(estado, servidor);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const haAcabado = (estado: Estado): boolean => hanLlegado(estado) && estado.apagados >= estado.apagan;
const cuantosClientes = (estado: Estado): readonly number[] =>
  (suTabla(estado).llegando[estado.llegados] ?? []).map((suyos) => suyos.length);

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-subconjuntos',
  iniciar: ({ manera, cuantos, apagan }) => ({ manera, cuantos, apagan, llegados: 0, apagados: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'enciende') return 'Enciende los apagados';
    if (accion.tipo === 'sigue' && !hanLlegado(estado)) return `Llega el cliente ${estado.llegados}`;
    if (!hanLlegado(estado)) return 'Espera a que lleguen todos los clientes';
    return estado.apagados < (accion.tipo === 'apaga' ? SE_APAGAN : estado.apagan)
      ? `Se apaga el ${estado.apagados}`
      : 'No se apaga ninguno más';
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llega':
        return { texto: narrarLlegada(suceso.queda), categoria: 'ilustracion' };
      case 'apaga':
        return { texto: narrarApagado(suceso.queda), categoria: 'ilustracion' };
      case 'enciende':
        return {
          texto: 'Vuelven a estar todos, y cada cliente reparte como antes.',
          categoria: 'ilustracion',
        };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: () => ['lista', 'armario', 'mas'],
  examinar,
  invariantes: [
    {
      nombre: 'llega todo lo que se manda, menos lo de quien no tiene a nadie',
      seCumple: (estado) => {
        const llega = lasCargas(estado).reduce((suma, suyos) => suma + sumaDe(suyos), 0);
        return Math.abs(llega - (estado.llegados - sinNadie(estado).length)) < 1e-9;
      },
    },
    {
      nombre: 'por rondas, del que más clientes tiene al que menos hay uno de diferencia',
      seCumple: (estado) => {
        const tienen = cuantosClientes(estado);
        return estado.manera === 'azar' || Math.max(...tienen) - Math.min(...tienen) <= 1;
      },
    },
    {
      nombre: 'no llegan más clientes de los que hay ni se apagan más servidores de la cuenta',
      seCumple: ({ llegados, apagados }) =>
        Number.isInteger(llegados) &&
        llegados >= 0 &&
        llegados <= CLIENTES &&
        apagados >= 0 &&
        apagados <= (llegados === CLIENTES ? SE_APAGAN : 0),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const { apagan } = datos.configuracion;
  return {
    ...datos,
    horizonte: CLIENTES + apagan,
    fotogramas: [6, CLIENTES, ...(apagan === 0 ? [] : [CLIENTES + apagan])],
  };
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'por-rondas',
    titulo: 'Por rondas, y cada ronda con su baraja',
    invitacion:
      'Doce servidores, y tres para cada cliente. Cuando hayan llegado los veinte, se apagan tres servidores seguidos.',
    configuracion: { manera: 'rondas', cuantos: 3, apagan: 3 },
    prediccion: {
      pregunta: '¿Cuánto recibirá el que más, con el 0, el 1 y el 2 apagados?',
      opciones: ['Lo mismo que antes', 'Más que antes, sin llegar al doble', 'El doble o más'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const veces = elQueMas(estado).carga / loNormal(estado);
        return veces < 1.05 ? 0 : veces < 2 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const { servidor, carga } = elQueMas(estado);
        return `El ${servidor} recibe ${enVeces(estado, carga)}. Los clientes de los tres apagados tenían también otros servidores, distintos en cada ronda, y lo suyo se reparte entre muchos.`;
      },
    },
  }),
  escena({
    id: 'sin-barajar',
    titulo: 'Por rondas, con la lista en orden',
    invitacion: 'Ahora no baraja nadie. Mira de qué color es cada fila, y después lo que pasa al apagar.',
    configuracion: { manera: 'orden', cuantos: 3, apagan: 3 },
    prediccion: {
      pregunta: '¿Qué les pasará a los clientes del 0 cuando se apaguen el 0, el 1 y el 2?',
      opciones: ['Se irán con los otros nueve', 'Se irán todos con el 3', 'Se quedarán sin servidor'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => (sinNadie(estado).length > 0 ? 2 : 0),
      explicacion: ([{ estado }]) =>
        `Se quedan ${sinNadie(estado).length} sin servidor. Todos los que tenían el 0 tenían también el 1 y el 2, y ninguno más. Un paso antes, el 2 recibía lo de los tres.`,
    },
  }),
  escena({
    id: 'al-azar',
    titulo: 'Cada cliente elige al azar',
    invitacion:
      'Veinte clientes a tres servidores cada uno son sesenta conexiones, cinco para cada servidor.',
    configuracion: { manera: 'azar', cuantos: 3, apagan: 0 },
    prediccion: {
      pregunta: '¿Cuántos clientes le tocarán al que más, si de media son cinco?',
      opciones: ['Cinco', 'Seis', 'Siete o más'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const mas = Math.max(...cuantosClientes(estado));
        return mas <= 5 ? 0 : mas === 6 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const tienen = cuantosClientes(estado);
        return `${Math.max(...tienen)}, y al que menos, ${Math.min(...tienen)}. Con tan pocas elecciones la suerte no se iguala. Todas las máquinas tendrían que aguantar lo de la que más.`;
      },
    },
  }),
  // La única que se puede ajustar. No pregunta nada, porque la respuesta sería otra con cada ajuste.
  escena({
    id: 'a-tu-manera',
    titulo: 'Con los números que quieras',
    invitacion:
      'Elige cómo reparten y cuántos servidores le tocan a cada uno. Cuando hayan llegado todos, apaga los que quieras.',
    configuracion: { manera: 'orden', cuantos: 4, apagan: 0 },
  }),
];

export const mesaDeSubconjuntos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-subconjuntos',
    titulo: 'A qué servidores llama cada cliente',
    resumen:
      'Veinte clientes que se conectan a unos pocos de doce servidores, y qué pasa cuando se apagan algunos.',
    representa: [
      'Las tres maneras del capítulo, al azar, por rondas y por rondas sin barajar.',
      'Lo que recibe cada servidor cuando los clientes de uno apagado se lo reparten entre los que les quedan.',
    ],
    omite: [
      'El tamaño. En Google son cientos de servidores y entre 20 y 100 para cada cliente. Con más, la suerte se iguala algo mejor.',
      'La baraja del programa. Con otra salen otros números, y las cuentas son las mismas.',
      'A quién de los suyos le manda cada petición. Aquí les manda a todos lo mismo.',
    ],
    fuentes: [
      {
        recurso: '16_lib_2016_google_sre_20_load_balancing_datacenter',
        lugar: '«A Subset Selection Algorithm: Random Subsetting» y «Deterministic Subsetting»',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeSubconjuntos);
