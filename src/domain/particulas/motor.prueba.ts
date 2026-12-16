import { describe, expect, it } from 'vitest';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import { crearMotorParticulas } from './motor.ts';

describe('motor de partículas (contrato Motor)', () => {
  const motor = crearMotorParticulas();

  it('inicia, avanza, reinicia, cambia de versión y respeta todos los invariantes', () => {
    const inicial = motor.iniciar({ cuantas: 16, semilla: 2026, version: 'P1' });
    expect(inicial.caja.paso).toBe(0);
    for (const inv of motor.invariantes) expect(inv.seCumple(inicial)).toBe(true);

    const siguienteAccion = motor.siguiente(inicial);
    expect(siguienteAccion).toEqual({ tipo: 'avanzar' });

    const paso1 = motor.reducir(inicial, { tipo: 'avanzar' });
    expect(paso1.estado.caja.paso).toBe(1);
    expect(paso1.sucesos.length).toBeGreaterThan(0);
    expect(motor.narrar(paso1.sucesos[0] ?? { tipo: 'reinicio', semilla: 0, cuantas: 1 }).texto).toContain(
      'Paso 1',
    );
    for (const inv of motor.invariantes) expect(inv.seCumple(paso1.estado)).toBe(true);

    const cambio = motor.reducir(paso1.estado, { tipo: 'cambiar-version', version: 'P6' });
    expect(cambio.estado.version).toBe('P6');
    expect(motor.narrar(cambio.sucesos[0] ?? { tipo: 'reinicio', semilla: 0, cuantas: 1 }).texto).toContain(
      'P6',
    );

    const reinicio = motor.reducir(cambio.estado, { tipo: 'reiniciar' });
    expect(reinicio.estado.caja.paso).toBe(0);
    expect(reinicio.estado.huella).toBe(inicial.huella);
    expect(motor.narrar(reinicio.sucesos[0] ?? { tipo: 'ignorado', motivo: '' }).texto).toContain(
      'reiniciada',
    );
  });

  it('explica P0 y P10 al avanzar y cambia de partícula seleccionada', () => {
    const p0 = motor.iniciar({ cuantas: 8, semilla: 5, version: 'P0' });
    const p0Paso = motor.reducir(p0, { tipo: 'avanzar' });
    expect(p0Paso.estado.caja.paso).toBe(1);

    const p10 = motor.iniciar({ cuantas: 8, semilla: 5, version: 'P10' });
    const p10Paso = motor.reducir(p10, { tipo: 'avanzar' });
    expect(p10Paso.estado.caja.paso).toBe(1);

    const sel = motor.reducir(p10Paso.estado, { tipo: 'seleccionar', idParticula: 3 });
    expect(sel.estado.seleccionada).toBe(3);
    expect(motor.narrar(sel.sucesos[0] ?? { tipo: 'ignorado', motivo: '' }).texto).toContain('partícula 3');
    const quitar = motor.reducir(sel.estado, { tipo: 'seleccionar', idParticula: null });
    expect(quitar.estado.seleccionada).toBeNull();
    expect(motor.narrar(quitar.sucesos[0] ?? { tipo: 'ignorado', motivo: '' }).texto).toContain('quitado');
    const invalida = motor.reducir(sel.estado, { tipo: 'seleccionar', idParticula: 999 });
    expect(invalida.estado.seleccionada).toBe(3);
    expect(motor.narrar(invalida.sucesos[0] ?? { tipo: 'reinicio', semilla: 0, cuantas: 1 }).texto).toContain(
      'No existe',
    );
  });

  it('exponiendo piezas vivas deja seguir una partícula hasta su celda y sus bits IEEE 754', () => {
    const inicial = motor.iniciar({ cuantas: 16, semilla: 2026, version: 'P6' });
    const paso1 = motor.reducir(inicial, { tipo: 'avanzar' }).estado;

    expect(motor.piezas(paso1)).toEqual(['caja', 'rejilla']);
    const caja = motor.examinar(paso1, 'caja');
    expect(caja?.nombre).toBe('Caja de partículas');
    expect(caja?.valor).toContain(paso1.huella.slice(0, 12));

    const rejilla = motor.examinar(paso1, 'rejilla');
    expect(rejilla?.partes).toContain('celda-0');

    const celda0 = motor.examinar(paso1, 'celda-0');
    expect(celda0?.padre).toBe('rejilla');

    const antes = motor.examinar(inicial, 'particula-0');
    const despues = motor.examinar(paso1, 'particula-0');
    expect(antes?.nombre).toBe('Partícula 0');
    expect(despues?.cifras?.some((c) => c.nombre === 'x (bits)')).toBe(true);
    expect(haCambiado(antes, despues)).toBe(true);

    expect(motor.examinar(paso1, 'pieza-inexistente')).toBeNull();
    expect(motor.examinar(paso1, 'particula-999')).toBeNull();
    expect(motor.examinar(paso1, 'celda-999')).toBeNull();
    expect(motor.examinar(inicial, 'rejilla')?.valor).toContain('0 de');
    expect(motor.examinar(inicial, 'celda-0')?.valor).toContain('sin ordenar');

    // En una caja con celdas vacías también se puede inspeccionar una celda sin partículas.
    const dispersa = motor.reducir(motor.iniciar({ cuantas: 16, semilla: 0, version: 'P1' }), {
      tipo: 'avanzar',
    }).estado;
    const vacia = dispersa.caja.rejilla?.histograma.findIndex((n) => n === 0) ?? -1;
    if (vacia >= 0) {
      expect(motor.examinar(dispersa, `celda-${vacia}`)?.valor).toContain('0 partículas');
    }
  });

  it('soporta horizonte opcional y se detiene al alcanzarlo', () => {
    const acotado = motor.iniciar({ cuantas: 4, semilla: 1, version: 'P1', limitePasos: 2 });
    const p1 = motor.reducir(acotado, { tipo: 'avanzar' }).estado;
    const p2 = motor.reducir(p1, { tipo: 'avanzar' }).estado;
    expect(motor.siguiente(p1)).toEqual({ tipo: 'avanzar' });
    expect(motor.siguiente(p2)).toBeNull();
    expect(motor.momento?.(p2)).toBe(2);
  });
});
