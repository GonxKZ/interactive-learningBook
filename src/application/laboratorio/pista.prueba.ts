import { describe, expect, it } from 'vitest';
import { conVentaja, dosHilos, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MotorDeCuenta } from './_pruebas/cuenta.ts';
import { actuarEn, alargar, alinear, empezar, estadoEn } from './pista.ts';

const cuentas = (pista: ReturnType<typeof entera>) => pista.pasos.map(({ estado }) => estado.cuenta);
const entera = (horizonte = 10) =>
  alargar(motorDeCuenta, empezar(motorDeCuenta, dosHilos, dosHilos.configuracion), horizonte, 100);

describe('una historia que se va calculando', () => {
  it('empieza en la partida, sin ningún paso', () => {
    const pista = empezar(motorDeCuenta, conVentaja, conVentaja.configuracion);
    expect(pista.partida.cuenta).toBe(1);
    expect(pista.pasos).toEqual([]);
    expect(pista.cierre).toBe('calculando');
    expect(pista.configuracion).toBe(conVentaja.configuracion);
  });

  it('sigue a la simulación hasta que no queda nada por ocurrir', () => {
    const pista = entera();
    expect(cuentas(pista)).toEqual([1, 2, 3, 4]);
    expect(pista.cierre).toBe('terminada');
    expect(pista.pasos.every(({ propio }) => !propio)).toBe(true);
    expect(pista.pasos[0]?.accion).toEqual({ hilo: 1 });
    expect(pista.pasos[0]?.sucesos).toEqual([{ tipo: 'suma', hilo: 1, cuenta: 1 }]);
  });

  it('se corta en el horizonte si todavía quedaba algo', () => {
    expect(entera(3).cierre).toBe('cortada');
    expect(cuentas(entera(3))).toEqual([1, 2, 3]);
    // Cuatro pasos justos: el horizonte no corta nada, porque la historia ya había acabado.
    expect(entera(4).cierre).toBe('terminada');
    expect(entera(0)).toMatchObject({ pasos: [], cierre: 'cortada' });
  });

  it('se calcula a trozos, y a trozos sale lo mismo que de una vez', () => {
    let pista = empezar(motorDeCuenta, dosHilos, dosHilos.configuracion);
    pista = alargar(motorDeCuenta, pista, 10, 3);
    expect(cuentas(pista)).toEqual([1, 2, 3]);
    expect(pista.cierre).toBe('calculando');
    expect(alargar(motorDeCuenta, pista, 10, 3)).toEqual(entera());
  });

  it('no vuelve a calcular la que ya está cerrada', () => {
    const pista = entera();
    expect(alargar(motorDeCuenta, pista, 10, 5)).toBe(pista);
  });

  it('da el estado de cada paso, y el 0 es la partida', () => {
    const pista = entera();
    expect(estadoEn(pista, 0)).toBe(pista.partida);
    expect(estadoEn(pista, 2)).toBe(pista.pasos[1]?.estado);
    expect(estadoEn(pista, 99)).toBe(pista.pasos[3]?.estado);
    expect(estadoEn(pista, -1)).toBe(pista.partida);
  });
});

describe('una acción del lector', () => {
  it('cambia el futuro desde ese paso y deja el resto por calcular', () => {
    const { pista, procede, sucesos } = actuarEn(motorDeCuenta, entera(), 1, { hilo: 2 });
    expect(procede).toBe(true);
    expect(sucesos).toEqual([{ tipo: 'suma', hilo: 2, cuenta: 2 }]);
    expect(pista.pasos.map(({ accion, propio }) => [accion.hilo, propio])).toEqual([
      [1, false],
      [2, true],
    ]);
    expect(pista.cierre).toBe('calculando');
    const seguida = alargar(motorDeCuenta, pista, 10, 100);
    expect(seguida.pasos.map(({ accion }) => accion.hilo)).toEqual([1, 2, 1, 2]);
    expect(seguida.pasos.map(({ propio }) => propio)).toEqual([false, true, false, false]);
  });

  it('que no procede explica por qué y no toca la historia', () => {
    const antes = entera();
    const { pista, procede, sucesos } = actuarEn(motorDeCuenta, antes, 2, { hilo: 1 });
    expect(procede).toBe(false);
    expect(pista).toBe(antes);
    expect(sucesos).toEqual([{ tipo: 'ya-ha-terminado', hilo: 1 }]);
  });

  it('igual a la que venía después no descarta nada', () => {
    const antes = entera();
    const { pista, procede } = actuarEn(motorDeCuenta, antes, 2, { hilo: 2 });
    expect(procede).toBe(true);
    expect(pista).toBe(antes);
  });
});

describe('dos historias a la vez', () => {
  const sinReloj = (): MotorDeCuenta => {
    const { reloj: _reloj, ...motor } = motorDeCuenta;
    return motor;
  };
  const de = (motor: MotorDeCuenta, hilos: number, vueltas: number) =>
    alargar(
      motor,
      empezar(motor, { ...dosHilos, configuracion: { hilos, vueltas } }, { hilos, vueltas }),
      50,
      100,
    );

  it('una sola va paso a paso', () => {
    expect(alinear(motorDeCuenta, [entera()])).toEqual([[0], [1], [2], [3], [4]]);
  });

  it('sin reloj avanzan juntas, y la que acaba antes espera en su final', () => {
    const motor = sinReloj();
    expect(alinear(motor, [de(motor, 1, 2), de(motor, 2, 2)])).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [2, 3],
      [2, 4],
    ]);
  });

  it('con reloj se ven en el mismo momento', () => {
    // La segunda tarda 25 ns en cada suma; la primera, 10.
    const lenta: MotorDeCuenta = {
      ...motorDeCuenta,
      reloj: {
        momento: ({ cuenta, hilos }) => cuenta * (hilos.length === 1 ? 10 : 25),
        describir: String,
      },
    };
    // Momentos de la primera: 0, 10, 20, 30. De la segunda: 0, 25, 50.
    expect(alinear(lenta, [de(lenta, 1, 3), de(lenta, 2, 1)])).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [3, 1],
      [3, 2],
    ]);
  });

  it('empareja uno a uno los pasos que ocurren en el mismo momento', () => {
    const parado: MotorDeCuenta = {
      ...motorDeCuenta,
      reloj: { momento: () => 0, describir: String },
    };
    expect(alinear(parado, [de(parado, 1, 1), de(parado, 1, 3)])).toEqual([
      [0, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ]);
  });

  it('no adelanta a la que todavía se está calculando', () => {
    const corta = empezar(motorDeCuenta, dosHilos, dosHilos.configuracion);
    expect(alinear(motorDeCuenta, [entera(), corta])).toEqual([[0, 0]]);
    expect(alinear(motorDeCuenta, [entera(), alargar(motorDeCuenta, corta, 10, 2)])).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
  });
});
