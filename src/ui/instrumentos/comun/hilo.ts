/**
 * El hilo que une las casillas de una lista enlazada, dibujado sobre una hoja con renglones. Va siempre por el blanco
 * que hay entre un renglón y otro, o por la orilla de la hoja, y así no tacha nada de lo que está escrito.
 *
 * A lo alto se cuenta en renglones. Cada uno empieza con su blanco, y debajo van sus casillas. A lo ancho, en lo que
 * use quien dibuja.
 */
export interface Hoja {
  /** La parte de cada renglón que queda en blanco. */
  readonly blanco: number;
  /** Los sitios de cada orilla por los que el hilo puede subir y bajar, del más cercano a las casillas al más lejano. */
  readonly orillas: Readonly<Record<Lado, readonly number[]>>;
  /** Lo que se redondea cada esquina, a lo ancho y a lo alto. */
  readonly esquina: Punto;
}

export type Lado = 'izquierda' | 'derecha';
export type Punto = readonly [x: number, y: number];

/** Un extremo del hilo: el centro de una casilla. La fila −1 es lo que haya encima de la hoja. */
export interface Cabo {
  readonly fila: number;
  readonly x: number;
}

export interface Enlace {
  readonly desde: Cabo;
  readonly hacia: Cabo;
  /** Por qué orilla va, si tiene que ir por alguna. */
  readonly lado: Lado;
}

export interface Hilo {
  /** Para el `d` de un `<path>`. */
  readonly traza: string;
  /** Dónde acaba. */
  readonly x: number;
  readonly y: number;
  /** Entra en la casilla desde abajo. */
  readonly sube: boolean;
}

/**
 * El blanco de un renglón lleva dos vías: por la de arriba sale el hilo de las casillas de encima, y por la de abajo
 * entra en las de debajo. Si solo pasa de un renglón al de al lado, va por el centro.
 */
const VIA = { sale: 0.32, pasa: 0.45, entra: 0.62 } as const;

/** Los blancos entre los que sube o baja por la orilla, o `null` si no le hace falta llegar a ella. */
function tramoDe({ desde, hacia }: Enlace): readonly [number, number] | null {
  if (Math.abs(desde.fila - hacia.fila) <= 1) return null;
  const [sale, entra] = [desde.fila + 1, hacia.fila];
  return [Math.min(sale, entra), Math.max(sale, entra)];
}

/** Un carril de su orilla para cada enlace. Los más cortos van por dentro, y dos que coinciden no lo comparten. */
export function carrilesDe(enlaces: readonly Enlace[], { orillas }: Hoja): readonly number[] {
  const cogidos: {
    readonly lado: Lado;
    readonly tramo: readonly [number, number];
    readonly carril: number;
  }[] = [];
  const carriles = new Map<number, number>();
  const porLargo = enlaces
    .flatMap((enlace, cual) => {
      const tramo = tramoDe(enlace);
      return tramo === null ? [] : [{ tramo, cual, lado: enlace.lado }];
    })
    .toSorted((uno, otro) => uno.tramo[1] - uno.tramo[0] - (otro.tramo[1] - otro.tramo[0]));
  for (const { tramo, cual, lado } of porLargo) {
    const ocupados = new Set(
      cogidos
        .filter((otro) => otro.lado === lado && otro.tramo[0] <= tramo[1] && tramo[0] <= otro.tramo[1])
        .map(({ carril }) => carril),
    );
    const cuantos = orillas[lado].length;
    const libre = Array.from({ length: cuantos }, (_, carril) => carril).find((uno) => !ocupados.has(uno));
    const carril = libre ?? cuantos - 1;
    cogidos.push({ lado, tramo, carril });
    carriles.set(cual, carril);
  }
  return enlaces.map((_, cual) => carriles.get(cual) ?? 0);
}

/** Por dónde pasa un enlace, de esquina en esquina. */
export function esquinasDe({ desde, hacia, lado }: Enlace, carril: number, hoja: Hoja): readonly Punto[] {
  const { blanco } = hoja;
  const en = (fila: number, via: keyof typeof VIA): number => fila + blanco * VIA[via];
  const [arriba, abajo] = [
    ({ fila, x }: Cabo): Punto => [x, fila + blanco],
    ({ fila, x }: Cabo): Punto => [x, fila + 1],
  ];
  // A la misma altura pasa por debajo, y al renglón de encima sube derecho.
  if (desde.fila === hacia.fila || desde.fila === hacia.fila + 1) {
    const misma = desde.fila === hacia.fila;
    const y = en(hacia.fila + 1, 'pasa');
    return [misma ? abajo(desde) : arriba(desde), [desde.x, y], [hacia.x, y], abajo(hacia)];
  }
  if (desde.fila + 1 === hacia.fila) {
    const y = en(hacia.fila, 'pasa');
    return [abajo(desde), [desde.x, y], [hacia.x, y], arriba(hacia)];
  }
  const orilla = hoja.orillas[lado][carril] ?? desde.x;
  const [sale, entra] = [en(desde.fila + 1, 'sale'), en(hacia.fila, 'entra')];
  return [abajo(desde), [desde.x, sale], [orilla, sale], [orilla, entra], [hacia.x, entra], arriba(hacia)];
}

const escrito = (numero: number): string => String(Number(numero.toFixed(3)));
const enTexto = ([x, y]: Punto): string => `${escrito(x)} ${escrito(y)}`;

function redondear(esquinas: readonly Punto[], [ancho, alto]: Punto): string {
  /** De una esquina hacia la vecina, sin pasar de la mitad del camino. */
  const hacia = ([x, y]: Punto, [otraX, otraY]: Punto): Punto => {
    const paso = (de: number, a: number, tope: number): number =>
      de + Math.sign(a - de) * Math.min(tope, Math.abs(a - de) / 2);
    return [paso(x, otraX, ancho), paso(y, otraY, alto)];
  };
  const vueltas = esquinas.slice(1).map((punto, lugar) => {
    const [antes, despues] = [esquinas[lugar], esquinas[lugar + 2]];
    return antes === undefined || despues === undefined
      ? `L${enTexto(punto)}`
      : `L${enTexto(hacia(punto, antes))}Q${enTexto(punto)} ${enTexto(hacia(punto, despues))}`;
  });
  return `M${enTexto(esquinas[0] ?? [0, 0])}${vueltas.join('')}`;
}

/** Los hilos de unos enlaces, en su orden, cada uno por su carril. */
export function tender(enlaces: readonly Enlace[], hoja: Hoja): readonly Hilo[] {
  const carriles = carrilesDe(enlaces, hoja);
  return enlaces.map((enlace, cual) => {
    const esquinas = esquinasDe(enlace, carriles[cual] ?? 0, hoja);
    const [x, y] = esquinas.at(-1) ?? [0, 0];
    const sube = y === enlace.hacia.fila + 1;
    return { traza: redondear(esquinas, hoja.esquina), x, y, sube };
  });
}
