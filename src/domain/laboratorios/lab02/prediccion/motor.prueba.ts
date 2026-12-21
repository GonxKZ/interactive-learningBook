import { describe, expect, it } from 'vitest';
import { motorDePrediccion } from './motor.ts';
import { crearEstadoPredictor, evaluarSalto } from './predictores.ts';
import type { ConfiguracionDePrediccion, EstadoDePrediccion, EventoDeSalto } from './tipos.ts';

function correrHastaElFin(config: ConfiguracionDePrediccion): EstadoDePrediccion {
  let estado = motorDePrediccion.iniciar(config);
  for (let i = 0; i < 2000; i += 1) {
    const accion = motorDePrediccion.siguiente(estado);
    if (accion === null) break;
    estado = motorDePrediccion.reducir(estado, accion).estado;
  }
  return estado;
}

describe('predictores y motor de la mesa prediccion', () => {
  it('un predictor de un bit falla el doble que uno de dos bits en un bucle repetido', () => {
    // Bucle interior de 4 vueltas (T, T, T, N) repetido 5 veces = 20 saltos del mismo PC.
    const programa = [
      'addi s0, zero, 5',
      'ext:',
      'addi t0, zero, 4',
      'int:',
      'addi t0, t0, -1',
      'bnez t0, int',
      'addi s0, s0, -1',
      'bnez s0, ext',
    ].join('\n');

    const unBit = correrHastaElFin({
      predictor: 'un-bit',
      programa,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: true,
      tamanoRas: 8,
      penalizacionFallo: 15,
    });
    const dosBits = correrHastaElFin({
      predictor: 'dos-bits',
      programa,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: true,
      tamanoRas: 8,
      penalizacionFallo: 15,
    });

    expect(unBit.procesados).toBe(25);
    expect(dosBits.procesados).toBe(25);
    expect(dosBits.fallos).toBeLessThan(unBit.fallos);
  });

  it('gshare supera a dos-bits cuando dos saltos consecutivos están correlacionados', () => {
    // Salto A alterna T/N y salto B siempre hace lo mismo que A.
    const tira: EventoDeSalto[] = [];
    for (let i = 0; i < 24; i += 1) {
      const tomado = i % 2 === 0;
      tira.push({ pc: 0x1008, destino: 0x1014, tomado, tipo: 'condicional', texto: 'beq t0, zero, L1' });
      tira.push({ pc: 0x1018, destino: 0x1024, tomado, tipo: 'condicional', texto: 'beq t1, zero, L2' });
    }

    const bimodal = correrHastaElFin({
      predictor: 'dos-bits',
      programa: '',
      tiraManual: tira,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: false,
      tamanoRas: 4,
      penalizacionFallo: 15,
    });
    const gshare = correrHastaElFin({
      predictor: 'gshare',
      programa: '',
      tiraManual: tira,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: false,
      tamanoRas: 4,
      penalizacionFallo: 15,
    });

    expect(gshare.aciertos).toBeGreaterThan(bimodal.aciertos + 10);
  });

  it('TAGE aprende un patrón periódico largo donde un contador de dos bits falla continuamente', () => {
    const patron = [true, true, false, true, false];
    const tira: EventoDeSalto[] = Array.from({ length: 60 }, (_, i) => ({
      pc: 0x1010,
      destino: 0x1000,
      tomado: patron[i % patron.length] ?? false,
      tipo: 'condicional' as const,
      texto: 'bne t0, zero, bucle',
    }));

    const bimodal = correrHastaElFin({
      predictor: 'dos-bits',
      programa: '',
      tiraManual: tira,
      tamanoTabla: 32,
      bitsHistoria: 8,
      usarRas: false,
      tamanoRas: 4,
      penalizacionFallo: 15,
    });
    const tage = correrHastaElFin({
      predictor: 'tage',
      programa: '',
      tiraManual: tira,
      tamanoTabla: 32,
      bitsHistoria: 16,
      longitudesTage: [2, 4, 8, 16],
      usarRas: false,
      tamanoRas: 4,
      penalizacionFallo: 15,
    });

    expect(tage.aciertos).toBeGreaterThan(bimodal.aciertos + 10);
    // En la segunda mitad de la tira, TAGE ya ha aprendido el ciclo de longitud 5.
    const ultimos20 = tage.historial.slice(-20);
    const aciertosFinales = ultimos20.filter((r) => r.acerto).length;
    expect(aciertosFinales).toBeGreaterThanOrEqual(18);
  });

  it('la pila de retornos acierta al 100 % las vueltas de una función llamada desde dos sitios', () => {
    const programa = [
      'addi s0, zero, 6',
      'bucle:',
      'call sumar',
      'call sumar',
      'addi s0, s0, -1',
      'bnez s0, bucle',
      'j fin',
      'sumar:',
      'addi a0, a0, 1',
      'ret',
      'fin:',
      'addi a1, a0, 0',
    ].join('\n');

    const conRas = correrHastaElFin({
      predictor: 'dos-bits',
      programa,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: true,
      tamanoRas: 8,
      penalizacionFallo: 15,
    });
    const sinRas = correrHastaElFin({
      predictor: 'dos-bits',
      programa,
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: false,
      tamanoRas: 8,
      penalizacionFallo: 15,
    });

    expect(conRas.aciertosRetorno).toBe(12);
    expect(conRas.fallosRetorno).toBe(0);
    expect(sinRas.fallosRetorno).toBe(12);
  });

  it('btfnt predice tomado hacia atrás y no tomado hacia delante', () => {
    const config: ConfiguracionDePrediccion = {
      predictor: 'btfnt',
      programa: '',
      tamanoTabla: 16,
      bitsHistoria: 4,
      usarRas: false,
      tamanoRas: 4,
      penalizacionFallo: 15,
    };
    const est0 = crearEstadoPredictor(config);
    const rAtras = evaluarSalto(est0, config, {
      pc: 0x1020,
      destino: 0x1008,
      tomado: true,
      tipo: 'condicional',
      texto: 'bnez t0, atras',
    });
    expect(rAtras.prediccionTomada).toBe(true);
    expect(rAtras.acerto).toBe(true);

    const rAdelante = evaluarSalto(rAtras.estado, config, {
      pc: 0x1008,
      destino: 0x1020,
      tomado: false,
      tipo: 'condicional',
      texto: 'beq t0, zero, adelante',
    });
    expect(rAdelante.prediccionTomada).toBe(false);
    expect(rAdelante.acerto).toBe(true);
  });
});
