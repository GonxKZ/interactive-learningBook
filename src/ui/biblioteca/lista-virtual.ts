/**
 * Una lista `<ol>` que solo tiene en la página las filas que se ven, más unas pocas por cada lado. El
 * hueco de las demás lo ocupan los rellenos de arriba y de abajo, así que la barra de desplazamiento
 * mide lo que mediría la lista entera. Cada fila se mide al dibujarla.
 *
 * El foco no se pierde: la fila que lo tiene no se quita mientras esté cerca, y si el lector se aleja
 * mucho o la fila desaparece al filtrar, el foco pasa a la lista.
 */
import { alturaTotal, arribaDe, crearAlturas, medir, ventana } from '#aplicacion/biblioteca/ventana.ts';
import type { Alturas } from '#aplicacion/biblioteca/ventana.ts';

/** Filas de más por cada lado: lo que se puede tabular o desplazar sin ver el hueco. */
const MARGEN = 8;
/** Lo que se supone que mide una fila hasta haber medido unas cuantas. */
const ESTIMADA = 84;
/** Cuántas filas puede haber entre lo que se ve y la fila con el foco sin que se suelte. */
const ALCANCE_DEL_FOCO = 60;

export interface Molde {
  /** Una fila nueva, vacía. */
  readonly crear: () => HTMLLIElement;
  /** Pone en `fila` la obra `obra` (su posición en el catálogo), que va en `lugar` de una lista de `total`. */
  readonly rellenar: (fila: HTMLLIElement, obra: number, lugar: number, total: number) => void;
}

const lugarDe = (fila: Element): number => Number(fila.getAttribute('data-lugar') ?? '-1');

export class ListaVirtual {
  readonly #lista: HTMLOListElement;
  readonly #molde: Molde;
  #obras: Uint32Array = new Uint32Array(0);
  #alturas: Alturas = crearAlturas(0, ESTIMADA);
  /** Lo que mide cada obra al ancho actual, por su posición en el catálogo. */
  readonly #medidas = new Map<number, number>();
  /** Las filas que hay en la página, por su lugar en la lista. */
  readonly #filas = new Map<number, HTMLLIElement>();
  #ancho = 0;
  #pedido = 0;
  readonly #anclaje = CSS.supports('overflow-anchor', 'auto');

  constructor(lista: HTMLOListElement, molde: Molde) {
    this.#lista = lista;
    this.#molde = molde;
    lista.tabIndex = -1;
    addEventListener('scroll', this.#programar, { passive: true });
    addEventListener('resize', this.#programar, { passive: true });
    new ResizeObserver(([cambio]) => {
      const ancho = cambio?.contentRect.width ?? 0;
      if (ancho === this.#ancho) return;
      this.#ancho = ancho;
      this.#medidas.clear();
      this.#rehacerAlturas();
      this.#programar();
    }).observe(lista);
  }

  /** Enseña estas obras, en este orden. Las filas que ya están y siguen en su sitio se quedan. */
  mostrar(obras: Uint32Array): void {
    const conFoco = this.#lista.contains(document.activeElement);
    this.#obras = obras;
    for (const fila of [...this.#lista.children]) {
      if (!(fila instanceof HTMLLIElement)) continue;
      const lugar = lugarDe(fila);
      const obra = Number(fila.getAttribute('data-obra') ?? '-1');
      if (lugar >= 0 && obras[lugar] === obra) {
        this.#filas.set(lugar, fila);
        this.#molde.rellenar(fila, obra, lugar, obras.length);
      } else {
        this.#filas.delete(lugar);
        fila.remove();
      }
    }
    this.#rehacerAlturas();
    this.#pintar();
    if (conFoco && !this.#lista.contains(document.activeElement)) this.#lista.focus({ preventScroll: true });
  }

  #rehacerAlturas(): void {
    const medidas = [...this.#medidas.values()];
    const estimada =
      medidas.length >= 5 ? medidas.reduce((suma, una) => suma + una, 0) / medidas.length : ESTIMADA;
    this.#alturas = crearAlturas(this.#obras.length, estimada);
    this.#obras.forEach((obra, lugar) => {
      const medida = this.#medidas.get(obra);
      if (medida !== undefined) medir(this.#alturas, lugar, medida);
    });
  }

  readonly #programar = (): void => {
    if (this.#pedido !== 0) return;
    this.#pedido = requestAnimationFrame(() => {
      this.#pedido = 0;
      this.#pintar();
    });
  };

  /** El lugar de la fila que tiene el foco, si lo tiene alguna. */
  #lugarConFoco(): number | null {
    const activo = document.activeElement;
    if (activo === null || !this.#lista.contains(activo) || activo === this.#lista) return null;
    const fila = activo.closest('li');
    return fila === null ? null : lugarDe(fila);
  }

  #pintar(): void {
    for (let vuelta = 0; vuelta < 3; vuelta += 1) {
      if (!this.#pintarUnaVez()) return;
    }
  }

  /** Dibuja lo que toca y dice si al medir ha cambiado algo. */
  #pintarUnaVez(): boolean {
    const caja = this.#lista.getBoundingClientRect();
    const desde = Math.max(0, -caja.top);
    const hasta = Math.max(desde, innerHeight - caja.top);
    let { inicio, fin } = ventana(this.#alturas, desde, hasta, MARGEN);

    const conFoco = this.#lugarConFoco();
    if (conFoco !== null) {
      if (conFoco >= inicio - ALCANCE_DEL_FOCO && conFoco < fin + ALCANCE_DEL_FOCO) {
        inicio = Math.min(inicio, conFoco);
        fin = Math.max(fin, conFoco + 1);
      } else {
        this.#lista.focus({ preventScroll: true });
      }
    }

    for (const [lugar, fila] of this.#filas) {
      if (lugar < inicio || lugar >= fin) {
        fila.remove();
        this.#filas.delete(lugar);
      }
    }
    const presentes = [...this.#filas.keys()];
    const primera = presentes.length === 0 ? fin : Math.min(...presentes);
    const antes = document.createDocumentFragment();
    const despues = document.createDocumentFragment();
    for (let lugar = inicio; lugar < fin; lugar += 1) {
      if (this.#filas.has(lugar)) continue;
      const obra = this.#obras[lugar];
      if (obra === undefined) continue;
      const fila = this.#molde.crear();
      this.#molde.rellenar(fila, obra, lugar, this.#obras.length);
      this.#filas.set(lugar, fila);
      (lugar < primera ? antes : despues).append(fila);
    }
    this.#lista.prepend(antes);
    this.#lista.append(despues);
    this.#rellenos(inicio, fin);

    // Se mide todo de una vez, después de escribir, para que el navegador calcule la página una sola vez.
    let desplazamiento = 0;
    let cambios = false;
    for (const [lugar, fila] of this.#filas) {
      const alto = fila.getBoundingClientRect().height;
      const antes = this.#alturas.propias[lugar];
      if (antes === undefined || Math.abs(alto - antes) < 0.5) continue;
      const obra = this.#obras[lugar];
      if (obra !== undefined) this.#medidas.set(obra, alto);
      medir(this.#alturas, lugar, alto);
      if (arribaDe(this.#alturas, lugar) + alto <= desde) desplazamiento += alto - antes;
      cambios = true;
    }
    if (!cambios) return false;
    this.#rellenos(inicio, fin);
    if (!this.#anclaje && desplazamiento !== 0) scrollBy(0, desplazamiento);
    return true;
  }

  #rellenos(inicio: number, fin: number): void {
    const arriba = arribaDe(this.#alturas, inicio);
    const abajo = alturaTotal(this.#alturas) - arribaDe(this.#alturas, fin);
    this.#lista.style.paddingBlockStart = `${String(Math.round(arriba))}px`;
    this.#lista.style.paddingBlockEnd = `${String(Math.round(abajo))}px`;
  }
}
