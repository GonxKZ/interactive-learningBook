/** Las estampas de una lámina. Se graban una vez, aunque salga en varios capítulos. Solo al construir. */
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import { nombresDeLaEstampa, PAPELES } from '#dominio/libro/estampas.ts';
import { enQueAnchuras, impresosDe, topeDe } from '#dominio/libro/legible.ts';
import type { Tamano } from '#dominio/libro/estampas.ts';
import type { Llamada } from '#dominio/libro/llamadas.ts';
import { conPoses } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import { enLlano } from '#ui/anatomia/en-llano.ts';

export interface Estampa {
  readonly como: Tamano;
  readonly svg: string;
  /** La sombra que echa en el papel mientras se despega. */
  readonly sombra: string;
  readonly llamadas: readonly Llamada[];
}

const hechas = new WeakMap<Guion, readonly Estampa[]>();

export function estampasDe({ titulo, piezas }: Lamina, guion: Guion): readonly Estampa[] {
  const suyas = hechas.get(guion);
  if (suyas !== undefined) return suyas;
  const nombreDe = (id: string): string => enLlano(piezas.find((una) => una.id === id)?.nombre ?? '');
  const nuevas = (['ancho', 'estrecho'] as const).map((como): Estampa => {
    const { ancho, alto } = PAPELES[como];
    const { svg, sombra } = grabar(conPoses(guion.montajeEn(0), [guion.reposo[como]]), {
      ancho,
      alto,
      enQueAnchuras: enQueAnchuras(ancho),
      topeDe: (solido, impreso) => topeDe(guion.topes, solido.id, impresosDe(solido).indexOf(impreso)),
      titulo: `${enLlano(titulo)}. ${enLlano(piezas[0]?.queEs ?? '')}`,
    });
    return { como, svg, sombra, llamadas: nombresDeLaEstampa(guion, como, nombreDe) };
  });
  hechas.set(guion, nuevas);
  return nuevas;
}
