/** Lo que se mide en una hoja de momentos abierta en Chrome. */
import { fotografiar } from '#herramientas/auditoria/navegador/foto.ts';
import type { BrowserContext, Page } from '@playwright/test';
import type { MomentoColocado } from '#ui/laboratorio/revision/trozos.ts';
import type { Reparto } from './hojas.ts';

/** Lo que se ha encontrado en una página, y en cuántos dibujos se ha mirado. Si no se dice, uno sin mirar parece bueno. */
export interface Mirado {
  readonly momentos: number;
  readonly defectos: readonly string[];
}

/**
 * Qué piezas no se ven o no se pueden tocar. Se ejecuta dentro de la página con `page.evaluate`, así que no
 * puede usar nada de fuera de su cuerpo.
 */
export function piezasQueNoSeVen(): Mirado {
  /** Puntos por lado que se miran en cada pieza: en alguno tiene que responder ella o algo suyo. */
  const PUNTOS = 7;
  const MARGEN = 1;
  const defectos: string[] = [];

  /** Si algo entre la pieza y el dibujo se desplaza, lo que no cabe se alcanza desplazándolo. */
  const seDesplaza = (elemento: Element, dibujo: Element): boolean => {
    for (
      let padre = elemento.parentElement;
      padre !== null && padre !== dibujo;
      padre = padre.parentElement
    ) {
      const { overflowX, overflowY } = getComputedStyle(padre);
      if ([overflowX, overflowY].some((valor) => valor === 'auto' || valor === 'scroll')) return true;
    }
    return false;
  };

  const responde = (pieza: Element, { x, y, width, height }: DOMRect): boolean => {
    for (let fila = 0; fila < PUNTOS; fila += 1) {
      for (let columna = 0; columna < PUNTOS; columna += 1) {
        const tocado = document.elementFromPoint(
          x + (width * (columna + 0.5)) / PUNTOS,
          y + (height * (fila + 0.5)) / PUNTOS,
        );
        if (tocado !== null && pieza.contains(tocado)) return true;
      }
    }
    return false;
  };

  // Cada toque repasa la página entera. Se esconden las hojas de los demás momentos: con mil quinientos, mirarlos todos
  // llevaba más de diez minutos.
  const dibujos = [...document.querySelectorAll('[data-momento]')].filter((dibujo) =>
    dibujo.checkVisibility(),
  );
  const hojas = new Set(dibujos.map((dibujo) => dibujo.closest('section')));
  const esconder = document.createElement('style');
  esconder.textContent = '[data-otro-momento] { display: none !important; }';
  document.head.append(esconder);
  for (const hoja of hojas) hoja?.toggleAttribute('data-otro-momento', true);
  let momentos = 0;
  for (const dibujo of dibujos) {
    const suya = dibujo.closest('section');
    suya?.removeAttribute('data-otro-momento');
    const momento = dibujo.getAttribute('data-momento') ?? '';
    for (const pieza of dibujo.querySelectorAll('[data-pieza]')) {
      const id = pieza.getAttribute('data-pieza') ?? '';
      const anotar = (que: string): void => {
        defectos.push(`${momento}: «${id}» ${que}`);
      };
      if (!pieza.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
        anotar('está escondida');
        continue;
      }
      pieza.scrollIntoView({ block: 'center', behavior: 'instant' });
      const caja = pieza.getBoundingClientRect();
      if (caja.width < 1 && caja.height < 1) {
        anotar('no ocupa sitio');
        continue;
      }
      if (!responde(pieza, caja)) anotar('está tapada entera o no responde al dedo');
      const marco = dibujo.getBoundingClientRect();
      const fuera =
        caja.left < marco.left - MARGEN ||
        caja.right > marco.right + MARGEN ||
        caja.top < marco.top - MARGEN ||
        caja.bottom > marco.bottom + MARGEN;
      if (fuera && !seDesplaza(pieza, dibujo)) anotar('se sale del dibujo');
    }
    suya?.toggleAttribute('data-otro-momento', true);
    momentos += 1;
  }
  for (const hoja of hojas) hoja?.removeAttribute('data-otro-momento');
  esconder.remove();
  return { momentos, defectos };
}

/** Lo que mide por dentro una página del libro, en píxeles. */
export interface CajaDePagina {
  readonly ancho: number;
  readonly alto: number;
}

/** Pone la hoja al tamaño de una página del libro: el banco reparte su alto entre el dibujo y lo demás. */
export async function abrirComoPagina(
  pagina: Page,
  direccion: string,
  { ancho, alto }: CajaDePagina,
): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(direccion);
  await pagina.addStyleTag({ content: `:root { --caja-alto: ${alto}px } .hoja { padding: 0 !important }` });
  // Con la máquina ocupada, la letra puede llegar tarde, y con la de repuesto el dibujo mide otra cosa.
  await pagina.evaluate(() => document.fonts.ready.then(() => undefined));
}

/**
 * Abre una detrás de otra las páginas con los momentos de una mesa, y junta lo que se dice de cada una. Cada página va
 * en su pestaña: si se abren todas en la misma, Chrome no suelta la memoria de las anteriores hasta que acaba.
 */
export async function enCadaPagina<Dicho>(
  contexto: BrowserContext,
  { origen, paginas }: Pick<Reparto, 'origen' | 'paginas'>,
  caja: CajaDePagina,
  mirar: (pagina: Page) => Promise<Dicho>,
): Promise<readonly Dicho[]> {
  const dichos: Dicho[] = [];
  for (const una of paginas) {
    const pagina = await contexto.newPage();
    await abrirComoPagina(pagina, `${origen}${una}`, caja);
    dichos.push(await mirar(pagina));
    await pagina.close();
  }
  return dichos;
}

/** Cuánto texto lleva cada momento y dónde está cada una de sus cosas, para pesarlos. Se ejecuta dentro de la página. */
export function sitiosDeCadaMomento(): readonly MomentoColocado[] {
  const dibujos = [...document.querySelectorAll('[data-momento]')].filter((dibujo) =>
    dibujo.checkVisibility(),
  );
  return dibujos.map((dibujo) => {
    const marco = dibujo.getBoundingClientRect();
    const veces = new Map<string, number>();
    const sitios = [...dibujo.querySelectorAll('*')].map((elemento) => {
      const quien =
        elemento.getAttribute('data-pieza') ??
        `${elemento.localName}.${elemento.getAttribute('class') ?? ''}`;
      const cual = (veces.get(quien) ?? 0) + 1;
      veces.set(quien, cual);
      const { x, y, width, height } = elemento.getBoundingClientRect();
      return [quien, cual, ...[x - marco.x, y - marco.y, width, height].map(Math.round)].join(' ');
    });
    return { texto: dibujo.textContent.length, sitios };
  });
}

/**
 * Lo mismo ya pesado (`pesar`), para cuando todos los momentos están en una página. Se ejecuta dentro de ella. La usan las
 * fotos: `medir.yml` pone las de `main` encima de las de cada rama, así que tiene que seguir llamándose así.
 */
export function pesoDeCadaMomento(): readonly { readonly texto: number; readonly rareza: number }[] {
  const dibujos = [...document.querySelectorAll('[data-momento]')].filter((dibujo) =>
    dibujo.checkVisibility(),
  );
  const colocados = dibujos.map((dibujo) => {
    const marco = dibujo.getBoundingClientRect();
    const veces = new Map<string, number>();
    return [...dibujo.querySelectorAll('*')].map((elemento) => {
      const quien =
        elemento.getAttribute('data-pieza') ??
        `${elemento.localName}.${elemento.getAttribute('class') ?? ''}`;
      const cual = (veces.get(quien) ?? 0) + 1;
      veces.set(quien, cual);
      const { x, y, width, height } = elemento.getBoundingClientRect();
      return [quien, cual, ...[x - marco.x, y - marco.y, width, height].map(Math.round)].join(' ');
    });
  });
  const momentosCon = new Map<string, number>();
  for (const sitio of colocados.flat()) momentosCon.set(sitio, (momentosCon.get(sitio) ?? 0) + 1);
  return dibujos.map((dibujo, lugar) => ({
    texto: dibujo.textContent.length,
    rareza: (colocados[lugar] ?? []).reduce((suma, sitio) => suma + 1 / (momentosCon.get(sitio) ?? 1), 0),
  }));
}

/** En qué momento de la hoja está lo que señala cada selector. Se ejecuta dentro de la página. */
export function momentoDeCada(selectores: readonly string[]): readonly (string | null)[] {
  return selectores.map(
    (selector) =>
      document
        .querySelector(selector)
        ?.closest('section')
        ?.querySelector('[data-momento]')
        ?.getAttribute('data-momento') ?? null,
  );
}

/**
 * Dibujos que no caben en su página o que cambian de alto dentro de la misma historia, que moverían lo que hay debajo.
 * De cada historia se cuenta el peor caso de cada cosa. Se ejecuta dentro de la página.
 */
export function dibujosFueraDePagina(): Mirado {
  const MARGEN = 1;
  /** Entre dos pasos no se redondea nada: el mismo contenido mide lo mismo, y un píxel de más ya mueve la página. */
  const CRECE = 0.5;
  interface Lados {
    readonly alto: number;
    readonly ancho: number;
    /** Hasta dónde llega dentro del dibujo. */
    readonly abajo: number;
    readonly derecha: number;
  }
  interface Medido {
    readonly momento: string;
    readonly piezas: ReadonlyMap<string, Lados>;
    readonly caja: number;
    readonly alto: number;
    readonly ancho: number;
    readonly cabeDeAlto: number;
    readonly cabeDeAncho: number;
  }
  // Lo que se desliza asoma unos píxeles del dibujo para que no se corte el contorno de sus piezas. Ahí no hay nada.
  for (const parte of document.querySelectorAll<HTMLElement>('.banco__desliza')) {
    parte.style.setProperty('--contorno', '0px');
  }
  const historias = new Map<string, Medido[]>();
  for (const dibujo of document.querySelectorAll('[data-momento]')) {
    const tope = dibujo
      .closest('.banco__hoja')
      ?.querySelector('.mide-el-alto')
      ?.getBoundingClientRect().height;
    if (!dibujo.checkVisibility() || tope === undefined) continue;
    const marco = dibujo.getBoundingClientRect();
    const caja = marco.height;
    const historia = dibujo.getAttribute('data-historia') ?? '';
    const suyos = historias.get(historia) ?? [];
    historias.set(historia, suyos);
    suyos.push({
      momento: dibujo.getAttribute('data-momento') ?? '',
      piezas: new Map(
        [...dibujo.querySelectorAll('[data-pieza]')].map((pieza) => {
          const { width, height, bottom, right } = pieza.getBoundingClientRect();
          const lados = {
            alto: height,
            ancho: width,
            abajo: bottom - marco.top,
            derecha: right - marco.left,
          };
          return [pieza.getAttribute('data-pieza') ?? '', lados] as const;
        }),
      ),
      caja,
      // Lo que se desborda no cuenta en la caja, y también se sale de la página.
      alto: Math.max(caja, dibujo.scrollHeight),
      ancho: dibujo.scrollWidth,
      cabeDeAlto: tope,
      cabeDeAncho: dibujo.clientWidth,
    });
  }
  const px = (medida: number): string => `${Math.round(medida)} px`;
  /** La pieza que más ha crecido desde otro momento o, si ninguna crece, la que llega más lejos. */
  const culpable = (
    { piezas }: Medido,
    otros: readonly Medido[],
    lado: 'alto' | 'ancho',
    hasta: 'abajo' | 'derecha',
  ): string => {
    const suyas = [...piezas].map(([id, lados]) => {
      const antes = Math.min(...otros.map((otro) => otro.piezas.get(id)?.[lado] ?? lados[lado]));
      return { id, antes, ahora: lados[lado], crece: lados[lado] - antes, llega: lados[hasta] };
    });
    // De dos que crecen lo mismo, una dentro de otra, la de dentro va después.
    const [crecida] = suyas.toReversed().sort((una, otra) => otra.crece - una.crece);
    if (crecida === undefined) return '';
    if (crecida.crece > CRECE) {
      return `. «${crecida.id}» mide ${px(crecida.ahora)}, y en otro momento ${px(crecida.antes)}`;
    }
    const [lejana = crecida] = suyas.toReversed().sort((una, otra) => otra.llega - una.llega);
    return `. La pieza que llega más lejos es «${lejana.id}»`;
  };
  const defectos = [...historias.values()].flatMap((medidos) => {
    const [masAlto] = medidos.toSorted((uno, otro) => otro.alto - uno.alto);
    const [masAncho] = medidos.toSorted((uno, otro) => otro.ancho - uno.ancho);
    const porCaja = medidos.toSorted((uno, otro) => uno.caja - otro.caja);
    const [menor, mayor] = [porCaja[0], porCaja.at(-1)];
    const suyos: string[] = [];
    if (masAlto !== undefined && masAlto.alto > masAlto.cabeDeAlto + MARGEN) {
      suyos.push(
        `${masAlto.momento}: mide ${px(masAlto.alto)} de alto y en la página caben ${px(masAlto.cabeDeAlto)}${culpable(masAlto, medidos, 'alto', 'abajo')}`,
      );
    }
    if (masAncho !== undefined && masAncho.ancho > masAncho.cabeDeAncho + MARGEN) {
      suyos.push(
        `${masAncho.momento}: mide ${px(masAncho.ancho)} de ancho y en la página caben ${px(masAncho.cabeDeAncho)}${culpable(masAncho, medidos, 'ancho', 'derecha')}`,
      );
    }
    if (menor !== undefined && mayor !== undefined && mayor.caja - menor.caja > CRECE) {
      suyos.push(
        `${mayor.momento}: mide ${px(mayor.caja)} de alto, y ${menor.momento}, ${px(menor.caja)}${culpable(mayor, [menor], 'alto', 'abajo')}`,
      );
    }
    return suyos;
  });
  return { momentos: [...historias.values()].flat().length, defectos };
}

/**
 * Momentos que se ven iguales. La hoja solo lleva momentos en los que alguna pieza está de otra manera, así que
 * no puede haber dos. Un estado que sale en una escena sola y en una comparada sí se dibuja dos veces, a distinto
 * ancho, y esas dos no se comparan. Se miran como en papel, donde no están las marcas que pone el banco.
 */
export async function momentosQueSeVenIguales(pagina: Page): Promise<readonly string[]> {
  await pagina.emulateMedia({ media: 'print' });
  const vistos = new Map<string, string>();
  const iguales: string[] = [];
  for (const dibujo of await pagina.locator('[data-momento]:visible').all()) {
    const momento = (await dibujo.getAttribute('data-momento')) ?? '';
    const comparada = (await dibujo.getAttribute('data-comparada')) !== null;
    const foto = await fotografiar(({ timeout }) => dibujo.screenshot({ animations: 'disabled', timeout }));
    const captura = foto.toString('base64');
    const imagen = `${comparada ? 'comparada' : 'sola'} ${captura}`;
    const otro = vistos.get(imagen);
    if (otro === undefined) vistos.set(imagen, momento);
    else iguales.push(`${momento} se ve igual que ${otro}, y alguna pieza ha cambiado`);
  }
  return iguales;
}
