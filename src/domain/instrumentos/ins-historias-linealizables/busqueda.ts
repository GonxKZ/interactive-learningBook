/**
 * Buscar un orden de una en una que explique lo que vieron, como `lineal.py`. Se escoge una que no tenga otra que deba ir
 * delante, se mira si su respuesta cuadra y se sigue con las que quedan. Si no hay salida se quita la última, y se apunta
 * esa situación para no volver a probarla.
 */
import { alEmpezar, comoEstan } from './historia.ts';
import type { Datos, Operacion } from './historia.ts';

export interface Configuracion {
  readonly texto: string;
  readonly historia: readonly Operacion[];
  /** Si cuenta el reloj de la pared. Sin él basta con que cada persona vea lo suyo en orden. */
  readonly conReloj: boolean;
}

export interface Estado {
  readonly historia: readonly Operacion[];
  readonly conReloj: boolean;
  /** Las que ya tienen sitio, por orden. Son sus números en la historia. */
  readonly puestas: readonly number[];
  /** Las que se ha visto que no valen en cada sitio, con uno más que las puestas. */
  readonly descartadas: readonly (readonly number[])[];
  /** Situaciones de las que no se sale: las que faltan y lo que valen los datos. */
  readonly callejones: readonly string[];
  /** Situaciones distintas en las que se ha estado. */
  readonly situaciones: number;
  /** Si hay un orden, cuando ya se sabe. */
  readonly hayOrden: boolean | null;
}

export type Accion = { readonly tipo: 'pon'; readonly cual: number } | { readonly tipo: 'quita' };

/** Lo que un suceso deja distinto, para poder señalarlo: las operaciones que cambian de situación y lo demás. */
export interface Cambian {
  readonly operaciones: readonly number[];
  readonly orden: boolean;
  readonly copia: boolean;
  readonly cuentas: boolean;
}

export type Suceso = QueOcurre & { readonly cambian?: Cambian };
type QueOcurre =
  | { readonly tipo: 'puesta'; readonly cual: number; readonly operacion: Operacion; readonly datos: Datos }
  | { readonly tipo: 'no-cuadra'; readonly cual: number; readonly operacion: Operacion; readonly hay: number }
  | {
      readonly tipo: 'ya-se-sabe';
      readonly cual: number;
      readonly operacion: Operacion;
      readonly datos: Datos;
    }
  | {
      readonly tipo: 'atras';
      readonly cual: number;
      readonly operacion: Operacion;
      /** Si es porque ninguna podía ir detrás, y no porque lo haya querido quien lee. */
      readonly sinSalida: boolean;
    }
  | { readonly tipo: 'hay-orden'; readonly conReloj: boolean }
  | { readonly tipo: 'no-hay'; readonly conReloj: boolean; readonly situaciones: number }
  | { readonly tipo: 'va-detras'; readonly operacion: Operacion; readonly de: Operacion }
  | { readonly tipo: 'no-procede' };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const iniciar = ({ historia, conReloj }: Configuracion): Estado => ({
  historia,
  conReloj,
  puestas: [],
  descartadas: [[]],
  callejones: [],
  situaciones: 1,
  hayOrden: null,
});

/** Si una tiene que ir delante de otra: porque ya había acabado, o solo si las dos son de la misma persona. */
export const vaDelante = (una: Operacion, otra: Operacion, conReloj: boolean): boolean =>
  una.recibe < otra.pide && (conReloj || una.quien === otra.quien);

const tras = (datos: Datos, { que, dato, valor }: Operacion): Datos =>
  que === 'escribe' ? { ...datos, [dato]: valor } : datos;

/** Lo que hay en la copia después de las que ya tienen sitio. */
export const losDatos = ({ historia, puestas }: Pick<Estado, 'historia' | 'puestas'>): Datos =>
  puestas.reduce((datos, cual) => {
    const operacion = historia[cual];
    return operacion === undefined ? datos : tras(datos, operacion);
  }, alEmpezar(historia));

/** Las que faltan, empezando por la que antes se pidió. */
const lasQueFaltan = ({ historia, puestas }: Pick<Estado, 'historia' | 'puestas'>): readonly number[] =>
  historia
    .map((_, cual) => cual)
    .filter((cual) => !puestas.includes(cual))
    .toSorted((una, otra) => (historia[una]?.pide ?? 0) - (historia[otra]?.pide ?? 0));

/** La que tiene que ir delante de esta y todavía no tiene sitio. */
export function quienVaDelante(
  estado: Pick<Estado, 'historia' | 'puestas' | 'conReloj'>,
  cual: number,
): Operacion | null {
  const { historia, conReloj } = estado;
  const esta = historia[cual];
  if (esta === undefined) return null;
  const otra = lasQueFaltan(estado).find((una) => {
    const operacion = historia[una];
    return una !== cual && operacion !== undefined && vaDelante(operacion, esta, conReloj);
  });
  return otra === undefined ? null : (historia[otra] ?? null);
}

/** Las que pueden ir ahora y no se han descartado en este sitio. */
export const lasQuePueden = (estado: Estado): readonly number[] =>
  estado.hayOrden !== null
    ? []
    : lasQueFaltan(estado).filter(
        (cual) => estado.descartadas.at(-1)?.includes(cual) !== true && quienVaDelante(estado, cual) === null,
      );

const situacion = (estado: Pick<Estado, 'historia' | 'puestas'>): string =>
  JSON.stringify([lasQueFaltan(estado).toSorted((a, b) => a - b), losDatos(estado)]);

const descartar = (descartadas: Estado['descartadas'], cual: number): Estado['descartadas'] => [
  ...descartadas.slice(0, -1),
  [...(descartadas.at(-1) ?? []), cual],
];

/** Si no se puede poner ninguna la primera, no hay ningún orden. */
function siSeAcaba({ estado, sucesos }: Paso): Paso {
  const { puestas, conReloj, situaciones } = estado;
  if (puestas.length > 0 || lasQuePueden(estado).length > 0) return { estado, sucesos };
  return {
    estado: { ...estado, hayOrden: false },
    sucesos: [...sucesos, { tipo: 'no-hay', conReloj, situaciones }],
  };
}

function poner(estado: Estado, cual: number): Paso {
  const { historia, puestas, descartadas, conReloj } = estado;
  const operacion = historia[cual];
  if (operacion === undefined || !lasQuePueden(estado).includes(cual)) {
    const de = operacion === undefined || puestas.includes(cual) ? null : quienVaDelante(estado, cual);
    return {
      estado,
      sucesos: [
        operacion === undefined || de === null
          ? { tipo: 'no-procede' }
          : { tipo: 'va-detras', operacion, de },
      ],
    };
  }
  const antes = losDatos(estado);
  const hay = antes[operacion.dato] ?? 0;
  const sinElla: Estado = { ...estado, descartadas: descartar(descartadas, cual) };
  if (operacion.que === 'lee' && operacion.valor !== hay)
    return siSeAcaba({ estado: sinElla, sucesos: [{ tipo: 'no-cuadra', cual, operacion, hay }] });
  const conElla: Estado = { ...estado, puestas: [...puestas, cual], descartadas: [...descartadas, []] };
  const datos = losDatos(conElla);
  if (estado.callejones.includes(situacion(conElla)))
    return siSeAcaba({ estado: sinElla, sucesos: [{ tipo: 'ya-se-sabe', cual, operacion, datos }] });
  const puesta: Suceso = { tipo: 'puesta', cual, operacion, datos };
  return conElla.puestas.length === historia.length
    ? { estado: { ...conElla, hayOrden: true }, sucesos: [puesta, { tipo: 'hay-orden', conReloj }] }
    : { estado: { ...conElla, situaciones: estado.situaciones + 1 }, sucesos: [puesta] };
}

/** Quita la última. Si es porque no había salida, se apunta, y ahí ya no se vuelve a poner. */
function quitar(estado: Estado): Paso {
  const cual = estado.puestas.at(-1);
  const operacion = cual === undefined ? undefined : estado.historia[cual];
  if (cual === undefined || operacion === undefined || estado.hayOrden !== null)
    return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const sinSalida = lasQuePueden(estado).length === 0;
  const sinLaUltima: Estado = {
    ...estado,
    puestas: estado.puestas.slice(0, -1),
    descartadas: estado.descartadas.slice(0, -1),
  };
  const sucesos: readonly Suceso[] = [{ tipo: 'atras', cual, operacion, sinSalida }];
  if (!sinSalida) return { estado: sinLaUltima, sucesos };
  return siSeAcaba({
    estado: {
      ...sinLaUltima,
      descartadas: descartar(sinLaUltima.descartadas, cual),
      callejones: [...estado.callejones, situacion(estado)],
    },
    sucesos,
  });
}

/** Cómo está una operación en la búsqueda. Cuando no hay ningún orden se quedan como estaban, que es la razón. */
export function comoVa(estado: Estado, cual: number): 'puesta' | 'descartada' | 'puede' | 'va-detras' {
  if (estado.puestas.includes(cual)) return 'puesta';
  if (estado.descartadas.at(-1)?.includes(cual) === true) return 'descartada';
  return lasQuePueden(estado).includes(cual) ? 'puede' : 'va-detras';
}

const queCambia = (antes: Estado, ahora: Estado): Cambian => ({
  operaciones: antes.historia.flatMap((_, cual) =>
    comoVa(antes, cual) === comoVa(ahora, cual) ? [] : [cual],
  ),
  orden: antes.puestas.length !== ahora.puestas.length || antes.hayOrden !== ahora.hayOrden,
  copia: comoEstan(losDatos(antes)) !== comoEstan(losDatos(ahora)),
  cuentas: antes.situaciones !== ahora.situaciones || antes.callejones.length !== ahora.callejones.length,
});

/** Acepta cualquier acción en cualquier estado. */
export function reducir(antes: Estado, accion: Accion): Paso {
  const { estado, sucesos } = accion.tipo === 'pon' ? poner(antes, accion.cual) : quitar(antes);
  const cambian = queCambia(antes, estado);
  return { estado, sucesos: sucesos.map((suceso, i) => (i === 0 ? { ...suceso, cambian } : suceso)) };
}

export function alternativas(estado: Estado): readonly Accion[] {
  if (estado.hayOrden !== null) return [];
  const pueden = lasQuePueden(estado).map((cual): Accion => ({ tipo: 'pon', cual }));
  return estado.puestas.length === 0 ? pueden : [...pueden, { tipo: 'quita' }];
}

/** Lo que haría el programa: poner la que antes se pidió, y si no puede ir ninguna, volver atrás. */
export const siguiente = (estado: Estado): Accion | null => alternativas(estado)[0] ?? null;

/* — Los instantes —————————————————————————————————————————————————————————————————— */

/**
 * Lo que se separan dos instantes seguidos. Lo normal es la primera, para que se vean los dos. La última cabe siempre:
 * con seis operaciones suma poco más de media letra, y dos que se cruzan comparten por lo menos una.
 */
const SEPARADOS = [0.8, 0.5, 0.3, 0.11] as const;
const DESDE = 0.4;

/**
 * Un instante para cada una de las puestas, entre que sale y que se contesta, en el orden en que van. Cada uno cae lo
 * antes que puede. Una barra acaba donde acaba su última letra. Sin el reloj no tienen por qué caber, y no se dan.
 */
export function losInstantes({ historia, puestas, conReloj }: Estado): readonly number[] {
  if (!conReloj) return [];
  const conHueco = (hueco: number): readonly number[] => {
    let ultimo = -Infinity;
    return puestas.map((cual) => {
      ultimo = Math.max((historia[cual]?.pide ?? 0) + DESDE, ultimo + hueco);
      return ultimo;
    });
  };
  const caben = (instantes: readonly number[]): boolean =>
    instantes.every((instante, i) => instante < (historia[puestas[i] ?? -1]?.recibe ?? 0) + 1);
  const hueco = SEPARADOS.find((uno) => caben(conHueco(uno))) ?? SEPARADOS[3];
  return conHueco(hueco);
}

/** Si hay algún orden, buscándolo hasta el final. */
export function buscar(configuracion: Configuracion): Estado {
  let estado = iniciar(configuracion);
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
    estado = reducir(estado, accion).estado;
  return estado;
}
