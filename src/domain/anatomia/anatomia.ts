/**
 * Anatomía: todo lo que el libro dibuja está hecho de piezas con identidad propia.
 *
 * Una pieza se puede señalar, abrir en sus partes, seguir hasta aquello con lo que se relaciona y
 * quitar para ver qué se rompe. El dibujo es libre —un corte de un procesador, una declaración de
 * C++, un volcado de memoria—; la anatomía que lo explica es siempre la misma.
 */
import type {
  Cita,
  IdCapitulo,
  IdHito,
  IdLamina,
  IdPieza,
  IdTermino,
} from '../compartido/identificadores.ts';
import type { CategoriaEpistemica } from '../epistemologia/categoria.ts';
import type { Matiz, Relacion } from './relacion.ts';

/** Un número con significado: qué mide, cuánto vale y qué clase de verdad es. */
export interface Cifra {
  readonly nombre: string;
  readonly valor: string;
  readonly categoria: CategoriaEpistemica;
  /** Dónde y cuándo vale: «en Zen 4», «con páginas de 4 KiB». */
  readonly matiz?: string;
  readonly cita?: Cita;
}

/** Lo que puede saberse de cualquier pieza, esté dibujada en una lámina o viva en una simulación. */
export interface FichaDePieza {
  readonly id: IdPieza;
  /** La pieza que la contiene ahora mismo; `null` si es de primer nivel. */
  readonly padre: IdPieza | null;
  readonly nombre: string;
  readonly ingles?: string;
  /** Qué clase de verdad es que esta pieza exista y sea así. */
  readonly categoria?: CategoriaEpistemica;
  readonly cifras?: readonly Cifra[];
  readonly termino?: IdTermino;
  /** Dónde se explica a fondo. */
  readonly capitulo?: IdCapitulo;
  /** Cuándo apareció. */
  readonly hito?: IdHito;
  /** Tiene su propia lámina: acercarse a ella continúa allí. */
  readonly abre?: IdLamina;
  readonly cita?: Cita;
}

/** Muchas piezas iguales que comparten ficha: los 64 conjuntos de una caché, los 32 hilos de un grupo. */
export interface Familia {
  readonly cuantas: number;
  /** Qué distingue a cada una de sus hermanas: «los bits 6 a 11 de la dirección». */
  readonly seDistinguenPor: string;
}

export interface Pieza extends FichaDePieza {
  readonly categoria: CategoriaEpistemica;
  /** Qué es, en una frase que entienda quien nunca ha oído el nombre. */
  readonly queEs: string;
  /** Qué problema obligó a inventarla. */
  readonly porQue: string;
  /** Qué deja de funcionar, o cuánto empeora, si desaparece. Obligatorio si otra pieza la necesita. */
  readonly sinElla?: string;
  /** Todo lo demás que merece la pena saber, párrafo a párrafo. */
  readonly detalle?: readonly string[];
  readonly familia?: Familia;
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
  readonly matices?: readonly Matiz[];
}

/** Un vínculo visto desde una de sus piezas. */
export interface Vinculo {
  readonly relacion: Relacion;
  readonly otra: IdPieza;
  /** Lámina de la otra pieza; `null` si es esta misma. */
  readonly lamina: IdLamina | null;
  readonly sentido: 'sale' | 'llega';
}

/** Una anatomía preparada para responder al instante, por grande que sea. */
export interface IndiceDeAnatomia {
  readonly pieza: (id: IdPieza) => Pieza | null;
  /** Partes directas de una pieza; con `null`, las de primer nivel. */
  readonly partes: (id: IdPieza | null) => readonly Pieza[];
  /** Piezas que la contienen, de la más cercana a la más externa. */
  readonly ancestros: (id: IdPieza) => readonly Pieza[];
  readonly vinculos: (id: IdPieza) => readonly Vinculo[];
  /**
   * Qué deja de funcionar si se quitan estas piezas: sus partes, lo que no puede prescindir de ellas y, en
   * cadena, lo que no puede prescindir de esto último. Es la respuesta a «¿y si no existiera?». Varias a
   * la vez no es lo mismo que una tras otra: un grupo de cinco réplicas aguanta cualquier caída, pero no tres.
   */
  readonly sin: (...quitadas: readonly IdPieza[]) => ReadonlySet<IdPieza>;
}

/** Piezas de las que otra depende juntas: cae cuando quedan en pie menos de `minimo`. */
interface Apoyo {
  readonly dependiente: IdPieza;
  readonly minimo: number;
  miembros: number;
}

function anotar<C, V>(mapa: Map<C, V[]>, clave: C, valor: V): void {
  const lista = mapa.get(clave);
  if (lista === undefined) mapa.set(clave, [valor]);
  else lista.push(valor);
}

/** Para cada pieza, los apoyos en los que participa. */
function apoyosPorPieza(relaciones: readonly Relacion[]): ReadonlyMap<IdPieza, readonly Apoyo[]> {
  const compartidos = new Map<string, Apoyo>();
  const apoyos = new Map<IdPieza, Apoyo[]>();
  for (const { tipo, desde, hacia, enLamina, quorum } of relaciones) {
    const fuera = enLamina !== undefined;
    if (tipo !== 'necesita' || (fuera && quorum === undefined)) continue;
    const clave = JSON.stringify(quorum === undefined ? [desde, null, hacia] : [desde, quorum.grupo]);
    const apoyo = compartidos.get(clave) ?? { dependiente: desde, minimo: quorum?.minimo ?? 1, miembros: 0 };
    apoyo.miembros += 1;
    compartidos.set(clave, apoyo);
    // Lo que está en otra lámina no se puede quitar desde esta: siempre sigue en pie.
    if (!fuera) anotar(apoyos, hacia, apoyo);
  }
  return apoyos;
}

export function indexarAnatomia(anatomia: Anatomia): IndiceDeAnatomia {
  const piezas = new Map(anatomia.piezas.map((pieza) => [pieza.id, pieza]));
  const hijas = new Map<IdPieza | null, Pieza[]>();
  for (const pieza of anatomia.piezas) anotar(hijas, pieza.padre, pieza);
  const vinculos = new Map<IdPieza, Vinculo[]>();
  for (const relacion of anatomia.relaciones) {
    const { desde, hacia, enLamina } = relacion;
    anotar(vinculos, desde, { relacion, otra: hacia, lamina: enLamina ?? null, sentido: 'sale' });
    if (enLamina === undefined) {
      anotar(vinculos, hacia, { relacion, otra: desde, lamina: null, sentido: 'llega' });
    }
  }
  const apoyos = apoyosPorPieza(anatomia.relaciones);

  return {
    pieza: (id) => piezas.get(id) ?? null,
    partes: (id) => hijas.get(id) ?? [],
    vinculos: (id) => vinculos.get(id) ?? [],
    ancestros: (id) => {
      const camino = new Set<Pieza>();
      let actual = piezas.get(piezas.get(id)?.padre ?? '');
      while (actual !== undefined && !camino.has(actual)) {
        camino.add(actual);
        actual = piezas.get(actual.padre ?? '');
      }
      return [...camino];
    },
    sin: (...quitadas) => {
      const caidas = new Set<IdPieza>(quitadas);
      const perdidos = new Map<Apoyo, number>();
      // Un conjunto que crece mientras se recorre: cada pieza caída se visita una sola vez.
      for (const caida of caidas) {
        for (const parte of hijas.get(caida) ?? []) caidas.add(parte.id);
        for (const apoyo of apoyos.get(caida) ?? []) {
          const faltan = (perdidos.get(apoyo) ?? 0) + 1;
          perdidos.set(apoyo, faltan);
          if (apoyo.miembros - faltan < apoyo.minimo) caidas.add(apoyo.dependiente);
        }
      }
      for (const quitada of quitadas) caidas.delete(quitada);
      return caidas;
    },
  };
}
