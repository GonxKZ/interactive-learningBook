/**
 * La letra en Chrome de verdad: cada cara esencial se pinta con su archivo, y su respaldo del sistema
 * ocupa lo mismo. Si no ocupara lo mismo, la página se movería al llegar la letra (o se quedaría con
 * otras líneas si no llega), y el presupuesto de CLS es cero.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { TEXTO_DE_REFERENCIA } from '#herramientas/fuentes/respaldos.ts';
import { LETRA_ESENCIAL } from '#ui/estilo/letra.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ORIGEN = 'http://letra.prueba/';

/** Las caras esenciales, como se piden en CSS. */
const CARAS = [
  { familia: 'Estratos Texto', peso: 400, estilo: 'normal' },
  { familia: 'Estratos Texto', peso: 400, estilo: 'italic' },
  { familia: 'Estratos Texto', peso: 600, estilo: 'normal' },
  { familia: 'Estratos Interfaz', peso: 400, estilo: 'normal' },
  { familia: 'Estratos Interfaz', peso: 700, estilo: 'normal' },
  { familia: 'Estratos Código', peso: 400, estilo: 'normal' },
] as const;

async function abrir(pagina: Page): Promise<void> {
  await pagina.route(`${ORIGEN}**`, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    if (pathname === '/') {
      const precargas = LETRA_ESENCIAL.map(
        (ruta) => `<link rel="preload" href="${ruta}" as="font" type="font/woff2" crossorigin>`,
      ).join('');
      const body = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Letra</title>${precargas}<link rel="stylesheet" href="/letra.css"><body></body></html>`;
      await peticion.fulfill({ contentType: 'text/html; charset=utf-8', body });
    } else if (pathname === '/letra.css') {
      const css = await readFile(join(RAIZ, 'src/ui/estilo/letra.css'), 'utf8');
      await peticion.fulfill({ contentType: 'text/css', body: css });
    } else if (/^\/fuentes\/[\w.-]+\.woff2$/u.test(pathname)) {
      const fuente = await readFile(join(RAIZ, 'public', pathname));
      await peticion.fulfill({ contentType: 'font/woff2', body: fuente });
    } else {
      await peticion.fulfill({ status: 404 });
    }
  });
  await pagina.goto(ORIGEN);
  await pagina.evaluate(() => document.fonts.ready);
}

interface Medida {
  readonly ancho: number;
  readonly alto: number;
  readonly base: number;
}

/** Cuánto ocupa el texto de referencia en una sola línea, en em, con una familia dada. */
function medir(pagina: Page, familia: string, peso: number, estilo: string): Promise<Medida> {
  return pagina.evaluate(
    async ([texto, familia, peso, estilo]) => {
      // Nada la usa todavía, así que `fonts.ready` no la espera, y sin ella se mediría la letra por omisión.
      await document.fonts.load(`${estilo} ${peso} 100px '${familia}'`, texto);
      const caja = document.createElement('div');
      caja.style.cssText = `position:absolute;white-space:nowrap;font:${estilo} ${peso} 100px/normal '${familia}'`;
      const linea = document.createElement('span');
      const marca = document.createElement('span');
      marca.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      linea.textContent = texto;
      caja.append(linea, marca);
      document.body.append(caja);
      const medida = {
        ancho: linea.getBoundingClientRect().width / 100,
        alto: caja.getBoundingClientRect().height / 100,
        base: (marca.getBoundingClientRect().top - caja.getBoundingClientRect().top) / 100,
      };
      caja.remove();
      return medida;
    },
    [TEXTO_DE_REFERENCIA, familia, peso, estilo] as const,
  );
}

test.beforeEach(async ({ page }) => {
  await abrir(page);
});

for (const { familia, peso, estilo } of CARAS) {
  const nombre = `${familia} ${peso}${estilo === 'italic' ? ' cursiva' : ''}`;

  test(`${nombre}: se pinta con su propio archivo`, async ({ page }) => {
    await page.evaluate(
      async ([texto, familia, peso, estilo]) => {
        const parrafo = document.createElement('p');
        parrafo.id = 'muestra';
        parrafo.style.cssText = `font:${estilo} ${peso} 16px '${familia}'`;
        parrafo.textContent = texto;
        document.body.append(parrafo);
        await document.fonts.ready;
      },
      [TEXTO_DE_REFERENCIA, familia, peso, estilo] as const,
    );
    // Lo que Chrome ha usado de verdad para pintar el párrafo, no lo que dice la hoja de estilos.
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#muestra' });
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
    expect(fonts.filter(({ isCustomFont }) => !isCustomFont)).toEqual([]);
    expect(fonts.every(({ familyName }) => familyName.startsWith(familia))).toBe(true);
  });

  test(`${nombre}: el respaldo ocupa lo mismo`, async ({ page }) => {
    const respaldo = `${familia} respaldo`;
    const disponible = await page.evaluate(
      async ([respaldo, peso, estilo]) =>
        (await document.fonts.load(`${estilo} ${peso} 16px '${respaldo}'`, 'a')).length > 0,
      [respaldo, peso, estilo] as const,
    );
    test.skip(!disponible, 'Esta máquina no tiene ninguna de las letras del sistema que hacen de respaldo');
    const web = await medir(page, familia, peso, estilo);
    const sistema = await medir(page, respaldo, peso, estilo);
    expect(Math.abs(sistema.ancho / web.ancho - 1)).toBeLessThan(0.005);
    expect(sistema.alto).toBeCloseTo(web.alto, 2);
    expect(sistema.base).toBeCloseTo(web.base, 2);
  });
}

/** Lo que hay entre lo más alto y lo más bajo de la tinta de cada exponente, en píxeles de una letra de 100. */
test('en cada letra, las cifras de un exponente están a la misma altura', async ({ page }) => {
  const tokens = await readFile(join(RAIZ, 'src/ui/estilo/tokens.css'), 'utf8');
  await page.addStyleTag({ content: tokens });
  for (const [letra, peso] of [
    ['prosa', 400],
    ['interfaz', 400],
    ['interfaz', 700],
    ['codigo', 400],
  ] as const) {
    const alturas = await page.evaluate(
      async ([letra, peso]) => {
        const familias = getComputedStyle(document.documentElement).getPropertyValue(`--letra-${letra}`);
        const fuente = `${peso} 100px ${familias}`;
        await document.fonts.load(fuente, '⁰¹⁷₀₁₇');
        const pincel = document.createElement('canvas').getContext('2d');
        if (pincel === null) throw new Error('Sin lienzo');
        pincel.font = fuente;
        const medir = (cifras: string) =>
          Array.from(cifras, (cifra) => {
            const { actualBoundingBoxAscent: arriba, actualBoundingBoxDescent: abajo } =
              pincel.measureText(cifra);
            return { arriba, abajo: -abajo };
          });
        return { exponentes: medir('⁰¹²³⁴⁵⁶⁷⁸⁹'), subindices: medir('₀₁₂₃₄₅₆₇₈₉') };
      },
      [letra, peso] as const,
    );
    for (const [cuales, medidas] of Object.entries(alturas))
      for (const lado of ['arriba', 'abajo'] as const) {
        const valores = medidas.map((medida) => medida[lado]);
        const separacion = Math.max(...valores) - Math.min(...valores);
        // Las redondas sobresalen un poco de las rectas, como en cualquier letra.
        expect(separacion, `${cuales} de ${letra} ${peso}, por ${lado}`).toBeLessThan(3);
      }
  }
});

test('un exponente en la interfaz no abre el renglón', async ({ page }) => {
  await page.addStyleTag({ content: await readFile(join(RAIZ, 'src/ui/estilo/tokens.css'), 'utf8') });
  for (const peso of [400, 700]) {
    const altos = await page.evaluate(async (peso) => {
      const alto = (texto: string): number => {
        const caja = document.createElement('p');
        caja.style.cssText = `margin: 0; font: ${peso} 100px / normal var(--letra-interfaz)`;
        caja.textContent = texto;
        document.body.append(caja);
        return caja.getBoundingClientRect().height;
      };
      const sin = document.createElement('p');
      sin.style.fontFamily = 'var(--letra-interfaz)';
      document.body.append(sin);
      await document.fonts.load(`${peso} 100px ${getComputedStyle(sin).fontFamily}`, '10⁻¹⁷x₀');
      return [alto('10'), alto('10⁻¹⁷'), alto('x₀')];
    }, peso);
    expect(new Set(altos).size, `${peso}: ${altos.join(', ')}`).toBe(1);
  }
});

test('Estratos Código: flechas y rayas ocupan una sola columna, igual que las letras', async ({ page }) => {
  const muestras = ['A', '0', ' ', '→', '←', '↑', '↓', '…', '—'] as const;
  const anchos = await page.evaluate(
    async (caracteres) => {
      const pre = document.createElement('pre');
      pre.style.cssText = "position:absolute;font:400 16px/1.5 'Estratos Código'";
      const nodos = caracteres.map((caracter) => {
        const span = document.createElement('span');
        span.textContent = caracter.repeat(10);
        pre.append(span, '\n');
        return span;
      });
      document.body.append(pre);
      await document.fonts.ready;
      const medidas = nodos.map((nodo) => nodo.getBoundingClientRect().width);
      pre.remove();
      return medidas;
    },
    [...muestras],
  );
  const referencia = anchos[0] ?? 0;
  expect(referencia).toBeGreaterThan(0);
  for (const [i, ancho] of anchos.entries()) {
    expect(Math.abs(ancho - referencia), `carácter «${muestras[i] ?? ''}»`).toBeLessThan(0.5);
  }
});
