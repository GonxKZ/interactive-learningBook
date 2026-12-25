/**
 * Qué tensión sale de una puerta para cada símbolo y qué símbolo lee la siguiente.
 *
 * Con dos niveles se usan las cuatro cifras que garantiza el fabricante del TM4C123. Con más niveles no
 * hay chip que copiar: el modelo reparte la misma alimentación a partes iguales y lee el nivel más cercano.
 */
import { TENSIONES } from '../../circuitos/conduccion.ts';

const VDD = TENSIONES.vdd;
/** Lo peor que puede salir de una puerta sana: V_OL y V_OH del TM4C123. */
const SALIDA_BAJA = 400;
const SALIDA_ALTA = 2400;

export const MAXIMO_DE_NIVELES = 10;

/** Tensión con la que una puerta escribe un símbolo, en el peor caso que admite el fabricante. */
export function emitir(niveles: number, simbolo: number): number {
  if (niveles === 2) return simbolo === 0 ? SALIDA_BAJA : SALIDA_ALTA;
  return Math.round((simbolo * VDD) / (niveles - 1));
}

/** El símbolo que se lee, o `null` si la tensión cae en la zona en la que el fabricante no promete nada. */
export function leer(niveles: number, mv: number): number | null {
  if (niveles === 2) {
    if (mv <= TENSIONES.vil) return 0;
    return mv >= TENSIONES.vih ? 1 : null;
  }
  return Math.min(niveles - 1, Math.round((mv * (niveles - 1)) / VDD));
}

/** Un trozo de la alimentación en el que siempre se lee lo mismo, en milivoltios y con los dos extremos dentro. */
export interface Zona {
  readonly simbolo: number | null;
  readonly desde: number;
  readonly hasta: number;
}

/** Las zonas en las que se reparte la alimentación, de abajo arriba. */
export function zonasDe(niveles: number): readonly Zona[] {
  const empiezan = Array.from({ length: VDD + 1 }, (_, mv) => mv).filter(
    (mv) => mv === 0 || leer(niveles, mv) !== leer(niveles, mv - 1),
  );
  return empiezan.map((desde, lugar) => ({
    simbolo: leer(niveles, desde),
    desde,
    hasta: (empiezan[lugar + 1] ?? VDD + 1) - 1,
  }));
}

/** El ruido más grande que nunca cambia un símbolo, en milivoltios. */
export function margenDe(niveles: number): number {
  if (niveles === 2) return Math.min(TENSIONES.vil - SALIDA_BAJA, SALIDA_ALTA - TENSIONES.vih);
  const fronteraSobre = (simbolo: number): number => Math.ceil(((simbolo + 0.5) * VDD) / (niveles - 1));
  // Justo en la frontera ya se lee el de arriba, así que hacia arriba cabe un milivoltio menos.
  return Math.min(
    ...Array.from({ length: niveles - 1 }, (_, simbolo) =>
      Math.min(
        fronteraSobre(simbolo) - 1 - emitir(niveles, simbolo),
        emitir(niveles, simbolo + 1) - fronteraSobre(simbolo),
      ),
    ),
  );
}
