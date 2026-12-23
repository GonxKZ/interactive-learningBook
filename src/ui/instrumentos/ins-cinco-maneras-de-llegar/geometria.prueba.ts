import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { MANERAS, llevaA } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import type { Mundo } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/caja.ts';
import { mesaDeLasManeras } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-cinco-maneras-de-llegar/instrumento.ts';
import { ALTO_DE_CASILLA, ANCHO_DE_CASILLA, POR_FILA, dibujar } from './geometria.ts';
import type { Lamina } from './geometria.ts';
import { accionesPosibles, viajesDe } from './gestos.ts';

const { motor, escenarios } = mesaDeLasManeras;

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>({ tipo: 'anadir' }, { tipo: 'ordenar' }, { tipo: 'pedir-otra' }),
  fc.nat(6).map((posicion): Accion => ({ tipo: 'quitar', posicion })),
);

/** Los mundos por los que se pasa desde una escena cualquiera haciendo cualquier cosa. */
const mundos = fc
  .tuple(
    fc.constantFrom(...escenarios.map(({ configuracion }) => configuracion)),
    fc.array(accion, { maxLength: 14 }),
  )
  .map(([configuracion, acciones]): readonly Mundo[] => {
    let estado = motor.iniciar(configuracion);
    return [estado.mundo, ...acciones.map((una) => ({ estado } = motor.reducir(estado, una)).estado.mundo)];
  });

const enCadaMundo = (comprobar: (mundo: Mundo, lamina: Lamina) => void): void => {
  fc.assert(
    fc.property(mundos, (todos) => {
      for (const mundo of todos) comprobar(mundo, dibujar(mundo));
    }),
    { numRuns: 80 },
  );
};

describe('la lámina', () => {
  it('no pone dos casillas en el mismo sitio ni se sale de la hoja', () => {
    enCadaMundo((_, { trozos, tabla, alto }) => {
      const casillas = trozos.flatMap((trozo) => trozo.casillas);
      const sitios = [...casillas, ...tabla.lugares].map(({ x, y }) => `${x.toFixed(3)} ${y.toFixed(3)}`);
      expect(new Set(sitios).size).toBe(sitios.length);
      for (const { x, y } of casillas) {
        expect(x + ANCHO_DE_CASILLA).toBeLessThanOrEqual(POR_FILA * ANCHO_DE_CASILLA + 0.001);
        expect(y + ALTO_DE_CASILLA).toBeLessThanOrEqual(tabla.y);
      }
      expect(tabla.y).toBeLessThan(alto);
    });
  });

  it('cada partícula de la caja sale una vez, y ninguna que no lo sea', () => {
    enCadaMundo((mundo, { trozos }) => {
      const particulas = trozos.flatMap(({ casillas }) =>
        casillas.flatMap(({ particula }) => particula ?? []),
      );
      expect(new Set(particulas).size).toBe(particulas.length);
      expect(particulas).toHaveLength(mundo.cuantas);
    });
  });

  it('las flechas acaban donde el motor dice que acaba cada manera', () => {
    enCadaMundo((mundo, { flechas, trozos, tarjetas }) => {
      for (const manera of MANERAS.filter((una) => una !== 'handle')) {
        const { donde, clase } = llevaA(mundo, manera);
        const flecha = flechas.find(({ desde }) => desde === `manera/${manera}`);
        const casilla = trozos.find(({ numero }) => numero === donde?.bloque)?.casillas[
          donde?.posicion ?? -1
        ];
        expect(flecha?.hacia).toBe(casilla?.id);
        if (flecha !== undefined) expect(flecha.bien).toBe(clase === 'bien');
      }
      const handle = tarjetas.find(({ manera }) => manera === 'handle');
      const porLaTabla = flechas.filter(
        ({ desde }) => desde === 'manera/handle' || desde.startsWith('tabla/'),
      );
      expect(porLaTabla.length > 0 && porLaTabla.every(({ bien }) => bien)).toBe(
        handle?.hallazgo.clase === 'bien',
      );
    });
  });
});

describe('cuando la caja se muda', () => {
  it('los que guardan una dirección se quedan en el trozo viejo; el índice y el handle van al nuevo', () => {
    const { configuracion } = escenarios[0];
    const antes = motor.iniciar(configuracion);
    const { estado } = motor.reducir(antes, { tipo: 'anadir' });
    const { flechas } = dibujar(estado.mundo);
    const aDonde = (desde: string): string | undefined => flechas.find((una) => una.desde === desde)?.hacia;
    expect(aDonde('manera/direccion')).toBe('bloque/1/2');
    expect(aDonde('manera/puntero')).toBe('bloque/1/2');
    expect(aDonde('manera/indice')).toBe('bloque/2/2');
    expect(aDonde('tabla/2')).toBe('bloque/2/2');
  });

  it('cada partícula se copia de su casilla a la misma del trozo nuevo', () => {
    const antes = motor.iniciar(escenarios[0].configuracion);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'anadir' });
    const viajes = viajesDe({ sucesos, estado });
    expect(viajes.map(({ que }) => que)).toEqual(['a', 'b', 'c', 'd']);
    expect(viajes[2]).toEqual({ desde: 'bloque/1/2', hacia: 'bloque/2/2', que: 'c' });
  });
});

describe('lo que se ofrece', () => {
  it('siempre cambia algo', () => {
    let estado = motor.iniciar(escenarios[0].configuracion);
    for (let veces = 0; veces < 6; veces += 1) {
      const posibles = accionesPosibles(estado);
      expect(posibles.length).toBeGreaterThan(0);
      for (const una of posibles) expect(motor.reducir(estado, una).estado).not.toEqual(estado);
      ({ estado } = motor.reducir(estado, posibles.at(-1) ?? { tipo: 'anadir' }));
    }
  });
});
