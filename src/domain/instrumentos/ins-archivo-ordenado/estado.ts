/** Un array ordenado de 32 casillas que puede tener huecos entre medias. */
export const CASILLAS = 32;
export const TROZO = 4;
/** Los pisos de las ventanas: 4, 8, 16 y 32 casillas. */
export const PISOS = 3;
export const MAYOR = 99;

export type Casilla = number | null;

export interface Configuracion {
  readonly huecos: boolean;
  /** Las claves que se van a meter, en su orden. */
  readonly claves: readonly number[];
}

export interface Ventana {
  readonly desde: number;
  readonly cuantas: number;
}

export interface Estado {
  readonly huecos: boolean;
  readonly casillas: readonly Casilla[];
  readonly pendientes: readonly number[];
  readonly metidas: number;
  readonly movidas: number;
  /** Lo que se repartió la última vez. */
  readonly ultima: Ventana | null;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'meter'; readonly clave: number }
  | { readonly tipo: 'vaciar' };

export const VACIAS: readonly Casilla[] = Array.from({ length: CASILLAS }, () => null);

export const partida = ({ huecos, claves }: Configuracion): Estado => ({
  huecos,
  casillas: VACIAS,
  pendientes: claves,
  metidas: 0,
  movidas: 0,
  ultima: null,
});

export const clavesDe = (casillas: readonly Casilla[]): readonly number[] =>
  casillas.filter((casilla) => casilla !== null);

/** Con cuántas se puede repartir una ventana. La más pequeña se llena, y el array entero, solo hasta la mitad. */
export function caben(piso: number): number {
  const suyas = TROZO * 2 ** piso;
  return suyas - Math.floor((suyas * piso) / (2 * PISOS));
}

export type Resultado =
  | {
      readonly entra: true;
      readonly casillas: readonly Casilla[];
      readonly ventana: Ventana;
      readonly movidas: number;
    }
  | { readonly entra: false; readonly motivo: 'ya-esta' | 'lleno' };

const ordenadas = (claves: readonly number[]): readonly number[] =>
  claves.toSorted((una, otra) => una - otra);

function sinHuecos(casillas: readonly Casilla[], clave: number): Resultado {
  const claves = ordenadas([...clavesDe(casillas), clave]);
  if (claves.length > CASILLAS) return { entra: false, motivo: 'lleno' };
  const desde = claves.indexOf(clave);
  const cuantas = claves.length - desde;
  return {
    entra: true,
    casillas: casillas.map((_, donde) => claves[donde] ?? null),
    ventana: { desde, cuantas },
    movidas: cuantas,
  };
}

function conHuecos(casillas: readonly Casilla[], clave: number): Resultado {
  const detras = casillas.findLastIndex((casilla) => casilla !== null && casilla < clave);
  for (let piso = 0; piso <= PISOS; piso += 1) {
    const cuantas = TROZO * 2 ** piso;
    const desde = Math.floor(Math.max(detras, 0) / cuantas) * cuantas;
    const suyas = ordenadas([...clavesDe(casillas.slice(desde, desde + cuantas)), clave]);
    if (suyas.length <= caben(piso)) {
      const sitios = new Map(
        suyas.map((una, i) => [desde + Math.floor((i * cuantas) / suyas.length), una] as const),
      );
      return {
        entra: true,
        casillas: casillas.map((casilla, donde) =>
          donde < desde || donde >= desde + cuantas ? casilla : (sitios.get(donde) ?? null),
        ),
        ventana: { desde, cuantas },
        movidas: suyas.length,
      };
    }
  }
  return { entra: false, motivo: 'lleno' };
}

export function meter({ huecos, casillas }: Estado, clave: number): Resultado {
  if (casillas.includes(clave)) return { entra: false, motivo: 'ya-esta' };
  return huecos ? conHuecos(casillas, clave) : sinHuecos(casillas, clave);
}
