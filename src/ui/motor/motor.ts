/**
 * El motor: un solo lienzo por página, del que sale todo lo que se levanta del papel.
 *
 * 1. El ojo está siempre en el origen y la distancia a lo que se mira vale 1. Un ordenador y un electrón pasan por los
 *    mismos números, así que se puede bajar siete órdenes de magnitud sin que nada tiemble.
 * 2. En movimiento se dibuja una imagen en pocos milisegundos. En cuanto todo se queda quieto se suman 64, con la luz
 *    un poco cambiada en cada una, y salen las sombras de verdad. Después no se dibuja nada más.
 * 3. El lienzo cuelga de la ilustración, no de la ventana: al deslizar la página no se separa del texto ni un píxel.
 */
import { crearResorte, evaluar } from '#dominio/fisica/resorte.ts';
import type { Resorte } from '#dominio/fisica/resorte.ts';
import {
  alReves,
  cuaternion,
  encadenar,
  girar,
  limitar,
  luz as vistaDeLuz,
  mezcla,
  mezclaV,
  perspectiva,
  por,
  producto,
  punto,
  repartida,
  resta,
  suave,
  suma,
  unidad,
  vista,
} from '#dominio/montaje/algebra.ts';
import type { Cuaternion, Ejes } from '#dominio/montaje/algebra.ts';
import { camaraDe, CLARIDAD, enElMontaje, LUZ } from '#dominio/montaje/camara.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import { distanciaDelCorte } from '#dominio/montaje/corte.ts';
import { niveles as nivelesDe } from '#dominio/montaje/montaje.ts';
import type { Corta, Corte, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { alCambiarDeTema, crearAmbiente } from './ambiente.ts';
import type { Ambiente } from './ambiente.ts';
import { crearHuella, crearLienzos, crearMapaDeSombra, crearPrograma, crearTextura } from './gpu.ts';
import type { Gl, Lienzos, Mapa, Programa } from './gpu.ts';
import { Letras, SITIO_DEL_ATLAS } from './letras.ts';
import { crearMallas } from './mallas.ts';
import { armar, NivelVivo, POR_SOLIDO, subirMalla } from './nivel.ts';
import type { Grupo, MallaArmada, MallaEnGpu, Taller, Vivo } from './nivel.ts';
import * as sombreadores from './sombreadores.ts';
import { CAPAS, FILAS_DE_MARGEN, SENAL_DESDE, SENAL_HASTA } from './sombreadores.ts';
import { alrededor, alrededorDe, loQueAsoma, planosDe } from './ventanas.ts';
import type { Caja, Plano, Ventana } from './ventanas.ts';

const LADO_DE_SOMBRA = 2048;
const MUESTRAS = 64;
const POCAS_MUESTRAS = 8;
/** Milisegundos que se pasa como mucho sumando muestras. Con una tarjeta normal, las 64 caben de sobra. */
const LO_QUE_SE_AFINA = 2500;
/** Píxeles del lienzo por píxel de la página con los que se empieza a mover algo. */
const NITIDEZ = 2;
const CERCA = 0.02;
const LEJOS = 60;
const PIEZAS = 256;
/** Píxeles de la página que se miran alrededor del que se toca. */
const LADO_DE_HUELLA = 13;
/** Cuántos datos encendidos alumbran lo que tienen al lado. */
const FOCOS = 16;
/** Píxeles como mucho en el lienzo: en movimiento y en reposo. */
const TOPE = { moviendo: 4.2e6, quieto: 8.3e6 } as const;
const LUZ_DE_VIVO = 12;
/** A partir de cuántas copias, vistas de lejos, se deja de dibujar cada una y se pinta la superficie que forman. */
const MUCHAS = 256;
/**
 * Hasta cuántas se pintan todas de la misma manera: o cada una con su cuerpo o entre todas una superficie. Con estas, a
 * medias se vería la costura. Las retículas mayores no caben enteras, y se abren solo alrededor de lo que se mira.
 */
const CON_CUERPO = 4096;
/** Píxeles entre una copia y la siguiente con los que empiezan a tener cuerpo, y con los que ya lo tienen del todo. */
const SE_SEPARAN = 5;
const SEPARADAS = 7;
const CORTES: readonly Corta[] = ['tapa', 'vuelve', 'siempre'];
const FORMAS = { caja: 0, cilindro: 1, esfera: 2, vaso: 3, hilo: 4, hoja: 5, nube: 6 } as const;
const LOSA = 7;
const CONTENIDO = 8;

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

interface Situacion {
  readonly foco: number;
  readonly ejes: Ejes;
  readonly semi: readonly [number, number];
  readonly niveles: readonly Sitio[];
}

/** Un nivel visto desde el ojo, en distancias de cámara: dónde cae su origen, cuánto mide su unidad y cómo está girado. */
interface Sitio {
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
const SIN_SITIO: Sitio = { d: [0, 0, 0], s: 1, q: DERECHO };

export class Escena {
  readonly figura: HTMLElement;
  /** Después de cada imagen en la que algo se ha movido. */
  alPintar: (() => void) | null = null;
  private readonly motor: Motor;
  private niveles: NivelVivo[] = [];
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
  private readonly quienes: { vivo: Vivo; nivel: NivelVivo }[] = [];
  private destacadas: ReadonlySet<number> = new Set();
  private readonly manos = new Map<
    number,
    { readonly ejes: readonly [Movil, Movil, Movil]; resorte: Resorte }
  >();
  private readonly taller: Taller;
  readonly margen: number | 'ventana';
  private readonly puntos: number | null;
  /**
   * Que la ilustración no se mueve de su sitio. Medirla obliga al navegador a colocar la página entera; así se hace una
   * vez y no en cada imagen, y se repite si cambia de tamaño.
   */
  fija = false;
  /** Lo que mide la ilustración, sin redondear. */
  medida = { ancho: 1, alto: 1 };
  private desde: V3 | null = null;
  private camara: Mirada | null = null;
  situacion: Situacion;

  constructor(
    motor: Motor,
    figura: HTMLElement,
    montaje: Montaje,
    { margen = 0.3, puntos }: OpcionesDeEscena,
  ) {
    this.motor = motor;
    this.figura = figura;
    this.margen = margen;
    this.puntos = puntos ?? null;
    this.taller = {
      gl: motor.gl,
      mallas: motor.mallas,
      siguiente: 0,
      piezaDe: (solido) => this.numeroDePieza(solido),
      numerar: (vivo, nivel) => {
        this.quienes[vivo.quien] = { vivo, nivel };
      },
    };
    const { width, height } = figura.getBoundingClientRect();
    this.medida = { ancho: Math.max(1, width), alto: Math.max(1, height) };
    this.colocar(montaje, true);
    this.situacion = this.situar();
  }

  /* ---- Lo que se le pide ---- */

  /** Lleva cada sólido a su sitio en el montaje nuevo. */
  poner(montaje: Montaje, como: 'moviendo' | 'de-golpe' = 'moviendo'): void {
    this.colocar(montaje, como === 'de-golpe' || this.motor.sinMovimiento);
    this.motor.pedir();
  }

  /** Mueve los mandos hacia ahí, desde donde estén y con la velocidad que lleven. */
  ir(mandos: Orden): void {
    if (this.motor.sinMovimiento) {
      this.fijar(mandos);
      return;
    }
    for (const [movil, valor] of this.moviles(mandos)) movil.destino = valor;
    this.motor.pedir();
  }

  /** Pone los mandos ahí ahora mismo. */
  fijar(mandos: Orden): void {
    for (const [movil, valor] of this.moviles(mandos)) {
      movil.valor = valor;
      movil.destino = valor;
      movil.velocidad = 0;
    }
    this.motor.pedir();
  }

  /** Dónde está ahora cada mando, y a dónde va. */
  mando(cual: Mando): { readonly valor: number; readonly destino: number } {
    return this.movilDe(cual);
  }

  destacar(piezas: Iterable<string>): void {
    this.destacadas = new Set([...piezas].flatMap((quien) => this.elegidas(quien)));
    this.motor.pedir();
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
   * La coge el lector por el punto que ha tocado. Mientras la lleva, sigue al dedo con su inercia, y las que lleva
   * unidas van detrás en la medida que diga `unidas` (0 se quedan, 1 van con ella).
   */
  coger(quien: string, x: number, y: number, unidas: Readonly<Record<string, number>> = {}): Agarre | null {
    const hallada = this.centroDe(quien);
    if (hallada === null) return null;
    const { k, fondo } = hallada;
    const { ejes, niveles } = this.situacion;
    const { s, q } = niveles[k] ?? SIN_SITIO;
    const { semi, ancho, alto } = this.motor.encuadre(this);
    const juntas = Object.entries({ ...unidas, [quien]: 1 }).map(([una, parte]) => ({
      parte,
      numeros: this.elegidas(una),
      desde: this.manoDe(this.elegidas(una)[0] ?? 0),
    }));
    const llevar = (dx: number, dy: number, resorte: Resorte): void => {
      const enElAire = suma(
        por(ejes.derecha, (dx * 2 * semi[0] * fondo) / ancho),
        por(ejes.arriba, (-dy * 2 * semi[1] * fondo) / alto),
      );
      const paso = girar(por(enElAire, 1 / s), alReves(q));
      for (const { parte, numeros, desde } of juntas)
        this.llevar(numeros, suma(desde, por(paso, parte)), resorte, this.motor.sinMovimiento);
    };
    return {
      mover: (hastaX, hastaY) => llevar(hastaX - x, hastaY - y, DE_MANO),
      soltar: (vuelve = true) => {
        if (vuelve)
          for (const { numeros } of juntas)
            this.llevar(numeros, [0, 0, 0], DE_VUELTA, this.motor.sinMovimiento);
      },
    };
  }

  /** Qué hay en un punto de la ventana. */
  piezaEn(x: number, y: number): Hallazgo | null {
    const huella = this.motor.pisar(this, x, y);
    if (huella === null) return null;
    const quien = this.quienes[huella.quien];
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
    this.motor.pintarAhora(this, muestras, en ?? null);
  }

  retirar(): void {
    this.motor.soltar(this);
    for (const nivel of this.niveles) nivel.retirar();
    this.niveles = [];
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

  avanzar(dt: number): boolean {
    let vivo = false;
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
    for (const cual of ['levanta', 'materia', 'hondura', 'gira', 'sube', 'foco', 'claridad'] as const)
      mover(this.mandos[cual], RESORTES[cual]);
    for (const nivel of this.porNivel) {
      for (const movil of nivel.pose) mover(movil, DE_POSE);
      mover(nivel.despiece, RESORTES.despiece);
      mover(nivel.corte, RESORTES.corte);
      mover(nivel.gradosDeCorte, RESORTES.gradosDeCorte);
    }
    for (const nivel of this.niveles) if (nivel.avanzar(dt)) vivo = true;
    for (const [i, { ejes, resorte }] of this.manos) {
      ejes.forEach((movil, eje) => {
        mover(movil, resorte);
        this.anotar((PIEZAS + i) * 4 + eje, movil.valor);
      });
      if (ejes.every(({ valor, destino, velocidad }) => valor === 0 && destino === 0 && velocidad === 0))
        this.manos.delete(i);
    }
    for (const i of this.piezas.values()) {
      const meta = this.destacadas.has(i) ? 1 : 0;
      const ahora = this.datosDePiezas[i * 4] ?? 0;
      if (ahora === meta) continue;
      const paso = this.motor.sinMovimiento ? 1 : dt * 7;
      this.anotar(i * 4, limitar(ahora + Math.sign(meta - ahora) * paso));
      vivo = true;
    }
    this.situacion = this.situar();
    return vivo;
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

  /** Plano de corte de un nivel para una clase de sólidos, visto desde el ojo. */
  plano(k: number, corta: Corta): readonly [number, number, number, number] | null {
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
    const { hondura, nivel, desde, camara, ...resto } = mandos;
    if (desde !== undefined) this.desde = desde;
    if (camara !== undefined) this.camara = camara;
    // La hondura va primero: el corte y el despiece son los del nivel al que se llega.
    if (hondura !== undefined) yield [this.mandos.hondura, limitar(hondura, 0, this.niveles.length - 1)];
    for (const cual of Object.keys(RESORTES)) {
      if (!esMando(cual) || cual === 'hondura') continue;
      const valor = resto[cual];
      if (valor !== undefined) yield [this.movilDe(cual, nivel), valor];
    }
  }

  private colocar(montaje: Montaje, deGolpe: boolean): void {
    const camino = nivelesDe(montaje);
    camino.forEach((m, k) => {
      const nivel = this.niveles[k];
      if (nivel === undefined) this.niveles[k] = new NivelVivo(this.taller, m);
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
    this.motor.pedir();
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

  /**
   * Lo que alumbra el dato: los sólidos encendidos más fuertes, como puntos de luz vistos desde el ojo. Los alargados
   * se reparten en varios puntos. Cada uno, x, y, z y fuerza.
   */
  /** De 0 a 1, cuánto le queda a una señal por apagarse. Lo que no es una señal vale siempre 1. */
  private seNotaLaSenal({ solido, ahora }: Vivo, escala: number): number {
    if (solido.senal !== true || solido.minimo === undefined) return 1;
    const { semi, alto } = this.motor.encuadre(this);
    const fino = Math.min(ahora[3] ?? 0, ahora[4] ?? 0, ahora[5] ?? 0);
    return 1 - suave(SENAL_DESDE, SENAL_HASTA, (fino * escala * alto) / (semi[1] * solido.minimo));
  }

  luces(tope: number): Float32Array {
    const puntos: { p: V3; fuerza: number }[] = [];
    this.niveles.forEach((nivel, k) => {
      if (!this.seVe(k)) return;
      const { d, s, q } = this.situacion.niveles[k] ?? SIN_SITIO;
      for (const vivo of nivel.vivos.values()) {
        const suya = vivo.solido.material === 'dato' ? 1 : (vivo.ahora[LUZ_DE_VIVO] ?? 0);
        const luz = suya * this.seNotaLaSenal(vivo, s);
        if (luz < 0.02 || vivo.solido.copias?.luces !== undefined) continue;
        const [o, x, y, , z] = nivel
          .esquinas(vivo, this.despieceDe(k))
          .map((p) => suma(girar(por(this.conMano(p, vivo.pieza), s), q), d));
        if (o === undefined || x === undefined || y === undefined || z === undefined) continue;
        const lados = [resta(x, o), resta(y, o), resta(z, o)].sort((a, b) => punto(b, b) - punto(a, a));
        const [largo = o, ancho = o, fino = o] = lados;
        const [l, w] = [Math.hypot(...largo), Math.hypot(...ancho)];
        const desde = suma(o, por(suma(ancho, fino), 0.5));
        // De lo que es más largo que el cuadro solo cuenta el trozo que se ve.
        const enMedio = punto(resta(this.situacion.ejes.adelante, desde), largo) / (l * l || 1);
        const [t0, t1] = [limitar(enMedio - 0.9 / l), limitar(enMedio + 0.9 / l)];
        if (t1 <= t0) continue;
        const trozos = (t1 - t0) * l > w * 3 ? 5 : 1;
        for (let i = 0; i < trozos; i += 1) {
          const p = suma(desde, por(largo, t0 + ((t1 - t0) * (i + 0.5)) / trozos));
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
        suma(dentro.en, nivel.desvioDe(dentro.pieza, this.despieceDe(k))),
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
        altura: this.camara?.altura ?? limitar(altura + this.mandos.sube.valor, 2, 89),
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

/** `chip` son todos los chips; `chip#4`, uno; `#4`, todo lo del cuarto. */
function seRefiereA(quien: string, clave: string): boolean {
  if (quien === clave) return true;
  return quien.startsWith('#') ? clave.endsWith(quien) : clave.startsWith(`${quien}#`);
}
const esDe = (quien: string, { pieza, ejemplar }: Solido): boolean =>
  pieza !== undefined && seRefiereA(quien, ejemplar === undefined ? pieza : `${pieza}#${ejemplar}`);

/** Un plano visto desde el ojo, en las unidades de un nivel. */
const enElNivel = ([a, b, c, d]: Plano, sitio: Sitio): Plano => {
  const n = por(girar([a, b, c], alReves(sitio.q)), sitio.s);
  return [...n, d + punto([a, b, c], sitio.d)];
};
/** El corte se dice mirando hacia lo que se quita. */
const loQueQueda = ([a, b, c, d]: Plano): Plano => [-a, -b, -c, -d];

/** El óvalo dentro del que las copias tienen cuerpo; fuera, son una superficie. En copias. */
interface Borde {
  readonly centro: readonly [columna: number, fila: number];
  readonly radio: readonly [columnas: number, filas: number];
  /** Cuánto deja ver la superficie lo que tiene debajo, de 0 a 1. */
  readonly abre: number;
}
const SIN_BORDE: Borde = { centro: [0, 0], radio: [0, 0], abre: 0 };
/** Filas que se dibujan copia a copia por donde pasa el corte, aunque de lejos el resto sea una superficie. */
const FILAS_DEL_CORTE = 5;

interface Pasada {
  readonly escena: Escena;
  readonly nivel: NivelVivo;
  readonly k: number;
  readonly modo: Modo;
  /** Lo que cabe en la imagen y lo que deja el corte, en unidades del nivel. */
  readonly limites: readonly Plano[];
  readonly corte: Plano | null;
  /** Si es la pasada de lo que el corte parte. */
  readonly partido: boolean;
}

type Modo = 'solido' | 'sombra' | 'identidad' | 'papel';
/** Píxeles de grueso a partir de los que un polígono de tantos lados deja de parecer un círculo. */
const NUEVE_LADOS = 22;
const CATORCE_LADOS = 60;
const altoDe = (solido: Solido): number => ('mide' in solido ? solido.mide[1] : Infinity);
function gruesoDe(solido: Solido): number {
  if (solido.forma === 'hilo') return solido.radio * 6;
  if (solido.forma === 'nube') return solido.diametro;
  return solido.forma === 'hoja' ? 0 : Math.max(solido.mide[0], solido.mide[2]);
}

const esMando = (nombre: string): nombre is Mando => nombre in RESORTES;

interface Encuadre {
  readonly ancho: number;
  readonly alto: number;
  readonly semi: readonly [number, number];
  readonly desvio: readonly [number, number];
}

export class Motor {
  readonly gl: Gl;
  readonly lienzo: HTMLCanvasElement;
  readonly mallas: ReadonlyMap<string, MallaEnGpu>;
  readonly sinMovimiento: boolean;
  /** Para medir: imágenes hechas, milisegundos de la última y triángulos que llevaba. */
  readonly cuentas = { imagenes: 0, intervalo: 0, triangulos: 0 };
  private readonly programas: Readonly<Record<string, Programa>>;
  private readonly sol: Mapa;
  private readonly domo: Mapa;
  private readonly huella: WebGLFramebuffer;
  private readonly texturaDePiezas: WebGLTexture;
  private readonly losa: WebGLVertexArrayObject;
  /** Lo que guarda un vaso, en los mismos tres detalles que el vaso. */
  private readonly contenidos: readonly MallaArmada[];
  private readonly letras: Letras;
  private readonly unico = new Float32Array(POR_SOLIDO);
  private readonly reajuste: ResizeObserver;
  /** La última escena a la que se le ha tomado la medida, y el estilo con el que ha quedado el lienzo. */
  private tomada: Escena | null = null;
  /** La última que se ha dibujado: su tabla de piezas es la que está en la tarjeta. */
  private ultima: Escena | null = null;
  private estilo = '';
  private readonly cercania: IntersectionObserver;
  private lienzos: Lienzos | null = null;
  private ambiente: Ambiente;
  private escena: Escena | null = null;
  private muestra = 0;
  private quietoDesde = 0;
  private pendiente = 0;
  private antes = 0;
  private visible = true;
  private calidad: number = NITIDEZ;
  private tiempos: number[] = [];
  /** Tandas de imágenes que han ido bien seguidas, y las que hacen falta para probar con más nitidez. */
  private seguidas = 0;
  private espera = 4;
  private fija = false;
  private vp = new Float32Array(16);
  /** Dónde está el lienzo respecto a la ilustración, en píxeles de la página. */
  private caja = { x: 0, y: 0, ancho: 1, alto: 1 };

  constructor(gl: Gl, lienzo: HTMLCanvasElement) {
    this.gl = gl;
    this.lienzo = lienzo;
    this.sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ambiente = crearAmbiente(document.documentElement);
    this.mallas = new Map(
      Object.entries(crearMallas()).map(([nombre, malla]) => [nombre, subirMalla(gl, malla)]),
    );
    const { VERTICES, SOLIDO, SOMBRA, IDENTIDAD } = sombreadores;
    this.programas = {
      solido: crearPrograma(gl, VERTICES, SOLIDO),
      solidoCorte: crearPrograma(gl, VERTICES, SOLIDO, 'CORTE'),
      sombra: crearPrograma(gl, VERTICES, SOMBRA),
      sombraCorte: crearPrograma(gl, VERTICES, SOMBRA, 'CORTE'),
      identidad: crearPrograma(gl, VERTICES, IDENTIDAD),
      identidadCorte: crearPrograma(gl, VERTICES, IDENTIDAD, 'CORTE'),
      papel: crearPrograma(gl, VERTICES, sombreadores.SILUETA, 'PAPEL'),
      papelCorte: crearPrograma(gl, VERTICES, sombreadores.SILUETA, 'PAPEL', 'CORTE'),
      difuminar: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.DIFUMINAR),
      letra: crearPrograma(gl, sombreadores.LETRA_VERTICES, sombreadores.LETRA),
      rincones: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.RINCONES),
      reunir: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.REUNIR),
      revelar: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.REVELAR),
    };
    this.sol = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
    this.domo = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
    this.huella = crearHuella(gl, LADO_DE_HUELLA);
    this.texturaDePiezas = crearTextura(gl);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, PIEZAS, 2);
    const vaoDe = (nombre: string): WebGLVertexArrayObject => {
      const malla = this.mallas.get(nombre);
      if (malla === undefined) throw new Error(`Falta la malla «${nombre}»`);
      return armar(gl, malla, null);
    };
    this.losa = vaoDe('caja');
    this.contenidos = ['cilindro', 'cilindroMedio', 'cilindroLejos'].map((nombre) => ({
      vao: vaoDe(nombre),
      cuantos: this.mallas.get(nombre)?.cuantos ?? 0,
    }));
    this.letras = new Letras(gl);
    this.reajuste = new ResizeObserver(() => {
      this.tomada = null;
      this.pedir();
    });
    this.cercania = new IntersectionObserver(([entrada]) => {
      this.visible = entrada?.isIntersecting ?? true;
      if (this.visible) this.agendar();
    });
    this.cercania.observe(lienzo);
    document.addEventListener('visibilitychange', () => this.agendar());
    alCambiarDeTema(() => {
      this.ambiente = crearAmbiente(this.escena?.figura ?? document.documentElement);
      this.pedir();
    });
  }

  /** Deja compilado lo que hará falta al tocar, para que el primer toque no se note. */
  private calentar(): void {
    for (const nombre of ['identidad', 'identidadCorte', 'solidoCorte', 'sombraCorte'])
      this.programas[nombre]?.u('u_vp');
  }

  /** Levanta un montaje de esta ilustración. Si había otra levantada, la suelta. */
  montar(figura: HTMLElement, montaje: Montaje, opciones: OpcionesDeEscena = {}): Escena {
    if (this.escena !== null) this.soltar(this.escena);
    const escena = new Escena(this, figura, montaje, opciones);
    this.escena = escena;
    this.ambiente = crearAmbiente(figura);
    if (getComputedStyle(figura).position === 'static') figura.style.position = 'relative';
    this.situarLienzo(escena);
    figura.append(this.lienzo);
    this.reajuste.observe(figura);
    this.letras.olvidar();
    this.pedir();
    setTimeout(() => this.calentar(), 400);
    return escena;
  }

  soltar(escena: Escena): void {
    if (this.escena !== escena) return;
    this.reajuste.unobserve(escena.figura);
    this.lienzo.remove();
    this.escena = null;
  }

  pedir(): void {
    this.muestra = 0;
    this.agendar();
  }

  get enReposo(): boolean {
    return this.muestra >= MUESTRAS;
  }

  /** Deja fija la nitidez, en píxeles del lienzo por píxel de la página. */
  fijarCalidad(calidad: number): void {
    this.calidad = calidad;
    this.fija = true;
    this.pedir();
  }

  /** Cómo cae la ilustración dentro del lienzo, que es más grande que ella. */
  encuadre({ situacion, medida }: Escena): Encuadre {
    const { x, y, ancho, alto } = this.caja;
    return {
      ancho,
      alto,
      semi: [(situacion.semi[0] * ancho) / medida.ancho, (situacion.semi[1] * alto) / medida.alto],
      desvio: [((medida.ancho / 2 - x) / ancho) * 2 - 1, 1 - ((medida.alto / 2 - y) / alto) * 2],
    };
  }

  pisar(escena: Escena, x: number, y: number): { quien: number; copia: number } | null {
    const { gl } = this;
    const marco = this.lienzo.getBoundingClientRect();
    const { ancho, alto, semi, desvio } = this.encuadre(escena);
    const [px, py] = [(x - marco.left) / ancho, (y - marco.top) / alto];
    if (px < 0 || py < 0 || px >= 1 || py >= 1) return null;
    this.subirCambios(escena);
    const nx = px * 2 - 1 - desvio[0];
    const ny = 1 - py * 2 - desvio[1];
    // Un campo de visión tan estrecho como los pocos píxeles que rodean al que se pisa.
    const [w, h] = [ancho / LADO_DE_HUELLA, alto / LADO_DE_HUELLA];
    const p = perspectiva([semi[0] / w, semi[1] / h], CERCA, LEJOS, [-nx * w, -ny * h]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.huella);
    gl.viewport(0, 0, LADO_DE_HUELLA, LADO_DE_HUELLA);
    gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.dibujarNiveles(escena, 'identidad', producto(p, vista(escena.situacion.ejes)));
    const leido = new Uint32Array(LADO_DE_HUELLA * LADO_DE_HUELLA * 4);
    gl.readPixels(0, 0, LADO_DE_HUELLA, LADO_DE_HUELLA, gl.RGBA_INTEGER, gl.UNSIGNED_INT, leido);
    // Si justo ahí no hay nada, vale lo más cercano: con el dedo no se acierta a un contacto de medio milímetro.
    let mejor: { quien: number; copia: number; lejos: number } | null = null;
    for (let i = 0; i < LADO_DE_HUELLA * LADO_DE_HUELLA; i += 1) {
      const [quien = 0, copia = 0] = leido.subarray(i * 4, i * 4 + 2);
      if (quien === 0) continue;
      const medio = (LADO_DE_HUELLA - 1) / 2;
      const lejos = Math.hypot((i % LADO_DE_HUELLA) - medio, Math.floor(i / LADO_DE_HUELLA) - medio);
      if (mejor === null || lejos < mejor.lejos) mejor = { quien: quien - 1, copia, lejos };
    }
    return mejor;
  }

  pintarAhora(escena: Escena, muestras: number, en: ((fraccion: number) => void) | null): void {
    for (let i = 0; i < muestras; i += 1) {
      en?.(i / muestras);
      escena.avanzar(0);
      this.muestra = i;
      this.dibujar(escena, i > 0 || muestras > 1);
    }
    this.muestra = MUESTRAS;
    escena.alPintar?.();
  }

  /* ---- El reloj ---- */

  private agendar(): void {
    if (this.pendiente !== 0 || this.escena === null || !this.visible) return;
    this.pendiente = requestAnimationFrame(this.paso);
  }

  private readonly paso = (ahora: number): void => {
    this.pendiente = 0;
    const { escena } = this;
    if (escena === null || !this.visible || document.visibilityState !== 'visible') {
      this.antes = 0;
      return;
    }
    const intervalo = this.antes === 0 ? 1 / 60 : (ahora - this.antes) / 1000;
    this.antes = ahora;
    const seMueve = escena.avanzar(Math.min(intervalo, 0.05));
    if (seMueve) this.muestra = 0;
    const primera = this.muestra === 0;
    if (primera) this.quietoDesde = ahora;
    this.dibujar(escena, !seMueve);
    // Un equipo lento no se queda un minuto afinando: con unas pocas muestras el dibujo ya está limpio.
    if (this.muestra >= POCAS_MUESTRAS && ahora - this.quietoDesde > LO_QUE_SE_AFINA) this.muestra = MUESTRAS;
    if (seMueve || primera) escena.alPintar?.();
    if (seMueve) this.medir(intervalo * 1000);
    if (seMueve || this.muestra < MUESTRAS) this.agendar();
    else this.antes = 0;
  };

  /**
   * Si el equipo no llega, baja la nitidez y no el ritmo. Si después va sobrado un buen rato, la vuelve a subir, y
   * cada vez que tiene que bajarla otra vez espera el doble: un tropiezo suelto no deja el dibujo borroso.
   */
  private medir(milisegundos: number): void {
    this.cuentas.intervalo = milisegundos;
    if (this.fija) return;
    this.tiempos.push(milisegundos);
    if (this.tiempos.length < 20) return;
    const media = this.tiempos.reduce((a, b) => a + b, 0) / this.tiempos.length;
    this.tiempos = [];
    const actual = Math.min(devicePixelRatio, this.calidad);
    this.seguidas = media < 18 ? this.seguidas + 1 : 0;
    if (media > 20.5 && actual > 0.75) {
      this.calidad = Math.max(0.75, actual * 0.8);
      this.espera *= 2;
    } else if (this.seguidas >= this.espera && this.calidad < NITIDEZ) {
      this.calidad = Math.min(NITIDEZ, this.calidad * 1.25);
      this.seguidas = 0;
    }
  }

  /** Pone el lienzo alrededor de la ilustración, en píxeles enteros de la pantalla: a medias, se vería borroso. */
  private situarLienzo(escena: Escena): void {
    if (escena.fija && this.tomada === escena) return;
    this.tomada = escena;
    const { figura, margen } = escena;
    const { left, top, right, width, height } = figura.getBoundingClientRect();
    if (width > 0 && height > 0) escena.medida = { ancho: width, alto: height };
    const densidad = devicePixelRatio || 1;
    if (margen === 'ventana') {
      this.caja = { x: -left, y: -top, ancho: innerWidth, alto: innerHeight };
    } else {
      const tope = document.documentElement.clientWidth;
      const izquierda = Math.min(width * margen, Math.max(0, left));
      const derecha = Math.min(width * margen, Math.max(0, tope - right));
      const vertical = height * margen;
      const [enX, enY] = [left + scrollX, top + scrollY];
      const entero = (x: number): number => Math.round(x * densidad) / densidad;
      this.caja = {
        x: entero(enX - izquierda) - enX,
        y: entero(enY - vertical) - enY,
        ancho: entero(width + izquierda + derecha),
        alto: entero(height + vertical * 2),
      };
    }
    const { x, y, ancho, alto } = this.caja;
    const estilo = `position:absolute;left:${x - figura.clientLeft}px;top:${y - figura.clientTop}px;width:${ancho}px;height:${alto}px;max-width:none;pointer-events:none`;
    if (estilo === this.estilo) return;
    this.estilo = estilo;
    this.lienzo.style.cssText = estilo;
  }

  private preparar(escena: Escena, enReposo: boolean): Lienzos | null {
    this.situarLienzo(escena);
    // Quieto se trabaja a la densidad de la pantalla, por fina que sea; en movimiento, a la que aguante el equipo.
    const pantalla = Math.min(devicePixelRatio || 1, 3);
    const deseada = enReposo ? pantalla : Math.min(pantalla, this.calidad);
    const tope = Math.sqrt((enReposo ? TOPE.quieto : TOPE.moviendo) / (this.caja.ancho * this.caja.alto));
    const densidad = Math.min(deseada, tope);
    const ancho = Math.round(this.caja.ancho * densidad);
    const alto = Math.round(this.caja.alto * densidad);
    if (ancho < 2 || alto < 2) return null;
    if (this.lienzos?.ancho === ancho && this.lienzos.alto === alto) return this.lienzos;
    this.lienzos?.soltar();
    this.lienzo.width = ancho;
    this.lienzo.height = alto;
    this.muestra = 0;
    this.lienzos = crearLienzos(this.gl, ancho, alto);
    return this.lienzos;
  }

  /* ---- Una imagen ---- */

  private dibujar(escena: Escena, enReposo: boolean): void {
    const { gl, ambiente } = this;
    const lienzos = this.preparar(escena, enReposo);
    if (lienzos === null) return;
    const n = this.muestra;
    const revela = enReposo && n > 0;
    const { ejes } = escena.situacion;
    const { semi, desvio, alto } = this.encuadre(escena);
    const densidad = lienzos.alto / alto;
    const [jx, jy] = revela ? repartida(n) : [0.5, 0.5];
    const p = perspectiva(semi, CERCA, LEJOS, [
      desvio[0] + ((jx - 0.5) * 2) / lienzos.ancho,
      desvio[1] + ((jy - 0.5) * 2) / lienzos.alto,
    ]);
    this.vp = producto(p, vista(ejes));
    this.subirCambios(escena);

    const alza = escena.valor('levanta');
    const [a, b] = repartida(n * 3 + 1);
    const abre = revela ? Math.sqrt(a) * 0.1 : 0;
    const solDir = unidad(
      enElMontaje(ejes, [LUZ[0] + Math.cos(b * 6.2832) * abre, LUZ[1] + Math.sin(b * 6.2832) * abre, LUZ[2]]),
    );
    const claridad = enElMontaje(ejes, CLARIDAD);
    const domoDir = this.rayoDeCupula(claridad, n);
    const centro = ejes.adelante;
    const solVp = vistaDeLuz(solDir, centro, 1.15, 5);
    const domoVp = vistaDeLuz(domoDir, centro, 1.4, 6);
    this.cuentas.triangulos = 0;
    this.sombrear(escena, this.sol, solVp, solDir);
    if (revela) this.sombrear(escena, this.domo, domoVp, domoDir);
    const fuerza =
      alza *
      ambiente.fuerzaDeSombra *
      escena.valor('sombra') *
      (1 - suave(0.25, 0.85, escena.valor('hondura')));
    if (fuerza > 0.002) this.sombraEnLaPagina(escena, lienzos, { semi, alza, n, revela });

    gl.bindFramebuffer(gl.FRAMEBUFFER, lienzos.nitido);
    gl.viewport(0, 0, lienzos.ancho, lienzos.alto);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    this.poner(2, this.sol.textura);
    this.poner(3, this.domo.textura);
    const materia = escena.valor('materia');
    const claridadDeFuera = escena.valor('claridad');
    const focos = materia > 0.01 ? escena.luces(FOCOS) : new Float32Array(0);
    const niebla = this.niebla(escena);
    const matrizDeVista = new Float32Array([...ejes.derecha, ...ejes.arriba, ...por(ejes.adelante, -1)]);
    const haciaLaLuz = unidad(suma(por(ejes.derecha, LUZ[0]), por(ejes.arriba, LUZ[1])));
    const comun = ({ u }: Programa): void => {
      gl.uniformMatrix4fv(u('u_vp'), false, this.vp);
      gl.uniform1i(u('u_sol'), 2);
      gl.uniform1i(u('u_domo'), 3);
      gl.uniformMatrix4fv(u('u_solVp'), false, solVp);
      gl.uniformMatrix4fv(u('u_domoVp'), false, domoVp);
      gl.uniform3fv(u('u_solDir'), solDir);
      gl.uniform3fv(u('u_domoDir'), domoDir);
      gl.uniform3fv(u('u_alto'), claridad);
      gl.uniform1f(u('u_sesgo'), (2.3 * 1.5) / LADO_DE_SOMBRA);
      gl.uniform1f(u('u_sesgoDomo'), (2.8 * 1.8) / LADO_DE_SOMBRA);
      gl.uniform1f(u('u_revela'), revela ? 1 : 0);
      gl.uniform3fv(u('u_solLuz'), por(ambiente.solLuz, claridadDeFuera));
      gl.uniform3fv(u('u_cielo'), por(ambiente.cielo, claridadDeFuera));
      gl.uniform3fv(u('u_rebote'), por(ambiente.rebote, claridadDeFuera));
      gl.uniformMatrix3fv(u('u_vista'), false, matrizDeVista);
      gl.uniform3fv(u('u_papel'), ambiente.papel);
      gl.uniform3fv(u('u_tinta'), ambiente.tinta);
      gl.uniform3fv(u('u_acento'), ambiente.acento);
      gl.uniform3fv(u('u_dato'), ambiente.dato);
      gl.uniform1f(u('u_materia'), materia);
      gl.uniform1f(u('u_foco'), escena.valor('foco'));
      gl.uniform3fv(u('u_centro'), centro);
      gl.uniform3fv(u('u_haciaLuz'), haciaLaLuz);
      gl.uniform4f(u('u_desde'), ...escena.origenDeLaMateria);
      gl.uniform4fv(u('u_mat'), ambiente.materiales);
      gl.uniform1i(u('u_cuantosFocos'), focos.length / 4);
      if (focos.length > 0) gl.uniform4fv(u('u_focos'), focos);
    };
    this.dibujarNiveles(escena, 'solido', this.vp, (programa) => {
      const { u } = programa;
      comun(programa);
      gl.uniform3fv(u('u_seccion'), ambiente.seccion);
      gl.uniform2f(u('u_niebla'), niebla[0], niebla[1]);
      gl.uniform1f(u('u_punto'), densidad * escena.punto);
      gl.uniform1i(u('u_oscuro'), ambiente.oscuro ? 1 : 0);
    });
    this.resolver(lienzos);

    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    const lente = [
      semi[0],
      semi[1],
      (LEJOS + CERCA) / (CERCA - LEJOS),
      (2 * LEJOS * CERCA) / (CERCA - LEJOS),
    ] as const;
    this.poner(4, lienzos.fondo);
    const conAo = revela ? 0 : materia;
    if (conAo > 0.001) {
      const rincones = this.usar('rincones');
      gl.bindFramebuffer(gl.FRAMEBUFFER, lienzos.rincones);
      gl.viewport(0, 0, lienzos.ancho >> 1, lienzos.alto >> 1);
      gl.uniform1i(rincones.u('u_fondo'), 4);
      gl.uniform4f(rincones.u('u_lente'), ...lente);
      gl.uniform1f(rincones.u('u_radio'), 0.03);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const reunir = this.usar('reunir');
    gl.bindFramebuffer(gl.FRAMEBUFFER, lienzos.acumulado);
    gl.viewport(0, 0, lienzos.ancho, lienzos.alto);
    this.poner(5, lienzos.color);
    this.poner(6, lienzos.marca);
    this.poner(7, lienzos.ao);
    gl.uniform1i(reunir.u('u_fondo'), 4);
    gl.uniform1i(reunir.u('u_color'), 5);
    gl.uniform1i(reunir.u('u_marca'), 6);
    gl.uniform1i(reunir.u('u_ao'), 7);
    gl.uniform4f(reunir.u('u_lente'), ...lente);
    gl.uniform1f(reunir.u('u_conAo'), conAo);
    gl.uniform3fv(reunir.u('u_tinta'), ambiente.tinta);
    gl.uniform3fv(reunir.u('u_resalte'), ambiente.acento);
    gl.uniform1f(reunir.u('u_perfil'), escena.hayDestacadas ? 2.2 : 0);
    gl.uniform1f(reunir.u('u_materia'), materia);
    gl.uniform1f(reunir.u('u_densidad'), densidad);
    gl.uniform1f(reunir.u('u_punto'), densidad * escena.punto);
    const borde = escena.margen === 'ventana' || escena.margen === 0 ? 0 : 1;
    gl.uniform2f(reunir.u('u_borde'), 0.03 * borde, 0.04 * borde);
    this.poner(9, lienzos.tapas[0].textura);
    gl.uniform1i(reunir.u('u_tapa'), 9);
    gl.uniform4f(reunir.u('u_sombra'), ...ambiente.sombra, limitar(fuerza));
    const hondura = escena.valor('hondura');
    gl.uniform4f(reunir.u('u_papel'), ...ambiente.papel, suave(0.05, 0.4, hondura));
    if (n > 0 && enReposo) {
      // La primera imagen es una aproximación: se retira en cuanto hay muestras de verdad.
      gl.enable(gl.BLEND);
      gl.blendColor(0, 0, 0, limitar(n < 8 ? 1 / (n + 1) : 1 / Math.max(1, n - 4)));
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    const revelar = this.usar('revelar');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.poner(5, lienzos.suma);
    gl.uniform1i(revelar.u('u_suma'), 5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // La letra va encima de lo ya sumado, sin temblar: así se ve de qué color ha quedado la cara y se elige la tinta.
    const fija = revela ? producto(perspectiva(semi, CERCA, LEJOS, desvio), vista(ejes)) : this.vp;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.dibujarLetras(escena, (programa) => {
      const { u } = programa;
      comun(programa);
      gl.uniformMatrix4fv(u('u_vp'), false, fija);
      gl.uniform1i(u('u_suma'), 5);
      gl.uniform1i(u('u_fondo'), 4);
      gl.uniform1i(u('u_marca'), 6);
    });
    gl.disable(gl.BLEND);
    this.muestra = enReposo ? n + 1 : 0;
    this.cuentas.imagenes += 1;
  }

  /**
   * La sombra que lo levantado echa sobre el papel: su silueta, corrida hacia donde cae la luz y tanto más blanda
   * cuanto más alto está. Con la pieza en la página no hay sombra, y al despegarse nace pegada a su borde.
   */
  private sombraEnLaPagina(
    escena: Escena,
    { tapas, ancho, alto }: Lienzos,
    {
      semi,
      alza,
      n,
      revela,
    }: {
      readonly semi: readonly [number, number];
      readonly alza: number;
      readonly n: number;
      readonly revela: boolean;
    },
  ): void {
    const { gl } = this;
    const [w, h] = [Math.ceil(ancho / 3), Math.ceil(alto / 3)];
    const [a, b] = repartida(n * 7 + 3);
    // Una ventana, no una bombilla: cada muestra sale de un sitio de ella. Una de cada tres, de toda la habitación.
    const abre = revela ? Math.sqrt(a) * (n % 3 === 0 ? 1 : 0.5) : 0;
    const [x, y] = [LUZ[0] + Math.cos(b * 6.2832) * abre, LUZ[1] + Math.sin(b * 6.2832) * abre];
    gl.bindFramebuffer(gl.FRAMEBUFFER, tapas[0].fbo);
    gl.viewport(0, 0, w, h);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.dibujarNiveles(escena, 'papel', this.vp, ({ u }) => {
      gl.uniform4f(u('u_caida'), -x / LUZ[2] / semi[0], -y / LUZ[2] / semi[1], alza * 0.022, alza * 0.1);
    });
    gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);
    const difuminar = this.usar('difuminar');
    gl.uniform1i(difuminar.u('u_tapa'), 9);
    const amplia = n % 3 === 0;
    const radio = alza * (revela && !amplia ? 0.008 : 0.028);
    for (const [desde, hasta, dx, dy] of [
      [tapas[0], tapas[1], radio / semi[0] / 2, 0],
      [tapas[1], tapas[0], 0, radio / semi[1] / 2],
    ] as const) {
      this.poner(9, desde.textura);
      gl.bindFramebuffer(gl.FRAMEBUFFER, hasta.fbo);
      gl.uniform2f(difuminar.u('u_salto'), dx, dy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /** Una dirección de la media esfera de claridad. Repartidas entre todas las muestras, hacen la penumbra. */
  private rayoDeCupula(eje: V3, n: number): V3 {
    const [a, b] = repartida(n * 5 + 2);
    const y = 0.03 + 0.97 * a;
    const r = Math.sqrt(1 - y * y);
    const otro: V3 = Math.abs(eje[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const x = unidad([
      eje[1] * otro[2] - eje[2] * otro[1],
      eje[2] * otro[0] - eje[0] * otro[2],
      eje[0] * otro[1] - eje[1] * otro[0],
    ]);
    const z: V3 = [
      eje[1] * x[2] - eje[2] * x[1],
      eje[2] * x[0] - eje[0] * x[2],
      eje[0] * x[1] - eje[1] * x[0],
    ];
    return unidad(
      suma(por(eje, y), suma(por(x, Math.cos(b * 6.2832) * r), por(z, Math.sin(b * 6.2832) * r))),
    );
  }

  private niebla(escena: Escena): readonly [number, number] {
    const u = escena.valor('hondura');
    const k = Math.floor(u);
    const de = (i: number): readonly [number, number] => escena.vivos[i]?.montaje.niebla ?? [14, 26];
    const [a, b] = [de(k), escena.vivos[k + 1] === undefined ? de(k) : de(k + 1)];
    const t = suave(0.1, 0.9, u - k);
    return [a[0] ** (1 - t) * b[0] ** t, a[1] ** (1 - t) * b[1] ** t];
  }

  private sombrear(escena: Escena, mapa: Mapa, vp: Float32Array, haciaLaLuz: V3): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, mapa.fbo);
    gl.viewport(0, 0, LADO_DE_SOMBRA, LADO_DE_SOMBRA);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    this.dibujarNiveles(escena, 'sombra', vp, () => undefined, haciaLaLuz);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  private dibujarNiveles(
    escena: Escena,
    modo: Modo,
    vp: Float32Array,
    preparar: (programa: Programa) => void = () => undefined,
    haciaLaLuz: V3 | null = null,
  ): void {
    const { gl } = this;
    // Ningún canto por debajo de un píxel: es lo que recoge la luz y separa una cara de otra.
    const { semi, alto } = this.encuadre(escena);
    const bisel = (1.5 * semi[1] * escena.valor('materia')) / alto;
    // La sombra en la página se corre al pintarla, así que ahí no se quita nada.
    const limites = modo === 'papel' ? [] : planosDe(vp);
    // Primero lo que el corte parte, que es lo que queda delante y tapa a lo demás.
    for (const partido of [true, false]) {
      const tandas = escena.vivos.flatMap((nivel, k) => {
        const sitio = escena.situacion.niveles[k];
        if (sitio === undefined || !escena.seVe(k) || (modo === 'papel' && k > 0)) return [];
        return [null, ...CORTES].flatMap((corta) => {
          const plano = corta === null ? null : escena.plano(k, corta);
          if (partido && plano === null) return [];
          const grupos = [...nivel.grupos.values()].filter(
            (grupo) => grupo.corta === corta && grupo.cuantos > 0 && partido === (plano !== null),
          );
          // De una retícula cortada, las copias enteras van con lo que no se corta.
          const propios = nivel.propios.filter(
            ({ solido }) =>
              (solido.corta ?? null) === corta && (partido || plano === null || solido.copias !== undefined),
          );
          return grupos.length + propios.length === 0 ? [] : [{ nivel, k, sitio, plano, grupos, propios }];
        });
      });
      if (tandas.length === 0) continue;
      const programa = this.usar(partido ? `${modo}Corte` : modo);
      const { u: en } = programa;
      gl.uniformMatrix4fv(en('u_vp'), false, vp);
      gl.uniform1f(en('u_pixel'), (2 * semi[1]) / (this.lienzos?.alto ?? alto));
      gl.uniform4f(en('u_rayo'), ...(haciaLaLuz ?? [0, 0, 0]), haciaLaLuz === null ? 0 : 1);
      preparar(programa);
      this.poner(0, this.texturaDePiezas);
      programa.entero('u_piezas', 0);
      programa.entero('u_luces', 1);
      programa.entero('u_enCopias', 0);
      programa.entero('u_repite', 0);
      programa.entero('u_sinTapa', 0);
      if (partido) gl.disable(gl.CULL_FACE);
      else gl.enable(gl.CULL_FACE);
      for (const { nivel, k, sitio, plano, grupos, propios } of tandas) {
        if (partido && plano !== null) gl.uniform4f(en('u_corte'), ...plano);
        gl.uniform4f(en('u_nivel'), ...sitio.d, sitio.s);
        gl.uniform4f(en('u_encaje'), ...sitio.q);
        gl.uniform1f(en('u_bisel'), bisel / sitio.s);
        gl.uniform1f(en('u_mm'), nivel.montaje.metros * 1000);
        gl.uniform2f(en('u_despiece'), escena.despieceDe(k), nivel.turnos);
        for (const grupo of grupos) {
          const detalle = this.detalleDe(grupo, sitio.s, escena, modo);
          if (detalle === null) continue;
          programa.entero('u_forma', FORMAS[grupo.forma]);
          this.lanzarMalla(grupo[detalle], grupo.cuantos);
          if (grupo.forma === 'vaso') {
            // Lo que contiene cada vaso suelto se pinta uno a uno: son pocos.
            for (const vivo of grupo.miembros) {
              this.unico.set(nivel.datosDe(vivo));
              this.fijarUnico();
              programa.entero('u_forma', CONTENIDO);
              this.lanzarMalla(this.contenidos[0], 1);
            }
          }
        }
        if (propios.length === 0) continue;
        const limitesDeAqui = limites.map((uno) => enElNivel(uno, sitio));
        const corte = plano === null ? null : enElNivel(loQueQueda(plano), sitio);
        const pasada: Pasada = { escena, nivel, k, modo, limites: limitesDeAqui, corte, partido };
        for (const vivo of propios) this.dibujarPropio(programa, vivo, pasada);
      }
    }
    gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(null);
  }

  /**
   * Con cuántos lados se dibuja un grupo. En las retículas pequeñas depende de lo que mida en pantalla su pieza más
   * gruesa; en las sombras, con la malla más sencilla basta. `null` si son láminas tan finas que no dan sombra.
   */
  private detalleDe(
    { deCopias, miembros }: Grupo,
    escala: number,
    escena: Escena,
    modo: Modo,
  ): 'entero' | 'medio' | 'lejos' | null {
    if (!deCopias) return 'entero';
    const { semi, alto } = this.encuadre(escena);
    const pixeles = (escala * alto) / (2 * semi[1]);
    if (modo === 'sombra' || modo === 'papel')
      return miembros.every(({ solido }) => altoDe(solido) * pixeles < 1) ? null : 'lejos';
    // Lo más cercano está a algo más de media distancia de lo que se mira.
    const grueso = (Math.max(...miembros.map(({ solido }) => gruesoDe(solido))) * pixeles) / 0.6;
    if (grueso > CATORCE_LADOS) return 'entero';
    return grueso > NUEVE_LADOS ? 'medio' : 'lejos';
  }

  private dibujarPropio(programa: Programa, vivo: Vivo, pasada: Pasada): void {
    const { escena, nivel, k, modo, partido, corte } = pasada;
    const { gl } = this;
    const { u } = programa;
    const { solido, propio } = vivo;
    if (propio === null) return;
    const { copias } = solido;
    const preparar = (): void => {
      this.unico.set(nivel.datosDe(vivo));
      this.fijarUnico();
      programa.entero('u_forma', FORMAS[solido.forma]);
    };
    if (copias === undefined) {
      preparar();
      gl.bindVertexArray(propio.vao);
      this.lanzar(propio.cuantos, solido.forma === 'nube' ? solido.puntos.length / 4 : 1);
      return;
    }
    if (modo === 'sombra' || modo === 'papel') {
      const { semi, alto } = this.encuadre(escena);
      const escala = escena.situacion.niveles[k]?.s ?? 1;
      if ((altoDe(solido) * escala * alto) / (2 * semi[1]) < 1) return;
    }
    const { cuantas, paso, menos = [-1, -1, -1] } = copias;
    const { ventana, media, fina, borde, separadas } = this.ventana(escena, k, vivo, modo);
    const asoma = this.loQueAsomaDe(vivo, pasada);
    // De delante atrás: lo que queda tapado ya no hay que sombrearlo.
    const ojo = escena.ojoEn(k);
    const delReves = ojo[2] - (vivo.ahora[2] ?? 0) > (cuantas[2] / 2) * paso[2] !== paso[2] < 0;
    const trozos = [[fina], alrededor(media, fina), alrededor(ventana, media)].map((suyos) => {
      const quedan = suyos.flatMap(asoma).filter(([, , ancho, fondo]) => ancho * fondo > 0);
      return delReves ? quedan.toReversed() : quedan;
    });
    const conLosa = borde !== null && partido === (corte !== null) && this.asomaEntera(vivo, pasada);
    const deFrente = conLosa && partido && separadas > 1.5 ? this.juntoAlCorte(vivo, pasada) : [];
    if (!conLosa && trozos.every((suyos) => suyos.length === 0)) return;

    preparar();
    if (propio.luces !== null) this.poner(1, propio.luces);
    programa.entero('u_repite', 1);
    programa.entero('u_enCopias', 1);
    programa.entero('u_conLuces', propio.luces === null ? 0 : 1);
    programa.entero('u_filasAlReves', delReves ? 1 : 0);
    gl.uniform3f(u('u_paso'), ...paso);
    gl.uniform3i(u('u_cuantas'), ...cuantas);
    gl.uniform3i(u('u_menos'), ...menos);
    const { centro, radio, abre } = borde ?? SIN_BORDE;
    gl.uniform4f(u('u_borde'), ...centro, ...radio);
    gl.uniform1f(u('u_abre'), abre);
    const detalles = [propio, propio.medio ?? propio.lejos ?? propio, propio.lejos ?? propio] as const;
    const dibujar = (trozo: Ventana, detalle: number): void => {
      const dibujadas = trozo[2] * trozo[3] * cuantas[1];
      gl.uniform4i(u('u_ventana'), ...trozo);
      programa.entero('u_forma', FORMAS[solido.forma]);
      this.lanzarMalla(detalles[detalle], dibujadas);
      // Lo que guarda un vaso no se nota en su sombra.
      if (solido.forma !== 'vaso' || modo === 'sombra' || modo === 'papel') return;
      programa.entero('u_forma', CONTENIDO);
      this.lanzarMalla(this.contenidos[detalle], dibujadas);
    };
    trozos.forEach((suyos, detalle) => {
      for (const trozo of suyos) dibujar(trozo, detalle);
    });
    // Por donde pasa el corte se ven de frente: ahí hay copias aunque el resto sea una superficie.
    if (deFrente.length > 0) {
      gl.uniform4f(u('u_borde'), 0, 0, 0, 0);
      for (const trozo of deFrente) dibujar(trozo, 2);
      gl.uniform4f(u('u_borde'), ...centro, ...radio);
      programa.entero('u_sinTapa', 1);
    }
    programa.entero('u_repite', 0);
    if (conLosa) {
      // La superficie que sigue más allá se desvanece donde están las que ya tienen cuerpo.
      gl.uniform4i(u('u_ventana'), ...ventana);
      const deUnaVez = {
        solido: CAPAS.opaca,
        identidad: CAPAS.entera,
        sombra: CAPAS.sombra,
        papel: CAPAS.sombra,
      };
      programa.entero('u_capa', deUnaVez[modo]);
      this.dibujarLosa(programa, vivo, solido);
      if (modo === 'solido' && radio[0] > 0) this.mezclarLosa(programa);
    }
    programa.entero('u_sinTapa', 0);
    programa.entero('u_conLuces', 0);
    programa.entero('u_enCopias', 0);
  }

  /** Lo que ocupa la primera columna y la primera fila de una retícula, con todos sus pisos y donde la lleve la mano. */
  private cajaEntera(vivo: Vivo, { escena, nivel, k }: Pasada): Caja | null {
    const caja = nivel.cajaDeUna(vivo, escena.despieceDe(k));
    const { copias } = vivo.solido;
    if (caja === null || copias === undefined) return null;
    const mano = escena.manoDe(vivo.pieza);
    const altura = (copias.cuantas[1] - 1) * copias.paso[1];
    return {
      desde: suma(caja.desde, suma(mano, [0, Math.min(0, altura), 0])),
      hasta: suma(caja.hasta, suma(mano, [0, Math.max(0, altura), 0])),
    };
  }

  /** De un trozo de retícula, las copias que tocan en esta pasada y que no quedan fuera de la imagen ni del corte. */
  private loQueAsomaDe(vivo: Vivo, pasada: Pasada): (trozo: Ventana) => readonly Ventana[] {
    const { limites, corte, partido } = pasada;
    const caja = this.cajaEntera(vivo, pasada);
    const { copias } = vivo.solido;
    // Lo que no se sabe dónde acaba va entero, y si hay corte, todo en la pasada que corta.
    if (caja === null || copias === undefined || limites.length === 0)
      return (trozo) => (partido === (corte !== null) ? [trozo] : []);
    const paso = [copias.paso[0], copias.paso[2]] as const;
    return (trozo) =>
      loQueAsoma(trozo, caja, paso, limites, corte)
        .filter(({ partidas }) => partidas === partido)
        .map(({ ventana }) => ventana);
  }

  /** Si algo de toda la retícula cae dentro de la imagen. */
  private asomaEntera(vivo: Vivo, pasada: Pasada): boolean {
    const caja = this.cajaEntera(vivo, pasada);
    const { copias } = vivo.solido;
    if (caja === null || copias === undefined) return true;
    const resto: V3 = [(copias.cuantas[0] - 1) * copias.paso[0], 0, (copias.cuantas[2] - 1) * copias.paso[2]];
    const entera = {
      desde: suma(caja.desde, [Math.min(0, resto[0]), 0, Math.min(0, resto[2])]),
      hasta: suma(caja.hasta, [Math.max(0, resto[0]), 0, Math.max(0, resto[2])]),
    };
    return loQueAsoma([0, 0, 1, 1], entera, [1, 1], pasada.limites).length > 0;
  }

  /** Las primeras filas de una retícula cortada, que se ven de frente. */
  private juntoAlCorte(vivo: Vivo, pasada: Pasada): readonly Ventana[] {
    const { limites, corte } = pasada;
    const caja = this.cajaEntera(vivo, pasada);
    const { copias } = vivo.solido;
    if (caja === null || copias === undefined || corte === null || limites.length === 0) return [];
    const [a, b, c, d] = corte;
    const paso = [copias.paso[0], copias.paso[2]] as const;
    const hondo = FILAS_DEL_CORTE * Math.max(Math.abs(a * paso[0]), Math.abs(c * paso[1]));
    const todas: Ventana = [0, 0, copias.cuantas[0], copias.cuantas[2]];
    const masAdentro: Plano = [-a, -b, -c, hondo - d];
    return loQueAsoma(todas, caja, paso, [...limites, corte], masAdentro).map(({ ventana }) => ventana);
  }

  /**
   * La parte que se desvanece, encima de las copias. Solo pone color: las marcas y la profundidad son las de las copias,
   * que es lo que va a quedar.
   */
  private mezclarLosa(programa: Programa): void {
    const { gl } = this;
    programa.entero('u_capa', CAPAS.mezclada);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    this.lanzar(this.mallas.get('caja')?.cuantos ?? 0, 1);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    programa.entero('u_capa', CAPAS.opaca);
  }

  /** De lejos, muchas copias iguales son una superficie con su dibujo encima. */
  private dibujarLosa(programa: Programa, vivo: Vivo, solido: Solido): void {
    const { u } = programa;
    const { gl, unico } = this;
    const { copias } = solido;
    if (copias === undefined) return;
    const { cuantas } = copias;
    const [semiX, semiZ] = [unico[3] ?? 0, unico[5] ?? 0];
    // Donde solo hay una, el paso es lo que mide: no queda hueco a los lados.
    const paso: V3 = [
      cuantas[0] > 1 ? copias.paso[0] : semiX * 2,
      copias.paso[1],
      cuantas[2] > 1 ? copias.paso[2] : semiZ * 2,
    ];
    gl.uniform3f(u('u_paso'), ...paso);
    const [ancho, fondo] = [cuantas[0] * paso[0], cuantas[2] * paso[2]];
    unico[0] = (vivo.ahora[0] ?? 0) + ((cuantas[0] - 1) * paso[0]) / 2;
    unico[2] = (vivo.ahora[2] ?? 0) + ((cuantas[2] - 1) * paso[2]) / 2;
    unico[3] = ancho / 2;
    // Un pelo por encima de las copias, para que ninguna asome donde todavía manda la superficie.
    unico[4] = (unico[4] ?? 0) * 1.003;
    unico[5] = fondo / 2;
    unico[10] = 0;
    unico[14] = 0;
    this.fijarUnico();
    programa.entero('u_forma', LOSA);
    gl.uniform4f(u('u_losa'), -ancho / 2, -fondo / 2, semiX, solido.forma === 'caja' ? semiZ : -semiZ);
    gl.bindVertexArray(this.losa);
    this.lanzar(this.mallas.get('caja')?.cuantos ?? 0, 1);
  }

  /** Qué trozo de una retícula enorme merece dibujarse con volumen, y qué parte de él con todo su detalle. */
  private ventana(
    escena: Escena,
    k: number,
    { solido, ahora }: Vivo,
    modo: Modo,
  ): { ventana: Ventana; media: Ventana; fina: Ventana; borde: Borde | null; separadas: number } {
    const nada: Ventana = [0, 0, 0, 0];
    const { copias } = solido;
    if (copias === undefined) return { ventana: nada, media: nada, fina: nada, borde: null, separadas: 0 };
    const [columnas, pisos, filas] = copias.cuantas;
    const { d, s, q } = escena.situacion.niveles[k] ?? SIN_SITIO;
    const [pasoX, , pasoZ] = copias.paso;
    const { semi, alto } = this.encuadre(escena);
    /** Píxeles que mide una unidad del nivel a la distancia a la que se mira. */
    const pixeles = (s * alto) / (2 * semi[1]);
    const [enX, enY, enZ] = [ahora[0] ?? 0, ahora[1] ?? 0, ahora[2] ?? 0];
    const separadas = pixeles * Math.min(columnas > 1 ? pasoX : Infinity, filas > 1 ? pasoZ : Infinity);
    /** Las copias que miden en pantalla al menos esos píxeles de grueso. */
    const conAlMenos = (gruesas: number, ventana: Ventana): Ventana => {
      if (modo !== 'solido') return [ventana[0], ventana[1], 0, 0];
      const ojo = girar(por(d, -1 / s), alReves(q));
      const hasta = (pixeles * gruesoDe(solido)) / gruesas / s;
      const radio = Math.sqrt(Math.max(0, hasta ** 2 - (ojo[1] - enY) ** 2));
      return alrededorDe([ojo[0], ojo[2]], radio, { primera: [enX, enZ], paso: [pasoX, pasoZ] }, ventana);
    };
    const repartir = (ventana: Ventana, borde: Borde | null): ReturnType<Motor['ventana']> => {
      const media = conAlMenos(NUEVE_LADOS, ventana);
      return { ventana, media, fina: conAlMenos(CATORCE_LADOS, media), borde, separadas };
    };
    const entera: Ventana = [0, 0, columnas, filas];
    // Una superficie solo puede hacer las veces de un piso de copias que se vean desde arriba.
    const conLosa = pisos === 1 && ['caja', 'cilindro', 'vaso'].includes(solido.forma);
    if (columnas * filas * pisos <= MUCHAS || !conLosa) return repartir(entera, null);
    if (separadas < SE_SEPARAN)
      return { ventana: nada, media: nada, fina: nada, borde: SIN_BORDE, separadas };
    if (columnas * filas <= CON_CUERPO) {
      // Al acercarse, la superficie se desvanece por igual sobre todas las copias a la vez.
      const abre = limitar((separadas - SE_SEPARAN) / (SEPARADAS - SE_SEPARAN));
      const deSobra = 4 * (columnas + filas);
      return repartir(
        entera,
        abre === 1 ? null : { centro: [columnas / 2, filas / 2], radio: [deSobra, deSobra], abre },
      );
    }
    const centro = girar(por(resta(escena.situacion.ejes.adelante, d), 1 / s), alReves(q));
    const abre = limitar((separadas - SE_SEPARAN) / 6);
    const anchura = Math.min(72, (1.7 / s / pasoX) * abre);
    const hondura = Math.min(92, (2.3 / s / pasoZ) * abre);
    const [cx, cz] = [(centro[0] - enX) / pasoX, (centro[2] - enZ) / pasoZ];
    // Se alarga hacia el fondo, que es lo que se ve por encima de la primera fila.
    const [centroX, centroZ] = [cx, cz - hondura * 0.325];
    const [radioX, radioZ] = [anchura + FILAS_DE_MARGEN + 2, hondura * 0.925 + FILAS_DE_MARGEN + 2];
    const x0 = Math.floor(limitar(centroX - radioX, 0, columnas));
    const x1 = Math.ceil(limitar(centroX + radioX, 0, columnas));
    const z0 = Math.floor(limitar(centroZ - radioZ, 0, filas));
    const z1 = Math.ceil(limitar(centroZ + radioZ, 0, filas));
    return repartir([x0, z0, x1 - x0, z1 - z0], {
      centro: [centroX, centroZ],
      radio: [radioX, radioZ],
      abre: limitar(abre * 3),
    });
  }

  private dibujarLetras(escena: Escena, comun: (programa: Programa) => void): void {
    const { gl } = this;
    const impresas = this.letras.deTodos(escena.vivos);
    if (impresas.every((tramos) => tramos.length === 0)) return;
    const programa = this.usar('letra');
    comun(programa);
    this.poner(SITIO_DEL_ATLAS, this.letras.textura);
    this.poner(0, this.texturaDePiezas);
    gl.uniform1i(programa.u('u_atlas'), SITIO_DEL_ATLAS);
    gl.uniform1i(programa.u('u_piezas'), 0);
    escena.vivos.forEach((nivel, k) => {
      const sitio = escena.situacion.niveles[k];
      const tramos = impresas[k] ?? [];
      if (sitio === undefined || tramos.length === 0 || !escena.seVe(k)) return;
      gl.uniform4f(programa.u('u_nivel'), ...sitio.d, sitio.s);
      gl.uniform4f(programa.u('u_encaje'), ...sitio.q);
      gl.uniform2f(programa.u('u_despiece'), escena.despieceDe(k), nivel.turnos);
      for (const { vao, desde, cuantos, corta } of tramos) {
        const plano = corta === null ? null : escena.plano(k, corta);
        gl.uniform1f(programa.u('u_conCorte'), plano === null ? 0 : 1);
        if (plano !== null) gl.uniform4f(programa.u('u_corte'), ...plano);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, desde, cuantos);
      }
    });
  }

  private fijarUnico(): void {
    const { gl, unico } = this;
    const v = (i: number): number => unico[i] ?? 0;
    gl.vertexAttrib3f(2, v(0), v(1), v(2));
    gl.vertexAttrib3f(3, v(3), v(4), v(5));
    gl.vertexAttrib4f(4, v(6), v(7), v(8), v(9));
    gl.vertexAttrib4f(5, v(10), v(11), v(12), v(13));
    gl.vertexAttrib4f(6, v(14), v(15), v(16), v(17));
    gl.vertexAttrib4f(7, v(18), v(19), v(20), v(21));
    gl.vertexAttrib3f(8, v(22), v(23), v(24));
  }

  private lanzarMalla(malla: MallaArmada | undefined, copias: number): void {
    if (malla === undefined) return;
    this.gl.bindVertexArray(malla.vao);
    this.lanzar(malla.cuantos, copias);
  }

  private lanzar(indices: number, copias: number): void {
    this.gl.drawElementsInstanced(this.gl.TRIANGLES, indices, this.gl.UNSIGNED_SHORT, 0, copias);
    this.cuentas.triangulos += (indices / 3) * copias;
  }

  private poner(unidad: number, textura: WebGLTexture): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + unidad);
    this.gl.bindTexture(this.gl.TEXTURE_2D, textura);
  }

  private usar(nombre: string): Programa {
    const programa = this.programas[nombre];
    if (programa === undefined) throw new Error(`No hay ningún programa «${nombre}»`);
    this.gl.useProgram(programa.programa);
    return programa;
  }

  private subirCambios(escena: Escena): void {
    const { gl } = this;
    const piezas = escena.cambiosDePiezas(this.ultima !== escena);
    this.ultima = escena;
    if (piezas !== null) {
      this.poner(0, this.texturaDePiezas);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PIEZAS, 2, gl.RGBA, gl.FLOAT, piezas);
    }
    for (const nivel of escena.vivos) nivel.subir();
  }

  private resolver({ nitido, resuelto, ancho, alto }: Lienzos): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, nitido);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resuelto);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.blitFramebuffer(
      0,
      0,
      ancho,
      alto,
      0,
      0,
      ancho,
      alto,
      gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT,
      gl.NEAREST,
    );
    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1]);
    gl.blitFramebuffer(0, 0, ancho, alto, 0, 0, ancho, alto, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
}

let motorDeLaPagina: Motor | null | undefined;

/** El motor de la página, siempre el mismo. `null` si el navegador no puede con él: se queda la estampa. */
export function abrirMotor(): Motor | null {
  if (motorDeLaPagina !== undefined) return motorDeLaPagina;
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  const gl = lienzo.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
  });
  motorDeLaPagina = gl?.getExtension('EXT_color_buffer_float') ? new Motor(gl, lienzo) : null;
  return motorDeLaPagina;
}
