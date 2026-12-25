/** Qué se dibuja junto, por dónde va cada línea y qué se ve de lo que no cabe. */
import type { EstadoDeTexto } from '#dominio/laboratorios/lab01/texto/estado.ts';
import { letrasDe, puntosDe } from '#dominio/laboratorios/lab01/texto/programa.ts';
import { partir } from '#dominio/laboratorios/lab01/texto/textos.ts';
import type { Codificacion } from '#dominio/laboratorios/lab01/texto/codigos.ts';

/** Los puntos que una persona cuenta como una letra, con su lugar en el texto. */
export function letrasDelTexto(texto: readonly number[]): readonly (readonly number[])[] {
  let desde = 0;
  return letrasDe(texto).map((letra) => {
    const lugares = Array.from(puntosDe(letra), (_, cual) => desde + cual);
    desde += lugares.length;
    return lugares;
  });
}

/** El papel de un byte de UTF-8, que se ve en su solapa sin leer los bits. */
export type Papel = 'abre' | 'sigue' | 'ninguno';

export interface Sobre {
  readonly papel: Papel;
  readonly marca: string;
  readonly carga: string;
}

export function sobreDe(byte: number): Sobre {
  const { marca, carga } = partir(byte);
  if (carga === '') return { papel: 'ninguno', marca, carga };
  if (marca === '10') return { papel: 'sigue', marca, carga };
  return { papel: 'abre', marca, carga };
}

/** Con qué se miran los bytes: con lo que los lee, con lo que los escribió o con UTF-8. */
export const conQueSeMiran = ({
  leyendo,
  escritoEn,
}: Pick<EstadoDeTexto, 'leyendo' | 'escritoEn'>): Codificacion =>
  leyendo?.codificacion ?? escritoEn ?? 'utf-8';

/**
 * De qué letra es cada byte, contando desde 0, o `null` si no se sabe. Al escribir lo dice el programa. Al leer, lo que
 * ha juntado quien lee.
 */
export function letraDeCadaByte({
  bytes,
  cortes,
  leidos,
  leyendo,
  lector,
  hechos,
}: EstadoDeTexto): readonly (number | null)[] {
  if (leyendo !== null) {
    return bytes.map((_, byte) => {
      const suya = leidos.findIndex(({ desde, hasta }) => byte >= desde && byte < hasta);
      if (suya >= 0) return suya;
      return lector.faltan > 0 && byte >= lector.desde && byte < hechos ? leidos.length : null;
    });
  }
  return bytes.map((_, byte) => {
    const suya = cortes.findLastIndex((corte) => corte !== null && corte <= byte);
    return suya < 0 ? null : suya;
  });
}

/** El byte que toca leer, o `null` si no se está leyendo. */
export function byteQueToca({ lineas, linea, hechos, bytes, parada }: EstadoDeTexto): number | null {
  return parada === null && lineas[linea]?.clase === 'lee' && hechos < bytes.length ? hechos : null;
}

/** El punto que toca escribir, o `null` si no se está escribiendo. */
export function puntoQueToca({ lineas, linea, hechos, texto, parada }: EstadoDeTexto): number | null {
  return parada === null && lineas[linea]?.clase === 'escribe' && hechos < texto.length ? hechos : null;
}

/** El byte que hay que tener a la vista cuando no caben todos: el que toca o el último que se ha escrito. */
export function byteALaVista(estado: EstadoDeTexto): number {
  const ultimo = Math.max(0, estado.bytes.length - 1);
  const { lineas, linea, parada } = estado;
  // Cuando ya no queda ninguna línea, cuenta la última.
  const escribe = lineas[Math.min(linea, lineas.length - 1)]?.clase === 'escribe';
  if (parada === null && escribe) return ultimo;
  return estado.leyendo === null ? 0 : Math.min(ultimo, byteQueToca(estado) ?? estado.hechos);
}

export type ComoVa = 'hecha' | 'toca' | 'pendiente' | 'parada';

export function comoVaLaLinea({ linea, parada }: EstadoDeTexto, numero: number): ComoVa {
  if (numero !== linea) return numero < linea ? 'hecha' : 'pendiente';
  return parada === null ? 'toca' : 'parada';
}

/** Por qué lados queda algo sin ver. Un píxel es redondeo. */
export const loQueQueda = ({
  visto,
  cabe,
  hay,
}: Readonly<Record<'visto' | 'cabe' | 'hay', number>>): Readonly<Record<'antes' | 'despues', boolean>> => ({
  antes: visto > 1,
  despues: hay - cabe - visto > 1,
});
