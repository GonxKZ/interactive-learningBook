/**
 * Lo que pasa al tocar una ilustración.
 *
 * La lámina se levanta y toma la ventana. Para que no haya ningún salto, el escenario empieza midiendo lo que la
 * estampa y encima de ella, y crece desde ahí; el pie sube con él y la página se aleja. Todo sale de un número, el
 * avance: se mueve con los botones, con la regla, con las flechas o con la rueda, y siempre se puede dar la vuelta.
 *
 * El motor se pide la primera vez que hace falta. Hasta que ha pintado su primera imagen manda la estampa, así que no
 * hay ningún instante en blanco.
 */
import { acercar, paradaCercana } from '#dominio/libro/avance.ts';
import type { Marcha } from '#dominio/libro/avance.ts';
import { vistaEn } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Pose, V3 } from '#dominio/montaje/montaje.ts';
import type { Escena } from '#ui/motor/motor.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';

const GUIONES = import.meta.glob<{ guion: Guion }>('/contenido/laminas/*/guion.ts');
/** Píxeles que hay que mover el dedo para que sea girar y no tocar. */
const ARRASTRE = 6;
const GRADOS_POR_PIXEL = 0.3;
/** Píxeles de rueda que lleva pasar de una parada a la siguiente. */
const RUEDA_POR_PARADA = 520;
const ESPERA_DE_LA_RUEDA = 170;
/** Bajar de un nivel a otro dura más que cambiar de pieza: hay más camino. */
const LENTITUD_AL_BAJAR = 1.9;

interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}
const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;
const limitar = (x: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, x));
const suave = (t: number): number => t * t * (3 - 2 * t);

/** El mismo montaje visto desde otras cámaras, una por nivel. Los sólidos son los mismos objetos. */
function conPoses(montaje: Montaje, poses: readonly Pose[], nivel = 0): Montaje {
  const { dentro } = montaje;
  return {
    ...montaje,
    pose: poses[nivel] ?? montaje.pose,
    ...(dentro === undefined ? {} : { dentro: { ...dentro, montaje: conPoses(dentro.montaje, poses, nivel + 1) } }),
  };
}

/** Lo que solo existe con la lámina abierta. */
class Escenario {
  readonly raiz = document.createElement('div');
  readonly marco = document.createElement('div');
  private readonly rotulo = document.createElement('p');
  private readonly hilo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private readonly hueco = document.createElement('div');
  private readonly resto: readonly HTMLElement[];
  private estampa: Rectangulo = { x: 0, y: 0, ancho: 1, alto: 1 };
  private pieEnLaPagina: Rectangulo = { x: 0, y: 0, ancho: 1, alto: 1 };

  constructor(
    private readonly plancha: HTMLElement,
    private readonly pie: HTMLElement,
  ) {
    this.raiz.className = 'escenario';
    this.raiz.setAttribute('role', 'dialog');
    this.raiz.setAttribute('aria-modal', 'true');
    this.marco.className = 'marco';
    this.rotulo.className = 'rotulo';
    this.rotulo.setAttribute('aria-hidden', 'true');
    this.hilo.setAttribute('class', 'hilo');
    this.hilo.setAttribute('aria-hidden', 'true');
    this.raiz.append(this.marco, this.hilo, this.rotulo);
    this.resto = [...document.body.children].filter((hijo) => hijo instanceof HTMLElement);
    this.medir();
    this.hueco.style.blockSize = `${this.pieEnLaPagina.alto}px`;
    this.hueco.className = 'hueco-del-pie';
    pie.replaceWith(this.hueco);
    this.raiz.append(pie);
    document.body.append(this.raiz);
    document.documentElement.toggleAttribute('data-lamina-abierta', true);
    for (const hijo of this.resto) hijo.inert = true;
  }

  /** Dónde están la estampa y el pie con la página en su sitio. */
  medir(): void {
    for (const hijo of this.resto ?? []) hijo.style.transform = '';
    this.estampa = medidas(this.plancha);
    this.pieEnLaPagina = medidas(this.hueco.isConnected ? this.hueco : this.pie);
  }

  /** Coloca todo para un avance: 0, encima de la página; 1, la ventana entera. */
  colocar(crece: number, dentro: number): void {
    const s = suave(crece);
    const [vw, vh] = [document.documentElement.clientWidth, innerHeight];
    const pie = this.pieEnLaPagina;
    const altoDelPie = this.pie.offsetHeight;
    const arribaDelPie = vh - altoDelPie - 12;
    const { x, y, ancho, alto } = this.estampa;
    Object.assign(this.marco.style, {
      left: `${mezcla(x, 0, s)}px`,
      top: `${mezcla(y, 0, s)}px`,
      width: `${mezcla(ancho, vw, s)}px`,
      height: `${mezcla(alto, arribaDelPie, s)}px`,
    });
    Object.assign(this.pie.style, {
      left: `${pie.x}px`,
      width: `${pie.ancho}px`,
      transform: `translateY(${mezcla(pie.y, arribaDelPie, s)}px)`,
    });
    const quedan = (1 - 0.86 * s) * (1 - Math.min(1, dentro * 2));
    for (const hijo of this.resto) {
      hijo.style.transformOrigin = `50% ${scrollY + vh / 2 - hijo.offsetTop}px`;
      hijo.style.transform = s === 0 ? '' : `scale(${1 - 0.1 * s})`;
      hijo.style.opacity = s === 0 ? '' : String(quedan);
    }
  }

  /** El nombre, junto a su pieza. El hilo sale hacia el lado con más sitio, y así no cruza lo que señala. */
  rotular(nombre: string, donde: { x: number; y: number } | null, cuanto: number): void {
    const [vw, vh] = [document.documentElement.clientWidth, this.marco.offsetHeight];
    const visible = donde !== null && cuanto > 0 && donde.x > 0 && donde.x < vw && donde.y > 0 && donde.y < vh;
    this.hilo.style.opacity = visible ? String(cuanto) : '0';
    this.rotulo.style.opacity = visible ? String(cuanto) : '0';
    if (!visible) return;
    if (this.rotulo.textContent !== nombre) this.rotulo.textContent = nombre;
    const largo = this.rotulo.offsetWidth;
    const lado = donde.x < vw / 2 ? -1 : 1;
    const salida = donde.x + lado * Math.min(90, vw * 0.07);
    const izquierda = limitar(lado < 0 ? salida - largo : salida, 16, vw - 16 - largo);
    const raya = limitar(donde.y - vh * 0.1, this.rotulo.offsetHeight + 12, vh - 12);
    const cerca = lado < 0 ? izquierda + largo : izquierda;
    this.rotulo.style.transform = `translate(${izquierda}px, ${raya - this.rotulo.offsetHeight}px)`;
    const d = `M${donde.x} ${donde.y}L${cerca} ${raya}H${lado < 0 ? izquierda : izquierda + largo}`;
    this.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${donde.x}" cy="${donde.y}" r="4.5"/>`;
  }

  recoger(): void {
    for (const hijo of this.resto) {
      hijo.inert = false;
      for (const propiedad of ['transform', 'transform-origin', 'opacity']) hijo.style.removeProperty(propiedad);
    }
    this.pie.removeAttribute('style');
    this.hueco.replaceWith(this.pie);
    this.raiz.remove();
    document.documentElement.toggleAttribute('data-lamina-abierta', false);
  }
}

function medidas(elemento: Element): Rectangulo {
  const { left, top, width, height } = elemento.getBoundingClientRect();
  return { x: left, y: top, ancho: width, alto: height };
}

interface Abierta {
  readonly escena: Escena | null;
  readonly escenario: Escenario;
  montada: Montaje;
}

class Levantable {
  private readonly plancha: HTMLElement;
  private readonly tocar: HTMLButtonElement;
  private readonly regla: HTMLInputElement;
  private readonly mando: HTMLElement;
  private readonly pie: HTMLElement;
  private readonly fichas: readonly HTMLElement[];
  private guion: Guion | null = null;
  private poses: readonly Pose[] = [];
  private abierta: Abierta | null = null;
  private pidiendo: Promise<void> | null = null;
  private marcha: Marcha = { avance: 0, velocidad: 0 };
  private destino = 0;
  private giro = { gira: 0, sube: 0 };
  private antes = 0;
  private cuadro = 0;
  private presente = -1;
  private esperaDeRueda = 0;

  constructor(private readonly raiz: HTMLElement) {
    this.plancha = pedir(raiz, '.plancha', HTMLElement);
    this.tocar = pedir(raiz, '.tocar', HTMLButtonElement);
    this.pie = pedir(raiz, '.pie', HTMLElement);
    this.mando = pedir(raiz, '.mando', HTMLElement);
    this.regla = pedir(raiz, '.mando input', HTMLInputElement);
    this.fichas = [...raiz.querySelectorAll<HTMLElement>('.piezas li')];
    this.pie.dataset['viva'] = '';
    raiz.dataset['viva'] = '';
    this.tocar.hidden = false;
    this.mando.hidden = false;
    this.regla.style.setProperty('--paradas', String(this.fichas.length));
    this.presentar(0);

    const preparar = (): void => void this.pedirMotor();
    this.tocar.addEventListener('pointerenter', preparar, { once: true });
    this.tocar.addEventListener('focus', preparar, { once: true });
    this.tocar.addEventListener('click', () => this.ir(1));
    this.regla.addEventListener('input', () => this.arrastrar(Number(this.regla.value)));
    this.regla.addEventListener('change', () => this.ir(Number(this.regla.value)));
    this.regla.addEventListener('keydown', (suceso) => {
      const paso = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[suceso.key];
      if (paso === undefined) return;
      suceso.preventDefault();
      this.ir(Math.round(this.destino) + paso);
    });
    this.mando.addEventListener('click', ({ target }) => {
      const va = target instanceof Element ? target.closest<HTMLElement>('[data-va]')?.dataset['va'] : undefined;
      if (va === 'atras') this.ir(Math.round(this.destino) - 1);
      else if (va === 'adelante') this.ir(Math.round(this.destino) + 1);
      else if (va === 'papel') this.ir(0);
    });
  }

  private get ultima(): number {
    return this.fichas.length;
  }

  /** Va a una parada: 0, el papel; 1, levantada y entera; de ahí en adelante, cada pieza. */
  ir(parada: number): void {
    this.arrastrar(paradaCercana(parada, this.ultima - 1));
    if (prefiereMenosMovimiento()) this.marcha = { avance: this.destino, velocidad: 0 };
  }

  irA(pieza: string): void {
    const puesto = this.fichas.findIndex((ficha) => ficha.dataset['pieza'] === pieza);
    if (puesto >= 0) this.ir(puesto + 1);
  }

  /** Enciende una pieza en la estampa, desde el texto. */
  senalar(pieza: string | null): void {
    for (const grupo of this.plancha.querySelectorAll<SVGGElement>('.estampa g[data-pieza]')) {
      grupo.toggleAttribute('data-encendida', grupo.dataset['pieza'] === pieza);
    }
  }

  private arrastrar(avance: number): void {
    this.destino = limitar(avance, 0, this.ultima);
    void this.mover();
  }

  private pedirMotor(): Promise<void> {
    return (this.pidiendo ??= (async (): Promise<void> => {
      const nombre = this.raiz.dataset['lamina'] ?? '';
      const [modulo] = await Promise.all([
        GUIONES[`/contenido/laminas/${nombre}/guion.ts`]?.(),
        import('#ui/motor/motor.ts'),
      ]);
      this.guion = modulo?.guion ?? null;
      this.poses = this.guion === null ? [] : niveles(this.guion.montajeEn(0)).map(({ pose }) => pose);
    })());
  }

  private async mover(): Promise<void> {
    await this.pedirMotor();
    if (this.abierta === null && this.destino > 0) await this.abrir();
    if (this.abierta === null || this.cuadro !== 0) return;
    this.antes = performance.now();
    this.cuadro = requestAnimationFrame(this.paso);
  }

  private async abrir(): Promise<void> {
    if (this.guion === null) return;
    const montada = this.guion.montajeEn(0);
    const escenario = new Escenario(this.plancha, this.pie);
    escenario.colocar(0, 0);
    const { abrirMotor } = await import('#ui/motor/motor.ts');
    const escena = abrirMotor()?.montar(escenario.marco, montada, { margen: 'ventana' }) ?? null;
    this.abierta = { escena, escenario, montada };
    if (escena === null) {
      // Sin WebGL las piezas se cuentan igual, y la estampa sigue en la página.
      this.marcha = { avance: this.destino, velocidad: 0 };
    } else {
      escena.fijar({ levanta: 0, materia: 0, despiece: 0 });
      escena.alPintar = () => {
        this.raiz.dataset['levantada'] = '';
        this.rotular();
      };
    }
    this.escuchar(escenario.raiz);
    pedir(this.mando, '[data-va=adelante]', HTMLButtonElement).focus({ preventScroll: true });
  }

  private readonly paso = (ahora: number): void => {
    const ms = Math.min(50, Math.max(1, ahora - this.antes));
    this.antes = ahora;
    const paradas = this.guion?.paradas ?? [];
    const desde = Math.max(0, Math.floor(this.marcha.avance - 1 - (this.destino < this.marcha.avance ? 1e-6 : 0)));
    const baja = this.marcha.avance > 1 && paradas[desde]?.nivel !== paradas[desde + 1]?.nivel && paradas[desde + 1] !== undefined;
    this.marcha = acercar(this.marcha, this.destino, baja ? ms / LENTITUD_AL_BAJAR : ms);
    this.poner();
    const quieto = this.marcha.avance === this.destino;
    this.cuadro = quieto ? 0 : requestAnimationFrame(this.paso);
    if (quieto && this.destino === 0) this.cerrar();
  };

  private poner(): void {
    const { guion, abierta } = this;
    if (guion === null || abierta === null) return;
    const { avance } = this.marcha;
    const { levanta, materia, hondura, despieces, poses, presente } = vistaEn(avance, guion.paradas, this.poses);
    abierta.escenario.colocar(Math.min(1, avance), hondura);
    const { escena } = abierta;
    if (escena !== null) {
      const toca = guion.montajeEn(presente);
      // Al cambiar de estado, los sólidos van con sus resortes. La cámara va siempre donde dice el avance.
      escena.poner(conPoses(toca, poses), toca === abierta.montada ? 'de-golpe' : 'moviendo');
      abierta.montada = toca;
      const { gira, sube } = this.giro;
      escena.fijar({ levanta, materia, hondura, gira, sube, foco: presente === 0 ? 0 : 0.5 });
      despieces.forEach((despiece, nivel) => escena.fijar({ nivel, despiece }));
      const pieza = guion.paradas[presente]?.pieza;
      escena.destacar(presente > 0 && pieza !== undefined ? [pieza] : []);
    }
    this.presentar(presente);
    if (!this.regla.matches(':active')) this.regla.value = String(avance);
  }

  private rotular(): void {
    const { guion, abierta } = this;
    const parada = guion?.paradas[this.presente];
    if (abierta === null || abierta.escena === null || parada === undefined) return;
    const { poses } = vistaEn(this.marcha.avance, guion?.paradas ?? [], this.poses);
    const ancla: V3 = parada.ancla ?? poses[parada.nivel]?.mira ?? [0, 0, 0];
    const { x, y, fondo } = abierta.escena.enLienzo(parada.nivel, ancla);
    const lejos = Math.abs(this.marcha.avance - 1 - this.presente);
    const nombre = this.fichas[this.presente]?.querySelector('.nombre span')?.textContent ?? '';
    abierta.escenario.rotular(nombre, fondo > 0 ? { x, y } : null, limitar((0.34 - lejos) / 0.22, 0, 1));
  }

  private cerrar(): void {
    this.abierta?.escena?.retirar();
    this.abierta?.escenario.recoger();
    this.abierta = null;
    this.giro = { gira: 0, sube: 0 };
    delete this.raiz.dataset['levantada'];
    this.tocar.focus({ preventScroll: true });
  }

  private presentar(cual: number): void {
    const [atras, papel, adelante] = ['atras', 'papel', 'adelante'].map((va) =>
      pedir(this.mando, `[data-va=${va}]`, HTMLButtonElement),
    );
    if (atras !== undefined) atras.disabled = this.destino <= 0;
    if (papel !== undefined) papel.disabled = this.destino <= 0;
    if (adelante !== undefined) adelante.disabled = this.destino >= this.ultima;
    if (cual === this.presente) return;
    this.presente = cual;
    this.fichas.forEach((ficha, i) => ficha.toggleAttribute('data-presente', i === cual));
    this.regla.setAttribute('aria-valuetext', this.fichas[cual]?.querySelector('.nombre span')?.textContent ?? '');
  }

  /** Con la lámina abierta: girar arrastrando, tocar una pieza, avanzar con la rueda y cerrar con Escape. */
  private escuchar(escenario: HTMLElement): void {
    let desde: { x: number; y: number; gira: number; sube: number } | null = null;
    let girando = false;
    escenario.addEventListener('wheel', (suceso) => {
      suceso.preventDefault();
      const pixeles = suceso.deltaY * (suceso.deltaMode === 1 ? 18 : suceso.deltaMode === 2 ? innerHeight : 1);
      // Con la rueda no se sale sin querer: para volver al papel hay que pedirlo.
      this.arrastrar(Math.max(1, this.destino + pixeles / RUEDA_POR_PARADA));
      clearTimeout(this.esperaDeRueda);
      this.esperaDeRueda = window.setTimeout(() => this.ir(this.destino), ESPERA_DE_LA_RUEDA);
    }, { passive: false });
    escenario.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') this.ir(0);
    });
    escenario.addEventListener('pointerdown', ({ target, clientX, clientY, pointerId }) => {
      if (target instanceof Element && target.closest('.pie') !== null) return;
      desde = { x: clientX, y: clientY, ...this.giro };
      girando = false;
      escenario.setPointerCapture(pointerId);
    });
    escenario.addEventListener('pointermove', ({ clientX, clientY }) => {
      if (desde === null) return;
      const [dx, dy] = [clientX - desde.x, clientY - desde.y];
      if (!girando && Math.hypot(dx, dy) < ARRASTRE) return;
      girando = true;
      escenario.dataset['girando'] = '';
      this.giro = { gira: desde.gira - dx * GRADOS_POR_PIXEL, sube: limitar(desde.sube + dy * GRADOS_POR_PIXEL, -40, 40) };
      this.poner();
    });
    escenario.addEventListener('pointerup', ({ clientX, clientY }) => {
      const tocaba = desde !== null && !girando;
      desde = null;
      delete escenario.dataset['girando'];
      if (!tocaba) return;
      const pieza = this.abierta?.escena?.piezaEn(clientX, clientY)?.pieza ?? null;
      if (pieza !== null) this.irA(pieza);
    });
    escenario.addEventListener('pointercancel', () => {
      desde = null;
      delete escenario.dataset['girando'];
    });
    window.addEventListener('resize', () => {
      if (this.abierta?.escenario.raiz !== escenario) return;
      this.abierta.escenario.medir();
      this.poner();
    });
  }
}

function pedir<Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la ilustración`);
}

export function prepararLevantables(): void {
  for (const raiz of document.querySelectorAll<HTMLElement>('.levantable:not([data-viva])')) {
    const lamina = new Levantable(raiz);
    const pagina = raiz.closest('[data-pagina]') ?? document.body;
    for (const palabra of pagina.querySelectorAll<HTMLElement>('[data-senala]')) {
      const pieza = palabra.dataset['senala'] ?? '';
      palabra.addEventListener('pointerenter', () => lamina.senalar(pieza));
      palabra.addEventListener('pointerleave', () => lamina.senalar(null));
      palabra.addEventListener('focus', () => lamina.senalar(pieza));
      palabra.addEventListener('blur', () => lamina.senalar(null));
      palabra.addEventListener('click', () => lamina.irA(pieza));
    }
  }
}
