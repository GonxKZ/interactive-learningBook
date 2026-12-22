/**
 * Los pases de un fotograma con sombreado diferido y los recursos por los que se pasan las cosas.
 *
 * Es el juguete de la diapositiva 16 de O'Donnell con lo que suele llevar un juego: sombras, oclusión
 * ambiental, partículas y brillos. Los tamaños son los de esas imágenes a 1920 × 1080. Lo que tarda cada
 * pase es un ejemplo.
 */

export const RECURSOS = [
  'sombras',
  'profundidad',
  'color',
  'normales',
  'material',
  'oclusion',
  'oclusion-suave',
  'luz',
  'suavizada',
  'brillos',
  'historia',
  'imagen',
] as const;
export type IdRecurso = (typeof RECURSOS)[number];

export interface Recurso {
  readonly ancho: number;
  readonly alto: number;
  /** Bytes de cada píxel, y qué guarda. */
  readonly bytes: number;
  readonly formato: string;
  /**
   * `fotograma`: solo hace falta mientras se dibuja este. `sobrevive`: lo que se escribe hoy se lee mañana.
   * `pantalla`: es la imagen que se enseña, y su memoria la pone el sistema.
   */
  readonly vida: 'fotograma' | 'sobrevive' | 'pantalla';
}

const ENTERA = { ancho: 1920, alto: 1080 } as const;

export const FICHA: Readonly<Record<IdRecurso, Recurso>> = {
  sombras: { ancho: 2048, alto: 2048, bytes: 4, formato: 'una distancia', vida: 'fotograma' },
  profundidad: { ...ENTERA, bytes: 4, formato: 'una distancia', vida: 'fotograma' },
  color: { ...ENTERA, bytes: 4, formato: 'rojo, verde y azul', vida: 'fotograma' },
  normales: { ...ENTERA, bytes: 4, formato: 'hacia dónde mira la superficie', vida: 'fotograma' },
  material: { ...ENTERA, bytes: 4, formato: 'lo rugoso y lo metálico', vida: 'fotograma' },
  oclusion: { ...ENTERA, bytes: 1, formato: 'cuánta luz tapa lo que hay al lado', vida: 'fotograma' },
  'oclusion-suave': { ...ENTERA, bytes: 1, formato: 'lo mismo, sin grano', vida: 'fotograma' },
  luz: { ...ENTERA, bytes: 8, formato: 'luz con decimales, sin límite por arriba', vida: 'fotograma' },
  suavizada: { ...ENTERA, bytes: 8, formato: 'la luz, sin dientes de sierra', vida: 'fotograma' },
  brillos: { ancho: 960, alto: 540, bytes: 8, formato: 'lo que deslumbra, difuminado', vida: 'fotograma' },
  historia: { ...ENTERA, bytes: 8, formato: 'el fotograma anterior', vida: 'sobrevive' },
  imagen: { ...ENTERA, bytes: 4, formato: 'rojo, verde y azul', vida: 'pantalla' },
};

/** La memoria de la tarjeta se reparte en trozos de 64 KiB. */
export const BYTES_POR_PAGINA = 65_536;

export const paginasDe = (recurso: IdRecurso): number => {
  const { ancho, alto, bytes } = FICHA[recurso];
  return Math.ceil((ancho * alto * bytes) / BYTES_POR_PAGINA);
};

export const PASES = [
  'mapa-de-sombras',
  'profundidad',
  'geometria',
  'oclusion',
  'difuminar',
  'iluminar',
  'particulas',
  'suavizar',
  'guardar',
  'brillos',
  'tono',
  'revisar',
  'presentar',
] as const;
export type IdPase = (typeof PASES)[number];

/** Partes del fotograma que se pueden quitar enteras. Lo demás hace falta siempre. */
export const EFECTOS = ['sombras', 'oclusion', 'particulas', 'suavizado', 'brillos', 'revision'] as const;
export type Efecto = (typeof EFECTOS)[number];

const DE_EFECTO: Readonly<Partial<Record<IdPase, Efecto>>> = {
  'mapa-de-sombras': 'sombras',
  oclusion: 'oclusion',
  difuminar: 'oclusion',
  particulas: 'particulas',
  suavizar: 'suavizado',
  guardar: 'suavizado',
  brillos: 'brillos',
  revisar: 'revision',
};

export interface Pase {
  readonly id: IdPase;
  readonly lee: readonly IdRecurso[];
  readonly escribe: readonly IdRecurso[];
  /** Lo que tarda la tarjeta en acabarlo, en microsegundos. */
  readonly dura: number;
}

/** Los pases que hay con esos efectos, en el orden en que los declara el juego. */
export const pasesCon = (efectos: readonly Efecto[]): readonly IdPase[] =>
  PASES.filter((pase) => {
    const suyo = DE_EFECTO[pase];
    return suyo === undefined || efectos.includes(suyo);
  });

const si = (condicion: boolean, ...cuales: readonly IdRecurso[]): readonly IdRecurso[] =>
  condicion ? cuales : [];

/**
 * Qué lee y qué escribe un pase. Depende de los demás: con suavizado, lo que viene después lee la luz ya
 * suavizada, y sin sombras la iluminación no las busca.
 */
export function pase(id: IdPase, efectos: readonly Efecto[]): Pase {
  const con = (efecto: Efecto): boolean => efectos.includes(efecto);
  const luzFinal: IdRecurso = con('suavizado') ? 'suavizada' : 'luz';
  switch (id) {
    case 'mapa-de-sombras':
      return { id, lee: [], escribe: ['sombras'], dura: 900 };
    case 'profundidad':
      return { id, lee: [], escribe: ['profundidad'], dura: 400 };
    case 'geometria':
      return { id, lee: ['profundidad'], escribe: ['color', 'normales', 'material'], dura: 1800 };
    case 'oclusion':
      return { id, lee: ['profundidad', 'normales'], escribe: ['oclusion'], dura: 900 };
    case 'difuminar':
      return { id, lee: ['oclusion'], escribe: ['oclusion-suave'], dura: 300 };
    case 'iluminar':
      return {
        id,
        lee: [
          ...(['profundidad', 'color', 'normales', 'material'] as const),
          ...si(con('sombras'), 'sombras'),
          ...si(con('oclusion'), 'oclusion-suave'),
        ],
        escribe: ['luz'],
        dura: 2200,
      };
    case 'particulas':
      return { id, lee: ['profundidad', 'luz'], escribe: ['luz'], dura: 800 };
    case 'suavizar':
      return { id, lee: ['luz', 'historia'], escribe: ['suavizada'], dura: 500 };
    case 'guardar':
      return { id, lee: ['suavizada'], escribe: ['historia'], dura: 200 };
    case 'brillos':
      return { id, lee: [luzFinal], escribe: ['brillos'], dura: 700 };
    case 'tono':
      return { id, lee: [luzFinal, ...si(con('brillos'), 'brillos')], escribe: ['imagen'], dura: 400 };
    case 'revisar':
      return { id, lee: ['normales'], escribe: ['imagen'], dura: 200 };
    case 'presentar':
      return { id, lee: ['imagen'], escribe: [], dura: 100 };
  }
}
