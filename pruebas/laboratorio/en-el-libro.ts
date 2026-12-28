/** Las láminas de una mesa puestas en un libro abierto, y si caben enteras en sus páginas. */
import type { Page } from '@playwright/test';
import type { SSRLoadedRendererValue } from 'astro';
import { experimental_AstroContainer } from 'astro/container';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import type { createViteServer } from 'vitest/node';
import type { IdMotor } from '../../src/domain/compartido/identificadores.ts';

/** Una ventana del lector. La letra, en tanto por ciento de la de siempre. */
export interface Ventana {
  readonly ancho: number;
  readonly alto: number;
  readonly letra: number;
}

interface Encargo {
  readonly props?: Record<string, unknown>;
  readonly slots?: Record<string, string>;
  readonly locals?: object;
}
/** Dibuja un componente `.astro` por su ruta. */
type Dibujante = (ruta: string, encargo: Encargo) => Promise<string>;

const esComponente = (valor: unknown): valor is AstroComponentFactory => typeof valor === 'function';
const esRenderizador = (valor: unknown): valor is SSRLoadedRendererValue =>
  typeof valor === 'object' && valor !== null && 'renderToStaticMarkup' in valor;

/** Dibuja componentes con el servidor que ya está abierto. Las piezas `.tsx`, con React. */
export async function abrirDibujante(vite: Awaited<ReturnType<typeof createViteServer>>): Promise<Dibujante> {
  const contenedor = await experimental_AstroContainer.create();
  const { default: react } = await vite.ssrLoadModule('@astrojs/react/server.js');
  if (!esRenderizador(react)) throw new Error('No se ha podido cargar el dibujante de React.');
  contenedor.addServerRenderer({ name: '@astrojs/react', renderer: react });
  return async (ruta, { props = {}, slots = {}, locals = {} }) => {
    const { default: componente } = await vite.ssrLoadModule(ruta);
    if (!esComponente(componente)) throw new Error(`${ruta} no es un componente de Astro.`);
    return contenedor.renderToString(componente, { props, slots, locals });
  };
}

/**
 * Un capítulo que solo tiene las láminas de una mesa, una por escena. Lo dibujan los componentes del libro, con sus
 * estilos, y no hace falta construir el sitio. No lleva código: en páginas lo compone el navegador, y cada lámina se
 * ve como al abrir el capítulo.
 */
export async function capituloDeLaminas(
  dibujar: Dibujante,
  mesa: IdMotor,
  escenas: readonly string[],
): Promise<string> {
  const locals = {};
  const laminas: string[] = [];
  for (const escena of escenas) {
    const lamina = await dibujar('/src/ui/laboratorio/Mesa.astro', { locals, props: { mesa, escena } });
    laminas.push(`<p>La escena ${escena}.</p>${lamina}`);
  }
  const libro = await dibujar('/src/ui/armazon/Libro.astro', {
    props: { volumen: 1, leido: 0.5, cabeceras: ['Volumen', 'Capítulo'] },
    slots: { default: laminas.join('') },
  });
  const documento = await dibujar('/src/ui/armazon/Documento.astro', {
    props: { titulo: mesa, volumen: { numero: 1, nombre: '' } },
    slots: { default: libro },
  });
  // Los <script> de los componentes apuntan al servidor que los ha dibujado, que aquí no está.
  return documento.replace(/<script\b[^>]*\bsrc=[^>]*>[\s\S]*?<\/script>/gu, '');
}

/** Abre el libro en una ventana, con la letra que ha elegido el lector en su navegador. */
export async function abrirElLibro(
  pagina: Page,
  direccion: string,
  { ancho, alto, letra }: Ventana,
): Promise<void> {
  const LETRA_DE_CHROME = { standard: 16, fixed: 13 };
  const cdp = await pagina.context().newCDPSession(pagina);
  await cdp.send('Page.setFontSizes', {
    fontSizes: {
      standard: (LETRA_DE_CHROME.standard * letra) / 100,
      fixed: (LETRA_DE_CHROME.fixed * letra) / 100,
    },
  });
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(direccion);
  await pagina.evaluate(() => document.fonts.ready.then(() => undefined));
}

/**
 * Láminas mal repartidas entre las páginas. El dibujo y su tira van enteros, y en la misma si la ventana no es baja. El
 * título, la pregunta y el pie son texto y pueden seguir en la siguiente. No queda ninguna página en blanco, ni papel sin
 * nada encima, y la letra del dibujo se puede leer también a media página. Se ejecuta dentro de la página.
 */
export function laminasQueNoCaben(): readonly string[] {
  const MARGEN = 1;
  /** En píxeles de pantalla, la misma que pide la auditoría. */
  const LETRA_MINIMA = 11;
  const libro = document.querySelector('.paginas');
  if (libro === null) return ['no hay ningún libro abierto'];
  const estilo = getComputedStyle(libro);
  const marco = libro.getBoundingClientRect();
  const arriba = marco.top + parseFloat(estilo.paddingBlockStart);
  const abajo = marco.bottom - parseFloat(estilo.paddingBlockEnd);
  const izquierda = marco.left + parseFloat(estilo.paddingInlineStart) - libro.scrollLeft;
  const ancho = parseFloat(estilo.columnWidth);
  const entrePaginas = ancho + parseFloat(estilo.columnGap);
  const paginaDe = ({ left, width }: DOMRect): number =>
    Math.floor((left + width / 2 - izquierda) / entrePaginas);
  const px = (medida: number): string => `${Math.round(medida)} px`;
  /** En ella el dibujo y su tira no caben juntos. Es la misma consulta con la que `banco.css` los separa. */
  const esBaja = matchMedia('(max-height: 26rem)').matches;

  /** Cómo de alta es la letra en pantalla. La de un SVG crece y encoge con él, y si se estrecha no cambia de alto. */
  const letraDe = (elemento: Element): number => {
    const matriz = elemento instanceof SVGGraphicsElement ? elemento.getScreenCTM() : null;
    const escala = matriz === null ? 1 : Math.hypot(matriz.c, matriz.d);
    return parseFloat(getComputedStyle(elemento).fontSize) * escala;
  };
  const tieneTinta = (elemento: Element): boolean =>
    elemento.matches('svg, img, canvas, input, button') ||
    [...elemento.childNodes].some(
      ({ nodeType, textContent }) => nodeType === Node.TEXT_NODE && (textContent ?? '').trim() !== '',
    );
  const seTocan = (uno: DOMRect, otro: DOMRect): boolean =>
    uno.left < otro.right && otro.left < uno.right && uno.top < otro.bottom && otro.top < uno.bottom;

  /** Lo que no cabe en un hueco sigue en otra cara, que no se ve hasta que se le da la vuelta. */
  const estaDetras = (elemento: Element, caja: DOMRect): boolean => {
    const caras = elemento.closest('.hueco__caras')?.getBoundingClientRect();
    return caras !== undefined && !seTocan(caja, caras);
  };

  /** La caja de un elemento, sin lo que le tapan los que se deslizan. */
  const loQueSeVe = (elemento: Element): DOMRect => {
    const { left, right, top, bottom } = elemento.getBoundingClientRect();
    const borde = { left, right, top: top + MARGEN, bottom: bottom - MARGEN };
    for (let padre = elemento.parentElement; padre !== null; padre = padre.parentElement) {
      if (getComputedStyle(padre).overflowY !== 'visible') {
        const suya = padre.getBoundingClientRect();
        borde.left = Math.max(borde.left, suya.left);
        borde.right = Math.min(borde.right, suya.right);
        borde.top = Math.max(borde.top, suya.top);
        borde.bottom = Math.min(borde.bottom, suya.bottom);
      }
      if (padre.matches('.banco__dibujo')) break;
    }
    const alto = Math.max(0, borde.bottom - borde.top);
    return new DOMRect(borde.left, borde.top, Math.max(0, borde.right - borde.left), alto);
  };

  return [...libro.querySelectorAll('.banco-marco')].flatMap((lamina) => {
    const defectos: string[] = [];
    const vistos = [...lamina.querySelectorAll('*')].filter((elemento) =>
      elemento.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
    );
    const tinta = vistos
      .filter(tieneTinta)
      .flatMap((elemento) =>
        [...elemento.getClientRects()].filter(
          (caja) => caja.width * caja.height > 0 && !estaDetras(elemento, caja),
        ),
      );

    for (const [que, clase] of [
      ['el dibujo', '.banco__dibujo'],
      ['la tira', '.tira'],
    ] as const) {
      for (const suyo of vistos.filter((elemento) => elemento.matches(clase))) {
        const partes = [...suyo.getClientRects()];
        const alto = partes.reduce((suma, { height }) => suma + height, 0);
        const sobra = Math.max(0, ...partes.map(({ bottom }) => bottom - abajo));
        if (alto > abajo - arriba + MARGEN)
          defectos.push(`${que} mide ${px(alto)} de alto y en la página caben ${px(abajo - arriba)}`);
        else if (partes.length > 1) defectos.push(`${que} se parte entre dos páginas`);
        else if (sobra > MARGEN) defectos.push(`${que} se sale ${px(sobra)} por debajo de la página`);
      }
    }
    // La hoja y el pie van cada uno en un renglón, y un renglón no se parte: si no cabe, se sale por debajo.
    for (const suyo of vistos.filter((uno) => uno.matches('.banco__trozo > *'))) {
      const sobra = Math.max(0, ...[...suyo.getClientRects()].map(({ bottom }) => bottom - abajo));
      if (sobra > MARGEN) defectos.push(`«${suyo.className}» se sale ${px(sobra)} por debajo de la página`);
    }
    const [suCaja] = vistos.findLast((uno) => uno.matches('.banco__dibujo'))?.getClientRects() ?? [];
    const [suTira] = vistos.find((uno) => uno.matches('.tira'))?.getClientRects() ?? [];
    const separados = suTira !== undefined && suCaja !== undefined && paginaDe(suTira) !== paginaDe(suCaja);
    if (separados && !esBaja) defectos.push('el dibujo y su tira están en páginas distintas');
    // De dos historias, cada dibujo lleva encima cuál es.
    for (const historia of vistos.filter((uno) => uno.matches('.banco__historia'))) {
      const [rotulo] = historia.querySelector('.banco__rotulo')?.getClientRects() ?? [];
      const [dibujo] = historia.querySelector('.banco__dibujo')?.getClientRects() ?? [];
      if (rotulo !== undefined && dibujo !== undefined && paginaDe(rotulo) !== paginaDe(dibujo))
        defectos.push('un dibujo y su rótulo están en páginas distintas');
    }
    // Un título y una frase no se quedan solos: el dibujo les deja sitio, salvo que la ventana sea baja.
    const cabeza = vistos.find((uno) => uno.matches('.banco[data-breve] > .banco__cabeza'));
    if (cabeza !== undefined && getComputedStyle(cabeza).breakAfter === 'avoid' && suCaja !== undefined) {
      const suyas = [...cabeza.getClientRects()].map(paginaDe);
      if (suyas.some((pagina) => pagina !== paginaDe(suCaja)))
        defectos.push('el título y el dibujo están en páginas distintas');
    }

    // Lo que se lee va encima del sitio que se le guarda. Si empieza en otra página, allí se corta.
    for (const caras of vistos.filter((uno) => uno.matches('.hueco__caras'))) {
      const [suya] = caras.getClientRects();
      const [suSitio] = caras.parentElement?.getClientRects() ?? [];
      if (suya !== undefined && suSitio !== undefined && paginaDe(suya) !== paginaDe(suSitio))
        defectos.push(`«${caras.textContent.trim().slice(0, 40)}» se lee fuera de su página`);
    }

    // Lo que se sale por debajo de un dibujo va a parar encima de la tira.
    const pisan = vistos.filter((uno) => uno.matches('.banco__dibujo *') && tieneTinta(uno));
    const pisa = pisan.find((uno) => {
      const caja = loQueSeVe(uno);
      return suTira !== undefined && caja.width * caja.height > 0 && seTocan(caja, suTira);
    });
    if (pisa !== undefined)
      defectos.push(`«${pisa.textContent.trim().slice(0, 40)}», del dibujo, pisa la tira`);

    const sobra = Math.max(
      0,
      ...tinta.map((caja) => caja.right - (izquierda + paginaDe(caja) * entrePaginas + ancho)),
    );
    if (sobra > MARGEN && lamina.querySelector('.banco__desliza') === null)
      defectos.push(`algo se sale ${px(sobra)} por la derecha`);

    for (const papel of vistos.filter((uno) => uno.matches('.banco__hoja, .banco__historia'))) {
      if (getComputedStyle(papel).boxShadow === 'none') continue;
      if ([...papel.getClientRects()].some((trozo) => !tinta.some((caja) => seTocan(caja, trozo))))
        defectos.push('hay papel en una página y lo que va encima, en otra');
    }

    for (const elemento of vistos) {
      for (const trozo of elemento.childNodes) {
        if (trozo.nodeType !== Node.TEXT_NODE) continue;
        const letras = document.createRange();
        letras.selectNodeContents(trozo);
        const renglones = [...letras.getClientRects()];
        // Bajar menos de media letra no es cambiar de renglón: es escribir encima del anterior.
        const sePisan = renglones.some((uno, lugar) => {
          const otro = renglones[lugar + 1];
          return otro !== undefined && seTocan(uno, otro) && otro.top - uno.top < uno.height / 2;
        });
        if (sePisan) defectos.push(`los renglones de «${(trozo.textContent ?? '').trim()}» se pisan`);
      }
    }

    const pequenas = vistos
      .filter((elemento) => elemento.closest('.banco__dibujo') !== null)
      .flatMap((elemento) => {
        const escrito = [...elemento.childNodes]
          .map(({ nodeType, textContent }) => (nodeType === Node.TEXT_NODE ? (textContent ?? '').trim() : ''))
          .join('');
        const mide = letraDe(elemento);
        return escrito === '' || mide >= LETRA_MINIMA - 0.05 ? [] : [{ escrito, mide }];
      });
    if (pequenas.length > 0) {
      const { escrito, mide } = pequenas.reduce((una, otra) => (otra.mide < una.mide ? otra : una));
      defectos.push(`la letra de «${escrito}» mide ${mide.toFixed(1)} px y tiene que medir ${LETRA_MINIMA}`);
    }

    const conTinta = new Set(tinta.map(paginaDe));
    const [primera, ultima] = [Math.min(...conTinta), Math.max(...conTinta)];
    for (let pagina = primera + 1; pagina < ultima; pagina += 1) {
      if (!conTinta.has(pagina)) defectos.push('deja una página en blanco');
    }
    const escena = lamina.getAttribute('data-escena') ?? '';
    return [...new Set(defectos)].map((defecto) => `escena «${escena}»: ${defecto}`);
  });
}
