/**
 * Un programa cualquiera y lo que debería quedar vivo, calculado sin direcciones, sin colores y sin
 * recolector: un grafo de nombres y un recorrido desde las raíces. No comparte nada con el motor.
 */
import { fc } from '@fast-check/vitest';
import type { Barrera, Configuracion, Instruccion, ObjetoInicial, RaizInicial } from '../tipos.ts';

export interface Grafo {
  readonly campos: ReadonlyMap<string, readonly (string | null)[]>;
  readonly raices: ReadonlyMap<string, string | null>;
}

export function vivosDe({ campos, raices }: Grafo): readonly string[] {
  const vivos = new Set<string>();
  const seguir = (id: string | null): void => {
    if (id === null || vivos.has(id)) return;
    vivos.add(id);
    for (const hijo of campos.get(id) ?? []) seguir(hijo);
  };
  for (const objeto of raices.values()) seguir(objeto);
  return [...vivos].sort();
}

export function grafoDe({ objetos, raices }: Pick<Configuracion, 'objetos' | 'raices'>): Grafo {
  return {
    campos: new Map(objetos.map(({ id, campos }) => [id, campos])),
    raices: new Map(raices.map(({ nombre, objeto }) => [nombre, objeto])),
  };
}

export function ejecutarEnElGrafo({ campos, raices }: Grafo, instruccion: Instruccion): Grafo {
  switch (instruccion.tipo) {
    case 'crear': {
      const id = instruccion.id ?? '';
      const vacios = Array.from({ length: instruccion.campos }, () => null);
      return {
        campos: new Map([...campos, [id, vacios]]),
        raices: new Map([...raices, [instruccion.raiz, id]]),
      };
    }
    case 'enlazar': {
      const nuevos = (campos.get(instruccion.objeto) ?? []).map((antes, campo) =>
        campo === instruccion.campo ? instruccion.hacia : antes,
      );
      return { campos: new Map([...campos, [instruccion.objeto, nuevos]]), raices };
    }
    case 'apuntar':
      return { campos, raices: new Map([...raices, [instruccion.raiz, instruccion.hacia]]) };
    case 'usar':
    case 'recolectar':
      return { campos, raices };
  }
}

export const grafoAlFinal = (configuracion: Configuracion): Grafo =>
  configuracion.programa.reduce(ejecutarEnElGrafo, grafoDe(configuracion));

const NOMBRES = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
const RAICES = ['x', 'y'] as const;

export interface Semilla {
  readonly campos: readonly (readonly (number | null)[])[];
  readonly raices: readonly (number | null)[];
  readonly decisiones: readonly (readonly [number, number, number, number])[];
}

const elegir = <T>(lista: readonly T[], numero: number): T | undefined => lista[numero % lista.length];

/** Convierte números cualesquiera en un montón y un programa que solo nombra lo que alcanza. */
export function sembrar({
  campos,
  raices,
  decisiones,
}: Semilla): Pick<Configuracion, 'objetos' | 'raices' | 'programa'> {
  const ids = NOMBRES.slice(0, campos.length);
  const objetos = campos.map((suyos, lugar): ObjetoInicial => ({
    id: ids[lugar] ?? 'a',
    tamano: 3 + (lugar % 2),
    campos: suyos.map((numero) => (numero === null ? null : (elegir(ids, numero) ?? null))),
  }));
  const iniciales = RAICES.map((nombre, lugar): RaizInicial => ({
    nombre,
    tipo: lugar === 0 ? 'pila' : 'estatica',
    objeto: elegir(ids, raices[lugar] ?? 0) ?? null,
  }));
  let grafo = grafoDe({ objetos, raices: iniciales });
  const programa: Instruccion[] = [];
  let creados = 0;
  for (const [clase, uno, dos, tres] of decisiones) {
    const vivos = vivosDe(grafo);
    const objeto = elegir(vivos, uno);
    const hacia = tres % 3 === 0 ? null : (elegir(vivos, tres) ?? null);
    const raiz = elegir(RAICES, dos) ?? 'x';
    let instruccion: Instruccion;
    if (clase % 6 === 0) {
      creados += 1;
      instruccion = { tipo: 'crear', raiz, tamano: 3, campos: 2, id: `n${creados}` };
    } else if (clase % 6 === 1) instruccion = { tipo: 'apuntar', raiz, hacia };
    else if (objeto === undefined) instruccion = { tipo: 'recolectar' };
    else instruccion = { tipo: 'enlazar', objeto, campo: dos % 2, hacia };
    grafo = ejecutarEnElGrafo(grafo, instruccion);
    programa.push(instruccion);
  }
  return { objetos, raices: iniciales, programa };
}

const puntero = fc.option(fc.nat({ max: 5 }));

export const semillas = (instrucciones: number): fc.Arbitrary<Semilla> =>
  fc.record({
    campos: fc.array(fc.tuple(puntero, puntero), { minLength: 1, maxLength: 5 }),
    raices: fc.tuple(puntero, puntero),
    decisiones: fc.array(
      fc.tuple(fc.nat({ max: 5 }), fc.nat({ max: 9 }), fc.nat({ max: 9 }), fc.nat({ max: 9 })),
      { maxLength: instrucciones },
    ),
  });

/** Un montón holgado con el recolector concurrente que se pida. */
export const concurrente = (semilla: Semilla, barrera: Barrera, compacta = false): Configuracion => ({
  celdas: 64,
  algoritmo: compacta ? 'marcar-y-compactar' : 'marcar-y-barrer',
  modo: 'concurrente',
  barrera,
  ...sembrar(semilla),
});
