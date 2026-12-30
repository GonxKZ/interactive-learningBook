/**
 * Dónde cae cada lámina en los capítulos de verdad, y si cabe en su sitio. Ocupa las dos páginas del libro abierto, así
 * que si empezara en una derecha se vería la mitad. Se mira en el sitio ya construido, que es lo que se publica.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';

const SITIO = fileURLToPath(new URL('../../dist/', import.meta.url));
const LIBRO = `${SITIO}libro/`;
const conLamina = (existsSync(LIBRO) ? readdirSync(LIBRO) : []).filter((capitulo) => {
  const pagina = `${LIBRO}${capitulo}/index.html`;
  return existsSync(pagina) && readFileSync(pagina, 'utf8').includes('class="levantable"');
});
const VENTANAS = [
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  // Un teléfono tumbado también abre el libro por dos páginas.
  { width: 844, height: 390 },
  // Al volver a la primera, el libro queda como estaba.
  { width: 1366, height: 768 },
];

test.skip(conLamina.length === 0, 'El sitio no está construido: `pnpm build`');
let servidor: Servidor | null = null;
test.beforeAll(async () => {
  servidor = await servirCarpeta(SITIO);
});
test.afterAll(() => servidor?.cerrar());

for (const capitulo of conLamina) {
  test(`en «${capitulo}» ninguna lámina empieza en una página derecha, y su dibujo entra entero con su pie`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(`${servidor?.origen ?? ''}/libro/${capitulo}/`);
    const repartos: string[] = [];
    for (const ventana of VENTANAS) {
      await page.setViewportSize(ventana);
      const laminas = await page.evaluate(async () => {
        await document.fonts.ready;
        for (let i = 0; i < 6; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
        const paginas = document.querySelector('.paginas');
        const libro = document.querySelector('[data-libro]');
        if (paginas === null || libro === null) throw new Error('No hay libro');
        const hojas = getComputedStyle(libro).getPropertyValue('--hojas').trim() === '2' ? 2 : 1;
        const ancho = paginas.clientWidth / hojas;
        const { left: principio, bottom } = paginas.getBoundingClientRect();
        const suelo = bottom - Number.parseFloat(getComputedStyle(paginas).paddingBottom);
        return [...paginas.querySelectorAll<HTMLElement>(':scope > .levantable')].map((lamina) => {
          const marco = lamina.getBoundingClientRect();
          const cual = Math.floor((marco.left - principio + paginas.scrollLeft) / ancho) + 1;
          const seSalen = ['.vista', 'figcaption'].filter((parte) => {
            const vistas = [...lamina.querySelectorAll(parte)].map((una) => una.getBoundingClientRect());
            const suya = vistas.find(({ width }) => width > 0);
            return (
              suya === undefined ||
              suya.width < 100 ||
              suya.left < marco.left - 1 ||
              suya.right > marco.right + 1 ||
              suya.top < marco.top - 1 ||
              suya.bottom > Math.min(marco.bottom, suelo) + 1
            );
          });
          return { id: lamina.dataset['lamina'], cual, aLaDerecha: hojas === 2 && cual % 2 === 0, seSalen };
        });
      });
      expect(laminas.length).toBeGreaterThan(0);
      expect(
        laminas.filter(({ aLaDerecha, seSalen }) => aLaDerecha || seSalen.length > 0),
        `a ${String(ventana.width)} × ${String(ventana.height)}`,
      ).toEqual([]);
      repartos.push(laminas.map(({ cual }) => cual).join());
    }
    expect(repartos.at(-1)).toBe(repartos[0]);
  });
}
