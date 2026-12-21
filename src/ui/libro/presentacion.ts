/**
 * Lo que se cuenta de cada pieza al aparecer, y en qué orden. Sale de la lámina y del montaje: quien los escribe no
 * tiene que repetir nada aquí.
 */
import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { turnosDe } from '#dominio/montaje/despiece.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

/** Una pieza por turno. Falla al construir si sale algo que la lámina no explica. */
export function piezasQueSalen({ solidos }: Montaje, { id, piezas }: Lamina): readonly Pieza[] {
  return turnosDe(solidos).map((turno) => {
    const quienes = new Set(
      solidos.flatMap((s) =>
        s.aparte !== undefined && (s.turno ?? 0) === turno && s.pieza !== undefined ? [s.pieza] : [],
      ),
    );
    const suyas = piezas.filter((pieza) => quienes.has(pieza.id));
    const [primera] = suyas;
    if (primera === undefined)
      throw new Error(`En «${id}», lo que sale en el turno ${turno} no tiene pieza que presentar`);
    if (suyas.length > 1)
      throw new Error(
        `En «${id}», en el turno ${turno} salen varias piezas a la vez: ${[...quienes].join(', ')}`,
      );
    return primera;
  });
}
