/** De qué momento a qué momento va cada barra, hasta donde haya llegado el programa. */
import type { Estado } from '#dominio/instrumentos/ins-vida-del-temporal/estado.ts';
import { momentosDe, naceF, vidaDelFaro } from '#dominio/instrumentos/ins-vida-del-temporal/vidas.ts';

export interface Barra {
  /** Los dos momentos, contados desde cero. Empieza y acaba a la mitad del suyo. */
  readonly desde: number;
  readonly hasta: number;
  /** Si ya ha acabado, o si solo llega hasta ahora. */
  readonly cerrada: boolean;
}

interface Barras {
  readonly faro: Barra | null;
  readonly f: Barra | null;
  /** El trozo de `f` en el que ya no hay faro. */
  readonly cuelga: Barra | null;
}

export function barrasDe(estado: Estado): Barras {
  const { pasados } = estado;
  const barra = (desde: number, muere: number): Barra | null =>
    desde < 0 || pasados <= desde
      ? null
      : { desde, hasta: Math.min(muere, pasados - 1), cerrada: pasados > muere };
  const momentos = momentosDe(estado);
  const { nace, muere } = vidaDelFaro(estado);
  const [desdeF, cerrar] = [naceF(estado), momentos.indexOf('cerrar')];
  const colgaria = desdeF >= 0 && muere < cerrar;
  return {
    faro: barra(nace, muere),
    f: barra(desdeF, cerrar),
    cuelga: colgaria ? barra(muere, cerrar) : null,
  };
}
