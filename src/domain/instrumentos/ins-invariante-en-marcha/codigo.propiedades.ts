/**
 * El lector ve unas líneas de C y el instrumento ejecuta otra cosa, el modelo. Aquí se leen las líneas
 * tal como se enseñan, se ejecutan de una en una y se comprueba que dan lo mismo.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { IdCuerpo, IdGuarda, Pareja } from './bucle.ts';
import { CUERPOS, GUARDAS } from './bucle.ts';

type Variables = Map<string, number>;

const OPERACIONES: Readonly<Record<string, (uno: number, otro: number) => number>> = {
  '+': (uno, otro) => uno + otro,
  '-': (uno, otro) => uno - otro,
  '%': (uno, otro) => uno % otro,
  '/': (uno, otro) => Math.trunc(uno / otro),
  '>': (uno, otro) => Number(uno > otro),
  '!=': (uno, otro) => Number(uno !== otro),
};

function leer(variables: Variables, nombre: string): number {
  const valor = /^\d+$/.test(nombre) ? Number(nombre) : variables.get(nombre);
  if (valor === undefined) throw new Error(`«${nombre}» no tiene valor`);
  return valor;
}

/** Un nombre, un número, o dos con una operación en medio. */
function evaluar(variables: Variables, expresion: string): number {
  const [uno = '', signo, otro = ''] = expresion.trim().split(/\s+/);
  if (signo === undefined) return leer(variables, uno);
  const operar = OPERACIONES[signo];
  if (operar === undefined) throw new Error(`no sé hacer «${signo}»`);
  return operar(leer(variables, uno), leer(variables, otro));
}

/** Asignaciones, `if`, `else` y la orden vacía. Con eso está escrito todo lo que se enseña. */
function ejecutar(codigo: string, pareja: Pareja): Pareja {
  const variables: Variables = new Map([
    ['a', pareja.a],
    ['b', pareja.b],
  ]);
  let cumplida = true;
  for (const linea of codigo.split('\n')) {
    const partes =
      /^(?:if \((?<si>[^)]+)\) |(?<sino>else ))?(?:(?:int )?(?<nombre>\w+) = (?<valor>[^;]+))?;$/.exec(linea);
    if (partes === null) throw new Error(`no entiendo «${linea}»`);
    const { si, sino, nombre, valor } = partes.groups ?? {};
    if (si !== undefined) cumplida = evaluar(variables, si) !== 0;
    const toca = sino === undefined ? si === undefined || cumplida : !cumplida;
    if (toca && nombre !== undefined && valor !== undefined) variables.set(nombre, evaluar(variables, valor));
  }
  return { a: leer(variables, 'a'), b: leer(variables, 'b') };
}

const IDS_DE_CUERPO: readonly IdCuerpo[] = [
  'resto',
  'restas',
  'intercambio',
  'igual',
  'suma',
  'resta-uno',
  'cociente',
];
const IDS_DE_GUARDA: readonly IdGuarda[] = ['b-distinto-de-cero', 'a-distinto-de-b'];
/** Números pequeños, para que coincidan a menudo. El segundo no es 0, porque algunos dividen entre él. */
const parejas = fc.record({ a: fc.nat(12), b: fc.integer({ min: 1, max: 12 }) });

describe('el código que se enseña', () => {
  test.prop([fc.constantFrom(...IDS_DE_CUERPO), parejas])(
    'cada cuerpo hace lo que dicen sus líneas',
    (id, pareja) => {
      const { codigo, hacer } = CUERPOS[id];
      expect(hacer(pareja)).toEqual(ejecutar(codigo, pareja));
    },
  );

  test.prop([fc.constantFrom(...IDS_DE_GUARDA), fc.nat(4), fc.nat(4)])(
    'cada condición pregunta lo que pone',
    (id, a, b) => {
      const { codigo, sigue } = GUARDAS[id];
      const variables: Variables = new Map([
        ['a', a],
        ['b', b],
      ]);
      expect(sigue({ a, b })).toBe(evaluar(variables, codigo) !== 0);
    },
  );

  it('solo los que dividen se niegan a seguir cuando b es 0', () => {
    const seNiegan = IDS_DE_CUERPO.filter((id) => CUERPOS[id].hacer({ a: 7, b: 0 }) === null);
    expect(seNiegan).toEqual(['resto', 'cociente']);
  });
});

describe('las palabras que lo acompañan', () => {
  it('cada condición se lee empezando por «mientras»', () => {
    expect(IDS_DE_GUARDA.every((id) => GUARDAS[id].seLee.startsWith('mientras '))).toBe(true);
  });

  it('cada cuerpo dice qué hacer con los dos números, menos el que no hace nada', () => {
    const sinNombrarlos = IDS_DE_CUERPO.filter(
      (id) => !/`[ab]`|número|menor al mayor/.test(CUERPOS[id].texto),
    );
    expect(sinNombrarlos).toEqual(['igual']);
    expect(CUERPOS.igual.texto).toBe('No hagas nada');
  });

  it('la variante de las restas es la suma de los dos', () => {
    expect(CUERPOS.restas.variante.valor({ a: 1071, b: 462 })).toBe(1533);
  });
});
