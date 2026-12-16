/**
 * Anatomía: todo lo que el libro dibuja está hecho de piezas con identidad propia.
 *
 * Una pieza se puede señalar, abrir en sus partes, seguir hasta aquello con lo que se relaciona y
 * quitar para ver qué se rompe. El dibujo es libre —un corte de un procesador, una declaración de
 * C++, un volcado de memoria—; la anatomía que lo explica es siempre la misma.
 */
import type { Cita, IdCapitulo, IdHito, IdLamina, IdTermino } from '../compartido/identificadores.ts';
import type { CategoriaEpistemica } from '../epistemologia/categoria.ts';
import type { IdPieza, Relacion } from './relacion.ts';

/** Un número con significado: qué mide, cuánto vale y qué clase de verdad es. */
export interface Dato {
  readonly nombre: string;
  readonly valor: string;
  readonly categoria: CategoriaEpistemica;
  /** Dónde y cuándo vale: «en Zen 4», «con páginas de 4 KiB». */
  readonly matiz?: string;
  readonly cita?: Cita;
}

export interface Pieza {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly ingles?: string;
  /** Qué es, en una frase que entienda quien nunca ha oído el nombre. */
  readonly queEs: string;
  /** Qué problema obligó a inventarla. */
  readonly porQue: string;
  /** Qué deja de funcionar, o cuánto empeora, si desaparece. */
  readonly sinElla?: string;
  /** Todo lo demás que merece la pena saber, párrafo a párrafo. */
  readonly detalle?: readonly string[];
  readonly datos?: readonly Dato[];
  readonly termino?: IdTermino;
  /** Dónde se explica a fondo. */
  readonly capitulo?: IdCapitulo;
  /** Cuándo apareció. */
  readonly hito?: IdHito;
  /** Esta pieza tiene su propia lámina: acercarse a ella continúa allí. */
  readonly abre?: IdLamina;
}

export interface PasoDeRecorrido {
  readonly pieza: IdPieza;
  readonly texto: string;
}

/** Un camino con principio y final por las piezas: «qué le ocurre a una lectura que falla en L1». */
export interface Recorrido {
  readonly id: string;
  readonly titulo: string;
  readonly pasos: readonly [PasoDeRecorrido, PasoDeRecorrido, ...PasoDeRecorrido[]];
}

export interface Anatomia {
  readonly piezas: readonly Pieza[];
  readonly relaciones: readonly Relacion[];
  readonly recorridos: readonly Recorrido[];
}

export interface Lamina extends Anatomia {
  readonly id: IdLamina;
  readonly titulo: string;
  /** La pregunta que la lámina responde. */
  readonly pregunta: string;
  /** Tamaño real, en metros, de lo que abarca el dibujo. Se omite si lo dibujado no ocupa un lugar. */
  readonly metros?: number;
  /** Qué simplifica u omite el dibujo, y por qué importa saberlo. */
  readonly omite: readonly [string, ...string[]];
  readonly fuentes: readonly [Cita, ...Cita[]];
}

/** Camino de la pieza que contiene a otra; `null` si es de primer nivel. */
export function padreDe(id: IdPieza): IdPieza | null {
  const corte = id.lastIndexOf('/');
  return corte === -1 ? null : id.slice(0, corte);
}

/** Todas las piezas que contienen a esta, de la más cercana a la más externa. */
export function ancestrosDe(id: IdPieza): readonly IdPieza[] {
  const padre = padreDe(id);
  return padre === null ? [] : [padre, ...ancestrosDe(padre)];
}

export function partesDe(anatomia: Anatomia, id: IdPieza | null): readonly Pieza[] {
  return anatomia.piezas.filter((pieza) => padreDe(pieza.id) === id);
}

/** Un vínculo visto desde una de sus piezas. */
export interface Vinculo {
  readonly relacion: Relacion;
  readonly otra: IdPieza;
  readonly sentido: 'sale' | 'llega';
}

export function vinculosDe(anatomia: Anatomia, id: IdPieza): readonly Vinculo[] {
  return anatomia.relaciones.flatMap((relacion): readonly Vinculo[] => {
    if (relacion.desde === id) return [{ relacion, otra: relacion.hacia, sentido: 'sale' }];
    if (relacion.hacia === id) return [{ relacion, otra: relacion.desde, sentido: 'llega' }];
    return [];
  });
}

/**
 * Qué deja de funcionar si se quita una pieza: sus partes, lo que la necesita y, en cadena, lo que
 * necesita a esto último. Es la respuesta a «¿y si no existiera?».
 */
export function afectadasSinEstaPieza(anatomia: Anatomia, quitada: IdPieza): ReadonlySet<IdPieza> {
  const caidas = new Set<IdPieza>();
  const pendientes: IdPieza[] = [quitada];
  for (let actual = pendientes.pop(); actual !== undefined; actual = pendientes.pop()) {
    const sinApoyo = anatomia.relaciones
      .filter((relacion) => relacion.tipo === 'necesita' && relacion.hacia === actual)
      .map((relacion) => relacion.desde);
    for (const id of [...partesDe(anatomia, actual).map((parte) => parte.id), ...sinApoyo]) {
      if (id === quitada || caidas.has(id)) continue;
      caidas.add(id);
      pendientes.push(id);
    }
  }
  return caidas;
}

/** Defectos que harían que una lámina prometiese algo que no enseña. Vacío si está completa. */
export function defectosDeAnatomia(anatomia: Anatomia): readonly string[] {
  const defectos: string[] = [];
  const existentes = new Set<IdPieza>();
  for (const { id } of anatomia.piezas) {
    if (existentes.has(id)) defectos.push(`La pieza «${id}» está declarada dos veces`);
    existentes.add(id);
  }
  const exigir = (id: IdPieza, quien: string): void => {
    if (!existentes.has(id)) defectos.push(`${quien} menciona la pieza inexistente «${id}»`);
  };
  for (const { id } of anatomia.piezas) {
    const padre = padreDe(id);
    if (padre !== null && !existentes.has(padre))
      defectos.push(`«${id}» cuelga de «${padre}», que no existe`);
  }
  const vistas = new Set<string>();
  for (const { tipo, desde, hacia } of anatomia.relaciones) {
    const lectura = `La relación ${desde} —${tipo}→ ${hacia}`;
    exigir(desde, lectura);
    exigir(hacia, lectura);
    if (desde === hacia) defectos.push(`${lectura} une una pieza consigo misma`);
    const clave = `${tipo} ${desde} ${hacia}`;
    if (vistas.has(clave)) defectos.push(`${lectura} está repetida`);
    vistas.add(clave);
  }
  for (const recorrido of anatomia.recorridos) {
    for (const { pieza } of recorrido.pasos) exigir(pieza, `El recorrido «${recorrido.id}»`);
  }
  return defectos;
}
