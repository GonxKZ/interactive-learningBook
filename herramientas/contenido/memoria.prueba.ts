import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Analizador } from '#infra/contenido/contenido.ts';
import { leerCapitulo } from '#infra/contenido/lector.ts';
import { abrirArbolador } from './arbol.ts';
import type { Arbolador } from './arbol.ts';
import { abrirMemoria, carpetaDeLaMemoria } from './memoria.ts';

const LA_PILA = `---
titulo: La pila
---

## Crece hacia abajo

<Desarrolla tema="La pila crece" />

Un <T id="marco-de-pila">marco</T> ocupa $2^{4}$ bytes y tarda 12 500 ns. {/* sin enlazar: marco nuevo */}

| Uno | Dos |
| --- | --- |
| \`a\` | b |
`;
const MAL_LA_FORMULA = '## Uno\n\nTres.\n\n$$\n\\frac{1\n$$\n';

let carpeta = '';
beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'memoria-'));
});
afterEach(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

/** Los de verdad, y cuántas veces han tenido que trabajar. */
async function contados() {
  const veces = { lectura: 0, arbol: 0 };
  const arbolar = await abrirArbolador();
  const lectura: Analizador = (id, fuente) => {
    veces.lectura++;
    return leerCapitulo(id, fuente);
  };
  const arbol: Arbolador = (archivo, fuente) => {
    veces.arbol++;
    return arbolar(archivo, fuente);
  };
  const memoria = await abrirMemoria(carpeta);
  return { veces, lectura: memoria.lectura(lectura), arbol: memoria.arbol(arbol) };
}

describe('la memoria de los capítulos', () => {
  test.each([
    ['uno corriente', LA_PILA],
    ['uno con una fórmula mal escrita', MAL_LA_FORMULA],
    ['uno que no se puede leer', '<Nota>\n'],
  ])('de %s recuerda la lectura tal como fue', async (_, texto) => {
    const primera = await contados();
    expect(await primera.lectura('la-pila', texto)).toEqual(leerCapitulo('la-pila', texto));
    const segunda = await contados();
    expect(await segunda.lectura('la-pila', texto)).toEqual(leerCapitulo('la-pila', texto));
    expect([primera.veces.lectura, segunda.veces.lectura]).toEqual([1, 0]);
  });

  test.each([
    ['uno corriente', LA_PILA],
    ['uno con una fórmula mal escrita', MAL_LA_FORMULA],
  ])('de %s recuerda el árbol tal como fue', async (_, texto) => {
    const archivo = 'contenido/v2/la-pila.mdx';
    const suyo = await (await abrirArbolador())(archivo, texto);
    const primera = await contados();
    expect(await primera.arbol(archivo, texto)).toEqual(suyo);
    const segunda = await contados();
    expect(await segunda.arbol(archivo, texto)).toEqual(suyo);
    expect([primera.veces.arbol, segunda.veces.arbol]).toEqual([1, 0]);
  });

  test('si se cae por algo que no está en el capítulo, la próxima vez se vuelve a intentar', async () => {
    let veces = 0;
    const tropiezo = { linea: null, motivo: 'no queda memoria', delTexto: false };
    const seCae: Arbolador = () => {
      veces += 1;
      return Promise.resolve({ arbol: { type: 'root', children: [] }, tropiezo });
    };
    const { arbol } = await abrirMemoria(carpeta);
    for (const _ of [1, 2]) {
      expect((await arbol(seCae)('contenido/v2/la-pila.mdx', LA_PILA)).tropiezo).toEqual(tropiezo);
    }
    expect(veces).toBe(2);
  });

  test('un capítulo que cambia se vuelve a analizar', async () => {
    const { lectura, veces } = await contados();
    await lectura('la-pila', LA_PILA);
    const { titulares } = await lectura('la-pila', LA_PILA.replace('abajo', 'arriba'));
    expect(titulares.map(({ texto }) => texto)).toEqual(['Crece hacia arriba']);
    expect(veces.lectura).toBe(2);
  });

  test('la lectura y el árbol no se confunden aunque salgan del mismo texto', async () => {
    const { lectura, arbol } = await contados();
    await lectura('la-pila', LA_PILA);
    await arbol('contenido/v2/la-pila.mdx', LA_PILA);
    expect((await readdir(carpeta)).sort()).toEqual(['arboles', 'lecturas']);
    expect(await readdir(join(carpeta, 'arboles'))).toEqual(['la-pila']);
  });
});

describe('abrirArbolador', () => {
  test('de una fórmula mal escrita dice por qué y en qué línea', async () => {
    const { tropiezo } = await (await abrirArbolador())('contenido/v2/la-pila.mdx', MAL_LA_FORMULA);
    expect(tropiezo?.linea).toBe(5);
    expect(tropiezo?.motivo).toMatch(/\S/u);
    expect(tropiezo?.delTexto).toBe(true);
  });

  test('un capítulo sin nada raro no tropieza', async () => {
    const { arbol, tropiezo } = await (await abrirArbolador())('contenido/v2/la-pila.mdx', LA_PILA);
    expect(tropiezo).toBeNull();
    expect(arbol.children.length).toBeGreaterThan(2);
  });
});

test.each([
  { variable: undefined, carpeta: '/libro/.cache/contenido' },
  { variable: '', carpeta: '/libro/.cache/contenido' },
  { variable: '/var/tmp/comun', carpeta: '/var/tmp/comun' },
])('con ESTRATOS_CACHE=$variable se guarda en $carpeta', ({ variable, carpeta: esperada }) => {
  expect(carpetaDeLaMemoria('/libro', variable)).toBe(esperada);
});
