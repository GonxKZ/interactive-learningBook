import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import { ajustes } from './ajustes.ts';
import { carrilesDe } from './geometria.ts';

const UNA_C: Configuracion = { texto: 'abacabacabab', patron: 'abacabab', conHorspool: true };

function tras(pasos: number): Estado {
  let estado = motor.iniciar(UNA_C);
  for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'mirar' }));
  return estado;
}

describe('lo que se ve en cada carril', () => {
  it('lo que falla, y después lo que se sabía sin mirarlo', () => {
    const [, kmp] = carrilesDe(tras(8), tras(7));
    expect(kmp?.patron.map(({ como }) => como)).toEqual([...Array<string>(7).fill('casaba'), 'falla']);
    const [, despues] = carrilesDe(tras(9), tras(8));
    expect(despues?.patron.map(({ como }) => como)).toEqual([
      'sabida',
      'sabida',
      'sabida',
      'casa',
      ...Array<string>(4).fill('sin-mirar'),
    ]);
    expect(despues).toMatchObject({ sitioDeAntes: 0, sitio: 4 });
  });

  it('las letras de Horspool casan desde el final', () => {
    const vela: Configuracion = { texto: 'vela', patron: 'vela', conHorspool: true };
    const uno = motor.reducir(motor.iniciar(vela), { tipo: 'mirar' }).estado;
    const [, , horspool] = carrilesDe(motor.reducir(uno, { tipo: 'mirar' }).estado, uno);
    expect(horspool?.patron.map(({ como }) => como)).toEqual(['sin-mirar', 'sin-mirar', 'casa', 'casaba']);
  });

  it('solo KMP lleva la tabla, con un signo menos de verdad', () => {
    const [ingenua, kmp] = carrilesDe(tras(0), null);
    expect(ingenua?.patron.every(({ quedan }) => quedan === null)).toBe(true);
    expect(kmp?.patron.map(({ quedan }) => quedan)).toEqual(['−1', '0', '0', '1', '0', '1', '2', '3']);
  });

  it('sobre la letra que se mira cae una chapa más', () => {
    const [, kmp] = carrilesDe(tras(9), tras(8));
    expect(kmp?.texto[7]).toEqual({ id: 'kmp/letra-7', letra: 'c', veces: 2, ahora: 'casa' });
    expect(kmp?.texto[8]?.ahora).toBeUndefined();
  });
});

describe('lo que se escribe', () => {
  const poner = (id: string, valor: string): unknown => {
    const ajuste = ajustes.find((uno) => uno.id === id);
    return ajuste?.clase === 'texto' ? ajuste.poner(UNA_C, valor) : null;
  };

  it('vale lo que cabe', () => {
    expect(poner('texto', 'el mar y la mar')).toMatchObject({ texto: 'el mar y la mar' });
    expect(poner('patron', 'mar')).toMatchObject({ patron: 'mar' });
  });

  it.each([
    ['texto', 'x'.repeat(21), 'Caben 20 letras, y hay 21.'],
    ['texto', 'corto', 'El texto tiene que medir al menos lo que el patrón.'],
    ['patron', '', 'Escribe al menos una letra.'],
    ['patron', 'nueve123x', 'Caben 8 letras, y hay 9.'],
  ])('en «%s», «%s» no vale', (id, valor, error) => {
    expect(poner(id, valor)).toEqual({ error });
  });
});
