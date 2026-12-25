import { describe, expect, it } from 'vitest';
import { enlacesDe, mesaDeLaPruebaDeTornasol, porQueNo } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import { TODAS, VALLAS } from './reglas.ts';
import { saleLoRaro } from './tarjeta.ts';

const { motor, escenarios } = mesaDeLaPruebaDeTornasol;

const tras = (configuracion: Configuracion, acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));

/** Hasta el final, sin que nadie toque nada. */
function solo(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado;
}

describe('si nadie toca nada', () => {
  it('sin valla sale lo raro del aviso: llega el aviso, lo leen, leen el dato y al final llega el dato', () => {
    const { llegadas } = solo({ prueba: 'aviso', valla: 'ninguna' });
    expect(llegadas).toEqual(['uno/segunda', 'otro/primera', 'otro/segunda', 'uno/primera']);
  });

  it('con una valla de GPU llegan primero las de un hilo y después las del otro', () => {
    const { llegadas } = solo({ prueba: 'cruce', valla: 'gpu' });
    expect(llegadas).toEqual(['uno/primera', 'uno/segunda', 'otro/primera', 'otro/segunda']);
  });
});

describe('las vallas se enlazan', () => {
  it('con `acq_rel`, cuando un hilo ha leído lo que el otro escribió detrás de la suya', () => {
    expect(enlacesDe(solo({ prueba: 'aviso', valla: 'gpu' }))).toEqual([{ antes: 'uno', despues: 'otro' }]);
    const sinVerlo = tras({ prueba: 'aviso', valla: 'gpu' }, [
      { tipo: 'llega', cual: 'otro/primera' },
      { tipo: 'llega', cual: 'uno/primera' },
    ]);
    expect(enlacesDe(sinVerlo)).toEqual([]);
  });

  it('en el cruce, solo con `seq_cst`, y en el orden en que han llegado', () => {
    expect(enlacesDe(solo({ prueba: 'cruce', valla: 'gpu' }))).toEqual([]);
    expect(enlacesDe(solo({ prueba: 'cruce', valla: 'gpu-sc' }))).toEqual([
      { antes: 'uno', despues: 'otro' },
    ]);
    const alReves = tras({ prueba: 'cruce', valla: 'gpu-sc' }, [
      { tipo: 'llega', cual: 'otro/primera' },
      { tipo: 'llega', cual: 'uno/primera' },
    ]);
    expect(enlacesDe(alReves)).toEqual([{ antes: 'otro', despues: 'uno' }]);
    expect(porQueNo(alReves)?.camino.at(0)).toBe('otro/primera');
  });

  it('la de bloque no enlaza nada, ni hay enlace hasta que las dos se cumplen', () => {
    expect(enlacesDe(solo({ prueba: 'aviso', valla: 'bloque' }))).toEqual([]);
    expect(enlacesDe(motor.iniciar({ prueba: 'cruce', valla: 'gpu-sc' }))).toEqual([]);
    expect(
      enlacesDe(tras({ prueba: 'cruce', valla: 'gpu-sc' }, [{ tipo: 'llega', cual: 'uno/primera' }])),
    ).toEqual([]);
  });
});

describe('lo que no puede ser', () => {
  const inicial = motor.iniciar({ prueba: 'aviso', valla: 'gpu' });

  it('la segunda no llega antes de que la valla la deje salir', () => {
    const { estado, sucesos } = motor.reducir(inicial, { tipo: 'llega', cual: 'uno/segunda' });
    expect(estado).toBe(inicial);
    expect(sucesos).toEqual([{ tipo: 'espera', cual: 'uno/segunda', por: 'valla' }]);
    expect(motor.examinar(inicial, 'uno/segunda')).toMatchObject({
      valor: 'detenida por la valla',
      relaciones: [{ tipo: 'apunta' }, { tipo: 'espera', hacia: 'uno/valla' }],
    });
  });

  it('dos lecturas de la misma variable llegan como salieron, sin ninguna valla', () => {
    const dos = motor.iniciar({ prueba: 'dos-veces', valla: 'ninguna' });
    expect(motor.reducir(dos, { tipo: 'llega', cual: 'otro/segunda' }).sucesos).toEqual([
      { tipo: 'espera', cual: 'otro/segunda', por: 'delante' },
    ]);
    expect(motor.reducir(dos, { tipo: 'llega', cual: 'uno/segunda' }).sucesos).toEqual([
      { tipo: 'no-existe', cual: 'uno/segunda' },
    ]);
  });

  it('una petición no llega dos veces', () => {
    const una = tras({ prueba: 'aviso', valla: 'ninguna' }, [{ tipo: 'llega', cual: 'otro/primera' }]);
    expect(motor.reducir(una, { tipo: 'llega', cual: 'otro/primera' })).toEqual({
      estado: una,
      sucesos: [{ tipo: 'ya-estaba', cual: 'otro/primera' }],
    });
  });
});

describe('al cambiar de prueba o de valla', () => {
  it('llegan las cuatro de golpe, buscando lo raro', () => {
    const antes = motor.iniciar({ prueba: 'cruce', valla: 'ninguna' });
    const conBloque = motor.reducir(antes, { tipo: 'valla', valla: 'bloque' });
    expect(conBloque.estado.llegadas).toHaveLength(4);
    expect(conBloque.sucesos).toEqual([{ tipo: 'lanza', prueba: 'cruce', valla: 'bloque', raro: true }]);
    const conGpu = motor.reducir(conBloque.estado, { tipo: 'valla', valla: 'gpu' });
    expect(conGpu.sucesos).toEqual([{ tipo: 'lanza', prueba: 'cruce', valla: 'gpu', raro: false }]);
    const otra = motor.reducir(conBloque.estado, { tipo: 'prueba', prueba: 'adelanto' });
    expect(otra.estado).toMatchObject({ prueba: 'adelanto', valla: 'bloque' });
    expect(saleLoRaro('adelanto', otra.estado.llegadas)).toBe(true);
  });

  it('se pueden volver a mandar, y nada ha llegado', () => {
    const { estado } = motor.reducir(solo({ prueba: 'aviso', valla: 'gpu' }), { tipo: 'repite' });
    expect(estado).toEqual(motor.iniciar({ prueba: 'aviso', valla: 'gpu' }));
  });
});

describe('las casillas de las vallas', () => {
  const valores = (prueba: Configuracion['prueba']) =>
    VALLAS.map(
      (valla) => motor.examinar(motor.iniciar({ prueba, valla: 'ninguna' }), `casos/${valla}`)?.valor,
    );

  it('dicen cuántas veces salió y si se permite', () => {
    expect(valores('cruce')).toEqual([
      '1\u202F418, permitido',
      '711, permitido',
      '0, permitido',
      '0, prohibido',
    ]);
    expect(valores('aviso')).toEqual(['373, permitido', '51, permitido', '0, prohibido', '0, prohibido']);
    expect(valores('dos-veces')).toEqual(Array.from(VALLAS, () => '0, prohibido'));
  });

  it('todas las escenas empiezan sin que haya llegado nada', () => {
    for (const { configuracion } of escenarios) expect(motor.iniciar(configuracion).llegadas).toEqual([]);
    expect(
      TODAS.every((prueba) => escenarios.some(({ configuracion }) => configuracion.prueba === prueba)),
    ).toBe(true);
  });
});
