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
import { niveles as nivelesDe } from '#dominio/montaje/montaje.ts';
import type { Corta, Corte, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { alCambiarDeTema, crearAmbiente } from './ambiente.ts';
import type { Ambiente } from './ambiente.ts';
import { crearHuella, crearLienzos, crearMapaDeSombra, crearPrograma, crearTextura } from './gpu.ts';
import type { Gl, Lienzos, Mapa, Programa } from './gpu.ts';
import { Letras } from './letras.ts';
import { crearMallas } from './mallas.ts';
import { armar, NivelVivo, POR_SOLIDO, subirMalla } from './nivel.ts';
import type { MallaEnGpu, Taller, Vivo } from './nivel.ts';
import * as sombreadores from './sombreadores.ts';

const LADO_DE_SOMBRA = 2048;
const MUESTRAS = 64;
const CERCA = 0.02;
const LEJOS = 60;
const PIEZAS = 256;
/** A partir de cuántas copias se deja de dibujar cada una y se pinta la superficie que forman. */
const MUCHAS = 256;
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
  readonly solido: string;
  readonly copia: number;
  readonly nivel: number;
}

export interface OpcionesDeEscena {
  /** Cuánto sobresale el lienzo por cada lado, en veces la ilustración. */
  readonly margen?: number;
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
} as const;

const DE_POSE = crearResorte(0.9);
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
  };
  private readonly porNivel: { despiece: Movil; corte: Movil; gradosDeCorte: Movil; pose: Movil[] }[] = [];
  readonly piezas = new Map<string, number>();
  private readonly datosDePiezas = new Float32Array(PIEZAS * 2 * 4);
  private readonly quienes: { vivo: Vivo; nivel: NivelVivo }[] = [];
  private destacadas: ReadonlySet<string> = new Set();
  private readonly taller: Taller;
  readonly margen: number;
  private desde: V3 | null = null;
  private camara: Mirada | null = null;
  situacion: Situacion;

  constructor(motor: Motor, figura: HTMLElement, montaje: Montaje, { margen = 0.3 }: OpcionesDeEscena) {
    this.motor = motor;
    this.figura = figura;
    this.margen = margen;
    this.taller = {
      gl: motor.gl,
      mallas: motor.mallas,
      siguiente: 0,
      piezaDe: (nombre) => this.numeroDePieza(nombre),
      numerar: (vivo, nivel) => {
        this.quienes[vivo.quien] = { vivo, nivel };
      },
    };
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
    this.destacadas = new Set(piezas);
    this.motor.pedir();
  }

  /** La aparta el lector con la mano, en unidades del montaje. */
  apartar(pieza: string, [x, y, z]: V3): void {
    this.datosDePiezas.set([x, y, z, 0], (PIEZAS + this.numeroDePieza(pieza)) * 4);
    this.motor.pedir();
  }

  /** Qué hay en un punto de la ventana. */
  piezaEn(x: number, y: number): Hallazgo | null {
    const huella = this.motor.pisar(this, x, y);
    if (huella === null) return null;
    const quien = this.quienes[huella.quien];
    if (quien === undefined) return null;
    const { pieza, id } = quien.vivo.solido;
    return {
      pieza: pieza ?? null,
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
        if (vivo.solido.pieza !== pieza || vivo.sobra) continue;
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
  get vivos(): readonly NivelVivo[] {
    return this.niveles;
  }
  valor(cual: Mando): number {
    return this.movilDe(cual).valor;
  }
  despieceDe(k: number): number {
    return this.porNivel[k]?.despiece.valor ?? 0;
  }

  avanzar(dt: number): boolean {
    let vivo = false;
    const mover = (movil: Movil, resorte: (typeof RESORTES)[Mando]): void => {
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
    for (const cual of ['levanta', 'materia', 'hondura', 'gira', 'sube', 'foco'] as const)
      mover(this.mandos[cual], RESORTES[cual]);
    for (const nivel of this.porNivel) {
      for (const movil of nivel.pose) mover(movil, DE_POSE);
      mover(nivel.despiece, RESORTES.despiece);
      mover(nivel.corte, RESORTES.corte);
      mover(nivel.gradosDeCorte, RESORTES.gradosDeCorte);
    }
    for (const nivel of this.niveles) if (nivel.avanzar(dt)) vivo = true;
    for (const [pieza, i] of this.piezas) {
      const meta = this.destacadas.has(pieza) ? 1 : 0;
      const ahora = this.datosDePiezas[i * 4] ?? 0;
      if (ahora === meta) continue;
      const paso = this.motor.sinMovimiento ? 1 : dt * 7;
      this.datosDePiezas[i * 4] = limitar(ahora + Math.sign(meta - ahora) * paso);
      vivo = true;
    }
    this.situacion = this.situar();
    return vivo;
  }

  get tablaDePiezas(): Float32Array {
    return this.datosDePiezas;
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
    const lejos = corte.recorrido * (1 - 2 * quita) + punto(n, corte.pasaPor);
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

  /** Hasta qué distancia del ojo llega el montaje de fuera: detrás de eso está la página. */
  fondoDeTodo(): number {
    const nivel = this.niveles[0];
    if (nivel === undefined) return 1.2;
    let fondo = 1;
    for (const vivo of nivel.vivos.values()) {
      if (nivel.vivos.size > 400 && vivo.solido.copias === undefined && vivo.quien % 5 !== 0) continue;
      for (const p of nivel.esquinas(vivo, this.despieceDe(0)))
        fondo = Math.max(fondo, this.enLienzo(0, p).fondo);
    }
    return fondo;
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

  private numeroDePieza(nombre: string | undefined): number {
    if (nombre === undefined) return 0;
    const ya = this.piezas.get(nombre);
    if (ya !== undefined) return ya;
    const numero = this.piezas.size + 1;
    if (numero >= PIEZAS) throw new Error('Demasiadas piezas distintas en una sola ilustración');
    this.piezas.set(nombre, numero);
    return numero;
  }

  private conMano(p: V3, pieza: number): V3 {
    const i = (PIEZAS + pieza) * 4;
    const t = this.datosDePiezas;
    return suma(p, [t[i] ?? 0, t[i + 1] ?? 0, t[i + 2] ?? 0]);
  }

  private recorrer(pieza: string, hacer: (p: { x: number; y: number }) => void): void {
    this.niveles.forEach((nivel, k) => {
      if (Math.abs(this.mandos.hondura.valor - k) > 1.2) return;
      for (const vivo of nivel.vivos.values()) {
        if (vivo.solido.pieza !== pieza || vivo.sobra) continue;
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
        this.numeroDePieza(dentro.pieza),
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
      { ancho: Math.max(1, this.figura.clientWidth), alto: Math.max(1, this.figura.clientHeight) },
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
  private readonly contenido: WebGLVertexArrayObject;
  private readonly contenidoLejos: WebGLVertexArrayObject;
  private readonly letras: Letras;
  private readonly unico = new Float32Array(POR_SOLIDO);
  private readonly reajuste: ResizeObserver;
  private readonly cercania: IntersectionObserver;
  private lienzos: Lienzos | null = null;
  private ambiente: Ambiente;
  private escena: Escena | null = null;
  private muestra = 0;
  private pendiente = 0;
  private antes = 0;
  private visible = true;
  private calidad = 2;
  private tiempos: number[] = [];
  private vp = new Float32Array(16);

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
      pagina: crearPrograma(gl, sombreadores.PAGINA_VERTICES, sombreadores.PAGINA),
      letra: crearPrograma(gl, sombreadores.LETRA_VERTICES, sombreadores.LETRA),
      rincones: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.RINCONES),
      reunir: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.REUNIR),
      revelar: crearPrograma(gl, sombreadores.PANTALLA, sombreadores.REVELAR),
    };
    this.sol = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
    this.domo = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
    this.huella = crearHuella(gl);
    this.texturaDePiezas = crearTextura(gl);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, PIEZAS, 2);
    const vaoDe = (nombre: string): WebGLVertexArrayObject => {
      const malla = this.mallas.get(nombre);
      if (malla === undefined) throw new Error(`Falta la malla «${nombre}»`);
      return armar(gl, malla, null);
    };
    this.losa = vaoDe('caja');
    this.contenido = vaoDe('cilindro');
    this.contenidoLejos = vaoDe('cilindroLejos');
    this.letras = new Letras(gl);
    this.reajuste = new ResizeObserver(() => this.pedir());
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
    this.pedir();
  }

  /** Cómo cae la ilustración dentro del lienzo, que es más grande que ella. */
  encuadre(escena: Escena): Encuadre {
    const { figura, situacion } = escena;
    const [ancho, alto] = [this.lienzo.offsetWidth || 1, this.lienzo.offsetHeight || 1];
    const [w, h] = [figura.clientWidth || 1, figura.clientHeight || 1];
    return {
      ancho,
      alto,
      semi: [(situacion.semi[0] * ancho) / w, (situacion.semi[1] * alto) / h],
      desvio: [
        ((w / 2 - this.lienzo.offsetLeft) / ancho) * 2 - 1,
        1 - ((h / 2 - this.lienzo.offsetTop) / alto) * 2,
      ],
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
    // Un campo de visión tan estrecho como el píxel que se pisa.
    const p = perspectiva([semi[0] / ancho, semi[1] / alto], CERCA, LEJOS, [-nx * ancho, -ny * alto]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.huella);
    gl.viewport(0, 0, 1, 1);
    gl.clearBufferuiv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.dibujarNiveles(escena, 'identidad', producto(p, vista(escena.situacion.ejes)));
    const leido = new Uint32Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, leido);
    const [quien = 0, copia = 0] = leido;
    return quien === 0 ? null : { quien: quien - 1, copia };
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
    this.dibujar(escena, !seMueve);
    if (seMueve || primera) escena.alPintar?.();
    if (seMueve) this.medir(intervalo * 1000);
    if (seMueve || this.muestra < MUESTRAS) this.agendar();
    else this.antes = 0;
  };

  /** Si el equipo no llega, baja la nitidez y no el ritmo. */
  private medir(milisegundos: number): void {
    this.cuentas.intervalo = milisegundos;
    this.tiempos.push(milisegundos);
    if (this.tiempos.length < 20) return;
    const media = this.tiempos.reduce((a, b) => a + b, 0) / this.tiempos.length;
    this.tiempos = [];
    const actual = Math.min(devicePixelRatio, this.calidad);
    if (media > 20.5 && actual > 0.75) this.calidad = Math.max(0.75, actual * 0.8);
  }

  private situarLienzo({ figura, margen }: Escena): void {
    const { left, right, width, height } = figura.getBoundingClientRect();
    const tope = document.documentElement.clientWidth;
    const izquierda = Math.min(width * margen, Math.max(0, left));
    const derecha = Math.min(width * margen, Math.max(0, tope - right));
    const vertical = height * margen;
    Object.assign(this.lienzo.style, {
      position: 'absolute',
      left: `${-izquierda}px`,
      top: `${-vertical}px`,
      width: `${width + izquierda + derecha}px`,
      height: `${height + vertical * 2}px`,
      maxWidth: 'none',
      pointerEvents: 'none',
    });
  }

  private preparar(escena: Escena): Lienzos | null {
    this.situarLienzo(escena);
    const densidad = Math.min(devicePixelRatio || 1, this.calidad);
    const ancho = Math.round(this.lienzo.offsetWidth * densidad);
    const alto = Math.round(this.lienzo.offsetHeight * densidad);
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
    const lienzos = this.preparar(escena);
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
      gl.uniform3fv(u('u_solLuz'), ambiente.solLuz);
      gl.uniform3fv(u('u_cielo'), ambiente.cielo);
      gl.uniform3fv(u('u_rebote'), ambiente.rebote);
      gl.uniformMatrix3fv(u('u_vista'), false, matrizDeVista);
      gl.uniform3fv(u('u_papel'), ambiente.papel);
      gl.uniform3fv(u('u_tinta'), ambiente.tinta);
      gl.uniform3fv(u('u_acento'), ambiente.acento);
      gl.uniform1f(u('u_materia'), materia);
      gl.uniform1f(u('u_foco'), escena.valor('foco'));
      gl.uniform3fv(u('u_centro'), centro);
      gl.uniform3fv(u('u_haciaLuz'), haciaLaLuz);
      gl.uniform4f(u('u_desde'), ...escena.origenDeLaMateria);
    };
    this.dibujarNiveles(escena, 'solido', this.vp, (programa) => {
      const { u } = programa;
      comun(programa);
      gl.uniform4fv(u('u_mat'), ambiente.materiales);
      gl.uniform3fv(u('u_dato'), ambiente.dato);
      gl.uniform3fv(u('u_seccion'), ambiente.seccion);
      gl.uniform1f(u('u_pixel'), (2 * semi[1]) / lienzos.alto);
      gl.uniform2f(u('u_niebla'), niebla[0], niebla[1]);
      gl.uniform1f(u('u_densidad'), densidad);
      gl.uniform1i(u('u_oscuro'), ambiente.oscuro ? 1 : 0);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    this.dibujarLetras(escena, comun);
    const fuerza = alza * ambiente.fuerzaDeSombra * (1 - suave(0.25, 0.85, escena.valor('hondura')));
    if (fuerza > 0.002) {
      const pagina = this.usar('pagina');
      comun(pagina);
      gl.uniform1f(pagina.u('u_fondo'), escena.fondoDeTodo() + 0.015 + 0.1 * alza);
      gl.uniform1f(pagina.u('u_fuerza'), limitar(fuerza));
      gl.uniform3fv(pagina.u('u_colorSombra'), ambiente.sombra);
      gl.bindVertexArray(null);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    this.resolver(lienzos);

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
      gl.uniform1f(rincones.u('u_radio'), 0.035);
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
    gl.uniform2f(reunir.u('u_borde'), 0.03, 0.04);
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
    this.muestra = enReposo ? n + 1 : 0;
    this.cuentas.imagenes += 1;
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
    modo: 'solido' | 'sombra' | 'identidad',
    vp: Float32Array,
    preparar: (programa: Programa) => void = () => undefined,
    haciaLaLuz: V3 | null = null,
  ): void {
    const { gl } = this;
    for (const corta of [null, ...CORTES]) {
      const suyos = escena.vivos.map((nivel) => ({
        grupos: [...nivel.grupos.values()].filter((grupo) => grupo.corta === corta && grupo.cuantos > 0),
        propios: nivel.propios.filter((vivo) => (vivo.solido.corta ?? null) === corta),
      }));
      if (suyos.every(({ grupos, propios }) => grupos.length + propios.length === 0)) continue;
      const programa = this.usar(corta === null ? modo : `${modo}Corte`);
      const { u: en } = programa;
      gl.uniformMatrix4fv(en('u_vp'), false, vp);
      gl.uniform4f(en('u_rayo'), ...(haciaLaLuz ?? [0, 0, 0]), haciaLaLuz === null ? 0 : 1);
      preparar(programa);
      this.poner(0, this.texturaDePiezas);
      gl.uniform1i(en('u_piezas'), 0);
      gl.uniform1i(en('u_luces'), 1);
      escena.vivos.forEach((nivel, k) => {
        const sitio = escena.situacion.niveles[k];
        const { grupos, propios } = suyos[k] ?? { grupos: [], propios: [] };
        if (sitio === undefined || grupos.length + propios.length === 0 || !escena.seVe(k)) return;
        const plano = corta === null ? null : escena.plano(k, corta);
        if (plano === null) gl.enable(gl.CULL_FACE);
        else gl.disable(gl.CULL_FACE);
        if (corta !== null) gl.uniform4f(en('u_corte'), ...(plano ?? ([0, 0, 0, -1] as const)));
        gl.uniform4f(en('u_nivel'), ...sitio.d, sitio.s);
        gl.uniform4f(en('u_encaje'), ...sitio.q);
        gl.uniform2f(en('u_despiece'), escena.despieceDe(k), nivel.turnos);
        gl.uniform1i(en('u_repite'), 0);
        for (const grupo of grupos) {
          gl.uniform1i(en('u_forma'), FORMAS[grupo.forma]);
          gl.bindVertexArray(grupo.vao);
          this.lanzar(this.mallas.get(grupo.forma)?.cuantos ?? 0, grupo.cuantos);
          if (grupo.forma === 'vaso') {
            // Lo que contiene cada vaso suelto se pinta uno a uno: son pocos.
            for (const vivo of grupo.miembros) {
              nivel.escribir(vivo, this.unico, 0);
              this.fijarUnico();
              gl.uniform1i(en('u_forma'), CONTENIDO);
              gl.bindVertexArray(this.contenido);
              this.lanzar(this.mallas.get('cilindro')?.cuantos ?? 0, 1);
            }
          }
        }
        for (const vivo of propios) this.dibujarPropio(programa, escena, nivel, k, vivo);
      });
    }
    gl.enable(gl.CULL_FACE);
    gl.bindVertexArray(null);
  }

  private dibujarPropio(programa: Programa, escena: Escena, nivel: NivelVivo, k: number, vivo: Vivo): void {
    const { gl } = this;
    const { u } = programa;
    const { solido, propio } = vivo;
    if (propio === null) return;
    nivel.escribir(vivo, this.unico, 0);
    this.fijarUnico();
    gl.uniform1i(u('u_forma'), FORMAS[solido.forma]);
    const { copias } = solido;
    if (copias === undefined) {
      gl.uniform1i(u('u_repite'), 0);
      gl.bindVertexArray(propio.vao);
      this.lanzar(propio.cuantos, solido.forma === 'nube' ? solido.puntos.length / 4 : 1);
      return;
    }
    const { cuantas, paso, menos = [-1, -1, -1] } = copias;
    const { ventana, cerca, losa } = this.ventana(escena, k, vivo);
    if (propio.luces !== null) this.poner(1, propio.luces);
    gl.uniform1i(u('u_repite'), 1);
    gl.uniform1i(u('u_conLuces'), propio.luces === null ? 0 : 1);
    gl.uniform3f(u('u_paso'), ...paso);
    gl.uniform3i(u('u_cuantas'), ...cuantas);
    gl.uniform3i(u('u_menos'), ...menos);
    gl.uniform4i(u('u_ventana'), ...ventana);
    const dibujadas = ventana[2] * ventana[3] * cuantas[1];
    if (dibujadas > 0) {
      const fina = cerca || propio.vaoLejos === null;
      gl.bindVertexArray(fina ? propio.vao : propio.vaoLejos);
      this.lanzar(fina ? propio.cuantos : propio.cuantosLejos, dibujadas);
      if (solido.forma === 'vaso') {
        gl.uniform1i(u('u_forma'), CONTENIDO);
        gl.bindVertexArray(cerca ? this.contenido : this.contenidoLejos);
        this.lanzar(this.mallas.get(cerca ? 'cilindro' : 'cilindroLejos')?.cuantos ?? 0, dibujadas);
      }
    }
    gl.uniform1i(u('u_repite'), 0);
    if (losa) this.dibujarLosa(programa, vivo, solido);
    gl.uniform1i(u('u_conLuces'), 0);
  }

  /** De lejos, muchas copias iguales son una superficie con su dibujo encima. */
  private dibujarLosa({ u }: Programa, vivo: Vivo, solido: Solido): void {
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
    unico[5] = fondo / 2;
    unico[10] = 0;
    unico[14] = 0;
    this.fijarUnico();
    gl.uniform1i(u('u_forma'), LOSA);
    gl.uniform4f(u('u_losa'), -ancho / 2, -fondo / 2, semiX, solido.forma === 'caja' ? semiZ : -semiZ);
    gl.bindVertexArray(this.losa);
    this.lanzar(this.mallas.get('caja')?.cuantos ?? 0, 1);
  }

  /** Qué trozo de una retícula enorme merece dibujarse con volumen. */
  private ventana(
    escena: Escena,
    k: number,
    { solido, ahora }: Vivo,
  ): { ventana: readonly [number, number, number, number]; cerca: boolean; losa: boolean } {
    const { copias } = solido;
    if (copias === undefined) return { ventana: [0, 0, 0, 0], cerca: true, losa: false };
    const [columnas, pisos, filas] = copias.cuantas;
    const { d, s, q } = escena.situacion.niveles[k] ?? SIN_SITIO;
    const [pasoX, , pasoZ] = copias.paso;
    const menor = Math.min(columnas > 1 ? pasoX : Infinity, filas > 1 ? pasoZ : Infinity);
    const { semi, alto } = this.encuadre(escena);
    const pixeles = (s * menor * alto) / (2 * semi[1]);
    if (columnas * filas * pisos <= MUCHAS)
      return { ventana: [0, 0, columnas, filas], cerca: pixeles > 14, losa: false };
    // Una superficie solo puede hacer las veces de un piso de copias que se vean desde arriba.
    const conLosa = pisos === 1 && ['caja', 'cilindro', 'vaso'].includes(solido.forma);
    if (!conLosa) return { ventana: [0, 0, columnas, filas], cerca: pixeles > 14, losa: false };
    if (pixeles < 5) return { ventana: [0, 0, 0, 0], cerca: false, losa: conLosa };
    const centro = girar(por(resta(escena.situacion.ejes.adelante, d), 1 / s), alReves(q));
    const abre = limitar((pixeles - 5) / 6);
    const radioX = Math.min(72, (1.7 / s / pasoX) * abre + 4);
    const radioZ = Math.min(92, (2.3 / s / pasoZ) * abre + 4);
    const [cx, cz] = [(centro[0] - (ahora[0] ?? 0)) / pasoX, (centro[2] - (ahora[2] ?? 0)) / pasoZ];
    const x0 = Math.floor(limitar(cx - radioX, 0, columnas));
    const x1 = Math.ceil(limitar(cx + radioX, 0, columnas));
    // Se alarga hacia el fondo, que es lo que se ve por encima de la primera fila.
    const z0 = Math.floor(limitar(cz - radioZ * 1.25, 0, filas));
    const z1 = Math.ceil(limitar(cz + radioZ * 0.6, 0, filas));
    return { ventana: [x0, z0, x1 - x0, z1 - z0], cerca: pixeles > 26, losa: conLosa };
  }

  private dibujarLetras(escena: Escena, comun: (programa: Programa) => void): void {
    const { gl } = this;
    if (
      !escena.vivos.some((nivel) =>
        [...nivel.vivos.values()].some(
          ({ solido, propio }) => solido.impresos !== undefined || (propio?.letreros.length ?? 0) > 0,
        ),
      )
    )
      return;
    const programa = this.usar('letra');
    comun(programa);
    this.poner(8, this.letras.textura);
    this.poner(0, this.texturaDePiezas);
    gl.uniform1i(programa.u('u_atlas'), 8);
    gl.uniform1i(programa.u('u_piezas'), 0);
    escena.vivos.forEach((nivel, k) => {
      const sitio = escena.situacion.niveles[k];
      if (sitio === undefined || !escena.seVe(k)) return;
      gl.uniform4f(programa.u('u_nivel'), ...sitio.d, sitio.s);
      gl.uniform4f(programa.u('u_encaje'), ...sitio.q);
      gl.uniform2f(programa.u('u_despiece'), escena.despieceDe(k), nivel.turnos);
      for (const { vao, desde, cuantos, corta } of this.letras.de(nivel)) {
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
    gl.vertexAttrib1f(8, v(22));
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
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texturaDePiezas);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, PIEZAS, 2, gl.RGBA, gl.FLOAT, escena.tablaDePiezas);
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
