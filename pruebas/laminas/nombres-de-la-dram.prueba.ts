import { describe, expect, it } from 'vitest';
import { guion } from '#contenido/laminas/lam-organizacion-de-la-dram/guion.ts';
import lamina from '#contenido/laminas/lam-organizacion-de-la-dram/lamina.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { medidaDelNombre, nombresDeLaEstampa, PAPELES } from '#dominio/libro/estampas.ts';
import type { Tamano } from '#dominio/libro/estampas.ts';
import { bultosDe, colocar, duenoDe, proyectorDe } from '#dominio/libro/llamadas.ts';
import type { Llamada } from '#dominio/libro/llamadas.ts';
import { enEstrecho, impresa, vistaDe } from '#dominio/libro/recorrido.ts';
import { niveles } from '#dominio/montaje/montaje.ts';

const nombreDe = (id: string): string => lamina.piezas.find((pieza) => pieza.id === id)?.nombre ?? id;
const TAMANOS: readonly Tamano[] = ['ancho', 'estrecho'];

/** El nombre de cada parada con la lámina levantada, como lo coloca la página. */
function alLlegar(tamano: Tamano): readonly (Llamada | undefined)[] {
  const papel = PAPELES[tamano];
  const paradas = tamano === 'estrecho' ? enEstrecho(guion.paradas) : guion.paradas;
  const [, ...dentro] = niveles(guion.montajeEn(0)).map(({ pose }) => pose);
  const { poses } = impresa([guion.reposo[tamano], ...dentro]);
  return paradas.map(({ pieza, ancla, nivel }, i) => {
    const vista = vistaDe(i, paradas, poses);
    const [montaje, pose] = [niveles(guion.montajeEn(i))[nivel], vista.poses[nivel]];
    if (montaje === undefined || pose === undefined || ancla === undefined) return undefined;
    const proyector = proyectorDe(camaraDeEstampa(pose, papel.ancho, papel.alto));
    const { x, y } = proyector(ancla);
    const en = [x, y] as const;
    const bultos = bultosDe(montaje.solidos, vista.despieces[nivel] ?? 0, proyector);
    return colocar(
      [
        {
          pieza,
          anclas: [{ quien: duenoDe(pieza, en, bultos), en }],
          ...medidaDelNombre(nombreDe(pieza), papel.letra),
        },
      ],
      bultos,
      papel,
    )[0];
  });
}

describe('los nombres de la lámina de la DRAM', () => {
  it.each(TAMANOS)('en la estampa %s se escriben todos, sin pisar ni tapar nada', (tamano) => {
    const nombres = nombresDeLaEstampa(guion, tamano, nombreDe);
    const esperados = guion.paradas.filter(
      ({ enLaEstampa }) => enLaEstampa === 'siempre' || (enLaEstampa === 'a-lo-ancho' && tamano === 'ancho'),
    );
    expect(new Set(nombres.map(({ pieza }) => pieza))).toEqual(new Set(esperados.map(({ pieza }) => pieza)));
    expect(nombres.map(({ pieza, pisa, tapa }) => [pieza, pisa, tapa])).toEqual(
      nombres.map(({ pieza }) => [pieza, 0, 0]),
    );
  });

  it.each(TAMANOS)('al llegar a cada pieza (%s) su línea no pisa ninguna otra', (tamano) => {
    const llegadas = alLlegar(tamano);
    expect(
      llegadas.flatMap((una, i) =>
        una?.pisa === 0 ? [] : [`${guion.paradas[i]?.pieza ?? ''}: ${una?.pisa ?? 'sin sitio'}`],
      ),
    ).toEqual([]);
  });
});
