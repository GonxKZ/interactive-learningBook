/**
 * Un montón que reparte bloques de 2 MiB, cada uno con la etiqueta de su fotograma. Seis hilos piden bloques y sacan de
 * ellos sin molestar a nadie. Lo único que se puede devolver es una etiqueta entera, cuando la GPU ha terminado con ese
 * fotograma. Es el `monton.hpp` del capítulo, con los mismos seis fotogramas. Si una etiqueta está mal, la historia sigue
 * hasta que la GPU lee lo que no era suyo.
 */
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

export interface Configuracion {
  readonly enVuelo: number;
  /** Si un hilo le pone a un bloque la etiqueta de otro fotograma. */
  readonly despiste: boolean;
}

export interface Bloque {
  /** El fotograma que lleva apuntado. */
  readonly etiqueta: number;
  /** El que lo está usando de verdad. */
  readonly loUsa: number;
  readonly hilo: number;
  /** Si le queda sitio, porque es el último que pidió su hilo. */
  readonly aMedias: boolean;
}

/** Lo que ha encontrado la GPU al dibujar un fotograma. */
export interface Leido {
  readonly fotograma: number;
  /** Los bloques que seguían como él los dejó. */
  readonly suyos: number;
  /** El bloque en el que ya había escrito otro, y quién. */
  readonly ajeno: { readonly bloque: number; readonly de: number } | null;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly bloques: readonly (Bloque | null)[];
  /** El último fotograma que ha empezado a pedir, y cuántas veces han pedido los hilos para él. */
  readonly fotograma: number;
  readonly rondas: number;
  /** Los fotogramas que ya tienen todo lo suyo. */
  readonly pedidos: number;
  /** El último cuya etiqueta se ha liberado. */
  readonly liberado: number;
  readonly maximo: number;
  /** Las veces que se ha cogido el cerrojo, y las que se ha pedido memoria. */
  readonly cerrojo: number;
  readonly peticiones: number;
  /** Un bloque que ha recibido alguien cuando otro fotograma todavía lo usaba. */
  readonly pisado: { readonly bloque: number; readonly era: number; readonly es: number } | null;
  /** Lo del último fotograma que ha dibujado la GPU. */
  readonly leido: Leido | null;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | {
      readonly tipo: 'piden';
      readonly fotograma: number;
      /** 1, 2 o 3 en el primer fotograma. `null` en los demás, que se cuentan enteros. */
      readonly ronda: number | null;
      readonly enVuelo: number;
      /** Los bloques que han recibido. */
      readonly bloques: readonly number[];
      /** El bloque que lleva la etiqueta de otro, y de cuál. */
      readonly despiste: { readonly bloque: number; readonly etiqueta: number } | null;
      readonly pisa: Estado['pisado'];
    }
  | {
      readonly tipo: 'libera';
      readonly etiqueta: number;
      readonly bloques: readonly number[];
      /** De quién son de verdad los que no eran de ese fotograma. */
      readonly deOtro: number | null;
      readonly leido: Leido;
    }
  | { readonly tipo: 'no-procede' };

export const HILOS = 6;
export const FOTOGRAMAS = 6;
/** Con lo que piden, cada hilo llena dos bloques y empieza el tercero. */
const RONDAS = 3;
const POR_FOTOGRAMA = HILOS * RONDAS;
export const MAXIMO_EN_VUELO = 4;
export const BLOQUES = POR_FOTOGRAMA * MAXIMO_EN_VUELO;
const PETICIONES_POR_HILO = 5000;
/** El hilo que se equivoca, si se equivoca alguno. */
const EL_DESPISTADO = 4;

export const ocupados = ({ bloques }: Pick<Estado, 'bloques'>): number =>
  bloques.filter((bloque) => bloque !== null).length;

const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  bloques: Array.from({ length: BLOQUES }, () => null),
  fotograma: 0,
  rondas: 0,
  pedidos: 0,
  liberado: 0,
  maximo: 0,
  cerrojo: 0,
  peticiones: 0,
  pisado: null,
  leido: null,
});

/**
 * Cuando se equivoca alguien es en el primer fotograma que reutiliza bloques, y pone la etiqueta del que se va a liberar
 * justo después. Con uno en vuelo no hay con quién confundirse.
 */
const etiquetaDe = (
  fotograma: number,
  hilo: number,
  ronda: number,
  { enVuelo, despiste }: Configuracion,
): number =>
  despiste && enVuelo > 1 && fotograma === enVuelo + 1 && hilo === EL_DESPISTADO && ronda === 1
    ? fotograma - enVuelo + 1
    : fotograma;

/** Los hilos piden un bloque cada uno: el primero que haya libre. */
function pedirUnaRonda(
  estado: Estado,
  ronda: number,
): { readonly estado: Estado; readonly suyos: readonly number[] } {
  const { configuracion, fotograma } = estado;
  const bloques = [...estado.bloques];
  const suyos: number[] = [];
  let { pisado } = estado;
  for (let hilo = 1; hilo <= HILOS; hilo += 1) {
    const libre = bloques.indexOf(null);
    if (libre === -1) break;
    const era = estado.pisado === null ? quienLoUsaba(estado, libre) : null;
    if (pisado === null && era !== null) pisado = { bloque: libre, era, es: fotograma };
    bloques[libre] = {
      etiqueta: etiquetaDe(fotograma, hilo, ronda, configuracion),
      loUsa: fotograma,
      hilo,
      aMedias: ronda === RONDAS,
    };
    suyos.push(libre);
  }
  return {
    estado: { ...estado, bloques, rondas: ronda, pisado, cerrojo: estado.cerrojo + suyos.length },
    suyos,
  };
}

/**
 * Qué fotograma en vuelo sigue usando un bloque que está libre. Solo puede pasar si se liberó con una etiqueta que no
 * era la suya: el único es el del despiste.
 */
function quienLoUsaba({ configuracion, fotograma, liberado }: Estado, bloque: number): number | null {
  const { enVuelo, despiste } = configuracion;
  const equivocado = enVuelo + 1;
  const suyo = EL_DESPISTADO - 1;
  const sigueEnVuelo = equivocado > liberado && equivocado < fotograma;
  return despiste && enVuelo > 1 && bloque === suyo && sigueEnVuelo ? equivocado : null;
}

function pedir(estado: Estado): Transicion<Estado, Suceso> {
  const empieza = estado.rondas === 0;
  const fotograma = empieza ? estado.fotograma + 1 : estado.fotograma;
  const deUnaEnUna = fotograma === 1;
  const rondas = deUnaEnUna ? [estado.rondas + 1] : [1, 2, 3];
  let ahora: Estado = { ...estado, fotograma };
  const bloques: number[] = [];
  for (const ronda of rondas) {
    const paso = pedirUnaRonda(ahora, ronda);
    ahora = paso.estado;
    bloques.push(...paso.suyos);
  }
  const completo = ahora.rondas === RONDAS;
  const conDespiste = bloques.find((cual) => ahora.bloques[cual]?.etiqueta !== fotograma);
  const nuevo: Estado = {
    ...ahora,
    rondas: completo ? 0 : ahora.rondas,
    pedidos: completo ? fotograma : ahora.pedidos,
    peticiones: completo ? ahora.peticiones + HILOS * PETICIONES_POR_HILO : ahora.peticiones,
    maximo: Math.max(ahora.maximo, ocupados(ahora)),
  };
  return {
    estado: nuevo,
    sucesos: [
      {
        tipo: 'piden',
        fotograma,
        ronda: deUnaEnUna ? ahora.rondas : null,
        enVuelo: estado.configuracion.enVuelo,
        bloques,
        despiste:
          conDespiste === undefined
            ? null
            : { bloque: conDespiste, etiqueta: ahora.bloques[conDespiste]?.etiqueta ?? 0 },
        pisa: estado.pisado === null ? nuevo.pisado : null,
      },
    ],
  };
}

function liberar(estado: Estado): Transicion<Estado, Suceso> {
  const { pisado } = estado;
  const etiqueta = estado.liberado + 1;
  const conSuEtiqueta = estado.bloques.flatMap((bloque, cual) =>
    bloque?.etiqueta === etiqueta ? [cual] : [],
  );
  const deOtro = estado.bloques.find((bloque) => bloque?.etiqueta === etiqueta && bloque.loUsa !== etiqueta);
  const ajeno = pisado?.era === etiqueta ? { bloque: pisado.bloque, de: pisado.es } : null;
  const leido: Leido = {
    fotograma: etiqueta,
    suyos: ajeno === null ? POR_FOTOGRAMA : POR_FOTOGRAMA - 1,
    ajeno,
  };
  return {
    estado: {
      ...estado,
      bloques: estado.bloques.map((bloque) => (bloque?.etiqueta === etiqueta ? null : bloque)),
      liberado: etiqueta,
      cerrojo: estado.cerrojo + 1,
      leido,
    },
    sucesos: [{ tipo: 'libera', etiqueta, bloques: conSuEtiqueta, deOtro: deOtro?.loUsa ?? null, leido }],
  };
}

/** Antes de empezar uno, la GPU tiene que haber terminado con el que va `enVuelo` por delante. */
export const tocaLiberar = ({ configuracion, pedidos, rondas, liberado }: Estado): boolean =>
  rondas === 0 && (pedidos === FOTOGRAMAS || pedidos + 1 - configuracion.enVuelo > liberado);

/** Con los seis pedidos se acaba, menos si queda uno al que le han pisado un bloque y la GPU no ha llegado a él. */
const seAcabo = ({ pedidos, pisado, liberado }: Estado): boolean =>
  pedidos === FOTOGRAMAS && (pisado === null || liberado >= pisado.era);

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'nadie recibe un bloque que todavía hace falta',
    seCumple: ({ pisado }) => pisado === null,
    exigible: ({ configuracion }) => !configuracion.despiste,
  },
  {
    nombre: 'la GPU encuentra en cada bloque lo que dejó su fotograma',
    seCumple: ({ leido }) => leido === null || leido.ajeno === null,
    exigible: ({ configuracion }) => !configuracion.despiste,
  },
  {
    nombre: 'cada bloque ocupado es de un fotograma en vuelo',
    seCumple: ({ bloques, liberado, fotograma }) =>
      bloques.every((bloque) => bloque === null || (bloque.loUsa > liberado && bloque.loUsa <= fotograma)),
    exigible: ({ configuracion }) => !configuracion.despiste,
  },
  {
    nombre: 'no hay más bloques ocupados que los de los que están en vuelo',
    seCumple: (estado) => ocupados(estado) <= POR_FOTOGRAMA * estado.configuracion.enVuelo,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-monton-etiquetado',
  iniciar,
  reducir: (estado) => {
    if (seAcabo(estado)) return { estado, sucesos: [{ tipo: 'no-procede' }] };
    return tocaLiberar(estado) ? liberar(estado) : pedir(estado);
  },
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
