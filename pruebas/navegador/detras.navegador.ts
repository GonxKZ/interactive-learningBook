/** Las láminas a las que se les ha quitado de detrás lo que contestaba: por dónde caen y cómo de llenas quedan sus páginas. De usar y tirar. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
type Una = { capitulo: string; lamina: string; antes: string; despues: string; contesta: string };
const LISTADOS = `import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';
export const entregada = entregarEvidencia(evidencia);

`;

for (const [width, height] of [
  [1366, 768],
  [1920, 1080],
  [390, 844],
] as const)
  test(`detras de la lamina, a ${width}`, async ({ page }) => {
    test.setTimeout(1_380_000);
    const lista = JSON.parse(await readFile(new URL('detras-lista.json', import.meta.url), 'utf8')) as Record<
      'main' | 'ahora',
      Una[]
    >;
    const deMain = JSON.parse(await readFile(new URL('detras-de-main.json', import.meta.url), 'utf8')) as Record<
      string,
      string
    >;
    await page.setViewportSize({ width, height });
    for (const cual of ['main', 'ahora'] as const) {
      const rutas = [...new Set(lista[cual].map(({ capitulo }) => capitulo))];
      const capitulos = Object.fromEntries(
        await Promise.all(
          rutas.map(async (ruta) => [
            `${ruta}.mdx`,
            LISTADOS +
              (cual === 'main' ? deMain[ruta]! : await readFile(new URL(`contenido/${ruta}.mdx`, RAIZ), 'utf8')),
          ]),
        ),
      );
      const obra = `detras-${cual}-${width}`;
      const { bien, avisos } = await construir(obra, capitulos, { ...SIN_BIBLIOTECA, ESTRATOS_BORRADOR: '1' });
      expect(bien, avisos).toBe(true);
      const servidor = await servirCarpeta(fileURLToPath(new URL(`.cache/construccion/${obra}/dist/`, RAIZ)));
      try {
        for (const ruta of rutas) {
          await page.goto(`${servidor.origen}/libro/${ruta.split('/').at(-1) ?? ''}/`);
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(2500);
          const suyas = lista[cual].filter(({ capitulo }) => capitulo === ruta);
          const { dichas, llenas, total } = await page.evaluate(
            ([lista, porPliego]) => {
              const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
              const marco = paginas.getBoundingClientRect();
              const ancho = paginas.clientWidth / porPliego;
              const enCaja = (caja: DOMRect): number =>
                Math.floor((caja.left - marco.left + paginas.scrollLeft + 2) / ancho) + 1;
              const en = (uno: Element | undefined | null): number => {
                const caja = uno?.getClientRects()[0];
                return caja === undefined ? -1 : enCaja(caja);
              };
              const llano = (t: string | null): string => (t ?? '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
              const hijos = [...paginas.children];
              const textos = hijos.map((uno) => llano(uno.textContent));
              const llenas: Record<number, number> = {};
              for (const uno of paginas.querySelectorAll('*'))
                for (const caja of uno.getClientRects()) {
                  if (caja.width === 0 || caja.height === 0) continue;
                  const p = enCaja(caja);
                  const l = Math.round((100 * (caja.bottom - marco.top)) / marco.height);
                  if (l <= 101) llenas[p] = Math.max(llenas[p] ?? 0, l);
                }
              return {
                llenas,
                total: Math.max(...Object.keys(llenas).map(Number)),
                dichas: lista.map(({ lamina, antes, despues, contesta }) => {
                  const p = hijos[textos.findIndex((t) => t.endsWith(antes))];
                  const r = despues === '' ? undefined : hijos[textos.findIndex((t) => t.startsWith(despues))];
                  const c = contesta === '' ? undefined : hijos[textos.findIndex((t) => t.startsWith(contesta) || t.includes(contesta))];
                  return [lamina, en(p), en(r), en(document.getElementById(lamina)), en(c)] as const;
                }),
              };
            },
            [suyas, width > 800 ? 2 : 1] as const,
          );
          for (const [lamina, pregunta, detras, lam, contesta] of dichas) {
            const alrededor = [];
            for (let p = Math.max(1, Math.min(pregunta, lam) - 1); p <= Math.max(lam, contesta) + 2; p += 1)
              alrededor.push(`${p}:${llenas[p] ?? 0}`);
            console.log(
              `== D ${width} ${cual} ${ruta} ${lamina} pregunta=${pregunta} detras=${detras} lamina=${lam} contesta=${contesta} total=${total} | ${alrededor.join(' ')}`,
            );
          }
        }
      } finally {
        await servidor.cerrar();
      }
    }
  });
