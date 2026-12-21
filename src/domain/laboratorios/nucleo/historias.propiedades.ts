import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { caminoMasCorto, historiaPropia, historiasPosibles, partidaDe } from './historias.ts';
import type { Busqueda } from './historias.ts';
import type { Escenario, Motor } from './motor.ts';

/** Los finales de una búsqueda completa; ninguno si no lo es. */
const finales = <E, A>(busqueda: Busqueda<E, A>) => (busqueda.clase === 'completa' ? busqueda.historias : []);

/** A dónde se puede ir desde cada estado: `[[1, 2], [0], []]` son tres estados, y el último no tiene salida. */
type Mapa = readonly (readonly number[])[];

const mapas: fc.Arbitrary<Mapa> = fc.integer({ min: 1, max: 5 }).chain((estados) =>
  fc.array(fc.array(fc.nat({ max: estados - 1 }), { maxLength: 3 }), {
    minLength: estados,
    maxLength: estados,
  }),
);

const motorDe = (mapa: Mapa): Motor<null, number, number, string> => {
  const alternativas = (estado: number) => mapa[estado] ?? [];
  return {
    id: 'ins-mapa',
    iniciar: () => 0,
    reducir: (_, destino) => ({ estado: destino, sucesos: [] }),
    siguiente: (estado) => alternativas(estado)[0] ?? null,
    alternativas,
    describir: (destino) => `Va al estado ${destino}`,
    narrar: (texto) => ({ texto }),
    piezas: () => [],
    examinar: () => null,
    invariantes: [],
  };
};

const escenarioDe = (horizonte: number): Escenario<null, number, number> => ({
  id: 'e',
  titulo: 'E',
  invitacion: 'Mira.',
  configuracion: null,
  horizonte,
  fotogramas: [0],
});

/** La respuesta correcta, por las malas: una a una, sin juntar ninguna. */
function unaAUna(mapa: Mapa, horizonte: number): ReadonlyMap<string, number> {
  const pasosHasta = new Map<string, number>();
  const seguir = (estado: number, pasos: number): void => {
    const destinos = mapa[estado] ?? [];
    if (destinos.length > 0 && pasos < horizonte) {
      for (const destino of destinos) seguir(destino, pasos + 1);
      return;
    }
    const final = `${estado} ${destinos.length === 0 ? 'termina' : 'se corta'}`;
    pasosHasta.set(final, Math.min(pasos, pasosHasta.get(final) ?? Infinity));
  };
  seguir(0, 0);
  return pasosHasta;
}

const limites = { claveDe: String, maximo: 1_000 };
const horizontes = fc.nat({ max: 6 });

describe('recorrer las historias juntando las que coinciden', () => {
  test.prop([mapas, horizontes])('da los mismos finales que seguirlas una a una', (mapa, horizonte) => {
    const busqueda = historiasPosibles(motorDe(mapa), escenarioDe(horizonte), limites);
    expect(busqueda.clase).toBe('completa');
    const historias = finales(busqueda);
    const encontrados = historias.map(
      ({ estado, terminada, camino }) =>
        [`${estado} ${terminada ? 'termina' : 'se corta'}`, camino.length] as const,
    );
    expect(new Set(encontrados.map(([final]) => final)).size).toBe(encontrados.length);
    expect(new Map(encontrados)).toEqual(unaAUna(mapa, horizonte));
  });

  test.prop([mapas, horizontes])('y cada camino lleva a su final', (mapa, horizonte) => {
    const motor = motorDe(mapa);
    const escenario = escenarioDe(horizonte);
    for (const { estado, camino } of finales(historiasPosibles(motor, escenario, limites))) {
      let actual = partidaDe(motor, escenario);
      for (const accion of camino) {
        expect(motor.alternativas?.(actual)).toContain(accion);
        actual = motor.reducir(actual, accion).estado;
      }
      expect(actual).toBe(estado);
    }
  });

  test.prop([mapas, horizontes])('la que ocurre sola es una de las posibles', (mapa, horizonte) => {
    const motor = motorDe(mapa);
    const propia = historiaPropia(motor, escenarioDe(horizonte), limites.maximo);
    const posibles = finales(historiasPosibles(motor, escenarioDe(horizonte), limites));
    expect(posibles.map((una) => [una.estado, una.terminada])).toContainEqual([
      propia?.estado,
      propia?.terminada,
    ]);
  });

  test.prop([mapas, horizontes, fc.nat({ max: 4 })])(
    'caminoMasCorto encuentra la distancia mínima hasta un objetivo o confirma que no es alcanzable',
    (mapa, horizonte, objetivo) => {
      const motor = motorDe(mapa);
      const escenario = escenarioDe(horizonte);
      const encontrado = caminoMasCorto(motor, escenario, (estado) => estado === objetivo, limites);
      // Fuerza bruta: menor profundidad en la que aparece `objetivo` dentro del horizonte.
      let minimo = Infinity;
      const seguir = (estado: number, pasos: number): void => {
        if (estado === objetivo) minimo = Math.min(minimo, pasos);
        if (pasos >= horizonte) return;
        for (const destino of mapa[estado] ?? []) seguir(destino, pasos + 1);
      };
      seguir(0, 0);
      if (minimo === Infinity) {
        expect(encontrado).toEqual({ clase: 'no-existe' });
      } else {
        expect(encontrado.clase).toBe('encontrado');
        if (encontrado.clase === 'encontrado') {
          expect(encontrado.historia.estado).toBe(objetivo);
          expect(encontrado.historia.camino).toHaveLength(minimo);
          let actual = partidaDe(motor, escenario);
          for (const accion of encontrado.historia.camino) actual = motor.reducir(actual, accion).estado;
          expect(actual).toBe(objetivo);
        }
      }
    },
  );
});
