/**
 * Tres fotos cortadas en trozos que salen intercalados por la misma línea, y uno de ellos se pierde. Por el cable pasa lo mismo
 * en los tres protocolos. Cambia quién tiene que esperar al que falta: en HTTP/2, todo lo que viene detrás, y en los otros dos,
 * solo lo de su foto.
 */
export const FOTOS = ['a', 'b', 'c'] as const;
export type Foto = (typeof FOTOS)[number];
export const TROZOS_POR_FOTO = 4;
export const TROZOS = FOTOS.length * TROZOS_POR_FOTO;
/** Lo que tarda en volver a llegar uno que se ha perdido, contando los que pasan mientras. */
export const VUELTA = 6;

/** El trozo `n` de la hilera es de esta foto, y dentro de ella es este. */
export const fotoDe = (trozo: number): Foto => FOTOS[trozo % FOTOS.length] ?? 'a';
export const lugarEnSuFoto = (trozo: number): number => Math.floor(trozo / FOTOS.length);

export const PROTOCOLOS = ['http1', 'http2', 'http3'] as const;
export type Protocolo = (typeof PROTOCOLOS)[number];

/** Lo que pasa por el cable en un momento. `null` si no sale nada, porque solo falta por volver uno perdido. */
export type Paso = {
  readonly trozo: number;
  readonly llega: boolean;
  /** Ya se había perdido una vez. */
  readonly repetido: boolean;
} | null;

export interface Hilera {
  readonly cable: readonly Paso[];
  /** El primero que todavía no ha salido nunca. */
  readonly siguiente: number;
  /** Los perdidos, y en qué momento vuelven a salir. */
  readonly porRepetir: readonly { readonly trozo: number; readonly cuando: number }[];
  /** Los que se van a perder la primera vez, si no lo cambia nadie. */
  readonly sePierden: readonly number[];
}
export const hileraNueva = (sePierden: readonly number[]): Hilera => ({
  cable: [],
  siguiente: 0,
  porRepetir: [],
  sePierden,
});

/** El trozo que sale ahora: uno perdido al que ya le toca, o el siguiente de la fila. */
export function elQueSale({ cable, siguiente, porRepetir }: Hilera): {
  readonly trozo: number;
  readonly repetido: boolean;
} | null {
  const [toca] = porRepetir;
  if (toca !== undefined && toca.cuando <= cable.length) return { trozo: toca.trozo, repetido: true };
  return siguiente < TROZOS ? { trozo: siguiente, repetido: false } : null;
}
export const hanSalidoTodos = ({ siguiente, porRepetir }: Hilera): boolean =>
  siguiente === TROZOS && porRepetir.length === 0;

/** Pasa un momento. Con `sePierde`, el que sale no llega. */
export function avanzar(hilera: Hilera, sePierde = false): Hilera {
  const { cable, siguiente, porRepetir, sePierden } = hilera;
  const sale = elQueSale(hilera);
  if (sale === null) return { ...hilera, cable: [...cable, null] };
  const { trozo, repetido } = sale;
  const llega = !sePierde && (repetido || !sePierden.includes(trozo));
  const quedan = repetido ? porRepetir.slice(1) : porRepetir;
  return {
    ...hilera,
    cable: [...cable, { trozo, llega, repetido }],
    siguiente: repetido ? siguiente : siguiente + 1,
    porRepetir: llega ? quedan : [...quedan, { trozo, cuando: cable.length + VUELTA }],
  };
}

const losQueHanLlegado = ({ cable }: Hilera): ReadonlySet<number> =>
  new Set(cable.flatMap((paso) => (paso?.llega === true ? [paso.trozo] : [])));

export type Como = 'por-llegar' | 'espera' | 'entregado';
/** Si el navegador tiene ya un trozo, o si ha llegado y espera a otro que va delante. */
export function comoEsta(hilera: Hilera, protocolo: Protocolo, trozo: number): Como {
  const llegados = losQueHanLlegado(hilera);
  if (!llegados.has(trozo)) return 'por-llegar';
  const delante = Array.from({ length: trozo }, (_, otro) => otro).filter(
    (otro) => protocolo === 'http2' || fotoDe(otro) === fotoDe(trozo),
  );
  return delante.every((otro) => llegados.has(otro)) ? 'entregado' : 'espera';
}
export const cuantosEsperan = (hilera: Hilera, protocolo: Protocolo): number =>
  Array.from({ length: TROZOS }, (_, trozo) => comoEsta(hilera, protocolo, trozo)).filter(
    (como) => como === 'espera',
  ).length;

/** Las fotos que han tenido algún trozo esperando, mirando toda la historia. */
export function fotosParadas(hilera: Hilera, protocolo: Protocolo): readonly Foto[] {
  const momentos = hilera.cable.map((_, i) => ({ ...hilera, cable: hilera.cable.slice(0, i + 1) }));
  return FOTOS.filter((foto) =>
    momentos.some((momento) =>
      Array.from({ length: TROZOS }, (_, trozo) => trozo).some(
        (trozo) => fotoDe(trozo) === foto && comoEsta(momento, protocolo, trozo) === 'espera',
      ),
    ),
  );
}
