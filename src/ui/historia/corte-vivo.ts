/**
 * El corte, vivo. Sin este código se lee igual y cada punto es un enlace a su página. Con él, se
 * recorre con las flechas desde una sola parada del tabulador; el ratón o el dedo eligen el hito más
 * cercano, y una ficha junto al punto dice de dónde viene y adónde llevó, con un botón para cada paso
 * de la cadena y unos arcos hasta los hitos con los que se une.
 */

interface HitoVivo {
  readonly enlace: HTMLAnchorElement;
  readonly marca: HTMLElement;
  readonly indice: number;
  readonly estrato: string;
  readonly anio: number;
  readonly nombre: string;
  readonly antes: readonly number[];
  readonly despues: readonly number[];
}

/** A cuántos píxeles del centro de una marca la elige el puntero. */
const ALCANCE = 24;
const SVG = 'http://www.w3.org/2000/svg';

const indices = (texto: string | undefined): readonly number[] =>
  (texto ?? '')
    .split(' ')
    .filter((parte) => parte !== '')
    .map(Number);

function crear<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  clase: string,
  texto = '',
): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

class CorteVivo extends HTMLElement {
  #hitos: readonly HitoVivo[] = [];
  #porEstrato = new Map<string, HitoVivo[]>();
  /** De arriba abajo, como se ven. */
  #estratos: readonly string[] = [];
  #activo: HitoVivo | null = null;
  #plano: HTMLElement | null = null;
  #ficha: HTMLElement | null = null;
  #arcos: SVGSVGElement | null = null;
  /** Centros de las marcas respecto al plano; se vuelven a medir si el plano cambia de tamaño. */
  #centros: readonly (readonly [number, number])[] | null = null;
  #puntero = 'mouse';
  #controlador: AbortController | null = null;

  connectedCallback(): void {
    const plano = this.querySelector<HTMLElement>('.corte__plano');
    const ficha = this.querySelector<HTMLElement>('.corte__ficha');
    const arcos = this.querySelector<SVGSVGElement>('.corte__arcos');
    if (plano === null || ficha === null || arcos === null) return;
    this.#plano = plano;
    this.#ficha = ficha;
    this.#arcos = arcos;
    this.#hitos = [...plano.querySelectorAll<HTMLAnchorElement>('a.hito')]
      .map((enlace) => ({
        enlace,
        marca: enlace.querySelector<HTMLElement>('.marca') ?? enlace,
        indice: Number(enlace.dataset['indice']),
        estrato: enlace.closest<HTMLElement>('.estrato')?.dataset['volumen'] ?? '',
        anio: Number(enlace.dataset['anio']),
        nombre: enlace.querySelector('.rotulo')?.textContent.trim() ?? '',
        antes: indices(enlace.dataset['antes']),
        despues: indices(enlace.dataset['despues']),
      }))
      .sort((a, b) => a.indice - b.indice);
    this.#porEstrato = new Map();
    for (const hito of this.#hitos) {
      const lista = this.#porEstrato.get(hito.estrato);
      if (lista === undefined) this.#porEstrato.set(hito.estrato, [hito]);
      else lista.push(hito);
    }
    this.#estratos = [...plano.querySelectorAll<HTMLElement>('.estrato')].map(
      (estrato) => estrato.dataset['volumen'] ?? '',
    );
    // Una sola parada del tabulador: la del primer hito de la historia, o la del último elegido.
    for (const { enlace } of this.#hitos) enlace.tabIndex = -1;
    const [primero] = this.#hitos;
    if (primero !== undefined) primero.enlace.tabIndex = 0;

    this.#controlador = new AbortController();
    const { signal } = this.#controlador;
    plano.addEventListener('keydown', (evento) => this.#tecla(evento), { signal });
    plano.addEventListener(
      'focusin',
      (evento) => {
        const hito = this.#deEnlace(evento.target);
        if (hito !== null) this.#elegir(hito);
      },
      { signal },
    );
    this.addEventListener(
      'focusout',
      (evento) => {
        if (!(evento.relatedTarget instanceof Node && this.contains(evento.relatedTarget))) this.#soltar();
      },
      { signal },
    );
    plano.addEventListener(
      'pointerdown',
      (evento) => {
        this.#puntero = evento.pointerType;
      },
      { signal },
    );
    plano.addEventListener('pointermove', (evento) => this.#mover(evento), { signal });
    plano.addEventListener(
      'pointerleave',
      (evento) => {
        if (evento.pointerType === 'mouse' && !this.contains(document.activeElement)) this.#soltar();
      },
      { signal },
    );
    plano.addEventListener('click', (evento) => this.#pulsar(evento), { signal });
    const observador = new ResizeObserver(() => {
      this.#centros = null;
      if (this.#activo !== null) this.#pintar(this.#activo);
    });
    observador.observe(plano);
    signal.addEventListener('abort', () => observador.disconnect());
  }

  disconnectedCallback(): void {
    this.#controlador?.abort();
  }

  #deEnlace(objetivo: EventTarget | null): HitoVivo | null {
    if (!(objetivo instanceof Element)) return null;
    const enlace = objetivo.closest('a.hito');
    return this.#hitos.find((hito) => hito.enlace === enlace) ?? null;
  }

  #tecla(evento: KeyboardEvent): void {
    const actual = this.#deEnlace(evento.target);
    if (actual === null) return;
    const delEstrato = this.#porEstrato.get(actual.estrato) ?? [];
    const posicion = delEstrato.indexOf(actual);
    let destino: HitoVivo | undefined;
    if (evento.key === 'ArrowRight') destino = delEstrato[posicion + 1];
    else if (evento.key === 'ArrowLeft') destino = delEstrato[posicion - 1];
    else if (evento.key === 'Home') destino = delEstrato[0];
    else if (evento.key === 'End') destino = delEstrato.at(-1);
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
      const otro =
        this.#estratos[this.#estratos.indexOf(actual.estrato) + (evento.key === 'ArrowUp' ? -1 : 1)];
      destino = this.#masCercanoEnAnio(otro, actual.anio);
    } else if (evento.key === 'Escape') {
      this.#soltar();
      return;
    } else return;
    evento.preventDefault();
    if (destino !== undefined) this.#enfocar(destino);
  }

  #masCercanoEnAnio(estrato: string | undefined, anio: number): HitoVivo | undefined {
    let mejor: HitoVivo | undefined;
    for (const hito of this.#porEstrato.get(estrato ?? '') ?? []) {
      if (mejor === undefined || Math.abs(hito.anio - anio) < Math.abs(mejor.anio - anio)) mejor = hito;
    }
    return mejor;
  }

  #medir(): readonly (readonly [number, number])[] {
    if (this.#centros !== null) return this.#centros;
    const caja = this.#plano?.getBoundingClientRect();
    this.#centros = this.#hitos.map(({ marca }) => {
      const rectangulo = marca.getBoundingClientRect();
      return [
        rectangulo.left + rectangulo.width / 2 - (caja?.left ?? 0),
        rectangulo.top + rectangulo.height / 2 - (caja?.top ?? 0),
      ] as const;
    });
    return this.#centros;
  }

  #masCercano(x: number, y: number, alcance: number): HitoVivo | null {
    const caja = this.#plano?.getBoundingClientRect();
    const px = x - (caja?.left ?? 0);
    const py = y - (caja?.top ?? 0);
    let mejor: HitoVivo | null = null;
    let distancia = alcance;
    this.#medir().forEach(([cx, cy], indice) => {
      const aqui = Math.hypot(cx - px, cy - py);
      if (aqui <= distancia) {
        distancia = aqui;
        mejor = this.#hitos[indice] ?? mejor;
      }
    });
    return mejor;
  }

  #mover(evento: PointerEvent): void {
    if (evento.pointerType !== 'mouse') return;
    if (evento.target instanceof Node && this.#ficha?.contains(evento.target)) return;
    const cercano = this.#masCercano(evento.clientX, evento.clientY, ALCANCE);
    if (cercano !== null && cercano !== this.#activo) this.#elegir(cercano);
  }

  #pulsar(evento: MouseEvent): void {
    if (evento.target instanceof Element && this.#ficha?.contains(evento.target)) {
      const boton = evento.target.closest<HTMLButtonElement>('button[data-ir]');
      const destino = boton === null ? undefined : this.#hitos[Number(boton.dataset['ir'])];
      if (destino !== undefined) this.#enfocar(destino);
      return;
    }
    // Con el teclado o el ratón, el enlace lleva a su página. Con el dedo, el primer toque elige.
    if (evento.detail === 0 || this.#puntero === 'mouse') return;
    const cercano = this.#masCercano(evento.clientX, evento.clientY, ALCANCE * 1.5);
    if (cercano !== null && cercano !== this.#activo) {
      evento.preventDefault();
      this.#elegir(cercano);
    }
  }

  #enfocar(hito: HitoVivo): void {
    for (const { enlace } of this.#hitos) enlace.tabIndex = enlace === hito.enlace ? 0 : -1;
    hito.enlace.focus();
    this.#elegir(hito);
  }

  #elegir(hito: HitoVivo): void {
    if (this.#activo !== null) this.#marcar(this.#activo, false);
    this.#activo = hito;
    for (const { enlace } of this.#hitos) enlace.tabIndex = enlace === hito.enlace ? 0 : -1;
    this.#marcar(hito, true);
    this.dataset['activo'] = '';
    this.#pintar(hito);
  }

  #marcar(hito: HitoVivo, encendido: boolean): void {
    hito.enlace.classList.toggle('es-activo', encendido);
    if (encendido) hito.enlace.setAttribute('aria-describedby', this.#ficha?.id ?? '');
    else hito.enlace.removeAttribute('aria-describedby');
    for (const indice of hito.antes) this.#hitos[indice]?.enlace.classList.toggle('es-antes', encendido);
    for (const indice of hito.despues) this.#hitos[indice]?.enlace.classList.toggle('es-despues', encendido);
  }

  #soltar(): void {
    if (this.#activo !== null) this.#marcar(this.#activo, false);
    this.#activo = null;
    delete this.dataset['activo'];
    if (this.#ficha !== null) this.#ficha.hidden = true;
    this.#arcos?.replaceChildren();
  }

  #pintar(hito: HitoVivo): void {
    const ficha = this.#ficha;
    const plano = this.#plano;
    if (ficha === null || plano === null) return;
    const titulo = crear('p', 'ficha__titulo', hito.nombre);
    titulo.append(' ', crear('span', 'ficha__anio', String(hito.anio)));
    const partes: HTMLElement[] = [
      titulo,
      crear('p', 'ficha__estrato', hito.enlace.closest('.estrato')?.getAttribute('aria-label') ?? ''),
    ];
    for (const [rotulo, lista] of [
      ['Viene de', hito.antes],
      ['Llevó a', hito.despues],
    ] as const) {
      const pasos = lista.flatMap((indice) => {
        const otro = this.#hitos[indice];
        if (otro === undefined) return [];
        const boton = crear('button', 'ficha__paso', otro.nombre);
        boton.type = 'button';
        boton.dataset['ir'] = String(indice);
        return [boton];
      });
      if (pasos.length === 0) continue;
      const linea = crear('p', 'ficha__cadena');
      linea.append(crear('span', 'ficha__rotulo', rotulo), ...pasos);
      partes.push(linea);
    }
    ficha.replaceChildren(...partes);
    ficha.hidden = false;

    const caja = plano.getBoundingClientRect();
    const centros = this.#medir();
    const [cx = 0, cy = 0] = centros[hito.indice] ?? [];
    const margen = 8;
    const izquierda = Math.min(
      Math.max(cx - ficha.offsetWidth / 2, margen),
      caja.width - ficha.offsetWidth - margen,
    );
    const debajo = cy + 14;
    const arriba = Math.max(cy - 14 - ficha.offsetHeight, margen);
    ficha.style.insetInlineStart = `${Math.max(izquierda, margen)}px`;
    ficha.style.insetBlockStart = `${debajo + ficha.offsetHeight <= caja.height - margen ? debajo : arriba}px`;

    const arcos = this.#arcos;
    if (arcos === null) return;
    arcos.setAttribute('viewBox', `0 0 ${caja.width} ${caja.height}`);
    arcos.replaceChildren(
      ...[...hito.antes, ...hito.despues].flatMap((indice) => {
        const [x = 0, y = 0] = centros[indice] ?? [];
        const curva = Math.max(Math.abs(x - cx) * 0.25, 14);
        const camino = document.createElementNS(SVG, 'path');
        camino.setAttribute(
          'd',
          Math.abs(y - cy) < 1
            ? `M${cx} ${cy}Q${(cx + x) / 2} ${cy - curva} ${x} ${y}`
            : `M${cx} ${cy}C${cx} ${(cy + y) / 2} ${x} ${(cy + y) / 2} ${x} ${y}`,
        );
        return [camino];
      }),
    );
  }
}

if (customElements.get('estratos-corte') === undefined) customElements.define('estratos-corte', CorteVivo);
