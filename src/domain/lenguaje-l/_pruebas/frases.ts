/** Frases al azar de la gramática de L. No tienen por qué tener sentido, pero están bien escritas. */
import { fc } from '@fast-check/vitest';
import { GRAMATICA_DE_L, type Ebnf, type Terminal } from '../gramatica.ts';

/** Reglas que hay que abrir, como poco, para acabar una frase por ese camino. */
function costes(): (ebnf: Ebnf) => number {
  const deRegla = new Map<string, number>();
  const coste = (ebnf: Ebnf): number => {
    switch (ebnf.tipo) {
      case 'ficha':
      case 'opcional':
      case 'repetida':
        return 0;
      case 'regla':
        return (deRegla.get(ebnf.nombre) ?? Infinity) + 1;
      case 'secuencia':
        return Math.max(0, ...ebnf.partes.map(coste));
      case 'alternativa':
        return Math.min(...ebnf.opciones.map(coste));
    }
  };
  for (let cambia = true; cambia;) {
    cambia = false;
    for (const [nombre, cuerpo] of GRAMATICA_DE_L) {
      const nuevo = coste(cuerpo);
      if (nuevo < (deRegla.get(nombre) ?? Infinity)) {
        deRegla.set(nombre, nuevo);
        cambia = true;
      }
    }
  }
  return coste;
}

const coste = costes();

const LEXEMAS: Partial<Record<Terminal, readonly string[]>> = {
  nombre: ['a', 'b', 'x', 'y', 'o', 'Punto', 'Ent', 'raíz'],
  entero: ['0', '7', '9_000'],
  real: ['2.5', '1.0e-9'],
  texto: ['""', '"año"', '"\\n\\u{1F680}"'],
};

const HONDURA = 45;

const hechas = new Map<Ebnf, Map<number, fc.Arbitrary<readonly string[]>>>();

function frase(ebnf: Ebnf, hondura: number): fc.Arbitrary<readonly string[]> {
  const porHondura = hechas.get(ebnf) ?? new Map<number, fc.Arbitrary<readonly string[]>>();
  hechas.set(ebnf, porHondura);
  const hecha = porHondura.get(hondura) ?? construir(ebnf, hondura);
  porHondura.set(hondura, hecha);
  return hecha;
}

const NADA: fc.Arbitrary<readonly string[]> = fc.constant([]);

const seguidas = (partes: readonly fc.Arbitrary<readonly string[]>[]): fc.Arbitrary<readonly string[]> =>
  fc.tuple(...partes).map((trozos) => trozos.flat());

function construir(ebnf: Ebnf, hondura: number): fc.Arbitrary<readonly string[]> {
  switch (ebnf.tipo) {
    case 'ficha':
      return fc.constantFrom(...(LEXEMAS[ebnf.clase] ?? [ebnf.clase])).map((lexema) => [lexema]);
    case 'regla': {
      const cuerpo = GRAMATICA_DE_L.get(ebnf.nombre);
      return cuerpo === undefined ? NADA : frase(cuerpo, hondura - 1);
    }
    case 'secuencia':
      return seguidas(ebnf.partes.map((parte) => frase(parte, hondura)));
    case 'alternativa': {
      const caben = ebnf.opciones.filter((opcion) => coste(opcion) <= Math.max(hondura, coste(ebnf)));
      return fc.oneof(...caben.map((opcion) => frase(opcion, hondura)));
    }
    case 'opcional':
      return hondura < coste(ebnf.dentro)
        ? NADA
        : fc.oneof({ weight: 6, arbitrary: NADA }, { weight: 1, arbitrary: frase(ebnf.dentro, hondura) });
    case 'repetida': {
      if (hondura < coste(ebnf.dentro)) return NADA;
      const una = frase(ebnf.dentro, hondura);
      if (ebnf.dentro.tipo === 'regla') return fc.array(una, { maxLength: 3 }).map((veces) => veces.flat());
      // Una expresión pasa por diez reglas que pueden repetirse. Si cada una lo hiciera a menudo, no acabaría nunca.
      return fc.oneof({ weight: 14, arbitrary: NADA }, { weight: 1, arbitrary: una });
    }
  }
}

/** Los lexemas de una frase de esa regla. Unidos con espacios son un trozo de programa. */
export const fraseDe = (regla: string): fc.Arbitrary<readonly string[]> =>
  frase({ tipo: 'regla', nombre: regla }, HONDURA);
