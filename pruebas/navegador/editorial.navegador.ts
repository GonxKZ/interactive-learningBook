/**
 * Las fichas editoriales en Chrome: se abren junto a su palabra sin taparla ni salirse de la pantalla, se
 * apilan, se cierran con Escape o pulsando fuera, y el foco vuelve siempre a donde estaba. Y las
 * predicciones y las tablas comparativas, que son lo otro del libro que se pulsa.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

// Dibujar la muestra levanta un servidor de Vite: una vez por archivo, y las pruebas en fila.
test.describe.configure({ mode: 'serial' });
let cuerpo = '';
let practica = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  cuerpo = await escaparate('/src/ui/editorial/en-linea/EnLinea.muestra.astro');
  practica = await escaparate(
    '/src/ui/editorial/Predice.muestra.astro',
    '/src/ui/editorial/Comparativa.muestra.astro',
  );
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

async function abrirMuestra(pagina: Page, ancho = 1024): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
  await pagina.waitForFunction(() => customElements.get('ed-visor') !== undefined);
}

/** Las predicciones y las tablas comparativas. */
async function abrirPractica(pagina: Page, ancho = 1024): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, practica);
  await pagina.waitForFunction(
    () =>
      customElements.get('ed-predice') !== undefined && customElements.get('ed-comparativa') !== undefined,
  );
}

const panel = (pagina: Page) => pagina.locator('[data-ed-panel]');
const tituloEnfocado = (pagina: Page) =>
  pagina.evaluate(() => {
    const activo = document.activeElement;
    return activo instanceof HTMLElement && activo.matches('[data-ficha-titulo]')
      ? activo.textContent.trim()
      : null;
  });

/** Dónde ha quedado el panel respecto a la ventana y a la palabra que lo abrió. */
async function sitioDelPanel(pagina: Page, ancla: Locator) {
  const caja = await panel(pagina).boundingBox();
  const palabra = await ancla.boundingBox();
  const ventana = pagina.viewportSize();
  if (caja === null || palabra === null || ventana === null)
    throw new Error('El panel o su palabra no se ven');
  const tapa =
    caja.x < palabra.x + palabra.width &&
    palabra.x < caja.x + caja.width &&
    caja.y < palabra.y + palabra.height &&
    palabra.y < caja.y + caja.height;
  const dentro =
    caja.x >= 0 &&
    caja.y >= 0 &&
    caja.x + caja.width <= ventana.width &&
    caja.y + caja.height <= ventana.height;
  return { tapa, dentro };
}

test('cada clase de ficha se abre junto a su palabra, sin taparla ni salirse, a cualquier ancho', async ({
  page,
}) => {
  const disparadores = [
    'a[data-abre="termino:ambito"]',
    'a[data-abre="termino:duracion-de-almacenamiento"]',
    'a.ed-f',
    'a[data-abre^="hito:"]',
    'button[data-abre="categoria:ilustracion"]',
  ];
  for (const ancho of ANCHOS) {
    await abrirMuestra(page, ancho);
    for (const selector of disparadores) {
      const ancla = page.locator(selector).first();
      await ancla.click();
      await expect(panel(page)).toBeVisible();
      expect(await sitioDelPanel(page, ancla), `${selector} a ${ancho} px`).toEqual({
        tapa: false,
        dentro: true,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeHidden();
    }
  }
});

test('el foco va al título de la ficha y, al cerrarla con Escape, vuelve a la palabra', async ({ page }) => {
  await abrirMuestra(page, 390);
  const ambito = page.locator('a[data-abre="termino:ambito"]').first();
  await ambito.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => tituloEnfocado(page)).toBe('ámbito');
  await expect(page.locator('[data-ed-volver]')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(ambito).toBeFocused();
});

test('desde una ficha se abre otra, y «Volver» o Escape llevan a la anterior', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:ambito"]').first().click();
  await panel(page).getByText('Con qué se relaciona').click();
  await panel(page).locator('a[data-abre="termino:nombre"]').first().click();
  await expect.poll(() => tituloEnfocado(page)).toBe('nombre');
  await expect(page.locator('[data-ed-volver]')).toHaveText('Volver a «ámbito»');
  await page.keyboard.press('Escape');
  await expect.poll(() => tituloEnfocado(page)).toBe('ámbito');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('a[data-abre="termino:ambito"]').first()).toBeFocused();
});

test('una llamada abre la obra en el cajón con el lugar exacto de la cita', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a.ed-f').first().click();
  await expect(panel(page).locator('[data-citado-aqui]')).toHaveText(
    'Lo que se cita aquí está en §6.2.1, párr. 2 a 4.',
  );
  await expect(panel(page).locator('[data-cita]')).toContainText(
    'Working Draft N3220 (C23 Final Draft), §6.2.1, párr. 2 a 4.',
  );
  await expect(panel(page).getByRole('link', { name: /Abrir el documento/u })).toHaveAttribute(
    'href',
    /^\/documentos\/04_ontologia/u,
  );
});

test('la etiqueta de una afirmación abre su explicación y, pulsada otra vez, la cierra', async ({ page }) => {
  await abrirMuestra(page);
  const etiqueta = page.locator('button[data-abre="categoria:norma"]');
  await expect(etiqueta).toBeEnabled();
  await etiqueta.click();
  await expect.poll(() => tituloEnfocado(page)).toBe('Norma ISO o especificación oficial');
  await etiqueta.click();
  await expect(panel(page)).toBeHidden();
});

test('pulsar fuera de la ficha la cierra', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:objeto"]').first().click();
  await expect(panel(page)).toBeVisible();
  await page.locator('h2').first().click();
  await expect(panel(page)).toBeHidden();
});

test('señalar un término lo ilumina en todos los sitios en que aparece', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:duracion-de-almacenamiento"]').first().hover();
  await expect(page.locator('.ed-senalado')).toHaveCount(2);
});

test('sin fallos de accesibilidad, con y sin ficha abierta, en los dos temas', async ({ page }) => {
  // La página de prueba no tiene idioma ni título principal: eso lo pone la página de lectura.
  const revisar = async () =>
    (await new AxeBuilder({ page }).disableRules(['html-has-lang', 'page-has-heading-one']).analyze())
      .violations;
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await abrirMuestra(page);
    expect(await revisar()).toEqual([]);
    for (const selector of [
      'a.ed-f',
      'a[data-abre="termino:ambito"]',
      'a[data-abre^="hito:"]',
      'button[data-abre^="categoria:"]',
    ]) {
      await page.locator(selector).first().click();
      // Al abrirse, el panel aparece con un fundido: se mide cuando ya ha terminado.
      await expect(panel(page)).toHaveCSS('opacity', '1');
      for (const pliegue of await panel(page).locator('details').all())
        await pliegue.evaluate((uno) => uno.setAttribute('open', ''));
      expect(await revisar(), selector).toEqual([]);
      await page.keyboard.press('Escape');
    }
  }
});

test('al apostar se marca la elegida, se dice si acierta y se abre la respuesta; la apuesta ya no cambia', async ({
  page,
}) => {
  await abrirPractica(page, 390);
  const goto = page.locator('#prediccion-etiqueta-de-goto');
  const opciones = goto.locator('button.ed-apuesta-opcion');
  const resultado = goto.locator('[data-resultado]');
  await expect(opciones.first()).toBeEnabled();
  await expect(goto.locator('details')).not.toHaveAttribute('open');

  await opciones.first().click();
  await expect(opciones.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(resultado).toHaveText('No es esa. Acierta «Desde cualquier punto de la función».');
  await expect(goto.locator('details')).toHaveAttribute('open', '');
  for (const opcion of await opciones.all()) await expect(opcion).toHaveAttribute('aria-disabled', 'true');

  // Para Playwright, un botón con aria-disabled no se puede pulsar: se pulsa igual, que es lo que se prueba.
  await opciones.nth(1).click({ force: true });
  await expect(opciones.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await expect(resultado).toHaveText(/^No es esa/u);

  // Con el teclado; aquí la buena la decide lo que escribió el programa.
  const eco = page.locator('#prediccion-eco button.ed-apuesta-opcion').nth(1);
  await eco.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#prediccion-eco [data-resultado]')).toHaveText('Aciertas.');
  await expect(eco).toBeFocused();
});

test('el resultado se lee entero junto a su lengüeta, también en un teléfono con la letra al 200 %', async ({
  page,
}) => {
  for (const ancho of [320, 390, 768]) {
    for (const letra of [100, 200]) {
      await abrirPractica(page, ancho);
      await page.addStyleTag({ content: `html { font-size: ${letra}% }` });
      const goto = page.locator('#prediccion-etiqueta-de-goto');
      await expect(goto.locator('button.ed-apuesta-opcion').first()).toBeEnabled();
      const alto = () => page.evaluate(() => document.documentElement.scrollHeight);
      const antes = await alto();
      await goto.locator('button.ed-apuesta-opcion').first().click();
      await expect(goto.locator('[data-resultado]')).toContainText('No es esa.');
      const pisado = await goto.evaluate((suyo) => {
        const [lengueta, resultado] = ['summary', '[data-resultado]'].map((cual) =>
          suyo.querySelector(cual)?.getBoundingClientRect(),
        );
        if (lengueta === undefined || resultado === undefined) return 'falta uno de los dos';
        const aLoAncho = Math.min(lengueta.right, resultado.right) - Math.max(lengueta.left, resultado.left);
        const aLoAlto = Math.min(lengueta.bottom, resultado.bottom) - Math.max(lengueta.top, resultado.top);
        return aLoAncho > 0 && aLoAlto > 0 ? 'se pisan' : null;
      });
      const donde = `a ${String(ancho)} px, con la letra al ${String(letra)} %`;
      expect(pisado, donde).toBeNull();
      expect(await alto(), `al apostar no se mueve nada ${donde}`).toBe(antes);
    }
  }
});

test('al imprimir, la respuesta sale abierta y con su rótulo', async ({ page }) => {
  await abrirPractica(page, 768);
  await page.emulateMedia({ media: 'print' });
  const respuesta = page.locator('#prediccion-etiqueta-de-goto details');
  const explicacion = respuesta.getByText('Las etiquetas son lo único');
  await expect(explicacion).toBeVisible();
  await expect(respuesta.getByRole('button')).toBeHidden();
  expect(await respuesta.locator('summary').innerText()).toBe('La respuesta');
  await page.emulateMedia({ media: 'screen' });
  await expect(explicacion).toBeHidden();
});

test('una tabla se ordena por cualquier columna y vuelve al orden en que se escribió', async ({ page }) => {
  await abrirPractica(page);
  const tabla = page.locator('ed-comparativa').first();
  const cabecera = tabla.locator('thead th').nth(1);
  const filas = tabla.locator('tbody th');
  await expect(filas).toHaveText(['C', 'C++', 'Java']);
  await cabecera.getByRole('button', { name: 'Quién lo decide' }).click();
  await expect(cabecera).toHaveAttribute('aria-sort', 'ascending');
  await expect(filas).toHaveText(['C++', 'Java', 'C']);
  await cabecera.getByRole('button').click();
  await expect(cabecera).toHaveAttribute('aria-sort', 'descending');
  await expect(filas).toHaveText(['C', 'Java', 'C++']);
  await cabecera.getByRole('button').click();
  await expect(cabecera).not.toHaveAttribute('aria-sort');
  await expect(filas).toHaveText(['C', 'C++', 'Java']);
});

test('la copia de una tabla, que es lo que se ve al pasar la hoja, sale igual que la tabla', async ({
  page,
}) => {
  await abrirPractica(page);
  const tabla = page.locator('ed-comparativa').first();
  const cabecera = tabla.locator('thead th').nth(1);
  await cabecera.getByRole('button').click();
  await expect(cabecera).toHaveAttribute('aria-sort', 'ascending');
  const [copiada, original] = await tabla.evaluate((elemento) => {
    const copia = elemento.cloneNode(true);
    elemento.after(copia);
    return [copia instanceof HTMLElement ? copia.outerHTML : '', elemento.outerHTML];
  });
  expect(copiada).toBe(original);

  // La de verdad sigue ordenando, también después de sacarla de la página y volver a ponerla.
  await tabla.evaluate((elemento) => {
    elemento.nextElementSibling?.remove();
    const sitio = document.createComment('');
    elemento.replaceWith(sitio);
    sitio.replaceWith(elemento);
  });
  await cabecera.getByRole('button').click();
  await expect(cabecera).toHaveAttribute('aria-sort', 'descending');
});

test('una cabecera con código se lee seguida aunque la columna sea estrecha', async ({ page }) => {
  await abrirPractica(page);
  const boton = page
    .locator('ed-comparativa')
    .nth(3)
    .getByRole('button', { name: 'Lo que ocupa un int de C' });
  await expect(boton).toBeVisible();
  const saltos = await boton.evaluate((elemento) => {
    elemento.style.inlineSize = '7rem';
    const textos = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
    const trozos: DOMRect[] = [];
    for (let nodo = textos.nextNode(); nodo !== null; nodo = textos.nextNode()) {
      const suyo = document.createRange();
      suyo.selectNodeContents(nodo);
      trozos.push(...[...suyo.getClientRects()].filter(({ width }) => width > 0));
    }
    // Cada trozo sigue al anterior en su línea o empieza en la de abajo. En columnas, el código vuelve a subir.
    const sigue = (uno: DOMRect, otro: DOMRect): boolean =>
      otro.top > uno.top + uno.height / 2 ||
      (Math.abs(otro.bottom - uno.bottom) < uno.height / 3 && otro.left >= uno.right - 1);
    return {
      lineas: trozos.length,
      mal: trozos.slice(1).filter((trozo, lugar) => !sigue(trozos[lugar] ?? trozo, trozo)).length,
    };
  });
  expect(saltos.lineas).toBeGreaterThan(3);
  expect(saltos.mal).toBe(0);
});

test('«Solo las diferencias» quita las filas que dicen lo mismo en todas las columnas y las devuelve', async ({
  page,
}) => {
  await abrirPractica(page);
  const tabla = page.locator('ed-comparativa').nth(1);
  const boton = tabla.getByRole('button', { name: 'Solo las diferencias' });
  await expect(tabla.locator('tbody tr')).toHaveCount(5);
  await boton.click();
  await expect(boton).toHaveAttribute('aria-pressed', 'true');
  await expect(tabla.locator('tbody th')).toHaveText([
    'Declarar un entero que vale 1',
    'El tipo de verdadero o falso',
  ]);
  await boton.click();
  await expect(tabla.locator('tbody tr')).toHaveCount(5);
  // Con una sola columna de datos no hay nada que comparar entre columnas.
  await expect(page.locator('ed-comparativa').first().locator('button[data-diferencias]')).toBeHidden();
});

test('una tabla ancha se desplaza dentro de su marco con la primera columna quieta, y solo entonces se enfoca', async ({
  page,
}) => {
  await abrirPractica(page, 320);
  const marco = page.locator('ed-comparativa').nth(1).locator('.ed-comparativa-marco');
  await expect(marco).toHaveAttribute('tabindex', '0');
  await expect(marco).toHaveAttribute('role', 'region');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  const rotulo = marco.locator('tbody th').first();
  const antes = await rotulo.boundingBox();
  await marco.evaluate((elemento) => {
    elemento.scrollLeft = 200;
  });
  expect(await marco.evaluate((elemento) => elemento.scrollLeft)).toBeGreaterThan(0);
  expect((await rotulo.boundingBox())?.x).toBe(antes?.x);

  await page.setViewportSize({ width: 1440, height: 800 });
  await expect(marco).not.toHaveAttribute('tabindex');
  await expect(marco).not.toHaveAttribute('role');
});

test.describe('una tabla que se toca', () => {
  const tocable = (pagina: Page) => pagina.locator('ed-comparativa').nth(2);
  const papel = (pagina: Page) => pagina.locator('.ed-papel:popover-open');

  test('el papel sale pegado a su fila, sin taparla ni salirse, y se recoge de cuatro maneras', async ({
    page,
  }) => {
    for (const ancho of ANCHOS) {
      await abrirPractica(page, ancho);
      const fila = tocable(page).locator('tbody tr').first();
      await fila.scrollIntoViewIfNeeded();
      await fila.locator('th').click();
      await expect(papel(page)).toContainText('Una variable de un bloque');
      await page.waitForFunction(() => document.getAnimations().length === 0);
      const [caja, suya] = [await papel(page).boundingBox(), await fila.boundingBox()];
      if (caja === null || suya === null) throw new Error('El papel o su fila no se ven');
      expect(caja.x, `${ancho}`).toBeGreaterThanOrEqual(0);
      expect(caja.x + caja.width, `${ancho}`).toBeLessThanOrEqual(ancho);
      expect(caja.y, `${ancho}`).toBeGreaterThanOrEqual(0);
      expect(caja.y + caja.height, `${ancho}`).toBeLessThanOrEqual(800);
      expect(caja.y >= suya.y + suya.height || caja.y + caja.height <= suya.y, `${ancho}`).toBe(true);
      await expect(fila).toHaveAttribute('data-tocada', '');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);

      await fila.locator('th').click();
      await expect(papel(page)).toHaveCount(0);
      await expect(fila).not.toHaveAttribute('data-tocada');
    }
    const boton = tocable(page).getByRole('button', { name: 'Una variable de un bloque' }).first();
    await boton.click();
    await boton.click();
    await expect(papel(page)).toHaveCount(0);
    await boton.click();
    await page.keyboard.press('Escape');
    await expect(papel(page)).toHaveCount(0);
    await boton.click();
    await page.mouse.click(2, 2);
    await expect(papel(page)).toHaveCount(0);
  });

  test('con el teclado se abre, se lee, se sigue una relación y se vuelve a la tabla', async ({ page }) => {
    await abrirPractica(page);
    const boton = tocable(page).locator('tbody .ed-toca').first();
    await boton.focus();
    await page.keyboard.press('Enter');
    await expect(papel(page).locator('.ed-papel-titulo')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(papel(page).locator('.ed-papel-enlace').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(papel(page)).toHaveCount(1);
    await expect(papel(page).locator('.ed-papel-titulo')).toHaveText('Lo que devuelve malloc');
    await expect(papel(page).locator('.ed-papel-titulo')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(papel(page)).toHaveCount(0);
    await expect(boton).toBeFocused();
  });

  test('las flechas pasan a la celda de al lado, y si hay un papel abierto se abre el de esa', async ({
    page,
  }) => {
    await abrirPractica(page);
    const botones = tocable(page).locator('tbody .ed-toca');
    const titulo = papel(page).locator('.ed-papel-titulo');
    await botones.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(botones.nth(1)).toBeFocused();
    await expect(papel(page)).toHaveCount(0);
    // En el borde de la tabla no hay adónde ir.
    await page.keyboard.press('ArrowRight');
    await expect(botones.nth(1)).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(titulo).toHaveText('Una variable de un bloque: Cuándo acaba');
    await page.keyboard.press('ArrowDown');
    await expect(titulo).toHaveText('Lo que devuelve malloc: Cuándo acaba');
    await expect(titulo).toBeFocused();
    await expect(papel(page)).toHaveCount(1);
    await page.keyboard.press('ArrowLeft');
    await expect(titulo).toHaveText('Lo que devuelve malloc');
    await page.keyboard.press('Escape');
    await expect(botones.nth(2)).toBeFocused();
  });

  test('el papel no tapa las filas que se encienden con él, si cabe en otro lado', async ({ page }) => {
    await abrirPractica(page);
    const fila = tocable(page).locator('tbody tr').first();
    await fila.scrollIntoViewIfNeeded();
    await fila.locator('th').click();
    await page.waitForFunction(() => document.getAnimations().length === 0);
    const caja = await papel(page).boundingBox();
    if (caja === null) throw new Error('El papel no se ve');
    for (const vecina of await tocable(page).locator('[data-vecina]').all()) {
      const suya = await vecina.boundingBox();
      if (suya === null) throw new Error('No se ve lo que se ha encendido');
      expect(caja.y >= suya.y + suya.height || caja.y + caja.height <= suya.y).toBe(true);
    }
  });

  test('una celda con su papel se enciende sola, y se encienden las que se relacionan con ella', async ({
    page,
  }) => {
    await abrirPractica(page);
    const [primera, segunda] = [
      tocable(page).locator('tbody tr').first(),
      tocable(page).locator('tbody tr').nth(1),
    ];
    await segunda.locator('td').click();
    await expect(papel(page).locator('.ed-papel-titulo')).toHaveText('Lo que devuelve malloc: Cuándo acaba');
    await expect(segunda.locator('td')).toHaveAttribute('data-tocada', '');
    await expect(segunda).not.toHaveAttribute('data-tocada');
    await expect(primera).toHaveAttribute('data-vecina', '');
  });

  test('la primera columna, que no se mueve, no tapa la celda que se abre', async ({ page }) => {
    await abrirPractica(page, 320);
    const tabla = tocable(page);
    const marco = tabla.locator('.ed-comparativa-marco');
    const [fija, celda] = [tabla.locator('tbody th').first(), tabla.locator('tbody td').first()];
    await celda.evaluate((suya) => (suya.style.minWidth = '40rem'));
    const tapado = async () => {
      const [una, otra] = [await fija.boundingBox(), await celda.boundingBox()];
      if (una === null || otra === null) throw new Error('No se ven las celdas');
      return una.x + una.width - otra.x;
    };
    for (const abrir of ['click', 'focus'] as const) {
      await marco.evaluate((suyo) => (suyo.scrollLeft = 90));
      expect(await tapado(), abrir).toBeGreaterThan(80);
      await celda.locator('.ed-toca').evaluate((boton, como) => {
        if (boton instanceof HTMLElement) boton[como]();
      }, abrir);
      expect(await tapado(), abrir).toBeLessThanOrEqual(1);
      await page.keyboard.press('Escape');
    }
  });

  test('impresa, los papeles salen debajo de la tabla y en orden', async ({ page }) => {
    await abrirPractica(page);
    await page.emulateMedia({ media: 'print' });
    const marco = await tocable(page).locator('.ed-comparativa-marco').boundingBox();
    let suelo = (marco?.y ?? 0) + (marco?.height ?? 0);
    for (const suyo of await tocable(page).locator('.ed-papel').all()) {
      await expect(suyo).toBeVisible();
      const caja = await suyo.boundingBox();
      expect(caja?.y).toBeGreaterThanOrEqual(suelo);
      suelo = (caja?.y ?? 0) + (caja?.height ?? 0);
    }
  });

  test('sin JavaScript también se abre, y con él abierto no hay fallos de accesibilidad', async ({
    page,
    browser,
  }) => {
    for (const tema of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: tema });
      for (const ancho of [320, 1024]) {
        await abrirPractica(page, ancho);
        await tocable(page).locator('tbody .ed-toca').first().click();
        await page.waitForFunction(() => document.getAnimations().length === 0);
        const { violations } = await new AxeBuilder({ page })
          .disableRules(['html-has-lang', 'page-has-heading-one'])
          .analyze();
        expect(violations, `${tema}, ${ancho}`).toEqual([]);
      }
    }
    const quieto = await browser.newContext({ javaScriptEnabled: false });
    const sola = await quieto.newPage();
    await sola.setContent(practica);
    await tocable(sola).locator('tbody .ed-toca').first().click();
    await expect(tocable(sola).locator('.ed-papel').first()).toBeVisible();
    await quieto.close();
  });
});

test('las predicciones y las tablas, sin fallos de accesibilidad antes y después de usarlas', async ({
  page,
}) => {
  const revisar = async () =>
    (await new AxeBuilder({ page }).disableRules(['html-has-lang', 'page-has-heading-one']).analyze())
      .violations;
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    for (const ancho of [320, 1024]) {
      await abrirPractica(page, ancho);
      expect(await revisar(), `${tema}, ${ancho}, en reposo`).toEqual([]);
      for (const prediccion of await page.locator('ed-predice').all())
        await prediccion.locator('button.ed-apuesta-opcion').first().click();
      await page
        .locator('ed-comparativa')
        .nth(1)
        .getByRole('button', { name: 'Solo las diferencias' })
        .click();
      await page.locator('ed-comparativa').first().getByRole('button', { name: 'Lenguaje' }).click();
      expect(await revisar(), `${tema}, ${ancho}, usadas`).toEqual([]);
    }
  }
});
