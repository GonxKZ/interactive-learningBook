/**
 * Lo que tarda un archivo en llegar por una conexión nueva, con la misma cuenta que `cuenta.py`: se abre TCP, sale la petición,
 * el servidor la prepara y los segmentos van en ráfagas que se doblan. No se pierde nada y la línea es todo lo ancha que haga
 * falta.
 */
export const SEGMENTO = 1460;
/** Lo que necesita el servidor para tener la respuesta, en milisegundos. */
export const SERVIDOR = 40;

/** Las ventanas con las que se ha empezado desde 1988, y la que mandaría este archivo de una vez. */
export const INICIALES = [1, 2, 4, 10, 45] as const;
export type Inicial = (typeof INICIALES)[number];

export const LUGARES = ['san-francisco', 'londres', 'sidney'] as const;
export type Lugar = (typeof LUGARES)[number];
/** Milisegundos de ida y vuelta hasta Nueva York, por una fibra en línea recta. */
export const IDA_Y_VUELTA: Readonly<Record<Lugar, number>> = {
  'san-francisco': 42,
  londres: 56,
  sidney: 160,
};

export const ARCHIVOS = ['cinco-kb', 'sesenta-y-cuatro-kb', 'cinco-mb'] as const;
export type Archivo = (typeof ARCHIVOS)[number];
export const BYTES: Readonly<Record<Archivo, number>> = {
  'cinco-kb': 5 * 1024,
  'sesenta-y-cuatro-kb': 64 * 1024,
  'cinco-mb': 5_000_000,
};
export const segmentosDe = (archivo: Archivo): number => Math.ceil(BYTES[archivo] / SEGMENTO);

export interface Peticion {
  readonly lugar: Lugar;
  readonly inicial: Inicial;
  readonly archivo: Archivo;
}

/** Algo que ocurre, y cuándo acaba. */
export type Tramo =
  | { readonly que: 'abre'; readonly desde: number; readonly hasta: number }
  | { readonly que: 'responde'; readonly desde: number; readonly hasta: number }
  | {
      readonly que: 'rafaga';
      readonly desde: number;
      readonly hasta: number;
      /** Los segmentos que lleva, los que cabían y los que faltan después. */
      readonly lleva: number;
      readonly cabian: number;
      readonly faltan: number;
    };
export type Rafaga = Extract<Tramo, { que: 'rafaga' }>;

/** Todo lo que pasa, en orden. La primera ráfaga solo hace la ida, y cada una de las siguientes espera a que vuelvan a decir que sí. */
export function tramosDe({ lugar, inicial, archivo }: Peticion): readonly Tramo[] {
  const vuelta = IDA_Y_VUELTA[lugar];
  const lista = vuelta + vuelta / 2 + SERVIDOR;
  const tramos: Tramo[] = [
    { que: 'abre', desde: 0, hasta: vuelta },
    { que: 'responde', desde: vuelta, hasta: lista },
  ];
  let cabian: number = inicial;
  let [faltan, reloj] = [segmentosDe(archivo), lista];
  for (let llega = lista + vuelta / 2; faltan > 0; llega += vuelta) {
    const lleva = Math.min(faltan, cabian);
    faltan -= lleva;
    tramos.push({ que: 'rafaga', desde: reloj, hasta: llega, lleva, cabian, faltan });
    reloj = llega;
    cabian *= 2;
  }
  return tramos;
}
export const rafagasDe = (peticion: Peticion): readonly Rafaga[] =>
  tramosDe(peticion).filter((tramo) => tramo.que === 'rafaga');
export const tardaEn = (peticion: Peticion): number => tramosDe(peticion).at(-1)?.hasta ?? 0;
