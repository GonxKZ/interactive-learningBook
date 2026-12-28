/**
 * El libro entero solo se vuelve a repartir en páginas cuando algo cambia de sitio. Un simulador reescribe su dibujo en
 * cada paso sin cambiar de tamaño, y repartir un capítulo largo cuesta más de lo que dura un fotograma.
 */
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const PARRAFO =
  'Dos hilos del mismo proceso comparten la memoria. Si los dos suman uno a la misma cuenta sin ponerse de acuerdo, a veces una de las dos sumas se pierde.';
const CAPITULO = `import Mesa from '#ui/laboratorio/Mesa.astro';
// Un libro de prueba no trae ejemplos: este capítulo los pide él.
import { evidencia } from '#ui/composicion/libro.ts';
import { entregarEvidencia } from '#ui/evidencia/almacen.ts';

export const entregada = entregarEvidencia(evidencia);

${PARRAFO}

## El simulador

<Mesa mesa="ins-muestra" escena="con-y-sin" />

${PARRAFO}

## Lo que viene detrás

${Array.from({ length: 12 }, () => PARRAFO).join('\n\n')}

<Comparativa titulo="Quién guarda qué">

| Qué | Cuánto | Dónde |
|---|---|---|
| Uno | 1 | Aquí |
| Dos | 2 | Aquí |
| Tres | 3 | Aquí |
| Cuatro | 4 | ${PARRAFO} |

</Comparativa>

${PARRAFO}

<Salida ejemplo="sin-sistema-operativo/antes-de-main" paso="peticiones" />

${PARRAFO}

<Codigo ejemplo="sin-sistema-operativo/tabla-sin-const" archivo="cuadrados.c" />

${PARRAFO}

## El final

${PARRAFO}
`;

declare global {
  /** Las veces que el libro se ha repartido en páginas. */
  var repartos: number;
  /** Lo que se le ha hecho a las hojas de estilo con la página ya cargada. */
  var enLosEstilos: string[];
}

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
  const { bien, avisos } = await construir('recomponer', { 'v2/procesos.mdx': CAPITULO });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(
    fileURLToPath(new URL('../../.cache/construccion/recomponer/dist/', import.meta.url)),
  );
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ancho = 1440, alto = 900): Promise<void> {
  // Cada reparto acaba escribiendo en el libro cuántos pliegos tiene, aunque sean los mismos.
  await pagina.addInitScript(() => {
    globalThis.repartos = 0;
    new MutationObserver((cambios) => {
      globalThis.repartos += cambios.length;
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-pliegos'] });
  });
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(`${servidor.origen}/libro/procesos/`);
  await expect(pagina.locator('[data-libro][data-abierto]')).toBeAttached();
  await pagina.locator('.banco__dibujo').first().focus();
  await expect(pagina.locator('estratos-banco')).toHaveAttribute('data-viva', '');
  await calma(pagina);
}

/** Espera a que no quede nada por medir ni por pintar. */
const calma = (pagina: Page): Promise<void> =>
  pagina.evaluate(async () => {
    await document.fonts.ready;
    let antes = -1;
    for (let iguales = 0; iguales < 6; iguales += 1) {
      if (antes !== globalThis.repartos) iguales = 0;
      antes = globalThis.repartos;
      await new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));
    }
  });

/** Cuántas veces se reparte el libro mientras pasa algo, y lo que tarda en quedarse quieto. */
async function repartosDe(pagina: Page, hacer: () => Promise<unknown>): Promise<number> {
  const antes = await pagina.evaluate(() => globalThis.repartos);
  await hacer();
  await calma(pagina);
  return pagina.evaluate((los) => globalThis.repartos - los, antes);
}

/** En qué página dice el índice que cae cada apartado, y en cuál cae de verdad. */
const paginas = (pagina: Page) =>
  pagina.evaluate(() => {
    const libro = document.querySelector('[data-libro]');
    const hoja = document.querySelector('.paginas');
    if (libro === null || hoja === null) throw new Error('No hay libro');
    const ancho = hoja.clientWidth / Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    return [...hoja.querySelectorAll<HTMLElement>('[data-pagina-de]')].map((cifra) => {
      const destino = document.getElementById(cifra.dataset['paginaDe'] ?? '')?.getBoundingClientRect();
      if (destino === undefined) throw new Error('El índice lleva a algo que no está');
      const cae = Math.floor((destino.left - hoja.getBoundingClientRect().left + hoja.scrollLeft) / ancho);
      return { dice: Number(cifra.textContent), cae: cae + 2 };
    });
  });

test('ni al abrir ni al cambiar la ventana se toca una hoja de estilo', async ({ page }) => {
  // Con cualquier cambio en una, aunque no le llegue a nadie, Chrome da por nuevas las letras y lo compone todo otra vez.
  await page.addInitScript(() => {
    globalThis.enLosEstilos = [];
    const apuntar = (que: string): void => {
      globalThis.enLosEstilos.push(que);
    };
    for (const cual of ['insertRule', 'deleteRule', 'replace', 'replaceSync'] as const) {
      const suyo: unknown = Reflect.get(CSSStyleSheet.prototype, cual);
      if (typeof suyo !== 'function') throw new Error(`Chrome ya no tiene «${cual}» ahí`);
      Reflect.defineProperty(CSSStyleSheet.prototype, cual, {
        value(this: CSSStyleSheet, ...orden: unknown[]): unknown {
          apuntar(cual);
          return Reflect.apply(suyo, this, orden);
        },
      });
    }
    for (const [de, cual] of [
      [CSSStyleRule.prototype, 'style'],
      [Document.prototype, 'adoptedStyleSheets'],
    ] as const) {
      const suyo = Reflect.getOwnPropertyDescriptor(de, cual);
      if (suyo === undefined) throw new Error(`Chrome ya no tiene «${cual}» ahí`);
      Reflect.defineProperty(de, cual, {
        ...suyo,
        get(this: unknown): unknown {
          apuntar(cual);
          return suyo.get?.call(this);
        },
        set(this: unknown, valor: unknown): void {
          apuntar(cual);
          suyo.set?.call(this, valor);
        },
      });
    }
    addEventListener('load', () => {
      new MutationObserver((cambios) => {
        for (const { addedNodes } of cambios)
          for (const nodo of addedNodes)
            if (nodo instanceof Element && nodo.matches('style, link[rel="stylesheet"]'))
              apuntar(nodo.outerHTML.slice(0, 80));
      }).observe(document, { subtree: true, childList: true });
    });
  });
  await abrir(page);
  await page.setViewportSize({ width: 1200, height: 800 });
  await calma(page);
  expect(await page.evaluate(() => globalThis.enLosEstilos)).toEqual([]);
});

/** En qué página acaba el capítulo, y cuál es la primera de las dos que se ven. Se cuentan desde el 1. */
const alFinal = (pagina: Page) =>
  pagina.evaluate(() => {
    const libro = document.querySelector('[data-libro]');
    const hoja = document.querySelector('.paginas');
    if (libro === null || hoja === null) throw new Error('No hay libro');
    const ancho = hoja.clientWidth / Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const trozos = [...hoja.children].flatMap((bloque) => [...bloque.getClientRects()]);
    const ultimo = Math.max(...trozos.map(({ left }) => left)) - hoja.getBoundingClientRect().left;
    return {
      ultima: Math.floor((ultimo + hoja.scrollLeft) / ancho) + 1,
      seVe: hoja.scrollLeft / ancho + 1,
    };
  });

test('con páginas pares y con impares se llega al último pliego, y no a la penúltima página otra vez', async ({
  page,
}) => {
  await abrir(page);
  // Una página más cada vez: de las dos veces, en una son impares.
  const vistas: number[] = [];
  for (let vez = 0; vez < 2; vez += 1) {
    await page.keyboard.press('End');
    const { ultima, seVe } = await alFinal(page);
    expect(seVe, `con ${ultima} páginas`).toBeCloseTo(ultima % 2 === 0 ? ultima - 1 : ultima, 1);
    vistas.push(ultima);
    await page.evaluate(() => {
      const parrafo = document.createElement('p');
      parrafo.textContent = 'Una página más.';
      parrafo.style.breakBefore = 'column';
      document.querySelector('.paginas')?.append(parrafo);
    });
    await calma(page);
  }
  expect(vistas[1]).toBe((vistas[0] ?? 0) + 1);
});

for (const [ancho, alto] of [
  [1440, 900],
  [390, 844],
] as const) {
  test(`dar los diez pasos de un simulador no reparte el libro ni una vez (${ancho} × ${alto})`, async ({
    page,
  }) => {
    await abrir(page, ancho, alto);
    const paso = page.locator('.banco__paso').first();
    await expect(paso).toHaveText('Paso 0 de 10');
    const tira = page.getByRole('slider', { name: 'La tira del tiempo' });
    const veces = await repartosDe(page, async () => {
      for (let i = 0; i < 10; i += 1) await tira.press('ArrowRight');
      await expect(paso).toHaveText('Paso 10 de 10');
    });
    expect(veces).toBe(0);
  });

  test(`si algo crece se reparte una vez, y el índice dice las páginas nuevas (${ancho} × ${alto})`, async ({
    page,
  }) => {
    await abrir(page, ancho, alto);
    const antes = await paginas(page);
    expect(antes.map(({ dice }) => dice)).toEqual(antes.map(({ cae }) => cae));
    const veces = await repartosDe(page, () =>
      page.evaluate(() => {
        const parrafo = document.querySelector('.paginas > p');
        parrafo?.append(...Array.from({ length: 60 }, () => ' Y sigue un buen rato, hasta pasar de página.'));
      }),
    );
    expect(veces).toBe(1);
    const despues = await paginas(page);
    expect(despues.map(({ dice }) => dice)).toEqual(despues.map(({ cae }) => cae));
    expect(despues.at(-1)?.dice).toBeGreaterThan(antes.at(-1)?.dice ?? Infinity);
  });
}

test('las letras que llegan sin mover nada no reparten el libro', async ({ page }) => {
  await abrir(page);
  const veces = await repartosDe(page, () =>
    page.evaluate(async () => {
      const una = [...document.fonts].find(({ status }) => status === 'loaded');
      if (una === undefined) throw new Error('No hay ninguna letra cargada');
      document.fonts.dispatchEvent(new FontFaceSetLoadEvent('loadingdone', { fontfaces: [una] }));
      await Promise.resolve();
    }),
  );
  expect(veces).toBe(0);
});

test('si cambian los renglones se reparte, aunque nadie avise', async ({ page }) => {
  await abrir(page);
  const veces = await repartosDe(page, () =>
    page.addStyleTag({ content: '.paginas > p { letter-spacing: 0.2em }' }),
  );
  expect(veces).toBe(1);
  const ahora = await paginas(page);
  expect(ahora.map(({ dice }) => dice)).toEqual(ahora.map(({ cae }) => cae));
});

test('lo que crece poco a poco lo reparte al acabar, y lo que va y vuelve no', async ({ page }) => {
  await abrir(page);
  const mover = (altos: readonly string[]) => () =>
    page.evaluate(async (hasta) => {
      const parrafo = document.querySelector('.paginas > p');
      const viaje = parrafo?.animate({ paddingBlockEnd: [...hasta] }, { duration: 400, fill: 'forwards' });
      await viaje?.finished;
    }, altos);
  expect(await repartosDe(page, mover(['0px', '6px', '0px']))).toBe(0);
  expect(await repartosDe(page, mover(['0px', '300px']))).toBe(1);
  const ahora = await paginas(page);
  expect(ahora.map(({ dice }) => dice)).toEqual(ahora.map(({ cae }) => cae));
});

test('una cifra de página que se reescribe vuelve a llenarse', async ({ page }) => {
  await abrir(page);
  await page.evaluate(() => {
    const indice = document.querySelector('.portadilla__indice');
    if (indice === null) throw new Error('No hay índice');
    const nuevo = indice.cloneNode(true);
    if (nuevo instanceof Element)
      for (const cifra of nuevo.querySelectorAll('[data-pagina-de]')) cifra.textContent = '';
    indice.replaceWith(nuevo);
  });
  await calma(page);
  const ahora = await paginas(page);
  expect(ahora.map(({ dice }) => dice)).toEqual(ahora.map(({ cae }) => cae));
});

/** En qué pliego empieza algo, contando desde cero. */
const pliegoDe = (uno: Locator): Promise<number> =>
  uno.evaluate((suyo) => {
    const hoja = suyo.closest('.paginas');
    if (hoja === null) throw new Error('No está en el libro');
    const { left = 0 } = suyo.getClientRects()[0] ?? {};
    return Math.floor((left - hoja.getBoundingClientRect().left + hoja.scrollLeft) / hoja.clientWidth);
  });

/** Empuja un trozo de lo que cuelga del capítulo hasta que no puede estar más abajo en una página derecha. */
async function llevarAlPie(pagina: Page, figura: string, trozo: string): Promise<void> {
  await pagina.locator(figura).evaluate((toda, cual) => {
    const [hoja, suyo, delante] = [
      toda.closest('.paginas'),
      toda.querySelector(cual),
      toda.previousElementSibling,
    ];
    if (hoja === null || suyo === null || delante === null) throw new Error(`Falta ${cual}`);
    // Un bloque vacío y no un relleno: el que queda al final de una página se pierde al repartir.
    const cuna = document.createElement('div');
    delante.before(cuna);
    const donde = () => {
      const { left = 0 } = suyo.getClientRects()[0] ?? {};
      return Math.floor(
        (left - hoja.getBoundingClientRect().left + hoja.scrollLeft) / (hoja.clientWidth / 2),
      );
    };
    let hueco = 0;
    const poner = (cuanto: number) => {
      cuna.style.blockSize = `${cuanto}px`;
    };
    while (donde() % 2 === 0) poner((hueco += 40));
    const suya = donde();
    while (donde() === suya) poner((hueco += 2));
    poner(hueco - 2);
  }, trozo);
  await calma(pagina);
}

test('la tabla que se va a otra página al ordenarla se lleva la vista con ella', async ({ page }) => {
  await abrir(page);
  const cuanto = page.getByRole('button', { name: 'Cuánto' });
  await llevarAlPie(page, 'ed-comparativa', 'thead');
  await cuanto.scrollIntoViewIfNeeded();
  await calma(page);
  const antes = await pliegoDe(cuanto);

  await cuanto.click();
  await calma(page);
  expect(await pliegoDe(cuanto)).toBe(antes);

  // Del revés, la primera fila es la más alta, y con la cabecera ya no cabe.
  await cuanto.click();
  await calma(page);
  expect(await pliegoDe(cuanto)).toBe(antes + 1);
  await expect(cuanto).toBeInViewport({ ratio: 1 });
  const ahora = await paginas(page);
  expect(ahora.map(({ dice }) => dice)).toEqual(ahora.map(({ cae }) => cae));
});

test('las líneas que faltan salen a la vista, aunque el botón esté al pie de la página', async ({ page }) => {
  const boton = page.locator('.salida-resto > summary');
  await abrir(page);
  await llevarAlPie(page, 'figure.salida', '.salida-resto > summary');
  // Encima del botón hay siempre las mismas líneas. Para que quede al pie, la página mide lo justo para ellas y para él.
  const sobra = await boton.evaluate((suyo) => {
    const hoja = suyo.closest('.paginas');
    if (hoja === null) throw new Error('No está en el libro');
    const { paddingBlockEnd } = getComputedStyle(hoja);
    return (
      hoja.getBoundingClientRect().bottom - parseFloat(paddingBlockEnd) - suyo.getBoundingClientRect().bottom
    );
  });
  await abrir(page, 1440, 900 - Math.max(0, Math.floor(sobra) - 12));
  await llevarAlPie(page, 'figure.salida', '.salida-resto > summary');
  await boton.scrollIntoViewIfNeeded();
  await calma(page);
  const antes = await pliegoDe(boton);

  await boton.click();
  await calma(page);
  expect(await pliegoDe(boton)).toBe(antes + 1);
  await expect(boton).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.salida-resto .sl').first()).toBeInViewport({ ratio: 1 });
});

test('un programa de siete líneas no deja la última sola en otra página, caiga donde caiga', async ({
  page,
}) => {
  await abrir(page);
  // Solo se partía si la última línea se quedaba fuera por unos píxeles: se prueban todas las alturas de una página.
  const { lineas, partidas } = await page.locator('figure.codigo').evaluate((figura) => {
    const hoja = figura.closest<HTMLElement>('.paginas');
    if (hoja === null || figura.previousElementSibling === null) throw new Error('No está en el libro');
    const suyas = [...figura.querySelectorAll('.linea')];
    const paginaDe = (linea: Element): number =>
      Math.floor(
        ((linea.getClientRects()[0]?.left ?? 0) - hoja.getBoundingClientRect().left + hoja.scrollLeft) /
          (hoja.clientWidth / 2),
      );
    const cuna = document.createElement('div');
    figura.previousElementSibling.before(cuna);
    const alturas = Array.from({ length: Math.ceil(hoja.clientHeight / 2) }, (_, i) => 2 * i);
    const malas = alturas.filter((altura) => {
      cuna.style.blockSize = `${altura}px`;
      return new Set(suyas.map(paginaDe)).size > 1;
    });
    cuna.remove();
    return { lineas: suyas.length, partidas: malas };
  });
  expect(lineas).toBe(7);
  expect(partidas).toEqual([]);
});
