/**
 * Apostar antes de ver la respuesta. Lo usan las predicciones y los mitos: la opción elegida se marca, las
 * demás dejan de responder sin perder el foco, se dice si acierta y se abre la respuesta. La apuesta se
 * guarda en el navegador del lector y, al volver, sigue marcada con la respuesta cerrada.
 *
 * Qué opción acierta viene en el HTML (`data-acierta`), calculado al construir. Si no se sabe, porque la
 * página no tenía los resultados del programa, se levanta la solapa sin decir nada más.
 */
import type { Marca } from '#aplicacion/progreso/progreso.ts';
import { progreso } from '#ui/armazon/progreso.ts';
import { enumerar } from '../cajon/citar.ts';

type Apostable = Extract<Marca, { clase: 'apuesta' }>['elemento'];

export interface Apuesta {
  /** Lugar de la opción elegida. */
  readonly lugar: number;
  /** Falso si se acaba de hacer; cierto si se leyó de una visita anterior. */
  readonly recordada: boolean;
}

export interface Reaccion {
  readonly alApostar?: (apuesta: Apuesta) => void;
  readonly alOlvidar?: () => void;
}

const texto = (elemento: Element) => elemento.textContent.replace(/\s+/gu, ' ').trim();
const esApostable = (elemento: string): elemento is Apostable =>
  /^(?:prediccion:.+|mito:\d+)$/u.test(elemento);

/** Lo que se escribe junto a la lengüeta y, para quien no ve la casilla rodeada, cuál era la buena. */
function resultadoDe(elegida: HTMLButtonElement, botones: readonly HTMLButtonElement[]): readonly Node[] {
  if (elegida.dataset['acierta'] === undefined) return [];
  const buenas = botones.filter((boton) => boton.dataset['acierta'] === 'true');
  if (buenas.includes(elegida)) return [document.createTextNode('Aciertas.')];
  const citadas = buenas.map((boton) => `«${texto(boton)}»`);
  const cual = document.createElement('span');
  cual.className = 'ed-oculto';
  cual.textContent = ` ${citadas.length === 1 ? 'Acierta' : 'Aciertan'} ${enumerar(citadas)}.`;
  return [document.createTextNode('No es esa.'), cual];
}

/** Pone en marcha los botones de una predicción o de un mito. `raiz` es su elemento personalizado. */
export function prepararApuesta(raiz: HTMLElement, { alApostar, alOlvidar }: Reaccion = {}): void {
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('button.ed-apuesta-opcion')];
  const resultado = raiz.querySelector('[data-resultado]');
  const respuesta = raiz.querySelector<HTMLDetailsElement>('details[data-respuesta]');
  const elemento = raiz.querySelector<HTMLElement>('[data-elemento]')?.dataset['elemento'] ?? '';

  function pintar(elegida: HTMLButtonElement | null): void {
    raiz.toggleAttribute('data-apostado', elegida !== null);
    for (const boton of botones) {
      boton.disabled = false;
      boton.setAttribute('aria-pressed', String(boton === elegida));
      if (elegida === null) boton.removeAttribute('aria-disabled');
      else boton.setAttribute('aria-disabled', 'true');
    }
    resultado?.replaceChildren(...(elegida === null ? [] : resultadoDe(elegida, botones)));
  }

  function apostar(elegida: HTMLButtonElement, recordada: boolean): void {
    pintar(elegida);
    if (!recordada && respuesta !== null) respuesta.open = true;
    alApostar?.({ lugar: botones.indexOf(elegida), recordada });
  }

  pintar(null);
  raiz.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const boton = target.closest<HTMLButtonElement>('button.ed-apuesta-opcion');
    if (boton !== null && raiz.contains(boton) && !raiz.hasAttribute('data-apostado')) {
      apostar(boton, false);
      const { acierta } = boton.dataset;
      if (esApostable(elemento) && acierta !== undefined) {
        const marca = { clase: 'apuesta', elemento, opcion: texto(boton) } as const;
        void progreso.guardar({ ...marca, acierto: acierta === 'true', cuando: Date.now() });
      }
    } else if (target.closest('button[data-otra-vez]') !== null) {
      pintar(null);
      if (respuesta !== null) respuesta.open = false;
      botones[0]?.focus();
      alOlvidar?.();
      if (esApostable(elemento)) void progreso.quitar('apuesta', elemento);
    }
  });

  void progreso.todas().then((marcas) => {
    const hecha = marcas.find((marca) => marca.clase === 'apuesta' && marca.elemento === elemento);
    if (hecha?.clase !== 'apuesta' || raiz.hasAttribute('data-apostado')) return;
    // Si el autor ha cambiado la opción, la apuesta ya no dice nada.
    const elegida = botones.find((boton) => texto(boton) === hecha.opcion);
    if (elegida !== undefined) apostar(elegida, true);
  });
}
