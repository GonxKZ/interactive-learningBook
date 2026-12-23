import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { comprobar } from '../_pruebas/implementaciones.ts';
import { programaDe } from '../_pruebas/programas-al-azar.ts';
import {
  ejecutar,
  moverParticulas,
  type Condiciones,
  type Implementacion,
  type Particula,
} from '../anfitrion.ts';
import { interpretar } from '../interprete.ts';
import { buscar } from '../tablas.ts';
import { constantes, definiciones, disponibles, signos, vivas } from './analisis-de-flujo.ts';
import { bajar } from './bajar.ts';
import { calcularDominancia, domina, postordenInverso } from './dominancia.ts';
import { ejecutarIr } from './ejecutar-ir.ts';
import { ESTRATEGIAS, ORDENES, resolverFlujo, type AnalisisDeFlujo } from './flujo.ts';
import {
  escribirFuncionIr,
  nombreDeRegistro,
  sucesoresDe,
  type Bloque,
  type FuncionIr,
  type ProgramaIr,
} from './ir.ts';
import { loQueCambia, NOMBRES_DE_PASES, optimizar } from './pases.ts';
import { conFisicos, interferenciasDe, repartir } from './registros.ts';
import { anidar } from './seleccion.ts';
import { quitarPhis } from './sin-ssa.ts';
import { construirSsaDeBraun } from './ssa-de-braun.ts';
import { construirSsa, defectosDeSsa } from './ssa.ts';

const cinta = fc.array(fc.nat({ max: 0xffff }), { minLength: 1, maxLength: 300, size: 'max' });
const condiciones: fc.Arbitrary<Condiciones> = fc.record({
  caja: fc.constant({ radio: 1.5, lado: 10 }),
  limites: fc.record({ presupuesto: fc.nat({ max: 400 }), niveles: fc.integer({ min: 20, max: 200 }) }),
});
const PARTICULA: Particula = { id: 7n, x: 10.1, y: 1.1, vx: 2, vy: -3, edad: 0n };

const enTodas = (programa: ProgramaIr, cambiar: (funcion: FuncionIr) => FuncionIr): ProgramaIr => ({
  ...programa,
  funciones: new Map(Array.from(programa.funciones, ([nodo, funcion]) => [nodo, cambiar(funcion)])),
});

/** Comprueba que una versión del programa hace lo mismo que el intérprete. */
function haceLoMismo(fuente: string, limites: Condiciones, programa: ProgramaIr): void {
  const comprobado = comprobar(fuente);
  const observar = (implementacion: Implementacion): unknown => ({
    principal: ejecutar(implementacion, comprobado, limites),
    reglas: moverParticulas(implementacion(comprobado, limites), [PARTICULA], 0.25),
  });
  expect(observar(ejecutarIr(programa))).toEqual(observar(interpretar));
}

const cuantasPhis = ({ bloques }: FuncionIr): number =>
  bloques.reduce(
    (suma, { instrucciones }) => suma + instrucciones.filter(({ operacion }) => operacion === 'phi').length,
    0,
  );

describe('la representación intermedia hace lo mismo que el programa', () => {
  test.prop([cinta, condiciones])('recién bajada', (decisiones, limites) => {
    const fuente = programaDe(decisiones);
    haceLoMismo(fuente, limites, bajar(comprobar(fuente)));
  });

  test.prop([cinta, condiciones])(
    'en cualquiera de las formas SSA, y al salir de ella',
    (decisiones, limites) => {
      const fuente = programaDe(decisiones);
      const programa = bajar(comprobar(fuente));
      for (const construir of [
        (funcion: FuncionIr) => construirSsa(funcion, 'minima'),
        (funcion: FuncionIr) => construirSsa(funcion, 'podada'),
        (funcion: FuncionIr) => construirSsaDeBraun(funcion),
      ]) {
        const enSsa = enTodas(programa, construir);
        for (const funcion of enSsa.funciones.values()) expect(defectosDeSsa(funcion)).toEqual([]);
        haceLoMismo(fuente, limites, enSsa);
        haceLoMismo(fuente, limites, enTodas(enSsa, quitarPhis));
      }
    },
  );

  const pase = fc.constantFrom(...NOMBRES_DE_PASES);
  test.prop([cinta, condiciones, fc.array(pase, { minLength: 1, maxLength: 8 })])(
    'después de aplicar los pases en cualquier orden',
    (decisiones, limites, pases) => {
      const fuente = programaDe(decisiones);
      const enSsa = enTodas(bajar(comprobar(fuente)), (funcion) => construirSsa(funcion));
      const optimizado = optimizar(enSsa, pases);
      for (const funcion of optimizado.funciones.values()) expect(defectosDeSsa(funcion)).toEqual([]);
      haceLoMismo(fuente, limites, optimizado);
      haceLoMismo(fuente, limites, enTodas(optimizado, quitarPhis));
    },
  );

  const metodo = fc.constantFrom('coloreado' as const, 'barrido' as const, 'barrido-con-huecos' as const);
  test.prop([cinta, condiciones, metodo, fc.integer({ min: 3, max: 8 })])(
    'con cualquier reparto de registros, por pocos que haya',
    (decisiones, limites, comoRepartir, registros) => {
      const fuente = programaDe(decisiones);
      const enSsa = enTodas(bajar(comprobar(fuente)), (funcion) => construirSsa(funcion));
      const repartido = enTodas(optimizar(enSsa, ['copias', 'muertas']), (funcion) => {
        const reparto = repartir(anidar(quitarPhis(funcion)), { metodo: comoRepartir, registros });
        for (const fisico of reparto.fisicos.values()) expect(fisico).toBeLessThan(registros);
        const juntos = Array.from(interferenciasDe(reparto.funcion)).flatMap(([uno, vecinos]) =>
          Array.from(vecinos).filter((otro) => reparto.fisicos.get(otro) === reparto.fisicos.get(uno)),
        );
        expect(juntos).toEqual([]);
        return conFisicos(reparto);
      });
      haceLoMismo(fuente, limites, repartido);
    },
  );
});

describe('lo que se enseña de una función', () => {
  const pases = fc.array(fc.constantFrom(...NOMBRES_DE_PASES), { minLength: 1, maxLength: 8 });
  const repetidos = (nombres: readonly string[]): readonly string[] =>
    nombres.filter((nombre, lugar) => nombres.indexOf(nombre) !== lugar);

  test.prop([cinta, pases])(
    'cada registro y cada bloque tienen un nombre que no lleva ningún otro',
    (decisiones, elegidos) => {
      const programa = bajar(comprobar(programaDe(decisiones)));
      const optimizado = optimizar(enTodas(programa, construirSsa), elegidos);
      for (const version of [programa, optimizado, enTodas(optimizado, quitarPhis)]) {
        for (const funcion of version.funciones.values()) {
          expect(repetidos(funcion.registros.map((_, numero) => nombreDeRegistro(funcion, numero)))).toEqual(
            [],
          );
          expect(repetidos(funcion.bloques.map(({ nombre }) => nombre))).toEqual([]);
        }
      }
    },
  );

  test.prop([cinta, pases])(
    'si un pase cambia algo, se cuenta, y lo que se mueve estaba y sigue estando',
    (decisiones, elegidos) => {
      let actual = enTodas(bajar(comprobar(programaDe(decisiones))), construirSsa);
      for (const pase of elegidos) {
        const siguiente = optimizar(actual, [pase]);
        for (const [nodo, despues] of siguiente.funciones) {
          const antes = buscar(actual.funciones, nodo);
          const { iguales, quita, pone, mueve, aparece, desaparece } = loQueCambia(antes, despues);
          expect(iguales).toBe([quita, pone, mueve, aparece, desaparece].every(({ length }) => length === 0));
          const [viejo, nuevo] = [escribirFuncionIr(antes), escribirFuncionIr(despues)];
          for (const texto of [...quita, ...mueve.map((una) => una.texto)]) expect(viejo).toContain(texto);
          for (const texto of [...pone, ...mueve.map((una) => una.texto)]) expect(nuevo).toContain(texto);
          for (const bloque of aparece) expect(viejo).not.toContain(`\n${bloque}:`);
          for (const { bloque } of desaparece) expect(nuevo).not.toContain(`\n${bloque}:`);
        }
        actual = siguiente;
      }
    },
  );
});

describe('las phi', () => {
  test.prop([cinta])(
    'de la forma podada nunca son más que las de la mínima, y son las de Braun',
    (decisiones) => {
      for (const funcion of bajar(comprobar(programaDe(decisiones))).funciones.values()) {
        const podada = cuantasPhis(construirSsa(funcion, 'podada'));
        expect(podada).toBeLessThanOrEqual(cuantasPhis(construirSsa(funcion, 'minima')));
        expect(cuantasPhis(construirSsaDeBraun(funcion))).toBe(podada);
      }
    },
  );
});

/** Un grafo de bloques cualquiera, sin instrucciones: hasta dos salidas por bloque. */
const grafo = fc
  .array(fc.array(fc.nat({ max: 11 }), { maxLength: 2 }), { minLength: 1, maxLength: 12 })
  .map((salidas): readonly Bloque[] =>
    salidas.map((suyas, id) => {
      const [a, b = a] = suyas.map((otro) => otro % salidas.length);
      const nombre = `b${id}`;
      const condicion = { clase: 'constante', valor: true } as const;
      return {
        id,
        nombre,
        instrucciones: [],
        final:
          a === undefined || b === undefined
            ? { clase: 'devuelve', valor: null, nodo: 0 }
            : { clase: 'si', condicion, cierto: a, falso: b, nodo: 0 },
      };
    }),
  );

const alcanzablesSin = (bloques: readonly Bloque[], quitado: number): ReadonlySet<number> => {
  const vistos = new Set<number>();
  const pendientes = quitado === 0 ? [] : [0];
  for (let id = pendientes.pop(); id !== undefined; id = pendientes.pop()) {
    if (vistos.has(id) || id === quitado) continue;
    vistos.add(id);
    const bloque = bloques[id];
    if (bloque !== undefined) pendientes.push(...sucesoresDe(bloque.final));
  }
  return vistos;
};

describe('la dominancia', () => {
  test.prop([grafo])('es la de la definición: sin ese bloque no se llega', (bloques) => {
    const dominancia = calcularDominancia(bloques);
    const alcanzables = alcanzablesSin(bloques, -1);
    expect(new Set(postordenInverso(bloques))).toEqual(alcanzables);
    for (const uno of alcanzables) {
      const sin = alcanzablesSin(bloques, uno);
      for (const otro of alcanzables) expect(domina(dominancia, uno, otro)).toBe(!sin.has(otro));
      // La frontera: domina a alguno de los anteriores, pero no a él, o es él mismo.
      const frontera = Array.from(alcanzables).filter(
        (otro) =>
          (dominancia.llegan.get(otro) ?? []).some((anterior) => domina(dominancia, uno, anterior)) &&
          (uno === otro || !domina(dominancia, uno, otro)),
      );
      expect(new Set(dominancia.frontera.get(uno))).toEqual(new Set(frontera));
    }
  });
});

describe('el flujo de datos', () => {
  const daLoMismo = <Hecho>(funcion: FuncionIr, analisis: AnalisisDeFlujo<Hecho>): void => {
    const { antes, despues } = resolverFlujo(funcion, analisis);
    const escribir = (hechos: ReadonlyMap<number, Hecho>): unknown =>
      Array.from(hechos, ([bloque, hecho]) => [bloque, analisis.escribir(hecho)] as const).sort(
        ([a], [b]) => a - b,
      );
    for (const estrategia of ESTRATEGIAS) {
      for (const orden of ORDENES) {
        const otra = resolverFlujo(funcion, analisis, { estrategia, orden });
        expect(escribir(otra.antes)).toEqual(escribir(antes));
        expect(escribir(otra.despues)).toEqual(escribir(despues));
      }
    }
  };
  test.prop([cinta])('acaba en lo mismo con cualquier estrategia y en cualquier orden', (decisiones) => {
    for (const funcion of bajar(comprobar(programaDe(decisiones))).funciones.values()) {
      daLoMismo(funcion, vivas(funcion));
      daLoMismo(funcion, definiciones(funcion));
      daLoMismo(funcion, disponibles(funcion));
      daLoMismo(funcion, constantes(funcion, 'todos'));
      daLoMismo(funcion, constantes(funcion));
      daLoMismo(funcion, signos(funcion));
    }
  });
});
