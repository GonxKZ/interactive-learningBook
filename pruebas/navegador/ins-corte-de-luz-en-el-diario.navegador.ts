/** El corte de luz en Chrome: las tijeras a lo largo de la cola, el enchufe, el repaso y la papeleta que se adelanta. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirMuestra } from '../laboratorio/sitio.ts';
import type { Sitio } from '../laboratorio/sitio.ts';

type Caja = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>;

test.describe.configure({ mode: 'default' });
let sitio: Sitio | null = null;
test.beforeAll(async () => {
  test.setTimeout(120_000);
  sitio = await servirMuestra('/src/ui/instrumentos/ins-corte-de-luz-en-el-diario/Vista.muestra.astro');
});
test.afterAll(async () => {
  await sitio?.cerrar();
});

/** El ancho de la ventana y lo que mide la caja de una página del libro en ella. */
interface Medida {
  readonly ventana: number;
  readonly ancho: number;
  readonly alto: number;
}

const PORTATIL: Medida = { ventana: 1366, ancho: 486, alto: 561 };
const PAGINAS: readonly Medida[] = [
  { ventana: 320, ancho: 270, alto: 410 },
  { ventana: 390, ancho: 340, alto: 686 },
  { ventana: 768, ancho: 537, alto: 795 },
  PORTATIL,
  { ventana: 1920, ancho: 694, alto: 833 },
];

async function abrir(
  pagina: Page,
  escena: string,
  { ventana, ancho, alto }: Medida = PORTATIL,
): Promise<Locator> {
  await pagina.setViewportSize({ width: ventana, height: 900 });
  await pagina.goto(sitio?.url ?? '');
  await pagina.addStyleTag({
    content: `:root { --caja-alto: ${alto}px } main { inline-size: ${ancho}px !important; padding: 0 !important }`,
  });
  const suya = pagina.locator(`estratos-banco[data-escena="${escena}"]`);
  await suya.scrollIntoViewIfNeeded();
  await expect(suya).toHaveAttribute('data-viva', '', { timeout: 30_000 });
  const mirar = suya.getByRole('button', { name: 'Prefiero mirar sin apostar' });
  if ((await mirar.count()) > 0) await mirar.click();
  return suya;
}

const pieza = (donde: Locator, id: string): Locator => donde.locator(`[data-pieza="${id}"]`);
const tijeras = (donde: Locator): Locator => donde.getByRole('slider', { name: 'Dónde se corta la luz' });
const estado = (donde: Locator): Locator => donde.getByRole('status');

async function avanzar(pagina: Page, donde: Locator, pasos = 1): Promise<void> {
  await donde.getByRole('slider').last().focus();
  for (let paso = 0; paso < pasos; paso += 1) await pagina.keyboard.press('ArrowRight');
}

/** Corta la luz con las `cuantas` primeras papeletas de la cola en el disco. */
async function cortar(pagina: Page, donde: Locator, cuantas: number): Promise<void> {
  await tijeras(donde).focus();
  await pagina.keyboard.press('Home');
  for (let paso = 0; paso < cuantas; paso += 1) await pagina.keyboard.press('ArrowDown');
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('se corta entre dos papeletas: lo de arriba está en el disco y lo de abajo se pierde', async ({
  page,
}) => {
  const banco = await abrir(page, 'con-diario');
  await cortar(page, banco, 7);
  await expect(tijeras(banco)).toHaveAttribute(
    'aria-valuetext',
    'Cortar la luz entre el inodo de la nota y el bloque nuevo',
  );
  await expect(estado(banco)).toContainText('Se va la luz. Han llegado 7, y se pierde una.');
  await expect(pieza(banco, 'memoria/inodo')).toHaveAttribute('aria-label', /Escrita$/u);
  await expect(pieza(banco, 'memoria/datos')).toHaveAttribute('aria-label', /Perdida$/u);
  await expect(pieza(banco, 'datos')).toHaveAttribute('aria-label', 'El bloque nuevo: Una carta borrada');
});

test('al encender, el repaso va bloque a bloque y la carta desaparece', async ({ page }) => {
  const banco = await abrir(page, 'con-diario');
  await cortar(page, banco, 7);
  await banco.getByRole('button', { name: 'Enchufar el disco' }).click();
  await expect(estado(banco)).toContainText('Hay que copiar tres bloques a su sitio');
  await avanzar(page, banco, 2);
  await expect(estado(banco)).toContainText('El inodo de la nota ya había llegado a su sitio.');
  await expect(pieza(banco, 'datos')).toHaveAttribute('aria-label', /Una carta borrada$/u);
  await avanzar(page, banco);
  await expect(estado(banco)).toContainText('El texto nuevo no había llegado a su sitio.');
  await expect(pieza(banco, 'datos')).toHaveAttribute('aria-label', /El texto nuevo$/u);
  await avanzar(page, banco);
  await expect(pieza(banco, 'nota')).toHaveAttribute('aria-label', /La nota nueva, entera$/u);
});

test('la luz se puede ir otra vez a mitad del repaso, y al final queda lo mismo', async ({ page }) => {
  const banco = await abrir(page, 'con-diario');
  await cortar(page, banco, 5);
  await banco.getByRole('button', { name: 'Enchufar el disco' }).click();
  await avanzar(page, banco);
  await banco.getByRole('button', { name: 'Desenchufar el disco' }).click();
  await expect(estado(banco)).toContainText('con un bloque ya en su sitio');
  await expect(pieza(banco, 'mapa')).toHaveAttribute('aria-label', /figura como ocupado$/u);
  await banco.getByRole('button', { name: 'Enchufar el disco' }).click();
  await avanzar(page, banco, 4);
  await expect(pieza(banco, 'nota')).toHaveAttribute('aria-label', /La nota nueva, entera$/u);
  await expect(pieza(banco, 'revision')).toHaveAttribute('aria-label', /Nada raro$/u);
});

test('después de un corte se puede probar otro sin volver al principio', async ({ page }) => {
  const banco = await abrir(page, 'sin-diario');
  const final = async (): Promise<void> => {
    await banco.getByRole('button', { name: 'Enchufar el disco' }).click();
    await avanzar(page, banco);
  };
  await cortar(page, banco, 0);
  await final();
  await expect(pieza(banco, 'nota')).toHaveAttribute('aria-label', /La nota de antes, entera$/u);
  await cortar(page, banco, 2);
  await final();
  await expect(pieza(banco, 'nota')).toHaveAttribute('aria-label', /la carta que borró otra persona$/u);
  await expect(pieza(banco, 'revision')).toHaveAttribute('aria-label', /Nada raro$/u);
});

test('una papeleta se coge y se lleva al disco antes que las demás', async ({ page }) => {
  const banco = await abrir(page, 'sin-esperas');
  const suya = pieza(banco, 'memoria/confirmacion');
  const [desde, placa] = [await suya.boundingBox(), await banco.locator('.luz__placa').boundingBox()];
  if (desde === null || placa === null) throw new Error('no se ve');
  await page.mouse.move(desde.x + desde.width / 2, desde.y + desde.height / 2);
  await page.mouse.down();
  await page.mouse.move(placa.x + placa.width / 2, placa.y + placa.height / 2, { steps: 6 });
  await expect(banco.locator('.luz__placa')).toHaveAttribute('data-destino', '');
  await page.mouse.up();
  await expect(estado(banco)).toContainText('La confirmación llega al disco.');
  await expect(banco.locator('.luz__papeleta').first()).toHaveAttribute('data-pieza', 'memoria/confirmacion');
  // Llevarla no abre su nota; tocarla, sí.
  await expect(banco.locator('.nota')).toHaveCount(0);
  await pieza(banco, 'memoria/lista').click();
  await expect(banco.locator('.nota')).toContainText('La lista, en la memoria');
});

test('lo que tiene que esperar no se puede coger', async ({ page }) => {
  const banco = await abrir(page, 'con-diario');
  await expect(pieza(banco, 'memoria/confirmacion')).not.toHaveAttribute('data-escritura', /./u);
  await pieza(banco, 'barrera-antes').click();
  await expect(banco.locator('.nota')).toContainText('La barrera de antes de confirmar');
});

test('las tijeras se arrastran por la cola, y donde se sueltan se corta', async ({ page }) => {
  const banco = await abrir(page, 'sin-diario');
  const cajaDe = async (donde: Locator): Promise<Caja> => {
    const caja = await donde.boundingBox();
    if (caja === null) throw new Error('no se ve');
    return caja;
  };
  const palanca = await cajaDe(tijeras(banco));
  const [mapa, inodo] = [
    await cajaDe(pieza(banco, 'memoria/mapa')),
    await cajaDe(pieza(banco, 'memoria/inodo')),
  ];
  const x = palanca.x + palanca.width / 2;
  await page.mouse.move(x, palanca.y + 4);
  await page.mouse.down();
  await expect(estado(banco)).toContainText('No había llegado nada');
  await page.mouse.move(x, (mapa.y + mapa.height + inodo.y) / 2, { steps: 5 });
  await expect(tijeras(banco)).toHaveAttribute('aria-valuenow', '1');
  await page.mouse.up();
  await expect(pieza(banco, 'memoria/mapa')).toHaveAttribute('aria-label', /Escrita$/u);
  await expect(pieza(banco, 'memoria/inodo')).toHaveAttribute('aria-label', /Perdida$/u);
  await expect(banco.locator('.nota')).toHaveCount(0);
});

/** Las letras que no se leen: por debajo de 9 píxeles, cortadas o encima de otras. */
async function loQueNoSeLee(banco: Locator): Promise<readonly string[]> {
  return banco.locator('.luz').evaluate((dibujo) => {
    const letreros = [...dibujo.querySelectorAll<HTMLElement>('span, b')].filter(
      (uno) =>
        [...uno.childNodes].some((nodo) => nodo instanceof Text && nodo.data.trim() !== '') &&
        uno.checkVisibility({ opacityProperty: true }) &&
        uno.closest('.luz__antes') === null,
    );
    const cajas = letreros.map((uno) => {
      const rango = document.createRange();
      rango.selectNodeContents(uno);
      return { uno, caja: rango.getBoundingClientRect() };
    });
    const malas: string[] = [];
    for (const [lugar, { uno, caja }] of cajas.entries()) {
      const texto = uno.textContent.trim();
      if (Number.parseFloat(getComputedStyle(uno).fontSize) < 9) malas.push(`pequeña: ${texto}`);
      const suya = uno.closest<HTMLElement>('.luz__bloque, .luz__papeleta, .luz__nota, .luz__revision');
      const marco = suya?.getBoundingClientRect();
      if (
        marco !== undefined &&
        (caja.right > marco.right + 1 || caja.bottom > marco.bottom + 1.5 || caja.top < marco.top - 1.5)
      )
        malas.push(`se sale: ${texto}`);
      for (const otra of cajas.slice(lugar + 1)) {
        if (uno.contains(otra.uno)) continue;
        const ancho = Math.min(caja.right, otra.caja.right) - Math.max(caja.left, otra.caja.left);
        const alto = Math.min(caja.bottom, otra.caja.bottom) - Math.max(caja.top, otra.caja.top);
        if (ancho > 1 && alto > 3) malas.push(`se pisan: ${texto} / ${otra.uno.textContent.trim()}`);
      }
    }
    return malas;
  });
}

for (const medida of PAGINAS) {
  test(`a ${medida.ventana} píxeles cabe entero en su página y se lee`, async ({ page }) => {
    for (const escena of ['sin-diario', 'con-diario', 'con-suma', 'solo-metadatos', 'libre']) {
      const banco = await abrir(page, escena, medida);
      const dibujo = banco.locator('.luz');
      const mirar = async (cuando: string): Promise<void> => {
        const sobra = await dibujo.evaluate((uno) => ({
          ancho: uno.scrollWidth - uno.clientWidth,
          alto: uno.scrollHeight - uno.clientHeight,
        }));
        expect(sobra.ancho, `${escena}, ${cuando}`).toBe(0);
        // En el teléfono más pequeño no cabe a lo alto, y se mueve dentro de su sitio.
        if (medida.ventana > 320) expect(sobra.alto, `${escena}, ${cuando}`).toBe(0);
        expect(await loQueNoSeLee(banco), `${escena}, ${cuando}`).toEqual([]);
      };
      await mirar('al empezar');
      await avanzar(page, banco, 2);
      await mirar('a la mitad');
      await cortar(page, banco, 0);
      await mirar('sin luz');
      await avanzar(page, banco, 5);
      await mirar('al final');
      const { hoja, caja } = await banco.locator('.banco__hoja').evaluate((uno) => ({
        hoja: uno.getBoundingClientRect().height,
        caja: Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--caja-alto')),
      }));
      expect(hoja, `la lámina de ${escena}`).toBeLessThanOrEqual(caja);
    }
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`es accesible con el tema ${tema === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const banco = await abrir(page, 'con-suma');
    await cortar(page, banco, 2);
    const { violations } = await new AxeBuilder({ page }).include('main').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });
}
