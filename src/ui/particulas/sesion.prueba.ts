import { describe, expect, it } from 'vitest';
import { bitsDeFloat } from '#dominio/particulas/binario32.ts';
import { huellaTras, particulasDelBufer } from '#dominio/particulas/bufer.ts';
import { MAXIMO_SIN_REJILLA, Sesion, ULTIMO_PASO, type OpcionesDeSesion } from './sesion.ts';

const abrir = (opciones: Partial<OpcionesDeSesion> = {}): Sesion =>
  new Sesion({ version: 'P1', cuantas: 64, semilla: 2026, pasos: 0, seguida: 37, ...opciones });

describe('ir y volver en el tiempo', () => {
  it('llega a la huella que escriben los programas', () => {
    expect(abrir({ pasos: 20 }).huella()).toBe(huellaTras(64, 20, 2026));
  });

  it.each([0, 1, 63, 64, 65, 130, 199])('volver al paso %i deja la caja como estaba en él', (paso) => {
    const sesion = abrir({ pasos: 200 });
    sesion.irA(paso);
    expect(sesion.bufer.paso).toBe(paso);
    expect(sesion.huella()).toBe(huellaTras(64, paso, 2026));
  });

  it('no baja de cero ni pasa del último', () => {
    const sesion = abrir({ cuantas: 1, pasos: 3 });
    sesion.irA(-5);
    expect(sesion.bufer.paso).toBe(0);
    sesion.irA(ULTIMO_PASO + 1000);
    expect(sesion.bufer.paso).toBe(ULTIMO_PASO);
  });

  it('acaba mucho antes de que la caja se caliente', () => {
    // A los cien mil pasos la energía es más de veinte veces la del 1000 (docs/guias/componentes/particulas.md).
    expect(ULTIMO_PASO).toBeLessThan(10_000);
  });

  it('de muy lejos vuelve a lo más antiguo que recuerda, o al principio', () => {
    const sesion = abrir({ cuantas: 1, pasos: 5000 });
    sesion.irA(100);
    const masAtras = sesion.bufer.paso;
    expect(masAtras).toBeGreaterThan(100);
    expect(masAtras).toBeLessThan(5000 - 2900);
    expect(sesion.huella()).toBe(huellaTras(1, masAtras, 2026));
    sesion.irA(0);
    expect(sesion.bufer.paso).toBe(0);
  });
});

describe('tocar una partícula', () => {
  it('guarda la caja como estaba, y la que nadie ha tocado sigue a la vez', () => {
    const sesion = abrir({ pasos: 10 });
    expect(sesion.contagio()).toBeNull();
    sesion.coger(1, 1);
    sesion.soltar(0, 0);
    expect(sesion.toque).toEqual({ id: 37, paso: 10 });
    expect(sesion.contagio()?.cuantas).toBe(1);
    for (let k = 0; k < 20; k += 1) sesion.avanzar();
    expect(sesion.contagio()?.cuantas).toBeGreaterThan(1);
    sesion.deshacerToques();
    expect(sesion.contagio()).toBeNull();
    expect(sesion.huella()).toBe(huellaTras(64, 30, 2026));
  });

  it('mientras está cogida no se mueve, y al soltarla sale con la velocidad de la mano', () => {
    const sesion = abrir({ pasos: 10 });
    sesion.coger(1.25, 1.5);
    for (let k = 0; k < 5; k += 1) sesion.avanzar();
    expect(sesion.examinar()?.particula).toEqual({ id: 37, x: 1.25, y: 1.5, vx: 0, vy: 0 });
    sesion.soltar(2, -1);
    expect(sesion.examinar()?.particula).toEqual({ id: 37, x: 1.25, y: 1.5, vx: 2, vy: -1 });
  });

  it('no se puede sacar de la caja ni lanzar tan deprisa como se quiera', () => {
    const sesion = abrir();
    sesion.coger(-3, 99);
    expect(sesion.examinar()?.particula).toMatchObject({ x: 0, y: 4 });
    sesion.soltar(300, 400);
    const { vx = 0, vy = 0 } = sesion.examinar()?.particula ?? {};
    expect(Math.hypot(vx, vy)).toBeCloseTo(12, 4);
    expect(vy / vx).toBeCloseTo(4 / 3, 4);
  });

  it('volver al paso en que se tocó la deja sin tocar, y a uno de después, tocada', () => {
    const sesion = abrir({ pasos: 10 });
    sesion.cambiarBit('x', 0);
    for (let k = 0; k < 90; k += 1) sesion.avanzar();
    const alCien = sesion.huella();
    sesion.avanzar();
    sesion.irA(100);
    expect(sesion.huella()).toBe(alCien);
    expect(sesion.toque).toEqual({ id: 37, paso: 10 });
    sesion.irA(10);
    expect(sesion.toque).toBeNull();
    expect(sesion.huella()).toBe(huellaTras(64, 10, 2026));
  });

  it('dos toques en pasos distintos se deshacen de uno en uno', () => {
    const sesion = abrir({ pasos: 5 });
    sesion.cambiarBit('x', 3);
    sesion.irA(20);
    const conUno = sesion.huella();
    sesion.cambiarBit('vy', 3);
    sesion.irA(40);
    sesion.irA(20);
    expect(sesion.huella()).toBe(conUno);
    sesion.irA(5);
    expect(sesion.huella()).toBe(huellaTras(64, 5, 2026));
  });

  it('después de borrar los toques se puede volver atrás, y sigue sin tocar', () => {
    const sesion = abrir({ pasos: 5 });
    sesion.cambiarBit('x', 3);
    sesion.irA(150);
    sesion.deshacerToques();
    sesion.irA(140);
    expect(sesion.huella()).toBe(huellaTras(64, 140, 2026));
    sesion.irA(3);
    expect(sesion.huella()).toBe(huellaTras(64, 3, 2026));
  });

  it('volver atrás con ella en la mano la suelta, y la caja está como estaba en ese paso', () => {
    const sesion = abrir({ pasos: 100 });
    sesion.coger(1, 1);
    sesion.irA(90);
    expect(sesion.toque).toBeNull();
    expect(sesion.huella()).toBe(huellaTras(64, 90, 2026));
    // Quien no ha soltado el botón la vuelve a coger al mover la mano, y entonces sí consta.
    sesion.coger(1.5, 1);
    expect(sesion.toque).toEqual({ id: 37, paso: 90 });
    sesion.deshacerToques();
    expect(sesion.huella()).toBe(huellaTras(64, 90, 2026));
  });

  it('elegir otra con una en la mano deja a cada una en su sitio', () => {
    const sesion = abrir({ pasos: 5 });
    sesion.coger(1, 1);
    sesion.seguir(3);
    const antes = sesion.examinar();
    sesion.avanzar();
    expect(sesion.examinar()?.particula).toEqual(antes?.despues);
    sesion.seguir(37);
    expect(sesion.examinar()?.particula.x).toBeCloseTo(1, 1);
  });

  it('borrar los toques con ella en la mano también la suelta', () => {
    const sesion = abrir({ pasos: 5 });
    sesion.coger(1, 1);
    sesion.deshacerToques();
    sesion.avanzar();
    expect(sesion.huella()).toBe(huellaTras(64, 6, 2026));
  });

  it('sin seguir a ninguna no hay nada que tocar', () => {
    const sesion = abrir({ seguida: null });
    sesion.coger(1, 1);
    expect(sesion.cambiarBit('x', 0)).toBeNull();
    expect(sesion.contagio()).toBeNull();
    expect(sesion.examinar()).toBeNull();
  });
});

describe('cambiar un bit', () => {
  it('cambia ese bit y ninguno más', () => {
    const sesion = abrir();
    const antes = sesion.examinar()?.particula;
    expect(sesion.cambiarBit('x', 0)).toBeNull();
    const despues = sesion.examinar()?.particula;
    expect(bitsDeFloat(despues?.x ?? 0) ^ bitsDeFloat(antes?.x ?? 0)).toBe(1);
    expect({ ...despues, x: 0 }).toEqual({ ...antes, x: 0 });
  });

  it('el signo de una posición la sacaría de la caja: lo rechaza y no toca nada', () => {
    const sesion = abrir();
    const { x = 0 } = sesion.examinar()?.particula ?? {};
    expect(sesion.cambiarBit('x', 31)).toEqual({ rechazado: -x });
    expect(sesion.contagio()).toBeNull();
    expect(sesion.huella()).toBe(huellaTras(64, 0, 2026));
  });

  it('el signo de una velocidad sí vale: sale para el otro lado', () => {
    const sesion = abrir();
    const { vx = 0 } = sesion.examinar()?.particula ?? {};
    expect(sesion.cambiarBit('vx', 31)).toBeNull();
    expect(sesion.examinar()?.particula.vx).toBe(-vx);
  });

  it('una velocidad con la que cruzaría la caja en un paso se rechaza', () => {
    const sesion = abrir();
    expect(sesion.cambiarBit('vx', 30)?.rechazado).toSatisfy((v: number) => Math.abs(v) > 512);
  });

  it('un bit que deja de dar un número se rechaza, y en la caja no entra nunca un NaN', () => {
    const rechazados = new Set<unknown>();
    for (let id = 0; id < 64; id += 1) {
      const sesion = abrir({ seguida: id });
      for (const campo of ['x', 'y', 'vx', 'vy'] as const) {
        const antes = sesion.huella();
        const { rechazado } = sesion.cambiarBit(campo, 30) ?? { rechazado: null };
        if (typeof rechazado !== 'string') continue;
        rechazados.add(rechazado);
        expect(sesion.huella()).toBe(antes);
      }
    }
    expect(rechazados).toContain('NaN');
  });
});

describe('dónde empieza el array', () => {
  it('moverlo cambia las direcciones y ningún bit, y se conserva al cambiar de versión y de cantidad', () => {
    const sesion = abrir({ pasos: 3 });
    const antes = sesion.huella();
    const direccion = (): number => sesion.examinar()?.trozos[0]?.direccion ?? -1;
    const habitual = direccion();
    expect(sesion.principio).toBe(16);
    sesion.principio = 48;
    expect(direccion()).toBe(habitual + 32);
    expect(sesion.huella()).toBe(antes);
    expect(sesion.cambiarVersion('P2').principio).toBe(48);
    expect(sesion.empezarDeNuevo({ cuantas: 4 }).principio).toBe(48);
  });
});

describe('cambiar de versión y de cantidad', () => {
  it('entre versiones con los mismos bits no se mueve nada', () => {
    const sesion = abrir({ pasos: 30 });
    const huella = sesion.huella();
    const otra = sesion.cambiarVersion('P7');
    expect(otra).toBe(sesion);
    expect(otra.version).toBe('P7');
    expect(otra.huella()).toBe(huella);
  });

  it('entrar en P0 y salir de ella empieza otra vez', () => {
    const enP0 = abrir({ pasos: 30 }).cambiarVersion('P0');
    expect(enP0.bufer.paso).toBe(0);
    expect(enP0.seguida).toBe(37);
    enP0.irA(3);
    expect(enP0.cambiarVersion('P1').bufer.paso).toBe(0);
  });

  it('P0 no admite más partículas de las que puede comparar', () => {
    const sesion = abrir({ cuantas: 4096, seguida: 4000 }).cambiarVersion('P0');
    expect(sesion.cuantas).toBe(MAXIMO_SIN_REJILLA);
    expect(sesion.seguida).toBe(MAXIMO_SIN_REJILLA - 1);
  });
});

describe('seguir a una partícula', () => {
  it('la estela guarda por dónde ha pasado y empieza de nuevo con otra', () => {
    const sesion = abrir({ pasos: 5 });
    expect(sesion.estela).toHaveLength(5);
    sesion.seguir(37);
    expect(sesion.estela).toHaveLength(5);
    sesion.seguir(3);
    expect(sesion.estela).toEqual([]);
    sesion.irA(300);
    expect(sesion.estela).toHaveLength(192);
  });

  it('lo que anuncia para el próximo paso es lo que pasa', () => {
    const sesion = abrir({ pasos: 50 });
    for (let k = 0; k < 40; k += 1) {
      const antes = sesion.examinar();
      sesion.avanzar();
      expect(sesion.examinar()?.particula).toEqual(antes?.despues);
    }
  });

  it('avisa del choque en el paso en que da contra la pared', () => {
    const sesion = abrir({ cuantas: 1, seguida: 0 });
    let choques = 0;
    for (let k = 0; k < 600; k += 1) {
      const examen = sesion.examinar();
      if (examen === null) throw new Error('no se sigue a ninguna');
      const { particula, choca } = examen;
      const { x, y, vx, vy } = particula;
      const sinParedes = [x + vx / 128, y + (vy - 1 / 128) / 128];
      expect(choca).toBe(sinParedes.some((donde) => donde < 0 || donde > sesion.bufer.lado));
      choques += Number(choca);
      sesion.avanzar();
    }
    expect(choques).toBeGreaterThan(0);
  });

  it('dice de quién es cada byte de la memoria', () => {
    for (const version of ['P1', 'P1p', 'P2', 'P3', 'P7'] as const) {
      const sesion = abrir({ version, pasos: 10 });
      const { trozos = [] } = sesion.examinar() ?? {};
      for (const trozo of trozos) {
        expect(sesion.quienOcupa(trozo.direccion)).toEqual({ id: 37, trozo });
        expect(sesion.quienOcupa(trozo.direccion + trozo.bytes - 1)).toEqual({ id: 37, trozo });
      }
    }
  });

  it('la cabecera que pone malloc delante de cada partícula no es de ninguna', () => {
    // Los 64 punteros van del byte 16 al 527, y la primera partícula empieza en el 544.
    const p1p = abrir({ version: 'P1p' });
    expect([527, 528, 543].map((byte) => p1p.quienOcupa(byte)?.trozo.campo)).toEqual([
      'puntero',
      undefined,
      undefined,
    ]);
    expect(p1p.quienOcupa(544)?.id).toBe(0);
  });
});

it('empezar de nuevo conserva todo menos lo que se cambia', () => {
  const otra = abrir({ version: 'P3', pasos: 9 }).empezarDeNuevo({ cuantas: 16 });
  expect(otra).toMatchObject({ version: 'P3', cuantas: 16, semilla: 2026, seguida: 15 });
  expect(particulasDelBufer(otra.bufer)).toHaveLength(16);
});
