/**
 * La misma secuencia de lecturas y escrituras, atendida por MSI, MESI o MOESI.
 *
 * Los accesos van de uno en uno y cada petición termina antes de que empiece la siguiente, como en el
 * bus más sencillo del *Primer*. Las cachés son tan grandes que nunca echan una línea.
 *
 * Fuente: Nagarajan, Sorin, Hill y Wood (2020), *A Primer on Memory Consistency and Cache Coherence*,
 * 2.ª ed., §6.4.1 (los estados), tabla 7.5 y figura 7.1 (MSI), figura 7.4 (MESI) y figura 7.6 (O).
 */

export const BYTES_POR_LINEA = 64;

export const PROTOCOLOS = ['msi', 'mesi', 'moesi'] as const;
export type Protocolo = (typeof PROTOCOLOS)[number];

/** Lo que un núcleo puede hacer con su copia: modificada, en propiedad, exclusiva, compartida o inválida. */
export type Estado = 'M' | 'O' | 'E' | 'S' | 'I';

export interface Variable {
  readonly nombre: string;
  /** Dónde empieza, contando desde el principio de la primera línea. */
  readonly byte: number;
}

export interface Acceso {
  readonly nucleo: number;
  readonly clase: 'lee' | 'escribe';
  /** El lugar que ocupa en la lista de variables. */
  readonly variable: number;
}

export interface Copia {
  readonly estado: Estado;
  /**
   * Un número por variable: la primera escritura deja un 1, la segunda un 2. Una copia inválida
   * conserva los que tenía cuando la perdió. `null` si el núcleo nunca ha tenido la línea.
   */
  readonly valores: readonly number[] | null;
}

export interface Linea {
  /** Una por núcleo. */
  readonly copias: readonly Copia[];
  readonly memoria: readonly number[];
}

export interface Totales {
  readonly peticiones: number;
  readonly invalidaciones: number;
  /** Veces que la línea ha viajado de una caché a otra. */
  readonly entreCaches: number;
  readonly escriturasEnMemoria: number;
  readonly falsas: number;
  readonly verdaderas: number;
}

export interface Sistema {
  readonly protocolo: Protocolo;
  readonly variables: readonly Variable[];
  /** La línea 0 tiene los bytes 0 a 63, la 1 los bytes 64 a 127, y así. */
  readonly lineas: readonly Linea[];
  readonly totales: Totales;
}

/** Por qué ha hecho falta pedir la línea, si ha hecho falta. */
export type Motivo =
  | 'acierto'
  /** Este núcleo no la había tenido nunca. */
  | 'primera-vez'
  /** La tiene para leer y ahora quiere escribir. */
  | 'permiso'
  /** Se la quitaron, y otro ha cambiado lo mismo que ahora busca. */
  | 'verdadera'
  /** Se la quitaron, y lo que ahora busca sigue como estaba: el otro tocó algo que cae al lado. */
  | 'falsa';

export interface Hecho {
  readonly peticion: 'leer' | 'escribir' | null;
  readonly motivo: Motivo;
  /** Quién manda la línea: el número de un núcleo, la memoria, o nadie si no hace falta. */
  readonly da: number | 'memoria' | null;
  readonly invalidados: readonly number[];
  readonly escribeMemoria: boolean;
  /** Ha pasado de exclusiva a modificada sin avisar a nadie. */
  readonly callado: boolean;
}

const EN_CALMA: Hecho = {
  peticion: null,
  motivo: 'acierto',
  da: null,
  invalidados: [],
  escribeMemoria: false,
  callado: false,
};

const lineaDe = ({ byte }: Variable): number => Math.floor(byte / BYTES_POR_LINEA);

/** Las cachés vacías y la memoria a cero. */
export function empezar(protocolo: Protocolo, nucleos: number, variables: readonly Variable[]): Sistema {
  const ceros = variables.map(() => 0);
  const cuantas = Math.max(0, ...variables.map((variable) => lineaDe(variable) + 1));
  return {
    protocolo,
    variables,
    lineas: Array.from({ length: cuantas }, () => ({
      copias: Array.from({ length: nucleos }, () => ({ estado: 'I', valores: null })),
      memoria: ceros,
    })),
    totales: {
      peticiones: 0,
      invalidaciones: 0,
      entreCaches: 0,
      escriturasEnMemoria: 0,
      falsas: 0,
      verdaderas: 0,
    },
  };
}

/** Los estados desde los que un núcleo tiene que contestar él cuando otro pide la línea. */
const RESPONDE: Readonly<Record<Estado, boolean>> = { M: true, O: true, E: true, S: false, I: false };

/** En qué queda la copia de quien responde cuando otro la pide para leer. */
function trasCompartir(protocolo: Protocolo, estado: Estado): Estado {
  if (estado === 'O') return 'O';
  return estado === 'M' && protocolo === 'moesi' ? 'O' : 'S';
}

function motivoDe({ estado, valores }: Copia, vigentes: readonly number[], variable: number): Motivo {
  if (estado !== 'I') return 'permiso';
  if (valores === null) return 'primera-vez';
  return valores[variable] === vigentes[variable] ? 'falsa' : 'verdadera';
}

function pedirParaLeer(
  protocolo: Protocolo,
  { copias, memoria }: Linea,
  { nucleo, variable }: Acceso,
  propia: Copia,
): { linea: Linea; hecho: Hecho } {
  const dueno = copias.findIndex(({ estado }) => RESPONDE[estado]);
  const vigentes = copias[dueno]?.valores ?? memoria;
  const escribeMemoria = protocolo !== 'moesi' && copias[dueno]?.estado === 'M';
  const sola = protocolo !== 'msi' && copias.every(({ estado }) => estado === 'I');
  return {
    linea: {
      copias: copias.map((copia, i) => {
        if (i === nucleo) return { estado: sola ? 'E' : 'S', valores: vigentes };
        return i === dueno ? { ...copia, estado: trasCompartir(protocolo, copia.estado) } : copia;
      }),
      memoria: escribeMemoria ? vigentes : memoria,
    },
    hecho: {
      ...EN_CALMA,
      peticion: 'leer',
      motivo: motivoDe(propia, vigentes, variable),
      da: dueno === -1 ? 'memoria' : dueno,
      escribeMemoria,
    },
  };
}

function pedirParaEscribir(
  { copias, memoria }: Linea,
  { nucleo, variable }: Acceso,
  propia: Copia,
): { linea: Linea; hecho: Hecho } {
  const dueno = copias.findIndex(({ estado }) => RESPONDE[estado]);
  const vigentes = copias[dueno]?.valores ?? memoria;
  const yaLaTiene = propia.estado !== 'I';
  return {
    linea: {
      copias: copias.map((copia, i) =>
        i === nucleo ? { estado: 'M', valores: vigentes } : { ...copia, estado: 'I' },
      ),
      memoria,
    },
    hecho: {
      ...EN_CALMA,
      peticion: 'escribir',
      motivo: motivoDe(propia, vigentes, variable),
      da: yaLaTiene ? null : dueno === -1 ? 'memoria' : dueno,
      invalidados: copias.flatMap(({ estado }, i) => (i !== nucleo && estado !== 'I' ? [i] : [])),
    },
  };
}

/** Consigue el permiso que hace falta, con las peticiones que cueste. */
function conseguir(
  protocolo: Protocolo,
  linea: Linea,
  acceso: Acceso,
  propia: Copia,
): { linea: Linea; hecho: Hecho } {
  if (acceso.clase === 'lee') {
    if (propia.estado !== 'I') return { linea, hecho: EN_CALMA };
    return pedirParaLeer(protocolo, linea, acceso, propia);
  }
  if (propia.estado === 'M') return { linea, hecho: EN_CALMA };
  if (propia.estado !== 'E') return pedirParaEscribir(linea, acceso, propia);
  return {
    linea: {
      ...linea,
      copias: linea.copias.map((copia, i) => (i === acceso.nucleo ? { ...copia, estado: 'M' } : copia)),
    },
    hecho: { ...EN_CALMA, callado: true },
  };
}

const sumarUno = (valores: readonly number[], variable: number): readonly number[] =>
  valores.map((valor, i) => (i === variable ? valor + 1 : valor));

function escribir(linea: Linea, { nucleo, variable }: Acceso): Linea {
  return {
    ...linea,
    copias: linea.copias.map((copia, i) =>
      i === nucleo && copia.valores !== null
        ? { ...copia, valores: sumarUno(copia.valores, variable) }
        : copia,
    ),
  };
}

const sumarHecho = (totales: Totales, hecho: Hecho): Totales => ({
  peticiones: totales.peticiones + (hecho.peticion === null ? 0 : 1),
  invalidaciones: totales.invalidaciones + hecho.invalidados.length,
  entreCaches: totales.entreCaches + (typeof hecho.da === 'number' ? 1 : 0),
  escriturasEnMemoria: totales.escriturasEnMemoria + (hecho.escribeMemoria ? 1 : 0),
  falsas: totales.falsas + (hecho.motivo === 'falsa' ? 1 : 0),
  verdaderas: totales.verdaderas + (hecho.motivo === 'verdadera' ? 1 : 0),
});

/** Atiende un acceso. `hecho` es `null` si nombra un núcleo o una variable que no existen. */
export function atender(sistema: Sistema, acceso: Acceso): { sistema: Sistema; hecho: Hecho | null } {
  const variable = sistema.variables[acceso.variable];
  const numero = variable === undefined ? -1 : lineaDe(variable);
  const antes = sistema.lineas[numero];
  const propia = antes?.copias[acceso.nucleo];
  if (antes === undefined || propia === undefined) return { sistema, hecho: null };
  const { linea, hecho } = conseguir(sistema.protocolo, antes, acceso, propia);
  const despues = acceso.clase === 'escribe' ? escribir(linea, acceso) : linea;
  return {
    sistema: {
      ...sistema,
      lineas: sistema.lineas.map((otra, i) => (i === numero ? despues : otra)),
      totales: sumarHecho(sistema.totales, hecho),
    },
    hecho,
  };
}

/** Atiende una partitura entera. Los accesos que no tienen sentido se saltan. */
export function interpretar(
  sistema: Sistema,
  accesos: readonly Acceso[],
): { sistema: Sistema; hechos: readonly Hecho[] } {
  const hechos: Hecho[] = [];
  let actual = sistema;
  for (const acceso of accesos) {
    const paso = atender(actual, acceso);
    actual = paso.sistema;
    if (paso.hecho !== null) hechos.push(paso.hecho);
  }
  return { sistema: actual, hechos };
}
