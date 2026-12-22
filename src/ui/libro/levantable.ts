/**
 * Lo que pasa al tocar una lámina.
 *
 * El motor se pide la primera vez que hace falta y pinta en una capa que cuelga de la página, encima del libro, para
 * que una pieza pueda salirse de su hoja. Hasta que ha pintado su primera imagen, que es la misma estampa, manda la
 * estampa: no hay ningún instante en blanco.
 *
 * Una lámina sin guion no se levanta: se señala la pieza y se lee su relato. Con la lámina quieta no se gasta nada.
 */
import { estaDentro } from '#dominio/grabado/geometria.ts';
import type { Punto } from '#dominio/grabado/geometria.ts';
import { fileteDe } from '#dominio/libro/encuadre.ts';
import { bultosDe, colocar, duenoDe, llevados, loQueSeSale, masCerca } from '#dominio/libro/llamadas.ts';
import type { Bulto, Mirada, Rectangulo, Rumbo } from '#dominio/libro/llamadas.ts';
import { conPoses, enEstrecho, impresa, viajar, vistaDe } from '#dominio/libro/recorrido.ts';
import type { Guion, Parada, Trazado, Viaje, Vista } from '#dominio/libro/recorrido.ts';
import { conSuMontaje, esPlano } from '#dominio/libro/con-su-montaje.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Pose } from '#dominio/montaje/montaje.ts';
import type { Agarre, Escena, Hallazgo } from '#ui/motor/motor.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { escribir, ponerVuelta } from './vuelta.ts';
import type { Vuelta } from './vuelta.ts';

const GUIONES = import.meta.glob<{ guion: Guion }>('/contenido/laminas/*/guion.ts');
/** El de las que no tienen guion escrito: con el plano que va en la página, sale de aquí. */
const MONTAJES = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts');
/** Píxeles que hay que mover el dedo para que sea girar, o coger una pieza, y no tocar. */
const ARRASTRE = 6;
const GRADOS_POR_PIXEL = 0.3;
/** Los puntos que se miran alrededor de donde se posa la yema de un dedo, en píxeles. */
const YEMA = Array.from({ length: 8 }, (_, i): Punto => [
  Math.cos((i * Math.PI) / 4) * 9,
  Math.sin((i * Math.PI) / 4) * 9,
]);
/** Lo que sobresale el lienzo de la lámina por cada lado, en veces su tamaño. */
const MARGEN = 0.3;
/** Lo que se tarda, como poco, en ver lo que cambia de un paso de un caso al siguiente. */
const POR_PASO = 1100;
/** Al contar un caso, lo que se espera en cada paso: para llegar con la vista y para leer cada letra. */
const LECTURA = { alLlegar: 900, porLetra: 48 } as const;

/** Lo que tarda en volver a su sitio una pieza que se suelta: hasta entonces no se le pone el nombre. */
const DE_VUELTA = 560;
/** Lo que se tarda en borrar un nombre que cambia de sitio antes de volver a escribirlo. */
const DE_MUDANZA = 170;
/** Lo que se deja libre junto al filete, en píxeles, y a cada lado del pliegue, en veces el ancho. */
const BORDE = 10;
const PLIEGUE = 0.021;
/** La página espera 300 ms antes de pasarse, y a una máquina cargada hay que dejarle sitio. */
const AL_PASAR = 160;

const limitar = (x: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, x));

/** Una pieza que el lector lleva en la mano. */
interface EnMano {
  readonly pieza: string;
  /** Cuál de ellas: `chip#4`. */
  readonly quien: string;
  readonly agarre: Agarre;
  /** El punto suyo del que cuelga el nombre y el centro de lo que ocupa, al cogerla, en píxeles de la lámina. */
  readonly ancla: Punto;
  readonly centro: Punto;
  /** Lo que se mueve con ella, y cuánto. */
  readonly detras: ReadonlyMap<string, number>;
}

/** De qué cuelga un nombre, en píxeles de la lámina. */
interface Colgado {
  readonly pieza: string;
  readonly quien?: string;
  readonly en: Punto;
  /** Lo que se ha movido lo que se lleva en la mano. */
  readonly corrido?: Punto;
}

interface EnElAire {
  readonly escena: Escena;
  readonly capa: HTMLElement;
  readonly marco: HTMLElement;
  readonly hilo: SVGSVGElement;
  readonly rotulo: HTMLElement;
  /** Se ha levantado desde la estampa de una página estrecha. */
  readonly estrecha: boolean;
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
  private readonly vuelta: Vuelta;
  /** El número de la lámina. Con el dibujo ocupándolo todo, es el camino de vuelta al papel. */
  private readonly entera: HTMLButtonElement;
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
  private mano: EnMano | null = null;
  private soltada = -Infinity;
  /** Dónde está escrito el nombre, y lo que había en la lámina la última vez que se le buscó sitio. */
  private escrito: { readonly pieza: string; readonly rumbo: Rumbo } | null = null;
  private mudanza = -Infinity;
  private visto: { readonly clave: string; readonly bultos: readonly Bulto[] } = { clave: '', bultos: [] };
  private deshacerGiro: (ms: number) => void = () => undefined;
  private alLlegar: () => void = () => undefined;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
    this.plancha = pedir(raiz, '.plancha', HTMLElement);
    this.dicho = pedir(raiz, '.dicho', HTMLElement);
    this.relatos = [...raiz.querySelectorAll<HTMLElement>('.relato')];
    this.texto = raiz.querySelector<HTMLElement>('.texto');
    this.vuelta = ponerVuelta(raiz, pedir(raiz, '.vuelta', HTMLButtonElement), () => this.leyendo);
    this.entera = pedir(raiz, '.entera', HTMLButtonElement);
    this.entera.addEventListener('click', () => {
      // Al papel, si está levantada; si no, a verla entera.
      if (this.aire !== null) void this.posar();
      else void this.irA(this.relatos[0]?.dataset['pieza'] ?? '');
    });
    raiz.dataset['viva'] = '';
    this.ensenar(this.relatos[0]);
    escribir(this.dicho, '');
    this.plancha.addEventListener('pointerenter', () => void this.pedirMotor(), { once: true });
    new ResizeObserver(() => {
      this.situar();
      this.vuelta.medir();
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

  /**
   * Vuelve al papel, y se cumple cuando ya está impresa otra vez. Con prisa, porque se va a pasar la página, no hay
   * viaje de vuelta: lo levantado se deshace encima del grabado.
   */
  async posar(prisa?: number): Promise<void> {
    this.callar();
    if (this.aire === null) {
      // El libro lo pide en cada hoja que se pasa. Si no se estaba leyendo nada de ella, se queda como está.
      if (this.raiz.dataset['contando'] !== undefined) this.dejarDeContar();
      return;
    }
    if (prisa === undefined) return this.ir(null);
    cancelAnimationFrame(this.cuadro);
    this.cuadro = 0;
    this.viaje = null;
    const recogida = this.recoger(prefiereMenosMovimiento() ? 0 : prisa);
    this.alLlegar();
    await recogida;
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

  /** Las paradas de un camino, con las cámaras de la página que toque. */
  private paradasDe(sitio: Sitio): readonly Parada[] {
    const paradas = this.trazadoDe(sitio)?.paradas ?? [];
    return this.aire?.estrecha === true ? enEstrecho(paradas) : paradas;
  }

  private async ir(sitio: Sitio | null): Promise<void> {
    await this.pedirMotor();
    const { guion } = this;
    if (guion === null) return;
    if (this.aire === null && sitio !== null) this.aire = await this.despegar(guion);
    if (this.aire === null) return;

    const desde = this.vista ?? impresa(this.poses);
    const hasta =
      sitio === null ? impresa(this.poses) : vistaDe(sitio.parada, this.paradasDe(sitio), this.poses);
    if (sitio !== null) {
      const seguido = this.sitio?.caso === sitio.caso;
      this.tramo = [seguido ? this.avance : sitio.parada, sitio.parada];
      this.sitio = sitio;
    } else this.tramo = [this.avance, this.avance];
    this.volviendo = sitio === null;
    this.mano = null;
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
      const [guion] = await Promise.all([this.pedirGuion(), import('#ui/motor/motor.ts')]);
      this.guion = guion;
    })());
  }

  private async pedirGuion(): Promise<Guion | null> {
    const carpeta = `/contenido/laminas/${this.raiz.dataset['lamina'] ?? ''}`;
    const escrito = GUIONES[`${carpeta}/guion.ts`];
    if (escrito !== undefined) return (await escrito()).guion;
    const abrir = MONTAJES[`${carpeta}/montaje.ts`];
    const plano: unknown = JSON.parse(this.raiz.querySelector('script.plano')?.textContent ?? 'null');
    if (abrir === undefined || !esPlano(plano)) return null;
    const { leerMontaje } = await import('#dominio/libro/estados.ts');
    const caminos = Object.entries(plano.casos).map(([id, pasos]) => ({ id, pasos }));
    const dibujo = leerMontaje(await abrir(), caminos);
    return dibujo === null ? null : conSuMontaje(plano, dibujo);
  }

  /** En el papel, tocar entre dos piezas también levanta la lámina: va a la que está más cerca. */
  private laDeAlLado(x: number, y: number): string | null {
    const cajas = [...this.estampa.querySelectorAll<SVGElement>('.estampa [data-pieza]')].flatMap((grupo) => {
      const { left, top, right, bottom } = grupo.getBoundingClientRect();
      const { pieza } = grupo.dataset;
      const caja: Rectangulo = [left, top, right, bottom];
      return pieza === undefined ? [] : [{ pieza, caja }];
    });
    return masCerca(cajas, [x, y])?.pieza ?? null;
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
    const estrecha = this.estampa.dataset['como'] === 'estrecho';
    this.poses = [estrecha ? estrecho : ancho, ...deDentro];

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
    const puntos = this.puntosEn(marco);
    const escena = motor.montar(marco, conPoses(montada, this.poses), {
      margen: MARGEN,
      ...(puntos !== null && { puntos }),
    });
    escena.fijar({ levanta: 0, materia: 0, despiece: 0 });
    escena.alPintar = () => {
      this.raiz.dataset['levantada'] = '';
      this.entera.ariaExpanded = 'true';
      this.recortar();
      this.enmarcar();
      this.rotular();
    };
    this.vista = impresa(this.poses);
    return { escena, capa, marco, hilo, rotulo, estrecha, montada };
  }

  /** Los puntos de la estampa que caben a lo ancho de un marco. Con ellos, el motor raya como el grabado. */
  private puntosEn(marco: HTMLElement): number | null {
    const { estampa } = this;
    const puntos = estampa.querySelector<SVGSVGElement>('svg.lineas')?.viewBox.baseVal.width ?? 0;
    const suyo = estampa.getBoundingClientRect().width;
    return puntos > 0 && suyo > 0 ? (puntos * marco.getBoundingClientRect().width) / suyo : null;
  }

  /** La capa va encima de la estampa, en coordenadas del documento. */
  private situar(capa = this.aire?.capa): void {
    if (capa === undefined) return;
    const { estampa } = this;
    const { top, height } = estampa.getBoundingClientRect();
    // En el libro abierto, el filete va de lado a lado de la caja aunque el dibujo sea más estrecho.
    const { left, width } = (
      estampa.dataset['como'] === 'ancho' ? this.plancha : estampa
    ).getBoundingClientRect();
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
    if (this.volviendo) void this.recoger();
    else this.volverARotular(0);
    this.alLlegar();
  };

  private poner({ levanta, materia, hondura, despieces, poses }: Vista): void {
    const { aire, sitio } = this;
    if (aire === null || sitio === null) return;
    const toca = this.trazadoDe(sitio)?.montajeEn(this.avance) ?? aire.montada;
    const visto = conPoses(toca, poses);
    // Entre piezas, lo que cambia lo llevan los resortes. En un caso, cada instante trae ya sus números.
    if (toca !== aire.montada && (sitio.caso === null || this.trazadoDe(sitio)?.aSaltos === true))
      aire.escena.poner(visto, 'moviendo');
    aire.escena.poner(visto, 'de-golpe');
    aire.montada = toca;
    const foco = sitio.caso === null && sitio.parada > 0 ? 0.35 : 0;
    aire.escena.fijar({ levanta, materia, hondura, foco, ...this.giro });
    despieces.forEach((despiece, nivel) => {
      aire.escena.fijar({ nivel, despiece });
    });
  }

  /**
   * Pone el filete si lo que se ve no cabe. Se mira después de pintar, con la cámara que ha pintado: entre que se pide
   * un sitio y se dibuja puede pasar de todo, y si el equipo se salta fotogramas, el último es el que cuenta.
   */
  private enmarcar(): void {
    const { aire, vista } = this;
    if (aire === null || vista === null) return;
    const { levanta, hondura, despieces } = vista;
    const { clientWidth: ancho, clientHeight: alto } = aire.marco;
    const [fuera] = niveles(aire.montada);
    const seSale = loQueSeSale(fuera.solidos, despieces[0] ?? 0, this.miradaEn(aire, 0), { ancho, alto });
    const cerca = Math.max(fileteDe(seSale), limitar(hondura * 3, 0, 1)) * levanta;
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

  /** De lo que se lleva en la mano o de la pieza a la que se ha ido. */
  private colgar({ escena, marco }: EnElAire): Colgado | null {
    if (this.volviendo) return null;
    if (this.mano !== null) {
      const { pieza, quien, ancla, centro } = this.mano;
      const [x, y] = this.centroDe(quien) ?? centro;
      const corrido: Punto = [x - centro[0], y - centro[1]];
      return { pieza, quien, en: [ancla[0] + corrido[0], ancla[1] + corrido[1]], corrido };
    }
    const parada = this.paradaDe(this.sitio);
    if (parada?.ancla === undefined || performance.now() - this.soltada < DE_VUELTA) return null;
    const { x, y } = escena.enLienzo(parada.nivel, parada.ancla);
    const lienzo = marco.querySelector('canvas');
    return { pieza: parada.pieza, en: [x + (lienzo?.offsetLeft ?? 0), y + (lienzo?.offsetTop ?? 0)] };
  }

  /** El centro de lo que ocupa ahora una pieza, en píxeles de la lámina. */
  private centroDe(quien: string): Punto | null {
    const caja = this.aire?.escena.cajaDe(quien);
    if (this.aire === null || caja === null || caja === undefined) return null;
    const { left, top } = this.aire.marco.getBoundingClientRect();
    return [caja.x + caja.width / 2 - left, caja.y + caja.height / 2 - top];
  }

  /** Lo que ocupa cada pieza en la lámina. Solo se vuelve a mirar si ha cambiado algo desde la última vez. */
  private bultos({ escena, marco, montada }: EnElAire): readonly Bulto[] {
    const nivel = this.paradaDe(this.sitio)?.nivel ?? 0;
    const { gira, sube } = this.giro;
    const clave = [nivel, this.avance, gira, sube, marco.clientWidth].join();
    if (this.visto.clave === clave) return this.visto.bultos;
    const bultos = bultosDe(
      niveles(montada)[nivel]?.solidos ?? [],
      this.vista?.despieces[nivel] ?? 0,
      this.miradaEn({ escena, marco }, nivel),
    );
    this.visto = { clave, bultos };
    return bultos;
  }

  /** Desde dónde se mira ahora un nivel, en píxeles de la lámina. */
  private miradaEn({ escena, marco }: Pick<EnElAire, 'escena' | 'marco'>, nivel: number): Mirada {
    const lienzo = marco.querySelector('canvas');
    const [dx, dy] = [lienzo?.offsetLeft ?? 0, lienzo?.offsetTop ?? 0];
    return {
      ojo: escena.ojoEn(nivel),
      proyector: (p) => {
        const { x, y, fondo } = escena.enLienzo(nivel, p);
        return { x: x + dx, y: y + dy, fondo };
      },
    };
  }

  private rotular(): void {
    const { aire } = this;
    if (aire === null) return;
    // Se escribe al llegar: por el camino, lo que hay alrededor de la pieza cambia a cada instante.
    const colgado = this.viaje === null ? this.colgar(aire) : null;
    const mudandose = performance.now() - this.mudanza < DE_MUDANZA;
    aire.hilo.style.opacity = aire.rotulo.style.opacity = colgado === null || mudandose ? '0' : '1';
    if (colgado === null) this.escrito = null;
    if (colgado === null || mudandose) return;

    const { pieza, en, corrido } = colgado;
    const nombre = this.relatos.find((uno) => uno.dataset['pieza'] === pieza)?.dataset['nombre'] ?? '';
    escribir(aire.rotulo, nombre);
    const [ancho, alto] = [aire.marco.clientWidth, aire.marco.clientHeight];
    const quietos = this.bultos(aire);
    const bultos = corrido === undefined ? quietos : llevados(quietos, this.mano?.detras, corrido);
    const suyo = this.escrito?.pieza === pieza ? this.escrito : null;
    const [llamada] = colocar(
      [
        {
          pieza,
          ancho: aire.rotulo.offsetWidth,
          alto: aire.rotulo.offsetHeight,
          anclas: [{ quien: colgado.quien ?? duenoDe(pieza, en, bultos), en }],
          ...(suyo === null ? {} : { rumbo: suyo.rumbo }),
        },
      ],
      bultos,
      { ancho, alto, borde: BORDE, ...(aire.estrecha ? {} : { pliegue: ancho * PLIEGUE }) },
    );
    if (llamada === undefined) {
      aire.hilo.style.opacity = aire.rotulo.style.opacity = '0';
      return;
    }
    const { rumbo, desde, hasta, caja } = llamada;
    this.escrito = { pieza, rumbo };
    if (suyo !== null && (suyo.rumbo.angulo !== rumbo.angulo || suyo.rumbo.lejos !== rumbo.lejos)) {
      // Donde estaba ya no vale: se borra y se escribe en su sitio nuevo.
      this.mudanza = performance.now();
      this.volverARotular(DE_MUDANZA);
      aire.hilo.style.opacity = aire.rotulo.style.opacity = '0';
      return;
    }
    const d = `M${desde.join(' ')}L${hasta.join(' ')}`;
    aire.rotulo.style.transform = `translate(${caja[0]}px, ${caja[1]}px)`;
    aire.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${desde[0]}" cy="${desde[1]}" r="3.4"/>`;
  }

  private volverARotular(ms: number): void {
    setTimeout(() => {
      this.rotular();
    }, ms + 20);
  }

  /**
   * Quita lo levantado y deja la lámina en el papel, lista para tocarse otra vez. La capa se funde por su cuenta: si
   * mientras tanto se toca otra pieza, se levanta de nuevo sin nada de la que se va.
   */
  private async recoger(fundido = 0): Promise<void> {
    const { aire } = this;
    this.aire = null;
    this.vista = null;
    this.sitio = null;
    this.mano = null;
    this.avance = 0;
    this.volviendo = false;
    delete this.raiz.dataset['levantada'];
    this.entera.ariaExpanded = 'false';
    this.dejarDeContar();
    if (aire === null) return;
    const { escena, capa } = aire;
    escena.alPintar = null;
    if (fundido > 0) {
      capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fundido, fill: 'forwards' });
      await new Promise((listo) => setTimeout(listo, fundido));
    }
    capa.remove();
    // Vaciar la tarjeta gráfica lleva su tiempo, y la página puede estar esperando para pasarse.
    setTimeout(() => {
      escena.retirar();
    });
  }

  private dejarDeContar(): void {
    delete this.raiz.dataset['contando'];
    // En una sola página vuelve el texto del capítulo, y el hilo, al principio.
    if (this.leyendo === this.texto) this.ensenar(this.relatos[0]);
    this.vuelta.medir();
  }

  /** Enseña un relato, y marca de quién es y por qué paso va. */
  private ensenar(relato: HTMLElement | undefined, paso = -1): void {
    if (relato === undefined) return;
    const nuevo = !relato.hasAttribute('data-presente');
    for (const uno of this.relatos) uno.toggleAttribute('data-presente', uno === relato);
    for (const boton of this.raiz.querySelectorAll<HTMLElement>('figcaption a')) {
      const { senala, caso } = boton.dataset;
      const suyo = senala === relato.dataset['pieza'] && caso === relato.dataset['casoDe'];
      marcar(boton, suyo ? 'true' : null);
    }
    const pasos = [...relato.querySelectorAll<HTMLElement>('[data-paso]')];
    pasos.forEach((boton, i) => {
      marcar(boton, i === paso ? 'step' : null);
    });
    if (nuevo) relato.scrollLeft = 0;
    this.vuelta.medir();
    const actual = pasos[paso];
    if (actual !== undefined) this.vuelta.irA(actual);
    escribir(this.dicho, actual?.textContent ?? relato.dataset['nombre'] ?? '');
  }

  /** Lo que se está leyendo: el relato de la pieza o, en una sola página y en reposo, el texto del capítulo. */
  private get leyendo(): HTMLElement | undefined {
    const { texto, relatos } = this;
    const relato = relatos.find((uno) => uno.hasAttribute('data-presente'));
    return relato !== undefined && texto !== null && getComputedStyle(relato).visibility === 'hidden'
      ? texto
      : relato;
  }

  /**
   * Qué hay en un punto de la ventana. Un dedo tapa mucho más que un punto: de lo que tiene debajo, gana la pieza que
   * se está mirando y, si no está, la que menos ocupa. Así se acierta con un hilo que en la pantalla mide dos píxeles.
   */
  private tocada(x: number, y: number, conElDedo: boolean): Hallazgo | null {
    const { aire } = this;
    if (aire === null) return null;
    const justo = aire.escena.piezaEn(x, y);
    const { pieza: mirada, nivel = 0 } = this.paradaDe(this.sitio) ?? {};
    const bultos = this.bultos(aire);
    if (justo !== null && justo.nivel < nivel && mirada !== undefined) {
      // Lo mismo, visto un nivel más arriba: la fila entera es también la línea de palabra que se está mirando.
      const { left, top } = aire.marco.getBoundingClientRect();
      // De una pieza que llega hasta detrás de quien mira no hay contorno: está en todas partes.
      const suyas = bultos.filter(({ pieza }) => pieza === mirada);
      const enElla = suyas.some(({ contorno }) => estaDentro(contorno, [x - left, y - top]));
      if (suyas.length === 0 || enElla) return { ...justo, pieza: mirada, nivel };
    }
    if (!conElDedo) return justo;
    const debajo = YEMA.flatMap(([dx, dy]) => aire.escena.piezaEn(x + dx, y + dy) ?? []);
    const ocupa = ({ pieza }: Hallazgo): number =>
      Math.min(
        ...bultos
          .filter((bulto) => bulto.pieza === pieza)
          .map(({ caja: [x0, y0, x1, y1] }) => (x1 - x0) * (y1 - y0)),
      );
    const nombradas = [justo, ...debajo].flatMap((una) => (una === null || una.pieza === null ? [] : [una]));
    return (
      nombradas.find(({ pieza }) => pieza === mirada) ??
      nombradas.toSorted((a, b) => ocupa(a) - ocupa(b))[0] ??
      justo
    );
  }

  /** Coge la pieza que hay en un punto, si es de las que se sueltan. */
  private coger(x: number, y: number): EnMano | null {
    const { aire, guion } = this;
    if (aire === null || this.viaje !== null) return null;
    const hay = aire.escena.piezaEn(x, y);
    const suelta = guion?.paradas.find(({ pieza }) => pieza === hay?.pieza)?.suelta;
    if (hay?.pieza === undefined || hay.pieza === null || suelta === undefined) return null;
    const cual = hay.ejemplar === null ? '' : `#${hay.ejemplar}`;
    const quien = `${hay.pieza}${cual}`;
    const detras = Object.entries(suelta).map(([pieza, parte]) => [`${pieza}${cual}`, parte] as const);
    const colgado = this.colgar(aire);
    const centro = this.centroDe(quien);
    const agarre = aire.escena.coger(quien, x, y, Object.fromEntries(detras));
    if (agarre === null || centro === null) return null;
    // Si es la que se estaba mirando, el nombre sigue en el mismo punto de ella. Si no, por donde se ha cogido.
    const { left, top } = aire.marco.getBoundingClientRect();
    const laMisma =
      colgado?.pieza === hay.pieza && duenoDe(hay.pieza, colgado.en, this.bultos(aire)) === quien;
    return {
      pieza: hay.pieza,
      quien,
      agarre,
      ancla: laMisma ? colgado.en : [x - left, y - top],
      centro,
      detras: new Map([...detras, [quien, 1]]),
    };
  }

  /** La pieza vuelve a su sitio. Si no es la que se estaba mirando, se va a verla. */
  private soltar(): void {
    const { mano, sitio } = this;
    delete this.raiz.dataset['enMano'];
    if (mano === null) return;
    mano.agarre.soltar();
    this.mano = null;
    this.soltada = performance.now();
    this.volverARotular(DE_VUELTA);
    if (sitio === null || this.paradaDe(sitio)?.pieza === mano.pieza) return;
    if (sitio.caso === null) void this.irA(mano.pieza);
    else
      this.ensenar(
        this.relatos.find((uno) => uno.dataset['casoDe'] === sitio.caso),
        sitio.parada,
      );
  }

  /**
   * Tocar una pieza lleva a ella; tocar la que ya se mira, a la siguiente; tocar el papel, al papel. Arrastrar una
   * pieza suelta la saca de su sitio, y arrastrar lo demás lo gira todo.
   */
  private escuchar(): void {
    let desde: { x: number; y: number; gira: number; sube: number } | null = null;
    let arrastrando = false;
    let enUnaPieza = false;
    let enElPapel = false;
    let mirando = 0;
    const piezaEn = ({ clientX, clientY, target, pointerType }: PointerEvent): string | null => {
      if (this.aire !== null) return this.tocada(clientX, clientY, pointerType === 'touch')?.pieza ?? null;
      if (!(target instanceof Element)) return null;
      return target.closest<SVGElement>('[data-pieza]')?.dataset['pieza'] ?? null;
    };
    /** Al tocar vale también el papel que queda entre las piezas. Con la lámina en el aire, no: ahí se deja. */
    const tocadaEn = (suceso: PointerEvent): string | null =>
      piezaEn(suceso) ?? (this.aire === null ? this.laDeAlLado(suceso.clientX, suceso.clientY) : null);
    const sobreUnNombre = ({ target }: Event): boolean =>
      target instanceof Element && target.closest('a') !== null;
    const soltar = ({ pointerType }: PointerEvent): void => {
      desde = null;
      if (pointerType === 'touch') this.senalar(null);
      this.soltar();
    };

    this.plancha.addEventListener('pointerdown', (suceso) => {
      enUnaPieza = !sobreUnNombre(suceso) && (this.aire !== null || tocadaEn(suceso) !== null);
      if (!enUnaPieza) return;
      // Lo que empieza en una pieza es de la lámina: que no se pase la página. Entre ellas, tocar levanta la lámina y
      // arrastrar pasa la hoja, como en cualquier otro papel.
      enElPapel = this.aire === null && piezaEn(suceso) === null;
      if (!enElPapel) suceso.stopPropagation();
      this.callar();
      desde = { x: suceso.clientX, y: suceso.clientY, ...this.giro };
      arrastrando = false;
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
      if (enElPapel && Math.hypot(dx, dy) >= ARRASTRE) {
        desde = null;
        enUnaPieza = false;
        return;
      }
      if (this.aire === null || (!arrastrando && Math.hypot(dx, dy) < ARRASTRE)) return;
      if (!arrastrando) {
        arrastrando = true;
        this.plancha.setPointerCapture(suceso.pointerId);
        this.mano = this.coger(desde.x, desde.y);
        if (this.mano !== null) {
          this.raiz.dataset['enMano'] = '';
          const { pieza, quien } = this.mano;
          this.senalar(quien);
          this.ensenar(this.relatos.find((uno) => uno.dataset['pieza'] === pieza));
        }
      }
      if (this.mano !== null) {
        this.mano.agarre.mover(suceso.clientX, suceso.clientY);
        return;
      }
      this.giro = {
        gira: desde.gira - dx * GRADOS_POR_PIXEL,
        sube: limitar(desde.sube + dy * GRADOS_POR_PIXEL, -40, 40),
      };
      this.deshacerGiro = () => undefined;
      if (this.viaje === null && this.vista !== null) this.poner(this.vista);
    });
    // Al levantar el dedo también «sale» el puntero, y eso no es dejar de mirar la pieza.
    this.plancha.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType !== 'touch') this.senalar(null);
    });
    // Chrome lleva el clic del dedo al enlace más cercano. Aquí manda dónde se ha posado.
    this.plancha.addEventListener(
      'click',
      (suceso) => {
        if (!enUnaPieza) return;
        suceso.preventDefault();
        suceso.stopPropagation();
      },
      { capture: true },
    );
    this.plancha.addEventListener('pointerup', (suceso) => {
      const tocaba = desde !== null && !arrastrando;
      soltar(suceso);
      if (!tocaba) return;
      const pieza = tocadaEn(suceso);
      const { sitio } = this;
      if (pieza === null) void this.posar();
      else if (sitio?.caso === null && this.paradaDe(sitio)?.pieza === pieza) {
        const siguiente = this.guion?.paradas.find(
          ({ enElHilo }, i) => i > sitio.parada && enElHilo !== false,
        )?.pieza;
        if (siguiente !== undefined) void this.irA(siguiente);
      } else void this.irA(pieza);
    });
    this.plancha.addEventListener('pointercancel', soltar);
    document.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') void this.posar();
    });
  }
}

function marcar(boton: HTMLElement, como: 'true' | 'step' | null): void {
  if (boton.getAttribute('aria-current') === como) return;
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

declare global {
  interface HTMLElementEventMap {
    'libro:antes-de-pasar': CustomEvent<AntesDePasar>;
    'libro:pagina-quieta': CustomEvent<unknown>;
  }
}

/**
 * Va a algo de la lámina. Si se ha tocado desde otra página, primero se deja pasar la hoja: de eso se encarga el libro,
 * porque es un enlace, y al quedarse quieto se levanta.
 */
function ir(suceso: Event, palabra: HTMLElement, raiz: HTMLElement, llegar: () => void): void {
  const libro = raiz.closest<HTMLElement>('[data-libro]');
  if (libro === null || raiz.contains(palabra)) {
    suceso.preventDefault();
    llegar();
    return;
  }
  const { left, right } = raiz.getBoundingClientRect();
  const hojas = (libro.querySelector('.hojas') ?? libro).getBoundingClientRect();
  if (left < hojas.right && right > hojas.left) {
    suceso.preventDefault();
    llegar();
    return;
  }
  libro.addEventListener('libro:pagina-quieta', llegar, { once: true });
}

/** Lo que se puede tocar fuera del dibujo: nombres, palabras del texto, casos y sus pasos. */
function atender(lamina: Levantable, raiz: HTMLElement, palabra: HTMLElement): void {
  const { senala, caso } = palabra.dataset;
  if (senala !== undefined) {
    const senalar = (suceso: Event): void => {
      // El dedo no pasa por encima de nada: toca.
      if (suceso instanceof PointerEvent && suceso.pointerType === 'touch') return;
      lamina.senalar(['pointerenter', 'focus'].includes(suceso.type) ? senala : null);
    };
    for (const cual of ['pointerenter', 'focus', 'pointerleave', 'blur'])
      palabra.addEventListener(cual, senalar);
    palabra.addEventListener('click', (suceso) => {
      ir(suceso, palabra, raiz, () => void lamina.irA(senala));
    });
    return;
  }
  if (caso !== undefined) {
    palabra.addEventListener('click', (suceso) => {
      ir(suceso, palabra, raiz, () => void lamina.contar(caso));
    });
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
      const suLamina =
        palabra.dataset['deLamina'] ?? palabra.closest<HTMLElement>('.levantable')?.dataset['lamina'];
      if (suLamina === raiz.dataset['lamina']) atender(lamina, raiz, palabra);
    }
    // El aviso se da en el libro y no sube de ahí.
    raiz.closest<HTMLElement>('[data-libro]')?.addEventListener('libro:antes-de-pasar', ({ detail }) => {
      detail.esperar(lamina.posar(AL_PASAR));
    });
  }
}
