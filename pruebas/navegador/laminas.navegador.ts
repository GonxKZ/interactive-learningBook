/**
 * Todas las láminas del libro, en cada situación en la que un lector puede ponerlas: cada pieza elegida,
 * cada vista abierta y cada paso de cada recorrido, en los seis anchos y los dos temas. No mira con qué
 * están dibujadas: le pregunta al dibujo qué se ve y comprueba que nada se pisa, se corta, se queda sin
 * leer ni se tapa, y que tocar un nombre lleva a su pieza.
 *
 * Después sigue todos los recorridos en un teléfono, tocando lo que haya en el centro de cada botón.
 */
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { defectosALaVista } from '#dominio/anatomia/visto.ts';
import type { LoQueSeVe } from '#dominio/anatomia/visto.ts';
import { componerLamina } from '#ui/anatomia/componer-lamina.ts';
import { LaminaViva } from '#ui/anatomia/LaminaViva.tsx';
import { abrirConModulos } from './modulos.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const CARPETA = join(RAIZ, 'contenido/laminas');
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

async function porDefecto(ruta: string): Promise<unknown> {
  const modulo: unknown = await import(ruta);
  return typeof modulo === 'object' && modulo !== null && 'default' in modulo ? modulo.default : null;
}
const esLamina = (dato: unknown): dato is Lamina =>
  typeof dato === 'object' && dato !== null && 'piezas' in dato && 'recorridos' in dato;
const esDibujo = (dato: unknown): dato is () => ReactNode => typeof dato === 'function';

const conDibujo = readdirSync(CARPETA, { withFileTypes: true })
  .filter((entrada) => entrada.isDirectory())
  .map(({ name }) => name)
  .filter((id) => readdirSync(join(CARPETA, id)).includes('dibujo.tsx'));

interface Situacion {
  readonly nombre: string;
  readonly visto: LoQueSeVe;
  /** Nombres que se leen en la vista y no llevan a su pieza al tocarlos. */
  readonly intocables: readonly string[];
}

/** Recorre la lámina entera como lo haría un lector y anota lo que se ve en cada situación. */
function recorrerLaLamina(): Promise<readonly Situacion[]> {
  const viva = document.querySelector('anatomia-viva');
  const figura = document.querySelector<HTMLElement>('.lamina');
  if (viva === null || figura === null) return Promise.resolve([]);
  /** Un fotograma, y lo que quede pendiente detrás de él. */
  const asentarse = (): Promise<void> =>
    new Promise((listo) => {
      requestAnimationFrame(() => setTimeout(listo));
    });
  const pulsar = (selector: string): boolean => {
    const boton = figura.querySelector<HTMLButtonElement>(selector);
    if (boton === null || boton.hidden || boton.disabled) return false;
    boton.click();
    return true;
  };
  const intocablesDe = (visto: LoQueSeVe): readonly string[] => {
    const tocables = new Set(
      [...figura.querySelectorAll<HTMLElement>('.lamina__dibujo [tabindex]')].map(
        (boton) => boton.dataset['toca'] ?? boton.dataset['pieza'],
      ),
    );
    return visto.rotulos.flatMap(({ pieza, caja, texto }) => {
      const punto = { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto / 2 };
      const asoma = punto.x > 0 && punto.x < innerWidth && punto.y > 0 && punto.y < innerHeight;
      const sitio = figura.querySelector('.lamina__dibujo')?.getBoundingClientRect();
      const cortado = sitio === undefined || punto.x < sitio.left || punto.x > sitio.right;
      if (pieza === null || !tocables.has(pieza) || !asoma || cortado) return [];
      return viva.tocaria(punto) === pieza ? [] : [texto];
    });
  };
  const situaciones: Situacion[] = [];
  const anotar = async (nombre: string, conToques = false): Promise<void> => {
    await asentarse();
    const { visto } = viva;
    if (visto !== null) situaciones.push({ nombre, visto, intocables: conToques ? intocablesDe(visto) : [] });
  };
  const ids = [...figura.querySelectorAll<HTMLElement>('.ficha')].map(
    (ficha) => ficha.dataset['pieza'] ?? '',
  );
  const recorridos = [...figura.querySelectorAll<HTMLElement>('[data-mando="recorrer"]')].map(
    (boton) => boton.dataset['recorrido'] ?? '',
  );

  return (async () => {
    await anotar('al llegar', true);
    for (const id of ids) {
      figura.querySelector<HTMLElement>(`.ficha[data-pieza="${id}"] .ficha__titulo`)?.click();
      await anotar(`con «${id}» elegida`);
      if (pulsar(`.ficha[data-pieza="${id}"] [data-mando="abrir"]`)) await anotar(`dentro de «${id}»`);
      if (pulsar('[data-mando="cerrar"]')) await anotar(`en la vista de «${id}» sin ficha`, true);
    }
    for (const id of recorridos) {
      pulsar(`[data-mando="recorrer"][data-recorrido="${id}"]`);
      let paso = 1;
      do {
        await anotar(`en el paso ${String(paso)} de «${id}»`);
        paso += 1;
      } while (pulsar('[data-mando="siguiente"]'));
      pulsar('[data-mando="terminar"]');
      pulsar('[data-mando="cerrar"]');
    }
    while (pulsar('[data-mando="salir"]')) await asentarse();
    pulsar('[data-mando="cerrar"]');
    return situaciones;
  })();
}

async function abrirLamina(pagina: Page, id: string, enLienzo: boolean): Promise<Lamina> {
  const [lamina, Dibujo] = await Promise.all(
    ['lamina.ts', 'dibujo.tsx'].map((archivo) => porDefecto(join(CARPETA, id, archivo))),
  );
  if (!esLamina(lamina) || !esDibujo(Dibujo)) throw new Error(`A ${id} le falta su lámina o su dibujo`);
  const { compuesta } = componerLamina(lamina, createElement(Dibujo), [lamina]);
  const html = renderToStaticMarkup(
    createElement(LaminaViva, { compuesta, modo: 'pagina', raiz: '/', ajenas: new Map() }),
  );
  const estilos = await Promise.all(
    ['ui/estilo/letra.css', 'ui/estilo/tokens.css', 'ui/dibujo/dibujo.css', 'ui/anatomia/lamina.css'].map(
      (ruta) => readFile(join(RAIZ, 'src', ruta), 'utf8'),
    ),
  );
  const relevo = enLienzo
    ? `import { crearLienzo } from '/src/ui/anatomia/_pruebas/lienzo.ts';
       await document.querySelector('anatomia-viva').usar(crearLienzo);`
    : '';
  await abrirConModulos(
    pagina,
    `<style>${estilos.join('\n')}\n${compuesta.estampa?.estilos ?? ''}
      body { margin: 0; padding: 1rem; background: var(--papel); color: var(--tinta); }</style>
    <main><anatomia-viva data-lamina="${id}" data-modo="pagina">${html}</anatomia-viva></main>
    <script type="module">
      import '#ui/anatomia/anatomia-viva.ts';
      import '#ui/anatomia/camara-del-svg.ts';
      ${relevo}
      document.body.dataset.lista = '';
    </script>`,
  );
  await pagina.waitForSelector('body[data-lista]');
  return lamina;
}

const casos = [
  ...conDibujo.map((id) => ({ id, enLienzo: false })),
  { id: 'lam-linea-de-cache', enLienzo: true },
];

for (const { id, enLienzo } of casos) {
  for (const tema of ['light', 'dark'] as const) {
    test(`${id}${enLienzo ? ' en un lienzo' : ''} no tiene defectos (${tema})`, async ({ browser }) => {
      test.setTimeout(90_000);
      const contexto = await browser.newContext({ colorScheme: tema, reducedMotion: 'reduce' });
      const pagina = await contexto.newPage();
      const indice = indexarAnatomia(await abrirLamina(pagina, id, enLienzo));
      const defectos: string[] = [];
      for (const ancho of ANCHOS) {
        await pagina.setViewportSize({ width: ancho, height: 900 });
        const situaciones = await pagina.evaluate(recorrerLaLamina);
        expect(situaciones.length).toBeGreaterThan(indice.partes(null).length);
        for (const { nombre, visto, intocables } of situaciones) {
          const suyos = [
            ...defectosALaVista(visto, indice),
            ...intocables.map((texto) => `Tocar «${texto}» no lleva a su pieza`),
          ];
          defectos.push(...suyos.map((defecto) => `A ${String(ancho)} px, ${nombre}: ${defecto}`));
        }
        const desborda = await pagina.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        if (desborda) defectos.push(`A ${String(ancho)} px la página se desliza de lado`);
      }
      expect(defectos).toEqual([]);
      await contexto.close();
    });
  }
}

interface Seguido {
  readonly pasos: number;
  readonly defectos: readonly string[];
}

/**
 * Sigue todos los recorridos como lo haría un dedo: lo que se pulsa es lo que hay en el centro del botón, aunque sea
 * otra cosa. `quieta` es cuánto tiene que pasar sin que se mueva nada para mirar.
 */
function seguirLosRecorridos(quieta: number): Promise<Seguido> {
  const figura = document.querySelector<HTMLElement>('.lamina');
  const sitio = document.querySelector<HTMLElement>('.lamina__dibujo');
  if (figura === null || sitio === null) return Promise.resolve({ pasos: 0, defectos: ['No hay lámina'] });
  /** Lo que el visor deja alrededor de la pieza y, si no cabe, lo que se corta de más por el final. */
  const AIRE = 9;
  const defectos: string[] = [];
  let pasos = 0;
  const elegidas = (): readonly DOMRect[] =>
    [...sitio.querySelectorAll('[data-elegida]')].map((pieza) =>
      (pieza.querySelector(':scope > .forma--de-pieza') ?? pieza).getBoundingClientRect(),
    );
  const fotograma = (): Promise<number> => new Promise((listo) => requestAnimationFrame(listo));
  const asentarse = async (quieto = quieta): Promise<void> => {
    let antes = '';
    let desde = await fotograma();
    for (let ahora = desde; ahora - desde <= quieto; ahora = await fotograma()) {
      const donde = JSON.stringify([scrollY, sitio.scrollLeft, elegidas()]);
      if (donde !== antes) desde = ahora;
      antes = donde;
    }
  };
  const tocar = (boton: HTMLElement | null, cuando: string): boolean => {
    if (boton === null) {
      defectos.push(`${cuando} falta un botón`);
      return false;
    }
    const { x, y, width, height } = boton.getBoundingClientRect();
    const debajo = document.elementFromPoint(x + width / 2, y + height / 2);
    if (debajo !== null && boton.contains(debajo)) return true;
    const que =
      debajo === null
        ? 'está fuera de la ventana'
        : `lo tapa «${debajo.getAttribute('class') ?? debajo.tagName}» en ${String(Math.round(x))}, ${String(Math.round(y))}`;
    defectos.push(`${cuando} no se puede tocar «${boton.textContent.trim()}»: ${que}`);
    return false;
  };
  const panel = figura.querySelector<HTMLElement>('.lamina__paso');
  /** Que se vea de la pieza todo lo que cabe: ella va de `de` a `a`, y se ve de `desde` a `hasta`. */
  const seVe = (cuando: string, de: number, a: number, desde: number, hasta: number): void => {
    if (Math.min(a, hasta) - Math.max(de, desde) >= Math.min(a - de, hasta - desde) - AIRE) return;
    const [pieza, ventana] = [
      [de, a],
      [desde, hasta],
    ].map((par) => par.map(Math.round).join(' a '));
    defectos.push(`${cuando}, la pieza va de ${String(pieza)} y se ve de ${String(ventana)}`);
  };
  const mirarLaPieza = (cuando: string): void => {
    const cajas = elegidas();
    if (cajas.length === 0) defectos.push(`${cuando} la pieza no está dibujada`);
    const izquierda = sitio.getBoundingClientRect().left + sitio.clientLeft;
    seVe(
      `${cuando} a lo ancho`,
      Math.min(...cajas.map(({ left }) => left)),
      Math.max(...cajas.map(({ right }) => right)),
      izquierda,
      izquierda + sitio.clientWidth,
    );
    seVe(
      `${cuando} de arriba abajo`,
      Math.min(...cajas.map(({ top }) => top)),
      Math.max(...cajas.map(({ bottom }) => bottom)),
      0,
      Math.min(innerHeight, panel?.getBoundingClientRect().top ?? innerHeight),
    );
  };
  /** El texto del paso se lee desde el principio, y lo que no quepa sale al deslizar el panel. */
  const mirarElTexto = (cuando: string): void => {
    const texto = panel?.querySelector('.lamina__paso-texto');
    const fila = panel?.querySelector('.lamina__mandos-del-paso');
    if (!panel || !texto || !fila) return;
    const [arriba, renglon] = [
      panel.getBoundingClientRect().top,
      parseFloat(getComputedStyle(texto).lineHeight),
    ];
    const seLee = (): readonly [number, number] => {
      const { top, bottom } = texto.getBoundingClientRect();
      return [top - arriba, fila.getBoundingClientRect().top - bottom];
    };
    const [empieza, sobra] = seLee();
    if (empieza < 0) defectos.push(`${cuando} el texto empieza por la mitad`);
    const { height } = texto.getBoundingClientRect();
    if (height + Math.min(0, sobra) < Math.min(height, 2 * renglon) - 1)
      defectos.push(`${cuando} no se ven ni dos renglones del texto`);
    panel.scrollTop = panel.scrollHeight;
    if (seLee()[1] < -1) defectos.push(`${cuando} no se llega al final del texto`);
  };
  return (async () => {
    for (const empezar of figura.querySelectorAll<HTMLElement>('[data-mando="recorrer"]')) {
      empezar.scrollIntoView({ block: 'center', behavior: 'instant' });
      const recorrido = `«${empezar.textContent.trim()}»`;
      if (!tocar(empezar, `Antes de ${recorrido},`)) continue;
      empezar.click();
      let sitioAntes: number | null = null;
      for (let paso = 1, sigue = true; sigue; paso += 1) {
        // La cámara no se prepara hasta que se elige la primera pieza.
        await asentarse(pasos === 0 ? 800 : quieta);
        pasos += 1;
        const cuando = `En el paso ${String(paso)} de ${recorrido},`;
        mirarLaPieza(cuando);
        const botones = [...(panel?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
        for (const boton of botones) tocar(boton, cuando);
        mirarElTexto(cuando);
        // Si algo de encima cambia de alto, el dibujo salta, o el navegador mueve la página para que no se note.
        const sitioAhora = sitio.getBoundingClientRect().top + scrollY;
        if (sitioAntes !== null && Math.abs(sitioAhora - sitioAntes) > 1)
          defectos.push(
            `${cuando} el dibujo cambia de sitio en la página: ${String(sitioAhora - sitioAntes)} px`,
          );
        sitioAntes = sitioAhora;
        const siguiente = botones.find(({ dataset }) => dataset['mando'] === 'siguiente');
        sigue = siguiente !== undefined && !siguiente.disabled;
        siguiente?.click();
      }
      panel?.querySelector<HTMLElement>('[data-mando="terminar"]')?.click();
      await asentarse();
      figura.querySelector<HTMLElement>('[data-mando="cerrar"]')?.click();
      await asentarse();
    }
    return { pasos, defectos };
  })();
}

/** Los pasos que tiene una lámina entre todos sus recorridos. */
const pasosDe = ({ recorridos }: Lamina): number => recorridos.reduce((n, { pasos }) => n + pasos.length, 0);

for (const id of conDibujo) {
  test(`${id}: los recorridos se siguen en un teléfono hasta el final`, async ({ browser }) => {
    test.setTimeout(90_000);
    const contexto = await browser.newContext({ hasTouch: true, reducedMotion: 'reduce' });
    const pagina = await contexto.newPage();
    const lamina = await abrirLamina(pagina, id, false);
    const defectos: string[] = [];
    for (const { ancho, alto, letra } of [
      { ancho: 390, alto: 844, letra: 100 },
      { ancho: 320, alto: 568, letra: 100 },
      { ancho: 390, alto: 844, letra: 200 },
      { ancho: 320, alto: 568, letra: 200 },
      { ancho: 844, alto: 390, letra: 200 },
    ]) {
      await pagina.setViewportSize({ width: ancho, height: alto });
      await pagina.evaluate((tamano) => {
        document.documentElement.style.fontSize = `${String(tamano)}%`;
      }, letra);
      const seguido = await pagina.evaluate(seguirLosRecorridos, 40);
      expect(seguido.pasos).toBe(pasosDe(lamina));
      const donde = `A ${String(ancho)} × ${String(alto)}, con la letra al ${String(letra)} %`;
      defectos.push(...seguido.defectos.map((defecto) => `${donde}: ${defecto}`));
    }
    expect(defectos).toEqual([]);
    await contexto.close();
  });
}

test('con la cámara viajando y la página deslizándose, al llegar se ve la pieza de cada paso', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const contexto = await browser.newContext({
    hasTouch: true,
    reducedMotion: 'no-preference',
    viewport: { width: 390, height: 844 },
  });
  const pagina = await contexto.newPage();
  await abrirLamina(pagina, 'lam-linea-de-cache', false);
  expect((await pagina.evaluate(seguirLosRecorridos, 400)).defectos).toEqual([]);
  await contexto.close();
});

test('el dedo desliza el dibujo sin mover la página, y el texto del paso sin salirse de él', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const contexto = await browser.newContext({
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 320, height: 568 },
  });
  const pagina = await contexto.newPage();
  await abrirLamina(pagina, 'lam-linea-de-cache', false);
  await pagina.addStyleTag({ content: 'html { font-size: 200%; } main { padding-block: 100vh; }' });
  await pagina.locator('[data-mando="recorrer"]').first().tap();
  await pagina.waitForTimeout(800);
  const cdp = await contexto.newCDPSession(pagina);
  const estado = () =>
    pagina.evaluate(() => {
      const de = (selector: string): Element => {
        const uno = document.querySelector(selector);
        if (uno === null) throw new Error(`Falta ${selector}`);
        return uno;
      };
      return {
        pagina: Math.round(scrollY),
        deLado: Math.round(scrollX),
        dibujo: Math.round(de('.lamina__dibujo').scrollLeft),
        texto: Math.round(de('.lamina__paso').scrollTop),
        paso: de('.lamina__paso-numero').textContent,
      };
    });
  /**
   * Un dedo de verdad: baja en el centro de lo que se ve de `selector`, recorre esa distancia y se levanta. Van los
   * toques uno a uno porque `synthesizeScrollGesture` no mueve aquí ni una caja cualquiera.
   */
  const arrastrar = async (selector: string, enX: number, enY: number) => {
    const { x, y } = await pagina.evaluate((cual) => {
      const { left, right, top, bottom } =
        document.querySelector(cual)?.getBoundingClientRect() ?? new DOMRect();
      const panel = document.querySelector('.lamina__paso')?.getBoundingClientRect().top ?? innerHeight;
      const hasta = cual === '.lamina__dibujo' ? panel : innerHeight;
      return { x: (left + right) / 2, y: (Math.max(0, top) + Math.min(bottom, hasta)) / 2 };
    }, selector);
    const antes = await estado();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i += 1) {
      const touchPoints = [{ x: x + (enX * i) / 12, y: y + (enY * i) / 12 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints });
      await pagina.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await pagina.waitForTimeout(250);
    return { antes, despues: await estado() };
  };

  const deLado = await arrastrar('.lamina__dibujo', (await estado()).dibujo > 60 ? 100 : -100, 0);
  expect(Math.abs(deLado.despues.dibujo - deLado.antes.dibujo)).toBeGreaterThan(40);
  expect(deLado.despues).toEqual({ ...deLado.antes, dibujo: deLado.despues.dibujo });

  // Al llegar al borde del dibujo tampoco se mueve la página.
  for (let i = 0; i < 4; i += 1) await arrastrar('.lamina__dibujo', 140, 0);
  const enElBorde = await arrastrar('.lamina__dibujo', 140, 0);
  expect(enElBorde.antes.dibujo).toBe(0);
  expect(enElBorde.despues).toEqual(enElBorde.antes);

  // De arriba abajo sí: quien pasa el dedo por el dibujo para seguir leyendo no se queda atrapado en él.
  const haciaAbajo = await arrastrar('.lamina__dibujo', 0, -80);
  expect(haciaAbajo.despues.pagina - haciaAbajo.antes.pagina).toBeGreaterThan(40);
  expect(haciaAbajo.despues.dibujo).toBe(haciaAbajo.antes.dibujo);

  const elTexto = await arrastrar('.lamina__paso-texto', 0, -60);
  expect(elTexto.despues.texto - elTexto.antes.texto).toBeGreaterThan(20);
  expect(elTexto.despues).toEqual({ ...elTexto.antes, texto: elTexto.despues.texto });
  await contexto.close();
});

test('un rótulo que se ha movido encima de otro se descubre', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const indice = indexarAnatomia(await abrirLamina(page, 'lam-linea-de-cache', false));
  const vistoAhora = (): Promise<LoQueSeVe | null> =>
    page.evaluate(() => document.querySelector('anatomia-viva')?.visto ?? null);
  const antes = await vistoAhora();
  expect(antes?.rotulos.length).toBeGreaterThan(8);
  if (antes !== null) expect(defectosALaVista(antes, indice)).toEqual([]);
  await page.addStyleTag({
    content: '.dibujo .rotulo--nombre[data-para="indice"] { transform: translate(180px, 6px); }',
  });
  const despues = await vistoAhora();
  if (despues !== null) {
    const defectos = defectosALaVista(despues, indice);
    expect(defectos).toContain('«Índice» está escrito encima de la pieza «desplazamiento»');
    expect(defectos).toContain('«Índice» y «Desplazamiento» se pisan');
  }
});
