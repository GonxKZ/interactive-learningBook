/**
 * Botones transparentes encima de un dibujo que no tiene elementos propios, como un lienzo.
 *
 * Un lienzo es un solo elemento para el navegador: ni el teclado ni un lector de pantalla encuentran nada
 * dentro. Esta capa pone un botón en el sitio de cada pieza que se puede tocar. El puntero los atraviesa y
 * llega al dibujo.
 */
import type { Caja } from '#dominio/anatomia/geometria.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

export class CapaDeToque {
  readonly #sitio: HTMLElement;
  readonly #capa = document.createElement('div');
  readonly #botones = new Map<IdPieza, HTMLButtonElement>();

  constructor(sitio: HTMLElement) {
    this.#sitio = sitio;
    this.#capa.className = 'lamina__toque';
  }

  /** Deja un botón por pieza, en este orden, cada uno en la caja que ocupa la suya en la ventana. */
  colocar(piezas: readonly { readonly id: IdPieza; readonly caja: Caja }[]): void {
    const quedan = new Set(piezas.map(({ id }) => id));
    for (const [id, boton] of this.#botones) {
      if (quedan.has(id)) continue;
      boton.remove();
      this.#botones.delete(id);
    }
    if (piezas.length > 0 && !this.#capa.isConnected) this.#sitio.append(this.#capa);
    const { left, top } = this.#capa.getBoundingClientRect();
    let anterior: HTMLButtonElement | null = null;
    for (const { id, caja } of piezas) {
      const boton: HTMLButtonElement = this.elementoDe(id) ?? this.#nuevo(id);
      Object.assign(boton.style, {
        left: `${String(caja.x - left)}px`,
        top: `${String(caja.y - top)}px`,
        width: `${String(caja.ancho)}px`,
        height: `${String(caja.alto)}px`,
      });
      // Los nuevos se meten en su sitio sin mover los que ya están: mover el que tiene el foco se lo quita.
      if (!boton.isConnected) {
        if (anterior === null) this.#capa.prepend(boton);
        else anterior.after(boton);
      }
      anterior = boton;
    }
  }

  elementoDe(id: IdPieza): HTMLButtonElement | null {
    return this.#botones.get(id) ?? null;
  }

  #nuevo(id: IdPieza): HTMLButtonElement {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset['toca'] = id;
    this.#botones.set(id, boton);
    return boton;
  }
}
