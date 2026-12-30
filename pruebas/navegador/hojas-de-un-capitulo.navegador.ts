/** Las hojas de un capítulo, en fotos, entre dos títulos. De usar y tirar. */
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const [RUTA, DESDE, HASTA] = ['v1/isa-y-microarquitectura', 'Por dentro, cada chip', 'Campos que nunca'];
const LISTADOS = `import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';
export const entregada = entregarEvidencia(evidencia);

`;

for (const [width, height] of [
  [1366, 768],
  [390, 844],
] as const)
  test(`hojas a ${width}`, async ({ page }, info) => {
    test.setTimeout(1_200_000);
    await mkdir(info.outputDir, { recursive: true });
    const texto = await readFile(new URL(`contenido/${RUTA}.mdx`, RAIZ), 'utf8');
    const { bien, avisos } = await construir(
      'hojas',
      { [`${RUTA}.mdx`]: LISTADOS + texto },
      { ...SIN_BIBLIOTECA, ESTRATOS_BORRADOR: '1' },
    );
    expect(bien, avisos).toBe(true);
    const servidor = await servirCarpeta(
      fileURLToPath(new URL('.cache/construccion/hojas/dist/', RAIZ)),
    );
    await page.setViewportSize({ width, height });
    try {
      await page.goto(`${servidor.origen}/libro/${RUTA.split('/').at(-1) ?? ''}/`);
      await page.evaluate(() => document.fonts.ready);
      const quieta = async (): Promise<void> => {
        await page.waitForTimeout(2500);
      };
      const entre = async (): Promise<readonly [number, number]> =>
        page.evaluate(
          ([desde, hasta]) => {
            const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
            const marco = paginas.getBoundingClientRect();
            const de = (titulo: string): number => {
              const suyo = [...paginas.querySelectorAll('h2')].find((uno) =>
                (uno.textContent ?? '').trim().startsWith(titulo),
              );
              if (suyo === undefined) return -1;
              return Math.floor(
                (suyo.getBoundingClientRect().left - marco.left + paginas.scrollLeft + 2) / paginas.clientWidth,
              );
            };
            return [de(desde!), de(hasta!)] as const;
          },
          [DESDE, HASTA],
        );
      const fotos = async (como: string): Promise<void> => {
        const [primero, ultimo] = await entre();
        console.log(`== ${width} ${como}: pliegos ${primero} a ${ultimo}`);
        for (let pliego = primero; pliego <= ultimo; pliego += 1) {
          await page.evaluate((cual) => {
            const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
            paginas.scrollTo({ left: cual * paginas.clientWidth, behavior: 'instant' });
          }, pliego);
          await page.waitForTimeout(500);
          await page.screenshot({
            path: info.outputPath(`${width}-${como}-${String(pliego).padStart(3, '0')}.png`),
          });
        }
      };
      await quieta();
      await fotos('a');
      await page.evaluate(() => {
        for (const uno of document.querySelectorAll('ed-predice')) {
          const opciones = uno.querySelectorAll<HTMLButtonElement>('button.ed-apuesta-opcion');
          opciones[opciones.length - 1]?.click();
        }
      });
      await quieta();
      await fotos('b');
    } finally {
      await servidor.cerrar();
    }
    // Lo que se ha fotografiado solo se guarda si la prueba falla.
    expect('fotos').toBe('guardadas');
  });
