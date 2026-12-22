import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { iniciarEjecucion, opcionesDe, pasosPosibles, type Motivo } from './ejecucion.ts';
import { explorar } from './exploracion.ts';
import type { IdEvento } from './grafo.ts';
import { REGLAS, type Arista, type Regla } from './ordenes.ts';
import { ORDENES, ordenesAdmitidas, registrosDe, type Instruccion, type Programa } from './programa.ts';

/**
 * Programas de dos o tres hilos con todo lo que tiene la mesa, también bucles y cerrojos, que no pasan por
 * el contraste de `pruebas/lab09/intercalar/`. Todas las variables son atómicas: aquí no se buscan carreras.
 */
const VARIABLES = [
  { nombre: 'x', atomica: true },
  { nombre: 'y', atomica: true },
] as const;
const variable = fc.constantFrom('x', 'y');
const valor = fc.integer({ min: 0, max: 2 });
const base = { orden: 'relaxed' } as const;

const suelta: fc.Arbitrary<Instruccion> = fc.oneof(
  fc.record({ tipo: fc.constant('guardar' as const), variable, valor }),
  fc.record({ tipo: fc.constant('cargar' as const), variable, registro: fc.constant('r') }),
  fc.record({ tipo: fc.constant('sumar' as const), variable, operando: fc.constant(1) }).map((una) => ({
    ...una,
    ...base,
  })),
  fc.record({ tipo: fc.constant('girar' as const), variable }).map((una) => ({ ...una, ...base })),
  fc.record({ tipo: fc.constant('esperar' as const), variable, valor }).map((una) => ({ ...una, ...base })),
  fc.constant<Instruccion>({ tipo: 'valla', orden: 'seq_cst' }),
);

/** Una línea con cualquiera de los órdenes que admite. */
const linea = fc.tuple(suelta, fc.nat({ max: ORDENES.length - 1 })).map(([una, cual]): Instruccion => {
  const admitidas = ordenesAdmitidas({ variables: VARIABLES, hilos: [] }, una);
  const orden = admitidas[cual % Math.max(1, admitidas.length)];
  if (orden === undefined) return una;
  const conEse = { ...una, orden };
  return conEse;
});

const cerrojo = { cerrojo: 'm' } as const;
const trozo = fc.oneof(
  { weight: 4, arbitrary: linea.map((una): readonly Instruccion[] => [una]) },
  {
    weight: 1,
    arbitrary: linea.map((una): readonly Instruccion[] => [
      { tipo: 'bloquear', ...cerrojo },
      una,
      { tipo: 'desbloquear', ...cerrojo },
    ]),
  },
);

const programa: fc.Arbitrary<Programa> = fc
  .oneof(
    fc.array(fc.array(trozo, { minLength: 1, maxLength: 3 }), { minLength: 2, maxLength: 2 }),
    fc.array(fc.array(trozo, { minLength: 1, maxLength: 2 }), { minLength: 3, maxLength: 3 }),
  )
  .map((hilos) => {
    const conRegistros = hilos.map((trozos, hilo) =>
      trozos
        .flat()
        .map((una, posicion) =>
          una.tipo === 'cargar' ? { ...una, registro: `r${hilo + 1}${posicion + 1}` } : una,
        ),
    );
    return {
      variables: VARIABLES,
      cerrojos: ['m'],
      hilos: conRegistros,
      observar: [...registrosDe(conRegistros.flat()), 'x', 'y'],
    };
  });

describe('una regla más floja no pierde ningún final', () => {
  test.prop([
    programa,
    fc.constantFrom<readonly [Regla, Regla]>(
      ['sc', 'x86'],
      ['sc', 'armv8'],
      ['sc', 'norma'],
      ['x86', 'cpp'],
      ['armv8', 'cpp'],
      ['norma', 'cpp'],
    ),
  ])('lo que sale turnándose sale en las máquinas, y lo de las máquinas, en C++', (uno, [firme, floja]) => {
    const [pocos, muchos] = [explorar(uno, firme), explorar(uno, floja)];
    fc.pre(pocos !== null && muchos !== null);
    expect(muchos.finales).toEqual(expect.arrayContaining([...pocos.finales]));
  });
});

describe('lo que se cuenta de una elección imposible es verdad', () => {
  const ESCRIBEN = ['guardar', 'sumar', 'intercambiar', 'girar', 'bloquear', 'desbloquear'];
  const NO_LEEN = ['guardar', 'desbloquear', 'valla'];
  const sitio = (id: IdEvento): { readonly hilo: number; readonly linea: number } => {
    const [, hilo = '0', linea = '0'] = /^hilo-(\d+)\/linea-(\d+)$/u.exec(id) ?? [];
    return { hilo: Number(hilo), linea: Number(linea) };
  };

  function comprobarArista(uno: Programa, { desde, hasta, porque, mediante }: Arista): void {
    const tipo = (id: IdEvento): string =>
      uno.hilos[sitio(id).hilo - 1]?.[sitio(id).linea - 1]?.tipo ?? 'guardar';
    const [a, b] = mediante ?? [desde, hasta];
    const [escribeA, escribeB] = [ESCRIBEN.includes(tipo(a)), ESCRIBEN.includes(tipo(b))];
    const [leeA, leeB] = [!NO_LEEN.includes(tipo(a)), !NO_LEEN.includes(tipo(b))];
    switch (porque) {
      case 'ocurre-antes':
        return;
      case 'lee-de':
        expect([escribeA, leeB]).toEqual([true, true]);
        return;
      case 'escribe-antes':
        expect([escribeA, escribeB]).toEqual([true, true]);
        return;
      case 'lee-antes':
        expect([leeA, escribeB]).toEqual([true, true]);
        return;
      case 'lee-algo-posterior':
        expect([escribeB, leeB]).toEqual([false, true]);
        return;
      // Las demás hablan de dos líneas de un mismo hilo, la primera delante.
      case 'programa':
      case 'en-orden':
      case 'lleva-lock':
      case 'valla':
      case 'adquiere':
      case 'libera':
      case 'libera-y-adquiere':
      case 'dato':
      case 'salto':
      case 'sobrescribe':
      case 'lee-lo-suyo':
        expect(sitio(desde).hilo).toBe(sitio(hasta).hilo);
        expect(sitio(desde).linea).toBeLessThan(sitio(hasta).linea);
    }
  }

  function comprobar(uno: Programa, hilo: number, motivo: Motivo): void {
    if (motivo.clase === 'ciclo') {
      expect(motivo.aristas.length).toBeGreaterThan(1);
      for (const arista of motivo.aristas) comprobarArista(uno, arista);
    }
    if (motivo.clase !== 'tapada') return;
    if (motivo.aviso === null) expect(sitio(motivo.por).hilo).toBe(hilo);
    else {
      expect(sitio(motivo.por).hilo).not.toBe(hilo);
      expect(sitio(motivo.aviso.en).hilo).toBe(hilo);
      expect(sitio(motivo.aviso.de).hilo).not.toBe(hilo);
    }
  }

  test.prop([programa, fc.constantFrom(...REGLAS), fc.array(fc.nat(), { minLength: 12, maxLength: 12 })])(
    'cada razón nombra líneas que hacen lo que dice',
    (uno, regla, tiradas) => {
      let ejecucion = iniciarEjecucion(uno);
      for (const tirada of tiradas) {
        for (const posicion of uno.hilos.keys()) {
          for (const { motivo } of opcionesDe(uno, regla, ejecucion, posicion + 1)) {
            if (motivo !== null) comprobar(uno, posicion + 1, motivo);
          }
        }
        const pasos = pasosPosibles(uno, regla, ejecucion);
        const dado = pasos[tirada % Math.max(1, pasos.length)];
        if (dado === undefined) return;
        ({ ejecucion } = dado);
      }
    },
  );
});
