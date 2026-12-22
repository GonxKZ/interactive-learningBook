/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDeTablas } from './mesa.ts';
import type { Configuracion, Estado } from './tipos.ts';

/** Lo que cuesta de media cada operación de una historia, de principio a fin. */
function costeMedio(configuracion: Configuracion): readonly number[] {
  const { motor } = mesaDeTablas;
  let estado: Final<Estado>['estado'] = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const { terminadas } = estado;
  const media = (cuenta: 'lineas' | 'comparaciones' | 'saltos'): number =>
    terminadas.reduce((suma, { cuentas }) => suma + cuentas[cuenta], 0) / terminadas.length;
  return [media('lineas'), media('comparaciones'), media('saltos')];
}

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeTablas)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeTablas)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeTablas, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeTablas)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeTablas)).toEqual([]);
  });
});

describe('las operaciones hechas de una vez', () => {
  // Dos historias por escena como mucho: con el doble de números salen todas.
  const historias = mesaDeTablas.escenarios.flatMap((_, orden) => [2 * orden, 2 * orden + 1]);

  it.each(historias)('la historia %i se cuenta igual de bien', (historia) => {
    const deUnaVez = Array.from({ length: 40 }, () => ({
      tipo: 'propia' as const,
      accion: { tipo: 'terminar' as const },
    }));
    expect(revisarRecorrido(mesaDeTablas, historia, deUnaVez)).toEqual([]);
  });

  // En unas historias la clave cabe y en otras la tabla tiene que crecer.
  it.each(historias)('poner otra clave en la historia %i también', (historia) => {
    const decisiones = [
      { tipo: 'pedir' as const, operacion: { tipo: 'poner' as const, clave: 0 } },
      { tipo: 'terminar' as const },
      { tipo: 'pedir' as const, operacion: { tipo: 'poner' as const, clave: 3 } },
      { tipo: 'terminar' as const },
    ].map((accion) => ({ tipo: 'propia' as const, accion }));
    expect(revisarRecorrido(mesaDeTablas, historia, decisiones)).toEqual([]);
  });
});

describe('las búsquedas de las escenas que comparan dos tablas', () => {
  it.each(['swisstable-frente-a-lista', 'encadenamiento-frente-a-sondeo'])(
    'en «%s» cuestan lo que la media de todas las claves',
    (id) => {
      const escena = mesaDeTablas.escenarios.find((una) => una.id === id);
      const otra = escena === undefined ? null : escenaComparada(escena);
      expect(otra).not.toBeNull();
      for (const { configuracion } of [escena, otra].filter((una) => una !== null && una !== undefined)) {
        const todas = configuracion.inicial.map((clave) => ({ tipo: 'buscar', clave }) as const);
        const deTodas = costeMedio({ ...configuracion, programa: todas });
        for (const [cual, coste] of costeMedio(configuracion).entries()) {
          expect(Math.abs(coste - (deTodas[cual] ?? NaN))).toBeLessThan(0.15);
        }
      }
    },
  );
});
