/**
 * El arnés de pruebas de las mesas, listo para usar desde Vitest.
 *
 * `probarMesa` comprueba el contrato entero: lo que se puede ver recorriendo las escenas
 * (`revisarMesa`), historias al azar que mezclan el piloto automático, las alternativas y acciones de
 * otros momentos, y que cada estado vuelve igual de `structuredClone`. Deja anotado cuántos estados ha
 * mirado en cada historia y si son todos: se ve con `--reporter=verbose`. Lo ejecuta solo, para todas las
 * mesas registradas, `pruebas/laboratorio/mesas.propiedades.ts`.
 *
 * `probarAccionesDelLector` añade historias con las acciones que puede hacer el lector y que ninguna
 * alternativa propone, como escribir una dirección o cortar un cable. Va en el `*.propiedades.ts` de
 * cada mesa, con un generador de esas acciones. La historia que una vez encontró un defecto se deja escrita en
 * `guardadas`, para que se pruebe siempre y no cuando le toque.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { claveDe } from '../datos.ts';
import { historiasDe } from '../recorrido.ts';
import { explorarMesa, revisarRecorrido } from '../revision.ts';
import type { Alcance, Decision, Defecto, OpcionesDeRevision, Recorrido } from '../revision.ts';

export interface OpcionesDelArnes extends OpcionesDeRevision {
  /** Historias al azar que se prueban. Por omisión, 100. Si se piden con `CASOS`, son esas. */
  readonly historias?: number;
}

/** Una historia que se prueba siempre, antes que las del azar. */
export interface HistoriaGuardada<Accion> {
  /** Dónde empieza, tal como lo dice el mensaje del defecto: `escena «libre»`. */
  readonly en: string;
  readonly decisiones: readonly Decision<Accion>[];
}

const HISTORIAS = 100;
/** Una mesa con muchos estados tarda; con la máquina ocupada, bastante más. */
const PLAZO = 120_000;

/** Con mil historias, un ordenador que va despacio necesita más: medio segundo para cada una. */
const plazoDe = (historias: number): number => Math.max(PLAZO, 500 * historias);

function decisiones<Accion>(
  horizonte: number,
  acciones?: fc.Arbitrary<Accion>,
): fc.Arbitrary<Decision<Accion>[]> {
  const comunes: fc.Arbitrary<Decision<Accion>>[] = [
    fc.constant({ tipo: 'piloto' } as const),
    fc.nat().map((indice) => ({ tipo: 'alternativa', indice }) as const),
    fc.nat().map((indice) => ({ tipo: 'conocida', indice }) as const),
  ];
  const propias =
    acciones === undefined ? [] : [acciones.map((accion) => ({ tipo: 'propia', accion }) as const)];
  return fc.array(fc.oneof(...comunes, ...propias), { maxLength: horizonte });
}

const horizonteMayor = <Configuracion, Estado, Accion, Suceso>({
  escenarios,
}: Mesa<Configuracion, Estado, Accion, Suceso>): number =>
  Math.max(...escenarios.map(({ horizonte }) => horizonte));

/** Las guardadas, como las del azar: la escena, por su número entre todas las historias de la mesa. */
export function comoLasDelAzar<Configuracion, Estado, Accion, Suceso>(
  { ficha, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  guardadas: readonly HistoriaGuardada<Accion>[],
): [number, Decision<Accion>[]][] {
  const lugares = escenarios.flatMap((escenario) => historiasDe(escenario).map(({ lugar }) => lugar));
  return guardadas.map(({ en, decisiones: suyas }) => {
    const escena = lugares.indexOf(en);
    if (escena === -1) throw new RangeError(`${ficha.id} no tiene ${en}. Tiene: ${lugares.join('; ')}`);
    return [escena, [...suyas]];
  });
}

/** Los mensajes de unos defectos, uno por línea, para que una prueba que falla diga qué ha visto. */
export const explicar = (defectos: readonly Defecto[]): string =>
  defectos.map(({ regla, donde, mensaje }) => `[${regla}] ${donde}: ${mensaje}`).join('\n');

const ALCANCES: Readonly<Record<Alcance, string>> = {
  entero: 'son todos',
  'hasta-el-horizonte': 'son todos los que caben en el horizonte',
  'hasta-el-limite': 'hasta el límite, y quedan otros sin mirar',
};

/** Cuántos estados se han mirado en cada historia y si son todos, una historia por línea. */
export const explicarRecorridos = (recorridos: readonly Recorrido[]): string =>
  recorridos
    .map(({ lugar, estados, alcance }) => `${lugar}: ${estados} estados, ${ALCANCES[alcance]}`)
    .join('\n');

/** Estados por los que pasa el piloto automático en cada escena, del principio al final. */
function estadosDelPiloto<Configuracion, Estado, Accion, Suceso>({
  motor,
  escenarios,
}: Mesa<Configuracion, Estado, Accion, Suceso>): Estado[] {
  return escenarios.flatMap((escenario) => {
    let estado = motor.iniciar(escenario.configuracion);
    const estados = [estado];
    for (const accion of escenario.preparacion ?? []) {
      estado = motor.reducir(estado, accion).estado;
      estados.push(estado);
    }
    for (let paso = 0; paso < escenario.horizonte; paso += 1) {
      const accion = motor.siguiente(estado);
      if (accion === null) break;
      estado = motor.reducir(estado, accion).estado;
      estados.push(estado);
    }
    return estados;
  });
}

export function probarMesa<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  opciones: OpcionesDelArnes = {},
): void {
  const numRuns = casos(opciones.historias ?? HISTORIAS);
  describe(`la mesa ${mesa.ficha.id}`, () => {
    it('cumple el contrato en todas sus escenas', { timeout: PLAZO }, async ({ annotate }) => {
      const { defectos, recorridos } = explorarMesa(mesa, opciones);
      const quedan = recorridos.some(({ alcance }) => alcance === 'hasta-el-limite');
      await annotate(explicarRecorridos(recorridos), quedan ? 'warning' : 'notice');
      expect(explicar(defectos)).toBe('');
    });

    test.prop([fc.nat(), decisiones<Accion>(horizonteMayor(mesa))], { numRuns })(
      'cumple el contrato en historias al azar',
      (escena, lista) => {
        expect(explicar(revisarRecorrido(mesa, escena, lista))).toBe('');
      },
      plazoDe(numRuns),
    );

    it('cada estado de sus escenas vuelve igual de structuredClone', () => {
      for (const estado of estadosDelPiloto(mesa))
        expect(claveDe(structuredClone(estado))).toBe(claveDe(estado));
    });
  });
}

export function probarAccionesDelLector<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  acciones: fc.Arbitrary<Accion>,
  opciones: Pick<OpcionesDelArnes, 'historias'> & {
    readonly guardadas?: readonly HistoriaGuardada<Accion>[];
  } = {},
): void {
  const numRuns = casos(opciones.historias ?? HISTORIAS);
  const examples = comoLasDelAzar(mesa, opciones.guardadas ?? []);
  test.prop([fc.nat(), decisiones(horizonteMayor(mesa), acciones)], { numRuns, examples })(
    `la mesa ${mesa.ficha.id} acepta cualquier acción del lector en cualquier momento`,
    (escena, lista) => {
      expect(explicar(revisarRecorrido(mesa, escena, lista))).toBe('');
    },
    plazoDe(numRuns),
  );
}

/**
 * Busca al azar una historia con defectos y devuelve los de la más corta que encuentre, o una lista
 * vacía. Sirve para probar el propio arnés.
 */
export function buscarDefectosAlAzar<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  {
    acciones,
    semilla,
    historias: numRuns = HISTORIAS,
  }: { acciones?: fc.Arbitrary<Accion>; semilla?: number; historias?: number } = {},
): readonly Defecto[] {
  const propiedad = fc.property(
    fc.nat(),
    decisiones(horizonteMayor(mesa), acciones),
    (escena, lista) => revisarRecorrido(mesa, escena, lista).length === 0,
  );
  const resultado = fc.check(propiedad, {
    numRuns,
    ...(semilla === undefined ? {} : { seed: semilla }),
  });
  if (!resultado.failed || resultado.counterexample === null) return [];
  const [escena, lista] = resultado.counterexample;
  return revisarRecorrido(mesa, escena, lista);
}
