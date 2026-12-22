/**
 * Handles con generación: el programa no recibe una dirección, recibe el número de un hueco de una tabla y
 * la generación con la que se le entregó. Al liberar, el hueco cambia de generación, y un handle viejo deja
 * de coincidir (`04-guia_curso-2018-floooh-handles`, actualización del 28 de noviembre de 2018).
 */
import { bytesDeTexto, ceros, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { SIGUE, moverVariable, seLibera } from './hechos.ts';
import type { Final, Hecho, Resultado, Vecino } from './hechos.ts';
import { bytesDelTexto } from './programa.ts';
import type { Acceso, Instruccion, Sencilla } from './programa.ts';

export const HUECOS = 4;
/** Lo que mide cada casilla de la tabla. */
export const CASILLA = 16;
/** Un handle guardado en memoria: 32 bits, la mitad que un puntero. */
export const BYTES_DE_UN_HANDLE = 4;

export interface Handle {
  readonly hueco: number;
  readonly generacion: number;
}

export interface Hueco {
  readonly generacion: number;
  /** El bloque que lo ocupa, o `null` si está libre. */
  readonly bloque: string | null;
  /** Ya no se entrega más: su contador ha dado todas las vueltas que tenía. */
  readonly retirado: boolean;
}

export interface EstadoDeGeneraciones {
  /** Cuántos bits tiene el contador de generación. */
  readonly bits: number;
  /** Si un hueco se retira al agotar su contador, en vez de volver a empezar por el cero. */
  readonly retira: boolean;
  /** Si algún contador ha vuelto a empezar. Desde entonces, un handle muy viejo puede volver a valer. */
  readonly haDadoLaVuelta: boolean;
  readonly huecos: readonly Hueco[];
  readonly memoria: Bytes;
  readonly variables: Readonly<Record<string, Handle | null>>;
}

export const generacionesVacias = (bits: number, retira: boolean): EstadoDeGeneraciones => ({
  bits,
  retira,
  haDadoLaVuelta: false,
  huecos: Array.from({ length: HUECOS }, () => ({ generacion: 0, bloque: null, retirado: false })),
  memoria: ceros(HUECOS * CASILLA),
  variables: {},
});

/** El handle en un entero de 32 bits: la generación en los 16 altos y el hueco en los 16 bajos. */
export const enEntero = ({ hueco, generacion }: Handle): number => generacion * 0x1_0000 + hueco;

const niega = (
  estado: EstadoDeGeneraciones,
  porque: Extract<Final, { clase: 'niega' }>['porque'],
): Resultado<EstadoDeGeneraciones> => ({ estado, hechos: [], final: { clase: 'niega', porque } });

/** ¿Sigue valiendo ese handle? */
export const vale = ({ huecos }: EstadoDeGeneraciones, { hueco, generacion }: Handle): boolean =>
  huecos[hueco]?.bloque !== null && huecos[hueco]?.generacion === generacion;

function pedirHueco(
  estado: EstadoDeGeneraciones,
  { variable, bytes }: Extract<Instruccion, { tipo: 'pedir' }>,
  bloque: string,
): Resultado<EstadoDeGeneraciones> {
  const sinNada = { ...estado, variables: { ...estado.variables, [variable]: null } };
  if (bytes > CASILLA) return niega(sinNada, 'no-cabe-en-la-casilla');
  const hueco = estado.huecos.findIndex((uno) => uno.bloque === null && !uno.retirado);
  const suyo = estado.huecos[hueco];
  if (suyo === undefined) return niega(sinNada, 'sin-huecos');
  return {
    estado: {
      ...estado,
      huecos: estado.huecos.with(hueco, { ...suyo, bloque }),
      variables: { ...estado.variables, [variable]: { hueco, generacion: suyo.generacion } },
    },
    hechos: [
      {
        tipo: 'entrega',
        variable,
        bloque,
        bytes,
        direccion: hueco * CASILLA,
        antesDe: [],
        alMismoTiempoQue: null,
      },
    ],
    final: SIGUE,
  };
}

function liberarHueco(
  estado: EstadoDeGeneraciones,
  variable: string,
  propio: string | null,
): Resultado<EstadoDeGeneraciones> {
  const handle = estado.variables[variable] ?? null;
  if (handle === null) return { estado, hechos: [{ tipo: 'libera-nulo', variable }], final: SIGUE };
  const suyo = estado.huecos[handle.hueco];
  if (suyo === undefined || !vale(estado, handle)) return niega(estado, 'caducado');
  const siguiente = suyo.generacion + 1;
  const daLaVuelta = siguiente === 2 ** estado.bits;
  const retirado = daLaVuelta && estado.retira;
  const generacion = daLaVuelta ? (estado.retira ? suyo.generacion : 0) : siguiente;
  const hechos: Hecho[] = [
    seLibera(variable, suyo.bloque, propio),
    retirado
      ? { tipo: 'retira-el-hueco', hueco: handle.hueco }
      : { tipo: 'cambia-de-generacion', hueco: handle.hueco, generacion },
  ];
  return {
    estado: {
      ...estado,
      haDadoLaVuelta: estado.haDadoLaVuelta || (daLaVuelta && !retirado),
      huecos: estado.huecos.with(handle.hueco, { generacion, bloque: null, retirado }),
    },
    hechos,
    final: SIGUE,
  };
}

/** Lo que toca un acceso fuera de la casilla propia: la tabla no mira el desplazamiento. */
function casillasAjenas(
  { huecos }: EstadoDeGeneraciones,
  propio: string | null,
  desde: number,
  bytes: number,
): readonly Vecino[] {
  const primera = Math.floor(desde / CASILLA);
  const ultima = Math.floor((desde + bytes - 1) / CASILLA);
  return huecos.slice(primera, ultima + 1).flatMap(({ bloque }): readonly Vecino[] => {
    if (bloque === null) return [{ clase: 'nada' }];
    return bloque === propio ? [] : [{ clase: 'datos', bloque }];
  });
}

/** Ejecuta una instrucción. `propio` es el bloque que cree tener la variable que usa. */
export function ejecutarConGeneraciones(
  estado: EstadoDeGeneraciones,
  instruccion: Sencilla,
  { bloque, propio }: { readonly bloque: string; readonly propio: string | null },
): Resultado<EstadoDeGeneraciones> {
  switch (instruccion.tipo) {
    case 'pedir':
      return pedirHueco(estado, instruccion, bloque);
    case 'liberar':
      return liberarHueco(estado, instruccion.variable, propio);
    case 'copiar':
    case 'olvidar':
      return moverVariable<Handle | null, EstadoDeGeneraciones>(estado, instruccion, null);
    case 'terminar':
      return { estado, hechos: [{ tipo: 'acaba' }], final: SIGUE };
    case 'escribir':
    case 'texto':
    case 'enlazar':
    case 'leer':
      return tocarHueco(estado, instruccion, propio);
  }
}

function tocarHueco(
  estado: EstadoDeGeneraciones,
  instruccion: Acceso,
  propio: string | null,
): Resultado<EstadoDeGeneraciones> {
  const variable = instruccion.tipo === 'enlazar' ? instruccion.en : instruccion.variable;
  const handle = estado.variables[variable] ?? null;
  if (handle === null) return niega(estado, 'nulo');
  if (!vale(estado, handle)) return niega(estado, 'caducado');
  const nuevos = ((): Bytes => {
    if (instruccion.tipo === 'texto') return bytesDeTexto(instruccion.texto);
    if (instruccion.tipo === 'escribir') return trocear(instruccion.valor, instruccion.ancho);
    if (instruccion.tipo === 'leer') return [];
    const guardado = estado.variables[instruccion.variable] ?? null;
    return trocear(guardado === null ? 0 : enEntero(guardado), BYTES_DE_UN_HANDLE);
  })();
  const bytes = ((): number => {
    if (instruccion.tipo === 'texto') return bytesDelTexto(instruccion.texto);
    return instruccion.tipo === 'enlazar' ? BYTES_DE_UN_HANDLE : instruccion.ancho;
  })();
  // Un campo que guardaba un puntero de 8 bytes guarda ahora un handle de 4.
  const desde =
    instruccion.tipo === 'texto'
      ? 0
      : instruccion.tipo === 'enlazar'
        ? instruccion.desde / 2
        : instruccion.desde;
  const donde = handle.hueco * CASILLA + desde;
  if (donde < 0 || donde + bytes > estado.memoria.length) {
    return { estado, hechos: [], final: { clase: 'muere', direccion: donde } };
  }
  const ajenas = casillasAjenas(estado, propio, donde, bytes);
  if (instruccion.tipo === 'leer') {
    const valor = leerEntero(estado.memoria, donde, bytes);
    return {
      estado,
      hechos: [{ tipo: 'lee', variable, desde, ancho: instruccion.ancho, valor, de: ajenas }],
      final: SIGUE,
    };
  }
  const escribe: Hecho = { tipo: 'escribe', variable, desde, bytes, pisa: ajenas };
  return {
    estado: { ...estado, memoria: ponerBytes(estado.memoria, donde, nuevos) },
    hechos:
      instruccion.tipo === 'enlazar'
        ? [escribe, { tipo: 'enlaza', en: variable, variable: instruccion.variable }]
        : [escribe],
    final: SIGUE,
  };
}
