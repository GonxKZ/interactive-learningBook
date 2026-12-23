import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { abrirLamina, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';

const DOS = {
  'ins-orden-de-suma': ['cuatro-ordenes', 'el-grande-primero', 'arbol-llano', 'cinco-numeros', 'libre'],
  'ins-precision-reducida': ['un-valor-enorme', 'dos-grupos', 'sin-escala', 'dieciseis-bits', 'libre'],
};
const TAMANOS = [
  { ventana: 390, ancho: 350, alto: 686 },
  { ventana: 1366, ancho: 680, alto: 561 },
];

for (const [cual, escenas] of Object.entries(DOS)) {
  test(`fotos de ${cual}`, async ({ page }, info) => {
    test.setTimeout(600_000);
    const sitio = await servirMuestra(`/src/ui/instrumentos/${cual}/Vista.muestra.astro`);
    const pisados: string[] = [];
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
      for (const medida of TAMANOS) {
        for (const escena of escenas) {
          const mesa = await abrirLamina(page, sitio.url, escena, medida);
          for (const [i, tecla, veces] of [[0, 'Home', 1], [1, 'ArrowRight', 3], [2, 'End', 1]] as const) {
            await pulsar(mesa, tecla, veces);
            await page.waitForTimeout(150);
            const nombre = `${cual.slice(4, 9)}-${colorScheme}-${String(medida.ancho)}-${escena}-${String(i)}`;
            await mesa.locator('.banco__historias').screenshot({ path: info.outputPath(`${nombre}.png`) });
            const choques = await mesa.locator('.orden__arbol, .precision').evaluateAll((dibujos) =>
              dibujos.flatMap((dibujo) => {
                const cajas = [...dibujo.querySelectorAll('.orden__nodo, .precision__valor > *, .precision__escala, .precision__cabecera > *')]
                  .map((uno) => ({ texto: uno.textContent, r: uno.getBoundingClientRect() }));
                return cajas.flatMap((a, k) =>
                  cajas.slice(k + 1).flatMap((b) => {
                    const ancho = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
                    const alto = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                    return ancho > 0.5 && alto > 0.5 ? [`${a.texto} con ${b.texto}: ${ancho.toFixed(1)} x ${alto.toFixed(1)}`] : [];
                  }),
                );
              }),
            );
            pisados.push(...choques.map((uno) => `${nombre}: ${uno}`));
          }
        }
      }
    }
    // Lo que dice una pieza al tocarla.
    const [medida] = TAMANOS;
    const toca = cual === 'ins-orden-de-suma' ? ['cuatro-ordenes', 'suma-1'] : ['un-valor-enorme', 'valor-3'];
    const mesa = await abrirLamina(page, sitio.url, toca[0], medida);
    await pulsar(mesa, 'End');
    await pieza(mesa, toca[1]).click();
    await expect(mesa.locator('.nota')).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${cual.slice(4, 9)}-nota.png`) });
    writeFileSync(info.outputPath('pisados.txt'), pisados.join('\n'));
    await sitio.cerrar();
    throw new Error(`para que GitHub guarde las fotos. Se pisan: ${String(pisados.length)}\n${pisados.slice(0, 40).join('\n')}`);
  });
}
