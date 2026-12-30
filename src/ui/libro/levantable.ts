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
import { dibujadasEn, loQueSeEnciende } from '#dominio/libro/encender.ts';
import { fileteDe } from '#dominio/libro/encuadre.ts';
import { LEGIBLE, letraMinimaEn, SE_QUITA } from '#dominio/libro/legible.ts';
import { letrasALaVista } from '#dominio/libro/letras-a-la-vista.ts';
import {
  anclasDe,
  bultosDe,
  duenoDe,
  fueraDe,
  llevados,
  loQueSeSale,
  masCerca,
} from '#dominio/libro/llamadas.ts';
import type { Ancla, Bulto, Mirada, Rectangulo, Suelto } from '#dominio/libro/llamadas.ts';
import { nombrar, paginaDeNombres, RENGLONES } from '#dominio/libro/nombrar.ts';
import type { Medida, Puesto } from '#dominio/libro/nombrar.ts';
import { aSuTamano, conPoses, deCerca, impresa, viajar, vistaDe, yendoA } from '#dominio/libro/recorrido.ts';
import type { ConOtrosNumeros, Guion, Parada, Trazado, Viaje, Vista } from '#dominio/libro/recorrido.ts';
import { conSuMontaje, esPlano } from '#dominio/libro/con-su-montaje.ts';
import type { Exportado, Puestos } from '#dominio/montaje/contrato.ts';
import { mezcla } from '#dominio/montaje/algebra.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Pose, V3 } from '#dominio/montaje/montaje.ts';
import type { Agarre, Escena, Hallazgo } from '#ui/motor/motor.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { laminaDe } from './al-acercarse.ts';
import { atenderHuecos } from './entradas.ts';
import type { Escrito, Huecos } from './entradas.ts';
import { hayQueGastarPoco } from './gastar-poco.ts';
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
/** En renglones, lo que ocupan el nombre de la pieza y un par de líneas. Con menos alto no se lee nada. */
const PARA_LEER = 4;

/** Lo que tarda en volver a su sitio una pieza que se suelta: hasta entonces no se le pone el nombre. */
const DE_VUELTA = 560;
/** Lo que se tarda en borrar un nombre que cambia de sitio antes de volver a escribirlo. */
const DE_MUDANZA = 170;
/** Dos puntos de un montaje: donde caen en la lámina dice si se ha movido la cámara. */
const SENALES: readonly V3[] = [
  [0, 0, 0],
  [1, 2, 3],
];
/** Lo que tarda la estampa en separarse del papel y en volver a él. Lo mismo dice `levantable.css`. */
const AL_DESPEGAR = 240;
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
  /** `null`, si nadie ha dicho de qué punto. */
  readonly en: Punto | null;
  /** Lo que se ha movido lo que se lleva en la mano. */
  readonly corrido?: Punto;
}

/** Lo que hay en la lámina visto desde un sitio: lo que ocupa cada pieza y, si se pregunta, lo que hay escrito. */
interface Visto {
  readonly clave: string;
  readonly bultos: readonly Bulto[];
  readonly letras: () => readonly Suelto[];
}

/** Lo que se está haciendo con el dedo o con el ratón desde que se posó en la lámina. */
interface Gesto {
  readonly dedo: number;
  readonly x: number;
  readonly y: number;
  /** Cómo estaba girada. */
  readonly gira: number;
  readonly sube: number;
  /** Se ha posado en el papel, entre las piezas: si se arrastra, lo que se lleva es la hoja. */
  readonly enElPapel: boolean;
  arrastra: boolean;
  /** Se ha posado otro dedo: al levantarlos no se ha tocado nada. */
  conOtro: boolean;
}

/** Lo que ocupa un nombre escrito de una de sus formas, y lo ancho que es su renglón más largo. */
interface Forma extends Medida {
  readonly renglon: number;
}

interface EnElAire {
  readonly escena: Escena;
  readonly capa: HTMLElement;
  readonly marco: HTMLElement;
  readonly hilo: SVGSVGElement;
  readonly rotulo: HTMLElement;
  /** Se ha levantado desde la estampa de una página estrecha. */
  readonly estrecha: boolean;
  /** Lo que medía la estampa al ponerla encima. */
  mide: Medida;
  montada: Montaje;
  /** Si ya hay una imagen suya. Hasta entonces la tarjeta se está preparando, y lo que se ve es la estampa. */
  seVe: boolean;
}

/** Un punto de la lámina: una parada de un camino. */
interface Sitio {
  /** El nombre del caso, o `null` si el camino es el de las piezas. */
  readonly caso: string | null;
  readonly parada: number;
  /** De una parada que enseña varias iguales, la que se mira sola. */
  readonly ejemplar?: string;
  /** De varias iguales que no se distinguen con todas a la vista, el sólido que se ha tocado. */
  readonly solido?: string;
}

class Levantable {
  private readonly raiz: HTMLElement;
  private readonly plancha: HTMLElement;
  private readonly relatos: readonly HTMLElement[];
  /** De qué es parte cada pieza. */
  private readonly padres: ReadonlyMap<string, string>;
  /** El texto del capítulo que va con la lámina. En una sola página ocupa el sitio de los relatos. */
  private readonly texto: HTMLElement | null;
  private readonly vuelta: Vuelta;
  /** El número de la lámina. Con el dibujo ocupándolo todo, es el camino de vuelta al papel. */
  private readonly entera: HTMLButtonElement;
  private readonly dicho: HTMLElement;
  private guion: Guion | null = null;
  /** Los casos que se han contado con los números que ha puesto quien lee. */
  private readonly conOtros = new Map<string, ConOtrosNumeros>();
  /** De cada caso, lo último que se ha pedido con otros números. */
  private readonly pedidos = new Map<string, ConOtrosNumeros>();
  private poses: readonly Pose[] = [];
  /** Lo que hay en cada paso, y cómo se cuenta con otros números. */
  private readonly pedirDibujo = unaVez(async () => {
    this.guion = await this.leerGuion();
  });
  private readonly pedirMotor = unaVez(async () => {
    await Promise.all([this.pedirDibujo(), import('#ui/motor/motor.ts')]);
  });
  private aire: EnElAire | null = null;
  private vista: Vista | null = null;
  private viaje: Viaje | null = null;
  private salida = 0;
  /** Lo que ya lleva andado el viaje al salir: todo, si el lector ha pedido menos movimiento. */
  private ventaja = 0;
  private cuadro = 0;
  /** Dónde se está o a dónde se va. `null`, en el papel. */
  private sitio: Sitio | null = null;
  private volviendo = false;
  /** De qué punto del camino a cuál va este viaje, y por dónde se anda. */
  private tramo: readonly [desde: number, hasta: number] = [0, 0];
  private avance = 0;
  private giro = { gira: 0, sube: 0 };
  /** Lo que mide la letra más pequeña que enseña la estampa, en píxeles. */
  private letraImpresa = LEGIBLE;
  /** Cambia cada vez que el lector toca algo: lo que se estuviera contando se calla. */
  private turno = 0;
  private senalada: string | null = null;
  /** Deja de ser cierto si no tiene montaje, o si no hay tarjeta gráfica. Antes de intentarlo no se sabe. */
  private seLevanta = true;
  /** La pieza de la que se habla, si no hay manera de levantarla: se queda señalada en la estampa. */
  private fija: string | null = null;
  private mano: EnMano | null = null;
  private gesto: Gesto | null = null;
  private soltada = -Infinity;
  /** Dónde está escrito el nombre, y lo que había en la lámina la última vez que se le buscó sitio. */
  private escrito: ({ readonly pieza: string } & Puesto) | null = null;
  /** Con qué se escribió la última vez. Mientras sea lo mismo, está bien donde está, y buscarle sitio cuesta. */
  private escritoCon = '';
  private medido: { readonly clave: string; readonly formas: readonly Forma[] } = { clave: '', formas: [] };
  private mudanza = -Infinity;
  private visto: Visto = { clave: '', bultos: [], letras: () => [] };
  private anclado: { readonly clave: string; readonly anclas: readonly Ancla[] } = { clave: '', anclas: [] };
  private deshacerGiro: (ms: number) => void = () => undefined;
  private alLlegar: () => void = () => undefined;

  constructor(raiz: HTMLElement) {
    this.raiz = raiz;
    this.plancha = pedir(raiz, '.plancha', HTMLElement);
    this.dicho = pedir(raiz, '.dicho', HTMLElement);
    this.relatos = [...raiz.querySelectorAll<HTMLElement>('.relato')];
    this.padres = new Map(
      this.relatos.flatMap(({ dataset: { pieza, padre } }) =>
        pieza === undefined || padre === undefined ? [] : [[pieza, padre] as const],
      ),
    );
    this.texto = raiz.querySelector<HTMLElement>('.texto');
    this.vuelta = ponerVuelta(raiz, pedir(raiz, '.relatos', HTMLElement), () => this.columnas);
    this.entera = pedir(raiz, '.entera', HTMLButtonElement);
    this.entera.addEventListener('click', () => {
      // Al papel, si está levantada; si no, a verla entera.
      if (this.aire !== null) void this.posar();
      else void this.irA(this.relatos[0]?.dataset['pieza'] ?? '');
    });
    raiz.dataset['viva'] = '';
    this.ensenar(this.relatos[0]);
    escribir(this.dicho, '');
    // Se ha levantado para mirarla: la rueda, encima de ella, no pasa la hoja. En el resto de la página, sí.
    this.plancha.addEventListener(
      'wheel',
      (evento) => {
        if (this.aire !== null && !evento.ctrlKey) evento.stopPropagation();
      },
      { passive: true },
    );
    this.plancha.addEventListener(
      'pointerenter',
      () => {
        void hayQueGastarPoco().then((poco) => (poco ? undefined : this.pedirMotor()));
      },
      { once: true },
    );
    this.alAcercarse(() => void this.prepararMotor());
    new ResizeObserver(() => {
      this.amoldar(false);
      this.medirLoLeido();
    }).observe(raiz);
    this.escuchar();
  }

  /** Va a una pieza, esté donde esté. De las que no se dibujan se lee su relato mirando la que tienen al lado. */
  async irA(pieza: string, solido?: string): Promise<void> {
    const turno = this.callar();
    const relato = this.relatos.find((uno) => uno.dataset['pieza'] === pieza);
    if (relato === undefined) return;
    this.raiz.dataset['contando'] = '';
    this.ensenar(relato);
    const seVe = relato.dataset['seVeEn'] ?? pieza;
    this.senalarMientras(seVe);
    await this.pedirMotor();
    const parada = this.guion?.paradas.findIndex((una) => una.pieza === seVe) ?? -1;
    if (turno !== this.turno) return;
    if (parada >= 0)
      await this.ir({ caso: null, parada, ...this.unaDe(parada), ...(solido !== undefined && { solido }) });
    else this.separarDelPapel(false);
  }

  /** Volver a pedir la parada en la que ya se está, si enseña varias iguales, va a una sola, y otra vez, a todas. */
  private unaDe(parada: number): Pick<Sitio, 'ejemplar'> {
    const { sitio, volviendo } = this;
    const primera = this.guion?.paradas[parada]?.deUna?.primera;
    const estaba = this.seVeEnElAire && sitio?.caso === null && sitio.parada === parada && !volviendo;
    return estaba && sitio.ejemplar === undefined && primera !== undefined ? { ejemplar: primera } : {};
  }

  /** Un paso atrás: de la que se miraba sola, a todas las iguales, y de ahí, al papel. */
  private async volver(): Promise<void> {
    const { sitio } = this;
    if (sitio?.ejemplar === undefined || this.volviendo) return this.posar();
    this.callar();
    return this.ir({ caso: sitio.caso, parada: sitio.parada });
  }

  /** Va a un paso de un caso. */
  async irAlPaso(caso: string, parada: number): Promise<void> {
    const { turno } = this;
    const relato = this.relatos.find((uno) => uno.dataset['casoDe'] === caso);
    if (relato === undefined) return;
    this.raiz.dataset['contando'] = '';
    this.ensenar(relato, parada);
    this.senalarMientras(relato.querySelectorAll<HTMLElement>('[data-paso]')[parada]?.dataset['de'] ?? null);
    await this.pedirMotor();
    // Mientras llegaba el motor se ha pasado la hoja, o se ha tocado otra cosa.
    if (turno !== this.turno) return;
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

  /**
   * Lo mismo, con los números que ha puesto quien lee. Lo que se lee se cambia antes de que se mueva nada. Contesta que no
   * si no ha llegado el dibujo, que es quien sabe hacer la cuenta.
   */
  async contarCon(caso: string, con: Puestos, { titulo, pasos }: Escrito): Promise<boolean> {
    const turno = this.callar();
    // «Contar» ya está pulsado, y un color se pinta en el acto. Con las letras del título hay que colocar la lámina, que
    // en un teléfono se nota: se cambian en la imagen siguiente.
    const llega = this.pedirDibujo().then(
      () => true,
      () => false,
    );
    const [haLlegado] = await Promise.all([llega, trasPintar()]);
    if (!haLlegado) return false;
    const contado = this.guion?.contar?.[caso]?.(con);
    if (contado === undefined) throw new RangeError(`No se sabe contar «${caso}» con otros números`);
    this.pedidos.set(caso, contado);
    titulo(contado);
    await trasPintar();
    // Dos veces seguidas: el título ya es el de la segunda, y ella escribe sus pasos.
    if (this.pedidos.get(caso) !== contado) return true;
    this.conOtros.set(caso, contado);
    pasos(contado);
    // Es otra cuenta: se va derecho a su principio, sin deshacer la que se estaba viendo.
    if (this.sitio?.caso === caso) this.avance = 0;
    if (turno === this.turno) void this.contar(caso);
    return true;
  }

  callar(): number {
    this.turno += 1;
    return this.turno;
  }

  get enElAire(): boolean {
    return this.aire !== null;
  }

  /**
   * Vuelve al papel, y se cumple cuando ya está impresa otra vez. Con prisa, porque se va a pasar la página, no hay
   * viaje de vuelta: lo levantado se deshace encima del grabado. Tampoco lo hay si no había llegado a verse.
   */
  async posar(prisa?: number): Promise<void> {
    this.callar();
    if (this.aire === null) {
      // El libro lo pide en cada hoja que se pasa. Si no se estaba leyendo nada de ella, se queda como está.
      if (this.raiz.dataset['contando'] !== undefined) this.dejarDeContar();
      return;
    }
    if (prisa === undefined && this.aire.seVe) return this.ir(null);
    this.pararse();
    const recogida = this.recoger(
      prefiereMenosMovimiento() || !this.aire.seVe ? 0 : prisa,
      prisa === undefined ? null : this.raiz.closest('[data-libro]'),
    );
    this.alLlegar();
    await recogida;
  }

  private pararse(): void {
    cancelAnimationFrame(this.cuadro);
    this.cuadro = 0;
    this.viaje = null;
  }

  /** El navegador se ha llevado la tarjeta gráfica. Lo que se estaba leyendo se sigue leyendo, sobre la estampa. */
  private caer(): void {
    const pieza = this.paradaDe(this.sitio)?.pieza ?? null;
    this.pararse();
    const { aire } = this;
    this.dejarEnElPapel();
    aire?.capa.remove();
    this.fijarEnLaEstampa(pieza);
    this.separarDelPapel(false);
    this.alLlegar();
  }

  senalar(pieza: string | null): void {
    const cual = pieza ?? this.fija;
    if (this.senalada === cual) return;
    this.senalada = cual;
    const grupos = [...this.plancha.querySelectorAll<SVGElement>('[data-pieza]')];
    const suyas = this.lasQueEnciende(cual, new Set(grupos.map(({ dataset }) => dataset['pieza'] ?? '')));
    for (const grupo of grupos)
      grupo.toggleAttribute('data-encendida', suyas.includes(grupo.dataset['pieza'] ?? ''));
    this.destacar();
  }

  /** De lo que hay dibujado, lo que se enciende al hablar de una pieza o de una sola de varias iguales, como `chip#4`. */
  private lasQueEnciende(quien: string | null, dibujadas: ReadonlySet<string>): readonly string[] {
    if (quien === null) return [];
    const [pieza = '', ejemplar] = quien.split('#');
    const seVeEn = this.relatos.find((uno) => uno.dataset['pieza'] === pieza)?.dataset['seVeEn'];
    const suyas = loQueSeEnciende(pieza, { dibujadas, padres: this.padres, seVeEn });
    return ejemplar === undefined ? suyas : suyas.map((una) => `${una}#${ejemplar}`);
  }

  /** Hasta que se levanta, y si no hay con qué, la pieza se señala en la estampa: se ve en cuanto se toca. */
  private senalarMientras(pieza: string | null): void {
    if (this.seVeEnElAire) return;
    this.fijarEnLaEstampa(pieza);
    this.separarDelPapel(pieza !== null);
  }

  /** Si ya hay una imagen del motor. Hasta entonces lo que se ve, y lo que se toca, es la estampa. */
  private get seVeEnElAire(): boolean {
    return this.aire?.seVe === true;
  }

  private fijarEnLaEstampa(pieza: string | null): void {
    if (this.fija === pieza) return;
    this.fija = pieza;
    this.senalar(null);
  }

  /**
   * En el aire se destaca lo que se señala y, si no se señala nada, la pieza de la que se habla. Al leer una, lo demás se
   * apaga, si es que hay algo que encender. Al volver al papel se deja todo como en la estampa, que es lo que hay debajo.
   */
  private destacar(): void {
    const { aire, sitio } = this;
    if (aire === null || sitio === null) return;
    const leida = this.volviendo ? undefined : this.paradaDe(sitio)?.pieza;
    const una = sitio.ejemplar === undefined ? '' : `#${sitio.ejemplar}`;
    const cual =
      this.senalada ??
      (leida === undefined || leida === this.guion?.paradas[0]?.pieza ? null : `${leida}${una}`);
    const montado = this.trazadoDe(sitio)?.montajeEn(sitio.parada) ?? aire.montada;
    const encendidas = this.lasQueEnciende(cual, dibujadasEn(montado));
    const seApagan = !this.volviendo && sitio.caso === null && sitio.parada > 0 && encendidas.length > 0;
    aire.escena.destacar(encendidas);
    aire.escena.ir({ foco: seApagan ? 0.35 : 0 });
  }

  private trazadoDe({ caso }: Sitio): Trazado | undefined {
    return caso === null ? (this.guion ?? undefined) : (this.conOtros.get(caso) ?? this.guion?.casos[caso]);
  }

  private paradaDe(sitio: Sitio | null): Parada | undefined {
    return sitio === null ? undefined : this.caminoDe(sitio)[sitio.parada];
  }

  /** Las paradas de un camino. Si se está mirando una sola de varias iguales, la suya se ve desde ella. */
  private caminoDe(sitio: Sitio): readonly Parada[] {
    const paradas = this.trazadoDe(sitio)?.paradas ?? [];
    if (sitio.solido !== undefined) return yendoA(paradas, sitio.parada, sitio.solido);
    return sitio.ejemplar === undefined ? paradas : deCerca(paradas, sitio.parada, sitio.ejemplar);
  }

  /** Las paradas de un camino, vistas desde donde se leen al tamaño que tiene ahora la lámina. */
  private paradasDe(sitio: Sitio): readonly Parada[] {
    const paradas = this.caminoDe(sitio);
    const { estampa } = this;
    const puntos = estampa.querySelector<SVGSVGElement>('svg.lineas')?.viewBox.baseVal.height ?? 0;
    const punto = puntos > 0 ? estampa.offsetHeight / puntos : 1;
    return aSuTamano(paradas, this.aire?.estrecha === true ? 'estrecho' : 'ancho', punto || 1);
  }

  private async ir(sitio: Sitio | null): Promise<void> {
    await this.pedirMotor();
    const { guion } = this;
    if (guion === null) {
      this.seLevanta = false;
      this.separarDelPapel(false);
      return;
    }
    if (this.aire === null && sitio !== null) {
      const { turno } = this;
      await this.despegar(guion);
      // Mientras se abría el motor se ha tocado otra cosa, y de esa se encarga quien la ha pedido.
      if (turno !== this.turno) return;
    }
    const { aire } = this;
    if (aire === null) return;

    const desde = this.vista ?? impresa(this.poses);
    const hasta =
      sitio === null ? impresa(this.poses) : vistaDe(sitio.parada, this.paradasDe(sitio), this.poses);
    if (sitio !== null) {
      // De una pieza a otra no se pasa por las que hay en medio, si cada una tiene su montaje.
      const seguido = this.sitio?.caso === sitio.caso && (sitio.caso !== null || guion.aSaltos !== true);
      this.tramo = [seguido ? this.avance : sitio.parada, sitio.parada];
      this.sitio = sitio;
    } else this.tramo = [this.avance, this.avance];
    this.volviendo = sitio === null;
    this.mano = null;
    this.destacar();
    // Quien no ve la cámara tiene que saber que se ha acercado a una sola, o que vuelve a haber varias.
    if (sitio !== null && this.paradaDe(sitio)?.deUna !== undefined) {
      const nombre = this.nombreDe(this.paradaDe(sitio)?.pieza);
      escribir(this.dicho, sitio.ejemplar === undefined ? nombre : `${nombre}, de cerca`);
    }

    const ocurreAlgo = this.sitio?.caso !== null && this.tramo[0] !== this.tramo[1];
    this.viaje = viajar(desde, hasta, ocurreAlgo ? POR_PASO : 0);
    const { duracion } = this.viaje;
    this.ventaja = prefiereMenosMovimiento() ? duracion : 0;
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
    if (aire.seVe) this.salir();
    // La primera imagen es la del principio del viaje, y hasta que no está no se sale: la tarjeta puede tardar.
    else this.poner(this.viaje.en(this.ventaja));
    await llegada;
  }

  private salir(): void {
    this.salida = performance.now() - this.ventaja;
    if (this.cuadro === 0) this.cuadro = requestAnimationFrame(this.pintar);
  }

  /** La primera vez que está en las páginas que se ven o en las que vienen detrás. */
  private alAcercarse(hacer: () => void): void {
    const observador = new IntersectionObserver(
      (vistas) => {
        if (!vistas.some(({ isIntersecting }) => isIntersecting)) return;
        observador.disconnect();
        hacer();
      },
      // Las páginas van una al lado de otra: a la derecha, a un ancho, está la siguiente.
      { root: this.raiz.closest('.paginas'), rootMargin: '0px 100% 0px 0px' },
    );
    observador.observe(this.plancha);
  }

  /**
   * Abre el motor antes de que se toque nada. La primera vez, la tarjeta tarda en prepararse varios segundos, y crearlo
   * ocupa a la página un momento: se hace con la lámina cerca, sin ninguna hoja en el aire y en un rato libre.
   */
  private async prepararMotor(): Promise<void> {
    if (await hayQueGastarPoco()) return;
    const { abrirMotor } = await import('#ui/motor/motor.ts');
    const libro = this.raiz.closest<HTMLElement>('[data-libro]');
    do {
      await sinHojaEnElAire(libro);
      await ratoLibre();
    } while (seEstaPasando(libro));
    abrirMotor();
    // Y el dibujo, que si no se pide al tocarla.
    await ratoLibre();
    await this.pedirMotor().catch(() => null);
  }

  private async leerGuion(): Promise<Guion | null> {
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

  private async despegar(guion: Guion): Promise<void> {
    const { turno } = this;
    const { abrirMotor } = await import('#ui/motor/motor.ts');
    // Abrirlo puede parar a la página un momento: antes, que se vea ya qué pieza se ha tocado y qué se dice de ella.
    await trasPintar();
    // Dos toques seguidos: manda el último. Y si se ha pasado la hoja, se queda en el papel.
    if (this.aire !== null || turno !== this.turno) return;
    const motor = abrirMotor();
    if (motor === null) {
      this.seLevanta = false;
      this.separarDelPapel(false);
      return;
    }
    const { ancho, estrecho } = guion.reposo;
    const montada = guion.enElPapel ?? guion.montajeEn(0);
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
    // Sin escribir nada todavía, y ya transparente: si se borrara después, se vería cómo se apaga.
    rotulo.style.opacity = '0';
    capa.append(marco, hilo, rotulo);
    // Hereda el color de su volumen aunque no cuelgue de su página.
    const volumen = this.raiz.closest<HTMLElement>('[data-volumen]')?.dataset['volumen'];
    if (volumen !== undefined) capa.dataset['volumen'] = volumen;
    document.body.append(capa);
    this.situar(capa);
    // El nombre se escribirá al llegar. Se mide ya, con la lámina quieta: después sería un tirón a mitad del vuelo.
    this.escribirNombre(capa, rotulo, this.leyendo?.dataset['nombre'] ?? '');
    const puntos = this.puntosEn(marco);
    const escena = motor.montar(marco, conPoses(montada, this.poses), {
      margen: MARGEN,
      ...(puntos !== null && { puntos }),
    });
    escena.fijar({ levanta: 0, materia: 0, despiece: 0 });
    const { offsetWidth, offsetHeight } = this.estampa;
    const mide = { ancho: offsetWidth, alto: offsetHeight };
    const aire: EnElAire = { escena, capa, marco, hilo, rotulo, estrecha, montada, mide, seVe: false };
    escena.alPintar = () => {
      if (!aire.seVe) {
        aire.seVe = true;
        // Empieza a la altura que haya alcanzado la estampa, justo encima de ella, y bajan a la vez.
        marco.animate([{ transform: `translateY(${loQueSube(this.estampa)}px)` }, { transform: 'none' }], {
          duration: AL_DESPEGAR,
          easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
        });
        this.separarDelPapel(false);
        this.raiz.dataset['enElAire'] = '';
        this.entera.ariaExpanded = 'true';
        this.fijarEnLaEstampa(null);
        this.salir();
      }
      this.recortar();
      this.enmarcar();
      this.rotular();
    };
    escena.alPerder = () => {
      this.caer();
    };
    this.vista = impresa(this.poses);
    this.aire = aire;
  }

  /** La primera imagen tarda en llegar, y mientras tanto la estampa sube un poco: se ve que ha respondido. */
  private separarDelPapel(si: boolean): void {
    this.raiz.toggleAttribute('data-despega', si && this.seLevanta);
  }

  /** Los puntos de la estampa que caben a lo ancho de un marco. Con ellos, el motor raya como el grabado. */
  private puntosEn(marco: HTMLElement): number | null {
    const { estampa } = this;
    const puntos = estampa.querySelector<SVGSVGElement>('svg.lineas')?.viewBox.baseVal.width ?? 0;
    const suyo = estampa.getBoundingClientRect().width;
    return puntos > 0 && suyo > 0 ? (puntos * marco.getBoundingClientRect().width) / suyo : null;
  }

  /**
   * El libro se ha vuelto a componer, como al girar el teléfono, y la lámina puede haber cambiado de sitio y de tamaño.
   * Se sigue en la misma pieza. Si la estampa es otra, la lámina se levanta otra vez desde ella; y si ya no está en las
   * páginas que se ven, se queda en el papel.
   */
  amoldar(conElLibroQuieto: boolean): void {
    const { aire, sitio, volviendo } = this;
    // Al imprimir también cambia todo de sitio, y al acabar vuelve a estar como estaba.
    if (aire === null || matchMedia('print').matches) return;
    if (!estaALaVista(this.raiz)) {
      // Al cambiar la ventana, esto llega antes de que el libro vuelva a la página que se leía.
      if (!conElLibroQuieto) return;
      this.callar();
      this.pararse();
      void this.recoger();
      this.alLlegar();
      return;
    }
    this.situar();
    const { estampa } = this;
    const { offsetWidth, offsetHeight } = estampa;
    if (offsetWidth === aire.mide.ancho && offsetHeight === aire.mide.alto) return;
    aire.mide = { ancho: offsetWidth, alto: offsetHeight };
    this.dejarElGesto();
    if ((estampa.dataset['como'] === 'estrecho') === aire.estrecha) {
      void this.ir(volviendo ? null : sitio);
      return;
    }
    this.pararse();
    this.dejarEnElPapel();
    void quitarDelAire(aire);
    if (sitio !== null && !volviendo) void this.ir(sitio);
    else {
      this.dejarDeContar();
      this.alLlegar();
    }
  }

  /** La capa va encima de la estampa, en coordenadas del documento. */
  private situar(capa = this.aire?.capa): void {
    if (capa === undefined) return;
    const { estampa } = this;
    const { top, height, width: suyo } = estampa.getBoundingClientRect();
    this.letraImpresa = letraMinimaEn(suyo);
    // En el libro abierto, el filete va de lado a lado de la caja aunque el dibujo sea más estrecho.
    const { left, width } = (
      estampa.dataset['como'] === 'ancho' ? this.plancha : estampa
    ).getBoundingClientRect();
    Object.assign(capa.style, {
      left: `${left + scrollX}px`,
      top: `${top - loQueSube(estampa) + scrollY}px`,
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
    // Al volver se recoge lo que se había movido: abajo espera la estampa, que está como en el papel.
    const enElPapel = this.volviendo ? this.guion?.enElPapel : undefined;
    const toca = enElPapel ?? this.trazadoDe(sitio)?.montajeEn(this.avance) ?? aire.montada;
    const visto = conPoses(toca, poses);
    // Entre piezas, lo que cambia lo llevan los resortes. En un caso, cada instante trae ya sus números.
    if (toca !== aire.montada && (sitio.caso === null || this.trazadoDe(sitio)?.aSaltos === true))
      aire.escena.poner(visto, 'moviendo');
    aire.escena.poner(visto, 'de-golpe');
    aire.montada = toca;
    // En el papel se ven los letreros que ha dejado la estampa. En el aire, todo el que se lee.
    const letraMinima = mezcla(this.letraImpresa, SE_QUITA, levanta);
    aire.escena.fijar({ levanta, materia, hondura, letraMinima, ...this.giro });
    const pisos = niveles(toca);
    despieces.forEach((despiece, nivel) => {
      // En el papel no hay nada cortado: el corte se abre según se levanta la lámina.
      const corte = (pisos[nivel]?.corte?.parte ?? 0) * levanta;
      aire.escena.fijar({ nivel, despiece, corte });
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
    if (parada === undefined || performance.now() - this.soltada < DE_VUELTA) return null;
    if (parada.ancla === undefined) return { pieza: parada.pieza, en: null };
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

  /**
   * Lo que se ve de la lámina. Solo se vuelve a mirar si ha cambiado algo desde la última vez, y eso lo dice la cámara que
   * ha pintado y no la que se le ha pedido: con el equipo ocupado, la última puede tardar en llegar.
   */
  private loQueSeVe({ escena, marco, montada }: EnElAire): Visto {
    const nivel = this.paradaDe(this.sitio)?.nivel ?? 0;
    const despiece = this.vista?.despieces[nivel] ?? 0;
    const mirada = this.miradaEn({ escena, marco }, nivel);
    const senales = SENALES.flatMap((p) => Object.values(mirada.proyector(p)));
    const clave = [nivel, this.avance, despiece, ...mirada.ojo, ...senales].join();
    if (this.visto.clave === clave) return this.visto;
    const solidos = niveles(montada)[nivel]?.solidos ?? [];
    let letras: readonly Suelto[] | null = null;
    this.visto = {
      clave,
      bultos: bultosDe(solidos, despiece, mirada),
      letras: () => (letras ??= letrasALaVista(solidos, despiece, mirada, SE_QUITA)),
    };
    return this.visto;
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

  private nombreDe(pieza: string | undefined): string {
    return this.relatos.find((uno) => uno.dataset['pieza'] === pieza)?.dataset['nombre'] ?? '';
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

    const { pieza, corrido } = colgado;
    const formas = this.escribirNombre(aire.capa, aire.rotulo, this.nombreDe(pieza));
    const [ancho, alto] = [aire.marco.clientWidth, aire.marco.clientHeight];
    const { clave, bultos: quietos, letras: todas } = this.loQueSeVe(aire);
    const bultos = corrido === undefined ? quietos : llevados(quietos, this.mano?.detras, corrido);
    // Mientras se gira o se lleva una pieza no se mira lo que hay escrito, que cambia a cada instante. Al parar, sí.
    const quieta = corrido === undefined && this.gesto?.arrastra !== true;
    const letras = quieta ? todas : () => [];
    const suyo = this.escrito?.pieza === pieza ? this.escrito : null;
    const con = [pieza, colgado.en, corrido, ancho, alto, this.medido.clave, clave, quieta].join('|');
    if (suyo !== null && this.escritoCon === con) return;
    const { forma, rumbo, caja, linea } = nombrar(
      {
        pieza,
        medidas: formas,
        anclas: this.anclasEn(aire, colgado, bultos, letras),
        otras: () => this.lasQueSeVen(aire, pieza, letras()),
        antes: suyo,
      },
      bultos,
      paginaDeNombres({ ancho, alto }, !aire.estrecha),
      letras(),
    );
    this.escrito = { pieza, forma, rumbo };
    const seMuda =
      suyo !== null &&
      (suyo.forma !== forma || suyo.rumbo?.angulo !== rumbo?.angulo || suyo.rumbo?.lejos !== rumbo?.lejos);
    if (seMuda) {
      // Donde estaba ya no vale: se borra y se escribe en su sitio nuevo.
      this.mudanza = performance.now();
      this.volverARotular(DE_MUDANZA);
      aire.hilo.style.opacity = aire.rotulo.style.opacity = '0';
      return;
    }
    this.escritoCon = con;
    aire.rotulo.style.inlineSize = `${formas[forma]?.renglon ?? 0}px`;
    aire.rotulo.style.transform = `translate(${caja[0]}px, ${caja[1]}px)`;
    if (linea === null) {
      aire.hilo.replaceChildren();
      return;
    }
    const [desde, hasta] = linea;
    const d = `M${desde.join(' ')}L${hasta.join(' ')}`;
    aire.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${desde[0]}" cy="${desde[1]}" r="3.4"/>`;
  }

  /** De qué puntos de la pieza puede colgar su nombre: del suyo o, si no lo tiene o no se ve, de cualquiera que se vea. */
  private anclasEn(
    aire: EnElAire,
    { pieza, quien, en }: Colgado,
    bultos: readonly Bulto[],
    letras: () => readonly Suelto[],
  ): readonly Ancla[] {
    const { clientWidth, clientHeight } = aire.marco;
    if (en !== null && en[0] >= 0 && en[1] >= 0 && en[0] <= clientWidth && en[1] <= clientHeight)
      return [{ quien: quien ?? duenoDe(pieza, en, bultos), en }];
    return this.lasQueSeVen(aire, pieza, letras());
  }

  private lasQueSeVen(aire: EnElAire, pieza: string, letras: readonly Suelto[]): readonly Ancla[] {
    const clave = `${pieza} ${this.visto.clave} ${String(letras.length)}`;
    if (this.anclado.clave !== clave) {
      const nivel = this.paradaDe(this.sitio)?.nivel ?? 0;
      const solidos = niveles(aire.montada)[nivel]?.solidos ?? [];
      const despiece = this.vista?.despieces[nivel] ?? 0;
      const mirada = this.miradaEn(aire, nivel);
      this.anclado = { clave, anclas: anclasDe(pieza, solidos, despiece, mirada, fueraDe(letras)) };
    }
    return this.anclado.anclas;
  }

  /** Escribe un nombre y mide lo que ocupa en uno, dos y tres renglones. */
  private escribirNombre(capa: HTMLElement, rotulo: HTMLElement, nombre: string): readonly Forma[] {
    const { offsetWidth, offsetHeight } = capa;
    const clave = `${nombre} ${offsetWidth} ${offsetHeight}`;
    escribir(rotulo, nombre);
    if (this.medido.clave !== clave) {
      this.medido = { clave, formas: RENGLONES.map((maximo) => medir(rotulo, maximo)) };
    }
    return this.medido.formas;
  }

  private volverARotular(ms: number): void {
    setTimeout(() => {
      this.rotular();
    }, ms + 20);
  }

  /**
   * Quita lo levantado y deja la lámina en el papel, lista para tocarse otra vez. Si mientras se funde se toca otra
   * pieza, se levanta de nuevo sin nada de la que se va.
   */
  private async recoger(fundido = 0, libro: HTMLElement | null = null): Promise<void> {
    const { aire } = this;
    this.dejarEnElPapel();
    this.dejarDeContar();
    if (aire !== null) await quitarDelAire(aire, fundido, libro);
  }

  private dejarEnElPapel(): void {
    this.aire = null;
    this.vista = null;
    this.sitio = null;
    this.mano = null;
    this.avance = 0;
    this.volviendo = false;
    this.escrito = null;
    // La próxima vez sale del papel tal como está impresa.
    this.giro = { gira: 0, sube: 0 };
    this.deshacerGiro = () => undefined;
    delete this.raiz.dataset['enElAire'];
    delete this.raiz.dataset['enMano'];
    this.entera.ariaExpanded = 'false';
  }

  private dejarDeContar(): void {
    delete this.raiz.dataset['contando'];
    this.fijarEnLaEstampa(null);
    this.separarDelPapel(false);
    // En una sola página vuelve el texto del capítulo, y el hilo, al principio.
    if (this.leyendo === this.texto) this.ensenar(this.relatos[0]);
    this.medirLoLeido();
  }

  /** Al rehacer sus páginas, el libro puede haber cambiado la lámina de sitio, y entonces el relato vuelve a su principio. */
  seguirLeyendo(): void {
    if (!this.vuelta.enSuHoja()) this.medirLoLeido();
  }

  /** En cuántas hojas cae lo que se está leyendo, y si en el papel queda alto para leerlo. */
  medirLoLeido(): void {
    this.vuelta.medir();
    const { columnas, raiz } = this;
    if (columnas === undefined || raiz.dataset['contando'] !== undefined) return;
    const renglon = Number.parseFloat(getComputedStyle(columnas).lineHeight);
    const cabePoco = columnas.clientHeight < PARA_LEER * renglon;
    raiz.toggleAttribute('data-sin-sitio', cabePoco && raiz.hasAttribute('data-sigue'));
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
    const hilo = [...this.raiz.querySelectorAll<HTMLElement>('.hilo-de-paradas li')];
    const aqui = hilo.findIndex((una) => una.querySelector('[aria-current]') !== null);
    hilo.forEach((una, i) => {
      situarEnElHilo(una, aqui === -1 ? undefined : LUGARES[i - aqui + 1]);
    });
    const pasos = [...relato.querySelectorAll<HTMLElement>('[data-paso]')];
    pasos.forEach((boton, i) => {
      marcar(boton, i === paso ? 'step' : null);
    });
    relato.toggleAttribute('data-en-paso', pasos[paso] !== undefined);
    if (nuevo) this.vuelta.olvidar();
    this.medirLoLeido();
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

  private get columnas(): HTMLElement | undefined {
    const { leyendo } = this;
    return leyendo && columnasDe(leyendo);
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
    const { bultos } = this.loQueSeVe(aire);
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
      colgado?.pieza === hay.pieza &&
      colgado.en !== null &&
      duenoDe(hay.pieza, colgado.en, this.loQueSeVe(aire).bultos) === quien;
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

  /** La pieza que se lleva vuelve a su sitio y lo que se mueva a partir de ahora no cuenta. */
  private dejarElGesto(): void {
    const seArrastraba = this.gesto?.arrastra === true;
    this.gesto = null;
    this.soltar();
    if (seArrastraba) this.volverARotular(0);
  }

  /**
   * Tocar una pieza lleva a ella; tocar la que ya se mira, a la siguiente; tocar el papel, al papel. Si se miran varias
   * iguales a la vez, tocar una la acerca, y entonces tocar el papel vuelve a todas. Arrastrar una pieza suelta la saca
   * de su sitio, y arrastrar lo demás lo gira todo. Manda el primer dedo; con dos se amplía la página.
   */
  private escuchar(): void {
    let enUnaPieza = false;
    let mirando = 0;
    /** De las que hay varias iguales, además, cuál: solo se sabe en el aire. */
    const halladaEn = ({ clientX, clientY, pointerType }: PointerEvent): Hallazgo | null =>
      this.seVeEnElAire ? this.tocada(clientX, clientY, pointerType === 'touch') : null;
    const piezaEn = (suceso: PointerEvent): string | null => {
      const { target } = suceso;
      if (this.seVeEnElAire) return halladaEn(suceso)?.pieza ?? null;
      if (!(target instanceof Element)) return null;
      return target.closest<SVGElement>('[data-pieza]')?.dataset['pieza'] ?? null;
    };
    /** Al tocar vale también el papel que queda entre las piezas. Con la lámina en el aire, no: ahí se deja. */
    const tocadaEn = (suceso: PointerEvent): string | null =>
      piezaEn(suceso) ?? (this.seVeEnElAire ? null : this.laDeAlLado(suceso.clientX, suceso.clientY));
    const sobreUnNombre = ({ target }: Event): boolean =>
      target instanceof Element && target.closest('a') !== null;

    this.plancha.addEventListener('pointerdown', (suceso) => {
      if (!suceso.isPrimary) {
        if (this.gesto !== null) this.gesto.conOtro = true;
        return;
      }
      this.dejarElGesto();
      enUnaPieza =
        suceso.button === 0 && !sobreUnNombre(suceso) && (this.seVeEnElAire || tocadaEn(suceso) !== null);
      if (!enUnaPieza) return;
      // Lo que empieza en una pieza es de la lámina: que no se pase la página. Entre ellas, tocar levanta la lámina y
      // arrastrar pasa la hoja, como en cualquier otro papel.
      const enElPapel = !this.seVeEnElAire && piezaEn(suceso) === null;
      if (!enElPapel) suceso.stopPropagation();
      if (this.seVeEnElAire) {
        // Si aún se está levantando, posar el dedo no la para: se sabrá qué se quiere al levantarlo.
        this.callar();
        // Un tirón rápido sale de la lámina antes del primer aviso, y hay que saber dónde acaba.
        this.plancha.setPointerCapture(suceso.pointerId);
      }
      this.gesto = {
        dedo: suceso.pointerId,
        x: suceso.clientX,
        y: suceso.clientY,
        ...this.giro,
        enElPapel,
        arrastra: false,
        conOtro: false,
      };
    });
    this.plancha.addEventListener('pointermove', (suceso) => {
      const { gesto } = this;
      if (gesto === null) {
        // Con un botón apretado se está en otra cosa, como elegir texto: por aquí solo se pasa.
        if (sobreUnNombre(suceso) || suceso.pointerType === 'touch' || suceso.buttons !== 0 || mirando !== 0)
          return;
        // Preguntar qué hay debajo cuesta: una vez por imagen como mucho.
        mirando = requestAnimationFrame(() => {
          mirando = 0;
          if (this.viaje === null) this.senalar(piezaEn(suceso));
        });
        return;
      }
      if (suceso.pointerId !== gesto.dedo) return;
      if (suceso.buttons === 0) {
        // Se ha soltado donde nadie lo ha visto.
        this.dejarElGesto();
        return;
      }
      const [dx, dy] = [suceso.clientX - gesto.x, suceso.clientY - gesto.y];
      const llega = Math.hypot(dx, dy) >= ARRASTRE;
      if (gesto.enElPapel && llega) {
        this.gesto = null;
        enUnaPieza = false;
        return;
      }
      if (!this.seVeEnElAire || (!gesto.arrastra && !llega)) return;
      if (!gesto.arrastra) {
        gesto.arrastra = true;
        this.plancha.setPointerCapture(suceso.pointerId);
        this.mano = this.coger(gesto.x, gesto.y);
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
        gira: gesto.gira - dx * GRADOS_POR_PIXEL,
        sube: limitar(gesto.sube + dy * GRADOS_POR_PIXEL, -40, 40),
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
      const { gesto } = this;
      if (gesto?.dedo !== suceso.pointerId) return;
      if (suceso.pointerType === 'touch') this.senalar(null);
      this.dejarElGesto();
      if (gesto.arrastra || gesto.conOtro) return;
      const pieza = tocadaEn(suceso);
      const { sitio } = this;
      if (pieza === null) void this.volver();
      else if (sitio?.caso === null && this.paradaDe(sitio)?.pieza === pieza) {
        // Tocar dos veces seguidas es pedir lo mismo: hasta que no se ve levantada, no hay siguiente.
        if (!this.seVeEnElAire) return;
        const { ejemplar = null, solido = '' } = halladaEn(suceso) ?? {};
        const { deUna, iguales } = this.paradaDe(sitio) ?? {};
        if (iguales?.lejos[solido] !== undefined && solido !== (sitio.solido ?? iguales.una)) {
          this.callar();
          void this.ir({ ...sitio, solido });
          return;
        }
        if (deUna !== undefined && ejemplar !== null && ejemplar !== sitio.ejemplar) {
          this.callar();
          void this.ir({ ...sitio, ejemplar });
          return;
        }
        const siguiente = this.guion?.paradas.find(
          ({ enElHilo }, i) => i > sitio.parada && enElHilo !== false,
        )?.pieza;
        if (siguiente !== undefined) void this.irA(siguiente);
      } else void this.irA(pieza, halladaEn(suceso)?.solido);
    });
    this.plancha.addEventListener('pointercancel', ({ pointerId }) => {
      if (this.gesto?.dedo === pointerId) this.dejarElGesto();
    });
    document.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') void this.volver();
    });
  }
}

/** Una caja con varios renglones no se ajusta sola al más largo: hay que preguntar por ellos. */
function medir(rotulo: HTMLElement, maximo: number): Forma {
  rotulo.style.inlineSize = 'max-content';
  rotulo.style.maxInlineSize = Number.isFinite(maximo) ? `${maximo}em` : '';
  const rango = document.createRange();
  rango.selectNodeContents(rotulo);
  const renglon = Math.ceil(Math.max(0, ...Array.from(rango.getClientRects(), ({ width }) => width))) + 1;
  rotulo.style.inlineSize = `${renglon}px`;
  rotulo.style.maxInlineSize = '';
  return { ancho: rotulo.offsetWidth, alto: rotulo.offsetHeight, renglon };
}

/**
 * La capa se funde por su cuenta. Si es porque el `libro` va a pasar la página, la tarjeta gráfica se vacía cuando la
 * hoja ya ha caído.
 */
async function quitarDelAire(
  { escena, capa }: EnElAire,
  fundido = 0,
  libro: HTMLElement | null = null,
): Promise<void> {
  // Lo que queda por pintar no se va a ver: que la tarjeta se quede libre para la hoja.
  escena.detener();
  escena.alPintar = null;
  escena.alPerder = null;
  if (fundido > 0) {
    capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fundido, fill: 'forwards' });
    await new Promise((listo) => setTimeout(listo, fundido));
  }
  capa.remove();
  const vaciar = (): void => {
    setTimeout(() => {
      escena.retirar();
    });
  };
  if (libro === null) vaciar();
  else libro.addEventListener('libro:pagina-quieta', vaciar, { once: true });
}

/** La pieza del hilo en la que se está, la de antes y la de después. En una página estrecha solo se ven esas. */
const LUGARES = ['antes', 'aqui', 'despues'] as const;
function situarEnElHilo(una: HTMLElement, lugar: (typeof LUGARES)[number] | undefined): void {
  if (una.dataset['lugar'] === lugar) return;
  if (lugar === undefined) delete una.dataset['lugar'];
  else una.dataset['lugar'] = lugar;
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

/** Si está en las páginas por las que va abierto el libro. */
function estaALaVista(raiz: HTMLElement): boolean {
  const libro = raiz.closest<HTMLElement>('[data-libro]');
  if (libro === null) return true;
  const { left, right } = raiz.getBoundingClientRect();
  const hojas = (libro.querySelector('.hojas') ?? libro).getBoundingClientRect();
  return left < hojas.right && right > hojas.left;
}

const seEstaPasando = (libro: HTMLElement | null): boolean => libro?.dataset['pasando'] !== undefined;

/** Se cumple cuando el libro no tiene ninguna hoja en el aire. */
const sinHojaEnElAire = (libro: HTMLElement | null): Promise<void> =>
  new Promise((listo) => {
    const acabar = (): void => {
      listo();
    };
    if (libro === null || !seEstaPasando(libro)) acabar();
    else libro.addEventListener('libro:pagina-quieta', acabar, { once: true });
  });

/** Trae algo una sola vez, aunque se pida varias. Si no llega, la próxima se vuelve a pedir. */
function unaVez(traer: () => Promise<void>): () => Promise<void> {
  let trayendo: Promise<void> | null = null;
  return () =>
    (trayendo ??= traer().catch((error: unknown) => {
      trayendo = null;
      throw error;
    }));
}

/** Se cumple cuando la página no tiene nada que hacer. Safari no sabe decirlo. */
const ratoLibre = (): Promise<void> =>
  new Promise((listo) => {
    const acabar = (): void => {
      listo();
    };
    if (typeof requestIdleCallback === 'undefined') setTimeout(acabar, 200);
    else requestIdleCallback(acabar);
  });

/** Se cumple cuando el navegador ya ha pintado lo que se acaba de cambiar. */
const trasPintar = (): Promise<void> =>
  new Promise((listo) => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        listo();
      });
    });
  });

/** Los píxeles que ha subido la estampa. Hacia arriba son negativos. */
const loQueSube = (estampa: HTMLElement): number =>
  new DOMMatrixReadOnly(getComputedStyle(estampa).transform).m42;

/** El aviso de que se va a pasar la página, con sitio para pedir que espere. */
interface AntesDePasar {
  readonly esperar: (promesa: Promise<void>) => void;
}

declare global {
  interface HTMLElementEventMap {
    'libro:antes-de-pasar': CustomEvent<AntesDePasar>;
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
  if (estaALaVista(raiz)) {
    suceso.preventDefault();
    llegar();
    return;
  }
  libro.addEventListener('libro:pagina-quieta', llegar, { once: true });
}

/** Lo que se pasa cuando un relato no cabe: él entero o, si lleva huecos, solo sus pasos. */
const columnasDe = (relato: HTMLElement): HTMLElement =>
  relato.querySelector<HTMLElement>(':scope > .a-la-vuelta') ?? relato;

/** Lo que se puede tocar fuera del dibujo: nombres, palabras del texto y casos. */
function atender(lamina: Levantable, huecos: Huecos, raiz: HTMLElement, palabra: HTMLElement): void {
  const { senala, caso = '' } = palabra.dataset;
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
  // El pie dice con qué números está cada caso. Lo demás está escrito para los del libro.
  const comoEste = palabra.closest('figcaption') !== null;
  palabra.addEventListener('click', (suceso) => {
    ir(suceso, palabra, raiz, () => {
      if (comoEste || !huecos.volver(caso)) void lamina.contar(caso);
    });
  });
}

/** Los pasos de un caso. Se atienden desde fuera, porque con otros números hay más o hay menos. */
function atenderPasos(lamina: Levantable, relato: HTMLElement): void {
  relato.addEventListener('click', (suceso) => {
    const { target } = suceso;
    const paso = target instanceof Element ? target.closest('[data-paso]') : null;
    if (paso === null) return;
    suceso.preventDefault();
    lamina.callar();
    void lamina.irAlPaso(
      relato.dataset['casoDe'] ?? '',
      [...relato.querySelectorAll('[data-paso]')].indexOf(paso),
    );
  });
}

/** Una lámina que despierta: desde aquí, lo que se toque en ella o en el texto que lleva a ella lo atiende. */
export function prepararLevantable(raiz: HTMLElement): void {
  if (raiz.dataset['viva'] !== undefined) return;
  const lamina = new Levantable(raiz);
  const huecos = atenderHuecos(raiz, lamina);
  for (const palabra of document.querySelectorAll<HTMLElement>('[data-senala], [data-caso]'))
    if (laminaDe(palabra) === raiz.dataset['lamina']) atender(lamina, huecos, raiz, palabra);
  for (const relato of raiz.querySelectorAll<HTMLElement>('[data-caso-de]')) atenderPasos(lamina, relato);
  // Quien escribe otros números ya no sigue la cuenta de antes. Se para donde esté: con el dibujo quieto, las teclas y la
  // cuenta nueva se ven en el acto.
  raiz.addEventListener('input', () => {
    lamina.callar();
  });
  for (const boton of raiz.querySelectorAll<HTMLElement>('[data-con-otros]'))
    boton.addEventListener('click', () => {
      const { conOtros: caso = '' } = boton.dataset;
      lamina.callar();
      void lamina.irAlPaso(caso, 0);
      huecos.enfocar(caso);
    });
  // El aviso se da en el libro y no sube de ahí.
  const libro = raiz.closest<HTMLElement>('[data-libro]');
  libro?.addEventListener('libro:antes-de-pasar', ({ detail }) => {
    const { enElAire } = lamina;
    const recogida = lamina.posar(AL_PASAR);
    // Si estaba en el papel no hay nada que recoger, y la hoja pasa en el momento.
    if (enElAire) detail.esperar(recogida);
  });
  libro?.addEventListener('libro:pagina-quieta', () => {
    lamina.amoldar(true);
    lamina.seguirLeyendo();
  });
}
