import { describe, expect, test } from 'vitest';
import { lineaQueNombra, ubicarCamino } from './localizador.ts';

const lineas = (...texto: string[]): string => texto.join('\n');

describe('ubicarCamino', () => {
  const termino = lineas(
    "import type { Termino } from '#dominio/ontologia/termino.ts';",
    '',
    'export default {',
    "  id: 'pila',",
    "  'nombre': 'pila',",
    '  vecinos: [',
    "    { termino: 'memoria', vinculo: 'presupone' },",
    '    {',
    "      termino: 'marco',",
    "      vinculo: 'contiene',",
    '    },',
    '  ],',
    '  citas: [{ recurso: "r-c23", lugar: "§3" }],',
    '} satisfies Termino;',
  );

  test('un campo de primer nivel, con o sin comillas en el nombre', () => {
    expect(ubicarCamino(termino, ['id'])).toBe(4);
    expect(ubicarCamino(termino, ['nombre'])).toBe(5);
  });

  test('un campo dentro de un elemento de una lista', () => {
    expect(ubicarCamino(termino, ['vecinos', 0, 'vinculo'])).toBe(7);
    expect(ubicarCamino(termino, ['vecinos', 1, 'vinculo'])).toBe(10);
    expect(ubicarCamino(termino, ['citas', 0, 'lugar'])).toBe(13);
  });

  test('un campo que falta da la línea del objeto que debería tenerlo', () => {
    expect(ubicarCamino(termino, ['frontera'])).toBe(3);
    expect(ubicarCamino(termino, ['vecinos', 1, 'explicacion'])).toBe(8);
  });

  test('un elemento que no existe da la línea de la lista', () => {
    expect(ubicarCamino(termino, ['vecinos', 5, 'termino'])).toBe(6);
  });

  const plan = lineas(
    "import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';",
    '',
    'const vacio = { hitos: [], mitos: [] } as const;',
    '',
    'const primero = planificar({',
    '  ...vacio,',
    "  id: 'primero',",
    "  terminos: ['pila', 'marco'],",
    '});',
    '',
    'const segundo = planificar({',
    "  id: 'segundo',",
    '  terminos: [',
    "    'hilo',",
    "    'proceso',",
    '  ],',
    '  mitos: [6],',
    '});',
    '',
    'export const volumen1: PlanDeVolumen = {',
    '  numero: 1,',
    '  capitulos: [primero, segundo],',
    '};',
    '',
    'export default volumen1;',
  );

  test('sigue los nombres, las llamadas y la exportación por defecto', () => {
    expect(ubicarCamino(plan, ['numero'])).toBe(21);
    expect(ubicarCamino(plan, ['capitulos', 0, 'id'])).toBe(7);
    expect(ubicarCamino(plan, ['capitulos', 1, 'terminos', 1])).toBe(15);
    expect(ubicarCamino(plan, ['capitulos', 1, 'mitos', 0])).toBe(17);
  });

  test('lo que llega por una expansión se busca donde está escrito', () => {
    expect(ubicarCamino(plan, ['capitulos', 0, 'hitos'])).toBe(3);
    expect(ubicarCamino(plan, ['capitulos', 1, 'hitos'])).toBe(11);
  });

  test('si el valor está repetido, cuenta el último, como en JavaScript', () => {
    expect(ubicarCamino(lineas('export default {', "  a: 'x',", '  ...{ a: 1 },', '};'), ['a'])).toBe(3);
    expect(ubicarCamino(lineas('export default {', '  ...{ a: 1 },', "  a: 'x',", '};'), ['a'])).toBe(3);
  });

  test('una lista con expansiones antes del elemento no se puede contar', () => {
    const texto = lineas('const base = [1];', 'export default {', '  lista: [...base, 2],', '};');
    expect(ubicarCamino(texto, ['lista', 1])).toBe(3);
  });

  test('sin exportación por defecto no hay línea', () => {
    expect(ubicarCamino("export const a = { id: 'x' };", ['id'])).toBeNull();
    expect(ubicarCamino('export default otro;', ['id'])).toBe(1);
  });

  test('sin exportación por defecto, se puede pedir una con nombre', () => {
    const texto = lineas('export const volumen9 = {', "  id: 'x',", '};', 'export const otro = 1;');
    expect(ubicarCamino(texto, ['id'], 'volumen9')).toBe(2);
    expect(ubicarCamino(texto, ['id'], 'nadie')).toBeNull();
  });

  test('un nombre que se usa a sí mismo no lo hace dar vueltas', () => {
    expect(ubicarCamino(lineas('const a = b;', 'const b = a;', 'export default a;'), ['x'])).toBe(3);
    expect(ubicarCamino(lineas('const a = { ...a };', 'export default a;'), ['x'])).toBe(1);
  });

  test('una llamada que no es un envoltorio, como un map, no se sigue', () => {
    const texto = lineas('export default {', '  lista: [1, 2].map((n) => ({ id: n })),', '};');
    expect(ubicarCamino(texto, ['lista', 0, 'id'])).toBe(2);
  });

  test('un método se ubica en su línea', () => {
    expect(
      ubicarCamino(lineas('export default {', '  id: 1,', '  calcular(v) {', '    return v;', '  },', '};'), [
        'calcular',
      ]),
    ).toBe(3);
  });
});

describe('lineaQueNombra', () => {
  const texto = lineas(
    'export default {',
    "  id: 'marco',",
    "  definicion: 'Lo que ocupa una llamada en la [[pila]] o en la [[pila-de-hilo|pila del hilo]].',",
    "  vecinos: [{ termino: 'memoria' }],",
    '  enLamina: "lam-cpu",',
    '  ejemplo: `ambito/colgante`,',
    '};',
  );

  test('encuentra el destino entre comillas o en una mención', () => {
    expect(lineaQueNombra(texto, 'termino:memoria')).toBe(4);
    expect(lineaQueNombra(texto, 'termino:pila')).toBe(3);
    expect(lineaQueNombra(texto, 'termino:pila-de-hilo')).toBe(3);
    expect(lineaQueNombra(texto, 'ejemplo:ambito/colgante')).toBe(6);
  });

  test('de una pieza busca su lámina', () => {
    expect(lineaQueNombra(texto, 'pieza:lam-cpu#alu')).toBe(5);
  });

  test('no confunde un nombre con otro que lo contiene, y sin rastro no da línea', () => {
    expect(lineaQueNombra(texto, 'termino:pil')).toBeNull();
    expect(lineaQueNombra(texto, 'termino:hilo')).toBeNull();
    expect(lineaQueNombra(texto, 'recurso:r-c23')).toBeNull();
  });
});
