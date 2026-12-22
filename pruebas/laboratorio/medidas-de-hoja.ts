/** Lo que se mide en una hoja de momentos abierta en Chrome. */
import type { Page } from '@playwright/test';

/**
 * Qué piezas no se ven o no se pueden tocar. Se ejecuta dentro de la página con `page.evaluate`, así que no
 * puede usar nada de fuera de su cuerpo.
 */
export function piezasQueNoSeVen(): readonly string[] {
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

  for (const dibujo of document.querySelectorAll('[data-momento]')) {
    if (!dibujo.checkVisibility()) continue;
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
  }
  return defectos;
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
}

/**
 * Dibujos que no caben en su página o que cambian de alto dentro de la misma historia, que moverían lo que hay debajo.
 * De cada historia se cuenta el peor caso de cada cosa. Se ejecuta dentro de la página.
 */
export function dibujosFueraDePagina(): readonly string[] {
  const MARGEN = 1;
  interface Medido {
    readonly momento: string;
    readonly caja: number;
    readonly alto: number;
    readonly ancho: number;
    readonly cabeDeAlto: number;
    readonly cabeDeAncho: number;
  }
  const historias = new Map<string, Medido[]>();
  for (const dibujo of document.querySelectorAll('[data-momento]')) {
    const tope = dibujo
      .closest('.banco__hoja')
      ?.querySelector('.mide-el-alto')
      ?.getBoundingClientRect().height;
    if (!dibujo.checkVisibility() || tope === undefined) continue;
    const caja = dibujo.getBoundingClientRect().height;
    const historia = dibujo.getAttribute('data-historia') ?? '';
    const suyos = historias.get(historia) ?? [];
    historias.set(historia, suyos);
    suyos.push({
      momento: dibujo.getAttribute('data-momento') ?? '',
      caja,
      // Lo que se desborda no cuenta en la caja, y también se sale de la página.
      alto: Math.max(caja, dibujo.scrollHeight),
      ancho: dibujo.scrollWidth,
      cabeDeAlto: tope,
      cabeDeAncho: dibujo.clientWidth,
    });
  }
  const px = (medida: number): string => `${Math.round(medida)} px`;
  return [...historias.values()].flatMap((medidos) => {
    const [masAlto] = medidos.toSorted((uno, otro) => otro.alto - uno.alto);
    const [masAncho] = medidos.toSorted((uno, otro) => otro.ancho - uno.ancho);
    const porCaja = medidos.toSorted((uno, otro) => uno.caja - otro.caja);
    const [menor, mayor] = [porCaja[0], porCaja.at(-1)];
    const defectos: string[] = [];
    if (masAlto !== undefined && masAlto.alto > masAlto.cabeDeAlto + MARGEN) {
      defectos.push(
        `${masAlto.momento}: mide ${px(masAlto.alto)} de alto y en la página caben ${px(masAlto.cabeDeAlto)}`,
      );
    }
    if (masAncho !== undefined && masAncho.ancho > masAncho.cabeDeAncho + MARGEN) {
      defectos.push(
        `${masAncho.momento}: mide ${px(masAncho.ancho)} de ancho y en la página caben ${px(masAncho.cabeDeAncho)}`,
      );
    }
    if (menor !== undefined && mayor !== undefined && mayor.caja - menor.caja > MARGEN) {
      defectos.push(
        `${mayor.momento}: mide ${px(mayor.caja)} de alto, y ${menor.momento}, ${px(menor.caja)}`,
      );
    }
    return defectos;
  });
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
    const captura = (await dibujo.screenshot({ animations: 'disabled' })).toString('base64');
    const imagen = `${comparada ? 'comparada' : 'sola'} ${captura}`;
    const otro = vistos.get(imagen);
    if (otro === undefined) vistos.set(imagen, momento);
    else iguales.push(`${momento} se ve igual que ${otro}, y alguna pieza ha cambiado`);
  }
  return iguales;
}
