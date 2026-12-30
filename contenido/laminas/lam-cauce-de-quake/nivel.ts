/**
 * Lo que se hace una vez, al construir el nivel: cortarlo en hojas, ver a cuáles se llega con la vista desde cada una y
 * medir la luz de las paredes. Es un nivel de seis salas con el que se puede hacer la cuenta entera.
 *
 * Una unidad del plano son 16 téxeles, que es lo que separa dos medidas de luz. Todas las paredes van a lo largo de un
 * eje, y el suelo y el techo son dos polígonos enteros.
 */

export type Punto = readonly [x: number, y: number];

/** Una pared vista desde su lado bueno. Las de `eje` x están en x = `en` y van de `desde` a `hasta` por el otro eje. */
export interface Cara {
  readonly id: string;
  readonly eje: 0 | 1;
  readonly en: number;
  readonly desde: number;
  readonly hasta: number;
  /** Hacia dónde da: 1, a los números mayores de su eje; −1, a los menores. */
  readonly mira: 1 | -1;
}

/** Lo que miden de alto las paredes, y a qué altura van los ojos. */
export const ALTO = 6;
export const OJOS = 3;
/** Téxeles que hay en una unidad del plano. */
export const TEXELES = 16;

const pared = (
  id: string,
  eje: Cara['eje'],
  en: number,
  desde: number,
  hasta: number,
  mira: Cara['mira'],
): Cara => ({ id, eje, en, desde, hasta, mira });

/** El hueco en el que está la puerta. */
export const PUERTA = { desde: 10, hasta: 13, en: 21 } as const;
/** El que se abre al mover una pared, y la rendija que alguien se ha dejado en la de fuera. */
export const PASO = { desde: 17, hasta: 19, en: 14 } as const;
export const RENDIJA = { desde: 3, hasta: 4, en: 0 } as const;

export interface Obra {
  /** Se ha abierto un paso entre el salón y el pasillo. */
  readonly conPaso?: boolean;
  /** Queda una rendija en la pared de fuera de la entrada. */
  readonly conRendija?: boolean;
}

/** Las caras del nivel que dan a algún sitio por el que se puede andar. */
export const carasDe = ({ conPaso = false, conRendija = false }: Obra = {}): readonly Cara[] => {
  const entreSalonYPasillo = (sala: string, mira: Cara['mira']): readonly Cara[] =>
    conPaso
      ? [
          pared(`${sala}-1`, 0, PASO.en, 8, PASO.desde, mira),
          pared(`${sala}-2`, 0, PASO.en, PASO.hasta, 21, mira),
        ]
      : [pared(sala, 0, PASO.en, 8, 21, mira)];
  const deLaEntrada = conRendija
    ? [
        pared('entrada-oeste-1', 0, RENDIJA.en, 0, RENDIJA.desde, 1),
        pared('entrada-oeste-2', 0, RENDIJA.en, RENDIJA.hasta, 8, 1),
      ]
    : [pared('entrada-oeste', 0, RENDIJA.en, 0, 8, 1)];
  return [
    pared('entrada-sur', 1, 0, 0, 7, 1),
    ...deLaEntrada,
    pared('entrada-este', 0, 7, 0, 8, -1),
    pared('entrada-norte-1', 1, 8, 0, 2, -1),
    pared('entrada-norte-2', 1, 8, 5, 7, -1),
    pared('almacen-sur', 1, 0, 7, 24, 1),
    pared('almacen-este', 0, 24, 0, 8, -1),
    pared('almacen-oeste', 0, 7, 0, 8, 1),
    pared('almacen-norte-1', 1, 8, 7, 17, -1),
    pared('almacen-norte-2', 1, 8, 20, 24, -1),
    pared('pasillo-sur-1', 1, 8, 14, 17, 1),
    pared('pasillo-sur-2', 1, 8, 20, 24, 1),
    pared('pasillo-este', 0, 24, 8, 21, -1),
    ...entreSalonYPasillo('pasillo-oeste', 1),
    pared('pasillo-norte-1', 1, 21, 14, 17, -1),
    pared('pasillo-norte-2', 1, 21, 20, 24, -1),
    pared('capilla-sur-1', 1, 21, 14, 17, 1),
    pared('capilla-sur-2', 1, 21, 20, 24, 1),
    pared('capilla-este', 0, 24, 21, 28, -1),
    pared('capilla-norte', 1, 28, 14, 24, -1),
    pared('capilla-oeste-1', 0, 14, 21, 23, 1),
    pared('capilla-oeste-2', 0, 14, 26, 28, 1),
    pared('fondo-sur-1', 1, 21, 0, PUERTA.desde, 1),
    pared('fondo-sur-2', 1, 21, PUERTA.hasta, 14, 1),
    pared('fondo-oeste', 0, 0, 21, 28, 1),
    pared('fondo-norte', 1, 28, 0, 14, -1),
    pared('fondo-este-1', 0, 14, 21, 23, -1),
    pared('fondo-este-2', 0, 14, 26, 28, -1),
    pared('salon-sur-1', 1, 8, 0, 2, 1),
    pared('salon-sur-2', 1, 8, 5, 14, 1),
    pared('salon-oeste', 0, 0, 8, 21, 1),
    ...entreSalonYPasillo('salon-este', -1),
    pared('salon-norte-1', 1, 21, 0, PUERTA.desde, -1),
    pared('salon-norte-2', 1, 21, PUERTA.hasta, 14, -1),
    pared('pilar-sur', 1, 15, 5, 7, -1),
    pared('pilar-norte', 1, 17, 5, 7, 1),
    pared('pilar-oeste', 0, 5, 15, 17, -1),
    pared('pilar-este', 0, 7, 15, 17, 1),
  ];
};

/* — El árbol ———————————————————————————————————————————————————————————————————— */

export type Marco = readonly [x0: number, y0: number, x1: number, y1: number];

export interface Hoja {
  readonly clase: 'hoja';
  /** Desde 1, en el orden en que las escribe el programa. La 0 es lo macizo. */
  readonly numero: number;
  readonly marco: Marco;
  /** Las caras que la tocan. */
  readonly caras: readonly string[];
}
export interface Macizo {
  readonly clase: 'macizo';
  readonly marco: Marco;
  /** Si es lo de fuera del nivel o el relleno de algo de dentro. */
  readonly fuera: boolean;
}
export interface Nodo {
  readonly clase: 'nodo';
  readonly eje: 0 | 1;
  readonly en: number;
  readonly marco: Marco;
  /** Las caras que están en su plano, a uno y otro lado. */
  readonly caras: readonly Cara[];
  /** Primero, el lado de los números mayores. */
  readonly hijos: readonly [Arbol, Arbol];
}
export type Arbol = Nodo | Hoja | Macizo;

/** Cómo es una cara respecto a un plano: a un lado, al otro, en él o cruzada. */
function lado(
  { eje, en, desde, hasta }: Cara,
  corte: 0 | 1,
  donde: number,
): 'mayor' | 'menor' | 'en' | 'cruza' {
  if (eje === corte) return en === donde ? 'en' : en > donde ? 'mayor' : 'menor';
  if (desde >= donde) return 'mayor';
  return hasta <= donde ? 'menor' : 'cruza';
}

const cuadrado = (x: number): number => x * x;

/** El plano que menos caras parte y, entre los que empatan, el que mejor reparte el sitio. */
function eligePlano(libres: readonly Cara[], todas: readonly Cara[]): readonly [0 | 1, number] | null {
  const alcance = (eje: 0 | 1): readonly [number, number] => {
    const suyos = todas.flatMap((cara) => (cara.eje === eje ? [cara.en] : [cara.desde, cara.hasta]));
    return [Math.min(...suyos), Math.max(...suyos)];
  };
  const alcances = [alcance(0), alcance(1)] as const;
  let mejor: {
    readonly plano: readonly [0 | 1, number];
    readonly parte: number;
    readonly reparto: number;
  } | null = null;
  for (const { eje, en } of libres) {
    const parte = libres.filter((cara) => lado(cara, eje, en) === 'cruza').length;
    const [suyo, otro] = [alcances[eje], alcances[eje === 0 ? 1 : 0]];
    const reparto = cuadrado(suyo[1] - en) + cuadrado(en - suyo[0]) + 2 * cuadrado(otro[1] - otro[0]);
    if (mejor === null || parte < mejor.parte || (parte === mejor.parte && reparto <= mejor.reparto))
      mejor = { plano: [eje, en], parte, reparto };
  }
  return mejor?.plano ?? null;
}

const recorta = (marco: Marco, eje: 0 | 1, en: number): readonly [mayor: Marco, menor: Marco] => {
  const [x0, y0, x1, y1] = marco;
  return eje === 0
    ? [
        [en, y0, x1, y1],
        [x0, y0, en, y1],
      ]
    : [
        [x0, en, x1, y1],
        [x0, y0, x1, en],
      ];
};

/** Las dos partes de una cara cruzada por un plano del otro eje. */
const partida = (cara: Cara, en: number): readonly [mayor: Cara, menor: Cara] => [
  { ...cara, id: `${cara.id}+`, desde: en },
  { ...cara, id: `${cara.id}-`, hasta: en },
];

/** Lo que asoma a cada lado de una cara que ya está en un nodo: sigue siendo la misma, entera. */
const asoma = (cara: Cara, en: number): readonly [mayor: Cara, menor: Cara] => [
  { ...cara, desde: en },
  { ...cara, hasta: en },
];

/** El mundo, con sitio de sobra alrededor: lo que queda fuera del nivel también es un trozo del árbol. */
const MUNDO: Marco = [-4, -4, 28, 32];

export function hacerArbol(caras: readonly Cara[]): Arbol {
  let numero = 0;
  const divide = (libres: readonly Cara[], enNodo: readonly Cara[], marco: Marco, macizo: boolean): Arbol => {
    const plano = eligePlano(libres, [...libres, ...enNodo]);
    if (plano === null) {
      if (macizo) return { clase: 'macizo', marco, fuera: !dentroDe(NIVEL, marco) };
      numero += 1;
      return {
        clase: 'hoja',
        numero,
        marco,
        caras: enNodo.filter((cara) => toca(cara, marco)).map(({ id }) => id),
      };
    }
    const [eje, en] = plano;
    const suyas = libres.filter((cara) => lado(cara, eje, en) === 'en');
    const reparte = (lista: readonly Cara[], cual: 'mayor' | 'menor', parte = partida): readonly Cara[] =>
      lista.flatMap((cara) => {
        const de = lado(cara, eje, en);
        if (de === 'cruza') return [parte(cara, en)[cual === 'mayor' ? 0 : 1]];
        return de === cual ? [cara] : [];
      });
    const [mayor, menor] = recorta(marco, eje, en);
    const [aMayor, aMenor] = [1, -1].map((mira) => suyas.filter((cara) => cara.mira === mira));
    const baja = (cual: 'mayor' | 'menor', trozo: Marco, dan: readonly Cara[] = []): Arbol => {
      const [suyasLibres, deNodo] = [reparte(libres, cual), [...reparte(enNodo, cual, asoma), ...dan]];
      // Si no queda nada por cortar, es macizo cuando ninguna cara da hacia aquí.
      return divide(suyasLibres, deNodo, trozo, suyasLibres.length === 0 && deNodo.length === 0);
    };
    return {
      clase: 'nodo',
      eje,
      en,
      marco,
      caras: suyas,
      hijos: [baja('mayor', mayor, aMayor), baja('menor', menor, aMenor)],
    };
  };
  return divide(caras, [], MUNDO, false);
}

const NIVEL: Marco = [0, 0, 24, 28];
const dentroDe = ([a, b, c, d]: Marco, [x0, y0, x1, y1]: Marco): boolean =>
  x0 >= a && y0 >= b && x1 <= c && y1 <= d;

/** Si una cara está en el borde de una hoja y da hacia ella. */
function toca({ eje, en, desde, hasta, mira }: Cara, [x0, y0, x1, y1]: Marco): boolean {
  const [[a0, a1], [b0, b1]] =
    eje === 0
      ? [
          [x0, x1],
          [y0, y1],
        ]
      : [
          [y0, y1],
          [x0, x1],
        ];
  return (mira === 1 ? en === a0 : en === a1) && Math.min(hasta, b1) > Math.max(desde, b0);
}

export const hojasDe = (arbol: Arbol): readonly Hoja[] =>
  arbol.clase === 'nodo' ? arbol.hijos.flatMap(hojasDe) : arbol.clase === 'hoja' ? [arbol] : [];
export const nodosDe = (arbol: Arbol): readonly Nodo[] =>
  arbol.clase === 'nodo' ? [arbol, ...arbol.hijos.flatMap(nodosDe)] : [];

/** Los nodos por los que se baja hasta un punto y la hoja en la que se acaba, que puede ser algo macizo. */
export function bajaHasta(
  arbol: Arbol,
  [x, y]: Punto,
): {
  readonly por: readonly { readonly nodo: Nodo; readonly mayor: boolean }[];
  readonly fin: Hoja | Macizo;
} {
  const por: { nodo: Nodo; mayor: boolean }[] = [];
  let ahora = arbol;
  while (ahora.clase === 'nodo') {
    const mayor = (ahora.eje === 0 ? x : y) > ahora.en;
    por.push({ nodo: ahora, mayor });
    ahora = ahora.hijos[mayor ? 0 : 1];
  }
  return { por, fin: ahora };
}

/* — A qué hojas se llega con la vista ———————————————————————————————————————————— */

/** El hueco por el que se pasa de una hoja a otra, con lo que queda a mano izquierda y a mano derecha al cruzarlo. */
export interface Paso {
  readonly de: number;
  readonly a: number;
  readonly izquierda: Punto;
  readonly derecha: Punto;
}

/** Lo que queda de un tramo al quitarle otros. */
const menos = (
  tramo: readonly [number, number],
  quita: readonly (readonly [number, number])[],
): readonly (readonly [number, number])[] =>
  quita.reduce<readonly (readonly [number, number])[]>(
    (quedan, [q0, q1]) =>
      quedan.flatMap(([a, b]): readonly (readonly [number, number])[] => [
        ...(Math.min(b, q0) > a ? [[a, Math.min(b, q0)] as const] : []),
        ...(b > Math.max(a, q1) ? [[Math.max(a, q1), b] as const] : []),
      ]),
    [tramo],
  );

export function pasosEntre(hojas: readonly Hoja[], caras: readonly Cara[]): readonly Paso[] {
  return hojas.flatMap((una) =>
    hojas.flatMap((otra): readonly Paso[] => {
      const [[ax0, ay0, ax1, ay1], [bx0, by0, bx1, by1]] = [una.marco, otra.marco];
      const pega = ([0, 1] as const).flatMap((eje) => {
        const [fin, principio, desde, hasta] =
          eje === 0
            ? ([ax1, bx0, Math.max(ay0, by0), Math.min(ay1, by1)] as const)
            : ([ay1, by0, Math.max(ax0, bx0), Math.min(ax1, bx1)] as const);
        return fin === principio && hasta > desde ? [{ eje, en: fin, desde, hasta }] : [];
      });
      return pega.flatMap(({ eje, en, desde, hasta }) => {
        const tapan = caras
          .filter((cara) => cara.eje === eje && cara.en === en)
          .map((cara) => [cara.desde, cara.hasta] as const);
        return menos([desde, hasta], tapan).flatMap(([a, b]): readonly Paso[] => {
          const [bajo, alto]: readonly [Punto, Punto] =
            eje === 0
              ? [
                  [en, a],
                  [en, b],
                ]
              : [
                  [a, en],
                  [b, en],
                ];
          // Al cruzar hacia los números mayores de x, a la izquierda queda lo alto. En y es al revés.
          const [izquierda, derecha] = eje === 0 ? [alto, bajo] : [bajo, alto];
          return [
            { de: una.numero, a: otra.numero, izquierda, derecha },
            { de: otra.numero, a: una.numero, izquierda: derecha, derecha: izquierda },
          ];
        });
      });
    }),
  );
}

/** A la izquierda de la recta que va de `p` a `q`, positivo. */
const giro = (p: Punto, q: Punto, r: Punto): number =>
  (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);

/** Lo que se estrecha cada hueco por los dos lados, para que pasar rozando una esquina no cuente como ver. */
const ROCE = 0.01;
function estrecha({ izquierda: [ix, iy], derecha: [dx, dy] }: Paso): readonly [Punto, Punto] {
  const largo = Math.hypot(dx - ix, dy - iy);
  const [ux, uy] = [((dx - ix) / largo) * ROCE, ((dy - iy) / largo) * ROCE];
  return [
    [ix + ux, iy + uy],
    [dx - ux, dy - uy],
  ];
}

const enMedio = ([[ix, iy], [dx, dy]]: readonly [Punto, Punto]): Punto => [(ix + dx) / 2, (iy + dy) / 2];

/**
 * Una recta que pasa por todos los huecos, en el orden en que se cruzan, o nada si no la hay. Se prueba la que va del medio
 * del primero al medio del último, y si no pasa, las que se apoyan en la esquina derecha de un hueco y en la izquierda de
 * otro que viene después. Si alguna recta pasa, al girarla hacia la izquierda todo lo posible se queda en una de esas, porque
 * en el árbol cada hueco tiene el siguiente entero delante.
 */
export function rectaPor(huecos: readonly Paso[]): readonly [Punto, Punto] | null {
  const lados = huecos.map(estrecha);
  const [izquierdas, derechas] = [lados.map(([izquierda]) => izquierda), lados.map(([, derecha]) => derecha)];
  // Cada hueco, con un lado a cada mano. El que se ve de canto no deja pasar nada.
  const pasa = (p: Punto, q: Punto): boolean =>
    lados.every(([izquierda, derecha]) => {
      const [a, b] = [giro(p, q, izquierda), giro(p, q, derecha)];
      return a >= -1e-9 && b <= 1e-9 && a - b > 1e-6;
    });
  const [primero, ultimo] = [lados[0], lados.at(-1)];
  if (primero === undefined || ultimo === undefined) return null;
  // Con un solo hueco siempre se pasa, de frente.
  if (huecos.length === 1) {
    const [[ix, iy], [dx, dy]] = primero;
    const [x, y] = enMedio(primero);
    return [
      [x, y],
      [x - (dy - iy), y + (dx - ix)],
    ];
  }
  const recta = [enMedio(primero), enMedio(ultimo)] as const;
  if (pasa(...recta)) return recta;
  for (const [i, derecha] of derechas.entries())
    for (const izquierda of izquierdas.slice(i + 1))
      if (pasa(derecha, izquierda)) return [derecha, izquierda];
  return null;
}

/** Por dónde se llega con la vista de una hoja a cada una de las que se ven: los huecos que hay que cruzar. */
export function seVenDesde(numero: number, pasos: readonly Paso[]): ReadonlyMap<number, readonly Paso[]> {
  const vistas = new Map<number, readonly Paso[]>([[numero, []]]);
  const sigue = (en: number, por: readonly Paso[], cruzadas: ReadonlySet<number>): void => {
    for (const paso of pasos) {
      if (paso.de !== en || cruzadas.has(paso.a)) continue;
      const camino = [...por, paso];
      if (rectaPor(camino) === null) continue;
      if (!vistas.has(paso.a)) vistas.set(paso.a, camino);
      sigue(paso.a, camino, new Set([...cruzadas, paso.a]));
    }
  };
  sigue(numero, [], new Set([numero]));
  return vistas;
}

/* — La luz ————————————————————————————————————————————————————————————————————— */

export interface Lampara {
  readonly en: Punto;
  readonly alto: number;
}
export const LAMPARAS: readonly Lampara[] = [
  { en: [2, 11], alto: 5 },
  { en: [12.5, 12], alto: 5 },
  { en: [8, 25], alto: 5 },
  { en: [20, 25], alto: 5 },
  { en: [19, 14], alto: 5 },
  { en: [3.5, 4], alto: 5 },
  { en: [15, 4], alto: 5 },
];

/** Si entre dos puntos del plano no se cruza ninguna cara. Las paredes llegan del suelo al techo. */
export function seVe(caras: readonly Cara[], [ax, ay]: Punto, [bx, by]: Punto): boolean {
  return caras.every(({ eje, en, desde, hasta }) => {
    const [a, b, c, d] = eje === 0 ? [ax, bx, ay, by] : [ay, by, ax, bx];
    if (a === b) return true;
    const t = (en - a) / (b - a);
    if (t <= 1e-6 || t >= 1 - 1e-6) return true;
    const cruce = c + (d - c) * t;
    return cruce <= desde || cruce >= hasta;
  });
}

/** Lo que vale una lámpara de fábrica, y lo que se queda de la suma. Con esto, la más cercana da menos de 255. */
const FUERZA = 300;
const SE_QUEDA = 0.5;
export const TOPE = 255;

export interface Medida {
  /** Unidades desde el principio de la pared y desde el suelo. */
  readonly s: number;
  readonly t: number;
  readonly en: Punto;
  /** Lo que llega de cada lámpara, o nada si algo la tapa. */
  readonly deCada: readonly number[];
  readonly valor: number;
}

/** Dónde cae el punto `s` de una cara. */
export const puntoDe = ({ eje, en, desde }: Cara, s: number): Punto =>
  eje === 0 ? [en, desde + s] : [desde + s, en];

/**
 * El mapa de luz de una cara, con una medida en cada unidad. La lámpara pierde uno por téxel de distancia, y si la luz
 * llega de lado cuenta hasta la mitad.
 */
export function medir(cara: Cara, caras: readonly Cara[], lamparas = LAMPARAS): readonly Medida[] {
  const largo = cara.hasta - cara.desde;
  return Array.from({ length: ALTO + 1 }, (_, t) => t).flatMap((t) =>
    Array.from({ length: largo + 1 }, (_, s): Medida => {
      // Las de los extremos se miden un poco hacia dentro, para no hacerlo desde el canto de otra pared.
      const en = puntoDe(cara, Math.min(largo - 0.05, Math.max(0.05, s)));
      const deCada = lamparas.map(({ en: lampara, alto }) => {
        const deFrente = (lampara[cara.eje] - cara.en) * cara.mira;
        if (deFrente <= 0 || !seVe(caras, lampara, en)) return 0;
        const lejos = Math.hypot(lampara[0] - en[0], lampara[1] - en[1], alto - t);
        return Math.max(0, (FUERZA - lejos * TEXELES) * (0.5 + (0.5 * deFrente) / lejos));
      });
      // Se guarda en un byte, y los decimales se pierden. Lo que falte por redondeo no cuenta.
      const valor = Math.floor(Math.min(TOPE, SE_QUEDA * deCada.reduce((suma, una) => suma + una, 0)) + 1e-9);
      return { s, t, en, deCada, valor };
    }),
  );
}
