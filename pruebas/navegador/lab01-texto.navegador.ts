/** El texto y sus bytes en Chrome: los sobres, quien los lee, lo que se toca y lo que cabe en cada página. */
import { expect, test } from '@playwright/test';
import { abrirLamina, mideSiempreLoMismo, PAGINAS, pieza, pulsar } from '../laboratorio/lamina.ts';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  sitio = await servirMuestra('/src/ui/laboratorios/lab01/texto/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('la eñe ocupa dos bytes, y quien los lee como Latin-1 saca dos letras', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'una-enie');
  const [una, otra] = [banco.locator('.texto').first(), banco.locator('.texto').last()];
  const alEmpezar = await una.innerText();
  await pulsar(banco, 'End');
  await expect(pieza(una, 'medidas/bytes')).toContainText('4');
  await expect(pieza(una, 'medidas/letras')).toContainText('3');
  await expect(pieza(una, 'lector/trozo-2')).toHaveText('ñ');
  await expect(pieza(otra, 'lector/trozo-2')).toHaveText('Ã');
  await expect(pieza(otra, 'lector/trozo-3')).toHaveText('±');
  await pulsar(banco, 'Home');
  await expect.poll(async () => una.innerText()).toBe(alEmpezar);
});

test('tocar la solapa de un sobre abre su nota', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'una-enie');
  await pulsar(banco, 'End');
  await pieza(banco, 'bytes/byte-1/marca').first().click();
  await expect(banco.locator('.nota')).toBeVisible();
});

test('en la escena libre, al apagar un bit de una letra ya no se puede leer', async ({ page }) => {
  const banco = await abrirLamina(page, sitio?.url ?? '', 'libre');
  await pulsar(banco, 'End');
  await expect(pieza(banco, 'lector/trozo-1')).toHaveText('Ñ');
  // El primer byte es 1100 0011. Sin el segundo bit empieza por 10, y ninguna letra empieza así.
  await banco.getByRole('button', { name: /^Bit 6: 1/u }).click();
  await expect(pieza(banco, 'bytes/byte-0')).toContainText('83');
  await expect(pieza(banco, 'bytes/byte-0/marca')).toHaveText('10');
});

test('en un teléfono, la línea que se está leyendo se ve entera, o al menos desde el principio', async ({
  page,
}) => {
  const [telefono] = PAGINAS;
  const banco = await abrirLamina(page, sitio?.url ?? '', 'empezar-por-la-mitad', telefono);
  const cortadas = async (): Promise<readonly string[]> =>
    banco.locator('.texto__programa').evaluateAll((programas) =>
      programas.flatMap((programa) => {
        const linea = programa.querySelector('[data-va="toca"] code');
        if (linea === null) return [];
        const [caja, suya] = [programa.getBoundingClientRect(), linea.getBoundingClientRect()];
        const cabe = suya.height <= caja.height + 1;
        return suya.top >= caja.top - 1 && (!cabe || suya.bottom <= caja.bottom + 1)
          ? []
          : [linea.textContent];
      }),
    );
  await pulsar(banco, 'Home');
  for (let paso = 0; paso <= 12; paso += 1) {
    await expect.poll(cortadas, `en el paso ${String(paso)}`).toEqual([]);
    // Con la cuenta al lado, la línea no cabría en un renglón.
    await expect(banco.locator('.texto__linea small:visible')).toHaveCount(0);
    await pulsar(banco, 'ArrowRight');
  }
});

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe en su página, no cambia de alto y no se sale a lo ancho`, async ({
    page,
  }) => {
    for (const escena of ['una-enie', 'guardado-dos-veces', 'cuanto-mide-esto', 'libre']) {
      const banco = await abrirLamina(page, sitio?.url ?? '', escena, medida);
      await mideSiempreLoMismo(banco, '.texto', medida.alto);
    }
  });
}
