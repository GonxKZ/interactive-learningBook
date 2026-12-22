/**
 * Las dos maneras de guardar contra un modelo que no se parece a ninguna: un mapa por entidad. Lo que
 * tiene cada una y lo que encuentra la consulta tiene que ser lo mismo.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { COMPONENTES } from './componentes.ts';
import type { Componente } from './componentes.ts';
import { lugarDe } from './dispersos.ts';
import { lasVivas, vivaEn } from './entidades.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { recorridos } from './recorridos.ts';
import { filaDe } from './tablas.ts';

type Referencia = ReadonlyMap<number, ReadonlySet<Componente>>;

const componente = fc.constantFrom(...COMPONENTES);
const indice = fc.nat(12);
const ordenes = fc.array(
  fc.oneof(
    fc
      .tuple(fc.constantFrom('poner' as const, 'quitar' as const), indice, componente)
      .map(([tipo, cual, que]): Accion => ({ tipo, indice: cual, componente: que })),
    fc.subarray([...COMPONENTES]).map((componentes): Accion => ({ tipo: 'crear', componentes })),
    indice.map((cual): Accion => ({ tipo: 'destruir', indice: cual })),
  ),
  { maxLength: 60 },
);
const configuraciones = fc.record({
  semilla: fc.nat(1000),
  cuantas: fc.integer({ min: 1, max: 10 }),
  reparto: fc.constantFrom('juego' as const, 'parecidas' as const, 'mezcladas' as const),
  bytesDeDibujo: fc.constantFrom(16 as const, 64 as const),
  consulta: fc.subarray([...COMPONENTES], { minLength: 1 }),
  grupo: fc.boolean(),
  bitsDeGeneracion: fc.constantFrom(0 as const, 2 as const, 12 as const),
  guion: fc.constant([]),
}) satisfies fc.Arbitrary<Configuracion>;

const enDispersos = ({ dispersos }: Estado, cual: number): Set<Componente> =>
  new Set(COMPONENTES.filter((uno) => lugarDe(dispersos, uno, cual) !== null));

const alEmpezar = (estado: Estado): Referencia =>
  new Map(lasVivas(estado.entidades).map(({ indice: cual }) => [cual, enDispersos(estado, cual)]));

/** Lo que haría la orden en el modelo. Al crear, el índice lo dice el motor: se comprueba aparte. */
function anotar(referencia: Referencia, accion: Accion, despues: Estado): Referencia {
  const nueva = new Map(referencia);
  if (accion.tipo === 'destruir') nueva.delete(accion.indice);
  if (accion.tipo === 'crear') {
    const recien = lasVivas(despues.entidades).at(-1);
    if (recien !== undefined) {
      expect(referencia.has(recien.indice)).toBe(false);
      nueva.set(recien.indice, new Set(accion.componentes));
    }
  }
  if (accion.tipo === 'poner' || accion.tipo === 'quitar') {
    const suyos = nueva.get(accion.indice);
    if (suyos !== undefined) {
      const cambiados = new Set(suyos);
      if (accion.tipo === 'poner') cambiados.add(accion.componente);
      else cambiados.delete(accion.componente);
      nueva.set(accion.indice, cambiados);
    }
  }
  return nueva;
}

describe('contra un modelo con mapas', () => {
  test.prop([configuraciones, ordenes])(
    'cada entidad tiene lo que se le ha puesto',
    (configuracion, lista) => {
      let estado = motor.iniciar(configuracion);
      let referencia = alEmpezar(estado);
      for (const accion of lista) {
        estado = motor.reducir(estado, accion).estado;
        referencia = anotar(referencia, accion, estado);
        expect(new Set(lasVivas(estado.entidades).map(({ indice: cual }) => cual))).toEqual(
          new Set(referencia.keys()),
        );
        for (const [cual, suyos] of referencia) {
          expect(enDispersos(estado, cual)).toEqual(suyos);
          const { valores = {} } = filaDe(estado.tablas, cual) ?? {};
          expect(new Set(COMPONENTES.filter((uno) => valores[uno] !== undefined))).toEqual(suyos);
        }
        for (const { nombre, seCumple } of motor.invariantes)
          expect([nombre, seCumple(estado)]).toEqual([nombre, true]);
      }
    },
  );

  test.prop([configuraciones, ordenes])(
    'la consulta encuentra a las que lo tienen todo, una vez',
    (configuracion, lista) => {
      const estado = lista.reduce(
        (actual, accion) => motor.reducir(actual, accion).estado,
        motor.iniciar(configuracion),
      );
      const { consulta } = estado.configuracion;
      const esperadas = lasVivas(estado.entidades)
        .map(({ indice: cual }) => cual)
        .filter((cual) => consulta.every((uno) => lugarDe(estado.dispersos, uno, cual) !== null))
        .toSorted((a, b) => a - b);
      const { enDispersos: unas, enTablas: otras } = recorridos(estado);
      const ordenadas = (visitas: readonly { readonly indice: number }[]) =>
        visitas.map(({ indice: cual }) => cual).toSorted((a, b) => a - b);
      expect(ordenadas(unas.filter(({ encaja }) => encaja))).toEqual(esperadas);
      expect(ordenadas(otras)).toEqual(esperadas);
      for (const { indice: cual } of otras) expect(vivaEn(estado.entidades, cual)).toBeDefined();
    },
  );
});
