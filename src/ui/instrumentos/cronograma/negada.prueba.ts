import { describe, expect, it } from 'vitest';
import { senalesDe } from '../ins-biestable-paso-a-paso/textos.ts';
import { sinRaya } from './negada.ts';

describe('el nombre de una señal negada', () => {
  it('deja la letra sola y dice que lleva raya', () => {
    expect(sinRaya('Q̄')).toEqual({ letra: 'Q', negada: '' });
    expect(sinRaya('Q')).toEqual({ letra: 'Q', negada: undefined });
    expect(sinRaya('permiso')).toEqual({ letra: 'permiso', negada: undefined });
  });

  it('reconoce las del biestable', () => {
    const negadas = senalesDe({ circuito: 'sr', inversores: 0 }).map(({ nombre }) => sinRaya(nombre).negada);
    expect(negadas).toEqual(['', '', undefined, '']);
  });
});
