/** La barra es lo que se da o lo que va a llegar, y la ranura, lo que se pide. Se comprueba la geometría, que es la regla. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-varianza/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-varianza/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
const el = (id: string): Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }> => {
  const solido = solidos.find((uno) => uno.id === id);
  if (solido === undefined || !('mide' in solido) || solido.forma === 'vaso')
    throw new RangeError(`No hay «${id}»`);
  return solido;
};
const dicho = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join('');
const GRUPOS = { 'pasa-igual': '≥', 'solo-el-mismo': '=', 'al-reves': '≤' } as const;
const DE_GRUPO = ['pasa-igual', 'solo-el-mismo', 'al-reves'] as const;

describe('los casos', () => {
  it('están los siete de la ficha, cada uno en la mesa de su grupo y con su nombre', () => {
    for (const { id, padre, nombre } of lamina.piezas) {
      if (padre === null) continue;
      const ficha = el(id);
      expect(nombre.replaceAll('`', '')).toContain(dicho(ficha));
      const signo = el(`signo/${padre}`);
      expect(Math.abs(ficha.en[2] - signo.en[2]), id).toBeLessThan(0.1);
    }
  });

  it('cada grupo lleva su signo, y se lee de atrás adelante como en la ficha', () => {
    const signos = DE_GRUPO.map((grupo) => el(`signo/${grupo}`));
    expect(signos.map(dicho)).toEqual(DE_GRUPO.map((grupo) => GRUPOS[grupo]));
    expect(signos.map(({ en }) => en[2])).toEqual(signos.map(({ en }) => en[2]).toSorted((a, b) => a - b));
  });
});

describe('las ranuras', () => {
  const ranura = (grupo: string): Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }> =>
    el(`ranura/${grupo}/delante`);

  it('la barra larga es más larga que las tres', () => {
    for (const grupo of DE_GRUPO)
      expect(el(`barra/${grupo}`).mide[0]).toBeGreaterThan(ranura(grupo).mide[0] + 3);
  });

  it('solo tiene tope la de en medio, y la barra se queda montada en él', () => {
    expect(solidos.filter(({ id }) => id.endsWith('/tope')).map(({ id }) => id)).toEqual([
      'ranura/solo-el-mismo/tope',
    ]);
    expect(el('barra/solo-el-mismo').giro?.[2]).toBeGreaterThan(4);
    for (const grupo of ['pasa-igual', 'al-reves'])
      expect(el(`barra/${grupo}`).giro ?? [0, 0, 0]).toEqual([0, 0, 0]);
  });

  it('en verde va lo que se da: la barra en las dos primeras, y la función con su ranura en la última', () => {
    const verde = (id: string): boolean => el(id).material === 'laca';
    expect(DE_GRUPO.map((grupo) => verde(`barra/${grupo}`))).toEqual([true, true, false]);
    expect(DE_GRUPO.map((grupo) => verde(`ranura/${grupo}/delante`))).toEqual([false, false, true]);
    expect(DE_GRUPO.map((grupo) => verde(`pide/${grupo}`))).toEqual([false, false, true]);
    expect(dicho(el('pide/al-reves'))).toBe("fn(&'a str)");
  });
});

it('en cada paso se enciende su pieza, y a medias la barra de su grupo', () => {
  for (const { id, pasos } of lamina.recorridos ?? [])
    for (const [i, { pieza }] of pasos.entries()) {
      const paso = montaje(estadoDelPaso(id, i)).solidos;
      expect(paso.find((uno) => uno.id === pieza)?.luz, pieza).toBe(1);
      const grupo = lamina.piezas.find((una) => una.id === pieza)?.padre ?? '';
      expect(paso.find((uno) => uno.id === `barra/${grupo}`)?.luz).toBeGreaterThan(0.2);
      expect(paso.filter((uno) => uno.id.startsWith('barra/') && (uno.luz ?? 0) > 0)).toHaveLength(1);
    }
});
