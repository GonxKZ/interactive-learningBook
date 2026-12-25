import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loImpide, permite, PRUEBAS, TODAS, VALLAS } from './reglas.ts';
import type { IdPrueba, Valla } from './reglas.ts';
import { historias, loQueHaVisto, MEDIDAS, quienPasaAntes, saleLoRaro, VECES } from './tarjeta.ts';

const TABLA = 'ejemplos/modelo-de-memoria-de-gpu/tornasol/resultados.json';

describe('lo que dicen las reglas de PTX de cada prueba', () => {
  // §8.10.4 a §8.10.6: el adelanto se permite a propósito, y con `fence.acq_rel` el cruce no está garantizado.
  it.each([
    ['aviso', [true, true, false, false]],
    ['cruce', [true, true, true, false]],
    ['adelanto', [true, true, false, false]],
    ['dos-veces', [false, false, false, false]],
  ] as const)('%s', (prueba, esperado) => {
    expect(VALLAS.map((valla) => permite(prueba, valla, PRUEBAS[prueba].raro))).toEqual(esperado);
  });

  it('en el aviso, las vallas se enlazan porque uno ha leído lo que el otro escribió detrás de la suya', () => {
    expect(loImpide('aviso', 'gpu', PRUEBAS.aviso.raro)).toEqual({
      regla: 'causalidad',
      camino: ['uno/primera', 'uno/valla', 'otro/valla', 'otro/segunda'],
    });
  });

  it('en el adelanto, la lectura iría delante de la escritura que ha leído', () => {
    expect(loImpide('adelanto', 'gpu', PRUEBAS.adelanto.raro)).toEqual({
      regla: 'causalidad',
      camino: ['uno/primera', 'uno/valla', 'otro/valla', 'otro/segunda'],
    });
  });

  it('en el cruce, solo hay enlace si las vallas son `seq_cst`, y vale el orden en que hayan ido', () => {
    const { raro } = PRUEBAS.cruce;
    expect(loImpide('cruce', 'gpu', raro)).toBeNull();
    expect(loImpide('cruce', 'gpu-sc', raro, 'uno')?.camino).toEqual([
      'uno/primera',
      'uno/valla',
      'otro/valla',
      'otro/segunda',
    ]);
    expect(loImpide('cruce', 'gpu-sc', raro, 'otro')?.camino).toEqual([
      'otro/primera',
      'otro/valla',
      'uno/valla',
      'uno/segunda',
    ]);
  });

  it('la misma variable no va hacia atrás, y para eso no hace falta ninguna valla', () => {
    expect(loImpide('dos-veces', 'ninguna', PRUEBAS['dos-veces'].raro)).toEqual({
      regla: 'orden en cada variable',
      camino: ['uno/primera', 'otro/primera', 'otro/segunda'],
    });
  });

  it('si el aviso no se ve, del dato no se promete nada', () => {
    expect(permite('aviso', 'gpu-sc', { 'otro/primera': 'viejo', 'otro/segunda': 'viejo' })).toBe(true);
    expect(permite('aviso', 'gpu', { 'otro/primera': 'viejo', 'otro/segunda': 'nuevo' })).toBe(true);
  });
});

const todas: readonly (readonly [IdPrueba, Valla])[] = TODAS.flatMap((prueba) =>
  VALLAS.map((valla) => [prueba, valla] as const),
);

describe('lo que hace la tarjeta', () => {
  it.each(todas)('%s, con la valla «%s»: lo raro puede llegar si se ha visto alguna vez', (prueba, valla) => {
    const puede = historias(prueba, valla).some((llegadas) => saleLoRaro(prueba, llegadas));
    expect(puede).toBe(MEDIDAS[prueba][valla] > 0);
  });

  it.each(todas)('%s, con la valla «%s»: no hace nada que las reglas prohíban', (prueba, valla) => {
    for (const llegadas of historias(prueba, valla)) {
      const visto = loQueHaVisto(prueba, llegadas);
      expect(loImpide(prueba, valla, visto, quienPasaAntes(prueba, llegadas))).toBeNull();
      expect(permite(prueba, valla, visto)).toBe(true);
    }
  });

  it('sin vallas, las cuatro peticiones pueden llegar en cualquier orden', () => {
    expect(historias('aviso', 'ninguna')).toHaveLength(24);
    expect(historias('aviso', 'bloque')).toHaveLength(24);
    expect(historias('aviso', 'gpu')).toHaveLength(6);
    expect(historias('dos-veces', 'ninguna')).toHaveLength(3);
  });

  it('las cifras son las que midió el programa del capítulo', () => {
    const { pasos }: { pasos: readonly { id: string; salida: string }[] } = JSON.parse(
      readFileSync(TABLA, 'utf8'),
    );
    const salida = pasos.find(({ id }) => id === 'tabla')?.salida ?? '';
    expect(salida).toContain(`de ${VECES}`);
    for (const prueba of TODAS) {
      const renglon = salida.split('\n').find((uno) => uno.startsWith(prueba.replace('-', ' ')));
      expect(renglon?.match(/\d+/gu)?.map(Number)).toEqual(VALLAS.map((valla) => MEDIDAS[prueba][valla]));
    }
  });
});
