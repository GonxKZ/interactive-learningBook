/**
 * Un ejercicio en Chrome: las solapas se levantan sin mover la página, lo que se escribe y si salió se
 * recuerdan al volver, y nada se sale de su sitio.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { ALMACEN_DE_JUGUETE, marcasGuardadas } from './almacen.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let muestra = '';
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  muestra = await escaparate('/src/ui/editorial/Ejercicio.muestra.astro');
  cuerpo = muestra + ALMACEN_DE_JUGUETE;
});

async function abrir(pagina: Page, ancho = 1024): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
  await expect(pagina.locator('textarea').first()).toBeEnabled();
}

test('levantar y bajar las solapas no mueve nada de la página, y lo tapado no se lee', async ({ page }) => {
  for (const ancho of [320, 1024]) {
    await abrir(page, ancho);
    const sitios = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('ed-ejercicio *:not(.ed-hoja, .ed-hoja *, svg *)')].map((elemento) => {
          const { x, y, width, height } = elemento.getBoundingClientRect();
          return [elemento.className || elemento.tagName, x, y + scrollY, width, height].join(' ');
        }),
      );
    const antes = await sitios();
    const solapas = await page.locator('ed-ejercicio details').all();
    expect(solapas.length).toBeGreaterThan(5);
    for (const solapa of solapas) {
      const debajo = solapa.locator('.ed-tramo > :first-child').first();
      await expect(debajo).toBeHidden();
      await solapa.locator('summary').click();
      await expect(debajo).toBeVisible();
    }
    expect(await sitios(), `levantadas, a ${ancho} px`).toEqual(antes);
    for (const solapa of solapas) await solapa.locator('summary').press('Enter');
    await expect(page.locator('#ejercicio-cuenta-los-objetos').getByText('Cuatro. Una dura')).toBeHidden();
    expect(await sitios(), `otra vez bajadas, a ${ancho} px`).toEqual(antes);
  }
});

test('lo tapado no se lee ni se busca, tampoco si es texto suelto', async ({ page }) => {
  await abrir(page);
  /** Cada trozo de texto que hay bajo un papel, y si se ve. */
  const tapados = () =>
    page.locator('.ed-tramo').evaluateAll((tramos) =>
      tramos.flatMap((tramo) => {
        const paseo = document.createTreeWalker(tramo, NodeFilter.SHOW_TEXT);
        const vistos: string[] = [];
        for (let nodo = paseo.nextNode(); nodo !== null; nodo = paseo.nextNode()) {
          const dentroDe = nodo.parentElement;
          const cuenta = nodo.textContent?.trim() !== '' && dentroDe?.closest('script, style') === null;
          if (cuenta && dentroDe !== null && getComputedStyle(dentroDe).visibility === 'visible') {
            vistos.push(nodo.textContent?.trim() ?? '');
          }
        }
        return vistos;
      }),
    );
  expect(await tapados()).toEqual([]);
  await page.evaluate(() => {
    for (const una of document.querySelectorAll('details')) una.open = true;
  });
  expect(await tapados()).toContain('Falta una: la de la primera línea no es de ninguna llamada.');
});

test('con movimiento reducido todas las hojas de una solapa se quitan a la vez', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page);
  const esperas = await page.evaluate(() => {
    for (const una of document.querySelectorAll('details')) una.open = true;
    return [...document.querySelectorAll('.ed-hoja, .ed-pliegue')].map(
      (papel) => getComputedStyle(papel).transitionDelay,
    );
  });
  expect(new Set(esperas)).toEqual(new Set(['0s']));
  for (const hoja of await page.locator('.ed-hoja').all()) await expect(hoja).toBeHidden();
});

test('una solapa se levanta tocando el papel, y no solo la lengüeta', async ({ page }) => {
  await abrir(page);
  const solucion = page.locator('#ejercicio-cuenta-los-objetos [data-solucion]');
  await solucion.scrollIntoViewIfNeeded();
  const caja = await solucion.boundingBox();
  if (caja === null) throw new Error('La solapa no está en la página');
  await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height - 20);
  await expect(solucion).toHaveAttribute('open');
  // Levantada, lo de debajo responde: tocarlo no la vuelve a bajar.
  await solucion.getByText('Cuatro. Una dura').click();
  await expect(solucion).toHaveAttribute('open');
});

test('el papel se recoge del todo y no deja nada delante del texto', async ({ page }) => {
  await abrir(page);
  const solucion = page.locator('#ejercicio-cuenta-los-objetos [data-solucion]');
  await solucion.locator('summary').click();
  const enMarcha = () =>
    solucion.evaluate(
      (uno) => uno.getAnimations({ subtree: true }).filter((una) => una.playState !== 'finished').length,
    );
  expect(await enMarcha()).toBeGreaterThan(0);
  await expect.poll(enMarcha).toBe(0);
  for (const hoja of await solucion.locator('.ed-hoja').all()) await expect(hoja).toBeHidden();
});

test('la respuesta y si salió se recuerdan al volver a la página, y se pueden borrar', async ({ page }) => {
  await abrir(page);
  const ejercicio = page.locator('#ejercicio-cuenta-los-objetos');
  const respuesta = ejercicio.getByRole('textbox', { name: 'Tu respuesta' });
  await respuesta.fill('Cuatro');
  await ejercicio.getByText('La solución').click();
  await ejercicio.getByRole('button', { name: 'Todavía no' }).click();
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Para repetir');

  await abrir(page);
  await expect(respuesta).toHaveValue('Cuatro');
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Para repetir');
  // La solución sigue cerrada: volver a un ejercicio no lo destripa.
  await expect(ejercicio.locator('[data-solucion]')).not.toHaveAttribute('open');
  await expect(page.locator('#ejercicio-tres-casillas [data-estado]')).toBeEmpty();

  await ejercicio.getByText('La solución').click();
  await ejercicio.getByRole('button', { name: 'Sí' }).click();
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Te salió');
  await ejercicio.getByRole('button', { name: 'Sí' }).click();
  await expect(ejercicio.locator('[data-estado]')).toBeEmpty();
  await respuesta.fill('');
  await respuesta.blur();
  await expect.poll(() => marcasGuardadas(page)).toBe('[]');
});

test('lo último que se escribe no se pierde aunque se recargue o se cambie de página enseguida', async ({
  page,
}) => {
  // Con el almacén de verdad: IndexedDB tarda, y es ahí donde se perdía.
  const conAlmacen = `${muestra}<script type="module">
    import { almacenDeProgreso } from '#infra/navegador/progreso.ts';
    import { conectarProgreso } from '#ui/armazon/progreso.ts';
    conectarProgreso(almacenDeProgreso);
  </script>`;
  const caja = page.locator('#ejercicio-dos-contadores textarea');
  await abrirConModulos(page, conAlmacen);
  await caja.fill('');
  await caja.pressSequentially('escribo sin parar');
  await page.reload();
  await expect(caja).toHaveValue('escribo sin parar');
  await caja.press('End');
  await caja.pressSequentially(' y me voy');
  await page.goto('about:blank');
  await page.goBack();
  await expect(caja).toHaveValue('escribo sin parar y me voy');
});

test('lo escrito se guarda sin salir de la caja', async ({ page }) => {
  await abrir(page);
  await page.locator('#ejercicio-dos-contadores textarea').pressSequentially('int n;');
  await expect.poll(() => marcasGuardadas(page)).toContain('"texto":"int n;"');
});

/** Cuánto se puede arrastrar de lado la página, y cuánto mide, con la animación parada en cada momento. */
const medirMientras = (pagina: Page, momentos: readonly number[]) =>
  pagina.evaluate((cuando) => {
    const medir = () => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return { sobra: scrollWidth - innerWidth, alto: scrollHeight };
    };
    const animaciones = document.getAnimations();
    for (const una of animaciones) una.pause();
    const medidas = cuando.map((momento) => {
      for (const una of animaciones) una.currentTime = momento;
      return medir();
    });
    for (const una of animaciones) una.finish();
    return [...medidas, medir()];
  }, momentos);

test('cabe en todos los anchos: cerrado, a medio levantar y levantado del todo', async ({ page }) => {
  for (const ancho of [320, 390, 600, 768, 1024, 1440, 1920]) {
    await abrir(page, ancho);
    const [cerrado] = await medirMientras(page, []);
    expect(cerrado?.sobra, `cerrado, a ${ancho} px`).toBeLessThanOrEqual(0);
    const alturas = await page
      .locator('#ejercicio-cuenta-los-objetos .ed-veredicto button')
      .evaluateAll((botones) => botones.map((boton) => boton.getBoundingClientRect().top));
    expect(new Set(alturas).size, `«Sí» y «Todavía no» van en la misma fila a ${ancho} px`).toBe(1);
    for (const abierto of [true, false]) {
      await page.evaluate((abrirlas) => {
        for (const una of document.querySelectorAll('details')) una.open = abrirlas;
      }, abierto);
      const medidas = await medirMientras(page, [40, 90, 150, 220, 300, 400, 550]);
      expect(medidas, `${abierto ? 'al levantarlas' : 'al bajarlas'}, a ${ancho} px`).toEqual(
        medidas.map(() => cerrado),
      );
    }
  }
});

test('con la letra al 200 % en un teléfono, las pistas no parten las palabras', async ({ page }) => {
  for (const ancho of [320, 390]) {
    await abrir(page, ancho);
    await page.addStyleTag({ content: 'html { font-size: 200% }' });
    const partidas = await page.evaluate(() => {
      const malas: string[] = [];
      const trozo = document.createRange();
      for (const pista of document.querySelectorAll('.ed-pista .ed-tramo p')) {
        const textos = document.createTreeWalker(pista, NodeFilter.SHOW_TEXT);
        while (textos.nextNode() !== null) {
          const nodo = textos.currentNode;
          if (nodo.parentElement?.closest('code') !== null) continue;
          for (const palabra of nodo.textContent?.matchAll(/[\p{L}]+/gu) ?? []) {
            trozo.setStart(nodo, palabra.index);
            trozo.setEnd(nodo, palabra.index + palabra[0].length);
            if (trozo.getClientRects().length > 1) malas.push(palabra[0]);
          }
        }
      }
      return malas;
    });
    expect(partidas, `a ${String(ancho)} px`).toEqual([]);
  }
});

test('compuesto en páginas, ningún renglón, lengüeta u hoja de papel se parte entre dos', async ({
  page,
}) => {
  await abrir(page, 1440);
  for (const alto of [560, 600, 640, 680, 720]) {
    const partidos = await page.evaluate((altura) => {
      const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
      if (hoja === null) return ['no está la muestra'];
      hoja.style.cssText = `position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: ${altura}px; columns: 3 420px; column-gap: 60px; column-fill: auto;`;
      return [
        ...hoja.querySelectorAll('.ed-respuesta, .ed-solapa > summary, .ed-tramo, .ed-ejercicio-cabecera'),
      ]
        .filter((pieza) => pieza.getClientRects().length > 1)
        .map((pieza) => pieza.className || pieza.textContent.trim());
    }, alto);
    expect(partidos, `con páginas de ${alto} px`).toEqual([]);
  }
});

test('un listado más alto que la página sigue en la siguiente, y nada del código se desplaza', async ({
  page,
}) => {
  await abrir(page, 1440);
  const { escritas, fuera, conBarra } = await page.evaluate(() => {
    const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
    const codigo = hoja?.querySelector('.ed-solucion pre > code');
    if (hoja === null || codigo === null || codigo === undefined) throw new Error('No está la muestra');
    codigo.textContent = Array.from(
      { length: 50 },
      (_, i) => `printf("línea ${i}, con un texto que no cabe a lo ancho", ${i});`,
    ).join('\n');
    for (const una of hoja.querySelectorAll('details')) una.open = true;
    hoja.style.cssText =
      'position: absolute; inset: 0 auto auto 0; max-width: none; width: 1380px; height: 600px; columns: 3 420px; column-gap: 60px; column-fill: auto;';
    const tramo = document.createRange();
    tramo.selectNodeContents(codigo);
    const lineas = [...tramo.getClientRects()];
    const { bottom } = hoja.getBoundingClientRect();
    return {
      escritas: lineas.length,
      fuera: lineas.filter((linea) => linea.bottom > bottom + 1).length,
      conBarra: [...hoja.querySelectorAll('pre')].filter((uno) => uno.scrollWidth > uno.clientWidth + 1)
        .length,
    };
  });
  expect(escritas).toBeGreaterThanOrEqual(50);
  expect({ fuera, conBarra }).toEqual({ fuera: 0, conBarra: 0 });
});

test('el papel que sigue en la página siguiente lleva su trama hasta el borde', async ({ page }) => {
  await abrir(page, 1440);
  const hojas = await page.evaluate(() => {
    document.documentElement.dataset['volumen'] = '2';
    const muestra = document.querySelector<HTMLElement>('.muestra-editorial');
    const codigo = muestra?.querySelector('.ed-solucion pre > code');
    if (muestra === null || codigo === null || codigo === undefined) throw new Error('No está la muestra');
    codigo.textContent = Array.from({ length: 60 }, (_, i) => `linea(${i});`).join('\n');
    muestra.style.cssText =
      'position: absolute; inset: 0 auto auto 0; max-width: none; width: 1380px; height: 600px; columns: 3 420px; column-gap: 60px; column-fill: auto;';
    const papel = codigo.closest('.ed-tramo')?.querySelector('.ed-hoja');
    return [...(papel?.getClientRects() ?? [])].map(({ x, y, width, height }) => ({ x, y, width, height }));
  });
  expect(hojas.length, 'el papel va en más de una página').toBeGreaterThan(1);
  for (const clip of hojas.filter(({ x, height }) => x + 300 < 1440 && height > 40)) {
    const foto = (await page.screenshot({ clip })).toString('base64');
    /** Franjas de 16 px, dos pasos de la trama, en las que todos los píxeles son iguales. */
    const lisas = await page.evaluate(async (png) => {
      const imagen = new Image();
      imagen.src = `data:image/png;base64,${png}`;
      await imagen.decode();
      const lienzo = new OffscreenCanvas(imagen.width, imagen.height);
      const pincel = lienzo.getContext('2d');
      if (pincel === null) throw new Error('Sin lienzo');
      pincel.drawImage(imagen, 0, 0);
      return Array.from({ length: Math.floor(imagen.height / 16) }, (_, i) => i * 16).filter((y) => {
        const { data } = pincel.getImageData(100, y, 60, 16);
        return data.every((valor, i) => Math.abs(valor - (data[i % 4] ?? 0)) < 2);
      });
    }, foto);
    expect(lisas, `en la página que empieza en ${String(clip.x)}`).toEqual([]);
  }
});

test('sin fallos de accesibilidad, cerrado y abierto, en los dos temas', async ({ page }) => {
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, 390);
    for (const abierto of [false, true]) {
      await page.evaluate((abrirlos) => {
        for (const uno of document.querySelectorAll('details')) uno.open = abrirlos;
      }, abierto);
      const { violations } = await new AxeBuilder({ page })
        .disableRules(['html-has-lang', 'page-has-heading-one'])
        .analyze();
      expect(violations).toEqual([]);
    }
  }
});

test('sin JavaScript se leen el enunciado, las pistas y la solución, y no se ofrece guardar nada', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  const ejercicio = pagina.locator('#ejercicio-cuenta-los-objetos');
  await expect(ejercicio.locator('textarea')).toBeHidden();
  await ejercicio.getByText('La solución').click();
  await expect(ejercicio.getByText('En el momento más hondo')).toBeVisible();
  await expect(ejercicio.getByText('¿Te había salido?')).toBeHidden();
  await contexto.close();
});

test('al imprimir solo sale lo que el lector tiene abierto, y nada que pulsar', async ({ page }) => {
  await abrir(page, 768);
  const ejercicio = page.locator('#ejercicio-cuenta-los-objetos');
  const [pista, solucion] = [ejercicio.getByText('Cuenta primero'), ejercicio.getByText('En el momento más')];
  await page.emulateMedia({ media: 'print' });
  await expect(ejercicio.getByText('¿Cuántos viven a la vez')).toBeVisible();
  await expect(pista).toBeHidden();
  await expect(solucion).toBeHidden();
  await expect(ejercicio.getByText('La solución')).toBeHidden();
  // Los renglones sí: en papel se escribe de verdad.
  await expect(ejercicio.locator('textarea')).toBeVisible();

  await page.emulateMedia({ media: 'screen' });
  await ejercicio.getByText('La solución').click();
  await page.emulateMedia({ media: 'print' });
  await expect(solucion).toBeVisible();
  await expect(pista).toBeHidden();
  await expect(ejercicio.getByRole('button', { name: 'Todavía no' })).toBeHidden();
});
