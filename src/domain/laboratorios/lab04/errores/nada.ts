/**
 * Sin ninguna protección: el asignador confiado y punteros que son números. `reparto` apunta de quién es
 * cada sitio para poder contarlo; ni el programa ni el asignador lo miran.
 */
import { bytesDeTexto, leerEntero, ponerBytes, trocear } from './bytes.ts';
import type { Bytes } from './bytes.ts';
import { CABECERA, CONFIADO_VACIO, cabeEn, liberar, pedir } from './confiado.ts';
import type { Confiado } from './confiado.ts';
import { SIGUE, moverVariable, seLibera } from './hechos.ts';
import type { Hecho, Resultado, Vecino } from './hechos.ts';
import { BYTES_DE_UN_PUNTERO } from './programa.ts';
import type { Instruccion, Sencilla } from './programa.ts';

/** Un bloque entregado. Dos vivos pueden tener la misma dirección: es lo que deja una doble liberación. */
export interface Entregado {
  readonly bloque: string;
  readonly direccion: number;
  readonly bytes: number;
  readonly vivo: boolean;
}

export interface EstadoDeNada {
  readonly asignador: Confiado;
  /** La dirección que guarda cada variable. Cero es `NULL`. */
  readonly variables: Readonly<Record<string, number>>;
  readonly reparto: readonly Entregado[];
}

export const NADA_VACIO: EstadoDeNada = {
  asignador: CONFIADO_VACIO,
  variables: {},
  reparto: [],
};

const contiene = ({ direccion, bytes }: Entregado, byte: number): boolean =>
  byte >= direccion && byte < direccion + bytes;

/** De quién es un byte del terreno, visto por quien lo ha repartido. Puede ser de dos a la vez. */
function vecinosEn(reparto: readonly Entregado[], byte: number): readonly Vecino[] {
  const vivos = reparto.filter((uno) => uno.vivo && contiene(uno, byte));
  if (vivos.length > 0) return vivos.map(({ bloque }) => ({ clase: 'datos', bloque }));
  const libre = reparto.findLast((uno) => contiene(uno, byte));
  if (libre !== undefined) return [{ clase: 'libre', bloque: libre.bloque }];
  const suyo = reparto.findLast(({ direccion }) => byte >= direccion - CABECERA && byte < direccion);
  return [suyo === undefined ? { clase: 'nada' } : { clase: 'cabecera', bloque: suyo.bloque }];
}

const mismo = (uno: Vecino, otro: Vecino): boolean => JSON.stringify(uno) === JSON.stringify(otro);

/** Lo que hay en un trozo del terreno que no es del bloque `propio`, sin repetir. */
export function ajenos(
  reparto: readonly Entregado[],
  propio: string | null,
  desde: number,
  bytes: number,
): readonly Vecino[] {
  const encontrados: Vecino[] = [];
  for (let byte = desde; byte < desde + bytes; byte += 1) {
    for (const vecino of vecinosEn(reparto, byte)) {
      const esMio = vecino.clase === 'datos' && vecino.bloque === propio;
      if (!esMio && !encontrados.some((uno) => mismo(uno, vecino))) encontrados.push(vecino);
    }
  }
  return encontrados;
}

const muere = (estado: EstadoDeNada, direccion: number): Resultado<EstadoDeNada> => ({
  estado,
  hechos: [],
  final: { clase: 'muere', direccion },
});

function pedirBloque(
  estado: EstadoDeNada,
  { variable, bytes }: Extract<Instruccion, { tipo: 'pedir' }>,
  bloque: string,
): Resultado<EstadoDeNada> {
  const { reparto, variables } = estado;
  const pedido = pedir(estado.asignador, bytes);
  if (pedido.clase === 'fuera') return muere(estado, pedido.direccion);
  if (pedido.clase === 'sin-sitio') {
    return {
      estado: { ...estado, variables: { ...variables, [variable]: 0 } },
      hechos: [{ tipo: 'sin-sitio', variable, bytes }],
      final: SIGUE,
    };
  }
  const { direccion, estado: asignador } = pedido;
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
      asignador,
      variables: { ...variables, [variable]: direccion },
      reparto: [...reparto, { bloque, direccion, bytes, vivo: true }],
    },
    hechos: [entrega],
    final: SIGUE,
  };
}

function liberarBloque(
  estado: EstadoDeNada,
  variable: string,
  propio: string | null,
): Resultado<EstadoDeNada> {
  const direccion = estado.variables[variable] ?? 0;
  if (direccion === 0) return { estado, hechos: [{ tipo: 'libera-nulo', variable }], final: SIGUE };
  const liberado = liberar(estado.asignador, direccion);
  if (liberado.clase === 'fuera') return muere(estado, liberado.direccion);
  const vivos = estado.reparto.filter((uno) => uno.vivo && uno.direccion === direccion);
  const suyo = vivos.find(({ bloque }) => bloque === propio) ?? vivos.at(-1);
  const reparto = estado.reparto.map((uno) => (uno === suyo ? { ...uno, vivo: false } : uno));
  if (liberado.clase === 'perdido') {
    return { estado: { ...estado, reparto }, hechos: [{ tipo: 'cabecera-pisada', variable }], final: SIGUE };
  }
  const hecho = seLibera(variable, suyo?.bloque ?? null, propio);
  return {
    estado: { ...estado, asignador: liberado.estado, reparto },
    hechos: [hecho],
    final: SIGUE,
  };
}

function escribirEn(
  estado: EstadoDeNada,
  {
    variable,
    desde,
    nuevos,
    propio,
  }: {
    readonly variable: string;
    readonly desde: number;
    readonly nuevos: Bytes;
    readonly propio: string | null;
  },
): Resultado<EstadoDeNada> {
  const base = estado.variables[variable] ?? 0;
  const primero = base + desde;
  if (base === 0) return muere(estado, desde);
  if (!cabeEn(primero, nuevos.length)) return muere(estado, primero);
  const { asignador, reparto } = estado;
  const memoria = ponerBytes(asignador.memoria, primero, nuevos);
  const pisa = ajenos(reparto, propio, primero, nuevos.length);
  return {
    estado: { ...estado, asignador: { ...asignador, memoria } },
    hechos: [{ tipo: 'escribe', variable, desde, bytes: nuevos.length, pisa }],
    final: SIGUE,
  };
}

/** Ejecuta una instrucción. `propio` es el bloque que cree tener la variable que usa. */
export function ejecutarSinNada(
  estado: EstadoDeNada,
  instruccion: Sencilla,
  { bloque, propio }: { readonly bloque: string; readonly propio: string | null },
): Resultado<EstadoDeNada> {
  const { variables } = estado;
  switch (instruccion.tipo) {
    case 'pedir':
      return pedirBloque(estado, instruccion, bloque);
    case 'liberar':
      return liberarBloque(estado, instruccion.variable, propio);
    case 'copiar':
    case 'olvidar':
      return moverVariable(estado, instruccion, 0);
    case 'escribir':
      return escribirEn(estado, {
        ...instruccion,
        nuevos: trocear(instruccion.valor, instruccion.ancho),
        propio,
      });
    case 'texto':
      return escribirEn(estado, {
        ...instruccion,
        desde: 0,
        nuevos: bytesDeTexto(instruccion.texto),
        propio,
      });
    case 'enlazar': {
      const { en, desde, variable } = instruccion;
      const nuevos = trocear(variables[variable] ?? 0, BYTES_DE_UN_PUNTERO);
      const escrito = escribirEn(estado, { variable: en, desde, nuevos, propio });
      return escrito.final.clase === 'sigue'
        ? { ...escrito, hechos: [...escrito.hechos, { tipo: 'enlaza', en, variable }] }
        : escrito;
    }
    case 'leer': {
      const { variable, desde, ancho } = instruccion;
      const base = variables[variable] ?? 0;
      const primero = base + desde;
      if (base === 0) return muere(estado, desde);
      if (!cabeEn(primero, ancho)) return muere(estado, primero);
      const valor = leerEntero(estado.asignador.memoria, primero, ancho);
      const de = ajenos(estado.reparto, propio, primero, ancho);
      return { estado, hechos: [{ tipo: 'lee', variable, desde, ancho, valor, de }], final: SIGUE };
    }
    case 'terminar':
      return { estado, hechos: [{ tipo: 'acaba' }], final: SIGUE };
  }
}
