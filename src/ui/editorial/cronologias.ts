/**
 * Lo que `<Cronologia>` sabe antes de dibujarse: los hitos que se le piden, puestos a escala, los hilos que
 * van de causa a efecto según el grafo de la historia y cuánto más pasó en esos años.
 */
import { antecedentesDe, indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import type { HistoriaIndexada } from '#dominio/hipergrafo/consultas.ts';
import { MOMENTOS } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Hipergrafo, Hito, Momento, TipoDeArista } from '#dominio/hipergrafo/hipergrafo.ts';
import { esperado } from './alcance.ts';
import type { Alcance } from './alcance.ts';

/** Un año en la escala: 0 es donde empieza la tira y 1, donde acaba. */
export interface Anio {
  readonly anio: number;
  readonly x: number;
}
export interface Marca extends Anio {
  /** `null` si solo se sabe el año con el que se sitúa. */
  readonly momento: Momento | null;
  /** Cuántas marcas se aparta de su año: dos momentos del mismo año van uno al lado del otro. */
  readonly aparte: number;
}
/** Un trozo del hilo que une una causa con su efecto, dentro de una fila. */
export interface Hilo {
  readonly desde: number;
  readonly hasta: number;
  readonly tramo: 'sale' | 'pasa' | 'llega';
  /** Los vínculos que van por este trozo: los que salen del mismo hito bajan juntos. */
  readonly vinculos: readonly string[];
}
/** De dónde sale un hito y por qué, si la causa también está en la tira. */
export interface Causa {
  readonly vinculo: string;
  readonly hito: Hito;
  /** Por qué, en una frase. Si el vínculo va de un problema a su respuesta, el problema. */
  readonly porQue: string;
  readonly respuesta: string | null;
}
export interface Fila {
  readonly hito: Hito;
  readonly marcas: readonly Marca[];
  readonly hilos: readonly Hilo[];
  readonly causas: readonly Causa[];
}
export interface Cronologia {
  readonly desde: number;
  readonly hasta: number;
  /** Los años redondos que se escriben arriba. */
  readonly anios: readonly Anio[];
  readonly filas: readonly Fila[];
  /** Lo demás que pasó en esos años, año por año. */
  readonly otros: readonly (Anio & { readonly hitos: readonly Hito[] })[];
}

const PASOS = [1, 2, 5, 10, 20, 50, 100] as const;
const ANIOS_ESCRITOS = 5;
/** Los vínculos que van de una causa a su efecto. Los demás comparan dos cosas o explican una con otra. */
const CAUSALES: readonly TipoDeArista[] = ['problem_to_solution', 'historical_influence'];
/**
 * «[Embebidos y tiempo real] Exige disciplina…»: el grafo tiene listas por temas con sus hitos puestos en fila
 * por años, y lo que dicen es de uno solo. Que uno vaya detrás de otro no significa que salga de él.
 */
const esDeUnaLista = (porQue: string): boolean => porQue.startsWith('[');

/** De qué año a qué año va la tira y qué años redondos se escriben en ella. */
export function escalaDeAnios(
  primero: number,
  ultimo: number,
): { readonly desde: number; readonly hasta: number; readonly redondos: readonly number[] } {
  const [desde, hasta] = primero === ultimo ? [primero - 1, ultimo + 1] : [primero, ultimo];
  const escritos = PASOS.map((paso) => {
    const inicial = Math.ceil(desde / paso) * paso;
    return Array.from({ length: Math.floor((hasta - inicial) / paso) + 1 }, (_, i) => inicial + i * paso);
  });
  return { desde, hasta, redondos: escritos.find(({ length }) => length <= ANIOS_ESCRITOS) ?? [] };
}

export function componerCronologia(pedidos: readonly Hito[], historia: HistoriaIndexada): Cronologia {
  const hitos = [...new Set(pedidos)].sort((a, b) => historia.posicion(a.id) - historia.posicion(b.id));
  const fechados = hitos.map((hito) => {
    const fechas = MOMENTOS.flatMap((momento) => {
      const fecha = hito.fechas[momento];
      return fecha === undefined ? [] : [{ momento, anio: fecha.anio }];
    });
    // Algunas ideas llegaron a todo el mundo antes de tener norma: mandan los años.
    fechas.sort((a, b) => a.anio - b.anio);
    return { hito, fechas: fechas.length > 0 ? fechas : [{ momento: null, anio: hito.anio }] };
  });
  const todos = fechados.flatMap(({ fechas }) => fechas.map(({ anio }) => anio));
  const { desde, hasta, redondos } = escalaDeAnios(Math.min(...todos), Math.max(...todos));
  const x = (anio: number): number => (anio - desde) / (hasta - desde);
  /** De dónde salen y adónde llegan sus hilos: de la marca más cercana al año con el que se sitúa. */
  const sitios = fechados.map(({ hito, fechas }) => {
    const lejos = ({ anio }: { readonly anio: number }): number => Math.abs(anio - hito.anio);
    return x(fechas.reduce((mejor, otra) => (lejos(otra) < lejos(mejor) ? otra : mejor)).anio);
  });

  const lugares = new Map(hitos.map((hito, lugar) => [hito.id, lugar]));
  const causas = hitos.flatMap((hito, efecto) => {
    const vistas = new Set<string>();
    return antecedentesDe(historia, hito.id, { tipos: CAUSALES }).flatMap(({ desde: origen, arista }) => {
      const causa = lugares.get(origen.id);
      if (causa === undefined || causa >= efecto || vistas.has(origen.id)) return [];
      if (esDeUnaLista(arista.porQue)) return [];
      vistas.add(origen.id);
      return [{ causa, efecto, vinculo: arista.id, hito: origen, ...enPartes(arista.porQue) }];
    });
  });
  const filas = fechados.map(({ hito, fechas }, lugar): Fila => {
    const hilos = causas.flatMap(({ causa, efecto, vinculo }): readonly Hilo[] => {
      const vinculos = [vinculo];
      const recto = sitios[causa] ?? 0;
      if (lugar < causa || lugar > efecto) return [];
      if (lugar === efecto)
        return [{ desde: recto, hasta: sitios[efecto] ?? recto, tramo: 'llega', vinculos }];
      return [{ desde: recto, hasta: recto, tramo: lugar === causa ? 'sale' : 'pasa', vinculos }];
    });
    return {
      hito,
      marcas: fechas.map((fecha, i) => {
        const delAnio = fechas.filter(({ anio }) => anio === fecha.anio).length;
        const antes = fechas.slice(0, i).filter(({ anio }) => anio === fecha.anio).length;
        return { ...fecha, x: x(fecha.anio), aparte: antes - (delAnio - 1) / 2 };
      }),
      hilos: juntar(hilos),
      causas: causas
        .filter(({ efecto }) => efecto === lugar)
        .map(({ vinculo, hito: causa, porQue, respuesta }) => ({ vinculo, hito: causa, porQue, respuesta })),
    };
  });

  const demas = historia.hitos.filter(({ id, anio }) => !lugares.has(id) && anio >= desde && anio <= hasta);
  return {
    desde,
    hasta,
    anios: redondos.map((anio) => ({ anio, x: x(anio) })),
    filas,
    otros: [...new Set(demas.map(({ anio }) => anio))].map((anio) => ({
      anio,
      x: x(anio),
      hitos: demas.filter((otro) => otro.anio === anio),
    })),
  };
}

/** En el grafo, un problema y lo que lo resolvió van seguidos: «Pausas largas -> GC incremental». */
function enPartes(escrito: string): Pick<Causa, 'porQue' | 'respuesta'> {
  const [porQue = escrito, ...respuesta] = escrito.split(/\s+->\s+/u);
  return { porQue, respuesta: respuesta.length === 0 ? null : respuesta.join(' → ') };
}

/** Dos hilos que salen del mismo hito bajan por el mismo sitio: se dibuja uno, que es de los dos. */
function juntar(hilos: readonly Hilo[]): readonly Hilo[] {
  const juntos = new Map<string, Hilo>();
  for (const hilo of hilos) {
    const sitio = `${hilo.desde} ${hilo.hasta} ${hilo.tramo}`;
    const otros = juntos.get(sitio)?.vinculos ?? [];
    juntos.set(sitio, { ...hilo, vinculos: [...otros, ...hilo.vinculos] });
  }
  return [...juntos.values()];
}

const historias = new WeakMap<Hipergrafo, HistoriaIndexada>();
function historiaDe(grafo: Hipergrafo): HistoriaIndexada {
  const hecha = historias.get(grafo) ?? indexarHistoria(grafo);
  historias.set(grafo, hecha);
  return hecha;
}

/** La cronología de estos hitos. `null` si no queda ninguno que exista. */
export function prepararCronologia(alcance: Alcance, ids: readonly string[]): Cronologia | null {
  const historia = historiaDe(alcance.libro.biblioteca.hipergrafo);
  const anotar = (valor: string, problema: string, que: string): void => {
    alcance.anotar({ componente: 'Cronologia', atributo: 'hitos', valor, problema, esperado: que });
  };
  if (ids.length === 0) {
    anotar('', 'no tiene ningún hito', 'Se esperaban dos o más, como «ms-1960-algol60-bnf-blocks».');
  }
  const vistos = new Set<string>();
  const hitos = ids.flatMap((id) => {
    const hito = historia.hito(id);
    if (vistos.has(id)) anotar(id, 'ese hito está dos veces', 'Se esperaba una sola vez.');
    vistos.add(id);
    if (hito !== null) return [hito];
    const existentes = historia.hitos.map((uno) => uno.id);
    anotar(id, `no hay ningún hito «${id}»`, esperado('el identificador de un hito', id, existentes));
    return [];
  });
  if (hitos.length === 0) return null;
  return componerCronologia(hitos, historia);
}
