/** Leer varias veces un trozo de memoria con una caché delante, de cuatro en cuatro mebibytes. */

/** Lo que mide cada parte, y las que caben en la L2 de la tarjeta del libro, que son 32 MiB. */
export const MIB_POR_PARTE = 4;
export const HUECOS = 8;
/** Partido, cada trozo se queda por debajo de lo que cabe. */
const EN_UN_TROZO = HUECOS - 1;

export interface Encargo {
  readonly mib: number;
  readonly pasadas: number;
  /** Si se dan todas las pasadas a un trozo que quepa antes de ir al siguiente. */
  readonly partido: boolean;
}

export const partesDe = ({ mib }: Encargo): number => mib / MIB_POR_PARTE;

/** Los trozos en los que se reparten las partes, todos más o menos iguales. Sin partir, uno solo. */
export function trozosDe(encargo: Encargo): readonly (readonly number[])[] {
  const partes = partesDe(encargo);
  const cuantos = encargo.partido ? Math.ceil(partes / EN_UN_TROZO) : 1;
  return Array.from({ length: cuantos }, (_, i) => {
    const [desde, hasta] = [Math.round((i * partes) / cuantos), Math.round(((i + 1) * partes) / cuantos)];
    return Array.from({ length: hasta - desde }, (__, parte) => desde + parte);
  });
}

/** Qué parte se lee en cada momento, de la primera a la última. */
export const lecturasDe = (encargo: Encargo): readonly number[] =>
  trozosDe(encargo).flatMap((trozo) => Array.from({ length: encargo.pasadas }, () => trozo).flat());

export interface Cache {
  /** Qué parte hay en cada hueco, o `null` si está vacío. */
  readonly huecos: readonly (number | null)[];
  /** Las que hay dentro, de la que hace más que no se usa a la última que se ha usado. */
  readonly usadas: readonly number[];
}
export const VACIA: Cache = { huecos: Array.from({ length: HUECOS }, () => null), usadas: [] };

export interface Lectura {
  readonly parte: number;
  readonly dentro: boolean;
  /** El hueco en el que está o en el que se ha puesto. */
  readonly hueco: number;
  /** La que ha tenido que salir para hacerle sitio. */
  readonly echa: number | null;
}

/** Lee una parte. Si no está, entra, y si no hay sitio se va la que hace más que no se usa. */
export function leer({ huecos, usadas }: Cache, parte: number): readonly [Cache, Lectura] {
  const esta = huecos.indexOf(parte);
  const recientes = [...usadas.filter((otra) => otra !== parte), parte];
  if (esta >= 0)
    return [
      { huecos, usadas: recientes },
      { parte, dentro: true, hueco: esta, echa: null },
    ];
  const libre = huecos.indexOf(null);
  if (libre >= 0)
    return [
      { huecos: huecos.with(libre, parte), usadas: recientes },
      { parte, dentro: false, hueco: libre, echa: null },
    ];
  const [vieja = 0, ...resto] = usadas;
  const hueco = huecos.indexOf(vieja);
  return [
    { huecos: huecos.with(hueco, parte), usadas: [...resto, parte] },
    { parte, dentro: false, hueco, echa: vieja },
  ];
}

/** Lo medido en el capítulo, en GB/s: leyendo de la L2 32 MiB y de la DRAM trozos que no caben. */
export const CAUDAL = { l2: 1439, dram: 250 } as const;
/** Lo que se tarda en leer una parte, en microsegundos. */
export const microsegundos = (dentro: boolean): number =>
  (MIB_POR_PARTE * 2 ** 20) / (CAUDAL[dentro ? 'l2' : 'dram'] * 1000);
