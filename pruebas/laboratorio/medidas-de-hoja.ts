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
export async function abrirComoPagina(pagina: Page, direccion: string, { ancho, alto }: CajaDePagina): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: alto });
  await pagina.goto(direccion);
  await pagina.addStyleTag({ content: `:root { --caja-alto: ${alto}px } .hoja { padding: 0 !important }` });
}

/**
 * Dibujos que no caben en su página o que cambian de alto dentro de la misma escena, que moverían lo que hay debajo.
 * Se ejecuta dentro de la página.
 */
export function dibujosFueraDePagina(): readonly string[] {
  const MARGEN = 1;
  const defectos: string[] = [];
  const altos = new Map<string, { readonly alto: number; readonly momento: string }>();
  for (const dibujo of document.querySelectorAll<HTMLElement>('[data-momento]')) {
    const tope = dibujo.parentElement?.querySelector('.mide-el-alto')?.getBoundingClientRect().height;
    if (!dibujo.checkVisibility() || tope === undefined) continue;
    const momento = dibujo.getAttribute('data-momento') ?? '';
    const escena = dibujo.getAttribute('data-escena') ?? '';
    const { height } = dibujo.getBoundingClientRect();
    // Lo que se desborda no cuenta en la caja, y también se sale de la página.
    const [ancho, alto] = [dibujo.scrollWidth, Math.max(height, dibujo.scrollHeight)];
    if (alto > tope + MARGEN) {
      defectos.push(`${momento}: mide ${Math.round(alto)} px de alto y en la página caben ${Math.round(tope)}`);
    }
    if (ancho > dibujo.clientWidth + MARGEN) {
      defectos.push(`${momento}: mide ${ancho} px de ancho y en la página caben ${dibujo.clientWidth}`);
    }
    const otro = altos.get(escena);
    if (otro === undefined) altos.set(escena, { alto: height, momento });
    else if (Math.abs(otro.alto - height) > MARGEN) {
      defectos.push(`${momento}: mide ${Math.round(height)} px de alto, y ${otro.momento}, ${Math.round(otro.alto)}`);
    }
  }
  return defectos;
}

/**
 * Momentos que se ven iguales. La hoja solo lleva momentos en los que alguna pieza está de otra manera, así que
 * no puede haber dos. Se miran como en papel, donde no están las marcas que pone el banco.
 */
export async function momentosQueSeVenIguales(pagina: Page): Promise<readonly string[]> {
  await pagina.emulateMedia({ media: 'print' });
  const vistos = new Map<string, string>();
  const iguales: string[] = [];
  for (const dibujo of await pagina.locator('[data-momento]:visible').all()) {
    const momento = (await dibujo.getAttribute('data-momento')) ?? '';
    const imagen = (await dibujo.screenshot({ animations: 'disabled' })).toString('base64');
    const otro = vistos.get(imagen);
    if (otro === undefined) vistos.set(imagen, momento);
    else iguales.push(`${momento} se ve igual que ${otro}, y alguna pieza ha cambiado`);
  }
  return iguales;
}
