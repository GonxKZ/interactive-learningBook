/** La coma flotante en Chrome: las tiras de bits, la regla, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/coma-flotante/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('0,1 + 0,2 no es 0,3 en double y sí en float', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'un-decimo');
  const [doble, sencillo] = [banco.locator('.flotante').first(), banco.locator('.flotante').last()];
  const alEmpezar = await doble.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(doble, 'programa/linea-2')).toContainText('no');
  await expect(pieza(sencillo, 'programa/linea-2')).toContainText('sí');
  await pulsar(banco, 'Home');
  await expect.poll(async () => doble.innerText()).toBe(alEmpezar);
});

test('el alfiler se clava en una de las dos marcas y nunca entre ellas', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'el-hueco');
  await pulsar(banco, 'End');
  for (const cual of [0, 1]) {
    const regla = banco.locator('.flotante__regla').nth(cual);
    const donde = async (que: string): Promise<number> =>
      regla.locator(que).evaluateAll((todos) =>
        todos
          .map((uno) => uno.getBoundingClientRect())
          .map(({ left, width }) => left + width / 2)
          .reduce((suma, uno) => suma + uno, 0),
      );
    const alfiler = await donde('.flotante__elegido > i');
    const marcas = await regla
      .locator('.flotante__marca')
      .evaluateAll((todos) => todos.map((uno) => uno.getBoundingClientRect().left));
    expect(Math.min(...marcas.map((marca) => Math.abs(marca - alfiler)))).toBeLessThan(3);
    // 16 777 217 cae justo en medio de las dos.
    const plomada = await donde('.flotante__plomada');
    expect(Math.abs(plomada - marcas.reduce((suma, una) => suma + una, 0) / 2)).toBeLessThan(3);
  }
});

test('tocar el resultado exacto abre su nota', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'el-hueco');
  await pulsar(banco, 'End');
  await pieza(banco, 'regla/exacto').first().click();
  await expect(banco.locator('.nota')).toBeVisible();
});

test('en la escena libre, un toque le da la vuelta al signo de un dato', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  await expect(pieza(banco, 'var-a')).toContainText('0,7');
  await pieza(banco, 'var-a/signo').click();
  await expect(pieza(banco, 'var-a')).toContainText('−0,7');
});

test('un toque abre el exponente bit a bit, otro en uno de sus bits lo cambia y otro lo cierra', async ({
  page,
}) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  const [exponente, bits] = [
    pieza(banco, 'var-a/exponente'),
    banco.locator('[data-pieza^="var-a/exponente/bit-"]'),
  ];
  await expect(bits).toHaveCount(0);
  await exponente.click();
  await expect(bits).toHaveCount(8);
  const antes = await exponente.innerText();
  await bits.last().click();
  await expect(exponente).not.toHaveText(antes);
  await exponente.click();
  await expect(bits).toHaveCount(0);
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['un-decimo', 'cerca-del-cero', 'sin-resultado', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.flotante-sitio', medida.alto);
    }
  });
}
