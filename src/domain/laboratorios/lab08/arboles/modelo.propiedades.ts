/** Las tres estructuras contra un `Set`, con miles de operaciones al azar y sus reglas después de cada una. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { planoDe } from './anatomia.ts';
import { NADA, NEGRO, clavesDe, nodoRojinegro, normalizar } from './modelo.ts';
import type { EstadoDelArbol, Operacion } from './modelo.ts';
import { aplicarPaso, aplicarPlan, dondeSeEncuentra, montar, planear } from './planes.ts';
import { cumpleLasReglasDelColor, estaBienLleno, nadiePisaANadie, salenEnOrden } from './reglas.ts';

const deMenorAMayor = (claves: Iterable<number>): readonly number[] =>
  [...claves].sort((una, otra) => una - otra);

const formas = fc
  .record({
    estrategia: fc.constantFrom('rojinegro' as const, 'b' as const, 'ordenado' as const),
    hijos: fc.constantFrom(4, 8, 16, 32),
    recambios: fc.nat(40),
    semilla: fc.nat(),
    principio: fc.constantFrom(0, 16, 32, 48),
  })
  .map(normalizar);

const claves = fc.nat(60);
const operaciones = fc.array(
  fc.record({
    tipo: fc.constantFrom(
      'poner' as const,
      'poner' as const,
      'quitar' as const,
      'quitar' as const,
      'buscar' as const,
      'recorrer' as const,
    ),
    clave: claves,
  }),
  { maxLength: 40 },
);

/** Lo que tendría que contestar cada operación. Cambia el modelo. */
function esperado(modelo: Set<number>, { tipo, clave }: Operacion): unknown {
  switch (tipo) {
    case 'buscar':
      return { tipo: modelo.has(clave) ? 'esta' : 'no-esta' };
    case 'poner':
      if (modelo.has(clave)) return { tipo: 'ya-estaba' };
      modelo.add(clave);
      return { tipo: 'puesta' };
    case 'quitar':
      return { tipo: modelo.delete(clave) ? 'quitada' : 'no-estaba' };
    case 'recorrer':
      return { tipo: 'recorrido', claves: deMenorAMayor(modelo) };
  }
}

function comprobar(estado: EstadoDelArbol, modelo: ReadonlySet<number>): void {
  expect(clavesDe(estado)).toEqual(deMenorAMayor(modelo));
  expect({
    enOrden: salenEnOrden(estado),
    colores: cumpleLasReglasDelColor(estado),
    lleno: estaBienLleno(estado),
    sinPisarse: nadiePisaANadie(estado),
  }).toEqual({ enOrden: true, colores: true, lleno: true, sinPisarse: true });
}

describe('las tres estructuras', () => {
  test.prop([formas, fc.uniqueArray(claves, { maxLength: 60 }), operaciones], { numRuns: 250 })(
    'contestan lo mismo que un conjunto y cumplen sus reglas después de cada operación',
    (forma, inicial, lista) => {
      const modelo = new Set(inicial);
      let estado = montar(forma, inicial);
      comprobar(estado, modelo);
      for (const operacion of lista) {
        const plan = planear(estado, operacion);
        expect(plan.resultado).toEqual(esperado(modelo, operacion));
        // Dar los pasos de uno en uno y darlos de golpe dejan lo mismo.
        const deUnoEnUno = plan.pasos.reduce(aplicarPaso, estado);
        estado = aplicarPlan(estado, plan);
        expect(deUnoEnUno).toEqual(estado);
        comprobar(estado, modelo);
      }
      for (const clave of modelo) expect(dondeSeEncuentra(estado, clave)).not.toBeNull();
    },
  );

  test.prop([formas, fc.uniqueArray(fc.nat(5000), { minLength: 200, maxLength: 400 })], { numRuns: 12 })(
    'también con cientos de claves y todas las quitadas al azar',
    (forma, inicial) => {
      let estado = montar({ ...forma, recambios: 500 }, inicial);
      const modelo = new Set(inicial);
      comprobar(estado, modelo);
      for (const clave of inicial.slice(0, 150)) {
        estado = aplicarPlan(estado, planear(estado, { tipo: 'quitar', clave }));
        modelo.delete(clave);
      }
      comprobar(estado, modelo);
    },
  );
});

/** Las claves de cada nodo negro con las de sus hijas rojas, que es lo que sería un nodo de un B-tree. */
function negrosConSusRojas(estado: EstadoDelArbol): readonly string[] {
  const roja = (nodo: number): readonly number[] => {
    if (nodo === NADA) return [];
    const { color, clave } = nodoRojinegro(estado.memoria, nodo);
    return color === NEGRO ? [] : [clave];
  };
  return [...planoDe(estado).nodos.values()].flatMap((nodo) =>
    nodo.de === 'rojinegro' && nodo.color === NEGRO
      ? [[...roja(nodo.izquierda), nodo.clave, ...roja(nodo.derecha)].join(' ')]
      : [],
  );
}
const nodosDelB = (estado: EstadoDelArbol): readonly string[] =>
  [...planoDe(estado).nodos.values()].flatMap((nodo) => (nodo.de === 'b' ? [nodo.claves.join(' ')] : []));

describe('el rojinegro y el B-tree de cuatro hijos', () => {
  test.prop([fc.uniqueArray(fc.nat(500), { maxLength: 80 })], { numRuns: 200 })(
    'son el mismo árbol si solo se ponen claves: cada nodo del B-tree es un negro con sus rojas',
    (inicial) => {
      const comun = { hijos: 4, recambios: 0, semilla: 0, principio: 16 };
      const rojinegro = montar({ ...comun, estrategia: 'rojinegro' }, inicial);
      const b = montar({ ...comun, estrategia: 'b' }, inicial);
      expect([...negrosConSusRojas(rojinegro)].sort()).toEqual([...nodosDelB(b)].sort());
    },
  );
});
