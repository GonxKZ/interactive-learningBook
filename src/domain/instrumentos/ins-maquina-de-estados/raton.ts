/**
 * El ratón de un editor de dibujo, guardado de las cuatro maneras del ejemplo `estados/`. Todas hacen lo mismo con cada
 * suceso. Lo que cambia es qué hay en la memoria, qué se queda viejo en ella y cuándo se pide más.
 */
export const MANERAS = ['switch', 'objetos', 'fijos', 'variant'] as const;
export type Manera = (typeof MANERAS)[number];
export const ESTADOS = ['quieto', 'apretado', 'trazando'] as const;
export type Situacion = (typeof ESTADOS)[number];
export const SUCESOS = ['pulsa', 'mueve', 'suelta', 'escape'] as const;
export type QuePasa = (typeof SUCESOS)[number];

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** El vector de puntos de un trazo: los que hay y los que caben sin pedir más. */
export interface Vector {
  readonly puntos: readonly Punto[];
  readonly caben: number;
}

export interface Configuracion {
  readonly manera: Manera;
  /** Por dónde va el ratón. Cada vez que se mueve pasa al siguiente. */
  readonly camino: readonly Punto[];
  readonly guion: readonly QuePasa[];
}

export interface Estado {
  readonly manera: Manera;
  readonly situacion: Situacion;
  readonly camino: readonly Punto[];
  readonly donde: number;
  readonly guion: readonly QuePasa[];
  /** Los sucesos que faltan por ocurrir. */
  readonly quedan: number;
  /** Lo que hay escrito en cada campo, valga o no ahora mismo. */
  readonly desde: Punto;
  /** Si se ha apretado alguna vez. Hasta entonces, en `desde` no ha escrito nadie. */
  readonly apretoYa: boolean;
  readonly vector: Vector;
  readonly peticiones: number;
  /** Los trazos acabados. Uno de un solo punto es que se apretó y se soltó sin mover. */
  readonly hechos: readonly (readonly Punto[])[];
  /** El último cambio, para poder señalarlo. */
  readonly ultimo: { readonly que: QuePasa; readonly de: Situacion } | null;
}

export interface Accion {
  readonly tipo: QuePasa;
}

export interface Suceso {
  readonly que: QuePasa;
  readonly en: Punto;
  readonly de: Situacion;
  readonly a: Situacion;
  /** Puntos que tenía el trazo, si se ha apuntado uno. */
  readonly apuntado: number | null;
  /** Lo que se ha pedido con esto, y para qué. */
  readonly pide: readonly string[];
  readonly manera: Manera;
  readonly puntos: number;
  /** Lo que cambia además de la situación: el lienzo, el ratón por dentro o lo que tiene pedido. */
  readonly cambian: readonly ('lienzo' | 'raton' | 'pedido')[];
}

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

const SIN_VECTOR: Vector = { puntos: [], caben: 0 };
const ORIGEN: Punto = { x: 0, y: 0 };

export const iniciar = ({ manera, camino, guion }: Configuracion): Estado => ({
  manera,
  situacion: 'quieto',
  camino,
  donde: 0,
  guion,
  quedan: guion.length,
  desde: ORIGEN,
  apretoYa: false,
  vector: SIN_VECTOR,
  peticiones: 0,
  hechos: [],
  ultimo: null,
});

export const puntoDe = ({ camino, donde }: Pick<Estado, 'camino' | 'donde'>): Punto =>
  camino[donde % camino.length] ?? ORIGEN;

/** Adónde lleva cada suceso. Lo que no sale no cambia nada. */
const CAMBIA: Readonly<Record<Situacion, Partial<Readonly<Record<QuePasa, Situacion>>>>> = {
  quieto: { pulsa: 'apretado' },
  apretado: { mueve: 'trazando', suelta: 'quieto', escape: 'quieto' },
  trazando: { suelta: 'quieto', escape: 'quieto' },
};
export const siguienteSituacion = (de: Situacion, que: QuePasa): Situacion => CAMBIA[de][que] ?? de;

/** Si al dejar de trazar se destruye el vector. En los otros dos se queda, con el sitio que tuviera. */
const seDestruye = (manera: Manera): boolean => manera === 'objetos' || manera === 'variant';

/** Pone en el vector los dos primeros puntos. Si ya caben, no se pide nada. */
const estrenar = ({ caben }: Vector, puntos: readonly Punto[]): Vector => ({
  puntos,
  caben: Math.max(caben, 2),
});
/** Añade uno. Cuando no cabe se pide el doble de sitio, y se copian los que había. */
const alargar = ({ puntos, caben }: Vector, punto: Punto): Vector => ({
  puntos: [...puntos, punto],
  caben: puntos.length < caben ? caben : 2 * caben,
});

function loQueCambia(antes: Estado, ahora: Estado): Suceso['cambian'] {
  const distinto = (de: (estado: Estado) => unknown): boolean =>
    JSON.stringify(de(antes)) !== JSON.stringify(de(ahora));
  const deQuien = ({ hechos, donde, situacion, vector }: Estado): unknown => [
    hechos.length,
    donde,
    situacion === 'trazando' ? vector.puntos.length : 0,
  ];
  return [
    ...(distinto(deQuien) ? (['lienzo'] as const) : []),
    ...(distinto(elRaton) || (loPedido(antes).length === 0) !== (loPedido(ahora).length === 0)
      ? (['raton'] as const)
      : []),
    ...(distinto(loPedido) ? (['pedido'] as const) : []),
  ];
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, { tipo: que }: Accion): Paso {
  if (estado.quedan === 0) return { estado, sucesos: [] };
  const { situacion: de, manera, vector } = estado;
  const donde = que === 'mueve' ? estado.donde + 1 : estado.donde;
  const en = puntoDe({ camino: estado.camino, donde });
  const a = siguienteSituacion(de, que);
  const pide: string[] = [];
  let [desde, nuevo] = [estado.desde, vector];
  let apuntado: readonly Punto[] | null = null;
  if (a !== de && manera === 'objetos') pide.push(`un objeto \`${a}\``);
  if (de === 'quieto' && a === 'apretado') desde = en;
  if (de === 'apretado' && a === 'trazando') nuevo = estrenar(vector, [desde, en]);
  if (de === 'trazando' && que === 'mueve') nuevo = alargar(vector, en);
  if (nuevo.caben > vector.caben) pide.push(`sitio para ${nuevo.caben} puntos`);
  if (que === 'suelta' && de !== 'quieto') apuntado = de === 'trazando' ? vector.puntos : [desde];
  if (de === 'trazando' && a === 'quieto' && seDestruye(manera)) nuevo = SIN_VECTOR;
  const [tocaba, ...guion] = estado.guion;
  const quedan = estado.quedan - 1;
  const ahora: Estado = {
    ...estado,
    situacion: a,
    donde,
    desde,
    apretoYa: estado.apretoYa || a === 'apretado',
    vector: nuevo,
    quedan,
    peticiones: estado.peticiones + pide.length,
    hechos: apuntado === null ? estado.hechos : [...estado.hechos, apuntado],
    guion: tocaba === que ? guion : [],
    ultimo: { que, de },
  };
  return {
    estado: ahora,
    sucesos: [
      {
        que,
        en,
        de,
        a,
        apuntado: apuntado?.length ?? null,
        pide,
        manera,
        puntos: nuevo.puntos.length,
        cambian: loQueCambia(estado, ahora),
      },
    ],
  };
}

export const alternativas = ({ quedan }: Estado): readonly Accion[] =>
  quedan === 0 ? [] : SUCESOS.map((tipo) => ({ tipo }));

/** El guion, y si ya no sirve, lo que haría alguien que dibuja: apretar, mover tres veces y soltar. */
export function siguiente(estado: Estado): Accion | null {
  const { quedan, situacion, vector, guion } = estado;
  if (quedan === 0) return null;
  const [tocaba] = guion;
  if (tocaba !== undefined) return { tipo: tocaba };
  if (situacion === 'quieto') return { tipo: 'pulsa' };
  return { tipo: situacion === 'trazando' && vector.puntos.length > 3 ? 'suelta' : 'mueve' };
}

/* — Lo que hay en la memoria ————————————————————————————————————————————————————————— */

export interface Campo {
  readonly nombre: string;
  readonly bytes: number;
  readonly valor: string;
  /** Si lo que hay escrito significa algo ahora. */
  readonly vale: boolean;
  /** Si lo ha escrito alguien, o está como al principio. */
  readonly escrito: boolean;
  /** De qué estado es, si los tres viven juntos. */
  readonly de?: Situacion;
}
export interface Bloque {
  readonly nombre: string;
  readonly campos: readonly Campo[];
}

const BYTES_DE_PUNTO = 8;
const comoPunto = ({ x, y }: Punto): string => `${x}, ${y}`;
const campo = (nombre: string, bytes: number, valor: string, vale = true, escrito = true): Campo => ({
  nombre,
  bytes,
  valor,
  vale,
  escrito,
});
const TABLA = campo('tabla', 8, '');
const cuantosPuntos = ({ puntos }: Vector): string =>
  puntos.length === 1 ? '1 punto' : `${puntos.length} puntos`;

/** Lo que mide el ratón, campo a campo. */
export function elRaton({ manera, situacion, desde, apretoYa, vector }: Estado): Bloque {
  const deDesde = campo('desde', 8, comoPunto(desde), situacion === 'apretado', apretoYa);
  const dePuntos = campo('puntos', 24, cuantosPuntos(vector), situacion === 'trazando', vector.caben > 0);
  const campos: Readonly<Record<Manera, readonly Campo[]>> = {
    switch: [campo('estado', 4, situacion), deDesde, campo('', 4, '', false), dePuntos],
    objetos: [campo('estado', 8, 'puntero')],
    fijos: [
      { ...TABLA, de: 'quieto' },
      { ...TABLA, de: 'apretado' },
      { ...deDesde, de: 'apretado' },
      { ...TABLA, de: 'trazando' },
      { ...dePuntos, de: 'trazando' },
      campo('ahora', 8, ''),
    ],
    variant: [
      ...(situacion === 'apretado' ? [deDesde, campo('', 16, '', false)] : []),
      ...(situacion === 'trazando' ? [dePuntos] : []),
      ...(situacion === 'quieto' ? [campo('', 24, '', false)] : []),
      campo('cuál', 8, situacion),
    ],
  };
  return { nombre: 'el ratón', campos: campos[manera] };
}

/** Lo que tiene pedido aparte. */
export function loPedido({ manera, situacion, desde, vector }: Estado): readonly Bloque[] {
  const objeto: Bloque = {
    nombre: situacion,
    campos: [
      TABLA,
      ...(situacion === 'apretado' ? [campo('desde', 8, comoPunto(desde))] : []),
      ...(situacion === 'trazando' ? [campo('puntos', 24, cuantosPuntos(vector))] : []),
    ],
  };
  const sitio: Bloque = {
    nombre: 'sitio para los puntos',
    campos: [
      campo(
        `${vector.puntos.length} de ${vector.caben}`,
        BYTES_DE_PUNTO * vector.caben,
        '',
        situacion === 'trazando',
      ),
    ],
  };
  return [...(manera === 'objetos' ? [objeto] : []), ...(vector.caben > 0 ? [sitio] : [])];
}

export const midenEnTotal = ({ campos }: Bloque): number =>
  campos.reduce((suma, { bytes }) => suma + bytes, 0);
