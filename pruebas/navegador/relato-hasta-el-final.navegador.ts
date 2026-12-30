/** Lo que se cuenta de una pieza puede no caber en su sitio. Pulsando «sigue» se llega hasta la última línea, y se ve todo. */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';
import { cambiar } from './modulos.ts';

const PARRAFO =
  'El condensador guarda la carga, la puerta deja pasar la corriente y la línea de bit la lleva hasta el amplificador.';
/** Con tantos sale de tres hojas en la ventana más grande. */
const PARRAFOS = 60;
/** Más hojas de las que puede haber en la más pequeña. */
const TOPE = 80;

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('relato-hasta-el-final', {
    'v1/dram.mdx': `${PARRAFO}\n\n<Lamina id="lam-celda-dram" />\n`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/relato-hasta-el-final/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
  [390, 844],
] as const)
  test(`un relato largo se lee entero a ${String(width)} × ${String(height)}`, async ({ page }) => {
    // El dibujo no se levanta: aquí solo se lee.
    await cambiar(page, ['HTMLCanvasElement', 'getContext'], (pedir, tipo, ...orden) =>
      tipo === 'webgl2' ? null : pedir(tipo, ...orden),
    );
    await page.setViewportSize({ width, height });
    await page.goto(`${servidor.origen}/libro/dram/#lam-celda-dram`);
    const lamina = page.locator('.levantable');
    await expect(lamina).toHaveAttribute('data-viva', '');
    const nombre = lamina.locator('.hilo-de-paradas a[data-senala]').filter({ visible: true }).last();
    const pieza = (await nombre.getAttribute('data-senala')) ?? '';
    await lamina.locator(`.relato[data-pieza="${pieza}"]`).evaluate(
      (suyo, { parrafo, cuantos }) => {
        for (let i = 1; i <= cuantos; i += 1) {
          const otro = document.createElement('p');
          otro.textContent = `Párrafo ${String(i)}. ${parrafo}`;
          otro.dataset['deLaPrueba'] = '';
          suyo.append(otro);
        }
      },
      { parrafo: PARRAFO, cuantos: PARRAFOS },
    );
    await nombre.click();
    const relato = lamina.locator('.relato[data-presente]');
    await expect(relato).toHaveAttribute('data-pieza', pieza);

    /** Los renglones que se ven en la hoja, por su lugar entre todos los del relato. */
    const renglones = (): Promise<{ readonly vistos: readonly number[]; readonly todos: number }> =>
      relato.evaluate((suyo) => {
        const { left, right } = suyo.getBoundingClientRect();
        const todos = [...suyo.querySelectorAll('p[data-de-la-prueba]')].flatMap((parrafo) => {
          const letras = document.createRange();
          letras.selectNodeContents(parrafo);
          return [...letras.getClientRects()];
        });
        return {
          vistos: todos.flatMap((uno, i) => (uno.left >= left - 1 && uno.left < right - 1 ? [i] : [])),
          todos: todos.length,
        };
      });

    const boton = lamina.locator('.vuelta');
    const vistos = new Set<number>();
    for (let hoja = 0; hoja < TOPE; hoja += 1) {
      for (const uno of (await renglones()).vistos) vistos.add(uno);
      if ((await boton.textContent())?.trim() !== 'sigue') break;
      await boton.click();
    }
    const { todos } = await renglones();
    expect(vistos.size).toBe(todos);
    await expect(boton).toHaveText('desde el principio');
    await boton.click();
    expect(await relato.evaluate(({ scrollLeft }) => scrollLeft)).toBe(0);
  });
