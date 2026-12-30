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
import type { Material } from '../montaje/montaje.ts';
import type { Matiz, Relacion } from './relacion.ts';
import type { Union } from './union.ts';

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

/** «64 conjuntos», «320 entradas»: cuántas cosas iguales y cómo se llaman, en plural. */
export interface Cuantos {
  readonly cuantos: number;
  readonly de: string;
}

/** Un sitio en algo que se mide: un bit, un byte, o una dirección escrita en hexadecimal. */
export type Lugar = number | `0x${string}`;

/** El trozo que ocupa una pieza de algo que se mide. Los dos extremos están dentro. */
export interface Tramo {
  /** Qué se mide: «bits de la dirección», «direcciones del proceso». Las piezas que lo comparten van en la misma regla. */
  readonly regla: string;
  readonly desde: Lugar;
  readonly hasta: Lugar;
}

/** Qué ocurre en una situación concreta: está llena, falta el dato, la instrucción cruza dos líneas. */
export interface Caso {
  /** La situación, en pocas palabras: «Está llena». */
  readonly cuando: string;
  readonly pasa: string;
  readonly cita?: Cita;
  /** El recorrido de la lámina que lo hace ocurrir paso a paso. */
  readonly recorrido?: string;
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
  /** Lo que le puede pasar: lo normal, los límites, el error y lo que sorprende. */
  readonly casos?: readonly Caso[];
  readonly familia?: Familia;
  /**
   * Lo que cabe en ella, de fuera adentro: 64 conjuntos, de 8 vías, de 64 bytes. El dibujo enseña las que
   * son de verdad, una por una si hace falta.
   */
  readonly cabida?: readonly [Cuantos, ...Cuantos[]];
  /** Qué trozo ocupa de lo que la contiene: los bits 6 a 11, o de una dirección a otra. Se dibuja a escala. */
  readonly ocupa?: Tramo;
  /** De qué está hecha. Si no lo dice, de lo mismo que la que la contiene. */
  readonly material?: Material;
  /** Qué la sujeta a su vecina. */
  readonly union?: Union;
}

export interface PasoDeRecorrido {
  readonly pieza: IdPieza;
  readonly texto: string;
  /**
   * Las piezas que hay que ver a la vez que la suya para entender el paso, de más a menos importante. Si no caben todas
   * con la letra legible, se quedan fuera las últimas.
   */
  readonly aLaVista?: readonly IdPieza[];
}

/** Un número entero que puede poner quien lee antes de contar un recorrido. */
export interface Entrada {
  readonly id: string;
  /** Cómo se llama en la página: «El primero». */
  readonly nombre: string;
  /** Los límites, los dos dentro. */
  readonly desde: number;
  readonly hasta: number;
  /** El que tiene mientras nadie lo cambie, y con el que se imprime. */
  readonly alEmpezar: number;
}

/** Un camino con principio y final por las piezas: «qué le ocurre a una lectura que falla en L1». */
export interface Recorrido {
  readonly id: string;
  readonly titulo: string;
  readonly pasos: readonly [PasoDeRecorrido, PasoDeRecorrido, ...PasoDeRecorrido[]];
  /** Lo que se puede cambiar. Cómo se cuenta con otros números lo dice `CONTAR`, en el `montaje.ts` de la lámina. */
  readonly entradas?: readonly [Entrada, ...Entrada[]];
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
}

function anotar<C, V>(mapa: Map<C, V[]>, clave: C, valor: V): void {
  const lista = mapa.get(clave);
  if (lista === undefined) mapa.set(clave, [valor]);
  else lista.push(valor);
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
  };
}
