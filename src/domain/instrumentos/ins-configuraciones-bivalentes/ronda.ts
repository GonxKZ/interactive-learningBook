/**
 * El protocolo de `consenso/ronda.py`: tres máquinas que eligen entre 0 y 1 por rondas de dos mitades. En la primera cada
 * una dice su valor, y quien oye dos iguales lo propone. En la segunda se cuentan las propuestas.
 *
 * Cada una espera un plazo y sigue con lo que le haya llegado. Lo único que decide la red es a quién ha oído cada una.
 */
export const MAQUINAS = [0, 1, 2] as const;
export type Maquina = (typeof MAQUINAS)[number];
export type Bit = 0 | 1;
export type Terna<T> = readonly [T, T, T];

/** Lo que oye una máquina en media ronda: a ella misma siempre, y a una de las otras o a las dos. */
export type Oye = readonly Maquina[];

export const terna = <T>(de: (maquina: Maquina) => T): Terna<T> => [de(0), de(1), de(2)];
export const NOMBRES: Terna<string> = ['A', 'B', 'C'];

/** Primera mitad: el valor que ha oído dos veces, si hay alguno. */
export function propone(oido: readonly Bit[]): Bit | null {
  const dosVeces = ([0, 1] as const).find((valor) => oido.filter((uno) => uno === valor).length >= 2);
  return dosVeces ?? null;
}

export interface Acaba {
  /** Con el que empieza la ronda siguiente. */
  readonly valor: Bit;
  readonly decide: boolean;
}

/** Segunda mitad: con dos propuestas decide, con una la adopta y sin ninguna se va al del desempate. */
export function acaba(oido: readonly (Bit | null)[], desempate: Bit): Acaba {
  const propuestas = oido.filter((una) => una !== null);
  const [valor] = propuestas;
  return valor === undefined
    ? { valor: desempate, decide: false }
    : { valor, decide: propuestas.length >= 2 };
}

/** El desempate es 0 en la primera ronda, 1 en la segunda, y así. */
export const desempateDe = (ronda: number): Bit => (ronda % 2 === 1 ? 0 : 1);

/* — Lo que puede oír cada una ——————————————————————————————————————————————————————— */

/** Tiene que oír por lo menos a otra. Si hay una muerta, solo queda una a la que oír. */
export function maneras(maquina: Maquina, muerta: Maquina | null): readonly Oye[] {
  const otras = MAQUINAS.filter((otra) => otra !== maquina && otra !== muerta);
  const solas = otras.map((otra) => MAQUINAS.filter((una) => una === maquina || una === otra));
  return otras.length === 1 ? solas : [...solas, MAQUINAS];
}

/* — Adónde se puede llegar ————————————————————————————————————————————————————————— */

/** Un momento entre dos rondas. Lo que vaya a pasar solo depende de esto. */
export interface Foto {
  readonly valores: Terna<Bit>;
  readonly decidido: Terna<Bit | null>;
  readonly desempate: Bit;
  readonly muerta: Maquina | null;
}

const claveDe = ({ valores, decidido, desempate, muerta }: Foto): string =>
  [...valores, ...decidido.map((uno) => uno ?? '-'), desempate, muerta ?? '-'].join('');

const otro = (bit: Bit): Bit => (bit === 0 ? 1 : 0);

/** Lo que propone cada una según a quién haya oído. */
const loQueDicen = ({ valores, muerta }: Foto, primera: Terna<Oye>): Terna<Bit | null> =>
  terna((p) => (p === muerta ? null : propone(primera[p].map((q) => valores[q]))));

/** Lo que queda después de una ronda en la que cada una ha oído a esas. */
export function trasLaRonda(foto: Foto, primera: Terna<Oye>, segunda: Terna<Oye>): Foto {
  const { valores, decidido, desempate, muerta } = foto;
  const dicen = loQueDicen(foto, primera);
  const acaban = terna((p) =>
    p === muerta
      ? null
      : acaba(
          segunda[p].map((q) => dicen[q]),
          desempate,
        ),
  );
  return {
    valores: terna((p) => acaban[p]?.valor ?? valores[p]),
    decidido: terna((p) => decidido[p] ?? (acaban[p]?.decide === true ? acaban[p].valor : null)),
    desempate: otro(desempate),
    muerta,
  };
}

function* repartos(muerta: Maquina | null): Generator<Terna<Oye>> {
  const NADIE: readonly Oye[] = [[]];
  const de = terna((p) => (p === muerta ? NADIE : maneras(p, muerta)));
  for (const a of de[0]) for (const b of de[1]) for (const c of de[2]) yield [a, b, c];
}

/**
 * Las que pueden venir después: una ronda cualquiera, o que se muera una, si no ha muerto ninguna. A la segunda mitad
 * solo le importa lo que se ha propuesto, así que de los repartos de la primera que proponen lo mismo se mira uno.
 */
export function siguientes(foto: Foto): readonly Foto[] {
  const vistas = new Map<string, Foto>();
  const apunta = (nueva: Foto): void => void vistas.set(claveDe(nueva), nueva);
  const distintas = new Map<string, Terna<Oye>>();
  for (const primera of repartos(foto.muerta)) distintas.set(loQueDicen(foto, primera).join(), primera);
  for (const primera of distintas.values())
    for (const segunda of repartos(foto.muerta)) apunta(trasLaRonda(foto, primera, segunda));
  if (foto.muerta === null) for (const muerta of MAQUINAS) apunta({ ...foto, muerta });
  return [...vistas.values()];
}

/** Lo que se puede acabar decidiendo desde cada foto, recorriendo todo lo que puede venir después. */
function explorar(): ReadonlyMap<string, ReadonlySet<Bit>> {
  const grafo = new Map<string, readonly string[]>();
  const alcanza = new Map<string, Set<Bit>>();
  const faltan: Foto[] = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => ({
    valores: terna((p) => ((n >> p) & 1 ? 1 : 0)),
    decidido: [null, null, null],
    desempate: 0,
    muerta: null,
  }));
  for (let foto = faltan.pop(); foto !== undefined; foto = faltan.pop()) {
    const clave = claveDe(foto);
    if (grafo.has(clave)) continue;
    const hijas = siguientes(foto);
    grafo.set(clave, hijas.map(claveDe));
    alcanza.set(clave, new Set(foto.decidido.filter((uno) => uno !== null)));
    faltan.push(...hijas);
  }
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const [clave, hijas] of grafo) {
      const suyo = alcanza.get(clave) ?? new Set<Bit>();
      const antes = suyo.size;
      for (const hija of hijas) for (const bit of alcanza.get(hija) ?? []) suyo.add(bit);
      if (suyo.size > antes) cambia = true;
    }
  }
  return alcanza;
}

let explorado: ReadonlyMap<string, ReadonlySet<Bit>> | null = null;
/** Las 188 fotos a las que se puede llegar, con lo que cabe decidir desde cada una. Se calcula una vez. */
export function todoLoQueCabe(): ReadonlyMap<string, ReadonlySet<Bit>> {
  explorado ??= explorar();
  return explorado;
}

/** Las decisiones que todavía caben desde aquí. */
export const caben = (foto: Foto): readonly Bit[] => [...(todoLoQueCabe().get(claveDe(foto)) ?? [])].sort();
