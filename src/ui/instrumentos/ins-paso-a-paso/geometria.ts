/** Lo que se escribe en cada sitio del dibujo, sacado del estado del procesador. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { aLaVista } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-paso-a-paso/instrumento.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { idDeLinea, lineaEn } from '#dominio/instrumentos/ins-paso-a-paso/programa.ts';
import { legible } from '#dominio/instrumentos/ins-paso-a-paso/relato.ts';

/** Dónde va la flecha de `rip`: delante de la instrucción que toca o, si no toca ninguna, detrás de la última. */
type Flecha = 'delante' | 'detras' | null;
export type Renglon =
  | { readonly tipo: 'etiqueta'; readonly nombre: string }
  | { readonly tipo: 'linea'; readonly id: IdPieza; readonly texto: string; readonly flecha: Flecha };

export function renglonesDe(estado: Estado): readonly Renglon[] {
  const { programa, maquina, ultima } = estado;
  const toca = maquina.final === null ? lineaEn(programa, deHex(maquina.pc)) : null;
  return aLaVista(estado).map((renglon): Renglon => {
    if (renglon.tipo === 'etiqueta') return renglon;
    const { linea } = renglon;
    const detras = toca === null && linea.numero === ultima ? 'detras' : null;
    return {
      tipo: 'linea',
      id: idDeLinea(linea),
      texto: linea.texto,
      flecha: linea.numero === toca?.numero ? 'delante' : detras,
    };
  });
}

export interface Casilla {
  readonly id: IdPieza;
  readonly valor: string;
  /** Los registros que guardan ahora su dirección. */
  readonly senalada: readonly string[];
}

/** El array, y un sitio más al final: un puntero que lo recorre acaba ahí. */
export function casillasDe({ maquina, enJuego }: Estado): {
  readonly casillas: readonly Casilla[];
  readonly pasado: readonly string[];
} {
  const zona = maquina.zonas.find(({ id }) => id === 'v');
  const cuantas = (zona?.bytes.length ?? 0) / 8;
  const base = zona?.base ?? 0;
  const quienes = (lugar: number): readonly string[] =>
    enJuego.filter((numero) => valorDe(maquina, numero) === BigInt(base + 8 * lugar)).map(registro64);
  return {
    casillas: Array.from({ length: cuantas }, (_, lugar) => ({
      id: `v-${lugar}`,
      valor: legible(
        (zona?.bytes.slice(8 * lugar, 8 * lugar + 8) ?? []).reduce(
          (suma, byte, cual) => suma + (BigInt(byte) << BigInt(8 * cual)),
          0n,
        ),
      ),
      senalada: quienes(lugar),
    })),
    pasado: cuantas === 0 ? [] : quienes(cuantas),
  };
}
