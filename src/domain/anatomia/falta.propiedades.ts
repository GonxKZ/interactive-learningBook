import { test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { conQuitadas, sinSosten } from './_pruebas/caidas.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { loQueFaltaSin } from './falta.ts';
import type { Falta } from './falta.ts';
import { caidasSin } from './quitar.ts';

const faltaSin = (anatomia: Anatomia, quitadas: readonly string[]): Falta =>
  loQueFaltaSin(quitadas, anatomia, indexarAnatomia(anatomia));

/** Añade todo lo que está dentro de algo que ya ha caído. */
function conSusPartes({ piezas }: Anatomia, fuera: ReadonlySet<string>): ReadonlySet<string> {
  const todas = new Set(fuera);
  for (let antes = -1; antes !== todas.size;) {
    antes = todas.size;
    for (const { id, padre } of piezas) if (padre !== null && todas.has(padre)) todas.add(id);
  }
  return todas;
}

describe('leyes de lo que falta', () => {
  test.prop([conQuitadas])('entre lo que se va y lo que cae está todo lo que cae', ([anatomia, quitadas]) => {
    const { seVan, caidas } = faltaSin(anatomia, quitadas);
    const deUnaVez = caidasSin(indexarAnatomia(anatomia), quitadas).keys();
    const juntas = [...seVan, ...caidas.map(({ pieza }) => pieza)];
    expect(juntas).toHaveLength(new Set(juntas).size);
    expect(new Set(juntas)).toEqual(new Set([...quitadas, ...deUnaVez]));
    expect(new Set(seVan)).toEqual(conSusPartes(anatomia, new Set(quitadas)));
  });

  test.prop([conQuitadas])(
    'cada tanda es la que sale de mirar qué se ha quedado sin sostén en la anterior',
    ([anatomia, quitadas]) => {
      const { seVan, caidas } = faltaSin(anatomia, quitadas);
      let fuera: ReadonlySet<string> = new Set(seVan);
      for (let orden = 1; ; orden += 1) {
        const antes = fuera;
        const sinNada = anatomia.piezas.filter(({ id }) => !antes.has(id) && sinSosten(anatomia, id, antes));
        fuera = conSusPartes(anatomia, new Set([...antes, ...sinNada.map(({ id }) => id)]));
        const tanda = caidas.filter((caida) => caida.orden === orden).map(({ pieza }) => pieza);
        expect(new Set(tanda)).toEqual(new Set([...fuera].filter((id) => !antes.has(id))));
        if (tanda.length === 0) break;
      }
      expect(caidas.every(({ orden }, i) => orden >= (caidas[i - 1]?.orden ?? 1))).toBe(true);
    },
  );

  test.prop([conQuitadas])(
    'cada relación suelta tiene un extremo fuera y otro dentro',
    ([anatomia, quitadas]) => {
      const { seVan, sueltas } = faltaSin(anatomia, quitadas);
      const fuera = new Set(seVan);
      for (const { relacion, tipo, queda, falta } of sueltas) {
        const una = anatomia.relaciones[relacion];
        expect(una?.tipo).toBe(tipo);
        expect(new Set([una?.desde, una?.hacia])).toEqual(new Set([queda, falta]));
        expect([fuera.has(queda), fuera.has(falta)]).toEqual([false, true]);
      }
      const partidas = anatomia.relaciones.filter((una) => fuera.has(una.desde) !== fuera.has(una.hacia));
      expect(sueltas).toHaveLength(partidas.length);
    },
  );

  test.prop([conQuitadas])('cabe en la página: son datos y nada más', ([anatomia, quitadas]) => {
    const falta = faltaSin(anatomia, quitadas);
    expect(JSON.parse(JSON.stringify(falta))).toEqual(falta);
  });
});
