import { describe, expect, it } from 'vitest';
import { explicacionMasLarga } from './sitio.ts';

describe('el sitio de la explicación', () => {
  const corto = { tipo: 'uint8', patron: { bits: 1n, anchura: 8 } } as const;
  const real = { tipo: 'float32', patron: { bits: 0x3f800000n, anchura: 32 } } as const;
  const letra = { tipo: 'utf8', patron: { bits: 0x41n, anchura: 8 } } as const;

  it('cuenta también los tipos que asoman en las lengüetas', () => {
    expect(explicacionMasLarga({ ...corto, editable: false })).toBe(
      'Bit 7, el del signo. Pesa −128, que es −2⁷: en un entero con signo, el primer bit resta. Si fuera 1, el valor sería −127.',
    );
  });

  it('en coma flotante, la más larga es la del bit que deja el exponente entero a unos', () => {
    const quieta = explicacionMasLarga({ ...real, editable: false });
    expect(quieta).toContain('Bit 30, del exponente.');
    expect(quieta).toContain('eso está reservado para el infinito y para NaN');
  });

  it('en un texto que se puede cambiar, cuenta los bytes que no son ningún carácter', () => {
    expect(explicacionMasLarga({ ...letra, editable: false })).toContain('Bit 7, de marca.');
    const cambiable = explicacionMasLarga({ ...letra, editable: true });
    expect(cambiable).toContain('suelto.');
    // La segunda vez sale de lo ya mirado.
    expect(explicacionMasLarga({ ...letra, editable: true })).toBe(cambiable);
  });
});
