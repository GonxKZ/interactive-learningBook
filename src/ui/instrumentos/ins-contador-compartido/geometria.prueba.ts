import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDelContador } from '#dominio/instrumentos/ins-contador-compartido/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-contador-compartido/instrumento.ts';
import {
  cableDe,
  centroDe,
  conMillares,
  cuentasDe,
  estaViejo,
  pasosDe,
  rivalesDe,
  viajesDe,
} from './geometria.ts';
import type { Suceso } from './geometria.ts';

const { iniciar, reducir, examinar } = mesaDelContador.motor;
const alternativas = mesaDelContador.motor.alternativas ?? (() => []);

const BASE: Configuracion = { hilos: 2, vueltas: 1, cuanto: 1, instruccion: 'separadas', procesadores: 2 };

interface Paso {
  readonly antes: Estado;
  readonly luego: Estado;
  readonly sucesos: readonly Suceso[];
}
function pasosDeLaHistoria(configuracion: Configuracion, orden: readonly number[]): readonly Paso[] {
  let antes = iniciar(configuracion);
  return orden.map((hilo) => {
    const { estado: luego, sucesos } = reducir(antes, { hilo });
    const paso = { antes, luego, sucesos };
    antes = luego;
    return paso;
  });
}
const estadoTras = (configuracion: Configuracion, orden: readonly number[]): Estado =>
  pasosDeLaHistoria(configuracion, orden).at(-1)?.luego ?? iniciar(configuracion);

describe('lo que se lee', () => {
  it('los millares van separados desde las cinco cifras', () => {
    expect([0, 9999, 10_000, 20_000_000].map(conMillares)).toEqual([
      '0',
      '9999',
      '10\u202F000',
      '20\u202F000\u202F000',
    ]);
  });

  it('la suma perdida se cuenta en cuanto alguien guarda encima', () => {
    // Leen los dos, y guardan los dos.
    const enMedio = estadoTras(BASE, [1, 2, 1, 2, 1]);
    expect(cuentasDe(enMedio)).toEqual({ sumado: 1, perdido: 0, total: 2 });
    expect(cuentasDe(estadoTras(BASE, [1, 2, 1, 2, 1, 2]))).toEqual({ sumado: 2, perdido: 1, total: 2 });
    expect(enMedio.hilos.map((hilo) => estaViejo(enMedio, hilo))).toEqual([false, true]);
  });

  it('cada hilo dice por qué paso va', () => {
    const cuandos = (orden: readonly number[]): string => {
      const estado = estadoTras({ ...BASE, vueltas: 2 }, orden);
      const [hilo] = estado.hilos;
      return hilo === undefined
        ? ''
        : pasosDe(estado, hilo)
            .map(({ que, cuando }) => `${que}: ${cuando}`)
            .join(', ');
    };
    expect(cuandos([])).toBe('carga: ahora, suma 1: despues, guarda: despues');
    expect(cuandos([1])).toBe('carga: hecho, suma 1: ahora, guarda: despues');
    expect(cuandos([1, 1])).toBe('carga: hecho, suma 1: hecho, guarda: ahora');
    expect(cuandos([1, 1, 1])).toBe('carga: ahora, suma 1: despues, guarda: despues');
    expect(cuandos([1, 1, 1, 1, 1, 1])).toBe('carga: hecho, suma 1: hecho, guarda: hecho');
  });
});

describe('los cables', () => {
  it('salen del centro de cada hilo y acaban juntos en el contador', () => {
    expect([1, 2].map((numero) => centroDe(numero, 2))).toEqual([25, 75]);
    expect(cableDe(1, 2)).toBe('M25 0C25 62 41.25 45 41.25 100');
    expect(cableDe(1, 1)).toBe('M50 0C50 62 50 45 50 100');
  });

  it('unen de dos en dos a los que llevan la misma copia', () => {
    const cuatro = { ...BASE, hilos: 4 };
    expect(rivalesDe(estadoTras(cuatro, [1]))).toEqual([]);
    expect(rivalesDe(estadoTras(cuatro, [1, 3, 4]))).toEqual([
      [1, 3],
      [3, 4],
    ]);
    // En cuanto uno guarda, lo de los demás es viejo.
    expect(rivalesDe(estadoTras(cuatro, [1, 3, 4, 1, 1]))).toEqual([]);
  });
});

describe('lo que viaja', () => {
  const enCorto = ({ sucesos }: Paso): string =>
    viajesDe(sucesos)
      .map(({ desde, hacia, que }) => `${desde} > ${hacia}: ${que}`)
      .join('; ');

  it('se lee del contador, se suma sin que viaje nada y se guarda', () => {
    expect(pasosDeLaHistoria(BASE, [1, 1, 1, 1]).map(enCorto)).toEqual([
      'contador > hilo-1/registro: 0',
      '',
      'hilo-1/registro > contador: 1',
      '',
    ]);
  });

  it('una suma que nadie parte va entera', () => {
    const [paso] = pasosDeLaHistoria({ ...BASE, instruccion: 'atomica', cuanto: 10_000 }, [2]);
    expect(paso === undefined ? '' : enCorto(paso)).toBe('hilo-2 > contador: +10\u202F000');
  });
});

describe('en cualquier historia', () => {
  const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
    hilos: fc.integer({ min: 1, max: 4 }),
    vueltas: fc.integer({ min: 1, max: 5 }),
    cuanto: fc.constantFrom(1, 10_000_000),
    instruccion: fc.constantFrom('separadas' as const, 'unida' as const, 'atomica' as const),
    procesadores: fc.constantFrom(1 as const, 2 as const),
  });

  conPropiedades.prop([configuraciones, fc.infiniteStream(fc.nat(3))])(
    'las cuentas cuadran, y lo que viaja va entre piezas que están',
    (configuracion, dados) => {
      let antes = iniciar(configuracion);
      for (let posibles = alternativas(antes); posibles.length > 0; posibles = alternativas(antes)) {
        const accion = posibles[Number(dados.next().value) % posibles.length];
        if (accion === undefined) return;
        const { estado: luego, sucesos } = reducir(antes, accion);
        for (const { desde, hacia } of viajesDe(sucesos)) {
          expect(examinar(antes, desde)).not.toBeNull();
          expect(examinar(luego, hacia)).not.toBeNull();
        }
        const { sumado, perdido, total } = cuentasDe(luego);
        expect(perdido).toBeGreaterThanOrEqual(0);
        expect(sumado).toBeLessThanOrEqual(total);
        for (const [uno, otro] of rivalesDe(luego)) {
          expect(examinar(luego, `hilo-${uno}`)?.relaciones.map(({ hacia }) => hacia)).toContain(
            `hilo-${otro}`,
          );
        }
        antes = luego;
      }
      expect(cuentasDe(antes).sumado).toBe(cuentasDe(antes).total);
    },
  );
});
