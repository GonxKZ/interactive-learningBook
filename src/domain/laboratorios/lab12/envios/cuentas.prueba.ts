import { describe, expect, it } from 'vitest';
import { cuando, final, motor } from './_pruebas/historia.ts';
import { plan } from './_pruebas/juguete.ts';
import { aLaVez, carrilMasOcupado, delProcesador, ocupado, trabajoDe, unoTrasOtro } from './cuentas.ts';

const uno = final(plan({ bytes: 100_000 }));
const dos = final(plan({ bytes: 200_192, trozos: 2, streams: [1, 2], espera: 'por-evento', usar: true }));

describe('las cuentas de la línea de tiempo', () => {
  it('suma lo que ha trabajado cada motor', () => {
    expect([ocupado(uno, 'ida'), ocupado(uno, 'calculo'), ocupado(uno, 'vuelta')]).toEqual([
      11_000, 2000, 11_000,
    ]);
    expect(unoTrasOtro(uno)).toBe(24_000);
    expect(carrilMasOcupado(uno)).toBe(11_000);
    expect(ocupado(dos, 'vuelta')).toBeCloseTo(11_513.92 + 11_009.6, 6);
    expect(carrilMasOcupado(dos)).toBeCloseTo(11_513.92 + 11_009.6, 6);
  });

  it('cuenta también lo que lleva el que está en marcha', () => {
    const aMedias = cuando(plan({ bytes: 100_000 }), ({ turno }) => turno === 3);
    expect(aMedias.ahora).toBe(6000);
    expect(ocupado(aMedias, 'ida')).toBe(3000);
    expect(trabajoDe(aMedias, 'ida')).toEqual([{ desde: 3000, hasta: null }]);
  });

  it('con un solo trozo nunca trabajan dos motores a la vez', () => {
    expect(aLaVez(uno, 1)).toBe(24_000);
    expect(aLaVez(uno, 2)).toBe(0);
  });

  it('con dos streams, mide los ratos en que coinciden dos y los que coinciden tres', () => {
    // El primer cálculo coincide con la segunda subida; las dos copias, 1008,64 ns; el segundo cálculo, con la bajada.
    expect(aLaVez(dos, 2)).toBeCloseTo(2000.96 + 1008.64 + 2000.96, 6);
    expect(aLaVez(dos, 3)).toBe(0);
    const solapado = final(
      plan({ bytes: 500_480, trozos: 5, streams: [1, 2, 3, 4, 5], calculo: 'pesado', espera: 'al-final' }),
    );
    expect(aLaVez(solapado, 3)).toBeGreaterThan(0);
    expect(aLaVez(solapado, 3)).toBeLessThan(aLaVez(solapado, 2));
    expect(aLaVez(solapado, 2)).toBeLessThan(aLaVez(solapado, 1));
  });

  it('reparte el tiempo del procesador entre lo que ha hecho', () => {
    expect(delProcesador(uno)).toEqual({ llama: 6000, llena: 0, vacia: 0, usa: 0, espera: 32_000 });
    const paginable = final(plan({ memoria: 'paginable', bytes: 25_000 }));
    expect(delProcesador(paginable)).toEqual({
      llama: 6200,
      llena: 1250,
      vacia: 2500,
      usa: 0,
      espera: 2500 + 5300 + 2500,
    });
    expect(delProcesador(dos).usa).toBeCloseTo(2 * 10_109.6, 6);
  });

  it('cuenta lo que tiene entre manos, y nada más cuando ha terminado', () => {
    const parado = cuando(plan({ bytes: 100_000 }), ({ ahora }) => ahora === 14_000);
    expect(delProcesador(parado).espera).toBe(8000);
    expect(delProcesador(motor.iniciar(plan())).llama).toBe(0);
  });
});
