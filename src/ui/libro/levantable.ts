/**
 * Lo que pasa al tocar una lámina.
 *
 * El motor se pide la primera vez que hace falta y pinta en una capa que cuelga de la página, encima del libro, para
 * que una pieza pueda salirse de su hoja. Hasta que ha pintado su primera imagen, que es la misma estampa, manda la
 * estampa: no hay ningún instante en blanco.
 *
 * Con la lámina quieta no se gasta nada.
 */
import { conPoses, impresa, viajar, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion, Viaje, Vista } from '#dominio/libro/recorrido.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Pose } from '#dominio/montaje/montaje.ts';
import type { Escena } from '#ui/motor/motor.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';

const GUIONES = import.meta.glob<{ guion: Guion }>('/contenido/laminas/*/guion.ts');
/** Píxeles que hay que mover el dedo para que sea girar y no tocar. */
const ARRASTRE = 6;
const GRADOS_POR_PIXEL = 0.3;
/** Lo que sobresale el lienzo de la lámina por cada lado, en veces su tamaño. */
const MARGEN = 0.3;
const EN_EL_PAPEL = -1;

const limitar = (x: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, x));

interface EnElAire {
  readonly escena: Escena;
  readonly capa: HTMLElement;
  readonly marco: HTMLElement;
  readonly hilo: SVGSVGElement;
  readonly rotulo: HTMLElement;
  montada: Montaje;
}

class Levantable {
  private readonly plancha: HTMLElement;
  private readonly relatos: readonly HTMLElement[];
  private readonly caja: HTMLElement;
  private readonly vuelta: HTMLButtonElement;
  private guion: Guion | null = null;
  private poses: readonly Pose[] = [];
  private pidiendo: Promise<void> | null = null;
  private aire: EnElAire | null = null;
  private vista: Vista | null = null;
  private viaje: Viaje | null = null;
  private salida = 0;
  private cuadro = 0;
  private parada = EN_EL_PAPEL;
  private giro = { gira: 0, sube: 0 };

  constructor(private readonly raiz: HTMLElement) {
    this.plancha = pedir(raiz, '.plancha', HTMLElement);
    this.caja = pedir(raiz, '.relatos', HTMLElement);
    this.vuelta = pedir(raiz, '.vuelta', HTMLButtonElement);
    this.relatos = [...raiz.querySelectorAll<HTMLElement>('.relato')];
    raiz.dataset['viva'] = '';
    this.contar(0);
    this.plancha.addEventListener('pointerenter', () => void this.pedirMotor(), { once: true });
    this.vuelta.addEventListener('click', () => this.pasarHoja());
    new ResizeObserver(() => {
      this.situar();
      this.medirRelato();
    }).observe(raiz);
    this.tocar();
  }

  /** Va a la parada de una pieza, esté donde esté. */
  irA(pieza: string): void {
    const parada = this.relatos.findIndex((relato) => relato.dataset['pieza'] === pieza);
    if (parada >= 0) void this.ir(parada);
  }

  /** Vuelve al papel. Se cumple cuando ya está impresa otra vez. */
  async posar(): Promise<void> {
    if (this.aire !== null) await this.ir(EN_EL_PAPEL);
  }

  senalar(pieza: string | null): void {
    for (const grupo of this.plancha.querySelectorAll<SVGGElement>('.estampa g[data-pieza]')) {
      grupo.toggleAttribute('data-encendida', grupo.dataset['pieza'] === pieza);
    }
    this.destacar(pieza);
  }

  private destacar(pieza: string | null): void {
    const suya = this.parada > 0 ? this.guion?.paradas[this.parada]?.pieza : undefined;
    const cual = pieza ?? suya;
    this.aire?.escena.destacar(cual === undefined ? [] : [cual]);
  }

  private async ir(parada: number): Promise<void> {
    await this.pedirMotor();
    const { guion } = this;
    if (guion === null) return;
    this.contar(Math.max(0, parada));
    this.aire ??= parada === EN_EL_PAPEL ? null : await this.despegar(guion);
    if (this.aire === null) return;
    this.parada = parada;
    this.destacar(null);
    const desde = this.vista ?? impresa(this.poses);
    const hasta = parada === EN_EL_PAPEL ? impresa(this.poses) : vistaDe(parada, guion.paradas, this.poses);
    this.viaje = viajar(desde, hasta);
    this.salida = performance.now() - (prefiereMenosMovimiento() ? this.viaje.duracion : 0);
    const giro = this.giro;
    const { duracion } = this.viaje;
    if (this.cuadro === 0) this.cuadro = requestAnimationFrame(this.pintar);
    // Lo que el lector lo tenía girado se deshace por el camino.
    this.deshacerGiro = (ms): void => {
      const queda = 1 - limitar(ms / Math.min(700, duracion), 0, 1);
      this.giro = { gira: giro.gira * queda * queda, sube: giro.sube * queda * queda };
    };
    await new Promise<void>((resolver) => {
      this.alLlegar = resolver;
    });
  }

  private deshacerGiro: (ms: number) => void = () => undefined;
  private alLlegar: () => void = () => undefined;

  private pedirMotor(): Promise<void> {
    return (this.pidiendo ??= (async (): Promise<void> => {
      const nombre = this.raiz.dataset['lamina'] ?? '';
      const [modulo] = await Promise.all([
        GUIONES[`/contenido/laminas/${nombre}/guion.ts`]?.(),
        import('#ui/motor/motor.ts'),
      ]);
      const guion = modulo?.guion ?? null;
      if (guion === null) return;
      this.guion = guion;
      this.poses = niveles(guion.montajeEn(0)).map(({ pose }, nivel) =>
        nivel === 0 ? (guion.reposo ?? pose) : pose,
      );
    })());
  }

  private async despegar(guion: Guion): Promise<EnElAire | null> {
    const { abrirMotor } = await import('#ui/motor/motor.ts');
    const motor = abrirMotor();
    if (motor === null) return null;
    const capa = document.createElement('div');
    capa.className = 'capa-de-lamina';
    const marco = document.createElement('div');
    marco.className = 'marco';
    const hilo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    hilo.setAttribute('class', 'lineas');
    const rotulo = document.createElement('p');
    rotulo.className = 'rotulo';
    capa.append(marco, hilo, rotulo);
    capa.setAttribute('aria-hidden', 'true');
    // Hereda el color de su volumen aunque no cuelgue de su página.
    const volumen = this.raiz.closest<HTMLElement>('[data-volumen]')?.dataset['volumen'];
    if (volumen !== undefined) capa.dataset['volumen'] = volumen;
    document.body.append(capa);
    this.situar(capa);
    const montada = guion.montajeEn(0);
    const escena = motor.montar(marco, conPoses(montada, this.poses), { margen: MARGEN });
    escena.fijar({ levanta: 0, materia: 0, despiece: 0 });
    escena.alPintar = () => {
      this.raiz.dataset['levantada'] = '';
      const lienzo = marco.querySelector('canvas');
      // Lo que el lienzo se sale de la lámina por los lados, que depende de lo que quede hasta el borde de la ventana.
      if (lienzo !== null) capa.style.setProperty('--borde-x', `${-lienzo.offsetLeft}px`);
      this.rotular();
    };
    this.vista = impresa(this.poses);
    return { escena, capa, marco, hilo, rotulo, montada };
  }

  /** La capa va encima de la plancha, en coordenadas del documento: si algo se desplaza, se desplaza con él. */
  private situar(capa = this.aire?.capa): void {
    if (capa === undefined) return;
    const { left, top, width, height } = this.plancha.getBoundingClientRect();
    Object.assign(capa.style, {
      left: `${left + scrollX}px`,
      top: `${top + scrollY}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  }

  private readonly pintar = (ahora: number): void => {
    const { viaje, aire, guion } = this;
    this.cuadro = 0;
    if (viaje === null || aire === null || guion === null) return;
    const ms = Math.max(0, ahora - this.salida);
    this.deshacerGiro(ms);
    this.vista = viaje.en(ms);
    this.poner(this.vista);
    if (ms < viaje.duracion) {
      this.cuadro = requestAnimationFrame(this.pintar);
      return;
    }
    this.viaje = null;
    if (this.parada === EN_EL_PAPEL) this.recoger();
    this.alLlegar();
  };

  private poner({ levanta, materia, hondura, despieces, poses }: Vista): void {
    const { aire, guion } = this;
    if (aire === null || guion === null) return;
    const toca = guion.montajeEn(Math.max(0, this.parada));
    // Al cambiar de estado los sólidos van con sus resortes. La cámara va siempre donde dice el viaje.
    aire.escena.poner(conPoses(toca, poses), toca === aire.montada ? 'de-golpe' : 'moviendo');
    aire.montada = toca;
    aire.escena.fijar({ levanta, materia, hondura, ...this.giro, foco: this.parada > 0 ? 0.4 : 0 });
    despieces.forEach((despiece, nivel) => aire.escena.fijar({ nivel, despiece }));
    // De cerca, el dibujo se queda en su sitio de la página y no tapa el texto. Entero y levantado, puede salirse.
    const aumento = (this.poses[0]?.distancia ?? 1) / (poses[0]?.distancia ?? 1);
    aire.capa.style.setProperty(
      '--cerca',
      String(Math.max(limitar((aumento - 1.15) / 0.8, 0, 1), limitar(hondura * 3, 0, 1))),
    );
  }

  private rotular(): void {
    const { aire, guion, vista } = this;
    if (aire === null || guion === null || vista === null) return;
    const parada = guion.paradas[this.parada];
    const quedan = this.viaje === null ? 0 : this.viaje.duracion - (performance.now() - this.salida);
    const cuanto = parada === undefined ? 0 : limitar(1 - (quedan - 80) / 260, 0, 1);
    aire.hilo.style.opacity = String(cuanto);
    aire.rotulo.style.opacity = String(cuanto);
    if (parada === undefined || cuanto === 0) return;
    const { x: enX, y: enY } = aire.escena.enLienzo(
      parada.nivel,
      parada.ancla ?? vista.poses[parada.nivel]?.mira ?? [0, 0, 0],
    );
    const lienzo = aire.marco.querySelector('canvas');
    const [x, y] = [enX + (lienzo?.offsetLeft ?? 0), enY + (lienzo?.offsetTop ?? 0)];
    const [ancho, alto] = [aire.marco.clientWidth, aire.marco.clientHeight];
    const nombre = this.relatos[this.parada]?.querySelector('h3')?.dataset['nombre'] ?? '';
    if (aire.rotulo.textContent !== nombre) aire.rotulo.textContent = nombre;
    const largo = aire.rotulo.offsetWidth;
    const cuerpo = aire.rotulo.offsetHeight;
    const lado = x < ancho / 2 ? -1 : 1;
    const salida = x + lado * Math.min(110, ancho * 0.09);
    const izquierda = limitar(lado < 0 ? salida - largo : salida, 0, ancho - largo);
    const raya = limitar(y - alto * 0.12, cuerpo, alto);
    const d = `M${x} ${y}L${lado < 0 ? izquierda + largo : izquierda} ${raya}H${lado < 0 ? izquierda : izquierda + largo}`;
    aire.rotulo.style.transform = `translate(${izquierda}px, ${raya - cuerpo}px)`;
    aire.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${x}" cy="${y}" r="3.4"/>`;
  }

  private recoger(): void {
    this.aire?.escena.retirar();
    this.aire?.capa.remove();
    this.aire = null;
    this.vista = null;
    delete this.raiz.dataset['levantada'];
  }

  /** Enseña el relato de una parada y marca por dónde va el hilo. */
  private contar(parada: number): void {
    this.relatos.forEach((relato, i) => relato.toggleAttribute('data-presente', i === parada));
    this.raiz.querySelectorAll('.hilo-de-paradas button').forEach((boton, i) => {
      if (i === parada) boton.setAttribute('aria-current', 'step');
      else boton.removeAttribute('aria-current');
    });
    this.medirRelato();
  }

  /** Si el relato no cabe en sus columnas, sigue a la vuelta. */
  private medirRelato(): void {
    const relato = this.relatos.find((uno) => uno.hasAttribute('data-presente'));
    if (relato === undefined) return;
    relato.scrollLeft = 0;
    this.vuelta.hidden = relato.scrollWidth <= relato.clientWidth + 8;
  }

  private pasarHoja(): void {
    const relato = this.relatos.find((uno) => uno.hasAttribute('data-presente'));
    if (relato === undefined) return;
    const hueco = Number.parseFloat(getComputedStyle(relato).columnGap) || 0;
    const siguiente = relato.scrollLeft + relato.clientWidth + hueco;
    relato.scrollLeft = siguiente >= relato.scrollWidth - 8 ? 0 : siguiente;
  }

  /** Tocar una pieza lleva a ella; tocar la que ya se mira, a la siguiente; tocar el papel, al papel. Arrastrar gira. */
  private tocar(): void {
    let desde: { x: number; y: number; gira: number; sube: number } | null = null;
    let girando = false;
    const piezaEn = (suceso: PointerEvent): string | null => {
      if (this.aire !== null) return this.aire.escena.piezaEn(suceso.clientX, suceso.clientY)?.pieza ?? null;
      const { target } = suceso;
      return target instanceof Element
        ? (target.closest<SVGElement>('g[data-pieza]')?.dataset['pieza'] ?? null)
        : null;
    };
    const sobreUnNombre = ({ target }: Event): boolean =>
      target instanceof Element && target.closest('button') !== null;
    this.plancha.addEventListener('pointerdown', (suceso) => {
      if (sobreUnNombre(suceso) || (this.aire === null && piezaEn(suceso) === null)) return;
      // Lo que empieza en una pieza es de la lámina: que no se pase la página.
      suceso.stopPropagation();
      desde = { x: suceso.clientX, y: suceso.clientY, ...this.giro };
      girando = false;
      this.plancha.setPointerCapture(suceso.pointerId);
    });
    this.plancha.addEventListener('pointermove', (suceso) => {
      if (desde === null) {
        if (this.aire === null && !sobreUnNombre(suceso)) this.senalar(piezaEn(suceso));
        return;
      }
      const [dx, dy] = [suceso.clientX - desde.x, suceso.clientY - desde.y];
      if (this.aire === null || (!girando && Math.hypot(dx, dy) < ARRASTRE)) return;
      girando = true;
      this.giro = {
        gira: desde.gira - dx * GRADOS_POR_PIXEL,
        sube: limitar(desde.sube + dy * GRADOS_POR_PIXEL, -40, 40),
      };
      this.deshacerGiro = () => undefined;
      if (this.viaje === null && this.vista !== null) this.poner(this.vista);
    });
    this.plancha.addEventListener('pointerleave', () => {
      if (this.aire === null) this.senalar(null);
    });
    this.plancha.addEventListener('pointerup', (suceso) => {
      const tocaba = desde !== null && !girando;
      desde = null;
      if (!tocaba) return;
      const pieza = piezaEn(suceso);
      const actual = this.guion?.paradas[this.parada]?.pieza;
      if (pieza === null) void this.posar();
      else if (this.aire !== null && pieza === actual)
        void this.ir(Math.min(this.parada + 1, this.relatos.length - 1));
      else this.irA(pieza);
    });
    this.plancha.addEventListener('pointercancel', () => {
      desde = null;
    });
    document.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') void this.posar();
    });
  }
}

function pedir<Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la lámina`);
}

/** El aviso de que se va a pasar la página, con sitio para pedir que espere. Lo manda el equipo Página. */
interface AntesDePasar {
  readonly esperar: (promesa: Promise<void>) => void;
}

export function prepararLevantables(): void {
  for (const raiz of document.querySelectorAll<HTMLElement>('.levantable:not([data-viva])')) {
    const lamina = new Levantable(raiz);
    for (const palabra of document.querySelectorAll<HTMLElement>('[data-senala]')) {
      if (palabra.closest('.levantable') !== null && palabra.closest('.levantable') !== raiz) continue;
      const pieza = palabra.dataset['senala'] ?? '';
      palabra.addEventListener('pointerenter', () => lamina.senalar(pieza));
      palabra.addEventListener('pointerleave', () => lamina.senalar(null));
      palabra.addEventListener('focus', () => lamina.senalar(pieza));
      palabra.addEventListener('blur', () => lamina.senalar(null));
      palabra.addEventListener('click', () => lamina.irA(pieza));
    }
    document.addEventListener('libro:antes-de-pasar', (suceso) => {
      if (suceso instanceof CustomEvent) esperar(suceso, lamina.posar());
    });
  }
}

function esperar(suceso: CustomEvent<AntesDePasar>, promesa: Promise<void>): void {
  suceso.detail.esperar(promesa);
}
