import { describe, expect, it } from 'vitest';
import { pieza } from './_pruebas/nucleo.ts';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia, Pieza } from './anatomia.ts';
import { defectosDeUniones, materialDe, ordenDeDespiece } from './desmontar.ts';
import type { TipoDeUnion, Union } from './union.ts';

const a = (otra: string, con: TipoDeUnion = 'apoyo'): { readonly union: Union } => ({
  union: { a: otra, con, explicacion: `Se apoya en ${otra}.` },
});
const de = (...piezas: readonly Pieza[]): Anatomia => ({ piezas, relaciones: [], recorridos: [] });
const orden = (vista: string | null, ...piezas: readonly Pieza[]) =>
  ordenDeDespiece(indexarAnatomia(de(...piezas)), vista);

describe('materialDe', () => {
  it('es el suyo, el de la más cercana de sus madres que lo diga o papel', () => {
    const piezas = [
      pieza('chip', null, { material: 'silicio' }),
      pieza('chip/via', 'chip', { material: 'cobre' }),
      pieza('chip/via/pared', 'chip/via'),
      pieza('chip/celda', 'chip'),
      pieza('idea'),
    ];
    const indice = indexarAnatomia(de(...piezas));
    expect(piezas.map((una) => materialDe(una, indice))).toEqual([
      'silicio',
      'cobre',
      'cobre',
      'silicio',
      'papel',
    ]);
  });
});

describe('ordenDeDespiece', () => {
  it('sale antes lo que no sujeta a nadie, y entre iguales lo primero de la leyenda', () => {
    expect(
      orden(
        null,
        pieza('placa'),
        pieza('chip', null, a('placa')),
        pieza('tapa', null, a('chip')),
        pieza('caja'),
      ),
    ).toEqual(['tapa', 'chip', 'placa', 'caja']);
  });

  it('ir cogida a la madre no retrasa a nadie, y solo cuentan las partes de esa vista', () => {
    const piezas = [
      pieza('placa'),
      pieza('placa/chip', 'placa', a('placa')),
      pieza('placa/chip/celda', 'placa/chip'),
      pieza('placa/borde', 'placa', a('placa/chip')),
    ];
    expect(orden('placa', ...piezas)).toEqual(['placa/borde', 'placa/chip']);
    expect(orden(null, ...piezas)).toEqual(['placa']);
    expect(orden('placa/borde', ...piezas)).toEqual([]);
  });

  it('con un círculo, que es un error, salen todas igualmente', () => {
    expect(orden(null, pieza('uno', null, a('dos')), pieza('dos', null, a('uno')))).toEqual(['uno', 'dos']);
  });
});

describe('defectosDeUniones', () => {
  it('ninguno si cada una va cogida a su madre o a una hermana', () => {
    expect(
      defectosDeUniones(
        de(
          pieza('m'),
          pieza('m/a', 'm', a('m')),
          pieza('m/b', 'm', a('m/a', 'pestaña')),
          pieza('n', null, a('m')),
        ),
      ),
    ).toEqual([]);
  });

  it('avisa de la que va cogida a nadie, a sí misma o a una de otra familia', () => {
    expect(defectosDeUniones(de(pieza('m', null, a('x'))))).toEqual(['«m» va cogida a «x», que no existe']);
    expect(defectosDeUniones(de(pieza('m', null, a('m'))))).toEqual([
      '«m» va cogida a «m», que no es ni su madre ni su hermana',
    ]);
    expect(defectosDeUniones(de(pieza('m'), pieza('m/a', 'm'), pieza('n', null, a('m/a'))))).toEqual([
      '«n» va cogida a «m/a», que no es ni su madre ni su hermana',
    ]);
  });

  it('avisa de las que se sujetan en círculo, y no de la que cuelga de ellas', () => {
    expect(
      defectosDeUniones(de(pieza('a', null, a('b')), pieza('b', null, a('a')), pieza('c', null, a('a')))),
    ).toEqual([
      '«a» acaba cogida a sí misma: no habría por dónde empezar a desmontar',
      '«b» acaba cogida a sí misma: no habría por dónde empezar a desmontar',
    ]);
  });

  it('avisa del papel que no une papel, por los dos lados, y de lo que no se explica', () => {
    const cobre = { material: 'cobre' } as const;
    const malo = '«b» y «a» se unen con «cajón», que es de papel, y no lo son las dos';
    expect(defectosDeUniones(de(pieza('a', null, cobre), pieza('b', null, a('a', 'cajón'))))).toEqual([malo]);
    expect(defectosDeUniones(de(pieza('a'), pieza('b', null, { ...cobre, ...a('a', 'cajón') })))).toEqual([
      malo,
    ]);
    const callada = { union: { a: 'a', con: 'soldadura', explicacion: ' ' } } as const;
    expect(defectosDeUniones(de(pieza('a', null, cobre), pieza('b', null, callada)))).toEqual([
      '«b» no dice qué la une a «a»',
    ]);
  });
});
