/**
 * Capacidades de CHERI: cada puntero lleva sus límites y una etiqueta que dice si sigue siendo válido. El
 * procesador lo mira en cada acceso, y ningún programa puede fabricarse uno
 * (`04-paper-2019-watson-cheri-intro-2019`, p. 8-9). Los límites no saben nada del tiempo: para eso está la
 * revocación de Cornucopia (`04-paper-2020-filardo-cornucopia-2020`, p. 3-4), que guarda lo liberado en
 * cuarentena y, cada cierto tiempo, anula todas las capacidades que llevan allí.
 */
import { bytesDeTexto, ceros, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { confiadoVacio, liberar, pedir, redondear } from './confiado.ts';
import type { Confiado } from './confiado.ts';
import { SIGUE, moverVariable, seLibera } from './hechos.ts';
import type { Hecho, Resultado } from './hechos.ts';
import { ajenos } from './nada.ts';
import type { Entregado } from './nada.ts';
import { BYTES_DE_UN_PUNTERO } from './programa.ts';
import type { Acceso, Instruccion, Sencilla } from './programa.ts';

/**
 * Una capacidad guardada en memoria ocupa 128 bits, sin contar su etiqueta, que va aparte. Tiene que empezar
 * en un múltiplo de eso (`04-paper-2019-watson-cheri-intro-2019`, p. 8), así que ahí empiezan los bloques.
 */
export const BYTES_DE_UNA_CAPACIDAD = 16;

export interface Capacidad {
  readonly direccion: number;
  readonly bytes: number;
  /** La etiqueta. Sin ella, el procesador no la deja usar para nada. */
  readonly valida: boolean;
}

/** Una capacidad que el programa ha guardado dentro de un bloque. */
interface Guardada {
  /** El byte del montón en el que empieza. */
  readonly en: number;
  readonly capacidad: Capacidad;
}

export interface EstadoDeCapacidades {
  /** Bytes en cuarentena con los que se hace un barrido. Sin revocación, `null`. */
  readonly barrerCon: number | null;
  readonly asignador: Confiado;
  readonly variables: Readonly<Record<string, Capacidad | null>>;
  /** Escribir cualquier otra cosa encima les quita la etiqueta, y entonces dejan de estar aquí. */
  readonly guardadas: readonly Guardada[];
  readonly reparto: readonly Entregado[];
  /** Los bloques liberados que esperan al barrido. */
  readonly cuarentena: readonly string[];
}

export const capacidadesVacias = (barrerCon: number | null): EstadoDeCapacidades => ({
  barrerCon,
  asignador: confiadoVacio(BYTES_DE_UNA_CAPACIDAD),
  variables: {},
  guardadas: [],
  reparto: [],
  cuarentena: [],
});

function pedirBloque(
  estado: EstadoDeCapacidades,
  { variable, bytes }: Extract<Instruccion, { tipo: 'pedir' }>,
  bloque: string,
): Resultado<EstadoDeCapacidades> {
  const { variables, reparto } = estado;
  const pedido = pedir(estado.asignador, bytes);
  if (pedido.clase === 'fuera') {
    return { estado, hechos: [], final: { clase: 'muere', direccion: pedido.direccion } };
  }
  if (pedido.clase === 'sin-sitio') {
    return {
      estado: { ...estado, variables: { ...variables, [variable]: null } },
      hechos: [{ tipo: 'sin-sitio', variable, bytes }],
      final: SIGUE,
    };
  }
  const { direccion } = pedido;
  const alli = reparto.filter((uno) => uno.direccion === direccion);
  const entrega: Hecho = {
    tipo: 'entrega',
    variable,
    bloque,
    bytes,
    direccion,
    antesDe: alli.filter(({ vivo }) => !vivo).map((uno) => uno.bloque),
    alMismoTiempoQue: alli.find(({ vivo }) => vivo)?.bloque ?? null,
  };
  return {
    estado: {
      ...estado,
      asignador: pedido.estado,
      variables: { ...variables, [variable]: { direccion, bytes, valida: true } },
      reparto: [...reparto, { bloque, direccion, bytes, vivo: true }],
    },
    hechos: [entrega],
    final: SIGUE,
  };
}

/** Las que siguen enteras después de escribir `bytes` bytes en `desde`. */
const sinPisar = (guardadas: readonly Guardada[], desde: number, bytes: number): readonly Guardada[] =>
  guardadas.filter(({ en }) => en + BYTES_DE_UNA_CAPACIDAD <= desde || en >= desde + bytes);

/** El sitio vuelve a la lista de libres. Dentro, el asignador escribe su enlace. */
function devolver(estado: EstadoDeCapacidades, direccion: number): EstadoDeCapacidades {
  const liberado = liberar(estado.asignador, direccion);
  if (liberado.clase !== 'a-la-lista') return estado;
  return {
    ...estado,
    asignador: liberado.estado,
    guardadas: sinPisar(estado.guardadas, direccion, BYTES_DE_UN_PUNTERO),
  };
}

/** Anula todas las capacidades que llevan a la cuarentena, estén donde estén, y devuelve lo que hay en ella. */
function barrer(estado: EstadoDeCapacidades): { estado: EstadoDeCapacidades; barrido: Hecho } {
  const salen = estado.reparto.filter(({ bloque }) => estado.cuarentena.includes(bloque));
  const llevaAlli = ({ valida, direccion }: Capacidad): boolean =>
    valida && salen.some((uno) => uno.direccion === direccion);
  const anular = (capacidad: Capacidad): Capacidad =>
    llevaAlli(capacidad) ? { ...capacidad, valida: false } : capacidad;
  const variables = Object.entries(estado.variables);
  const dondeEsta = ({ en }: Guardada): string =>
    estado.reparto.findLast(({ direccion, bytes }) => en >= direccion && en < direccion + bytes)?.bloque ??
    '';
  const limpio: EstadoDeCapacidades = {
    ...estado,
    cuarentena: [],
    variables: Object.fromEntries(
      variables.map(([nombre, suya]) => [nombre, suya === null ? null : anular(suya)]),
    ),
    guardadas: estado.guardadas.map((una) => ({ ...una, capacidad: anular(una.capacidad) })),
  };
  return {
    estado: salen.reduce((antes, { direccion }) => devolver(antes, direccion), limpio),
    barrido: {
      tipo: 'barrido',
      bloques: estado.cuarentena,
      anuladas: variables.flatMap(([nombre, suya]) => (suya !== null && llevaAlli(suya) ? [nombre] : [])),
      copiasEn: estado.guardadas.filter(({ capacidad }) => llevaAlli(capacidad)).map(dondeEsta),
    },
  };
}

function liberarBloque(
  estado: EstadoDeCapacidades,
  variable: string,
  propio: string | null,
): Resultado<EstadoDeCapacidades> {
  const capacidad = estado.variables[variable] ?? null;
  if (capacidad === null) return { estado, hechos: [{ tipo: 'libera-nulo', variable }], final: SIGUE };
  if (!capacidad.valida)
    return { estado, hechos: [], final: { clase: 'avisa', aviso: { por: 'sin-etiqueta' } } };
  const { direccion } = capacidad;
  const { barrerCon, reparto, cuarentena } = estado;
  const enEspera = reparto.find((uno) => uno.direccion === direccion && cuarentena.includes(uno.bloque));
  if (enEspera !== undefined) {
    return { estado, hechos: [], final: { clase: 'avisa', aviso: { por: 'doble-liberacion', direccion } } };
  }
  const vivos = reparto.filter((uno) => uno.vivo && uno.direccion === direccion);
  const suyo = vivos.find(({ bloque }) => bloque === propio) ?? vivos.at(-1);
  const sinEl = reparto.map((uno) => (uno === suyo ? { ...uno, vivo: false } : uno));
  const hecho = seLibera(variable, suyo?.bloque ?? null, propio);
  if (barrerCon === null || suyo === undefined) {
    return { estado: { ...devolver(estado, direccion), reparto: sinEl }, hechos: [hecho], final: SIGUE };
  }
  const esperando = { ...estado, reparto: sinEl, cuarentena: [...cuarentena, suyo.bloque] };
  const hechos: Hecho[] = [hecho, { tipo: 'cuarentena', variable, bloque: suyo.bloque }];
  const acumulado = reparto
    .filter(({ bloque }) => esperando.cuarentena.includes(bloque))
    .reduce((suma, { bytes }) => suma + redondear(bytes, BYTES_DE_UNA_CAPACIDAD), 0);
  if (acumulado < barrerCon) return { estado: esperando, hechos, final: SIGUE };
  const { estado: limpio, barrido } = barrer(esperando);
  return { estado: limpio, hechos: [...hechos, barrido], final: SIGUE };
}

/** Los bytes que escribe una instrucción. De una capacidad guardada se escribe su dirección y sus límites. */
function bytesQueEscribe(estado: EstadoDeCapacidades, instruccion: Acceso): Bytes {
  if (instruccion.tipo === 'texto') return bytesDeTexto(instruccion.texto);
  if (instruccion.tipo === 'escribir') return trocear(instruccion.valor, instruccion.ancho);
  if (instruccion.tipo === 'leer') return [];
  const guardada = estado.variables[instruccion.variable] ?? null;
  return guardada === null
    ? ceros(BYTES_DE_UNA_CAPACIDAD)
    : [...trocear(guardada.direccion, 8), ...trocear(guardada.bytes, 8)];
}

function tocar(
  estado: EstadoDeCapacidades,
  instruccion: Acceso,
  propio: string | null,
): Resultado<EstadoDeCapacidades> {
  const variable = instruccion.tipo === 'enlazar' ? instruccion.en : instruccion.variable;
  // Un campo que guardaba un puntero de 8 bytes guarda ahora una capacidad de 16.
  const desde =
    instruccion.tipo === 'texto'
      ? 0
      : instruccion.tipo === 'enlazar'
        ? instruccion.desde * 2
        : instruccion.desde;
  const capacidad = estado.variables[variable] ?? null;
  // `NULL` tampoco lleva etiqueta: el procesador lo rechaza por la misma razón.
  if (capacidad?.valida !== true)
    return { estado, hechos: [], final: { clase: 'avisa', aviso: { por: 'sin-etiqueta' } } };
  const nuevos = bytesQueEscribe(estado, instruccion);
  const bytes = instruccion.tipo === 'leer' ? instruccion.ancho : nuevos.length;
  const caben = desde < 0 ? 0 : Math.max(0, Math.min(bytes, capacidad.bytes - desde));
  // `strcpy` escribe byte a byte: los que caben llegan a escribirse.
  const escritos = instruccion.tipo === 'texto' || caben === bytes ? nuevos.slice(0, caben) : [];
  const primero = capacidad.direccion + desde;
  const { asignador, reparto } = estado;
  const guardada = instruccion.tipo === 'enlazar' ? (estado.variables[instruccion.variable] ?? null) : null;
  const intactas = sinPisar(estado.guardadas, primero, escritos.length);
  const conBytes: EstadoDeCapacidades =
    escritos.length === 0
      ? estado
      : {
          ...estado,
          asignador: { ...asignador, memoria: ponerBytes(asignador.memoria, primero, escritos) },
          guardadas: guardada === null ? intactas : [...intactas, { en: primero, capacidad: guardada }],
        };
  if (caben < bytes) {
    const fuera = instruccion.tipo === 'texto' ? desde + caben : desde;
    const suyos = instruccion.tipo === 'texto' ? 1 : bytes;
    return {
      estado: conBytes,
      hechos: [],
      final: { clase: 'avisa', aviso: { por: 'limites', desde: fuera, bytes: suyos } },
    };
  }
  const ajenas = ajenos(reparto, propio, primero, bytes);
  if (instruccion.tipo === 'leer') {
    const valor = leerEntero(asignador.memoria, primero, bytes);
    return {
      estado,
      hechos: [{ tipo: 'lee', variable, desde, ancho: instruccion.ancho, valor, de: ajenas }],
      final: SIGUE,
    };
  }
  const escribe: Hecho = { tipo: 'escribe', variable, desde, bytes, pisa: ajenas };
  return {
    estado: conBytes,
    hechos:
      instruccion.tipo === 'enlazar'
        ? [escribe, { tipo: 'enlaza', en: variable, variable: instruccion.variable }]
        : [escribe],
    final: SIGUE,
  };
}

/** Ejecuta una instrucción. `propio` es el bloque que cree tener la variable que usa. */
export function ejecutarConCapacidades(
  estado: EstadoDeCapacidades,
  instruccion: Sencilla,
  { bloque, propio }: { readonly bloque: string; readonly propio: string | null },
): Resultado<EstadoDeCapacidades> {
  switch (instruccion.tipo) {
    case 'pedir':
      return pedirBloque(estado, instruccion, bloque);
    case 'liberar':
      return liberarBloque(estado, instruccion.variable, propio);
    case 'copiar':
    case 'olvidar':
      return moverVariable<Capacidad | null, EstadoDeCapacidades>(estado, instruccion, null);
    case 'terminar':
      return { estado, hechos: [{ tipo: 'acaba' }], final: SIGUE };
    case 'escribir':
    case 'texto':
    case 'enlazar':
    case 'leer':
      return tocar(estado, instruccion, propio);
  }
}
