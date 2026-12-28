/**
 * El pase de la película: qué segundo toca, si corre o está parada, por dónde la gira la mano y cómo vuelve al papel.
 * El motor y la película se piden aquí, la primera vez que hacen falta.
 */
import { hondura, medida } from './escala.ts';
import { PARADAS } from './paradas.ts';
import type { Arranque, Giro, Rodaje } from './rodaje.ts';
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
  readonly acabada: PromiseWithResolvers<void>;
  /** Vuelve porque se va a pasar la página. */
  readonly sePasa: boolean;
}

export class Pase {
  private readonly aire: HTMLElement;
  private readonly perfil: HTMLElement;
  private readonly fin: number;
  /** Entre qué segundos llena la página. Fuera de ahí se está fundiendo con el papel, y no se para. */
  private readonly enElAire: readonly [number, number];
  private readonly quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  private rodaje: Rodaje | null = null;
  /** El que se está preparando, y cómo acaba. */
  private enCamino: Rodaje | null = null;
  private llega: Promise<Arranque> | null = null;
  /** Cuántas veces se ha recogido: lo que se pidió antes de la última ya no vale. */
  private recogidas = 0;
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
    const [desde = 0, hasta = this.fin] = (perfil.dataset['enElAire'] ?? '').split(' ').map(Number);
    this.enElAire = [desde, hasta];
  }

  /** Desde que se pide hasta que vuelve a ser papel. */
  get enMarcha(): boolean {
    return this.rodaje !== null || this.llega !== null;
  }

  get segundo(): number {
    return this.hacia ?? this.t;
  }

  /** Empieza desde la tecla. Devuelve `false` si aquí no se puede pintar en 3D. */
  async empezar(): Promise<boolean> {
    const como = await this.levantar();
    if (como !== 'listo') return como === 'retirado';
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

  /** Devuelve `false` si aquí no se puede pintar en 3D. */
  async irA(segundo: number, enElPerfil: boolean): Promise<boolean> {
    const { vuelta } = this;
    if (vuelta !== null) {
      if (vuelta.sePasa) return true;
      // Estaba volviendo al papel: sale otra vez en cuanto llegue.
      await vuelta.acabada.promise;
    }
    this.callar();
    // Se apunta antes de esperar: mientras se prepara, el dedo puede haberse ido ya a otro sitio o haberse levantado.
    this.enElPerfil = enElPerfil && vuelta === null;
    this.hacia = limitar(segundo, ...this.enElAire);
    const como = await this.levantar();
    if (como !== 'listo') return como === 'retirado';
    if (this.quieto.matches) this.t = this.hacia;
    this.seguir();
    return true;
  }

  dejarElPerfil(): void {
    this.enElPerfil = false;
    this.seguir();
  }

  /**
   * La coge con la mano. Lo que devuelve la gira según se mueve el dedo, en píxeles, hasta que la película se recoja: con
   * el dedo todavía puesto, la siguiente empezaría girada.
   */
  coger(): (dx: number, dy: number) => void {
    const { gira, sube } = this.giro;
    const { recogidas } = this;
    this.callar();
    this.enLaMano = true;
    return (dx, dy) => {
      if (recogidas !== this.recogidas) return;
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
    const { rodaje, vuelta } = this;
    if (rodaje === null) {
      this.recoger();
      return Promise.resolve();
    }
    this.callar();
    if (this.quieto.matches) {
      this.recoger();
      return Promise.resolve();
    }
    const ahora = performance.now();
    const funde = Math.min(FUNDIDO, segundos * 0.4) * 1000;
    const dura = segundos * 1000 - funde;
    const acabada = vuelta?.acabada ?? Promise.withResolvers();
    if (vuelta === null) {
      const pintar = rodaje.posar(this.t, this.giro);
      this.vuelta = { pintar, desde: ahora, dura, funde, acabada, sePasa: segundos < VUELTA };
    } else if (dura < vuelta.dura) {
      // Ya estaba volviendo, y ahora corre prisa: sigue desde donde va, más deprisa.
      const hecho = limitar((ahora - vuelta.desde) / vuelta.dura, 0, 1);
      this.vuelta = { ...vuelta, desde: ahora - hecho * dura, dura, funde, sePasa: true };
    }
    this.seguir();
    return acabada.promise;
  }

  medir(): void {
    // Al girar un teléfono cambia de lámina: aquella de la que salió la película ya no está, y no hay a dónde volver.
    const seHaIdo = [this.enCamino, this.rodaje].some((uno) => uno?.medir() === false);
    if (seHaIdo) this.recoger();
    else this.seguir();
  }

  private levantar(): Promise<Arranque> {
    if (this.rodaje !== null) return Promise.resolve('listo');
    return (this.llega ??= this.preparar());
  }

  private async preparar(): Promise<Arranque> {
    // La tecla se queda hundida mientras tanto. Casi siempre está ya todo a punto y no llega a verse.
    document.documentElement.dataset['pulsada'] = '';
    const { recogidas } = this;
    // Con la página abierta desde antes de que se publicara otra versión, el archivo ya no está donde se le busca.
    const guion = await pedirRodaje().catch(() => null);
    if (recogidas !== this.recogidas) return 'retirado';
    // A doble página o en una sola: la que se vea.
    const plancha = [...document.querySelectorAll<HTMLElement>('.paginas [data-plancha]')].find(
      ({ offsetWidth }) => offsetWidth > 0,
    );
    const alPerder = (): void => {
      this.recoger();
    };
    const rodaje =
      guion === null || plancha === undefined ? null : guion.montarRodaje(this.aire, plancha, alPerder);
    if (rodaje === null) {
      this.recoger();
      return 'perdido';
    }
    this.enCamino = rodaje;
    const como = await rodaje.listo;
    if (como === 'listo') this.estrenar(rodaje);
    return como;
  }

  /** El motor ya puede: el lienzo toma el sitio del grabado, con el mismo dibujo. */
  private estrenar(rodaje: Rodaje): void {
    this.enCamino = null;
    this.llega = null;
    this.rodaje = rodaje;
    const { dataset } = document.documentElement;
    delete dataset['pulsada'];
    delete dataset['contada'];
    this.apuntar(rodaje.poner(this.t, this.giro));
    // Ya pintado cuando empieza a verse: ni un parpadeo.
    rodaje.pintarYa();
    this.impresas = [...document.querySelectorAll<HTMLElement>('.paginas .plancha')];
    this.relevar(this.quieto.matches ? 1 : 0);
    dataset['rodando'] = '';
  }

  private seguir(): void {
    if (this.rodaje !== null) this.pendiente ||= requestAnimationFrame(this.paso);
  }

  private readonly paso = (ahora: number): void => {
    this.pendiente = 0;
    const { rodaje } = this;
    if (rodaje === null) return;
    if (this.vuelta !== null) {
      this.volver(rodaje, this.vuelta, ahora);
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
    // Con la tarjeta ocupada no se compone otra imagen, que no llegaría a verse: se pone la que toque cuando acabe.
    const tarde = rodaje.vaTarde();
    if (!tarde) this.apuntar(rodaje.poner(Math.min(this.t, this.fin), this.giro));
    // Parada y sin que nadie la toque no gasta nada: el motor afina la imagen y se calla.
    if (this.corre || this.hacia !== null || this.relevo < 1 || tarde) this.seguir();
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

  private volver(rodaje: Rodaje, { pintar, desde, dura, funde, acabada }: Vuelta, ahora: number): void {
    const pasado = ahora - desde;
    if (!rodaje.vaTarde()) pintar(suave(limitar(pasado / dura, 0, 1)));
    this.relevar(Math.min(this.relevo, 1 - (pasado - dura) / funde));
    if (this.relevo > 0) {
      this.seguir();
      return;
    }
    this.recoger();
    acabada.resolve();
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
    delete dataset['pulsada'];
    delete dataset['rodando'];
    delete dataset['relevado'];
    this.aire.style.opacity = '';
    for (const impresa of this.impresas) impresa.style.opacity = '';
    this.impresas = [];
    this.relevo = 0;
    this.recogidas += 1;
    this.llega = null;
    const suyos = [this.rodaje, this.enCamino];
    this.rodaje = null;
    this.enCamino = null;
    for (const uno of suyos) uno?.retirar();
    this.vuelta = null;
    this.hacia = null;
    this.enElPerfil = false;
    this.corre = false;
    this.enLaMano = false;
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
