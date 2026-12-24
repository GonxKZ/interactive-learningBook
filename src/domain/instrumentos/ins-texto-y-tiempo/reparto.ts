/**
 * Dónde cae cada bloque de la escena de los paréntesis. Las normas no hablan de direcciones: esto es un modelo, y
 * la ficha lo dice. Cada bloque va al primer hueco en el que cabe, contando desde abajo, y si no cabe en ninguno, en
 * lo alto. En la pila nunca hay huecos, así que la misma regla los va poniendo uno encima de otro.
 */
import type { Intervalo, Objeto } from './maquina.ts';

export interface Trozo {
  readonly objeto: number;
  /** Bytes desde el principio de la zona. */
  readonly desde: number;
  readonly bytes: number;
}

export interface Reparto {
  /** De abajo arriba. */
  readonly trozos: readonly Trozo[];
  /** Hasta dónde llega lo reservado. */
  readonly marca: number;
  readonly huecos: readonly { readonly desde: number; readonly bytes: number }[];
}

/** Lo que acaba en un paso ya no está cuando ese paso termina. */
const presente = ({ desde, hasta }: Intervalo, paso: number): boolean =>
  desde <= paso && (hasta === null || hasta > paso);

/** Cómo quedan la marca y los huecos al terminar un paso. */
export function repartir(objetos: readonly Objeto[], paso: number): Reparto {
  const colocados: (Trozo & { readonly sitio: Intervalo })[] = [];
  const enElPaso = (cual: number) =>
    colocados.filter(({ sitio }) => presente(sitio, cual)).sort((uno, otro) => uno.desde - otro.desde);
  for (const { id: objeto, bytes, sitio } of objetos) {
    if (sitio.desde > paso) continue;
    let desde = 0;
    for (const vecino of enElPaso(sitio.desde)) {
      if (vecino.desde - desde >= bytes) break;
      desde = vecino.desde + vecino.bytes;
    }
    colocados.push({ objeto, desde, bytes, sitio });
  }
  const huecos: { desde: number; bytes: number }[] = [];
  let marca = 0;
  const trozos = enElPaso(paso).map(({ objeto, desde, bytes }) => {
    if (desde > marca) huecos.push({ desde: marca, bytes: desde - marca });
    marca = desde + bytes;
    return { objeto, desde, bytes };
  });
  return { trozos, marca, huecos };
}
