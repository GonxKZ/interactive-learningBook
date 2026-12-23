/** `<Ejecucion>` en Chrome: lo que hace el lector con el programa y lo que ve cuando no puede hacer nada. */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { abrirBanco } from '../editorial/banco.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';

test.beforeAll(async () => {
  test.setTimeout(300_000);
  const banco = await abrirBanco();
  const dibujo = await banco.dibujar('/src/ui/evidencia/Ejecucion.muestra.astro');
  await banco.cerrar();
  // Se quedan los datos de cada ejecución; los módulos se cargan a mano.
  const html = dibujo.replace(/<script(?![^>]*json)\b[^>]*>[\s\S]*?<\/script>/gu, '');
  const hojas = await Promise.all(
    ['tokens', 'tramas'].map((hoja) => readFile(`src/ui/estilo/${hoja}.css`, 'utf8')),
  );
  cuerpo =
    `<style>${hojas.join('\n')} body { margin: 0; background: var(--papel); color: var(--tinta); }` +
    ` main { box-sizing: border-box; max-width: 66rem; margin: auto; padding: 1rem; }</style>` +
    `<main>${html}</main><script type="module">import '#ui/evidencia/ejecucion/cliente.ts';</script>`;
});

async function abrir(pagina: Page, ancho = 1100, extra = ''): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, extra + cuerpo);
  await expect(pagina.locator('es-ejecucion.con-vida').first()).toBeAttached();
}
const programa = (pagina: Page, nombre: string): Locator =>
  pagina.locator('es-ejecucion', { has: pagina.locator(`[data-elemento="ejemplo:ejecuciones/${nombre}"]`) });
/** Dónde está cada hoja dentro de la mesa que se ve, por mucho que se desplace la página. */
const sitios = (uno: Locator) =>
  uno.locator('.ej-mesa:visible .ej-hoja').evaluateAll((hojas) =>
    hojas.map((hoja) => {
      const mesa = hoja.closest('.ej-mesa')?.getBoundingClientRect();
      const { x, y, width, height } = hoja.getBoundingClientRect();
      return [x - (mesa?.x ?? 0), y - (mesa?.y ?? 0), width, height].map(Math.round);
    }),
  );
/** Las hojas y los hilos: al copiar un puntero, su hilo sigue de camino cuando las hojas ya se han parado. */
const dibujado = async (uno: Locator): Promise<string> => {
  const hilos = await uno
    .locator('.ej-mesa:visible .ej-hilo path')
    .evaluateAll((trazos) => trazos.map((trazo) => trazo.getAttribute('d')));
  return JSON.stringify([await sitios(uno), hilos]);
};
const quieta = (uno: Locator) =>
  expect
    .poll(
      async () => {
        const antes = await dibujado(uno);
        await uno.page().waitForTimeout(120);
        // Con el equipo cargado puede no haberse pintado nada en ese rato: se esperan además dos cuadros.
        await uno.page().evaluate(
          () =>
            new Promise((lista) => {
              requestAnimationFrame(() => requestAnimationFrame(lista));
            }),
        );
        return antes === (await dibujado(uno));
      },
      { timeout: 8000 },
    )
    .toBe(true);

test('tocar una línea la ejecuta y dice qué ha cambiado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'marcos');
  await expect(uno.locator('[data-frase]')).toContainText('sin haberla ejecutado todavía');
  await uno.locator('.ej-listado [data-actual]').click();
  await expect(uno.locator('[data-tirador]')).toHaveValue('1');
  await expect(uno.locator('[data-frase]')).toHaveText(
    (await uno.locator('.ej-pasos li').first().textContent()) ?? '',
  );
});

test('la página impresa y el primer fotograma son el mismo dibujo', async ({ page }) => {
  await abrir(page);
  const uno = programa(page, 'lista');
  const impresa = await sitios(uno);
  await uno.locator('[data-tirador]').press('ArrowRight');
  await quieta(uno);
  expect(await sitios(uno)).not.toEqual(impresa);
  await uno.locator('[data-tirador]').press('ArrowLeft');
  await uno.locator('[data-tirador]').press('Escape');
  await quieta(uno);
  expect(await sitios(uno)).toEqual(impresa);
});

test('cada hilo sale de su puntero, en la página y con el papel levantado', async ({ page }) => {
  test.setTimeout(120_000);
  await abrir(page);
  const uno = programa(page, 'lista');
  /** Lo que hay entre el nudo de cada hilo y el centro de la casilla de la que sale, en píxeles. */
  const separados = () =>
    uno.locator('.ej-mesa:visible').evaluate((mesa) =>
      [...mesa.querySelectorAll<SVGGElement>('.ej-hilo')].map((hilo) => {
        const nudo = hilo.querySelector('.ej-nudo')?.getBoundingClientRect();
        // Lo que devuelve una función también puede ser un puntero, y está en su propio papel.
        const id = CSS.escape(hilo.dataset['hilo'] ?? '');
        const casilla = mesa
          .querySelector(`[data-dato="${id}"], [data-hoja="${id}"]`)
          ?.getBoundingClientRect();
        if (nudo === undefined || casilla === undefined) return Infinity;
        const fuera = (punto: number, desde: number, hasta: number) =>
          Math.max(desde - punto, punto - hasta, 0);
        return Math.max(
          fuera(nudo.x + nudo.width / 2, casilla.left, casilla.right),
          fuera(nudo.y + nudo.height / 2, casilla.top, casilla.bottom),
        );
      }),
    );
  for (let paso = 0; paso < 14; paso++) {
    // Un hilo nuevo sale del que se ha copiado, y en un equipo cargado puede tardar en ponerse en camino.
    await expect
      .poll(async () => (await separados()).filter((lejos) => lejos >= 3), {
        message: `los hilos sueltos tras ${paso} pasos`,
      })
      .toEqual([]);
    await uno.locator('[data-tirador]').press('ArrowRight');
    await quieta(uno);
  }
});

test('una casilla dice qué es y qué línea la escribió, y esa línea lleva a su paso', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'marcos');
  const tirador = uno.locator('[data-tirador]');
  await tirador.press('End');
  await uno.locator('.ej-mesa:visible button.ej-casilla[data-estado="vivo"]').first().click();
  await expect(uno.locator('[data-frase]')).toContainText(
    / (?:vale|apunta|está|guarda) .+\. Es un [^.]+\. Lo escribió la línea \d+, en el paso \d+\./u,
  );
  const cita = uno.locator('[data-frase] [data-paso]');
  const paso = Number(await cita.getAttribute('data-paso'));
  await cita.click();
  await expect(tirador).toHaveValue(String(paso + 1));
});

test('la tira del código sigue al programa y se toca igual que el listado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, 390);
  const uno = programa(page, 'lista');
  const tira = uno.locator('.ej-tira');
  const alto = (await tira.boundingBox())?.height ?? 0;
  for (let paso = 1; paso <= 8; paso++) {
    const actual = tira.locator('[data-actual]');
    const numero = await actual.getAttribute('data-linea');
    expect(await uno.locator('.ej-listado [data-actual]').getAttribute('data-linea')).toBe(numero);
    const [caja, ventana] = [await actual.boundingBox(), await tira.boundingBox()];
    expect(caja?.y ?? 0).toBeGreaterThanOrEqual((ventana?.y ?? 0) - 1);
    expect((caja?.y ?? 0) + (caja?.height ?? 0)).toBeLessThanOrEqual((ventana?.y ?? 0) + alto + 1);
    await actual.click();
    await expect(uno.locator('[data-tirador]')).toHaveValue(String(paso));
    await expect(uno.locator('[data-frase]')).toContainText(`línea ${numero ?? ''}`);
  }
});

test('pulsar el nudo sin moverlo no lo deja muerto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'marcos');
  const tirador = uno.locator('[data-tirador]');
  const caja = await tirador.boundingBox();
  await page.mouse.move((caja?.x ?? 0) + 8, (caja?.y ?? 0) + (caja?.height ?? 0) / 2);
  await page.mouse.down();
  await page.mouse.up();
  for (const paso of ['1', '2', '3']) {
    await uno.locator('.ej-tira [data-actual]').click();
    await expect(tirador).toHaveValue(paso);
  }
});

test('el foco no se pierde cuando se esconde el botón que lo tiene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'marcos');
  const tirador = uno.locator('[data-tirador]');
  await tirador.press('ArrowRight');
  await uno.locator('[data-atras]').focus();
  await page.keyboard.press('Enter');
  await expect(tirador).toHaveValue('0');
  await expect(tirador).toBeFocused();
  await tirador.press('End');
  await tirador.press('ArrowLeft');
  await uno.locator('[data-adelante]').focus();
  await page.keyboard.press('Enter');
  await expect(tirador).toBeFocused();
});

test('las hojas se leen en el mismo orden se venga de donde se venga', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'lista');
  const tirador = uno.locator('[data-tirador]');
  const orden = () =>
    uno
      .locator('.ej-mesa:visible .ej-hoja')
      .evaluateAll((hojas) => hojas.map((hoja) => hoja.getAttribute('data-hoja')));
  const idas: unknown[] = [];
  const pasos = Number(await tirador.getAttribute('max'));
  for (let paso = 0; paso <= pasos; paso++) {
    await expect(tirador).toHaveValue(String(paso));
    idas.push(await orden());
    await tirador.press('ArrowRight');
  }
  for (let paso = pasos; paso >= 0; paso--) {
    await expect(tirador).toHaveValue(String(paso));
    expect(await orden(), `al volver al paso ${paso}`).toEqual(idas[paso]);
    await tirador.press('ArrowLeft');
  }
});

test('lo que vale una casilla de un byte se lee entero', async ({ page }) => {
  for (const ancho of [390, 768, 1280]) {
    await abrir(page, ancho);
    const cortadas = await page
      .locator('.ej-mesa:visible .es-estrecha .ej-valor')
      .evaluateAll((valores) =>
        valores.flatMap((valor) => (valor.scrollWidth > valor.clientWidth ? [valor.textContent] : [])),
      );
    expect(cortadas, `a ${ancho}`).toEqual([]);
  }
});

test('con el teclado: el hilo, las casillas y volver a la página', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'marcos');
  const tirador = uno.locator('[data-tirador]');
  await tirador.focus();
  await page.keyboard.press('PageUp');
  await expect(tirador).toHaveValue('5');
  await expect(tirador).toHaveAttribute('aria-valuetext', /^Paso 5 de \d+$/u);
  // Las casillas son una parada del tabulador, no una por dato.
  await expect(uno.locator('.ej-mesa:visible button.ej-casilla[tabindex="0"]')).toHaveCount(1);
  await uno.locator('.ej-mesa:visible button.ej-casilla[tabindex="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(uno.locator('.ej-mesa:visible button.ej-casilla:focus')).toHaveCount(1);
});

test('cabe en todos los anchos, en la página y levantado, y con la letra al doble', async ({ page }) => {
  test.setTimeout(120_000);
  for (const [ancho, letra] of [
    [320, 100],
    [390, 100],
    [768, 100],
    [1024, 100],
    [1440, 100],
    [390, 200],
    [1280, 200],
  ] as const) {
    await abrir(page, ancho, `<style>html { font-size: ${letra}%; }</style>`);
    const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await sobra(), `impreso, a ${ancho} px y ${letra} %`).toBeLessThanOrEqual(0);
    for (const nombre of ['marcos', 'lista', 'enredo']) {
      const tirador = programa(page, nombre).locator('[data-tirador]');
      await tirador.press('ArrowRight');
      await tirador.press('ArrowRight');
      await page.waitForTimeout(300);
      expect(await sobra(), `${nombre} levantado, a ${ancho} px y ${letra} %`).toBeLessThanOrEqual(0);
    }
  }
});

test('nada se mueve de sitio al avanzar: solo cambia la figura', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const uno = programa(page, 'lista');
  const alto = () => uno.locator('.ej-mesa:visible').evaluate((mesa) => mesa.getBoundingClientRect().height);
  const antes = await alto();
  await uno.locator('[data-tirador]').press('End');
  expect(await alto()).toBe(antes);
});

test('sin JavaScript se lee entero: el programa, la memoria y cada paso contado', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  const uno = programa(pagina, 'marcos');
  await expect(uno.locator('.ej-linea').first()).toBeVisible();
  await expect(uno.locator('.ej-mesa:visible .ej-hoja').first()).toBeVisible();
  await expect(uno.locator('[data-tirador]')).toBeHidden();
  await uno.locator('.ej-pasos summary').click();
  await expect(uno.locator('.ej-pasos li').last()).toBeVisible();
  await contexto.close();
});

test('impreso sale en la página, aunque estuviera levantado', async ({ page }) => {
  await abrir(page);
  const uno = programa(page, 'marcos');
  await uno.locator('[data-tirador]').press('ArrowRight');
  await quieta(uno);
  await page.emulateMedia({ media: 'print' });
  await expect(uno.locator('.ej-mesa:visible .ej-plano')).toHaveCSS('transform', 'none');
  await expect(uno.locator('.ej-hilo-de-pasos')).toBeHidden();
});
