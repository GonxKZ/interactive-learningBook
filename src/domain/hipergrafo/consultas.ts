/**
 * Preguntas que se le hacen a la historia: qué vino antes de un hito, qué salió de él, cómo se llega
 * de uno a otro y qué partes no encajan en una línea recta.
 *
 * Solo cuentan los vínculos entre hitos. Los que unen carpetas hablan de cómo se ordena la biblioteca,
 * no de qué idea llevó a cuál.
 *
 * Todas las respuestas salen siempre en el mismo orden: los hitos, por año y después por nombre; los
 * vínculos, por el hito del otro extremo y después por el nombre de la arista. Dos lecturas iguales
 * del grafo dan la misma página, byte a byte.
 */
import { esIdHito } from '../compartido/identificadores.ts';
import type { Arista, Hipergrafo, Hito, TipoDeArista } from './hipergrafo.ts';

/** Una arista entre dos hitos, con los hitos ya resueltos. */
export interface Vinculo {
  readonly arista: Arista;
  readonly desde: Hito;
  readonly hacia: Hito;
}

/** La historia preparada para responder al instante. */
export interface HistoriaIndexada {
  /** Todos los hitos, del más antiguo al más reciente. */
  readonly hitos: readonly Hito[];
  /** Todos los vínculos entre hitos, por nombre de arista. */
  readonly vinculos: readonly Vinculo[];
  readonly hito: (id: string) => Hito | null;
  readonly salen: (id: string) => readonly Vinculo[];
  readonly llegan: (id: string) => readonly Vinculo[];
  /** Lugar del hito en `hitos`, o -1 si no existe. */
  readonly posicion: (id: string) => number;
}

export interface Filtro {
  /** Solo estos tipos de vínculo. Sin él, todos. */
  readonly tipos?: readonly TipoDeArista[];
}

/** Un hito alcanzado desde otro, a tantos vínculos de distancia. */
export interface Pariente {
  readonly hito: Hito;
  readonly distancia: number;
}

/** Un tramo de un camino: el vínculo y si se recorre en su sentido o en el contrario. */
export interface Paso {
  readonly vinculo: Vinculo;
  readonly aFavor: boolean;
}

export interface Camino {
  readonly desde: Hito;
  readonly hacia: Hito;
  readonly pasos: readonly Paso[];
}

export interface OpcionesDeCamino extends Filtro {
  /** `adelante` sigue las flechas, que es contar causas; `cualquiera` también las remonta. */
  readonly sentido?: 'adelante' | 'cualquiera';
}

export interface OpcionesDeCiclos extends Filtro {
  /** Cuántos ciclos contar como mucho. Sin él, mil. */
  readonly maximo?: number;
}

const MAXIMO_DE_CICLOS = 1000;

function antesQue(a: Hito, b: Hito): number {
  if (a.anio !== b.anio) return a.anio - b.anio;
  return compararTexto(a.id, b.id);
}

/** Orden de nombres que no depende del idioma del sistema. Los nombres son únicos: nunca empatan. */
function compararTexto(a: string, b: string): number {
  return a < b ? -1 : 1;
}

/** Un vínculo visto desde uno de sus extremos, con el lugar que ocupa el otro. */
interface Extremo {
  readonly vinculo: Vinculo;
  readonly otro: number;
}

interface Ficha {
  readonly hito: Hito;
  readonly posicion: number;
  readonly salen: Extremo[];
  readonly llegan: Extremo[];
}

export function indexarHistoria(grafo: Hipergrafo): HistoriaIndexada {
  const hitos = [...grafo.hitos].sort(antesQue);
  const fichas = new Map<string, Ficha>();
  hitos.forEach((hito, posicion) => {
    if (fichas.has(hito.id)) throw new RangeError(`El hito ${hito.id} está repetido`);
    fichas.set(hito.id, { hito, posicion, salen: [], llegan: [] });
  });

  const vinculos: Vinculo[] = [];
  const nombres = new Set<string>();
  for (const arista of [...grafo.aristas].sort((a, b) => compararTexto(a.id, b.id))) {
    if (nombres.has(arista.id)) throw new RangeError(`La arista ${arista.id} está repetida`);
    nombres.add(arista.id);
    if (!esIdHito(arista.desde) || !esIdHito(arista.hacia)) continue;
    const desde = fichas.get(arista.desde);
    const hacia = fichas.get(arista.hacia);
    if (desde === undefined || hacia === undefined) {
      const falta = desde === undefined ? arista.desde : arista.hacia;
      throw new RangeError(
        `La arista ${arista.id} une ${arista.desde} con ${arista.hacia}, y ${falta} no es un hito del grafo`,
      );
    }
    const vinculo: Vinculo = { arista, desde: desde.hito, hacia: hacia.hito };
    vinculos.push(vinculo);
    desde.salen.push({ vinculo, otro: hacia.posicion });
    hacia.llegan.push({ vinculo, otro: desde.posicion });
  }

  // La ordenación es estable: entre dos vínculos con el mismo otro extremo queda el orden por nombre.
  const porOtro = (a: Extremo, b: Extremo): number => a.otro - b.otro;
  const salen = new Map<string, readonly Vinculo[]>();
  const llegan = new Map<string, readonly Vinculo[]>();
  for (const ficha of fichas.values()) {
    salen.set(
      ficha.hito.id,
      ficha.salen.sort(porOtro).map(({ vinculo }) => vinculo),
    );
    llegan.set(
      ficha.hito.id,
      ficha.llegan.sort(porOtro).map(({ vinculo }) => vinculo),
    );
  }

  return {
    hitos,
    vinculos,
    hito: (id) => fichas.get(id)?.hito ?? null,
    salen: (id) => salen.get(id) ?? [],
    llegan: (id) => llegan.get(id) ?? [],
    posicion: (id) => fichas.get(id)?.posicion ?? -1,
  };
}

function admite(filtro: Filtro): (vinculo: Vinculo) => boolean {
  const { tipos } = filtro;
  if (tipos === undefined) return () => true;
  return ({ arista }) => tipos.includes(arista.tipo);
}

export function antecedentesDe(
  historia: HistoriaIndexada,
  id: string,
  filtro: Filtro = {},
): readonly Vinculo[] {
  return historia.llegan(id).filter(admite(filtro));
}

export function consecuentesDe(
  historia: HistoriaIndexada,
  id: string,
  filtro: Filtro = {},
): readonly Vinculo[] {
  return historia.salen(id).filter(admite(filtro));
}

function parientes(id: string, vecinos: (id: string) => readonly Hito[]): readonly Pariente[] {
  const vistos = new Set<string>([id]);
  const encontrados: Pariente[] = [];
  let frente = [id];
  for (let distancia = 1; frente.length > 0; distancia += 1) {
    const siguiente: string[] = [];
    const nuevos: Hito[] = [];
    for (const actual of frente) {
      for (const vecino of vecinos(actual)) {
        if (vistos.has(vecino.id)) continue;
        vistos.add(vecino.id);
        nuevos.push(vecino);
        siguiente.push(vecino.id);
      }
    }
    nuevos.sort(antesQue);
    for (const hito of nuevos) encontrados.push({ hito, distancia });
    frente = siguiente;
  }
  return encontrados;
}

/** Todo lo que llevó hasta un hito, de lo más cercano a lo más lejano. */
export function ascendencia(
  historia: HistoriaIndexada,
  id: string,
  filtro: Filtro = {},
): readonly Pariente[] {
  return parientes(id, (actual) => antecedentesDe(historia, actual, filtro).map(({ desde }) => desde));
}

/** Todo lo que salió de un hito, de lo más cercano a lo más lejano. */
export function descendencia(
  historia: HistoriaIndexada,
  id: string,
  filtro: Filtro = {},
): readonly Pariente[] {
  return parientes(id, (actual) => consecuentesDe(historia, actual, filtro).map(({ hacia }) => hacia));
}

/** Un tramo que se puede andar hasta un hito: desde dónde se sale y cómo se anda. */
interface Tramo {
  readonly paso: Paso;
  readonly origen: Hito;
}

function tramosHacia(historia: HistoriaIndexada, id: string, opciones: OpcionesDeCamino): readonly Tramo[] {
  const tramos: Tramo[] = antecedentesDe(historia, id, opciones).map((vinculo) => ({
    paso: { vinculo, aFavor: true },
    origen: vinculo.desde,
  }));
  if (opciones.sentido === 'cualquiera') {
    for (const vinculo of consecuentesDe(historia, id, opciones)) {
      tramos.push({ paso: { vinculo, aFavor: false }, origen: vinculo.hacia });
    }
  }
  return tramos;
}

/** Lo que se sabe de un hito mientras se busca el camino: cuántos pasos y contrapelos le faltan. */
interface Avance {
  readonly hito: Hito;
  contrapelos: number;
}

/** Un hito ya alcanzado desde el destino: su avance y el tramo por el que sigue. */
interface Etapa extends Avance {
  readonly pasos: number;
  paso: Paso;
  destino: Hito;
}

/**
 * El camino con menos pasos entre dos hitos.
 *
 * Si hay varios igual de cortos, gana el que menos veces va contra las flechas y, si aún empatan, el
 * que en el primer paso donde difieren usa la arista de menor nombre. Así el mismo par de hitos da
 * siempre el mismo camino.
 */
export function caminoMasCorto(
  historia: HistoriaIndexada,
  desdeId: string,
  haciaId: string,
  opciones: OpcionesDeCamino = {},
): Camino | null {
  const desde = historia.hito(desdeId);
  const hacia = historia.hito(haciaId);
  if (desde === null || hacia === null) return null;

  // Búsqueda en anchura hacia atrás desde el destino, capa a capa. Cada hito apunta al tramo que lo
  // acerca al destino; dentro de una misma capa, se queda con el mejor de los que encuentra.
  const etapas = new Map<string, Etapa>();
  let capa: readonly Avance[] = [{ hito: hacia, contrapelos: 0 }];
  for (let pasos = 1; capa.length > 0; pasos += 1) {
    const siguiente: Etapa[] = [];
    for (const { hito: destino, contrapelos: previos } of capa) {
      for (const { paso, origen } of tramosHacia(historia, destino.id, opciones)) {
        if (origen.id === hacia.id) continue;
        const contrapelos = previos + (paso.aFavor ? 0 : 1);
        const conocida = etapas.get(origen.id);
        if (conocida === undefined) {
          const etapa: Etapa = { hito: origen, pasos, contrapelos, paso, destino };
          etapas.set(origen.id, etapa);
          siguiente.push(etapa);
        } else if (
          conocida.pasos === pasos &&
          (contrapelos < conocida.contrapelos ||
            (contrapelos === conocida.contrapelos &&
              paso.vinculo.arista.id < conocida.paso.vinculo.arista.id))
        ) {
          conocida.contrapelos = contrapelos;
          conocida.paso = paso;
          conocida.destino = destino;
        }
      }
    }
    capa = siguiente;
  }

  const pasos: Paso[] = [];
  for (let actual = desde; actual.id !== hacia.id;) {
    const etapa = etapas.get(actual.id);
    if (etapa === undefined) return null;
    pasos.push(etapa.paso);
    actual = etapa.destino;
  }
  return { desde, hacia, pasos };
}

interface EstadoDeCiclo {
  bloqueado: boolean;
  /** Los hitos que deben desbloquearse cuando se desbloquee este. */
  readonly esperan: Set<Hito>;
}

/**
 * Los ciclos de la historia: cadenas de vínculos que vuelven a su punto de partida sin pasar dos veces
 * por el mismo hito.
 *
 * Cada ciclo se cuenta una vez, desde su hito más antiguo. Es el algoritmo de Johnson (1975): un hito
 * desde el que no se puede volver queda bloqueado hasta que algo cambie, y así la búsqueda no recorre
 * dos veces el mismo callejón sin salida.
 */
export function ciclos(
  historia: HistoriaIndexada,
  opciones: OpcionesDeCiclos = {},
): readonly (readonly Vinculo[])[] {
  const maximo = opciones.maximo ?? MAXIMO_DE_CICLOS;
  const encontrados: (readonly Vinculo[])[] = [];

  for (const inicio of historia.hitos) {
    if (encontrados.length >= maximo) break;
    const origen = historia.posicion(inicio.id);
    const estados = new Map<string, EstadoDeCiclo>();
    const estadoDe = (hito: Hito): EstadoDeCiclo => {
      const existente = estados.get(hito.id);
      if (existente !== undefined) return existente;
      const nuevo: EstadoDeCiclo = { bloqueado: false, esperan: new Set() };
      estados.set(hito.id, nuevo);
      return nuevo;
    };
    const desbloquear = (hito: Hito): void => {
      const estado = estadoDe(hito);
      estado.bloqueado = false;
      const pendientes = [...estado.esperan];
      estado.esperan.clear();
      for (const otro of pendientes) if (estadoDe(otro).bloqueado) desbloquear(otro);
    };
    const circuito = (hito: Hito, pila: readonly Vinculo[]): boolean => {
      let cerrado = false;
      estadoDe(hito).bloqueado = true;
      const salidas = consecuentesDe(historia, hito.id, opciones).filter(
        ({ hacia }) => historia.posicion(hacia.id) >= origen,
      );
      for (const vinculo of salidas) {
        if (encontrados.length >= maximo) break;
        if (vinculo.hacia === inicio) {
          encontrados.push([...pila, vinculo]);
          cerrado = true;
        } else if (!estadoDe(vinculo.hacia).bloqueado && circuito(vinculo.hacia, [...pila, vinculo])) {
          cerrado = true;
        }
      }
      if (cerrado) desbloquear(hito);
      else for (const { hacia } of salidas) estadoDe(hacia).esperan.add(hito);
      return cerrado;
    };
    circuito(inicio, []);
  }
  return encontrados;
}

interface EstadoDeGrupo {
  readonly orden: number;
  bajo: number;
}

/**
 * Grupos de hitos que se alcanzan unos a otros siguiendo las flechas: dentro de cada grupo hay al
 * menos un ciclo. Un hito suelto solo forma grupo si se señala a sí mismo. Es el algoritmo de Tarjan
 * (1972).
 */
export function componentesConCiclo(
  historia: HistoriaIndexada,
  filtro: Filtro = {},
): readonly (readonly Hito[])[] {
  const estados = new Map<string, EstadoDeGrupo>();
  const grupoDe = new Map<string, Hito[]>();
  const pila: Hito[] = [];

  const visitar = (hito: Hito): EstadoDeGrupo => {
    const estado: EstadoDeGrupo = { orden: estados.size, bajo: estados.size };
    estados.set(hito.id, estado);
    pila.push(hito);
    for (const { hacia } of consecuentesDe(historia, hito.id, filtro)) {
      const visto = estados.get(hacia.id);
      if (visto === undefined) estado.bajo = Math.min(estado.bajo, visitar(hacia).bajo);
      else if (pila.includes(hacia)) estado.bajo = Math.min(estado.bajo, visto.orden);
    }
    if (estado.bajo === estado.orden) {
      const grupo: Hito[] = [];
      for (
        let miembro = pila.pop();
        miembro !== undefined;
        miembro = miembro === hito ? undefined : pila.pop()
      ) {
        grupoDe.set(miembro.id, grupo);
      }
    }
    return estado;
  };
  for (const hito of historia.hitos) if (!estados.has(hito.id)) visitar(hito);

  // Se rellenan recorriendo la historia en orden: los grupos salen ordenados por su primer hito y,
  // dentro de cada uno, los hitos por año.
  const grupos: Hito[][] = [];
  for (const hito of historia.hitos) {
    const grupo = grupoDe.get(hito.id);
    if (grupo === undefined) continue;
    if (grupo.length === 0) grupos.push(grupo);
    grupo.push(hito);
  }
  return grupos.filter(
    (grupo) =>
      grupo.length > 1 ||
      grupo.some(({ id }) => consecuentesDe(historia, id, filtro).some(({ hacia }) => hacia.id === id)),
  );
}

/** Los hitos que no se unen con ningún otro. */
export function hitosSinVinculos(historia: HistoriaIndexada): readonly Hito[] {
  return historia.hitos.filter(
    ({ id }) => historia.salen(id).length === 0 && historia.llegan(id).length === 0,
  );
}

/**
 * Las islas de la historia: grupos de hitos unidos entre sí, sin importar el sentido de los vínculos,
 * y sin ningún vínculo con el resto. De la más grande a la más pequeña.
 */
export function islas(historia: HistoriaIndexada): readonly (readonly Hito[])[] {
  const vistos = new Set<string>();
  const grupos: Hito[][] = [];
  for (const hito of historia.hitos) {
    if (vistos.has(hito.id)) continue;
    vistos.add(hito.id);
    const grupo: Hito[] = [];
    const pendientes = [hito];
    for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
      grupo.push(actual);
      const vecinos = [
        ...historia.salen(actual.id).map(({ hacia }) => hacia),
        ...historia.llegan(actual.id).map(({ desde }) => desde),
      ];
      for (const vecino of vecinos) {
        if (vistos.has(vecino.id)) continue;
        vistos.add(vecino.id);
        pendientes.push(vecino);
      }
    }
    grupos.push(grupo.sort(antesQue));
  }
  return grupos.sort((a, b) => b.length - a.length);
}

/** Los vínculos cuyo destino es anterior a su origen: una idea que ilumina otra más vieja. */
export function vinculosHaciaAtras(historia: HistoriaIndexada): readonly Vinculo[] {
  return historia.vinculos.filter(({ desde, hacia }) => hacia.anio < desde.anio);
}
