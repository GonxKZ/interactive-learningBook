import { describe, expect, it } from 'vitest';
import { hallazgo } from './_pruebas/hallazgos.ts';
import { MAXIMO_DE_RECIENTES, escribirRecientes, leerRecientes, recordar } from './recientes.ts';

const TLB = { elemento: 'termino:tlb', titulo: 'TLB', contexto: 'Término' } as const;
const CPU = { elemento: 'lamina:lam-cpu', titulo: 'La CPU', contexto: 'Lámina' } as const;

describe('lo último que se buscó', () => {
  it('va delante, y sin repetirse', () => {
    const elegido = hallazgo('termino:tlb', { titulo: 'TLB', contexto: 'Término' });
    expect(recordar([], elegido)).toEqual([TLB]);
    expect(recordar([CPU, TLB], elegido)).toEqual([TLB, CPU]);
  });

  it('solo se recuerdan unos pocos', () => {
    let recientes = recordar([], hallazgo('termino:t0'));
    for (let i = 1; i < 20; i += 1) recientes = recordar(recientes, hallazgo(`termino:t${i}`));
    expect(recientes).toHaveLength(MAXIMO_DE_RECIENTES);
    expect(recientes[0]?.elemento).toBe('termino:t19');
  });

  it('se guarda y se recupera igual', () => {
    expect(leerRecientes(escribirRecientes([TLB, CPU]))).toEqual([TLB, CPU]);
  });

  it('lo que no se entiende no cuenta', () => {
    expect(leerRecientes(null)).toEqual([]);
    expect(leerRecientes('{')).toEqual([]);
    expect(leerRecientes('null')).toEqual([]);
    expect(leerRecientes('{"elemento":"termino:tlb"}')).toEqual([]);
    const mezclados = [
      TLB,
      null,
      3,
      { ...CPU, titulo: 7 },
      { ...CPU, contexto: null },
      { ...CPU, elemento: 'x:y' },
    ];
    expect(leerRecientes(JSON.stringify(mezclados))).toEqual([TLB]);
  });

  it('ni entran más de los que caben aunque lo guardado los traiga', () => {
    const muchos = Array.from({ length: 30 }, (_, i) => ({ ...TLB, elemento: `termino:t${i}` }));
    expect(leerRecientes(JSON.stringify(muchos))).toHaveLength(MAXIMO_DE_RECIENTES);
  });
});
