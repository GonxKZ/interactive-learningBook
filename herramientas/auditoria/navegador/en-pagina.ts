/**
 * Funciones pequeñas que se ejecutan dentro de la página, como `medir`: autocontenidas, sin nada de
 * fuera de su cuerpo.
 */

export interface Salto {
  readonly valor: number;
  readonly fuentes: readonly {
    readonly selector: string;
    readonly x: number;
    readonly y: number;
    readonly ancho: number;
    readonly alto: number;
  }[];
}

/**
 * Se instala antes de que cargue la página: anota cada salto de disposición que no provoca el lector,
 * con lo que se movió. Los nodos pueden desaparecer después, así que su selector se calcula al momento.
 */
export function observarSaltos(): void {
  const saltos: Salto[] = [];
  Object.defineProperty(window, '__saltosDeAuditoria', { value: saltos, configurable: true });
  const selector = (nodo: Node | null): string => {
    if (!(nodo instanceof Element)) return nodo?.parentElement?.localName ?? 'texto';
    const partes: string[] = [];
    for (let el: Element | null = nodo; el !== null && partes.length < 4; el = el.parentElement) {
      if (el.id !== '') {
        partes.unshift(`#${CSS.escape(el.id)}`);
        break;
      }
      const primera = el.classList.item(0);
      partes.unshift(primera === null ? el.localName : `${el.localName}.${CSS.escape(primera)}`);
    }
    return partes.join(' > ');
  };
  try {
    new PerformanceObserver((lista) => {
      for (const entrada of lista.getEntries()) {
        const valor: unknown = Reflect.get(entrada, 'value');
        const reciente: unknown = Reflect.get(entrada, 'hadRecentInput');
        const fuentes: unknown = Reflect.get(entrada, 'sources');
        if (typeof valor !== 'number' || reciente === true) continue;
        saltos.push({
          valor,
          fuentes: (Array.isArray(fuentes) ? fuentes : []).flatMap((fuente: unknown) => {
            const nodo: unknown = Reflect.get(Object(fuente), 'node');
            const caja: unknown = Reflect.get(Object(fuente), 'currentRect');
            if (!(caja instanceof DOMRectReadOnly)) return [];
            return [
              {
                selector: selector(nodo instanceof Node ? nodo : null),
                x: caja.x + window.scrollX,
                y: caja.y + window.scrollY,
                ancho: caja.width,
                alto: caja.height,
              },
            ];
          }),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {
    // Sin la API de saltos no hay nada que anotar.
  }
}

export function saltosAnotados(): readonly Salto[] {
  const saltos: unknown = Reflect.get(window, '__saltosDeAuditoria');
  return Array.isArray(saltos)
    ? saltos.filter((s): s is Salto => typeof Reflect.get(Object(s), 'valor') === 'number')
    : [];
}

/** Lo que mide la página para recorrerla: cuánto baja y cuánto se ve de una vez. */
export function medidasParaRecorrer(): { readonly alto: number; readonly ventana: number } {
  return { alto: document.documentElement.scrollHeight, ventana: window.innerHeight };
}

/**
 * Lleva el documento a una altura de golpe, aunque la página pida desplazamiento suave. Es síncrona a
 * propósito: sin JavaScript en la página no corren ni temporizadores ni fotogramas pedidos desde aquí,
 * así que las esperas se hacen desde fuera.
 */
export function desplazarA(y: number): void {
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
}

/** Islas de Astro que aún no se han hidratado. */
export function islasPendientes(): number {
  return document.querySelectorAll('astro-island[ssr]').length;
}

/**
 * Añade una hoja de estilo. `addStyleTag` de Playwright espera a que la hoja avise de que ha cargado, y
 * sin JavaScript ese aviso no llega nunca: esta la añade y vuelve.
 */
export function anadirEstilo(css: string): void {
  const hoja = document.createElement('style');
  hoja.textContent = css;
  document.head.append(hoja);
}

export function letrasCargadas(): boolean {
  return document.fonts.status === 'loaded';
}

/**
 * Marca lo que el navegador se salta fuera de la ventana (`content-visibility: auto`) para pintarlo
 * antes de medir, sin destapar lo que se escondió a propósito con `content-visibility: hidden`.
 */
export function marcarAutoPintado(): void {
  for (const el of document.querySelectorAll('*')) {
    if (getComputedStyle(el).contentVisibility === 'auto') {
      el.setAttribute('data-auditoria-pintar', '');
    }
  }
}

/**
 * Deja la página quieta para medirla: animaciones terminadas (o detenidas en su inicio, si no acaban
 * nunca, igual que hace Playwright al capturar), vídeos en pausa y sin foco, que haría parpadear el
 * cursor.
 */
export function aquietar(): void {
  for (const animacion of document.getAnimations()) {
    try {
      animacion.finish();
    } catch {
      animacion.pause();
      try {
        animacion.currentTime = 0;
      } catch {
        // Animaciones cuya línea de tiempo no admite 0 se quedan pausadas donde estaban.
      }
    }
  }
  for (const video of document.querySelectorAll('video')) video.pause();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

/**
 * Marca lo que las capturas tienen que tratar aparte: lo fijo y la capa superior (que se mide con la
 * ventana) y el texto pintado con su fondo (`background-clip: text`), cuyo fondo es su color.
 * Devuelve si hay un diálogo modal abierto: entonces el resto de la página queda inerte detrás.
 */
export function marcarParaCapturas(): boolean {
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const fijo = cs.position === 'fixed' || el.matches(':popover-open, dialog:modal');
    const dentroDeFijo = el.parentElement?.closest('[data-auditoria-fijo]') ?? null;
    if (fijo && dentroDeFijo === null) el.setAttribute('data-auditoria-fijo', '');
    if (cs.backgroundClip === 'text') el.setAttribute('data-auditoria-texto-recortado', '');
  }
  return document.querySelector('dialog:modal') !== null;
}

export function desmarcar(): void {
  for (const atributo of [
    'data-auditoria-fijo',
    'data-auditoria-texto-recortado',
    'data-auditoria-sin-fondo',
  ]) {
    for (const el of document.querySelectorAll(`[${atributo}]`)) el.removeAttribute(atributo);
  }
}

/**
 * Al imprimir, el navegador quita los fondos salvo que el elemento pida conservarlos
 * (`print-color-adjust: exact`). Se marcan los que perderían el suyo.
 */
export function quitarFondosDeImpresion(): void {
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.getPropertyValue('print-color-adjust') === 'exact') continue;
    if (cs.backgroundImage !== 'none' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)')
      el.setAttribute('data-auditoria-sin-fondo', '');
  }
}
