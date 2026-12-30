/**
 * Una ilustración levantada: qué se le ha pedido, por dónde va cada cosa y desde dónde se mira.
 *
 * No sabe pintar. Lo que se mueve va con resortes, el ojo está siempre en el origen y cada nivel se coloca respecto a
 * él, así que se baja de una placa a una celda sin que nada tiemble.
 */
import { crearResorte, evaluar } from '#dominio/fisica/resorte.ts';
import type { Resorte } from '#dominio/fisica/resorte.ts';
import {
  alReves,
  cuaternion,
  encadenar,
  girar,
  largo,
  limitar,
  mezcla,
  mezclaV,
  por,
  punto,
  resta,
  suave,
  suma,
} from '#dominio/montaje/algebra.ts';
import type { Cuaternion, Ejes } from '#dominio/montaje/algebra.ts';
import { camaraDe } from '#dominio/montaje/camara.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import type { Falta } from '#dominio/anatomia/falta.ts';
import { distanciaDelCorte } from '#dominio/montaje/corte.ts';
import { conFalta } from '#dominio/montaje/faltar.ts';
import type { Fase } from '#dominio/montaje/faltar.ts';
import { niveles as nivelesDe } from '#dominio/montaje/montaje.ts';
import type { Corta, Corte, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { NivelVivo } from './nivel.ts';
import type { Taller, Vivo } from './nivel.ts';
import { SENAL_DESDE, SENAL_HASTA } from './sombreadores.ts';

/** Imágenes que se suman en reposo, cada una con la luz desde un sitio. */
export const MUESTRAS = 64;
/** Piezas distintas que se pueden señalar en una ilustración. */
export const PIEZAS = 256;
/** Hasta dónde se puede acercar algo al ojo, en veces la distancia a lo que se mira. */
export const CERCA = 0.02;
const LUZ_DE_VIVO = 12;

/** Lo que se le puede mover a una ilustración. Todo son números y todo se puede cambiar a mitad de camino. */
export interface Mandos {
  /** 0, impreso en la página; 1, despegado, con su sombra sobre el texto. */
  readonly levanta: number;
  /** 0, grabado en tinta; 1, en su materia. */
  readonly materia: number;
  readonly despiece: number;
  readonly corte: number;
  readonly gradosDeCorte: number;
  /** 0, el montaje de fuera; 1, el de dentro. */
  readonly hondura: number;
  /** Grados que se suman a la pose. */
  readonly gira: number;
  readonly sube: number;
  /** Cuánto se retira hacia el papel lo que no está destacado. */
  readonly foco: number;
  /** Cuánto se ve la sombra que cae en la página, de 0 a 1. A 0 no se calcula. */
  readonly sombra: number;
  /** Luz que llega de fuera, de 0 a 1. Dentro de una caja cerrada solo alumbra el dato. */
  readonly claridad: number;
}
type Mando = keyof Mandos;

export interface Orden extends Partial<Mandos> {
  /** A qué nivel van `despiece`, `corte` y `gradosDeCorte`. Si falta, al que se mira. */
  readonly nivel?: number;
  /** Punto del nivel que se mira desde el que entra la materia, en círculo. Con `null`, entra por el lado de la luz. */
  readonly desde?: V3 | null;
  /** Cámara puesta a mano, para grabar. Con `null`, vuelve a mandar la pose del montaje. */
  readonly camara?: Mirada | null;
  /** Los letreros con la letra más pequeña que esto no se enseñan. Va en píxeles de la página, y cambia de golpe. */
  readonly letraMinima?: number;
}

export interface Hallazgo {
  readonly pieza: string | null;
  readonly ejemplar: string | null;
  readonly solido: string;
  readonly copia: number;
  readonly nivel: number;
}

/** Una pieza en la mano del lector. En píxeles de la ventana. */
export interface Agarre {
  readonly mover: (x: number, y: number) => void;
  /** La suelta. Vuelve a su sitio salvo que se diga lo contrario. */
  readonly soltar: (vuelve?: boolean) => void;
}

export interface OpcionesDeEscena {
  /**
   * Cuánto sobresale el lienzo por cada lado, en veces la ilustración. Con `ventana`, cubre siempre toda la ventana. Lo
   * que llega a su borde se desvanece, salvo con `ventana` o con 0, que llenan su sitio.
   */
  readonly margen?: number | 'ventana';
  /**
   * Puntos que mide de ancho la estampa que hay debajo, los mismos que se le dieron a `grabar`. Con ellos, las líneas
   * del grabado miden y se separan como en ella. Sin ellos, un punto es un píxel de la página.
   */
  readonly puntos?: number;
}

interface Movil {
  valor: number;
  destino: number;
  velocidad: number;
}
const quieto = (valor: number): Movil => ({ valor, destino: valor, velocidad: 0 });
const RESORTES = {
  levanta: crearResorte(0.7, 0.08),
  materia: crearResorte(0.95),
  despiece: crearResorte(1.1),
  corte: crearResorte(0.5),
  gradosDeCorte: crearResorte(0.6),
  hondura: crearResorte(1.5),
  gira: crearResorte(0.45),
  sube: crearResorte(0.45),
  foco: crearResorte(0.3),
  claridad: crearResorte(0.8),
} as const;

const DE_POSE = crearResorte(0.9);
/** Lo que se lleva en la mano pesa: va un poco por detrás del dedo. Al soltarlo se posa sin prisa. */
const DE_MANO = crearResorte(0.14);
const DE_VUELTA = crearResorte(0.55, 0.06);
const enLista = ({ mira, distancia, grados, altura }: Pose): readonly number[] => [
  ...mira,
  Math.log(distancia),
  grados,
  altura,
];

export interface Situacion {
  readonly foco: number;
  readonly ejes: Ejes;
  readonly semi: readonly [number, number];
  readonly niveles: readonly Sitio[];
}

/** Un nivel visto desde el ojo, en distancias de cámara: dónde cae su origen, cuánto mide su unidad y cómo está girado. */
export interface Sitio {
  readonly d: V3;
  readonly s: number;
  readonly q: Cuaternion;
}
const DERECHO: Cuaternion = [0, 0, 0, 1];
interface Lugar {
  readonly o: V3;
  readonly s: number;
  readonly q: Cuaternion;
}
const EN_CASA: Lugar = { o: [0, 0, 0], s: 1, q: DERECHO };
export const SIN_SITIO: Sitio = { d: [0, 0, 0], s: 1, q: DERECHO };

/** Cómo cae la ilustración dentro del lienzo, que es más grande que ella. */
export interface Encuadre {
  readonly ancho: number;
  readonly alto: number;
  readonly semi: readonly [number, number];
  readonly desvio: readonly [number, number];
}

/** `chip` son todos los chips; `chip#4`, uno; `#4`, todo lo del cuarto. */
function seRefiereA(quien: string, clave: string): boolean {
  if (quien === clave) return true;
  return quien.startsWith('#') ? clave.endsWith(quien) : clave.startsWith(`${quien}#`);
}
const esDe = (quien: string, { pieza, ejemplar }: Solido): boolean =>
  pieza !== undefined && seRefiereA(quien, ejemplar === undefined ? pieza : `${pieza}#${ejemplar}`);

/** Segundos que tarda en entrar o en salir un letrero. */
const LO_QUE_FUNDE = 0.18;
/** Segundos en los que cualquier resorte ha llegado. */
const DE_SOBRA = 10;
const esMando = (nombre: string): nombre is Mando => nombre in RESORTES;

/**
 * Cuándo pasa cada cosa al quitar una pieza, en segundos: se ven los hilos que la unen con lo demás, se levanta y se va.
 * Después se apaga lo que ha dejado de funcionar, una tanda detrás de otra. Por muchas que sean, no tardan más que `tope`.
 */
const AL_QUITAR = { alzada: 0.7, ida: 1.1, primera: 1.5, entreTandas: 0.45, tope: 2.4 } as const;

/** Hasta qué nivel se puede bajar cuando faltan unas piezas. */
function honduraSin({ dentro }: Montaje, seVan: readonly string[]): number {
  return dentro === undefined || seVan.includes(dentro.pieza) ? 0 : 1 + honduraSin(dentro.montaje, seVan);
}

/** Lo que falta en el dibujo y por dónde va el contarlo. */
interface Quitada {
  readonly falta: Falta;
  reloj: number;
  fase: Fase;
  /** Cuántas tandas se han apagado ya. */
  tandas: number;
}

/** Los grados entre los que se mueve la cámara: ni por debajo del suelo ni justo encima, donde se daría la vuelta. */
const [MAS_BAJA, MAS_ALTA] = [2, 89];
/** El sitio de la altura en `enLista`. */
const ALTURA_DE_LA_POSE = 5;

/** Una pieza que lleva el lector: por dónde la ha cogido y dónde tiene ahora el dedo. */
interface Agarrada {
  readonly quien: string;
  readonly numeros: readonly number[];
  /** En píxeles de la ventana. */
  dedo: { readonly x: number; readonly y: number };
  /** Del dedo al centro de la pieza, en píxeles del lienzo, y lo que medía de ancho el lienzo entonces. */
  readonly desvio: readonly [x: number, y: number];
  readonly ancho: number;
  /** Lo lejos que está del ojo: se mueve en paralelo a la página. */
  readonly fondo: number;
  readonly desde: V3;
  readonly unidas: readonly {
    readonly numeros: readonly number[];
    readonly parte: number;
    readonly desde: V3;
  }[];
}

/** Lo que una escena le pide a quien la pinta. */
export interface Pintor extends Pick<Taller, 'gl' | 'mallas'> {
  readonly lienzo: HTMLCanvasElement;
  readonly sinMovimiento: boolean;
  /** Si la tarjeta no puede con los cortes. */
  readonly sinCorte: boolean;
  /** Que la pinte cuando toque. */
  readonly pedir: () => void;
  readonly pintarAhora: (escena: Escena, muestras: number, en: ((fraccion: number) => void) | null) => void;
  readonly encuadre: (escena: Escena) => Encuadre;
  /** Qué sólido y qué copia hay en ese punto de la ventana. */
  readonly pisar: (escena: Escena, x: number, y: number) => { quien: number; copia: number } | null;
  readonly detener: (escena: Escena) => void;
  readonly soltar: (escena: Escena) => void;
}

export class Escena {
  readonly figura: HTMLElement;
  /** Después de cada imagen en la que algo se ha movido. */
  alPintar: (() => void) | null = null;
  /**
   * Se ha quedado sin lienzo: otra ilustración se ha levantado y el motor es uno solo, el navegador le ha quitado la
   * tarjeta, o la tarjeta no puede con él. Toca volver a la estampa. Esta escena ya está retirada.
   */
  alPerder: (() => void) | null = null;
  private readonly motor: Pintor;
  private niveles: NivelVivo[] = [];
  private retirada = false;
  private readonly mandos: Record<Exclude<Mando, 'despiece' | 'corte' | 'gradosDeCorte'>, Movil> = {
    levanta: quieto(0),
    materia: quieto(0),
    hondura: quieto(0),
    gira: quieto(0),
    sube: quieto(0),
    foco: quieto(0),
    claridad: quieto(1),
    sombra: quieto(1),
  };
  private readonly porNivel: { despiece: Movil; corte: Movil; gradosDeCorte: Movil; pose: Movil[] }[] = [];
  readonly piezas = new Map<string, number>();
  private readonly datosDePiezas = new Float32Array(PIEZAS * 2 * 4);
  private piezasSucias = true;
  private readonly quienes = new Map<number, { vivo: Vivo; nivel: NivelVivo }>();
  /** Lo que se ha pedido destacar, por su nombre, y los números de lo que ya ha salido en el dibujo. */
  private nombradas: readonly string[] = [];
  private destacadas = new Set<number>();
  /** El último montaje que se le ha dado, con todas sus piezas. */
  private entero: Montaje;
  private quitada: Quitada | null = null;
  /** Las que han dejado de funcionar y ya se ven en gris. */
  private apagadas: ReadonlySet<number> = new Set();
  private readonly manos = new Map<
    number,
    { readonly ejes: readonly [Movil, Movil, Movil]; resorte: Resorte }
  >();
  /** Las que se tienen cogidas: con dos dedos se pueden llevar dos. */
  private readonly enManos: Agarrada[] = [];
  private readonly taller: Taller;
  readonly margen: number | 'ventana';
  private readonly puntos: number | null;
  /** Lo que mide la letra más pequeña que se enseña, en píxeles de la página. */
  letraMinima = 0;
  /**
   * De 0 a 1, si se mueve la cámara. Mientras tanto, un letrero que empieza o deja de leerse entra o sale poco a poco. Con
   * la cámara quieta está o no está, como en la estampa.
   */
  enMarcha = 0;
  /**
   * Que la ilustración no se mueve de su sitio. Medirla obliga al navegador a colocar la página entera; así se hace una
   * vez y no en cada imagen, y se repite si cambia de tamaño.
   */
  fija = false;
  /** Lo que mide la ilustración, sin redondear. */
  medida = { ancho: 1, alto: 1 };
  private desde: V3 | null = null;
  private camara: Mirada | null = null;
  /** Si han movido la cámara a mano desde la imagen anterior. */
  private aMano = false;
  situacion: Situacion;

  constructor(
    motor: Pintor,
    figura: HTMLElement,
    montaje: Montaje,
    { margen = 0.3, puntos }: OpcionesDeEscena,
  ) {
    this.motor = motor;
    this.figura = figura;
    this.entero = montaje;
    this.margen = margen;
    this.puntos = puntos ?? null;
    this.taller = {
      gl: motor.gl,
      // Se piden al armar algo: al levantar la escena puede que aún no estén.
      get mallas() {
        return motor.mallas;
      },
      siguiente: 0,
      piezaDe: (solido) => this.numeroDePieza(solido),
      numerar: (vivo, nivel) => {
        this.quienes.set(vivo.quien, { vivo, nivel });
      },
      olvidar: ({ quien }) => {
        this.quienes.delete(quien);
      },
    };
    const { width, height } = figura.getBoundingClientRect();
    this.medida = { ancho: Math.max(1, width), alto: Math.max(1, height) };
    try {
      this.colocar(montaje, true);
    } catch (error) {
      // Los niveles de fuera pueden estar bien: lo suyo no se queda en la tarjeta.
      for (const nivel of this.niveles) nivel.retirar();
      throw error;
    }
    this.situacion = this.situar();
  }

  /* ---- Lo que se le pide ---- */

  /** Lleva cada sólido a su sitio en el montaje nuevo. */
  poner(montaje: Montaje, como: 'moviendo' | 'de-golpe' = 'moviendo'): void {
    if (this.retirada) return;
    this.entero = montaje;
    this.colocar(this.comoSeVe(), como === 'de-golpe' || this.motor.sinMovimiento);
    this.pedir();
  }

  /**
   * Quita unas piezas y enseña qué pasa con lo demás, en el orden que diga `falta`. Con `null` las devuelve. Lo que se
   * ponga mientras tanto sale también sin ellas.
   *
   * Si se está mirando dentro de algo que se va, hay que salir antes: hasta que se sale no se levanta.
   */
  quitar(falta: Falta | null): void {
    if (this.retirada || falta === (this.quitada?.falta ?? null)) return;
    this.quitada = falta === null ? null : { falta, reloj: 0, fase: 'unida', tandas: 0 };
    this.apagar();
    this.colocar(this.comoSeVe(), this.motor.sinMovimiento);
    this.pedir();
  }

  /** Mueve los mandos hacia ahí, desde donde estén y con la velocidad que lleven. */
  ir(mandos: Orden): void {
    if (this.motor.sinMovimiento) {
      this.fijar(mandos);
      return;
    }
    for (const [movil, valor] of this.moviles(mandos)) movil.destino = valor;
    this.pedir();
  }

  /** Pone los mandos ahí ahora mismo. */
  fijar(mandos: Orden): void {
    for (const [movil, valor] of this.moviles(mandos)) {
      movil.valor = valor;
      movil.destino = valor;
      movil.velocidad = 0;
    }
    this.pedir();
  }

  /** Dónde está ahora cada mando, y a dónde va. */
  mando(cual: Mando): { readonly valor: number; readonly destino: number } {
    return this.movilDe(cual);
  }

  destacar(piezas: Iterable<string>): void {
    this.nombradas = [...piezas];
    this.destacadas = new Set(this.nombradas.flatMap((quien) => this.elegidas(quien)));
    this.pedir();
  }

  /** La aparta de su sitio, en unidades del montaje. Va con su peso: tarda un poco en llegar. */
  apartar(quien: string, donde: V3, como: 'moviendo' | 'de-golpe' = 'moviendo'): void {
    this.llevar(this.elegidas(quien), donde, DE_VUELTA, como === 'de-golpe' || this.motor.sinMovimiento);
  }

  /** La trae hacia quien lee, por la recta que la une con el ojo: 0 la deja en su sitio y 0,5 la pone a mitad de camino. */
  acercar(quien: string, cuanto: number): void {
    const hallada = this.centroDe(quien);
    if (hallada === null) return;
    const { k, centro } = hallada;
    this.apartar(quien, por(resta(this.enNivel(k, [0, 0, 0]), centro), limitar(cuanto, 0, 0.9)));
  }

  /**
   * La coge el lector por el punto que ha tocado. Mientras la lleva, sigue al dedo con su inercia, aunque el dibujo cambie
   * de tamaño o se mueva por debajo, y las que lleva unidas van detrás en la medida que diga `unidas` (0 se quedan, 1 van
   * con ella). `null` si no se ve, o si ya la lleva otro dedo.
   */
  coger(quien: string, x: number, y: number, unidas: Readonly<Record<string, number>> = {}): Agarre | null {
    const hallada = this.centroDe(quien);
    const suyos = this.elegidas(quien);
    if (hallada === null || this.enManos.some(({ numeros }) => numeros.some((i) => suyos.includes(i))))
      return null;
    const desde = this.manoDe(suyos[0] ?? 0);
    const centro = this.enLienzo(hallada.k, suma(hallada.centro, desde));
    const dedo = this.enElDibujo(x, y);
    const agarrada: Agarrada = {
      quien,
      numeros: suyos,
      dedo: { x, y },
      desvio: [centro.x - dedo[0], centro.y - dedo[1]],
      ancho: this.motor.encuadre(this).ancho,
      fondo: centro.fondo,
      desde,
      unidas: Object.entries(unidas)
        .filter(([una]) => una !== quien)
        .map(([una, parte]) => {
          const numeros = this.elegidas(una);
          return { numeros, parte, desde: this.manoDe(numeros[0] ?? 0) };
        }),
    };
    this.enManos.push(agarrada);
    return {
      mover: (hastaX, hastaY) => {
        agarrada.dedo = { x: hastaX, y: hastaY };
        this.seguirAlDedo(agarrada);
      },
      soltar: (vuelve = true) => {
        const cual = this.enManos.indexOf(agarrada);
        if (cual === -1) return;
        this.enManos.splice(cual, 1);
        if (!vuelve) return;
        for (const { numeros } of [agarrada, ...agarrada.unidas])
          this.llevar(numeros, [0, 0, 0], DE_VUELTA, this.motor.sinMovimiento);
      },
    };
  }

  /** Lleva una pieza a donde está ahora el dedo que la sujeta, con la cámara y el tamaño que tiene ahora el dibujo. */
  private seguirAlDedo({ quien, numeros, dedo, desvio, ancho, fondo, desde, unidas }: Agarrada): void {
    const hallada = this.centroDe(quien);
    if (hallada === null) return;
    const ahora = this.motor.encuadre(this);
    const [x, y] = this.enElDibujo(dedo.x, dedo.y);
    const escala = ahora.ancho / ancho;
    const donde = this.enElAire(x + desvio[0] * escala, y + desvio[1] * escala, fondo);
    const va = resta(this.enNivel(hallada.k, donde), hallada.centro);
    this.llevar(numeros, va, DE_MANO, this.motor.sinMovimiento);
    const paso = resta(va, desde);
    for (const una of unidas)
      this.llevar(una.numeros, suma(una.desde, por(paso, una.parte)), DE_MANO, this.motor.sinMovimiento);
  }

  /** Un punto de la ventana, en píxeles del lienzo. */
  private enElDibujo(x: number, y: number): readonly [x: number, y: number] {
    const { left, top } = this.motor.lienzo.getBoundingClientRect();
    return [x - left, y - top];
  }

  /** Lo que hay en un punto del lienzo a esa distancia, visto desde el ojo. Es lo contrario de `enLienzo`. */
  private enElAire(x: number, y: number, fondo: number): V3 {
    const { ejes } = this.situacion;
    const { semi, desvio, ancho, alto } = this.motor.encuadre(this);
    const derecha = ((x / ancho) * 2 - 1 - desvio[0]) * semi[0] * fondo;
    const arriba = (1 - (y / alto) * 2 - desvio[1]) * semi[1] * fondo;
    return suma(por(ejes.adelante, fondo), suma(por(ejes.derecha, derecha), por(ejes.arriba, arriba)));
  }

  /** Qué hay en un punto de la ventana. */
  piezaEn(x: number, y: number): Hallazgo | null {
    const huella = this.retirada ? null : this.motor.pisar(this, x, y);
    if (huella === null) return null;
    const quien = this.quienes.get(huella.quien);
    if (quien === undefined) return null;
    const { pieza, ejemplar, id } = quien.vivo.solido;
    return {
      pieza: pieza ?? null,
      ejemplar: ejemplar ?? null,
      solido: id,
      copia: huella.copia,
      nivel: this.niveles.indexOf(quien.nivel),
    };
  }

  /** Lo que ocupa ahora una pieza, en píxeles de la ventana. `null` si no se ve. */
  cajaDe(pieza: string): DOMRect | null {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    this.recorrer(pieza, (p) => {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
    });
    if (x0 > x1) return null;
    const marco = this.motor.lienzo.getBoundingClientRect();
    if (x1 < 0 || y1 < 0 || x0 > marco.width || y0 > marco.height) return null;
    return new DOMRect(marco.left + x0, marco.top + y0, x1 - x0, y1 - y0);
  }

  /** El punto de una pieza del que cuelga su rótulo: el centro de arriba de su sólido más grande. */
  anclaDe(pieza: string): { x: number; y: number } | null {
    let mejor: { x: number; y: number; area: number } | null = null;
    for (const [k, nivel] of this.niveles.entries()) {
      if (Math.abs(this.mandos.hondura.valor - k) > 0.8) continue;
      for (const vivo of nivel.vivos.values()) {
        if (vivo.sobra || !esDe(pieza, vivo.solido)) continue;
        const esquinas = nivel
          .esquinas(vivo, this.despieceDe(k))
          .map((p) => this.enLienzo(k, this.conMano(p, vivo.pieza)));
        const xs = esquinas.map((p) => p.x);
        const ys = esquinas.map((p) => p.y);
        const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
        if (esquinas.some((p) => p.fondo < CERCA) || (mejor !== null && mejor.area >= area)) continue;
        const arriba = esquinas.filter((_, i) => (i & 2) !== 0);
        mejor = {
          x: arriba.reduce((t, p) => t + p.x, 0) / arriba.length,
          y: arriba.reduce((t, p) => t + p.y, 0) / arriba.length,
          area,
        };
      }
    }
    if (mejor === null) return null;
    const marco = this.motor.lienzo.getBoundingClientRect();
    return { x: marco.left + mejor.x, y: marco.top + mejor.y };
  }

  /** Metros que caben ahora a lo ancho de la ilustración. Para dibujar la escala. */
  metrosDeAncho(): number {
    const { foco, semi, niveles } = this.situacion;
    const nivel = this.niveles[foco];
    return nivel === undefined ? 1 : (nivel.montaje.metros / (niveles[foco]?.s ?? 1)) * semi[0] * 2;
  }

  /** Una imagen acabada, ahora. Con `en`, cada muestra cae en un instante distinto y el movimiento deja su estela. */
  pintar({ muestras = MUESTRAS, en }: { muestras?: number; en?: (fraccion: number) => void } = {}): void {
    if (!this.retirada) this.motor.pintarAhora(this, muestras, en ?? null);
  }

  /** Deja el dibujo como está y no pinta más. Para cuando se va a tapar o a fundir: afinarlo sería trabajo tirado. */
  detener(): void {
    this.motor.detener(this);
  }

  retirar(): void {
    this.retirada = true;
    this.motor.soltar(this);
    for (const nivel of this.niveles) nivel.retirar();
    this.niveles = [];
  }

  /** La retira el motor, y se entera quien la tenía. */
  perder(): void {
    if (this.retirada) return;
    this.retirar();
    this.alPerder?.();
  }

  /** Que la pinten. De una retirada ya no hay nada que pintar, y el lienzo puede ser de otra. */
  private pedir(): void {
    if (!this.retirada) this.motor.pedir();
  }

  /* ---- Lo que usa el motor ---- */

  get profundidad(): number {
    return this.niveles.length - 1;
  }
  /** Píxeles de la página que mide un punto de la estampa. */
  get punto(): number {
    return this.puntos === null ? 1 : this.medida.ancho / this.puntos;
  }
  get vivos(): readonly NivelVivo[] {
    return this.niveles;
  }
  valor(cual: Mando): number {
    return this.movilDe(cual).valor;
  }
  /** Lo que lo ha abierto el lector, o lo que hace falta para pasar: para entrar en un chip hay que destaparlo. */
  despieceDe(k: number): number {
    const suyo = this.porNivel[k]?.despiece.valor ?? 0;
    const montaje = this.niveles[k]?.montaje;
    if (this.camara !== null || montaje?.dentro === undefined || montaje.corte !== undefined) return suyo;
    return Math.max(suyo, limitar((this.mandos.hondura.valor - k) / 0.5));
  }

  avanzar(lapso: number): boolean {
    // Si se pide menos movimiento a mitad de un viaje, lo que falta llega de golpe.
    const dt = this.motor.sinMovimiento ? DE_SOBRA : lapso;
    let vivo = this.contarLoQueFalta(dt);
    let mira = this.aMano;
    this.aMano = false;
    const mover = (movil: Movil, resorte: Resorte): void => {
      const distancia = movil.valor - movil.destino;
      if (distancia === 0 && movil.velocidad === 0) return;
      vivo = true;
      const nuevo = evaluar(resorte, { distancia, velocidad: movil.velocidad }, dt);
      const minimo = Math.max(1, Math.abs(movil.destino)) * 1e-4;
      if (Math.abs(nuevo.distancia) < minimo && Math.abs(nuevo.velocidad) < minimo * 10) {
        movil.valor = movil.destino;
        movil.velocidad = 0;
        return;
      }
      movil.valor = movil.destino + nuevo.distancia;
      movil.velocidad = nuevo.velocidad;
    };
    for (const cual of ['levanta', 'hondura', 'gira', 'sube'] as const)
      mover(this.mandos[cual], RESORTES[cual]);
    for (const nivel of this.porNivel) for (const movil of nivel.pose) mover(movil, DE_POSE);
    // Hasta aquí, todo lo que mueve la cámara.
    mira ||= vivo;
    const paso = dt / LO_QUE_FUNDE;
    const deGolpe = this.letraMinima === 0 || this.motor.sinMovimiento;
    this.enMarcha = deGolpe ? 0 : limitar(this.enMarcha + (mira ? paso : -paso));
    if (this.enMarcha > 0) vivo = true;
    for (const cual of ['materia', 'foco', 'claridad'] as const) mover(this.mandos[cual], RESORTES[cual]);
    for (const nivel of this.porNivel) {
      mover(nivel.despiece, RESORTES.despiece);
      mover(nivel.corte, RESORTES.corte);
      mover(nivel.gradosDeCorte, RESORTES.gradosDeCorte);
    }
    for (const nivel of this.niveles) if (nivel.avanzar(dt)) vivo = true;
    for (const una of this.enManos) this.seguirAlDedo(una);
    for (const [i, { ejes, resorte }] of this.manos) {
      ejes.forEach((movil, eje) => {
        mover(movil, resorte);
        this.anotar((PIEZAS + i) * 4 + eje, movil.valor);
      });
      if (ejes.every(({ valor, destino, velocidad }) => valor === 0 && destino === 0 && velocidad === 0))
        this.manos.delete(i);
    }
    const llevarA = (sitio: number, meta: number, cuanto: number): void => {
      const ahora = this.datosDePiezas[sitio] ?? 0;
      if (ahora === meta) return;
      const falta = meta - ahora;
      this.anotar(sitio, Math.abs(falta) <= cuanto ? meta : ahora + Math.sign(falta) * cuanto);
      vivo = true;
    };
    for (const i of this.piezas.values()) {
      llevarA(i * 4, this.destacadas.has(i) ? 1 : 0, dt * 7);
      llevarA(i * 4 + 1, this.apagadas.has(i) ? 1 : 0, dt * 3);
    }
    this.situacion = this.situar();
    return vivo;
  }

  /** Adelanta lo que se cuenta al quitar una pieza. Devuelve si todavía queda algo por contar. */
  private contarLoQueFalta(dt: number): boolean {
    const { quitada } = this;
    if (quitada === null) return false;
    const tandas = quitada.falta.caidas.at(-1)?.orden ?? 0;
    if (quitada.fase === 'ida' && quitada.tandas === tandas) return false;
    // Si está mirando dentro de lo que se va, se espera a que salga.
    const queda = honduraSin(this.entero, quitada.falta.seVan);
    const { hondura } = this.mandos;
    hondura.destino = Math.min(hondura.destino, queda);
    const dentro = hondura.valor > queda + 0.02 && !this.motor.sinMovimiento;
    quitada.reloj = Math.min(quitada.reloj + dt, dentro ? AL_QUITAR.alzada - 0.01 : Infinity);
    const { reloj } = quitada;
    const fase = reloj >= AL_QUITAR.ida ? 'ida' : reloj >= AL_QUITAR.alzada ? 'alzada' : 'unida';
    if (fase !== quitada.fase) {
      quitada.fase = fase;
      this.colocar(this.comoSeVe(), this.motor.sinMovimiento);
    }
    const entre = Math.min(AL_QUITAR.entreTandas, AL_QUITAR.tope / Math.max(1, tandas));
    const van = Math.min(tandas, Math.max(0, Math.floor((reloj - AL_QUITAR.primera) / entre) + 1));
    if (van !== quitada.tandas) {
      quitada.tandas = van;
      this.apagar();
    }
    return true;
  }

  private apagar(): void {
    const { falta, tandas } = this.quitada ?? { falta: { caidas: [] }, tandas: 0 };
    this.apagadas = new Set(
      falta.caidas.flatMap(({ pieza, orden }) => (orden <= tandas ? this.elegidas(pieza) : [])),
    );
  }

  /** El montaje que hay que pintar: el que se le ha dado, sin lo que se haya quitado. */
  private comoSeVe(): Montaje {
    if (this.quitada === null) return this.entero;
    const { falta, fase } = this.quitada;
    const despieces = this.niveles.map((_, k) => this.despieceDe(k));
    return conFalta(this.entero, falta, fase, despieces);
  }

  /** Lo que se le ha hecho a cada pieza, o `null` si es lo mismo que la última vez que se pidió. */
  cambiosDePiezas(todo: boolean): Float32Array | null {
    if (!todo && !this.piezasSucias) return null;
    this.piezasSucias = false;
    return this.datosDePiezas;
  }
  private anotar(sitio: number, valor: number): void {
    const antes = this.datosDePiezas[sitio];
    this.datosDePiezas[sitio] = valor;
    if (this.datosDePiezas[sitio] !== antes) this.piezasSucias = true;
  }
  get hayDestacadas(): boolean {
    return (
      this.destacadas.size > 0 || [...this.piezas.values()].some((i) => (this.datosDePiezas[i * 4] ?? 0) > 0)
    );
  }

  /** Si algún montaje de los que hay dice por dónde se corta. */
  get sePuedeCortar(): boolean {
    return this.niveles.some(({ montaje }) => montaje.corte !== undefined);
  }

  /** Plano de corte de un nivel para una clase de sólidos, visto desde el ojo. */
  plano(k: number, corta: Corta): readonly [number, number, number, number] | null {
    if (this.motor.sinCorte) return null;
    const corte = this.niveles[k]?.montaje.corte;
    const sitio = this.situacion.niveles[k];
    const mandos = this.porNivel[k];
    if (corte === undefined) return k > 0 ? this.plano(k - 1, corta) : null;
    if (sitio === undefined || mandos === undefined) return null;
    const u = this.camara === null ? this.mandos.hondura.valor : k;
    const bajando = suave(0.04, 0.72, u - k);
    const cuanto = mandos.corte.valor * (k === 0 || this.camara !== null ? 1 : suave(k - 0.75, k - 0.15, u));
    const quita = { tapa: mezcla(cuanto, 1, bajando), vuelve: mezcla(cuanto, 0, bajando), siempre: cuanto }[
      corta
    ];
    if (quita <= 0.0005) return null;
    const n = this.normalDeCorte(k, corte);
    const lejos = distanciaDelCorte(corte, quita) + punto(n, corte.pasaPor);
    const m = girar(n, sitio.q);
    return [m[0], m[1], m[2], -punto(m, sitio.d) - lejos * sitio.s];
  }

  /** De dónde sale la materia, visto desde el ojo, y hasta dónde llega. */
  get origenDeLaMateria(): readonly [number, number, number, number] {
    const sitio = this.situacion.niveles[this.situacion.foco];
    if (this.desde === null || sitio === undefined) return [0, 0, 0, 0];
    return [...suma(girar(por(this.desde, sitio.s), sitio.q), sitio.d), 1];
  }

  /** Si un nivel se distingue desde aquí, o es un plano sin fin o menos que un punto. */
  seVe(k: number): boolean {
    if (this.camara === null) {
      const u = this.mandos.hondura.valor;
      return u >= k - 2.2 && u <= k + 2.4;
    }
    const s = this.situacion.niveles[k]?.s ?? 0;
    return s > 1e-6 && s < 1e4;
  }

  private normalDeCorte(k: number, corte: Corte): V3 {
    const giro = suave(0.12, 0.88, this.mandos.hondura.valor - k);
    const suyo = corte.grados + (this.porNivel[k]?.gradosDeCorte.valor ?? 0);
    const a = (mezcla(suyo, corte.gradosAlBajar ?? suyo, giro) * Math.PI) / 180;
    return [Math.cos(a), 0, Math.sin(a)];
  }

  /** Dos puntos del filo del corte, en píxeles de la ventana, para colgar de ahí el tirador. */
  filoDelCorte(altura: number, medioAncho: number): readonly { x: number; y: number }[] {
    const k = this.nivelActual();
    const corte = this.niveles[k]?.montaje.corte;
    if (corte === undefined) return [];
    const n = this.normalDeCorte(k, corte);
    const lejos = corte.recorrido * (1 - 2 * (this.porNivel[k]?.corte.valor ?? 0));
    const marco = this.motor.lienzo.getBoundingClientRect();
    return [-medioAncho, medioAncho].map((t) => {
      const p = this.enLienzo(
        k,
        suma(corte.pasaPor, [n[0] * lejos - n[2] * t, altura - corte.pasaPor[1], n[2] * lejos + n[0] * t]),
      );
      return { x: marco.left + p.x, y: marco.top + p.y };
    });
  }

  enLienzo(k: number, donde: V3): { x: number; y: number; fondo: number } {
    const { ejes, niveles } = this.situacion;
    const { d, s, q } = niveles[k] ?? SIN_SITIO;
    const p = suma(girar(por(donde, s), q), d);
    const fondo = punto(p, ejes.adelante);
    const { semi, desvio, ancho, alto } = this.motor.encuadre(this);
    return {
      x: (punto(p, ejes.derecha) / (fondo * semi[0]) / 2 + 0.5 + desvio[0] / 2) * ancho,
      y: (0.5 - punto(p, ejes.arriba) / (fondo * semi[1]) / 2 - desvio[1] / 2) * alto,
      fondo,
    };
  }

  private nivelActual(): number {
    if (this.camara !== null) return this.camara.nivel;
    return Math.round(limitar(this.mandos.hondura.destino, 0, this.niveles.length - 1));
  }

  private movilDe(cual: Mando, nivel = this.nivelActual()): Movil {
    if (cual === 'despiece' || cual === 'corte' || cual === 'gradosDeCorte')
      return this.porNivel[nivel]?.[cual] ?? quieto(0);
    return this.mandos[cual];
  }

  private *moviles(mandos: Orden): Generator<[Movil, number]> {
    const { hondura, nivel, desde, camara, letraMinima, ...resto } = mandos;
    if (desde !== undefined) this.desde = desde;
    if (letraMinima !== undefined) this.letraMinima = letraMinima;
    if (camara !== undefined) {
      this.camara = camara;
      this.aMano = true;
    }
    // La hondura va primero: el corte y el despiece son los del nivel al que se llega.
    if (hondura !== undefined) yield [this.mandos.hondura, limitar(hondura, 0, this.niveles.length - 1)];
    for (const cual of Object.keys(RESORTES)) {
      if (!esMando(cual) || cual === 'hondura') continue;
      const valor = resto[cual];
      if (valor !== undefined)
        yield [this.movilDe(cual, nivel), cual === 'sube' ? this.sinPasarse(valor) : valor];
    }
  }

  /** Lo que puede subir la cámara desde donde la deja la pose. Al volver atrás, el dibujo responde en el acto. */
  private sinPasarse(sube: number): number {
    const altura = this.porNivel[this.nivelActual()]?.pose.at(ALTURA_DE_LA_POSE)?.destino ?? 0;
    return limitar(sube, MAS_BAJA - altura, MAS_ALTA - altura);
  }

  private colocar(montaje: Montaje, deGolpe: boolean): void {
    const camino = nivelesDe(montaje);
    camino.forEach((m, k) => {
      const nivel = this.niveles[k];
      if (nivel === undefined) this.niveles[k] = new NivelVivo(this.taller, m, k);
      else if (nivel.montaje !== m) nivel.poner(m, deGolpe);
      const pose = enLista(m.pose);
      const suyo = (this.porNivel[k] ??= {
        despiece: quieto(0),
        corte: quieto(m.corte?.parte ?? 0),
        gradosDeCorte: quieto(0),
        pose: pose.map(quieto),
      });
      suyo.pose.forEach((movil, i) => {
        movil.destino = pose[i] ?? 0;
        if (!deGolpe) return;
        movil.valor = movil.destino;
        movil.velocidad = 0;
      });
    });
    for (const sobra of this.niveles.splice(camino.length)) sobra.retirar();
  }

  private numeroDePieza({ pieza, ejemplar }: Pick<Solido, 'pieza' | 'ejemplar'>): number {
    if (pieza === undefined) return 0;
    const clave = ejemplar === undefined ? pieza : `${pieza}#${ejemplar}`;
    const ya = this.piezas.get(clave);
    if (ya !== undefined) return ya;
    const numero = this.piezas.size + 1;
    if (numero >= PIEZAS) throw new Error('Demasiadas piezas distintas en una sola ilustración');
    this.piezas.set(clave, numero);
    // Al pasar a otra parada, lo que hay en ella se pide destacar antes de ponerlo.
    if (this.nombradas.some((quien) => seRefiereA(quien, clave))) this.destacadas.add(numero);
    return numero;
  }

  /** Los números de lo que se nombra: `chip`, todos los chips; `chip#4`, uno; `#4`, todo lo que es del cuarto. */
  private elegidas(quien: string): number[] {
    return [...this.piezas].flatMap(([clave, i]) => (seRefiereA(quien, clave) ? [i] : []));
  }

  manoDe(pieza: number): V3 {
    const i = (PIEZAS + pieza) * 4;
    const t = this.datosDePiezas;
    return [t[i] ?? 0, t[i + 1] ?? 0, t[i + 2] ?? 0];
  }

  private llevar(numeros: readonly number[], donde: V3, resorte: Resorte, deGolpe: boolean): void {
    // Con el dedo quieto se vuelve a pedir lo mismo en cada imagen: el dibujo tiene que poder pararse.
    const yaVa = numeros.every((i) =>
      this.manos
        .get(i)
        ?.ejes.every(({ valor, destino }, eje) => destino === donde[eje] && (!deGolpe || valor === destino)),
    );
    if (yaVa) return;
    for (const i of numeros) {
      const [x, y, z] = this.manoDe(i);
      const mano = this.manos.get(i) ?? { ejes: [quieto(x), quieto(y), quieto(z)], resorte };
      mano.resorte = resorte;
      mano.ejes.forEach((movil, eje) => {
        movil.destino = donde[eje] ?? 0;
        if (!deGolpe) return;
        movil.valor = movil.destino;
        movil.velocidad = 0;
        this.anotar((PIEZAS + i) * 4 + eje, movil.valor);
      });
      this.manos.set(i, mano);
    }
    this.pedir();
  }

  private conMano(p: V3, pieza: number): V3 {
    return suma(p, this.manoDe(pieza));
  }

  /** Dónde está el ojo, en unidades de un nivel. */
  ojoEn(k: number): V3 {
    return this.enNivel(k, [0, 0, 0]);
  }

  /** Un punto visto desde el ojo, en unidades de un nivel. */
  private enNivel(k: number, p: V3): V3 {
    const { d, s, q } = this.situacion.niveles[k] ?? SIN_SITIO;
    return girar(por(resta(p, d), 1 / s), alReves(q));
  }

  /** El centro de lo que se nombra, sin contar lo que lo haya movido la mano, y lo lejos que está del ojo. */
  private centroDe(quien: string): { k: number; centro: V3; fondo: number } | null {
    for (const [k, nivel] of this.niveles.entries()) {
      if (Math.abs(this.situacion.foco - k) > 1 || !this.seVe(k)) continue;
      let [suma3, cuantas]: [V3, number] = [[0, 0, 0], 0];
      for (const vivo of nivel.vivos.values()) {
        if (vivo.sobra || !esDe(quien, vivo.solido)) continue;
        for (const p of nivel.esquinas(vivo, this.despieceDe(k))) {
          suma3 = suma(suma3, p);
          cuantas += 1;
        }
      }
      if (cuantas === 0) continue;
      const centro = por(suma3, 1 / cuantas);
      return { k, centro, fondo: this.enLienzo(k, centro).fondo };
    }
    return null;
  }

  /** De 0 a 1, cuánto le queda a una señal por apagarse. Lo que no es una señal vale siempre 1. */
  private seNotaLaSenal({ solido, ahora }: Vivo, escala: number): number {
    if (solido.senal !== true || solido.minimo === undefined) return 1;
    const { semi, alto } = this.motor.encuadre(this);
    const fino = Math.min(ahora[3] ?? 0, ahora[4] ?? 0, ahora[5] ?? 0);
    return 1 - suave(SENAL_DESDE, SENAL_HASTA, (fino * escala * alto) / (semi[1] * solido.minimo));
  }

  /**
   * Lo que alumbra el dato: los sólidos encendidos más fuertes, como puntos de luz vistos desde el ojo. Los alargados
   * se reparten en varios puntos. Cada uno, x, y, z y fuerza.
   */
  luces(tope: number): Float32Array {
    const puntos: { p: V3; fuerza: number }[] = [];
    this.niveles.forEach((nivel, k) => {
      if (!this.seVe(k)) return;
      const { d, s, q } = this.situacion.niveles[k] ?? SIN_SITIO;
      for (const vivo of nivel.vivos.values()) {
        const suya = vivo.solido.material === 'dato' ? 1 : (vivo.ahora[LUZ_DE_VIVO] ?? 0);
        if (suya < 0.02 || vivo.solido.copias?.luces !== undefined) continue;
        const luz = suya * this.seNotaLaSenal(vivo, s) * (1 - (this.datosDePiezas[vivo.pieza * 4 + 1] ?? 0));
        if (luz < 0.02) continue;
        const [esquina, x, y, z] = nivel.ocupa(vivo, this.despieceDe(k));
        let [mayor, ancho, fino] = [x, y, z];
        if (punto(mayor, mayor) < punto(ancho, ancho)) [mayor, ancho] = [ancho, mayor];
        if (punto(ancho, ancho) < punto(fino, fino)) [ancho, fino] = [fino, ancho];
        if (punto(mayor, mayor) < punto(ancho, ancho)) [mayor, ancho] = [ancho, mayor];
        const alOjo = (lado: V3): V3 => girar(por(lado, s), q);
        const eje = alOjo(mayor);
        const [l, w] = [largo(eje), largo(ancho) * s];
        const enElEje = suma(esquina, por(suma(ancho, fino), 0.5));
        const desde = suma(alOjo(this.conMano(enElEje, vivo.pieza)), d);
        // De lo que es más largo que el cuadro solo cuenta el trozo que se ve.
        const enMedio = punto(resta(this.situacion.ejes.adelante, desde), eje) / (l * l || 1);
        const [t0, t1] = [limitar(enMedio - 0.9 / l), limitar(enMedio + 0.9 / l)];
        if (t1 <= t0) continue;
        const trozos = (t1 - t0) * l > w * 3 ? 5 : 1;
        for (let i = 0; i < trozos; i += 1) {
          const p = suma(desde, por(eje, t0 + ((t1 - t0) * (i + 0.5)) / trozos));
          const fuerza = (luz * (t1 - t0) * l * limitar(w, 0.006, 0.3)) / trozos;
          if (punto(p, p) < 9) puntos.push({ p, fuerza });
        }
      }
    });
    puntos.sort((a, b) => b.fuerza - a.fuerza);
    return new Float32Array(puntos.slice(0, tope).flatMap(({ p, fuerza }) => [...p, fuerza]));
  }

  private recorrer(pieza: string, hacer: (p: { x: number; y: number }) => void): void {
    this.niveles.forEach((nivel, k) => {
      if (Math.abs(this.mandos.hondura.valor - k) > 1.2) return;
      for (const vivo of nivel.vivos.values()) {
        if (vivo.sobra || !esDe(pieza, vivo.solido)) continue;
        for (const p of nivel.esquinas(vivo, this.despieceDe(k))) {
          const q = this.enLienzo(k, this.conMano(p, vivo.pieza));
          if (q.fondo > CERCA) hacer(q);
        }
      }
    });
  }

  private poseDe(k: number): Pose {
    const [x, y, z, lejos, grados, altura] = this.porNivel[k]?.pose.map(({ valor }) => valor) ?? [];
    return {
      mira: [x ?? 0, y ?? 0, z ?? 0],
      distancia: Math.exp(lejos ?? 0),
      grados: grados ?? 0,
      altura: altura ?? 0,
    };
  }

  private situar(): Situacion {
    const u = this.camara?.nivel ?? limitar(this.mandos.hondura.valor, 0, this.niveles.length - 1);
    const foco = Math.min(Math.floor(u + 1e-9), this.niveles.length - 1);
    const t = u - foco;
    const aqui = this.niveles[foco];
    if (aqui === undefined) throw new Error('Un montaje vacío no se puede mirar');
    let { mira, distancia, grados, altura } = this.camara ?? this.poseDe(foco);
    const abajo = aqui.montaje.dentro;
    const razon = (k: number): number => {
      const dentro = this.niveles[k]?.montaje.dentro;
      return dentro === undefined ? 1 : dentro.montaje.metros / (this.niveles[k]?.montaje.metros ?? 1);
    };
    const origen = (k: number): V3 => {
      const nivel = this.niveles[k];
      const dentro = nivel?.montaje.dentro;
      if (nivel === undefined || dentro === undefined) return [0, 0, 0];
      return this.conMano(
        suma(dentro.en, nivel.desvioDe(dentro, this.despieceDe(k))),
        this.numeroDePieza(dentro),
      );
    };
    if (abajo !== undefined && t > 0) {
      const b = this.poseDe(foco + 1);
      const llegada = suma(origen(foco), por(b.mira, razon(foco)));
      const lejos = b.distancia * razon(foco);
      const cerca = distancia ** (1 - t) * lejos ** t;
      // Con este peso, el punto al que se baja cruza la pantalla en línea recta.
      mira = mezclaV(mira, llegada, (distancia - cerca) / (distancia - lejos));
      distancia = cerca;
      grados = mezcla(grados, b.grados, suave(0, 1, t));
      altura = mezcla(altura, b.altura, suave(0, 1, t));
    }
    if (this.camara === null) distancia *= 1 - 0.05 * this.mandos.levanta.valor * (1 - suave(0, 1, u));
    const camara = camaraDe(
      {
        mira,
        distancia,
        grados: grados + this.mandos.gira.valor,
        altura: this.camara?.altura ?? limitar(altura + this.mandos.sube.valor, MAS_BAJA, MAS_ALTA),
      },
      this.medida,
    );
    const lugares: Lugar[] = [];
    lugares[foco] = EN_CASA;
    const giro = (k: number): Cuaternion => {
      const suyo = this.niveles[k]?.montaje.dentro?.giro;
      return suyo === undefined ? DERECHO : cuaternion(suyo);
    };
    for (let k = foco + 1; k < this.niveles.length; k += 1) {
      const { o, s, q } = lugares[k - 1] ?? EN_CASA;
      lugares[k] = {
        o: suma(o, girar(por(origen(k - 1), s), q)),
        s: s * razon(k - 1),
        q: encadenar(q, giro(k - 1)),
      };
    }
    for (let k = foco - 1; k >= 0; k -= 1) {
      const { o, s: suya, q: suyo } = lugares[k + 1] ?? EN_CASA;
      const s = suya / razon(k);
      const q = encadenar(suyo, alReves(giro(k)));
      lugares[k] = { o: resta(o, girar(por(origen(k), s), q)), s, q };
    }
    return {
      foco,
      ejes: camara.ejes,
      semi: camara.semi,
      niveles: lugares.map(({ o, s, q }) => ({
        d: por(resta(o, camara.ojo), 1 / distancia),
        s: s / distancia,
        q,
      })),
    };
  }
}
