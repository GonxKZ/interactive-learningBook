/**
 * El puerto como un árbol de piezas, el mismo de `ejemplos/patrones-de-juegos/gruas`: el suelo lleva dos grúas y 37
 * contenedores sueltos, y en cada grúa unas piezas llevan a otras. También hay una cadena, en la que cada una lleva a
 * la siguiente.
 */

/** Dónde está algo, en metros, y cuánto se ve de ancho lo que lleva, por lo girado que esté. */
export interface Lugar {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
}

export type Clase =
  'suelo' | 'torre' | 'brazo' | 'carro' | 'cable' | 'gancho' | 'caja' | 'suelto' | 'eslabon';

export interface Pieza {
  readonly id: string;
  readonly clase: Clase;
  readonly articulo: 'el' | 'la';
  readonly nombre: string;
  /** El lugar en la lista de la que la lleva. Las que llevan van siempre antes. `null`, el suelo. */
  readonly de: number | null;
  /** La grúa, o el número entre las de su clase. Cuenta desde 1. */
  readonly cual: number;
}

export type Arbol = { readonly tipo: 'puerto' } | { readonly tipo: 'cadena'; readonly eslabones: number };

export const GRUAS = 2;
export const SUELTOS = 37;
export const ESLABONES = { minimo: 2, maximo: 20 } as const;
/** Las que se mueven en una grúa. Al final cuelga un contenedor. */
export const DE_LA_GRUA = ['torre', 'brazo', 'carro', 'cable', 'gancho'] as const;

const SUELO: Pieza = { id: 'suelo', clase: 'suelo', articulo: 'el', nombre: 'suelo', de: null, cual: 1 };

const grua = (cual: number, primera: number): readonly Pieza[] =>
  ([...DE_LA_GRUA, 'caja'] as const).map((clase, lugar) => ({
    id: `${clase}-${cual}`,
    clase,
    articulo: clase === 'torre' ? 'la' : 'el',
    nombre: `${clase === 'caja' ? 'contenedor' : clase} de la grúa ${cual}`,
    de: lugar === 0 ? 0 : primera + lugar - 1,
    cual,
  }));

const enteroEntre = (cuanto: number, { minimo, maximo }: typeof ESLABONES): number =>
  Number.isFinite(cuanto) ? Math.min(maximo, Math.max(minimo, Math.round(cuanto))) : minimo;

export function piezasDe(arbol: Arbol): readonly Pieza[] {
  if (arbol.tipo === 'cadena')
    return [
      SUELO,
      ...Array.from({ length: enteroEntre(arbol.eslabones, ESLABONES) }, (_, lugar): Pieza => ({
        id: `eslabon-${lugar + 1}`,
        clase: 'eslabon',
        articulo: 'el',
        nombre: `eslabón ${lugar + 1}`,
        de: lugar,
        cual: lugar + 1,
      })),
    ];
  const porGrua = DE_LA_GRUA.length + 1;
  return [
    SUELO,
    ...Array.from({ length: GRUAS }, (_, cual) => grua(cual + 1, 1 + cual * porGrua)).flat(),
    ...Array.from({ length: SUELTOS }, (_, lugar): Pieza => ({
      id: `suelto-${lugar + 1}`,
      clase: 'suelto',
      articulo: 'el',
      nombre: `contenedor suelto ${lugar + 1}`,
      de: 0,
      cual: lugar + 1,
    })),
  ];
}

/** Va y vuelve: 0, 1, 2, 1 y otra vez 0. Así nada se sale del dibujo por mucho que se mueva. */
const vaiven = (veces: number): number => 2 - Math.abs((veces % 4) - 2);

const DEL_BRAZO = [1, 0.95, 0.9] as const;
/** Los contenedores sueltos están en dos filas. */
export const POR_FILA = 19;

/** Dónde está una pieza respecto a la que la lleva, según las veces que se ha movido. */
export function suya({ clase, cual }: Pick<Pieza, 'clase' | 'cual'>, veces: number): Lugar {
  const mueve = vaiven(veces);
  const en = (x: number, y: number, ancho = 1): Lugar => ({ x, y, ancho });
  switch (clase) {
    case 'suelo':
      return en(0, mueve * 0.6);
    case 'torre':
      return en(4 + (cual - 1) * 27 + mueve * 1.2, 0);
    case 'brazo':
      return en(0, 25.4, DEL_BRAZO[mueve] ?? 1);
    case 'carro':
      return en(17 - mueve * 0.6, 0);
    case 'cable':
      return en(0, -13 - mueve * 0.7);
    case 'gancho':
      return en(mueve * 0.5, -5.2);
    case 'caja':
      return en(mueve * -0.5, 0);
    case 'suelto':
      return en(((cual - 1) % POR_FILA) * 2.97, mueve * 0.4 - Math.floor((cual - 1) / POR_FILA) * 2.6);
    case 'eslabon':
      return en(1, mueve * 0.5);
  }
}

/** El producto de las dos matrices: dónde está de verdad algo que lleva otro. */
export const por = (quienLaLleva: Lugar, desdeEl: Lugar): Lugar => ({
  x: quienLaLleva.x + quienLaLleva.ancho * desdeEl.x,
  y: quienLaLleva.y + desdeEl.y,
  ancho: quienLaLleva.ancho * desdeEl.ancho,
});
