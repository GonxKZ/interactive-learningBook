import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { escribirTexto } from './arbol.ts';
import { gastoDe } from './operaciones.ts';
import { escribirNum, mostrarValor, type Valor } from './valores.ts';

const estructura = (nombre: string, campos: readonly Valor[]): Valor => ({
  clase: 'estructura',
  numero: 0,
  nombre,
  campos,
});
const texto = fc.string({ unit: 'binary', maxLength: 300, size: 'max' });
const { valor } = fc.letrec<{ valor: Valor }>((atar) => ({
  valor: fc.oneof(
    { maxDepth: 4 },
    fc.bigInt(),
    fc.double(),
    fc.boolean(),
    texto,
    fc.constant(null),
    fc.record({
      clase: fc.constant('clausura' as const),
      funcion: fc.nat(),
      nombre: fc.constantFrom('', 'f'),
      celdas: fc.constant([]),
    }),
    fc
      .tuple(fc.constantFrom('A', 'Punto'), fc.array(atar('valor'), { maxLength: 5 }))
      .map(([nombre, campos]) => estructura(nombre, campos)),
  ),
}));

/** Lo mismo, escrito entero y sin pensar en lo que tarda. */
function entero(v: Valor): string {
  if (v === null) return 'nada';
  if (typeof v === 'bigint') return String(v);
  if (typeof v === 'boolean') return v ? 'cierto' : 'falso';
  if (typeof v === 'string') return escribirTexto(v);
  if (typeof v === 'number') {
    const escrito = Object.is(v, -0) ? '-0' : escribirNum(v);
    return /[.a-z]/u.test(escrito) ? escrito : `${escrito}.0`;
  }
  if (v.clase === 'estructura') return `${v.nombre} { ${v.campos.map(entero).join(', ')} }`;
  return v.nombre === '' ? 'fn' : `fn ${v.nombre}`;
}

describe('cómo se enseña un valor', () => {
  test.prop([valor])('entero si cabe en 200 letras, y si no, su principio y puntos suspensivos', (v) => {
    const [escrito, todo] = [mostrarValor(v), entero(v)];
    if (todo.length <= 200) {
      expect(escrito).toBe(todo);
      return;
    }
    expect(escrito.at(-1)).toBe('…');
    expect(escrito.length).toBeGreaterThanOrEqual(199);
    expect(escrito.length).toBeLessThanOrEqual(200);
    expect(todo.startsWith(escrito.slice(0, -1))).toBe(true);
  });

  it('justo en el límite no se corta', () => {
    expect(mostrarValor('a'.repeat(198))).toBe(`"${'a'.repeat(198)}"`);
    expect(mostrarValor('a'.repeat(199))).toBe(`"${'a'.repeat(198)}…`);
    // No se parte en dos un carácter que ocupa dos lugares.
    expect(mostrarValor(`${'a'.repeat(197)}🙂🙂`)).toBe(`"${'a'.repeat(197)}…`);
  });

  it('una estructura que lleva dos veces la misma sesenta veces seguidas se escribe enseguida', () => {
    let v: Valor = estructura('S', [1n]);
    for (let i = 0; i < 60; i += 1) v = estructura('S', [v, v]);
    expect(mostrarValor(v)).toHaveLength(200);
  });
});

describe('lo que cuesta comparar dos textos', () => {
  const bytes = (t: string): number => new TextEncoder().encode(t).length;
  const conUnicode = fc.string({ unit: 'binary', maxLength: 500, size: 'max' });

  test.prop([conUnicode, conUnicode])('depende del que menos bytes ocupa', (a, b) => {
    const esperado = Math.floor(Math.min(bytes(a), bytes(b)) / 64);
    expect(gastoDe('IGUAL_T', a, b)).toBe(esperado);
    expect(gastoDe('IGUAL_T', a, `${a}${b}`)).toBe(Math.floor(bytes(a) / 64));
  });

  it('del largo no se recorre más de lo que hace falta', () => {
    const largo = 'a'.repeat(2 ** 24);
    let gastado = 0;
    // Recorriéndolo entero, esto tardaría una hora.
    for (let i = 0; i < 5000; i += 1)
      gastado += gastoDe('IGUAL_T', largo, '') + gastoDe('IGUAL_T', '€'.repeat(64), largo);
    expect(gastado).toBe(5000 * 3);
  });
});
