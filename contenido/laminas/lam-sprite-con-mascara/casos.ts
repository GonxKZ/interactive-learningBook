/**
 * Una imagen de 30 × 18 y una nave de 16 × 16, con las cuentas del programa que pinta una en la otra.
 *
 * La imagen es una lista de 540 casillas, y se escribe en ella por su dirección, que es la fila por 30 más la columna. Lo
 * que se ve en cada caso sale de esas escrituras, así que la nave que se cuela por el otro lado o el trozo de ala que
 * reaparece no están dibujados aparte: son lo que hace el programa cuando se olvida algo. En cada casilla se apunta
 * también quién la escribió, para saber qué pieza del dibujo enseña.
 */

export interface Sitio {
  readonly columna: number;
  readonly fila: number;
}
export interface Casilla {
  readonly numero: number;
  readonly de: string;
}
export type Casillas = readonly Casilla[];

export const ANCHO = 30;
export const ALTO = 18;
export const LADO = 16;
export const TODOS = LADO * LADO;

/** Los números de la paleta que tienen nombre. */
export const NEGRO = 0;
export const LUNA = 7;
export const CIELO = 8;
export const HIERBA = 10;
export const AMARILLO = 14;
export const BLANCO = 15;

/** La nave. Cada letra es un número de color en hexadecimal, y el punto, un sitio en el que no hay nave. */
export const NAVE = [
  '.......FF.......',
  '.......FF.......',
  '......FFFF......',
  '......FEEF......',
  '......FEEF......',
  '.....FFEEFF.....',
  '.....FFFFFF.....',
  '....FFF22FFF....',
  '....FFF22FFF....',
  '...FFFF22FFFF...',
  '..2FFFF22FFFF2..',
  '.22FFFF22FFFF22.',
  '.22FFFFFFFFFF22.',
  '.....888888.....',
  '......E66E......',
  '.......EE.......',
] as const;

/** El píxel de la nave que se sigue, el de la esquina y el de la punta del ala, que es el que se sale. */
export const DE_LA_NAVE = { columna: 8, fila: 5 } as const satisfies Sitio;
export const ESQUINA = { columna: 0, fila: 0 } as const satisfies Sitio;
export const DEL_ALA = { columna: 12, fila: 9 } as const satisfies Sitio;
/** Los seis píxeles amarillos de arriba son el cristal de la cabina. */
const FILAS_DE_LA_CABINA: readonly number[] = [3, 4, 5];

export type Cabina = typeof AMARILLO | typeof NEGRO;
/** El número que guarda el sprite en un sitio. Donde no hay nave, un 0. */
export function numeroEn({ columna, fila }: Sitio, cabina: Cabina = AMARILLO): number {
  const cual = NAVE[fila]?.[columna] ?? '.';
  if (cual === '.') return NEGRO;
  return cual === 'E' && FILAS_DE_LA_CABINA.includes(fila) ? cabina : Number.parseInt(cual, LADO);
}
export const esDeLaNave = ({ columna, fila }: Sitio): boolean => (NAVE[fila]?.[columna] ?? '.') !== '.';

/** Los píxeles seguidos de un mismo color, fila a fila. Los que se siguen de cerca van sueltos. */
export interface Tramo {
  readonly fila: number;
  readonly desde: number;
  readonly cuantos: number;
}
const SUELTOS: readonly Sitio[] = [DE_LA_NAVE, ESQUINA, DEL_ALA];
export const TRAMOS: readonly Tramo[] = NAVE.flatMap((renglon, fila) => {
  const tramos: Tramo[] = [];
  Array.from(renglon).forEach((cual, columna) => {
    const ultimo = tramos.at(-1);
    const suelto = SUELTOS.some(
      (uno) => uno.fila === fila && (uno.columna === columna || uno.columna === columna - 1),
    );
    if (ultimo !== undefined && renglon[ultimo.desde] === cual && !suelto)
      tramos[tramos.length - 1] = { ...ultimo, cuantos: ultimo.cuantos + 1 };
    else tramos.push({ fila, desde: columna, cuantos: 1 });
  });
  return tramos;
});
export const nombreDe = ({ fila, desde }: Omit<Tramo, 'cuantos'>): string =>
  `${String(fila)}-${String(desde)}`;
const tramoDe = ({ columna, fila }: Sitio): string => {
  const suyo = TRAMOS.find(
    (uno) => uno.fila === fila && columna >= uno.desde && columna < uno.desde + uno.cuantos,
  );
  return suyo === undefined ? '' : nombreDe(suyo);
};

// — El paisaje ————————————————————————————————————————————————————————————————————————————————————————————————

/**
 * Lo que hay delante del cielo: la luna, unas estrellas y dos lomas. La primera estrella está en la esquina de la nave. La
 * loma de la derecha va en varios trozos, para que ninguna nave parta uno por la mitad.
 */
export const PAISAJE: readonly (Tramo & { readonly numero: number })[] = [
  ...[
    [6, 1],
    [2, 1],
    [4, 5],
    [1, 9],
    [8, 3],
    [15, 1],
    [25, 1],
    [25, 9],
    [23, 12],
  ].map(([desde = 0, fila = 0]) => ({ fila, desde, cuantos: 1, numero: BLANCO })),
  ...[
    [20, 2],
    [19, 4],
    [18, 6],
    [18, 6],
    [19, 4],
    [20, 2],
  ].map(([desde = 0, cuantos = 0], fila) => ({ fila: fila + 2, desde, cuantos, numero: LUNA })),
  { fila: 14, desde: 2, cuantos: 4, numero: HIERBA },
  { fila: 15, desde: 1, cuantos: 7, numero: HIERBA },
  { fila: 16, desde: 0, cuantos: 9, numero: HIERBA },
  { fila: 17, desde: 0, cuantos: 11, numero: HIERBA },
  { fila: 15, desde: 22, cuantos: 5, numero: HIERBA },
  { fila: 16, desde: 20, cuantos: 2, numero: HIERBA },
  { fila: 16, desde: 22, cuantos: 6, numero: HIERBA },
  { fila: 16, desde: 28, cuantos: 2, numero: HIERBA },
  { fila: 17, desde: 18, cuantos: 4, numero: HIERBA },
  { fila: 17, desde: 22, cuantos: 8, numero: HIERBA },
];
export const direccionDe = ({ columna, fila }: Sitio, porFila = ANCHO): number => fila * porFila + columna;
/** La columna y la fila en las que está una dirección. */
export const sitioDe = (direccion: number): Sitio => ({
  columna: direccion % ANCHO,
  fila: Math.floor(direccion / ANCHO),
});

/** La imagen antes de pintar nada en ella. */
export const FONDO: Casillas = Array.from({ length: ANCHO * ALTO }, (_, direccion): Casilla => {
  const { columna, fila } = sitioDe(direccion);
  const cual = PAISAJE.findIndex(
    (uno) => uno.fila === fila && columna >= uno.desde && columna < uno.desde + uno.cuantos,
  );
  return { numero: PAISAJE[cual]?.numero ?? CIELO, de: cual === -1 ? 'cielo' : `paisaje-${String(cual)}` };
});

// — Lo que hace el programa ———————————————————————————————————————————————————————————————————————————————————

/** Con qué se decide si un píxel se pinta. Con `reservado`, el 0 quiere decir que ahí no hay nada. */
export type Regla = 'mascara' | 'todo' | 'reservado' | 'tramos';
/** Si un píxel del rectángulo se pinta. */
export function sePinta(sitio: Sitio, regla: Regla, cabina: Cabina = AMARILLO): boolean {
  if (regla === 'todo') return true;
  return regla === 'reservado' ? numeroEn(sitio, cabina) !== NEGRO : esDeLaNave(sitio);
}

interface Pintura {
  readonly en: Sitio;
  /** Qué nave es, la primera o la segunda. */
  readonly quien?: 'a' | 'b';
  readonly regla?: Regla;
  readonly cabina?: Cabina;
  /** Cuántos píxeles del rectángulo se han mirado ya, fila a fila. */
  readonly mirados?: number;
  /** Si se calcula antes qué parte cae dentro. Sin eso, lo que se sale por la derecha sigue en la fila de abajo. */
  readonly recortar?: boolean;
  /** Cuántas casillas cree el programa que hay en cada fila. */
  readonly porFila?: number;
}
export function pintar(
  imagen: Casillas,
  {
    en,
    quien = 'a',
    regla = 'mascara',
    cabina = AMARILLO,
    mirados = TODOS,
    recortar = true,
    porFila = ANCHO,
  }: Pintura,
): Casillas {
  const nueva = [...imagen];
  for (let i = 0; i < mirados; i++) {
    const sitio = { columna: i % LADO, fila: Math.floor(i / LADO) };
    const cae = { columna: en.columna + sitio.columna, fila: en.fila + sitio.fila };
    const dentro = cae.columna < ANCHO && cae.fila < ALTO;
    if ((recortar && !dentro) || !sePinta(sitio, regla, cabina)) continue;
    // Lo que da la vuelta se enseña con las piezas de la segunda nave.
    const suya = cae.columna + cae.fila * (porFila - ANCHO) < ANCHO ? quien : 'b';
    nueva[direccionDe(cae, porFila)] = {
      numero: numeroEn(sitio, cabina),
      de: `${suya}-${esDeLaNave(sitio) ? tramoDe(sitio) : 'negro'}`,
    };
  }
  return nueva;
}

/** El trozo de imagen que va a tapar la nave, copiado aparte. */
export const guardar = (imagen: Casillas, { columna, fila }: Sitio): Casillas =>
  Array.from(
    { length: TODOS },
    (_, i): Casilla =>
      imagen[direccionDe({ columna: columna + (i % LADO), fila: fila + Math.floor(i / LADO) })] ?? {
        numero: NEGRO,
        de: 'vacio',
      },
  );
export function reponer(imagen: Casillas, guardado: Casillas, { columna, fila }: Sitio): Casillas {
  const nueva = [...imagen];
  guardado.forEach((casilla, i) => {
    nueva[direccionDe({ columna: columna + (i % LADO), fila: fila + Math.floor(i / LADO) })] = casilla;
  });
  return nueva;
}

/** Lo que se ve de cada trozo: en qué fila está, dónde empieza y cuántas casillas seguidas le quedan. */
export function trozosDe(casillas: Casillas, ancho: number): ReadonlyMap<string, Tramo> {
  const trozos = new Map<string, Tramo>();
  casillas.forEach(({ de }, i) => {
    const antes = trozos.get(de);
    trozos.set(
      de,
      antes === undefined
        ? { fila: Math.floor(i / ancho), desde: i % ancho, cuantos: 1 }
        : { ...antes, cuantos: antes.cuantos + 1 },
    );
  });
  return trozos;
}

/** Un punto visto desde arriba, contado en casillas. */
export type Punto = readonly [x: number, z: number];
/**
 * El borde de un grupo de casillas, con lo lleno a la derecha de quien lo recorre. Los de fuera giran como el reloj, y el de
 * un hueco que quede dentro, al revés.
 */
export function bordesDe(
  casillas: Casillas,
  ancho: number,
  llena: (de: string) => boolean,
): readonly (readonly Punto[])[] {
  const esta = (x: number, z: number): boolean => {
    const casilla = x < 0 || z < 0 || x >= ancho ? undefined : casillas[z * ancho + x];
    return casilla !== undefined && llena(casilla.de);
  };
  const lados = new Map<string, Punto[]>();
  const lado = ([x, z]: Punto, hasta: Punto): void => {
    const clave = `${String(x)} ${String(z)}`;
    lados.set(clave, [...(lados.get(clave) ?? []), hasta]);
  };
  casillas.forEach((_, i) => {
    const [x, z] = [i % ancho, Math.floor(i / ancho)];
    if (!esta(x, z)) return;
    if (!esta(x, z - 1)) lado([x, z], [x + 1, z]);
    if (!esta(x + 1, z)) lado([x + 1, z], [x + 1, z + 1]);
    if (!esta(x, z + 1)) lado([x + 1, z + 1], [x, z + 1]);
    if (!esta(x - 1, z)) lado([x, z + 1], [x, z]);
  });
  const bordes: Punto[][] = [];
  for (const clave of lados.keys()) {
    while ((lados.get(clave) ?? []).length > 0) {
      const [x = 0, z = 0] = clave.split(' ').map(Number);
      const borde: Punto[] = [];
      let [aqui, hacia]: [Punto, Punto] = [
        [x, z],
        [0, 0],
      ];
      for (;;) {
        const salidas: readonly Punto[] = lados.get(`${String(aqui[0])} ${String(aqui[1])}`) ?? [];
        // Donde dos casillas se tocan por la esquina se gira a la derecha, que es seguir con la misma.
        const sigue =
          salidas.find(([sx, sz]) => sx === aqui[0] - hacia[1] && sz === aqui[1] + hacia[0]) ?? salidas[0];
        if (sigue === undefined) break;
        lados.set(
          `${String(aqui[0])} ${String(aqui[1])}`,
          salidas.filter((otra) => otra !== sigue),
        );
        borde.push(aqui);
        hacia = [sigue[0] - aqui[0], sigue[1] - aqui[1]];
        aqui = sigue;
      }
      // Sobran los puntos en los que el borde no gira.
      bordes.push(
        borde.filter((punto, i) => {
          const [antes, luego] = [borde.at(i - 1) ?? punto, borde[(i + 1) % borde.length] ?? punto];
          return (
            !(antes[0] === punto[0] && punto[0] === luego[0]) &&
            !(antes[1] === punto[1] && punto[1] === luego[1])
          );
        }),
      );
    }
  }
  return bordes;
}
/** Si un borde rodea lo lleno o es el de un hueco. */
export const esDeFuera = (borde: readonly Punto[]): boolean =>
  borde.reduce((suma, [x, z], i) => {
    const [bx, bz] = borde[(i + 1) % borde.length] ?? [x, z];
    return suma + x * bz - bx * z;
  }, 0) > 0;

// — Los pasos —————————————————————————————————————————————————————————————————————————————————————————————————

export type Pieza =
  | 'sprite'
  | 'opaco'
  | 'hueco'
  | 'mascara'
  | 'uno'
  | 'cero'
  | 'posicion'
  | 'direccion'
  | 'resultado'
  | 'pintado'
  | 'respetado'
  | 'fondo'
  | 'guardado'
  | 'tramos'
  | 'paleta';

export interface Estado {
  readonly imagen: Casillas;
  /** Lo que se ha copiado aparte, o nada. */
  readonly guardado: Casillas | null;
  /** Dónde está la esquina de arriba a la izquierda de la nave. */
  readonly en: Sitio;
  readonly regla: Regla;
  readonly cabina: Cabina;
  /** El píxel de la nave del que hablan los números de delante. */
  readonly sigue: Sitio;
  /** El píxel del que se está haciendo la cuenta, con la columna y la fila de la imagen. */
  readonly cuenta: Sitio;
  /** Por cuánto se multiplica la fila en esa cuenta. */
  readonly porFila: number;
  /** La casilla de la imagen que se señala, si se señala alguna. */
  readonly senala: Sitio | null;
  /** Cuántos tramos de la lista se han copiado. */
  readonly tramos: number;
  /** De qué color es la casilla 8 de la paleta. */
  readonly ocho: 'noche' | 'ocaso';
  /** La casilla de la paleta que se está mirando. */
  readonly casilla: number | null;
  /** La nave que se ha pintado la última, que es la que queda por encima. */
  readonly delante: 'a' | 'b';
  /** Lo que se levanta de su sitio para que se vea. */
  readonly alza: readonly Pieza[];
  readonly luces: readonly Pieza[];
}

export const AQUI: Sitio = { columna: 6, fila: 1 };
/** Un poco más a la derecha, cruzándose con la otra nave y saliéndose por el borde. */
export const AL_LADO: Sitio = { columna: 9, fila: 1 };
export const CRUZADA: Sitio = { columna: 14, fila: 2 };
export const EN_EL_BORDE: Sitio = { columna: 20, fila: 1 };
export const caeEn = (en: Sitio, { columna, fila }: Sitio): Sitio => ({
  columna: en.columna + columna,
  fila: en.fila + fila,
});

const HASTA_EL_QUE_SE_SIGUE = DE_LA_NAVE.fila * LADO + DE_LA_NAVE.columna;
const PINTADA = pintar(FONDO, { en: AQUI });

export const REPOSO: Estado = {
  imagen: PINTADA,
  guardado: guardar(FONDO, AQUI),
  en: AQUI,
  regla: 'mascara',
  cabina: AMARILLO,
  sigue: DE_LA_NAVE,
  cuenta: caeEn(AQUI, DE_LA_NAVE),
  porFila: ANCHO,
  senala: null,
  tramos: 0,
  ocho: 'noche',
  casilla: null,
  delante: 'b',
  alza: [],
  luces: [],
};
const estado = (que: Partial<Estado>): Estado => ({ ...REPOSO, ...que });

const A_MEDIAS = {
  imagen: pintar(FONDO, { en: AQUI, mirados: HASTA_EL_QUE_SE_SIGUE }),
  cuenta: caeEn(AQUI, { ...DE_LA_NAVE, columna: DE_LA_NAVE.columna - 1 }),
} as const satisfies Partial<Estado>;
const SIN_NAVE = { imagen: FONDO } as const satisfies Partial<Estado>;

/** Las dos naves, y lo que se guardó antes de pintar la segunda, que lleva un trozo de la primera. */
const LAS_DOS = pintar(PINTADA, { en: CRUZADA, quien: 'b' });
const LO_DE_LA_SEGUNDA = guardar(PINTADA, CRUZADA);
const LO_DE_LA_PRIMERA = guardar(FONDO, AQUI);
/** El mismo sitio, mirando la esquina de la segunda nave. */
const DOS = { en: CRUZADA, cuenta: caeEn(CRUZADA, DE_LA_NAVE), guardado: LO_DE_LA_SEGUNDA } as const;

const EL_ALA = { en: EN_EL_BORDE, sigue: DEL_ALA, guardado: null } as const satisfies Partial<Estado>;
const CON_LA_CABINA_NEGRA = { cabina: NEGRO } as const satisfies Partial<Estado>;

/** Con una casilla de más por fila. */
const DE_MAS = ANCHO + 1;
const conUnaDeMas = (mirados: number): Partial<Estado> => ({
  imagen: pintar(FONDO, { en: AQUI, mirados, porFila: DE_MAS }),
  porFila: DE_MAS,
});

export const CASOS: Readonly<Record<string, readonly Estado[]>> = {
  'uno-que-se-pinta': [
    estado({ ...A_MEDIAS, alza: ['opaco'], luces: ['opaco'] }),
    estado({ ...A_MEDIAS, alza: ['opaco', 'uno'], luces: ['uno'] }),
    estado({ ...A_MEDIAS, senala: REPOSO.cuenta, alza: ['opaco', 'uno'], luces: ['posicion'] }),
    estado({ ...A_MEDIAS, cuenta: REPOSO.cuenta, senala: REPOSO.cuenta, luces: ['direccion'] }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, mirados: HASTA_EL_QUE_SE_SIGUE + 1 }),
      alza: ['pintado'],
      luces: ['pintado'],
    }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, mirados: HASTA_EL_QUE_SE_SIGUE + 1 }),
      alza: ['pintado'],
      casilla: AMARILLO,
      luces: ['paleta'],
    }),
  ],
  'uno-que-se-salta': [
    estado({ ...SIN_NAVE, cuenta: AQUI, alza: ['hueco'], luces: ['hueco'] }),
    estado({ ...SIN_NAVE, cuenta: AQUI, alza: ['hueco', 'cero'], luces: ['cero'] }),
    estado({
      ...SIN_NAVE,
      cuenta: caeEn(AQUI, { columna: 1, fila: 0 }),
      alza: ['respetado'],
      luces: ['respetado'],
    }),
  ],
  'sin-mascara': [
    estado({ ...SIN_NAVE, luces: ['sprite'] }),
    estado({ ...SIN_NAVE, regla: 'todo', luces: ['mascara'] }),
    estado({ imagen: pintar(FONDO, { en: AQUI, regla: 'todo' }), regla: 'todo', luces: ['resultado'] }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, regla: 'todo' }),
      regla: 'todo',
      alza: ['respetado'],
      luces: ['respetado'],
    }),
    estado({ luces: ['mascara'] }),
  ],
  'cabina-negra': [
    estado({ ...SIN_NAVE, ...CON_LA_CABINA_NEGRA, alza: ['opaco'], luces: ['opaco', 'hueco'] }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, cabina: NEGRO }),
      ...CON_LA_CABINA_NEGRA,
      alza: ['uno', 'cero'],
      luces: ['uno', 'cero'],
    }),
    estado({ ...SIN_NAVE, ...CON_LA_CABINA_NEGRA, regla: 'reservado', luces: ['mascara'] }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, cabina: NEGRO, regla: 'reservado' }),
      ...CON_LA_CABINA_NEGRA,
      regla: 'reservado',
      luces: ['pintado'],
    }),
  ],
  rastro: [
    estado({ guardado: null, luces: ['guardado'] }),
    estado({ guardado: null, en: AL_LADO, cuenta: caeEn(AL_LADO, DE_LA_NAVE), luces: ['posicion'] }),
    estado({
      imagen: pintar(PINTADA, { en: AL_LADO, quien: 'b' }),
      guardado: null,
      en: AL_LADO,
      cuenta: caeEn(AL_LADO, DE_LA_NAVE),
      luces: ['resultado'],
    }),
  ],
  'guardar-y-reponer': [
    estado({ ...SIN_NAVE, luces: ['guardado'] }),
    estado({ luces: ['pintado'] }),
    estado({ ...SIN_NAVE, luces: ['fondo'] }),
    estado({
      ...SIN_NAVE,
      en: AL_LADO,
      cuenta: caeEn(AL_LADO, DE_LA_NAVE),
      guardado: guardar(FONDO, AL_LADO),
      luces: ['posicion', 'guardado'],
    }),
    estado({
      imagen: pintar(FONDO, { en: AL_LADO, quien: 'b' }),
      en: AL_LADO,
      cuenta: caeEn(AL_LADO, DE_LA_NAVE),
      guardado: guardar(FONDO, AL_LADO),
      luces: ['resultado'],
    }),
  ],
  'dos-naves': [
    estado({
      en: CRUZADA,
      cuenta: caeEn(CRUZADA, DE_LA_NAVE),
      guardado: LO_DE_LA_SEGUNDA,
      luces: ['posicion'],
    }),
    estado({ ...DOS, imagen: LAS_DOS, luces: ['pintado'] }),
    estado({ ...DOS, imagen: LAS_DOS, alza: ['hueco', 'cero', 'respetado'], luces: ['respetado'] }),
    estado({
      imagen: pintar(pintar(FONDO, { en: CRUZADA, quien: 'b' }), { en: AQUI }),
      guardado: guardar(pintar(FONDO, { en: CRUZADA, quien: 'b' }), AQUI),
      delante: 'a',
      luces: ['resultado'],
    }),
  ],
  'en-mal-orden': [
    estado({ ...DOS, imagen: LAS_DOS, luces: ['guardado'] }),
    estado({
      ...DOS,
      imagen: reponer(LAS_DOS, LO_DE_LA_PRIMERA, AQUI),
      luces: ['fondo'],
    }),
    estado({
      ...DOS,
      imagen: reponer(reponer(LAS_DOS, LO_DE_LA_PRIMERA, AQUI), LO_DE_LA_SEGUNDA, CRUZADA),
      luces: ['resultado'],
    }),
    estado({ ...DOS, imagen: reponer(LAS_DOS, LO_DE_LA_SEGUNDA, CRUZADA), luces: ['guardado'] }),
    estado({
      imagen: reponer(reponer(LAS_DOS, LO_DE_LA_SEGUNDA, CRUZADA), LO_DE_LA_PRIMERA, AQUI),
      luces: ['fondo'],
    }),
  ],
  'por-la-derecha': [
    estado({
      ...SIN_NAVE,
      ...EL_ALA,
      cuenta: caeEn(EN_EL_BORDE, { ...DEL_ALA, columna: DEL_ALA.columna - 3 }),
      luces: ['posicion'],
    }),
    estado({
      ...SIN_NAVE,
      ...EL_ALA,
      cuenta: caeEn(EN_EL_BORDE, DEL_ALA),
      senala: sitioDe(direccionDe(caeEn(EN_EL_BORDE, DEL_ALA))),
      luces: ['direccion'],
    }),
    estado({
      ...EL_ALA,
      imagen: pintar(FONDO, { en: EN_EL_BORDE, recortar: false }),
      cuenta: caeEn(EN_EL_BORDE, DEL_ALA),
      luces: ['resultado'],
    }),
    estado({
      ...EL_ALA,
      imagen: pintar(FONDO, { en: EN_EL_BORDE }),
      cuenta: caeEn(EN_EL_BORDE, { ...DEL_ALA, columna: ANCHO - 1 - EN_EL_BORDE.columna }),
      luces: ['posicion'],
    }),
  ],
  'otro-ancho': [
    estado({ ...conUnaDeMas(0), senala: sitioDe(direccionDe(REPOSO.cuenta, DE_MAS)), luces: ['direccion'] }),
    estado({ ...conUnaDeMas((DE_LA_NAVE.fila + 1) * LADO), luces: ['pintado'] }),
    estado({ ...conUnaDeMas(TODOS), luces: ['resultado'] }),
    estado({ luces: ['pintado'] }),
  ],
  'sin-preguntar': [
    estado({ ...SIN_NAVE, regla: 'tramos', luces: ['mascara'] }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, mirados: LADO }),
      regla: 'tramos',
      tramos: 1,
      cuenta: caeEn(AQUI, { columna: 7, fila: 0 }),
      luces: ['tramos'],
    }),
    estado({
      imagen: pintar(FONDO, { en: AQUI, mirados: 10 * LADO }),
      regla: 'tramos',
      tramos: 10,
      cuenta: caeEn(AQUI, { columna: 3, fila: 9 }),
      luces: ['tramos'],
    }),
    estado({
      regla: 'tramos',
      tramos: LADO,
      cuenta: caeEn(AQUI, { columna: 7, fila: 15 }),
      luces: ['resultado'],
    }),
  ],
  'otro-ocho': [
    estado({ casilla: CIELO, luces: ['paleta'] }),
    estado({ casilla: CIELO, ocho: 'ocaso', luces: ['fondo'] }),
    estado({ casilla: CIELO, ocho: 'ocaso', alza: ['sprite', 'pintado'], luces: ['sprite'] }),
  ],
};
