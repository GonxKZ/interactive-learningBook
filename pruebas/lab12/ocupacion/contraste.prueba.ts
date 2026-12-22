/**
 * El simulador de la mesa `ocupacion` contra la GPU. Los ciclos están en `medido.json`, que escribe `contrastar.ts`
 * en la máquina del libro: esta prueba no necesita la GPU.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADA, repartir } from '#dominio/laboratorios/lab12/ocupacion/almacen.ts';
import {
  PROGRAMAS,
  claveDe,
  compilado,
  repartoDe,
  trabajoDe,
} from '#dominio/laboratorios/lab12/ocupacion/programa.ts';
import { TIEMPOS, empezar, seguir } from '#dominio/laboratorios/lab12/ocupacion/turnos.ts';
import { huella } from '../comun/gpu.ts';
import { medido } from './medido.ts';
import type { Lanzado } from './medido.ts';

const real = medido.parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

/** El programa de la mesa que se midió, con más pasos para que arrancar y acabar pesen lo mismo que en la GPU. */
function simular({ clave, pedidos, caben, cuentas }: Lanzado): readonly number[] {
  const programa = PROGRAMAS.find((uno) => claveDe(uno) === clave);
  if (programa === undefined) throw new Error(`«${clave}» no está en la mesa`);
  const trabajo = trabajoDe(programa);
  const pasos = trabajo.pasos * 2;
  const encargo = { trabajo: { ...trabajo, pasos }, bloques: pedidos, caben };
  const { acaban } = seguir(empezar(encargo), encargo, TIEMPOS, 'el-final');
  const escala = cuentas / (pasos * trabajo.filas * trabajo.columnas);
  return acaban.map((ciclo) => (ciclo ?? Number.NaN) * escala).sort((a, b) => a - b);
}

/** Cuánto se aparta lo simulado de lo medido: 0,1 es un 10 % más. */
const desvio = (simulado: number | undefined, suyo: number | undefined): number =>
  (simulado ?? Number.NaN) / (suyo ?? Number.NaN) - 1;

const nombre = ({ clave, registros, pedidos, caben }: Lanzado): string =>
  `${clave}, ${String(registros)} registros, ${String(pedidos)} bloques de los que caben ${String(caben)}`;

describe('la mesa de la ocupación contra la GPU', () => {
  it('compara los programas que se midieron', () => {
    expect(real.huellas).toEqual({
      almacen: huella(new URL('./almacen.cu', import.meta.url)),
      turnos: huella(new URL('./turnos.cu', import.meta.url)),
    });
    expect([...new Set(real.lanzados.map(({ clave }) => clave))].sort()).toEqual(
      PROGRAMAS.map(claveDe).sort(),
    );
  });

  it('caben los bloques que dice CUDA, con los registros de cada kernel', () => {
    expect(real.reservada).toBe(ADA.reservada);
    expect(real.registros.length).toBeGreaterThan(20);
    for (const { hilos, compartida, tramos } of real.caben) {
      const suyos = real.registros
        // Con bloques grandes y muchos registros no cabe ni uno, y CUDA no deja ni preguntarlo.
        .filter((registros) => registros >= (tramos[0]?.[0] ?? 0))
        .map((registros) => [
          registros,
          repartir({ registros, hilosPorBloque: hilos, compartida }, ADA).bloques,
        ]);
      const mios = suyos.filter(([, bloques], i) => bloques !== suyos[i - 1]?.[1] && bloques !== 0);
      expect(mios, `${String(hilos)} hilos y ${String(compartida)} bytes`).toEqual(
        tramos.filter(([, bloques]) => bloques !== 0),
      );
    }
  });

  it('y se ven juntos en el SM', () => {
    expect(real.juntos.length).toBeGreaterThan(30);
    for (const { previstos, vistos } of real.juntos) expect(vistos).toBe(previstos);
  });

  it('los registros de cada programa son los que le puso el compilador', () => {
    for (const programa of PROGRAMAS) {
      const suyos = real.lanzados.filter(({ clave }) => clave === claveDe(programa));
      expect(Math.min(...suyos.map(({ registros }) => registros))).toBe(compilado(programa).registros);
      for (const { registros, caben } of suyos) expect(repartoDe(programa, registros).bloques).toBe(caben);
    }
  });

  it('con cinco bloques de una cadena sale menos que con cuatro, y con ocho vuelve a salir lo mismo', () => {
    // Son las cifras de la tarjeta que cita la escena «el-quinto-bloque».
    const ritmos = [4, 5, 8].map((bloques) => {
      const suyo = real.lanzados.find(({ clave, pedidos }) => clave === 'cadenas-1' && pedidos === bloques);
      return ((bloques * 4 * (suyo?.cuentas ?? 0)) / (suyo?.fines.at(-1) ?? 1)).toFixed(2);
    });
    expect(ritmos).toEqual(['3.75', '2.51', '3.75']);
  });

  describe.each(real.lanzados.map((uno) => [nombre(uno), uno] as const))('%s', (_, uno) => {
    const simulados = simular(uno);
    const derrama = uno.clave.split('-').length === 3 && uno.clave !== 'tesela-4-40';

    it('tarda lo mismo', () => {
      // Con un bloque solo pesan los ciclos del bucle, que la mesa no cuenta.
      const margen = uno.pedidos === 1 ? 0.16 : 0.09;
      expect(Math.abs(desvio(simulados.at(-1), uno.fines.at(-1)))).toBeLessThan(derrama ? 0.13 : margen);
    });

    // Cuando dos warps se bastan para llenar una parte del SM, la GPU los alterna. La ficha lo dice.
    const alterna = derrama || ['cadenas-4', 'cadenas-8', 'tesela-12'].includes(uno.clave);
    it.skipIf(alterna)('cada bloque acaba a su hora', () => {
      for (const [n, suyo] of uno.fines.entries()) {
        // El compilador adelanta más lecturas en la tesela de 4 si se le dan registros de sobra.
        const margen = uno.clave === 'tesela-4' ? 0.25 : 0.16;
        expect(Math.abs(desvio(simulados[n], suyo)), `bloque ${String(n)}`).toBeLessThan(margen);
      }
    });
  });
});
