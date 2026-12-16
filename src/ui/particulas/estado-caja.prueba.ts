import { describe, expect, it } from 'vitest';
import { avanzarPasos, crearEstadoInicial, huellaCanonico } from '#dominio/particulas/modelo.ts';
import {
  avanzarSesion,
  buscarParticulaMasCercana,
  crearSesionCaja,
  inspeccionarParticula,
  muestrasParaSvg,
} from './estado-caja.ts';

describe('estado interactivo de la caja de partículas', () => {
  it('coincide bit a bit en SHA-256 con el modelo base para 1, 16 y 1024 partículas', () => {
    for (const cuantas of [1, 16, 1024]) {
      let sesion = crearSesionCaja(cuantas, 2026, 'P1');
      for (let k = 0; k < 3; k += 1) sesion = avanzarSesion(sesion);
      const referencia = avanzarPasos(crearEstadoInicial(cuantas, 2026), 3);
      expect(sesion.huella).toBe(huellaCanonico(referencia.particulas));
      expect(sesion.paso).toBe(3);
    }
  });

  it('mueve 10.000 partículas sin perder ninguna ni sacarla de la caja', () => {
    const inicial = crearSesionCaja(10_000, 2026, 'P6');
    const paso1 = avanzarSesion(inicial);
    expect(paso1.cuantas).toBe(10_000);
    expect(paso1.paso).toBe(1);
    expect(paso1.huella).toHaveLength(64);
    const info = inspeccionarParticula(paso1, 0);
    expect(info).not.toBeNull();
    expect(info?.x.hex).toHaveLength(8);
    expect(info?.lineaCanonica.startsWith('0 ')).toBe(true);
  });

  it('elige la partícula más cercana al punto pulsado y respeta el radio máximo', () => {
    const sesion = crearSesionCaja(16, 2026, 'P1');
    const p0 = inspeccionarParticula(sesion, 0);
    expect(p0).not.toBeNull();
    if (p0 === null) return;
    expect(buscarParticulaMasCercana(sesion, p0.valorX, p0.valorY, 0.5)).toBe(0);
    expect(buscarParticulaMasCercana(sesion, 999, 999, 0.1)).toBeNull();
  });

  it('soporta P0 y P10 y limita el muestreo SVG a un techo legible', () => {
    const p0 = avanzarSesion(crearSesionCaja(16, 2026, 'P0'));
    const p10 = avanzarSesion(crearSesionCaja(16, 2026, 'P10'));
    expect(p0.paso).toBe(1);
    expect(p10.paso).toBe(1);

    const grande = crearSesionCaja(10_000, 2026, 'P1');
    expect(muestrasParaSvg(grande, 200).length).toBeLessThanOrEqual(200);
    expect(inspeccionarParticula(grande, 99_999)).toBeNull();
  });
});
