/**
 * El pase de la película: qué segundo toca, si corre o está parada, por dónde la gira la mano y cómo vuelve al papel.
 * El motor y la película se piden aquí, la primera vez que hacen falta.
 */
import { hondura, medida } from './escala.ts';
import { PARADAS } from './paradas.ts';
import type { Giro, Rodaje } from './rodaje.ts';
import { Rotulo } from './rotulo.ts';

const GRADOS_POR_PIXEL = 0.25;
const TOPE = { gira: 70, sube: 35 } as const;
const DE_FRENTE: Giro = { gira: 0, sube: 0 };
/** Segundos que tarda en posarse si se deja a medias, con el fundido. */
const VUELTA = 1.1;
/** Segundos en los que el grabado se funde con la primera imagen, y la última con el grabado. No son iguales del todo. */
const FUNDIDO = 0.22;

const limitar = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const suave = (u: number): number => u * u * (3 - 2 * u);

export const pedirRodaje = () => import('./rodaje.ts');

interface Vuelta {
  readonly pintar: (parte: number) => void;
  readonly desde: number;
  /** En milisegundos, como el reloj: lo que tarda en llegar a su sitio y, después, en ser papel. */
  readonly dura: number;
  readonly funde: number;
  readonly acabar: () => void;
}

export class Pase {
  private readonly aire: HTMLElement;
  private readonly perfil: HTMLElement;
  private readonly fin: number;
  private readonly quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  private rodaje: Rodaje | null = null;
  private t = 0;
  private corre = false;
  /** A dónde lleva el dedo en el perfil. */
  private hacia: number | null = null;
  private enElPerfil = false;
  /** Cuánto se ve la película y no el grabado, de 0 a 1. */
  private relevo = 0;
  private impresas: readonly HTMLElement[] = [];
  private giro = DE_FRENTE;
  private enLaMano = false;
  private vuelta: Vuelta | null = null;
  private pendiente = 0;
  private antes = 0;

  private nombrada: string | null = null;
  private readonly rotulo: Rotulo;

  constructor(aire: HTMLElement, perfil: HTMLElement) {
    this.rotulo = new Rotulo(aire);
    this.aire = aire;
    this.perfil = perfil;
    this.fin = Number(perfil.getAttribute('aria-valuemax') ?? 0);
  }

  get enMarcha(): boolean {
    return this.rodaje !== null;
  }

  get segundo(): number {
    return this.hacia ?? this.t;
  }

  /** Empieza desde la tecla. Devuelve `false` si aquí no se puede pintar en 3D. */
  async empezar(): Promise<boolean> {
    if (!(await this.levantar())) return false;
    this.corre = !this.quieto.matches;
    if (!this.corre) this.t = PARADAS[0]?.t ?? 0;
    this.seguir();
    return true;
  }

  /**
   * Tocar la imagen la para y dice qué es lo que se ha tocado. Con la película parada, tocar otra pieza la nombra; tocar
   * la misma, o donde no hay nada, la sigue.
   */
  tocar(x: number, y: number): void {
    const pieza = this.rodaje?.piezaEn(x, y) ?? null;
    if (pieza !== null && (this.corre || pieza !== this.nombrada)) {
      this.nombrada = pieza;
      this.corre = false;
      this.rotulo.poner(pieza, x, y);
      this.seguir();
      return;
    }
    this.alternar();
  }

  /** La para o la sigue. Con menos movimiento, pasa a la siguiente parada. */
  alternar(): void {
    this.callar();
    if (this.quieto.matches) {
      const siguiente = PARADAS.find(({ t }) => t > this.t + 0.01)?.t;
      if (siguiente === undefined) this.t = this.fin;
      else this.t = siguiente;
    } else this.corre = !this.corre;
    this.seguir();
  }

  async irA(segundo: number, enElPerfil: boolean): Promise<boolean> {
    if (!(await this.levantar())) return false;
    this.callar();
    this.enElPerfil = enElPerfil;
    this.hacia = limitar(segundo, 0, this.fin - 0.02);
    if (this.quieto.matches) this.t = this.hacia;
    this.seguir();
    return true;
  }

  dejarElPerfil(): void {
    this.enElPerfil = false;
    this.seguir();
  }

  /** La coge con la mano. Lo que devuelve la gira según se mueve el dedo, en píxeles. */
  coger(): (dx: number, dy: number) => void {
    const { gira, sube } = this.giro;
    this.callar();
    this.enLaMano = true;
    return (dx, dy) => {
      this.giro = {
        gira: limitar(gira - dx * GRADOS_POR_PIXEL, -TOPE.gira, TOPE.gira),
        sube: limitar(sube + dy * GRADOS_POR_PIXEL, -TOPE.sube, TOPE.sube),
      };
      this.seguir();
    };
  }

  private callar(): void {
    this.nombrada = null;
    this.rotulo.quitar();
  }

  soltar(): void {
    this.enLaMano = false;
    this.seguir();
  }

  /** La deja caer en su página en esos segundos. Termina cuando ya es papel. */
  posar(segundos = VUELTA): Promise<void> {
    const { rodaje } = this;
    if (rodaje === null) return Promise.resolve();
    this.callar();
    if (this.quieto.matches) {
      this.recoger();
      return Promise.resolve();
    }
    const pintar = rodaje.posar(this.t, this.giro);
    const funde = Math.min(FUNDIDO, segundos * 0.4);
    return new Promise((acabar) => {
      this.vuelta = {
        pintar,
        desde: performance.now(),
        dura: (segundos - funde) * 1000,
        funde: funde * 1000,
        acabar,
      };
      this.seguir();
    });
  }

  medir(): void {
    this.rodaje?.medir();
    this.seguir();
  }

  private async levantar(): Promise<boolean> {
    if (this.rodaje !== null) return true;
    const { montarRodaje } = await pedirRodaje();
    // A doble página o en una sola: la que se vea.
    const plancha = [...document.querySelectorAll<HTMLElement>('.paginas [data-plancha]')].find(
      ({ offsetWidth }) => offsetWidth > 0,
    );
    this.rodaje = plancha === undefined ? null : montarRodaje(this.aire, plancha);
    if (this.rodaje === null) return false;
    delete document.documentElement.dataset['contada'];
    this.apuntar(this.rodaje.poner(this.t, this.giro));
    // El lienzo ya tiene el dibujo cuando empieza a verse: ni un parpadeo.
    this.rodaje.pintarYa();
    this.impresas = [...document.querySelectorAll<HTMLElement>('.paginas .plancha')];
    this.relevar(this.quieto.matches ? 1 : 0);
    document.documentElement.dataset['rodando'] = '';
    return true;
  }

  private seguir(): void {
    if (this.rodaje !== null) this.pendiente ||= requestAnimationFrame(this.paso);
  }

  private readonly paso = (ahora: number): void => {
    this.pendiente = 0;
    const { rodaje } = this;
    if (rodaje === null) return;
    if (this.vuelta !== null) {
      this.volver(this.vuelta, ahora);
      return;
    }
    const dt = this.antes === 0 ? 1 / 60 : Math.min(0.05, (ahora - this.antes) / 1000);
    this.antes = ahora;
    // Mientras el grabado se funde con ella, la cámara espera.
    if (this.relevo === 1 || this.hacia !== null) this.avanzar(dt);
    const acaba = this.t >= this.fin;
    if (acaba) document.documentElement.dataset['contada'] = '';
    this.relevar(this.quieto.matches ? Number(!acaba) : this.relevo + (acaba ? -dt : dt) / FUNDIDO);
    if (this.relevo === 0) {
      this.recoger();
      return;
    }
    this.apuntar(rodaje.poner(Math.min(this.t, this.fin), this.giro));
    // Parada y sin que nadie la toque no gasta nada: el motor afina la imagen y se calla.
    if (this.corre || this.hacia !== null || this.relevo < 1) this.seguir();
    else this.antes = 0;
  };

  private avanzar(dt: number): void {
    if (this.hacia !== null) {
      this.t += (this.hacia - this.t) * (1 - Math.exp(-dt * 12));
      if (Math.abs(this.hacia - this.t) < 0.004) {
        this.t = this.hacia;
        if (!this.enElPerfil) this.hacia = null;
      }
    } else if (this.corre && !this.enLaMano) this.t += dt;
    // Al soltarla, la película vuelve a mandar en la cámara, poco a poco.
    if (this.corre && !this.enLaMano) {
      const queda = Math.exp(-dt * 4);
      this.giro = { gira: this.giro.gira * queda, sube: this.giro.sube * queda };
    }
  }

  private volver({ pintar, desde, dura, funde, acabar }: Vuelta, ahora: number): void {
    const pasado = ahora - desde;
    pintar(suave(limitar(pasado / dura, 0, 1)));
    this.relevar(Math.min(this.relevo, 1 - (pasado - dura) / funde));
    if (this.relevo > 0) {
      this.seguir();
      return;
    }
    this.recoger();
    acabar();
  }

  /** Reparte lo que se ve entre la película y el grabado que hay debajo. */
  private relevar(cuanto: number): void {
    this.relevo = limitar(cuanto, 0, 1);
    // Directamente en ellos: una propiedad en la raíz obligaría a recalcular el libro entero en cada imagen.
    this.aire.style.opacity = this.relevo.toFixed(3);
    for (const impresa of this.impresas) impresa.style.opacity = (1 - this.relevo).toFixed(3);
    document.documentElement.toggleAttribute('data-relevado', this.relevo === 1);
  }

  /** Quita el lienzo y deja el grabado. */
  private recoger(): void {
    this.callar();
    cancelAnimationFrame(this.pendiente);
    this.pendiente = 0;
    const { dataset } = document.documentElement;
    delete dataset['rodando'];
    delete dataset['relevado'];
    this.aire.style.opacity = '';
    for (const impresa of this.impresas) impresa.style.opacity = '';
    this.impresas = [];
    this.relevo = 0;
    this.rodaje?.retirar();
    this.rodaje = null;
    this.vuelta = null;
    this.hacia = null;
    this.corre = false;
    this.t = 0;
    this.antes = 0;
    this.giro = DE_FRENTE;
    this.apuntar(1);
  }

  /** Marca en el perfil por dónde va. */
  private apuntar(ancho: number): void {
    const { perfil, fin, t } = this;
    const texto = medida(ancho);
    const segundo = t.toFixed(0);
    perfil.style.setProperty('--recorrido', (fin > 0 ? limitar(t / fin, 0, 1) : 0).toFixed(4));
    perfil.style.setProperty('--hondura', `${(hondura(ancho) * 100).toFixed(2)}%`);
    // En una propiedad y no en el texto: si cambiara el contenido, el libro se volvería a componer en cada imagen.
    perfil.style.setProperty('--mide', `"${texto}"`);
    perfil.setAttribute('aria-valuenow', segundo);
    perfil.setAttribute('aria-valuetext', `Segundo ${segundo} de ${fin}: ${texto} de lado a lado`);
  }
}
