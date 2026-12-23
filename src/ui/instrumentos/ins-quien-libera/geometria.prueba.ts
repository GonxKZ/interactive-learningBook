import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { insQuienLibera } from '#dominio/instrumentos/ins-quien-libera/instrumento.ts';
import { aplicar, empezar, huecosDe } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import { examinar } from '#dominio/instrumentos/ins-quien-libera/piezas.ts';
import { dibujar, losDados } from './geometria.ts';
import { viajesDe } from './viajes.ts';

const { escenarios } = insQuienLibera;
const primera = escenarios[0].configuracion;

interface Paso {
  readonly estado: Estado;
  readonly anterior: Estado | null;
  readonly sucesos: readonly Suceso[];
}

/** La historia entera de un programa. */
function historia(configuracion: Configuracion): readonly Paso[] {
  const pasos: Paso[] = [{ estado: empezar(configuracion), anterior: null, sucesos: [] }];
  for (let ultimo = pasos[0]; ultimo !== undefined && ultimo.estado.fin === null; ultimo = pasos.at(-1)) {
    const { estado, sucesos } = aplicar(ultimo.estado, { tipo: 'seguir' });
    pasos.push({ estado, anterior: ultimo.estado, sucesos });
  }
  return pasos;
}

/** Cualquier manera de repartir los `free` en los huecos de una escena, por los dos caminos. */
const programas = fc
  .constantFrom(...escenarios.map(({ configuracion }) => configuracion))
  .chain((configuracion) => {
    const posibles = [...huecosDe(configuracion.lineas)].flatMap(([hueco, variables]) =>
      variables.map((variable) => ({ hueco, variable })),
    );
    return fc
      .record({ puestos: fc.shuffledSubarray(posibles), falla: fc.boolean() })
      .map((cambio): Configuracion => ({ ...configuracion, ...cambio }));
  });

describe('la vida de cada trozo', () => {
  it('va del renglón que lo pide al que lo suelta, y nunca al revés', () => {
    fc.assert(
      fc.property(programas, (configuracion) => {
        for (const { estado } of historia(configuracion)) {
          const { vidas, cierre, columnas } = dibujar(estado);
          expect(vidas).toHaveLength(estado.trozos.length);
          expect(vidas.length).toBeLessThanOrEqual(columnas);
          for (const { desde, hasta, colgandoHasta, prestado } of vidas) {
            expect(desde).toBeGreaterThanOrEqual(1);
            expect(hasta).toBeGreaterThanOrEqual(desde);
            expect(hasta).toBeLessThanOrEqual(cierre);
            if (colgandoHasta !== null) expect(colgandoHasta).toBeGreaterThan(hasta);
            for (const fila of prestado) expect(fila).toBeLessThanOrEqual(hasta);
          }
        }
      }),
      { numRuns: 60 },
    );
  });

  it('cada paso dado añade uno a los que se cuentan, y ninguno cambia los de antes', () => {
    fc.assert(
      fc.property(programas, (configuracion) => {
        const contados = historia(configuracion).map(({ estado }) => losDados(estado));
        for (const [i, dados] of contados.entries()) {
          expect(dados).toHaveLength(i);
          expect(dados.slice(0, -1)).toEqual(contados[i - 1] ?? []);
        }
      }),
      { numRuns: 60 },
    );
  });

  it('sin ningún `free`, `a` se pierde y `b` no: se la ha quedado `guardar`', () => {
    const final = historia({ ...primera, puestos: [] }).at(-1)?.estado;
    if (final === undefined) throw new Error('No hay final');
    const [a, b] = dibujar(final).vidas;
    expect(a).toMatchObject({ nombre: 'a', perdido: true, liberado: false });
    expect(b).toMatchObject({ nombre: 'b', perdido: false, liberado: true });
    expect(b?.colgandoHasta).not.toBeNull();
  });

  it('usar algo ya liberado se marca donde ha pasado', () => {
    const final = historia({ ...primera, puestos: [{ hueco: '1', variable: 'a' }] }).at(-1)?.estado;
    if (final === undefined) throw new Error('No hay final');
    const { vidas, ultima, siguiente } = dibujar(final);
    expect(final.fin?.como).toBe('uso-tras-liberar');
    expect(vidas[0]?.tropiezo).toBe(ultima);
    expect(vidas[1]?.tropiezo).toBeNull();
    expect(siguiente).toBeNull();
  });
});

describe('lo que viaja', () => {
  it('sale de una pieza que ya estaba y llega a una que está', () => {
    fc.assert(
      fc.property(programas, (configuracion) => {
        for (const { estado, anterior, sucesos } of historia(configuracion)) {
          if (anterior === null) continue;
          for (const { desde, hacia } of viajesDe({ sucesos, anterior })) {
            expect(examinar(anterior, desde), desde).not.toBeNull();
            expect(examinar(estado, hacia), hacia).not.toBeNull();
          }
        }
      }),
      { numRuns: 60 },
    );
  });

  it('lo que se presta va y vuelve', () => {
    const presta = historia(primera).find(({ sucesos }) => sucesos[0]?.tipo === 'usa');
    if (presta === undefined || presta.anterior === null) throw new Error('No presta nada');
    const viajes = viajesDe({ sucesos: presta.sucesos, anterior: presta.anterior });
    expect(viajes.map(({ que }) => que)).toEqual(['prestado', 'devuelto']);
    expect(viajes[0]?.desde).toBe(viajes[1]?.hacia);
  });
});
