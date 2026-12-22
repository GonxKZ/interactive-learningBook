/** Quitar una piedra del muro, ver caer las que descansan en ella y devolverla a su sitio. */
import { RESORTES } from '#dominio/fisica/resorte.ts';
import { EN_SU_SITIO, Movil, prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { AL_CUADRADO, caer } from './caida.ts';

interface Piedra {
  readonly boton: HTMLButtonElement;
  readonly cara: HTMLElement;
  readonly movil: Movil;
  readonly sobre: string | undefined;
  readonly fila: number;
}

class MuroDePalabras extends HTMLElement {
  readonly #piedras = new Map<string, Piedra>();
  #letrero: Text | null = null;
  #invitacion = '';
  #quitada: string | null = null;
  /** Las que están en el aire o ya fuera de la hoja, y lo que las lleva. */
  readonly #caidas = new Map<string, readonly Animation[]>();

  connectedCallback(): void {
    const texto = this.querySelector('.glo-muro__letrero')?.firstChild;
    if (!(texto instanceof Text) || this.#letrero !== null) return;
    this.#letrero = texto;
    this.#invitacion = texto.data;
    for (const boton of this.querySelectorAll<HTMLButtonElement>('[data-piedra]')) {
      const { piedra, sobre, fila } = boton.dataset;
      const cara = boton.querySelector<HTMLElement>('.glo-piedra__cara');
      if (piedra === undefined || cara === null) continue;
      this.#piedras.set(piedra, { boton, cara, movil: new Movil(cara), sobre, fila: Number(fila) });
      boton.addEventListener('click', () => {
        this.#tocar(piedra);
      });
    }
  }

  #tocar(id: string): void {
    const anterior = this.#quitada;
    if (anterior !== null) this.#devolver(anterior);
    if (anterior !== id) this.#quitar(id);
    // Se cambia el texto y no el nodo: así el libro no vuelve a componer sus páginas.
    if (this.#letrero !== null)
      this.#letrero.data =
        this.#quitada === null
          ? this.#invitacion
          : (this.#piedras.get(this.#quitada)?.boton.dataset['cuenta'] ?? this.#invitacion);
  }

  #descansaEn(id: string, otra: string): boolean {
    for (let una = this.#piedras.get(id)?.sobre; una !== undefined; una = this.#piedras.get(una)?.sobre)
      if (una === otra) return true;
    return false;
  }

  #quitar(id: string): void {
    const quitada = this.#piedras.get(id);
    if (quitada === undefined) return;
    this.#quitada = id;
    quitada.boton.setAttribute('aria-pressed', 'true');
    void quitada.movil.hacia({ escala: 1.12, opacidad: 0 }, { resorte: RESORTES.respuesta });

    const hueco = quitada.boton.getBoundingClientRect();
    const suelo = this.closest('.hojas')?.getBoundingClientRect().bottom ?? innerHeight;
    for (const [otra, piedra] of this.#piedras) {
      if (!this.#descansaEn(otra, id)) continue;
      const { boton, cara, movil, fila } = piedra;
      boton.disabled = true;
      const caja = boton.getBoundingClientRect();
      if (caja.width === 0 || prefiereMenosMovimiento()) {
        void movil.hacia({ opacidad: 0 });
        this.#caidas.set(otra, []);
        continue;
      }
      const lado = (caja.left + caja.right - hueco.left - hueco.right) / Math.max(1, hueco.width);
      const { espera, dura, abajo, aLado, giro } = caer(
        fila - quitada.fila,
        Math.max(-1, Math.min(1, lado)),
        Math.random(),
        suelo - caja.top + caja.width / 2,
      );
      boton.style.zIndex = String(10 + fila);
      const tiempo: KeyframeAnimationOptions = { duration: dura, delay: espera, fill: 'forwards' };
      this.#caidas.set(otra, [
        cara.animate({ translate: ['0 0', `0 ${String(abajo)}px`] }, { ...tiempo, easing: AL_CUADRADO }),
        cara.animate(
          { transform: ['none', `translateX(${String(aLado)}px) rotate(${String(giro)}deg)`] },
          tiempo,
        ),
      ]);
    }
  }

  #devolver(id: string): void {
    this.#quitada = null;
    const quitada = this.#piedras.get(id);
    quitada?.boton.setAttribute('aria-pressed', 'false');
    void quitada?.movil.hacia(EN_SU_SITIO);
    for (const [otra, vuelos] of this.#caidas) {
      const piedra = this.#piedras.get(otra);
      if (piedra === undefined) continue;
      const { boton, cara, movil, fila } = piedra;
      const enElAire = vuelos.some(({ playState }) => playState !== 'finished');
      const { translate, transform } = getComputedStyle(cara);
      const cayendo = Number.parseFloat(translate.split(' ')[1] ?? '0');
      for (const vuelo of vuelos) vuelo.cancel();
      boton.disabled = false;
      if (vuelos.length > 0) {
        // La que aún se ve vuelve desde donde está; las demás se ponen otra vez desde arriba, por filas.
        movil.fijar(enElAire ? { y: cayendo } : { y: -70 - 34 * fila, opacidad: 0 });
        if (enElAire) cara.animate({ transform: [transform, 'none'] }, { duration: 260, easing: 'ease-out' });
      }
      void movil
        .hacia(EN_SU_SITIO, { resorte: enElAire ? RESORTES.desplazamiento : RESORTES.inercia })
        .then(() => {
          if (!this.#caidas.has(otra)) boton.style.zIndex = '';
        });
    }
    this.#caidas.clear();
  }
}

customElements.define('glo-muro', MuroDePalabras);
