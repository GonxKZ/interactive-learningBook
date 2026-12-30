/**
 * Tres sucursales de un banco, unidas por tubos. El lector decide qué llega y cuándo, y empieza la foto desde la que quiera. Con
 * los tubos en orden, la foto cuadra siempre. Si un envío puede adelantar a otro, no.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  bancoNuevo,
  colaDe,
  dar,
  deVerdad,
  haAcabado,
  HAY,
  haEmpezadoLaFoto,
  laDe,
  losQueCaben,
  mismoPaso,
  SUCURSALES,
  total,
} from './banco.ts';
import type { Banco, Nombre, Paso } from './banco.ts';

export interface Configuracion {
  readonly enOrden: boolean;
  /** Lo que pasa si no toca nadie. Cuando se acaba, llega siempre el que hace más que salió. */
  readonly guion: readonly Paso[];
}
export interface Estado {
  readonly enOrden: boolean;
  readonly guion: readonly Paso[];
  readonly banco: Banco;
  /** Lo que han tenido las tres en cada momento, para saber si lo de la foto se dio alguna vez a la vez. */
  readonly momentos: readonly string[];
}

export type Accion = { readonly tipo: 'sigue' } | Paso;
export type Suceso =
  | {
      readonly tipo: 'pasa';
      readonly paso: Paso;
      readonly antes: Banco;
      readonly queda: Banco;
      readonly momentos: readonly string[];
    }
  | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

/** Lo que pasa si no elige nadie: lo que dice el guion o, si ya no vale, lo primero que salió. */
export function elQueToca({ enOrden, guion, banco }: Estado): Paso | null {
  const caben = losQueCaben(banco, enOrden);
  const [escrito] = guion;
  if (escrito !== undefined && caben.some((uno) => mismoPaso(uno, escrito))) return escrito;
  const numeroDe = (paso: Paso): number =>
    paso.tipo === 'llega' ? (colaDe(banco, paso)[paso.lugar]?.numero ?? Infinity) : Infinity;
  const llegadas = caben.filter((paso) => paso.tipo === 'llega');
  const [primera] = [...llegadas].sort((uno, otro) => numeroDe(uno) - numeroDe(otro));
  // Mientras quede algo por el camino, llega. Después, los envíos que falten y, si nadie la ha empezado, la foto.
  return primera ?? caben.find(({ tipo }) => tipo === 'manda') ?? caben[0] ?? null;
}
/** «90 90 60», lo que tienen las tres o lo que han anotado. */
const lasTres = ({ sucursales }: Banco, que: 'dinero' | 'anotado'): string =>
  sucursales.map((una) => una[que] ?? '?').join(' ');
export const puede = ({ banco, enOrden }: Estado, paso: Paso): boolean =>
  losQueCaben(banco, enOrden).some((uno) => mismoPaso(uno, paso));

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

const ARTICULO: Readonly<Record<Nombre, string>> = { norte: 'el norte', sur: 'el sur', este: 'el este' };
const AL: Readonly<Record<Nombre, string>> = { norte: 'al norte', sur: 'al sur', este: 'al este' };
const DEL: Readonly<Record<Nombre, string>> = { norte: 'del norte', sur: 'del sur', este: 'del este' };
const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  const paso = accion.tipo === 'sigue' ? elQueToca(estado) : accion;
  if (paso === null || !puede(estado, paso)) return nada;
  const [escrito, ...quedan] = estado.guion;
  const queda = dar(estado.banco, paso);
  const momentos = [...new Set([...estado.momentos, lasTres(queda, 'dinero')])];
  return {
    // En cuanto se hace otra cosa, el guion ya no sirve.
    estado: {
      ...estado,
      guion: escrito !== undefined && mismoPaso(escrito, paso) ? quedan : [],
      banco: queda,
      momentos,
    },
    sucesos: [{ tipo: 'pasa', paso, antes: estado.banco, queda, momentos }],
  };
}

function narrarLlegada(
  { de, a, lugar }: Extract<Paso, { tipo: 'llega' }>,
  antes: Banco,
  queda: Banco,
): string {
  const mensaje = colaDe(antes, { de, a })[lugar];
  if (mensaje === undefined) return '';
  const [era, es] = [laDe(antes, a), laDe(queda, a)];
  const adelanta = lugar === 0 ? '' : ' Ha adelantado a otro que salió antes.';
  if (mensaje.cuanto === null)
    return era.anotado === null
      ? `${enMayuscula(AL[a])} le llega el marcador ${DEL[de]}. Se anota con ${es.anotado ?? 0} y manda los suyos.${adelanta}`
      : `${enMayuscula(AL[a])} le llega el marcador ${DEL[de]}, y por ese tubo ya no espera nada más.${adelanta}`;
  const llega = `${enMayuscula(AL[a])} le llegan ${mensaje.cuanto} ${DEL[de]}, y tiene ${es.dinero}.${adelanta}`;
  if (era.anotado === null) return llega;
  return era.cerrados.includes(de)
    ? `${llega} El marcador de ese tubo ya había pasado, y no los pone en la foto.`
    : `${llega} Ya se había anotado y el marcador ${DEL[de]} no ha llegado, así que venían de camino, y los apunta.`;
}
/** Una foto que cuadra no tiene por qué ser la de ningún momento: basta con que lo que falte esté apuntado como de camino. */
function siSeDio(queda: Banco, momentos: readonly string[]): string {
  const anotado = lasTres(queda, 'anotado');
  const [norte, sur, este] = anotado.split(' ');
  return momentos.includes(anotado)
    ? ' Hubo un momento en que las tres tenían justo lo que anotaron.'
    : ` Las tres no han tenido nunca ${norte}, ${sur} y ${este} a la vez, y aun así no falta nada, porque lo que iba por los tubos está apuntado.`;
}
function narrar({ paso, antes, queda, momentos }: Extract<Suceso, { tipo: 'pasa' }>): string {
  const suma = total(antes) === null ? total(queda) : null;
  const final =
    suma === null
      ? ''
      : ` La foto está hecha y suma ${suma}${
          suma === HAY
            ? `, lo que hay.${siSeDio(queda, momentos)}`
            : `. Hay ${HAY}, y ${suma > HAY ? `sobran ${suma - HAY}` : `faltan ${HAY - suma}`}.`
        }`;
  switch (paso.tipo) {
    case 'manda': {
      const [envio] = laDe(antes, paso.quien).planes;
      return `${enMayuscula(ARTICULO[paso.quien])} manda ${envio?.cuanto ?? 0} ${AL[envio?.a ?? 'sur']}. Le quedan ${laDe(queda, paso.quien).dinero}.`;
    }
    case 'anota':
      return `Empieza la foto. ${enMayuscula(ARTICULO[paso.quien])} se anota con ${laDe(queda, paso.quien).anotado ?? 0} y manda un marcador a cada una de las otras.`;
    case 'llega':
      return `${narrarLlegada(paso, antes, queda)}${final}`;
  }
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinarSucursal(estado: Estado, nombre: Nombre): PiezaViva {
  const suya = laDe(estado.banco, nombre);
  const camino = suya.enCamino.map(({ de, cuanto }) => `${cuanto} ${DEL[de]}`).join(' y ');
  return {
    id: nombre,
    padre: null,
    nombre: `La sucursal ${DEL[nombre]}`,
    valor: `tiene ${suya.dinero}`,
    explicacion:
      suya.anotado === null
        ? 'Todavía no se ha anotado.'
        : `Se anotó con ${suya.anotado}${camino === '' ? '' : `, y de camino le venían ${camino}`}. ${
            haAcabado(suya) ? 'Ya le han llegado los dos marcadores.' : 'Le falta algún marcador por llegar.'
          }`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { banco } = estado;
  const nombre = SUCURSALES.find((una) => una === id);
  if (nombre !== undefined) return examinarSucursal(estado, nombre);
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'foto') {
    const suma = total(banco);
    return {
      ...suelta,
      nombre: 'La foto',
      valor: suma === null ? (haEmpezadoLaFoto(banco) ? 'a medias' : 'sin empezar') : `suma ${suma}`,
      explicacion: `Lo que tenía cada sucursal al anotarse y lo que iba de camino. De verdad hay ${HAY}.`,
    };
  }
  return null;
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-marcadores-de-chandy-lamport',
  iniciar: ({ enOrden, guion }) => ({
    enOrden,
    guion,
    banco: bancoNuevo,
    momentos: [lasTres(bancoNuevo, 'dinero')],
  }),
  reducir,
  siguiente: (estado) => (elQueToca(estado) === null ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    const paso = accion.tipo === 'sigue' ? elQueToca(estado) : accion;
    if (paso === null) return 'Ya no queda nada por el camino';
    switch (paso.tipo) {
      case 'manda': {
        const [envio] = laDe(estado.banco, paso.quien).planes;
        return envio === undefined
          ? `${enMayuscula(ARTICULO[paso.quien])} no tiene nada que mandar`
          : `${enMayuscula(ARTICULO[paso.quien])} manda ${envio.cuanto} ${AL[envio.a]}`;
      }
      case 'anota':
        return `Empieza la foto en ${ARTICULO[paso.quien]}`;
      case 'llega': {
        const mensaje = colaDe(estado.banco, paso)[paso.lugar];
        if (mensaje === undefined) return 'Por ese tubo no viene nada';
        return `${enMayuscula(AL[paso.a])} ${mensaje.cuanto === null ? 'le llega el marcador' : `le llegan ${mensaje.cuanto}`} ${DEL[paso.de]}`;
      }
    }
  },
  narrar: (suceso) =>
    suceso.tipo === 'pasa'
      ? { texto: narrar(suceso), categoria: 'ilustracion' }
      : { texto: 'Aquí eso no cambia nada.' },
  piezas: () => [...SUCURSALES, 'foto'],
  examinar,
  invariantes: [
    {
      nombre: 'el dinero no se crea ni se pierde',
      seCumple: ({ banco }) => deVerdad(banco) === HAY,
    },
    {
      nombre: 'con los tubos en orden, la foto suma lo que hay',
      seCumple: ({ enOrden, banco }) => {
        const suma = total(banco);
        return !enOrden || suma === null || suma === HAY;
      },
    },
    {
      nombre: 'una sucursal no da por cerrado un tubo sin haberse anotado',
      seCumple: ({ banco }) =>
        banco.sucursales.every(({ anotado, cerrados }) => anotado !== null || cerrados.length === 0),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Cuántos pasos dura una historia que no toca nadie. */
function cuantoDura(configuracion: Configuracion): number {
  let [estado, pasos] = [motor.iniciar(configuracion), 0];
  while (elQueToca(estado) !== null) {
    ({ estado } = reducir(estado, { tipo: 'sigue' }));
    pasos += 1;
  }
  return pasos;
}
const llega = (de: Nombre, a: Nombre, lugar = 0): Paso => ({ tipo: 'llega', de, a, lugar });
const manda = (quien: Nombre): Paso => ({ tipo: 'manda', quien });

/** El este manda 40 antes de anotarse, y el norte los recibe después de haberse anotado él. */
const DE_CAMINO: Configuracion = {
  enOrden: true,
  guion: [
    manda('norte'),
    manda('este'),
    { tipo: 'anota', quien: 'norte' },
    manda('norte'),
    llega('norte', 'sur'),
    manda('sur'),
    llega('norte', 'este'),
    llega('este', 'norte'),
    llega('norte', 'sur'),
    llega('este', 'norte'),
  ],
};
const EN_DESORDEN: Configuracion = { enOrden: false, guion: [manda('norte'), manda('sur'), manda('este')] };

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const pasos = cuantoDura(datos.configuracion);
  return { ...datos, horizonte: pasos, fotogramas: [3, Math.ceil(pasos * 0.6), pasos] };
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'tres-sucursales',
    titulo: 'La foto de tres sucursales',
    invitacion:
      'Cada cápsula lleva dinero o un marcador. Toca una para que llegue, y empieza la foto en la sucursal que quieras.',
    configuracion: DE_CAMINO,
    prediccion: {
      pregunta: '¿Cuántos marcadores hacen falta para hacer una foto de tres sucursales?',
      opciones: ['Dos', 'Tres', 'Seis'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const marcadores = estado.banco.salidos - 4;
        return marcadores === 2 ? 0 : marcadores === 3 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `${estado.banco.salidos - 4 === 6 ? 'Seis' : estado.banco.salidos - 4}, uno por tubo. Cada sucursal manda uno a cada una de las otras, y así todas saben qué salió antes de la foto y qué después. La de aquí suma ${total(estado.banco) ?? 0}.`,
    },
  }),
  escena({
    id: 'canales-en-desorden',
    titulo: 'Si un envío puede adelantar a otro',
    invitacion:
      'Ahora puedes tocar cualquier cápsula, también una que salió después. Busca una foto en la que sobre dinero y otra en la que falte.',
    configuracion: EN_DESORDEN,
  }),
];

export const mesaDeLosMarcadores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-marcadores-de-chandy-lamport',
    titulo: 'Una foto de un banco que no para',
    resumen: 'Tres sucursales que se mandan dinero mientras se cuenta cuánto hay.',
    representa: [
      'Las sucursales del capítulo, con los mismos envíos y las mismas dos reglas, anotarse y recibir.',
      'Los marcadores, uno por tubo, que separan lo que salió antes de la foto de lo que salió después.',
      'Lo que pasa si los tubos no respetan el orden.',
    ],
    omite: [
      'Que una sucursal o un mensaje se pierda. El algoritmo pide que no pase.',
      'Cómo se juntan los tres trozos. Alguien los tiene que recoger, y aquí se suman solos.',
      'Las otras fotos. Se pueden hacer varias a la vez si cada marcador dice de cuál es.',
    ],
    fuentes: [{ recurso: '16_pap_1985_chandy_lamport_distributed_snapshots', lugar: '§2 y §3.2' }],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLosMarcadores);
