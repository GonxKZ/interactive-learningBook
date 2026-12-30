/**
 * Lo que hay en cada paso. El nivel, la imagen y la caché los calculan `nivel.ts` e `imagen.ts`, y aquí se encadenan: cada
 * estado sale del anterior, con las marcas que quedaron puestas y con lo que había en la caché, igual que en el juego.
 *
 * Aquí no se dibuja nada.
 */
import {
  ESTALLA,
  PANTALLA,
  VACIA,
  alCabo,
  cercaEn,
  conExplosion,
  ejesDe,
  hacerImagen,
  leLlega,
  ocupa,
  pasar,
} from './imagen.ts';
import type { Cache, Explosion, Imagen, Movil, Ojo, Poligono, Superficie } from './imagen.ts';
import {
  LAMPARAS,
  PUERTA,
  bajaHasta,
  carasDe,
  hacerArbol,
  hojasDe,
  medir,
  pasosEntre,
  rectaPor,
  seVenDesde,
} from './nivel.ts';
import type { Arbol, Cara, Hoja, Lampara, Medida, Nodo, Obra, Paso, Punto } from './nivel.ts';

export type Pieza =
  | 'nivel'
  | 'arbol'
  | 'listas'
  | 'lamparas'
  | 'luz'
  | 'ojo'
  | 'marcas'
  | 'piramide'
  | 'aristas'
  | 'tramos'
  | 'cache'
  | 'imagen'
  | 'profundidad'
  | 'monstruo'
  | 'puerta';

/* — El nivel, ya hecho ———————————————————————————————————————————————————————————————————————————— */

export interface Construido {
  readonly obra: Obra;
  readonly caras: readonly Cara[];
  readonly arbol: Arbol;
  readonly hojas: readonly Hoja[];
  /** De cada hoja, las que se pueden ver desde ella y los huecos por los que se llega con la vista. */
  readonly listas: ReadonlyMap<number, ReadonlyMap<number, readonly Paso[]>>;
}
function construir(obra: Obra = {}): Construido {
  const caras = carasDe(obra);
  // La rendija da al exterior y no cambia ningún corte.
  const arbol = hacerArbol(carasDe({ conPaso: obra.conPaso ?? false }));
  const hojas = hojasDe(arbol);
  const pasos = pasosEntre(hojas, caras);
  return {
    obra,
    caras,
    arbol,
    hojas,
    listas: new Map(hojas.map(({ numero }) => [numero, seVenDesde(numero, pasos)])),
  };
}
export const NIVEL = construir();
export const CON_PASO = construir({ conPaso: true });
export const CON_RENDIJA = construir({ conRendija: true });

const conAlgo = (rama: Arbol): boolean =>
  hojasDe(rama).length > 0 || (rama.clase === 'macizo' && !rama.fuera);
/** El árbol sin los cortes que solo separan lo de fuera del nivel. */
export function podado(rama: Arbol): Arbol {
  if (rama.clase !== 'nodo') return rama;
  const [mayor, menor] = [podado(rama.hijos[0]), podado(rama.hijos[1])];
  if (!conAlgo(mayor)) return menor;
  if (!conAlgo(menor)) return mayor;
  return { ...rama, hijos: [mayor, menor] };
}
/** Los cortes que separan unas hojas de otras, por niveles y de arriba abajo. */
export function cortesDe(arbol: Arbol): readonly Nodo[] {
  const cortes: Nodo[] = [];
  let nivel: readonly Arbol[] = [podado(arbol)];
  while (nivel.length > 0) {
    const nodos = nivel.flatMap((rama) => (rama.clase === 'nodo' ? [rama] : []));
    cortes.push(...nodos);
    nivel = nodos.flatMap(({ hijos }) => hijos);
  }
  return cortes;
}

/** La pared de la que se enseña el mapa de luz. */
export const LA_DEL_FONDO = 'salon-norte-1';
/** El mapa de luz de una pared, con las lámparas que se digan. */
export function luzDe(
  { caras }: Construido,
  id: string,
  lamparas: readonly Lampara[] = LAMPARAS,
): readonly Medida[] {
  const suya = caras.find((cara) => cara.id === id);
  if (suya === undefined) throw new RangeError(`No hay ninguna pared que se llame «${id}»`);
  return medir(suya, caras, lamparas);
}

/* — Un estado ————————————————————————————————————————————————————————————————————————————————————— */

/** Hasta dónde se ha llegado en la imagen de ahora. */
const FASES = [
  'nada',
  'hoja',
  'marcas',
  'recorrido',
  'aristas',
  'tramos',
  'cache',
  'imagen',
  'profundidad',
  'monstruo',
] as const;
export type Fase = (typeof FASES)[number];

/** Una vuelta es un cambio de hoja. Una hoja está marcada si lleva el número de la vuelta de ahora. */
export interface Marcas {
  readonly vuelta: number;
  readonly hoja: number;
  readonly de: ReadonlyMap<number, number>;
}
export const estaMarcada = ({ vuelta, de }: Marcas, hoja: number): boolean => de.get(hoja) === vuelta;

/** Cómo se reparte la textura dentro de un tramo. */
export type Reparto = 'uno a uno' | 'a pasos iguales' | 'cada 16';

/** Una raya sobre el plano, con lo que se encuentra por el camino. */
export interface Raya {
  readonly puntos: readonly Punto[];
  readonly golpes: readonly Punto[];
}
/** Quién la traza: una mirada que cruza huecos, la luz de una lámpara, el ojo por una columna o lo que se cuela de fuera. */
export type Trazos = Readonly<Partial<Record<'vista' | 'luz' | 'mirada' | 'fuga', readonly Raya[]>>>;

/** Los agujeros de cada fila de la tabla. */
export type Filas = ReadonlyMap<number, readonly number[]>;

export interface Estado {
  readonly nivel: Construido;
  /** Cuántos de los nueve cortes están hechos, y desde cuál se acaban de hacer. */
  readonly cortes: number;
  readonly recientes: number;
  readonly filas: Filas;
  /** Las medidas de la pared del fondo, o nada si no se han hecho. */
  readonly medidas: readonly number[] | null;
  /** Si hay alguien jugando. Mientras no, el nivel se está construyendo. */
  readonly enJuego: boolean;
  readonly ojo: Ojo;
  readonly marcas: Marcas;
  readonly puertaCerrada: boolean;
  /** Cuántos polígonos caben en la lista de aristas. */
  readonly sitio: number;
  readonly monstruo: Punto;
  readonly explosion: Explosion | null;
  readonly imagen: Imagen;
  readonly fase: Fase;
  readonly cache: Cache;
  /** Las superficies que ha habido que hacer en esta imagen. */
  readonly hechas: readonly Superficie[];
  readonly reparto: Reparto;
  /** Hasta qué columna se ha barrido la línea de los ojos. */
  readonly barrido: number;
  readonly trazos: Trazos;
  /** Los dos renglones de debajo del plano, y con qué pieza sale el cartel cuando el libro se acerca a ella. */
  readonly cuenta: readonly [string, string];
  readonly cartel: Pieza;
  readonly luces: readonly string[];
}
export const haLlegado = ({ enJuego, fase }: Pick<Estado, 'enJuego' | 'fase'>, a: Fase): boolean =>
  enJuego && FASES.indexOf(fase) >= FASES.indexOf(a);

/** El suelo y el techo, que son dos polígonos más y no se levantan en el plano. */
const SUELO_Y_TECHO = 2;

/** Las paredes que siguen en juego en la fase en la que se está. */
export function siguen(estado: Omit<Estado, 'cuenta'>): ReadonlySet<string> {
  const { nivel, marcas, imagen } = estado;
  if (!haLlegado(estado, 'marcas')) return new Set(nivel.caras.map(({ id }) => id));
  if (!haLlegado(estado, 'recorrido'))
    return new Set(
      nivel.hojas.filter(({ numero }) => estaMarcada(marcas, numero)).flatMap(({ caras }) => caras),
    );
  const paredes = (de: readonly { readonly id: string; readonly cara: Cara | null }[]): ReadonlySet<string> =>
    new Set(de.flatMap(({ id, cara }) => (cara === null ? [] : [id])));
  if (!haLlegado(estado, 'aristas')) return paredes(imagen.recorrido.lista);
  if (!haLlegado(estado, 'tramos')) return paredes(imagen.poligonos);
  return new Set(imagen.superficies.map(({ id }) => id));
}

/** Los polígonos que hay, contando el suelo, el techo y la puerta si está cerrada. */
const cuantosHay = ({ nivel, puertaCerrada }: Pick<Estado, 'nivel' | 'puertaCerrada'>): number =>
  nivel.caras.length + SUELO_Y_TECHO + Number(puertaCerrada);

const QUE_SE_CUENTA: Readonly<Partial<Record<Fase, string>>> = {
  marcas: 'En las hojas marcadas',
  recorrido: 'De cara y sin descartar',
  aristas: 'En la pantalla',
};
/** Lo que se lee debajo del plano mientras se hace una imagen. */
function cuentaDe(estado: Omit<Estado, 'cuenta'>): Estado['cuenta'] {
  const { imagen, fase } = estado;
  const todos = String(cuantosHay(estado));
  if (!haLlegado(estado, 'marcas')) return ['En todo el nivel hay', `${todos} polígonos`];
  const quedan = haLlegado(estado, 'tramos')
    ? new Set(imagen.tramos.map(({ de }) => de)).size
    : siguen(estado).size + SUELO_Y_TECHO;
  return [QUE_SE_CUENTA[fase] ?? 'Con algo a la vista', `${String(quedan)} de ${todos} polígonos`];
}

/** Con cinco cifras o más, los miles aparte. */
export const enMiles = (n: number): string =>
  n < 10_000 ? String(n) : String(n).replaceAll(/\B(?=(\d{3})+$)/gu, '\u202F');

/* — De una imagen a la siguiente ———————————————————————————————————————————————————————————————————— */

const hojaDe = ({ arbol }: Construido, en: Punto): number => {
  const { fin } = bajaHasta(arbol, en);
  return fin.clase === 'hoja' ? fin.numero : 0;
};

/** Al cambiar de hoja sube el número y se escribe en las de la lista. Las marcas viejas no se borran. */
function marcar(antes: Marcas, hoja: number, lista: readonly number[]): Marcas {
  if (hoja === antes.hoja) return antes;
  const vuelta = antes.vuelta + 1;
  return { vuelta, hoja, de: new Map([...antes.de, ...lista.map((una) => [una, vuelta] as const)]) };
}

/** La lista de una hoja. Dentro de algo macizo, o si no hay listas, se ve todo. */
const listaDe = ({ hojas }: Construido, filas: Filas, hoja: number): readonly number[] => {
  const suya = filas.get(hoja) ?? [];
  return suya.length > 0 ? suya : hojas.map(({ numero }) => numero);
};
const filasDe = ({ listas }: Construido): Filas =>
  new Map([...listas].map(([hoja, vistas]) => [hoja, [...vistas.keys()].toSorted((a, b) => a - b)]));
const SIN_LISTAS: Filas = new Map();

/** La puerta va con la hoja del salón que da a ese hueco. */
export const DE_LA_PUERTA: Movil = {
  cara: { id: 'puerta', eje: 1, en: PUERTA.en, desde: PUERTA.desde, hasta: PUERTA.hasta, mira: -1 },
  hoja: 4,
};

/** Las medidas de una pared tal como se usan en una imagen: con la explosión, si la hay. */
export function medidasEn(nivel: Construido, id: string, explosion: Explosion | null): readonly number[] {
  const medidas = luzDe(nivel, id);
  const cara = nivel.caras.find((una) => una.id === id);
  return explosion === null || cara === undefined
    ? medidas.map(({ valor }) => valor)
    : conExplosion(medidas, cara, explosion);
}
const alcanzadas = ({ caras }: Construido, explosion: Explosion | null): readonly string[] =>
  explosion === null ? [] : caras.filter((cara) => leLlega(explosion, cara) > 0).map(({ id }) => id);

type SinCuenta = Omit<Estado, 'cuenta'>;
const conCuenta = (estado: SinCuenta, cuenta = cuentaDe(estado)): Estado => ({ ...estado, cuenta });

/** Se cambia lo que se diga y se hace otra imagen entera, con las marcas y la caché que ha dejado la anterior. */
function siguiente(
  antes: Estado,
  { cuenta, ...cambios }: Partial<Omit<Estado, 'imagen' | 'marcas' | 'cache' | 'hechas'>>,
): Estado {
  const base = {
    ...antes,
    enJuego: true,
    fase: 'monstruo',
    reparto: 'uno a uno',
    barrido: PANTALLA.ancho,
    trazos: {},
    luces: [],
    ...cambios,
  } as const;
  const { nivel, ojo, puertaCerrada, sitio, explosion, filas } = base;
  const hoja = hojaDe(nivel, ojo.en);
  const marcas = marcar(antes.marcas, hoja, listaDe(nivel, filas, hoja));
  const imagen = hacerImagen(
    nivel.arbol,
    ojo,
    (numero) => estaMarcada(marcas, numero),
    puertaCerrada ? [DE_LA_PUERTA] : [],
    sitio,
  );
  // Lo que se hizo con una explosión se rehace también en la primera imagen en la que ya no está.
  const rehacer = new Set([...alcanzadas(nivel, explosion), ...alcanzadas(antes.nivel, antes.explosion)]);
  const { cache, hechas } = pasar(antes.cache, imagen.superficies, rehacer);
  const medidas = cambios.medidas === undefined ? medidasEn(nivel, LA_DEL_FONDO, explosion) : cambios.medidas;
  const estado = { ...base, marcas, imagen, cache, hechas, medidas };
  return conCuenta(estado, cuenta);
}

/** La misma imagen, contada de otra manera: ni se mueve nadie ni se hace otra. */
const igual = (antes: Estado, { cuenta, ...cambios }: Partial<Estado>): Estado =>
  conCuenta({ ...antes, luces: [], ...cambios }, cuenta);

/** Lo que ha costado poner al día la caché. */
const loHecho = ({ hechas }: Estado): Estado['cuenta'] => {
  const bytes = hechas.reduce((suma, una) => suma + una.bytes, 0);
  return [
    hechas.length === 1 ? 'Se hace 1 superficie' : `Se hacen ${String(hechas.length)} superficies`,
    `${enMiles(bytes)} bytes`,
  ];
};
const contandoLoHecho = (estado: Estado, ...luces: readonly string[]): Estado => ({
  ...estado,
  cuenta: loHecho(estado),
  luces,
});

/* — En el papel ——————————————————————————————————————————————————————————————————————————————————— */

const SITIO: Punto = [6, 9.5];
const AL_NORTE: Ojo = { en: SITIO, rumbo: 0 };
/** Por dónde ha venido, con un punto de cada hoja. Al entrar en la primera ya había cambiado 40 veces. */
const CAMINO: readonly Punto[] = [
  [18, 5],
  [18, 12],
  [18, 24],
  [12, 24],
  [11, 14],
];
const VENIR = CAMINO.reduce<Marcas>(
  (marcas, en) => {
    const hoja = hojaDe(NIVEL, en);
    return marcar(marcas, hoja, listaDe(NIVEL, filasDe(NIVEL), hoja));
  },
  { vuelta: 40, hoja: 0, de: new Map() },
);

/** El ojo acaba de entrar en la hoja 6: no hay nada dibujado, y la caché está vacía. */
const ENTRA = conCuenta({
  nivel: NIVEL,
  cortes: 9,
  recientes: 9,
  filas: filasDe(NIVEL),
  medidas: medidasEn(NIVEL, LA_DEL_FONDO, null),
  enJuego: true,
  ojo: AL_NORTE,
  marcas: VENIR,
  puertaCerrada: false,
  sitio: Infinity,
  monstruo: [4.2, 18],
  explosion: null,
  imagen: hacerImagen(NIVEL.arbol, AL_NORTE, () => false),
  fase: 'hoja',
  cache: VACIA,
  hechas: [],
  reparto: 'uno a uno',
  barrido: PANTALLA.ancho,
  trazos: {},
  cartel: 'nivel',
  luces: [],
});
const PRIMERA = siguiente(ENTRA, {});
export const REPOSO: Estado = { ...PRIMERA, hechas: [] };

/** El nivel mientras se construye: no hay nadie dentro y las pantallas están apagadas. */
const TALLER: Estado = conCuenta({
  ...REPOSO,
  enJuego: false,
  fase: 'nada',
  cache: VACIA,
  filas: SIN_LISTAS,
  medidas: null,
  marcas: { vuelta: 0, hoja: 0, de: new Map() },
});

/* — Las rayas del plano ——————————————————————————————————————————————————————————————————————————— */

/** Cuántas veces cabe `hacia` antes de dar con una pared. */
const hastaLaPared = (caras: readonly Cara[], de: Punto, hacia: Punto): number =>
  caras.reduce((menor, { eje, en, desde, hasta }) => {
    if (Math.abs(hacia[eje]) < 1e-9) return menor;
    const t = (en - de[eje]) / hacia[eje];
    const otro = eje === 0 ? 1 : 0;
    const cruce = de[otro] + hacia[otro] * t;
    return t > 1e-6 && cruce >= desde && cruce <= hasta ? Math.min(menor, t) : menor;
  }, Infinity);
const andado = ([x, y]: Punto, [dx, dy]: Punto, t: number): Punto => [x + dx * t, y + dy * t];
const deUnoAOtro = (a: Punto, b: Punto): Punto => [b[0] - a[0], b[1] - a[1]];

/** La recta que cruza los huecos que hay de una hoja a otra, alargada por los dos lados hasta que da con algo. */
function porLosHuecos(
  { caras, listas }: Construido,
  de: number,
  a: number,
  recta = rectaPor(listas.get(de)?.get(a) ?? []),
): Raya {
  if (recta === null) throw new RangeError(`De la hoja ${String(de)} no se ve la ${String(a)}`);
  const [p, q] = recta;
  const medio: Punto = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const [va, vuelve] = [deUnoAOtro(p, q), deUnoAOtro(q, p)];
  return {
    puntos: [
      andado(medio, vuelve, hastaLaPared(caras, medio, vuelve)),
      andado(medio, va, hastaLaPared(caras, medio, va)),
    ],
    golpes: [],
  };
}

const lampara = (cual: number): Lampara => {
  const suya = LAMPARAS[cual];
  if (suya === undefined) throw new RangeError(`No hay ninguna lámpara ${String(cual)}`);
  return suya;
};
/** La luz que sale de una lámpara hacia un punto, y dónde se queda si algo la para. */
function deLaLampara(cual: number, a: Punto): Raya {
  const { en } = lampara(cual);
  const hacia = deUnoAOtro(en, a);
  const llega = andado(en, hacia, Math.min(1, hastaLaPared(NIVEL.caras, en, hacia)));
  return { puntos: [en, llega], golpes: [llega] };
}
/** Las medidas de la pared del fondo si solo estuviera encendida una lámpara. */
const soloCon = (cual: number): readonly number[] =>
  luzDe(NIVEL, LA_DEL_FONDO, [lampara(cual)]).map(({ valor }) => valor);

/** Los polígonos que están abiertos en una columna de la línea de los ojos, del que va antes al que va después. */
export const abiertosEn = ({ poligonos }: Imagen, u: number): readonly Poligono[] =>
  poligonos
    .filter((uno) => {
      const suyo = ocupa(uno, PANTALLA.alto / 2);
      return suyo !== null && suyo[0] <= u && u < suyo[1];
    })
    .toSorted((a, b) => a.turno - b.turno);

/** La mirada por una columna, hasta el último de los polígonos que atraviesa. */
function miradaPor({ ojo, imagen }: Estado, u: number): Raya {
  const { delante, derecha } = ejesDe(ojo);
  const medio = PANTALLA.ancho / 2;
  const lado = (u + 0.5 - medio) / medio;
  const hacia: Punto = [delante[0] + derecha[0] * lado, delante[1] + derecha[1] * lado];
  const golpes = abiertosEn(imagen, u).map((uno) =>
    andado(ojo.en, hacia, 1 / cercaEn(uno, [u + 0.5, PANTALLA.alto / 2])),
  );
  return { puntos: [ojo.en, golpes.at(-1) ?? ojo.en], golpes };
}

/* — Los casos ————————————————————————————————————————————————————————————————————————————————————— */

const todavia = (fase: Fase, luces: readonly string[]): Estado =>
  igual(PRIMERA, {
    fase,
    luces,
    ...(!haLlegado({ enJuego: true, fase }, 'cache') && { cache: VACIA, hechas: [] }),
  });

const deLa6 = (...vistas: readonly number[]): Filas => new Map([[6, vistas]]);

/** Lo que pasa en la línea de los ojos al llegar a una columna, con lo que se ve justo después. */
const enLaColumna = (barrido: number, mira: number, cuenta: Estado['cuenta']): Estado =>
  igual(REPOSO, {
    fase: 'tramos',
    barrido,
    trazos: { mirada: [miradaPor(REPOSO, mira)] },
    cuenta,
  });

const ANDA = siguiente(REPOSO, { ojo: { en: [6, 14.4], rumbo: 0 } });
const EN_LA_4 = siguiente(ANDA, { ojo: { en: [8, 12], rumbo: 0 } });
const EN_EL_PILAR = siguiente(EN_LA_4, { ojo: { en: [6, 16], rumbo: 0 } });

const CERCA = siguiente(REPOSO, { ojo: { en: [6, 11.5], rumbo: 0 } });
const AL_ESTE = siguiente(CERCA, { ojo: { en: [6, 11.5], rumbo: 90 } });
const DE_VUELTA = siguiente(AL_ESTE, { ojo: { en: [6, 11.5], rumbo: 0 } });

/** Estalla algo en el salón, a dos unidades de la pared del fondo, o al otro lado del muro, en el pasillo. */
const EN_EL_SALON: Explosion = { en: [11, 18], alto: 3, alcance: ESTALLA };
const EN_EL_PASILLO: Explosion = { en: [16, 16], alto: 3, alcance: ESTALLA };
const ESTALLIDO = siguiente(REPOSO, { explosion: EN_EL_SALON });
const UN_CUARTO = siguiente(ESTALLIDO, { explosion: { ...EN_EL_SALON, alcance: alCabo(0.25) } });
const APAGADA = siguiente(UN_CUARTO, { explosion: null });
const AL_OTRO_LADO = siguiente(REPOSO, { explosion: EN_EL_PASILLO });

const CERRADA = siguiente(REPOSO, { puertaCerrada: true });
const SIN_SITIO = siguiente(REPOSO, { sitio: 11 });
const SESGADA = siguiente(REPOSO, { ojo: { en: SITIO, rumbo: -45 } });

/** Con la pared movida, el árbol es otro y lo que se había calculado con el de antes no sirve. */
const RECIEN_MOVIDA = siguiente(
  { ...REPOSO, marcas: VENIR },
  { nivel: CON_PASO, filas: SIN_LISTAS, medidas: null },
);
const CON_FUGA = siguiente({ ...REPOSO, marcas: VENIR }, { nivel: CON_RENDIJA, filas: SIN_LISTAS });

/** Al acercarse a la imagen en un teléfono, el cartel de debajo del plano asoma cortado. Bajo el árbol no llega a verse. */
const BAJO_EL_ARBOL = { cartel: 'arbol' } as const;

export const CASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-imagen': [
    { ...ENTRA, cartel: 'arbol', luces: ['ojo', 'camino'] },
    { ...todavia('marcas', ['fila', 'marcas']), cartel: 'marcas' },
    { ...todavia('recorrido', ['piramide']), cartel: 'piramide' },
    todavia('aristas', ['aristas']),
    todavia('tramos', ['tramos']),
    todavia('cache', ['hechas']),
    { ...todavia('imagen', ['imagen']), ...BAJO_EL_ARBOL },
    todavia('profundidad', ['profundidad']),
    { ...REPOSO, luces: ['monstruo'] },
  ],
  'cortar-el-nivel': [
    { ...TALLER, cortes: 0, recientes: 0, cuenta: ['Antes de cortar', '40 polígonos'] },
    { ...TALLER, cortes: 1, recientes: 0, cuenta: ['Con un corte', '2 trozos'], luces: ['cortes'] },
    { ...TALLER, cortes: 5, recientes: 1, cuenta: ['Con cinco cortes', '6 salas'], luces: ['cortes'] },
    {
      ...TALLER,
      recientes: 5,
      cuenta: ['Con nueve cortes', '9 hojas y un macizo'],
      cartel: 'arbol',
      luces: ['cortes'],
    },
  ],
  'quien-ve-a-quien': [
    {
      ...TALLER,
      filas: deLa6(4, 6, 7),
      trazos: { vista: [porLosHuecos(NIVEL, 6, 4)] },
      cuenta: ['Pegadas a la hoja 6', 'La 4 y la 7'],
      luces: ['fila', 'vista'],
    },
    {
      ...TALLER,
      filas: deLa6(3, 4, 6, 7),
      trazos: { vista: [porLosHuecos(NIVEL, 6, 3)] },
      cuenta: ['Por dos huecos', 'Se llega a la 3'],
      luces: ['fila', 'vista'],
    },
    {
      ...TALLER,
      filas: deLa6(1, 3, 4, 6, 7),
      trazos: { vista: [porLosHuecos(NIVEL, 6, 1)] },
      cuenta: ['Por tres huecos', 'Se llega a la 1'],
      luces: ['fila', 'vista'],
    },
    {
      ...TALLER,
      filas: deLa6(1, 3, 4, 6, 7, 9),
      // Por el medio de los huecos pasaría por encima del 6 que hay escrito en el suelo.
      trazos: {
        vista: [
          porLosHuecos(NIVEL, 6, 9, [
            [5, 12.6],
            [4.5, 8],
          ]),
        ],
      },
      cuenta: ['La lista de la hoja 6', '1, 3, 4, 6, 7 y 9'],
      luces: ['fila', 'vista'],
    },
    { ...TALLER, filas: filasDe(NIVEL), cuenta: ['Las nueve listas', '57 de 81'], luces: ['listas'] },
  ],
  'medir-la-luz': [
    {
      ...TALLER,
      filas: filasDe(NIVEL),
      medidas: soloCon(0),
      trazos: { luz: [deLaLampara(0, [2, 21]), deLaLampara(0, [9, 21])] },
      cuenta: ['Solo con la del oeste', 'De 0 a 70'],
      cartel: 'lamparas',
      luces: ['luz', 'lampara-0'],
    },
    {
      ...TALLER,
      filas: filasDe(NIVEL),
      medidas: soloCon(1),
      trazos: { luz: [deLaLampara(1, [9, 21]), deLaLampara(1, [1, 21])] },
      cuenta: ['Solo con la del este', 'De 0 a 73'],
      cartel: 'lamparas',
      luces: ['luz', 'lampara-1'],
    },
    {
      ...TALLER,
      filas: filasDe(NIVEL),
      medidas: medidasEn(NIVEL, LA_DEL_FONDO, null),
      cuenta: ['Con las siete lámparas', 'De 54 a 128'],
      luces: ['luz'],
    },
  ],
  'mover-una-pared': [
    { ...RECIEN_MOVIDA, luces: ['paso', 'fila'] },
    { ...igual(RECIEN_MOVIDA, { medidas: medidasEn(CON_PASO, LA_DEL_FONDO, null) }), luces: ['luz'] },
    {
      ...siguiente({ ...RECIEN_MOVIDA, marcas: VENIR }, { filas: filasDe(CON_PASO) }),
      luces: ['listas', 'marcas'],
    },
  ],
  'una-rendija': [
    {
      ...TALLER,
      nivel: CON_RENDIJA,
      trazos: {
        fuga: [
          {
            puntos: [
              [-0.9, 3.5],
              [3.5, 3.5],
              [3.5, 9.5],
              [6, 9.5],
            ],
            golpes: [],
          },
        ],
      },
      cuenta: ['Lo de fuera se cuela', 'No se hacen listas'],
      luces: ['fuga'],
    },
    { ...CON_FUGA, cartel: 'marcas', luces: ['marcas', 'fila'] },
  ],
  andar: [
    { ...ANDA, cartel: 'ojo', luces: ['ojo'] },
    { ...EN_LA_4, cartel: 'ojo', luces: ['ojo', 'fila', 'marcas'] },
    { ...EN_EL_PILAR, cartel: 'ojo', luces: ['ojo', 'marcas'] },
  ],
  girar: [
    {
      ...siguiente(REPOSO, { ojo: { en: SITIO, rumbo: 90 } }),
      cartel: 'piramide',
      luces: ['piramide'],
    },
    // Hacia el sur la pirámide cabe en medio plano. Se mira el nivel entero para que el libro no se acerque tanto.
    { ...siguiente(REPOSO, { ojo: { en: SITIO, rumbo: 180 } }), luces: ['piramide'] },
  ],
  'una-linea': [
    enLaColumna(77, 40, ['Hasta la columna 77', 'La pared del oeste']),
    enLaColumna(131, 100, ['De la 77 a la 131', 'La pared del fondo']),
    enLaColumna(189, 160, ['De la 131 a la 189', 'El pilar, turno 2']),
    enLaColumna(216, 200, ['De la 189 a la 216', 'Otra vez la del fondo']),
    enLaColumna(PANTALLA.ancho, 250, ['La línea entera', '10 tramos, 320 píxeles']),
  ],
  'no-caben': [
    {
      ...igual(SIN_SITIO, { fase: 'aristas' }),
      cuenta: ['Sitio para once', 'Llegan trece'],
      luces: ['aristas'],
    },
    { ...igual(SIN_SITIO, { fase: 'imagen' }), ...BAJO_EL_ARBOL, luces: ['imagen'] },
  ],
  'cerrar-la-puerta': [
    { ...igual(CERRADA, { fase: 'aristas' }), cartel: 'puerta', luces: ['puerta'] },
    { ...CERRADA, luces: ['puerta', 'tramos'] },
  ],
  'se-llena-la-cache': [
    contandoLoHecho(siguiente(REPOSO, { ojo: { en: SITIO, rumbo: 10 } }), 'imagen'),
    contandoLoHecho(CERCA, 'hechas'),
    contandoLoHecho(AL_ESTE, 'hechas', 'aguja'),
    contandoLoHecho(DE_VUELTA, 'hechas', 'aguja'),
  ],
  'una-explosion': [
    contandoLoHecho(ESTALLIDO, 'explosion', 'hechas'),
    contandoLoHecho(UN_CUARTO, 'explosion', 'hechas'),
    contandoLoHecho(APAGADA, 'hechas'),
    contandoLoHecho(AL_OTRO_LADO, 'explosion', 'hechas'),
  ],
  'de-16-en-16': [
    { ...SESGADA, ...BAJO_EL_ARBOL, cuenta: ['Una división por píxel', '210 divisiones'], luces: [] },
    {
      ...SESGADA,
      ...BAJO_EL_ARBOL,
      reparto: 'a pasos iguales',
      cuenta: ['Solo en los extremos', '2 divisiones'],
      luces: [],
    },
    {
      ...SESGADA,
      ...BAJO_EL_ARBOL,
      reparto: 'cada 16',
      cuenta: ['Cada 16 píxeles', '15 divisiones'],
      luces: [],
    },
  ],
  'detras-del-pilar': [
    { ...REPOSO, cuenta: ['Asoma por un lado', '864 de 1139 píxeles'], luces: ['monstruo'] },
    { ...REPOSO, monstruo: [6.8, 20], cuenta: ['Detrás del todo', '0 de 762 píxeles'], luces: ['monstruo'] },
    {
      ...REPOSO,
      monstruo: [6, 19],
      cuenta: ['En la hoja 5', 'Ni se mira'],
      cartel: 'marcas',
      luces: ['monstruo'],
    },
  ],
};
