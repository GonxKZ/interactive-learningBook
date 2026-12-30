/**
 * La hoja que vuela en capítulos de verdad, con todo tocado: opciones elegidas, solapas abiertas, cosas escritas y listados
 * corridos hacia un lado. Cada copia se compara con su página por sus líneas y por sus píxeles, hacia delante y hacia atrás.
 * De usar y tirar.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir, SIN_BIBLIOTECA } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const RUTAS = [
  'v2/ambito-y-vida',
  'v1/enteros',
  'v7/bucle-del-juego',
  'v2/memoria-virtual',
  'v4/funciones',
  'v1/cache',
];
const VENTANAS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 390, height: 844 },
];

let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(900_000);
  const capitulos = Object.fromEntries(
    await Promise.all(
      RUTAS.map(async (ruta) => [
        `${ruta}.mdx`,
        await readFile(new URL(`contenido/${ruta}.mdx`, RAIZ), 'utf8'),
      ]),
    ),
  );
  const { bien, avisos } = await construir('de-verdad', capitulos, {
    ...SIN_BIBLIOTECA,
    ESTRATOS_BORRADOR: '1',
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/de-verdad/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Copia {
  readonly cual: number;
  readonly clase: string;
  readonly clip: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
}
interface Mirada {
  readonly copias: readonly Copia[];
  readonly distintas: readonly string[];
  readonly animadas: readonly string[];
}
declare global {
  interface Window {
    reloj: (escala: number) => void;
    tocarTodo: () => Promise<Record<string, number>>;
    comoEsta: () => readonly string[];
    levantarYMirar: (tecla: string) => Promise<Mirada>;
    ensenar: (cual: number) => Promise<void>;
    dejarCaer: () => Promise<void>;
    aqui: () => {
      readonly pagina: number;
      readonly hojas: number;
      readonly pliegos: number;
      readonly clips: readonly Copia[];
    };
    comparar: (
      a: string,
      b: string,
    ) => Promise<{ readonly cuantos: number; readonly caja: readonly number[] }>;
  }
}

/** El reloj del libro, para pararlo con la hoja en el aire y para que caiga deprisa. */
function conReloj(): void {
  const real = performance.now.bind(performance);
  let escala = 1;
  let desde = real();
  let base = desde;
  const ahora = (): number => base + (real() - desde) * escala;
  performance.now = ahora;
  const pintar = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    pintar(() => {
      f(ahora());
    });
  window.reloj = (otra) => {
    base = ahora();
    desde = real();
    escala = otra;
  };
}

function enLaPagina(): void {
  const cuadro = (): Promise<unknown> => new Promise((listo) => requestAnimationFrame(listo));
  const espera = (ms: number): Promise<unknown> => new Promise((listo) => setTimeout(listo, ms));
  const libro = document.querySelector<HTMLElement>('[data-libro]')!;
  const paginas = document.querySelector<HTMLElement>('.hojas > .paginas')!;
  const mesa = document.querySelector<HTMLElement>('.hojas')!;
  const hojas = Number(getComputedStyle(libro).getPropertyValue('--hojas'));
  const ancho = paginas.clientWidth / hojas;

  const corredizos = (): HTMLElement[] =>
    [...paginas.querySelectorAll<HTMLElement>('*')].filter((uno) => {
      if (uno.scrollWidth <= uno.clientWidth + 1 && uno.scrollHeight <= uno.clientHeight + 1) return false;
      const { overflowX, overflowY } = getComputedStyle(uno);
      return /auto|scroll/u.test(`${overflowX} ${overflowY}`);
    });
  const quieta = async (): Promise<void> => {
    let [antes, veces] = [-1, 0];
    while (veces < 12) {
      veces = paginas.scrollWidth === antes ? veces + 1 : 0;
      antes = paginas.scrollWidth;
      await cuadro();
    }
  };

  window.tocarTodo = async () => {
    const cuenta: Record<string, number> = {};
    const suma = (que: string): void => {
      cuenta[que] = (cuenta[que] ?? 0) + 1;
    };
    const recorrer = async (): Promise<void> => {
      for (let x = 0; x < paginas.scrollWidth - 5; x += paginas.clientWidth) {
        paginas.scrollTo({ left: x, behavior: 'instant' });
        await espera(70);
      }
      paginas.scrollTo({ left: 0, behavior: 'instant' });
      await espera(200);
    };
    await recorrer();
    for (const uno of paginas.querySelectorAll('ed-predice, ed-mito')) {
      const opciones = uno.querySelectorAll<HTMLButtonElement>('button.ed-apuesta-opcion');
      const suya = opciones[opciones.length - 1];
      if (suya === undefined) continue;
      suya.click();
      suma('apuestas');
    }
    const grupos = new Map<string, HTMLInputElement[]>();
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="radio"]'))
      grupos.set(uno.name, [...(grupos.get(uno.name) ?? []), uno]);
    for (const suyos of grupos.values()) {
      suyos.at(-1)?.click();
      suma('grupos de opciones');
    }
    for (const uno of paginas.querySelectorAll('select')) {
      uno.selectedIndex = uno.options.length - 1;
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      uno.dispatchEvent(new Event('change', { bubbles: true }));
      suma('listas');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
      uno.click();
      suma('casillas');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
      const poner = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      poner?.call(uno, uno.max === '' ? '70' : uno.max);
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      suma('barras');
    }
    for (const uno of paginas.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      'textarea, input[type="text"], input:not([type])',
    )) {
      if (uno.readOnly || uno.disabled) continue;
      const poner = Object.getOwnPropertyDescriptor(
        uno instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        'value',
      )?.set;
      poner?.call(uno, `${uno.value}7`);
      uno.dispatchEvent(new Event('input', { bubbles: true }));
      suma('escritos');
    }
    [...paginas.querySelectorAll('details')].forEach((uno, i) => {
      if (i % 2 === 0) return;
      uno.open = true;
      suma('solapas abiertas');
    });
    await espera(800);
    await quieta();
    await recorrer();
    await quieta();
    for (const uno of corredizos()) {
      uno.scrollTo({
        left: 0.4 * (uno.scrollWidth - uno.clientWidth),
        top: 0.4 * (uno.scrollHeight - uno.clientHeight),
        behavior: 'instant',
      });
      suma('corridos');
    }
    await espera(300);
    await quieta();
    return cuenta;
  };

  window.comoEsta = () => {
    const todo: string[] = [];
    [
      ...paginas.querySelectorAll<HTMLElement>(
        'input, select, textarea, details, [aria-pressed], [data-corrido]',
      ),
    ].forEach((uno, i) => {
      const de = `${String(i)} ${uno.localName}.${uno.className}`;
      if (uno instanceof HTMLInputElement) todo.push(`${de} ${String(uno.checked)} ${uno.value}`);
      else if (uno instanceof HTMLSelectElement) todo.push(`${de} ${String(uno.selectedIndex)}`);
      else if (uno instanceof HTMLTextAreaElement) todo.push(`${de} ${uno.value}`);
      else if (uno instanceof HTMLDetailsElement) todo.push(`${de} ${String(uno.open)}`);
      else
        todo.push(
          `${de} ${uno.getAttribute('aria-pressed') ?? ''} ${String(uno.scrollLeft)} ${String(uno.scrollTop)}`,
        );
    });
    return todo;
  };

  window.aqui = () => {
    const { left, top, width, height } = mesa.getBoundingClientRect();
    const pagina = Math.round(paginas.scrollLeft / ancho) + 1;
    return {
      pagina,
      hojas,
      pliegos: Number(libro.dataset['pliegos']),
      clips: Array.from({ length: hojas }, (_, i) => ({
        cual: pagina + i,
        clase: 'posada',
        clip: { x: left + (i * width) / hojas, y: top, width: width / hojas, height },
      })),
    };
  };

  type Linea = readonly [texto: string, x: number, y: number, donde: string];
  const lineasDe = (raiz: Element, x: number, y: number): Linea[] => {
    const lineas: Linea[] = [];
    const recortes = new Map<Element, readonly DOMRect[] | null>();
    const recorteDe = (de: Element | null): readonly DOMRect[] | null => {
      if (de === null || de === raiz) return null;
      const suyo = recortes.get(de);
      if (suyo !== undefined) return suyo;
      const { overflowX, overflowY } = getComputedStyle(de);
      const recorta = overflowX !== 'visible' || overflowY !== 'visible';
      const sale = recorta ? [...de.getClientRects()] : recorteDe(de.parentElement);
      recortes.set(de, sale);
      return sale;
    };
    const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    const tramo = document.createRange();
    while (textos.nextNode() !== null) {
      const nodo = textos.currentNode;
      const padre = nodo.parentElement;
      const texto = nodo.textContent?.trim().replace(/\s+/gu, ' ') ?? '';
      if (texto === '' || padre === null || padre.closest('.katex-mathml, style, script') !== null) continue;
      if (!padre.checkVisibility({ visibilityProperty: true })) continue;
      const recorte = recorteDe(padre);
      tramo.selectNodeContents(nodo);
      for (const { left, top, width, height } of tramo.getClientRects()) {
        if (width <= 1 || height <= 1) continue;
        const [cx, cy] = [left + width / 2, top + height / 2];
        if (
          recorte !== null &&
          !recorte.some((r) => cx > r.left && cx < r.right && cy > r.top && cy < r.bottom)
        )
          continue;
        const caja = padre.closest(
          '[data-caja], .banco, .ed-ejercicio, .tabla, .codigo, .salida, .ed-solapa',
        );
        lineas.push([
          texto.slice(0, 30),
          left - x,
          top - y,
          caja?.className.toString().split(' ')[0] ?? padre.localName,
        ]);
      }
    }
    return lineas;
  };
  const faltan = (unas: readonly Linea[], otras: readonly Linea[]): readonly Linea[] =>
    unas.filter(
      ([texto, x, y]) =>
        !otras.some(([otro, x2, y2]) => otro === texto && Math.abs(x - x2) < 2 && Math.abs(y - y2) < 2),
    );

  const reglas = document.createElement('style');
  reglas.textContent = `
    /* La curva del lomo, la cinta y la esquina que se coge son del libro, y no de la página que se copia. */
    :is(.lomo, .cinta, .agarre) { opacity: 0 !important; transition: none !important }
    html[data-mirar] :is(.vuelo, .vuelo .hoja, .vuelo .franja) { transform: none !important; clip-path: none !important; filter: none !important; opacity: 1 !important; inset-inline-start: 0 !important }
    html[data-mirar] .vuelo { pointer-events: none }
    html[data-mirar] .vuelo .cara { opacity: 0 !important; transform: none !important; inset-inline-start: 0 !important }
    html[data-mirar] .vuelo :is(.franja__luz, .sombra-de-hoja) { opacity: 0 !important }
    html[data-mirar] .vuelo .franja:not(:has([data-mirada])) { opacity: 0 !important }
    html[data-mirar] .vuelo:has(> [data-mirada]) .hoja { opacity: 0 !important }
    html[data-mirar] .vuelo .cara[data-mirada] { opacity: 1 !important; z-index: 9 }`;
  document.head.append(reglas);
  let caras: readonly HTMLElement[] = [];

  window.levantarYMirar = async (tecla) => {
    window.reloj(0);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: tecla, bubbles: true }));
    for (let i = 0; document.querySelector('.vuelo .hoja') === null; i += 1) {
      if (i > 300) throw new Error('No se ha levantado la hoja');
      await cuadro();
    }
    const vuelo = document.querySelector<HTMLElement>('.vuelo')!;
    const animadas = document.getAnimations().flatMap((una) => {
      const efecto = una.effect;
      const de = efecto instanceof KeyframeEffect ? efecto.target : null;
      if (de?.closest('.vuelo') == null || de.closest('.cara') === null) return [];
      return [`${de.localName}.${de.className.toString()} ${una.constructor.name}`];
    });
    document.documentElement.setAttribute('data-mirar', '');
    await cuadro();
    caras = ['.cara[data-quieta]', '.franja .cara[data-cara="anverso"]', '.franja .cara[data-cara="reverso"]']
      .flatMap((cual) => vuelo.querySelector<HTMLElement>(cual) ?? [])
      .filter((una) => una.querySelector('.paginas') !== null);
    const marco = paginas.getBoundingClientRect();
    const todas = lineasDe(paginas, marco.left - paginas.scrollLeft, marco.top);
    const distintas: string[] = [];
    const copias = caras.map((una): Copia => {
      const cual = Number(una.querySelector('.adorno b')?.textContent) - 1;
      const { left, top, width, height } = una.getBoundingClientRect();
      const suyas = lineasDe(una.querySelector('.paginas')!, left, top).filter(
        ([, x]) => x >= 0 && x < ancho,
      );
      const buenas = todas
        .filter(([, x]) => Math.floor(x / ancho) === cual - 1)
        .map(([texto, x, y, donde]): Linea => [texto, x - (cual - 1) * ancho, y, donde]);
      for (const [de, lineas] of [
        ['solo en la página', faltan(buenas, suyas)],
        ['solo en la copia', faltan(suyas, buenas)],
      ] as const)
        for (const [texto, x, y, donde] of lineas.slice(0, 6))
          distintas.push(
            `pág. ${String(cual)} (${una.dataset['quieta'] ?? una.dataset['cara'] ?? ''}, ${tecla}), ${de}, en ${donde}: «${texto}» ${x.toFixed(1)}, ${y.toFixed(1)}${lineas.length > 6 ? ` y ${String(lineas.length - 6)} más` : ''}`,
          );
      return {
        cual,
        clase: una.dataset['cara'] ?? 'quieta',
        clip: { x: left, y: top, width, height },
      };
    });
    return { copias, distintas, animadas: [...new Set(animadas)] };
  };
  window.ensenar = async (cual) => {
    caras.forEach((una, i) => una.toggleAttribute('data-mirada', i === cual));
    await cuadro();
    await cuadro();
  };
  window.dejarCaer = async () => {
    document.documentElement.removeAttribute('data-mirar');
    window.reloj(14);
    while (document.querySelector('.vuelo') !== null) await cuadro();
    window.reloj(1);
    await cuadro();
  };
}

/** Qué trozos de dos fotos no se parecen, mirándolas de ocho en ocho píxeles. */
function comparar(): void {
  const leer = async (png: string): Promise<ImageData> => {
    const foto = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const lienzo = new OffscreenCanvas(foto.width, foto.height);
    const pincel = lienzo.getContext('2d')!;
    pincel.drawImage(foto, 0, 0);
    return pincel.getImageData(0, 0, foto.width, foto.height);
  };
  window.comparar = async (una, otra) => {
    const [a, b] = [await leer(una), await leer(otra)];
    const [w, h] = [Math.min(a.width, b.width), Math.min(a.height, b.height)];
    let cuantos = 0;
    const caja = [w, h, 0, 0];
    for (let y = 0; y + 8 <= h; y += 8)
      for (let x = 0; x + 8 <= w; x += 8) {
        const resta = [0, 0, 0];
        for (let v = 0; v < 8; v += 1)
          for (let u = 0; u < 8; u += 1)
            for (let c = 0; c < 3; c += 1)
              resta[c]! +=
                a.data[((y + v) * a.width + x + u) * 4 + c]! - b.data[((y + v) * b.width + x + u) * 4 + c]!;
        if (Math.max(...resta.map(Math.abs)) / 64 < 14) continue;
        cuantos += 1;
        caja[0] = Math.min(caja[0]!, x);
        caja[1] = Math.min(caja[1]!, y);
        caja[2] = Math.max(caja[2]!, x + 8);
        caja[3] = Math.max(caja[3]!, y + 8);
      }
    return { cuantos, caja };
  };
}

const foto = async (page: Page, { clip }: Copia): Promise<Buffer> => page.screenshot({ clip });

for (const ruta of RUTAS)
  for (const ventana of VENTANAS) {
    const nombre = ruta.split('/').at(-1) ?? ruta;
    test(`de verdad: ${nombre} a ${ventana.width}`, async ({ page, context }, info) => {
      test.setTimeout(1_200_000);
      await mkdir(info.outputDir, { recursive: true });
      await page.addInitScript(conReloj);
      await page.setViewportSize(ventana);
      await page.goto(`${servidor.origen}/libro/${nombre}/`);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(enLaPagina);
      // Una pestaña en blanco para comparar las fotos sin tocar el libro.
      const banco = await context.newPage();
      await banco.evaluate(comparar);
      await page.bringToFront();
      const tocado = await page.evaluate(() => window.tocarTodo());
      const antes = await page.evaluate(() => window.comoEsta());
      const { hojas, pliegos } = await page.evaluate(() => window.aqui());
      console.log(`== ${nombre} ${ventana.width}: ${pliegos} pliegos de ${hojas}, ${JSON.stringify(tocado)}`);
      const sueltas = await page.evaluate(() =>
        [...document.querySelectorAll('.hojas > .paginas > :is(link, style, script)')].map(
          ({ localName }) => localName,
        ),
      );
      console.log(`   sueltos entre los bloques: ${sueltas.join(' ')}`);

      const posadas = new Map<number, Buffer>();
      const lineas: string[] = [];
      const pixeles: string[] = [];
      const animadas = new Set<string>();
      let miradas = 0;
      const pendientes: (readonly [Copia, Buffer, string])[] = [];
      const posar = async (deVuelta: boolean): Promise<void> => {
        const { clips } = await page.evaluate(() => window.aqui());
        for (const una of clips) {
          const suya = await foto(page, una);
          const primera = posadas.get(una.cual);
          if (primera === undefined) posadas.set(una.cual, suya);
          else if (deVuelta) pendientes.push([{ ...una, clase: 'posada al volver' }, suya, '']);
        }
        // Las que esperaban a que su página se viera posada.
        for (let i = pendientes.length - 1; i >= 0; i -= 1) {
          const pendiente = pendientes[i];
          const buena = pendiente === undefined ? undefined : posadas.get(pendiente[0].cual);
          if (pendiente === undefined || buena === undefined) continue;
          pendientes.splice(i, 1);
          const [copia, imagen, tecla] = pendiente;
          const { cuantos, caja } = await banco.evaluate(([a, b]) => window.comparar(a, b), [
            buena.toString('base64'),
            imagen.toString('base64'),
          ] as const);
          miradas += 1;
          if (cuantos <= 2) continue;
          pixeles.push(
            `pág. ${copia.cual} (${copia.clase} ${tecla}): ${cuantos} trozos distintos, en ${caja.join(' ')}`,
          );
          if (pixeles.length <= 40)
            console.log(`   PÍXELES ${nombre} ${ventana.width} ${pixeles.at(-1) ?? ''}`);
          if (pixeles.length > 14) continue;
          const archivo = `${info.outputDir}/p${String(copia.cual).padStart(3, '0')}-${copia.clase.replaceAll(' ', '-')}-${tecla}`;
          await writeFile(`${archivo}-pagina.png`, buena);
          await writeFile(`${archivo}-copia.png`, imagen);
        }
      };
      const pasarla = async (tecla: 'ArrowRight' | 'ArrowLeft'): Promise<void> => {
        const {
          copias,
          distintas,
          animadas: suyas,
        } = await page.evaluate((t) => window.levantarYMirar(t), tecla);
        for (const una of distintas) {
          lineas.push(una);
          if (lineas.length <= 60) console.log(`   LÍNEA ${nombre} ${ventana.width} ${una}`);
        }
        for (const una of suyas) animadas.add(una);
        for (const [i, una] of copias.entries()) {
          await page.evaluate((cual) => window.ensenar(cual), i);
          pendientes.push([una, await foto(page, una), tecla]);
        }
        await page.evaluate(() => window.dejarCaer());
      };

      await posar(false);
      for (let i = 1; i < pliegos; i += 1) {
        await pasarla('ArrowRight');
        await posar(false);
      }
      const alFinal = await page.evaluate(() => window.comoEsta());
      for (let i = 1; i < pliegos; i += 1) {
        await pasarla('ArrowLeft');
        await posar(true);
      }
      const alVolver = await page.evaluate(() => window.comoEsta());

      // — Varias seguidas y deprisa ————————————————————————————————————————————
      const golpes: string[] = [];
      for (const [teclas, cada] of [
        ['RRRRRR', 70],
        ['LLLR', 45],
        ['RRLRRL', 16],
        ['RRRR', 160],
        ['LLLL', 420],
      ] as const) {
        const { sale, llega, espero, queda, pasando } = await page.evaluate(
          async ([suyas, ms]) => {
            const { pagina: sale, hojas: suyasHojas } = window.aqui();
            for (const una of suyas) {
              document.dispatchEvent(
                new KeyboardEvent('keydown', {
                  key: una === 'R' ? 'ArrowRight' : 'ArrowLeft',
                  bubbles: true,
                }),
              );
              await new Promise((listo) => setTimeout(listo, ms));
            }
            const desde = Date.now();
            while (document.querySelector('.vuelo') !== null && Date.now() - desde < 6000)
              await new Promise((listo) => setTimeout(listo, 30));
            const suma = [...suyas].reduce((va, una) => va + (una === 'R' ? 1 : -1), 0);
            return {
              sale,
              llega: window.aqui().pagina,
              espero: sale + suma * suyasHojas,
              queda: document.querySelectorAll('.vuelo').length,
              pasando: document.querySelector('[data-libro]')?.hasAttribute('data-pasando') ?? true,
            };
          },
          [teclas, cada] as const,
        );
        if (llega !== espero || queda !== 0 || pasando)
          golpes.push(
            `${teclas} cada ${cada} ms desde ${sale}: llega a ${llega} y tenía que ser ${espero}; ${queda} en el aire, ${pasando}`,
          );
        await posar(true);
      }

      console.log(`== ${nombre} ${ventana.width}: ${miradas} fotos miradas, ${pendientes.length} sin mirar`);
      console.log(`   ${lineas.length} líneas y ${pixeles.length} fotos distintas`);
      for (const una of animadas) console.log(`   SE ANIMA ${una}`);
      for (const una of golpes) console.log(`   GOLPES ${una}`);
      const cambia = (otro: readonly string[]): readonly string[] =>
        antes.flatMap((uno, i) => (uno === otro[i] ? [] : [`${uno} → ${otro[i] ?? 'no está'}`]));
      for (const una of cambia(alFinal).slice(0, 20)) console.log(`   CAMBIA AL IR ${una}`);
      for (const una of cambia(alVolver).slice(0, 20)) console.log(`   CAMBIA AL VOLVER ${una}`);
      expect.soft(lineas).toEqual([]);
      expect.soft(pixeles).toEqual([]);
      expect.soft(golpes).toEqual([]);
      expect.soft(cambia(alVolver)).toEqual([]);
    });
  }
