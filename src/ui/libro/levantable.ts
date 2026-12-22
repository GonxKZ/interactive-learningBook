/**
 * Lo que pasa al tocar una lámina.
 *
 * El motor se pide la primera vez que hace falta y pinta en una capa que cuelga de la página, encima del libro, para
 * que una pieza pueda salirse de su hoja. Hasta que ha pintado su primera imagen, que es la misma estampa, manda la
 * estampa: no hay ningún instante en blanco.
 *
 * Una lámina sin guion no se levanta: se señala la pieza y se lee su relato. Con la lámina quieta no se gasta nada.
 */
import { conPoses, impresa, viajar, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion, Parada, Trazado, Viaje, Vista } from '#dominio/libro/recorrido.ts';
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
/** Lo que se tarda, como poco, en ver lo que cambia de un paso de un caso al siguiente. */
const POR_PASO = 1100;
/** Al contar un caso, lo que se espera en cada paso: para llegar con la vista y para leer cada letra. */
const LECTURA = { alLlegar: 900, porLetra: 48 } as const;

/** Lo que espera la página antes de pasarse, menos una imagen. */
const PLAZO_AL_PASAR = 280;

const limitar = (x: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, x));

interface EnElAire {
  readonly escena: Escena;
  readonly capa: HTMLElement;
  readonly marco: HTMLElement;
  readonly hilo: SVGSVGElement;
  readonly rotulo: HTMLElement;
  montada: Montaje;
}

/** Un punto de la lámina: una parada de un camino. */
interface Sitio {
  /** El nombre del caso, o `null` si el camino es el de las piezas. */
  readonly caso: string | null;
  readonly parada: number;
}

class Levantable {
  private readonly raiz: HTMLElement;
  private readonly plancha: HTMLElement;
  private readonly relatos: readonly HTMLElement[];
  /** El texto del capítulo que va con la lámina. En una sola página ocupa el sitio de los relatos. */
  private readonly texto: HTMLElement | null;
  private readonly vuelta: HTMLButtonElement;
  private readonly dicho: HTMLElement;
  private guion: Guion | null = null;
  private poses: readonly Pose[] = [];
  private pidiendo: Promise<void> | null = null;
  private aire: EnElAire | null = null;
  private vista: Vista | null = null;
  private viaje: Viaje | null = null;
  private salida = 0;
  private cuadro = 0;
  /** Dónde se está o a dónde se va. `null`, en el papel. */
  private sitio: Sitio | null = null;
  private volviendo = false;
  /** De qué punto del camino a cuál va este viaje, y por dónde se anda. */
  private tramo: readonly [desde: number, hasta: number] = [0, 0];
  private avance = 0;
  private giro = { gira: 0, sube: 0 };
  /** Cambia cada vez que el lector toca algo: lo que se estuviera contando se calla. */
  private turno = 0;
  private senalada: string | null = null;
  private deshacerGiro: (ms: number) => void = () => undefined;
  private alLlegar: () => void = () => undefined;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
    this.plancha = pedir(raiz, '.plancha', HTMLElement);
    this.vuelta = pedir(raiz, '.vuelta', HTMLButtonElement);
    this.dicho = pedir(raiz, '.dicho', HTMLElement);
    this.relatos = [...raiz.querySelectorAll<HTMLElement>('.relato')];
    this.texto = raiz.querySelector<HTMLElement>('.texto');
    raiz.dataset['viva'] = '';
    this.ensenar(this.relatos[0]);
    this.dicho.textContent = '';
    this.plancha.addEventListener('pointerenter', () => void this.pedirMotor(), { once: true });
    this.vuelta.addEventListener('click', () => {
      this.darLaVuelta();
    });
    new ResizeObserver(() => {
      this.situar();
      this.medirRelato();
    }).observe(raiz);
    this.escuchar();
  }

  /** Va a una pieza, esté donde esté. De las que no se dibujan se lee su relato mirando la que tienen al lado. */
  async irA(pieza: string): Promise<void> {
    const turno = this.callar();
    const relato = this.relatos.find((uno) => uno.dataset['pieza'] === pieza);
    if (relato === undefined) return;
    this.raiz.dataset['contando'] = '';
    this.ensenar(relato);
    await this.pedirMotor();
    const seVe = relato.dataset['seVeEn'] ?? pieza;
    const parada = this.guion?.paradas.findIndex((una) => una.pieza === seVe) ?? -1;
    if (turno === this.turno && parada >= 0) await this.ir({ caso: null, parada });
  }

  /** Va a un paso de un caso. */
  async irAlPaso(caso: string, parada: number): Promise<void> {
    const relato = this.relatos.find((uno) => uno.dataset['casoDe'] === caso);
    if (relato === undefined) return;
    this.raiz.dataset['contando'] = '';
    this.ensenar(relato, parada);
    // Sin nada que levantar, se señala la pieza de la que habla el paso.
    const pieza = relato.querySelectorAll<HTMLElement>('[data-paso]')[parada]?.dataset['de'];
    if (this.guion === null && this.pidiendo === null) await this.pedirMotor();
    if (this.guion === null) this.senalar(pieza ?? null);
    await this.ir({ caso, parada });
  }

  /** Cuenta un caso entero, paso a paso, dando tiempo a leerlo. */
  async contar(caso: string): Promise<void> {
    const turno = this.callar();
    const relato = this.relatos.find((uno) => uno.dataset['casoDe'] === caso);
    const pasos = [...(relato?.querySelectorAll<HTMLElement>('[data-paso]') ?? [])];
    for (const [parada, paso] of pasos.entries()) {
      await this.irAlPaso(caso, parada);
      // A quien pide menos movimiento no se le mueve nada solo: pasa él.
      if (turno !== this.turno || prefiereMenosMovimiento()) return;
      const quieto = LECTURA.alLlegar + paso.textContent.length * LECTURA.porLetra;
      await new Promise((resolver) => setTimeout(resolver, quieto));
      if (turno !== this.turno) return;
    }
  }

  callar(): number {
    this.turno += 1;
    return this.turno;
  }

  /** Vuelve al papel. Se cumple cuando ya está impresa otra vez, y si pasa el plazo se recoge de golpe. */
  async posar(plazo = Infinity): Promise<void> {
    this.callar();
    if (this.aire === null) {
      this.dejarDeContar();
      return;
    }
    const llegada = this.ir(null);
    if (plazo === Infinity) return llegada;
    await Promise.race([llegada, new Promise((resolver) => setTimeout(resolver, plazo))]);
    if (!this.volviendo) return;
    cancelAnimationFrame(this.cuadro);
    this.cuadro = 0;
    this.viaje = null;
    this.recoger();
    this.alLlegar();
  }

  senalar(pieza: string | null): void {
    if (this.senalada === pieza) return;
    this.senalada = pieza;
    for (const grupo of this.plancha.querySelectorAll<SVGElement>('[data-pieza]')) {
      grupo.toggleAttribute('data-encendida', grupo.dataset['pieza'] === pieza);
    }
    this.destacar();
  }

  /** En el aire se destaca lo que se señala y, si no se señala nada, la pieza de la que se habla. */
  private destacar(): void {
    const suya = this.paradaDe(this.sitio)?.pieza;
    const cual = this.senalada ?? (suya === this.guion?.paradas[0]?.pieza ? undefined : suya);
    this.aire?.escena.destacar(cual === undefined ? [] : [cual]);
  }

  private trazadoDe({ caso }: Sitio): Trazado | undefined {
    return caso === null ? (this.guion ?? undefined) : this.guion?.casos[caso];
  }

  private paradaDe(sitio: Sitio | null): Parada | undefined {
    return sitio === null ? undefined : this.trazadoDe(sitio)?.paradas[sitio.parada];
  }

  private async ir(sitio: Sitio | null): Promise<void> {
    await this.pedirMotor();
    const { guion } = this;
    if (guion === null) return;
    if (this.aire === null && sitio !== null) this.aire = await this.despegar(guion);
    if (this.aire === null) return;

    const desde = this.vista ?? impresa(this.poses);
    const hasta =
      sitio === null
        ? impresa(this.poses)
        : vistaDe(sitio.parada, this.trazadoDe(sitio)?.paradas ?? [], this.poses);
    if (sitio !== null) {
      const seguido = this.sitio?.caso === sitio.caso;
      this.tramo = [seguido ? this.avance : sitio.parada, sitio.parada];
      this.sitio = sitio;
    } else this.tramo = [this.avance, this.avance];
    this.volviendo = sitio === null;
    this.destacar();

    const ocurreAlgo = this.sitio?.caso !== null && this.tramo[0] !== this.tramo[1];
    this.viaje = viajar(desde, hasta, ocurreAlgo ? POR_PASO : 0);
    const { duracion } = this.viaje;
    this.salida = performance.now() - (prefiereMenosMovimiento() ? duracion : 0);
    const { gira, sube } = this.giro;
    // Lo que el lector lo tenía girado se deshace por el camino.
    this.deshacerGiro = (ms) => {
      const queda = (1 - limitar(ms / Math.min(700, Math.max(1, duracion)), 0, 1)) ** 2;
      this.giro = { gira: gira * queda, sube: sube * queda };
    };
    this.alLlegar();
    const llegada = new Promise<void>((resolver) => {
      this.alLlegar = resolver;
    });
    if (this.cuadro === 0) this.cuadro = requestAnimationFrame(this.pintar);
    await llegada;
  }

  private pedirMotor(): Promise<void> {
    return (this.pidiendo ??= (async () => {
      const abrir = GUIONES[`/contenido/laminas/${this.raiz.dataset['lamina'] ?? ''}/guion.ts`];
      if (abrir === undefined) return;
      const [{ guion }] = await Promise.all([abrir(), import('#ui/motor/motor.ts')]);
      this.guion = guion;
    })());
  }

  /** La estampa que se ve: la del ancho del libro o la de una página estrecha. */
  private get estampa(): HTMLElement {
    const vistas = [...this.plancha.querySelectorAll<HTMLElement>('.vista')];
    return vistas.find((una) => una.offsetWidth > 0) ?? this.plancha;
  }

  private async despegar(guion: Guion): Promise<EnElAire | null> {
    const { abrirMotor } = await import('#ui/motor/motor.ts');
    // Dos toques seguidos: el primero ya la ha levantado.
    if (this.aire !== null) return this.aire;
    const motor = abrirMotor();
    if (motor === null) return null;
    const { ancho, estrecho } = guion.reposo;
    const montada = guion.montajeEn(0);
    const [, ...deDentro] = niveles(montada).map(({ pose }) => pose);
    this.poses = [this.estampa.dataset['como'] === 'estrecho' ? estrecho : ancho, ...deDentro];

    const capa = document.createElement('div');
    capa.className = 'capa-de-lamina';
    capa.setAttribute('aria-hidden', 'true');
    const marco = document.createElement('div');
    marco.className = 'marco';
    const hilo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    hilo.setAttribute('class', 'lineas');
    const rotulo = document.createElement('p');
    rotulo.className = 'rotulo';
    capa.append(marco, hilo, rotulo);
    // Hereda el color de su volumen aunque no cuelgue de su página.
    const volumen = this.raiz.closest<HTMLElement>('[data-volumen]')?.dataset['volumen'];
    if (volumen !== undefined) capa.dataset['volumen'] = volumen;
    document.body.append(capa);
    this.situar(capa);
    const escena = motor.montar(marco, conPoses(montada, this.poses), { margen: MARGEN });
    escena.fijar({ levanta: 0, materia: 0, despiece: 0 });
    escena.alPintar = () => {
      this.raiz.dataset['levantada'] = '';
      this.recortar();
      this.rotular();
    };
    this.vista = impresa(this.poses);
    return { escena, capa, marco, hilo, rotulo, montada };
  }

  /** La capa va encima de la estampa, en coordenadas del documento. */
  private situar(capa = this.aire?.capa): void {
    if (capa === undefined) return;
    const { left, top, width, height } = this.estampa.getBoundingClientRect();
    Object.assign(capa.style, {
      left: `${left + scrollX}px`,
      top: `${top + scrollY}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  }

  private readonly pintar = (ahora: number): void => {
    const { viaje, aire } = this;
    this.cuadro = 0;
    if (viaje === null || aire === null) return;
    const ms = Math.max(0, ahora - this.salida);
    const [a, b] = this.tramo;
    this.deshacerGiro(ms);
    this.vista = viaje.en(ms);
    this.avance = ms >= viaje.duracion ? b : a + (b - a) * viaje.parte(ms);
    this.poner(this.vista);
    if (ms < viaje.duracion) {
      this.cuadro = requestAnimationFrame(this.pintar);
      return;
    }
    this.viaje = null;
    if (this.volviendo) this.recoger();
    this.alLlegar();
  };

  private poner({ levanta, materia, hondura, despieces, poses }: Vista): void {
    const { aire, sitio } = this;
    if (aire === null || sitio === null) return;
    const toca = this.trazadoDe(sitio)?.montajeEn(this.avance) ?? aire.montada;
    const visto = conPoses(toca, poses);
    // Entre piezas, lo que cambia lo llevan los resortes. En un caso, cada instante trae ya sus números.
    if (toca !== aire.montada && sitio.caso === null) aire.escena.poner(visto, 'moviendo');
    aire.escena.poner(visto, 'de-golpe');
    aire.montada = toca;
    const foco = sitio.caso === null && sitio.parada > 0 ? 0.35 : 0;
    aire.escena.fijar({ levanta, materia, hondura, foco, ...this.giro });
    despieces.forEach((despiece, nivel) => {
      aire.escena.fijar({ nivel, despiece });
    });
    // De cerca, el dibujo se queda en su sitio de la página, dentro de un filete. Entero, puede volar por encima.
    const aumento = (this.poses[0]?.distancia ?? 1) / (poses[0]?.distancia ?? 1);
    const cerca = Math.max(limitar((aumento - 1.15) / 0.8, 0, 1), limitar(hondura * 3, 0, 1)) * levanta;
    aire.capa.style.setProperty('--cerca', cerca.toFixed(3));
  }

  /** Lo que el lienzo se sale de la lámina, que depende de lo que quede hasta el borde de la ventana. */
  private recortar(): void {
    const { aire } = this;
    const lienzo = aire?.marco.querySelector('canvas');
    if (aire === null || lienzo === null || lienzo === undefined) return;
    const { offsetTop: arriba, offsetLeft: izquierda, offsetWidth, offsetHeight } = lienzo;
    const fuera = {
      arriba: -arriba,
      izquierda: -izquierda,
      derecha: izquierda + offsetWidth - aire.capa.offsetWidth,
      abajo: arriba + offsetHeight - aire.capa.offsetHeight,
    };
    for (const [lado, cuanto] of Object.entries(fuera))
      aire.capa.style.setProperty(`--${lado}`, `${cuanto}px`);
  }

  private rotular(): void {
    const { aire } = this;
    if (aire === null) return;
    const parada = this.volviendo ? undefined : this.paradaDe(this.sitio);
    const quedan = this.viaje === null ? 0 : this.viaje.duracion - (performance.now() - this.salida);
    const cuanto = parada?.ancla === undefined ? 0 : limitar(1 - (quedan - 80) / 260, 0, 1);
    aire.hilo.style.opacity = String(cuanto);
    aire.rotulo.style.opacity = String(cuanto);
    if (parada?.ancla === undefined || cuanto === 0) return;
    const nombre = this.relatos.find((uno) => uno.dataset['pieza'] === parada.pieza)?.dataset['nombre'] ?? '';
    if (aire.rotulo.textContent !== nombre) aire.rotulo.textContent = nombre;
    const lienzo = aire.marco.querySelector('canvas');
    const { x: enX, y: enY } = aire.escena.enLienzo(parada.nivel, parada.ancla);
    const [x, y] = [enX + (lienzo?.offsetLeft ?? 0), enY + (lienzo?.offsetTop ?? 0)];
    const [ancho, alto] = [aire.marco.clientWidth, aire.marco.clientHeight];
    const [largo, cuerpo] = [aire.rotulo.offsetWidth, aire.rotulo.offsetHeight];
    // Hacia donde haya más sitio, y siempre dentro del filete.
    const lado = x < ancho / 2 ? -1 : 1;
    const salida = x + lado * Math.min(120, ancho * 0.12);
    const izquierda = limitar(lado < 0 ? salida - largo : salida, 10, ancho - largo - 10);
    const raya = limitar(y - alto * 0.2, cuerpo + 10, alto - 10);
    const d = `M${x} ${y}L${lado < 0 ? izquierda + largo : izquierda} ${raya}`;
    aire.rotulo.style.transform = `translate(${izquierda}px, ${raya - cuerpo}px)`;
    aire.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${x}" cy="${y}" r="3.4"/>`;
  }

  private recoger(): void {
    this.aire?.escena.retirar();
    this.aire?.capa.remove();
    this.aire = null;
    this.vista = null;
    this.sitio = null;
    this.avance = 0;
    this.volviendo = false;
    delete this.raiz.dataset['levantada'];
    this.dejarDeContar();
  }

  private dejarDeContar(): void {
    delete this.raiz.dataset['contando'];
    this.medirRelato();
  }

  /** Enseña un relato, y marca de quién es y por qué paso va. */
  private ensenar(relato: HTMLElement | undefined, paso = -1): void {
    if (relato === undefined) return;
    const nuevo = !relato.hasAttribute('data-presente');
    for (const uno of this.relatos) uno.toggleAttribute('data-presente', uno === relato);
    for (const boton of this.raiz.querySelectorAll<HTMLElement>('figcaption button')) {
      const { senala, caso } = boton.dataset;
      const suyo = senala === relato.dataset['pieza'] && caso === relato.dataset['casoDe'];
      marcar(boton, suyo ? 'true' : null);
    }
    const pasos = [...relato.querySelectorAll<HTMLElement>('[data-paso]')];
    pasos.forEach((boton, i) => {
      marcar(boton, i === paso ? 'step' : null);
    });
    if (nuevo) relato.scrollLeft = 0;
    this.medirRelato();
    const actual = pasos[paso];
    if (actual !== undefined) {
      const vuelta = this.unaVuelta(relato);
      relato.scrollLeft = Math.floor((actual.offsetLeft + 1) / vuelta) * vuelta;
    }
    this.dicho.textContent = actual?.textContent ?? relato.dataset['nombre'] ?? '';
  }

  private unaVuelta(relato: HTMLElement): number {
    return relato.clientWidth + (Number.parseFloat(getComputedStyle(relato).columnGap) || 0);
  }

  /** Lo que se está leyendo: el relato de la pieza o, en una sola página y en reposo, el texto del capítulo. */
  private get leyendo(): HTMLElement | undefined {
    const { texto, relatos } = this;
    const relato = relatos.find((uno) => uno.hasAttribute('data-presente'));
    return relato !== undefined && texto !== null && getComputedStyle(relato).visibility === 'hidden'
      ? texto
      : relato;
  }

  /** Si no cabe en sus columnas, sigue a la vuelta. */
  private medirRelato(): void {
    const { leyendo } = this;
    if (leyendo !== undefined) this.vuelta.hidden = leyendo.scrollWidth <= leyendo.clientWidth + 8;
  }

  private darLaVuelta(): void {
    const { leyendo } = this;
    if (leyendo === undefined) return;
    const siguiente = leyendo.scrollLeft + this.unaVuelta(leyendo);
    leyendo.scrollLeft = siguiente >= leyendo.scrollWidth - 8 ? 0 : siguiente;
  }

  /** Tocar una pieza lleva a ella; tocar la que ya se mira, a la siguiente; tocar el papel, al papel. Arrastrar gira. */
  private escuchar(): void {
    let desde: { x: number; y: number; gira: number; sube: number } | null = null;
    let girando = false;
    let mirando = 0;
    const piezaEn = ({ clientX, clientY, target }: PointerEvent): string | null => {
      if (this.aire !== null) return this.aire.escena.piezaEn(clientX, clientY)?.pieza ?? null;
      if (!(target instanceof Element)) return null;
      return target.closest<SVGElement>('[data-pieza]')?.dataset['pieza'] ?? null;
    };
    const sobreUnNombre = ({ target }: Event): boolean =>
      target instanceof Element && target.closest('button') !== null;

    this.plancha.addEventListener('pointerdown', (suceso) => {
      if (sobreUnNombre(suceso) || (this.aire === null && piezaEn(suceso) === null)) return;
      // Lo que empieza en una pieza es de la lámina: que no se pase la página.
      suceso.stopPropagation();
      this.callar();
      desde = { x: suceso.clientX, y: suceso.clientY, ...this.giro };
      girando = false;
    });
    this.plancha.addEventListener('pointermove', (suceso) => {
      if (desde === null) {
        if (sobreUnNombre(suceso) || suceso.pointerType === 'touch' || mirando !== 0) return;
        // Preguntar qué hay debajo cuesta: una vez por imagen como mucho.
        mirando = requestAnimationFrame(() => {
          mirando = 0;
          if (this.viaje === null) this.senalar(piezaEn(suceso));
        });
        return;
      }
      const [dx, dy] = [suceso.clientX - desde.x, suceso.clientY - desde.y];
      if (this.aire === null || (!girando && Math.hypot(dx, dy) < ARRASTRE)) return;
      if (!girando) this.plancha.setPointerCapture(suceso.pointerId);
      girando = true;
      this.giro = {
        gira: desde.gira - dx * GRADOS_POR_PIXEL,
        sube: limitar(desde.sube + dy * GRADOS_POR_PIXEL, -40, 40),
      };
      this.deshacerGiro = () => undefined;
      if (this.viaje === null && this.vista !== null) this.poner(this.vista);
    });
    this.plancha.addEventListener('pointerleave', () => {
      this.senalar(null);
    });
    this.plancha.addEventListener('pointerup', (suceso) => {
      const tocaba = desde !== null && !girando;
      desde = null;
      if (!tocaba) return;
      const pieza = piezaEn(suceso);
      const { sitio } = this;
      if (pieza === null) void this.posar();
      else if (sitio?.caso === null && this.paradaDe(sitio)?.pieza === pieza) {
        const siguiente = this.guion?.paradas[sitio.parada + 1]?.pieza;
        if (siguiente !== undefined) void this.irA(siguiente);
      } else void this.irA(pieza);
    });
    this.plancha.addEventListener('pointercancel', () => {
      desde = null;
    });
    document.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') void this.posar();
    });
  }
}

function marcar(boton: HTMLElement, como: 'true' | 'step' | null): void {
  if (como === null) boton.removeAttribute('aria-current');
  else boton.setAttribute('aria-current', como);
}

function pedir<Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la lámina`);
}

/** El aviso de que se va a pasar la página, con sitio para pedir que espere. */
interface AntesDePasar {
  readonly esperar: (promesa: Promise<void>) => void;
}

function esperar(suceso: CustomEvent<AntesDePasar>, promesa: Promise<void>): void {
  suceso.detail.esperar(promesa);
}

/** Lo que se puede tocar fuera del dibujo: nombres, palabras del texto, casos y sus pasos. */
function atender(lamina: Levantable, palabra: HTMLElement): void {
  const { senala, caso } = palabra.dataset;
  if (senala !== undefined) {
    for (const entra of ['pointerenter', 'focus'])
      palabra.addEventListener(entra, () => {
        lamina.senalar(senala);
      });
    for (const sale of ['pointerleave', 'blur'])
      palabra.addEventListener(sale, () => {
        lamina.senalar(null);
      });
    palabra.addEventListener('click', () => void lamina.irA(senala));
    return;
  }
  if (caso !== undefined) {
    palabra.addEventListener('click', () => void lamina.contar(caso));
    return;
  }
  const relato = palabra.closest<HTMLElement>('[data-caso-de]');
  const puesto = [...(relato?.querySelectorAll('[data-paso]') ?? [])].indexOf(palabra);
  palabra.addEventListener('click', () => {
    lamina.callar();
    void lamina.irAlPaso(relato?.dataset['casoDe'] ?? '', puesto);
  });
}

export function prepararLevantables(): void {
  for (const raiz of document.querySelectorAll<HTMLElement>('.levantable:not([data-viva])')) {
    const lamina = new Levantable(raiz);
    for (const palabra of document.querySelectorAll<HTMLElement>('[data-senala], [data-caso], [data-paso]')) {
      const suLamina = palabra.closest('.levantable');
      if (suLamina === null || suLamina === raiz) atender(lamina, palabra);
    }
    // El aviso se da en el libro y no sube de ahí.
    raiz.closest('[data-libro]')?.addEventListener('libro:antes-de-pasar', (suceso) => {
      if (suceso instanceof CustomEvent) esperar(suceso, lamina.posar(PLAZO_AL_PASAR));
    });
  }
}
