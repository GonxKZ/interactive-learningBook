/**
 * El motor: un solo lienzo por página, del que sale todo lo que se levanta del papel.
 *
 * 1. El ojo está siempre en el origen y la distancia a lo que se mira vale 1. Un ordenador y un electrón pasan por los
 *    mismos números, así que se puede bajar siete órdenes de magnitud sin que nada tiemble.
 * 2. En movimiento se dibuja una imagen en pocos milisegundos. En cuanto todo se queda quieto se suman 64, con la luz
 *    un poco cambiada en cada una, y salen las sombras de verdad. Después no se dibuja nada más.
 * 3. El lienzo cuelga de la ilustración, no de la ventana: al deslizar la página no se separa del texto ni un píxel.
 */
import {
  alReves,
  girar,
  limitar,
  luz as vistaDeLuz,
  perspectiva,
  por,
  producto,
  punto,
  repartida,
  suave,
  suma,
  unidad,
  vista,
} from '#dominio/montaje/algebra.ts';
import { CLARIDAD, enElMontaje, LUZ } from '#dominio/montaje/camara.ts';
import type { Corta, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { alCambiarDeTema, crearAmbiente } from './ambiente.ts';
import type { Ambiente } from './ambiente.ts';
import { CERCA, Escena, MUESTRAS, PIEZAS, SIN_SITIO } from './escena.ts';
import type { Encuadre, OpcionesDeEscena, Pintor, Sitio } from './escena.ts';
import { crearLienzos, pintaElProcesador } from './gpu.ts';
import type { Gl, Lienzos, Mapa, Programa } from './gpu.ts';
import { SITIO_DEL_ATLAS } from './letras.ts';
import type { Tramo } from './letras.ts';
import { POR_SOLIDO } from './nivel.ts';
import type { Grupo, MallaArmada, MallaEnGpu, NivelVivo, Vivo } from './nivel.ts';
import { Programas } from './programas.ts';
import type { Aparte } from './programas.ts';
import { CAPAS, FILAS_DE_MARGEN } from './sombreadores.ts';
import { SITIO_DE_LAS_TINTAS } from './tintas.ts';
import { LADO_DE_HUELLA, LADO_DE_LEJOS, LADO_DE_SOMBRA, prepararUtiles } from './utiles.ts';
import type { Utiles } from './utiles.ts';
import { alrededor, alrededorDe, loQueAsoma, planosDe } from './ventanas.ts';
import type { Caja, Plano, Reticula, Trozo, Ventana } from './ventanas.ts';

export type { Agarre, Escena, Hallazgo, Mandos, OpcionesDeEscena, Orden } from './escena.ts';

/**
 * Hasta dónde se mira si algo da sombra. La distancia a lo que se mira mide uno. El mapa del sol llega poco más allá; el
 * de lejos, donde ya no se distinguen las copias, y solo hace falta si hay una retícula que siga hasta allí.
 */
const SOL = { radio: 1.15, fondo: 5 } as const;
const SOL_DE_LEJOS = { delante: 4.4, radio: 4.6, fondo: 16 } as const;
const POCAS_MUESTRAS = 8;
/** Milisegundos que se pasa como mucho sumando muestras. Con una tarjeta normal, las 64 caben de sobra. */
const LO_QUE_SE_AFINA = 2500;
/** Píxeles del lienzo por píxel de la página con los que se empieza a mover algo. */
const NITIDEZ = 2;
/**
 * Milisegundos que se dedican de una vez a preparar lo que falta. Un trozo puede empezar justo antes de que se acaben, y
 * entre los dos no deben pasar de ocho: quien toca otra cosa mientras tanto no lo nota.
 */
const UN_RATO = 4;
/** Milisegundos en los que una tarjeta rápida acaba una imagen, contando lo que se tarda en saberlo. */
const RAPIDA = 40;
const LEJOS = 60;
/** Cuántos datos encendidos alumbran lo que tienen al lado. */
const FOCOS = 16;
/** Píxeles como mucho en el lienzo: en movimiento y en reposo. */
const TOPE = { moviendo: 4.2e6, quieto: 8.3e6 } as const;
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
/**
 * En las que no caben enteras, píxeles entre una copia y la siguiente hasta los que tienen cuerpo, y hasta los que dan
 * sombra cada una por su cuenta. Más lejos se ve lo mismo con la superficie.
 */
const LEJANAS = { cuerpo: 14, sombra: 32 } as const;
/** Los programas que no usan todas las láminas. */
const TODOS = ['corte', 'fondo'] as const;
const CORTES: readonly Corta[] = ['tapa', 'vuelve', 'siempre'];
const FORMAS = { caja: 0, cilindro: 1, esfera: 2, vaso: 3, hilo: 4, hoja: 5, nube: 6 } as const;
const LOSA = 7;
const CONTENIDO = 8;

/** Un plano visto desde el ojo, en las unidades de un nivel. */
const enElNivel = ([a, b, c, d]: Plano, sitio: Sitio): Plano => {
  const n = por(girar([a, b, c], alReves(sitio.q)), sitio.s);
  return [...n, d + punto([a, b, c], sitio.d)];
};
/** Si de lejos se pinta como una superficie, que al acercarse se desvanece. */
const tieneSuperficie = ({ solido: { copias } }: Vivo): boolean =>
  copias !== undefined && copias.cuantas[0] * copias.cuantas[1] * copias.cuantas[2] > MUCHAS;
/**
 * Si es una retícula tan grande que solo tienen cuerpo las copias que rodean a lo que se mira. Donde acaba el mapa del
 * sol, todavía se ve entre ellas.
 */
const esInmensa = ({ solido: { copias } }: Vivo): boolean =>
  copias?.cuantas[1] === 1 && copias.cuantas[0] * copias.cuantas[2] > CON_CUERPO;
/** Un plano que no quita nada, para los programas que cortan cuando no hay corte. */
const SIN_CORTE: Plano = [0, 0, 0, -1];
/** El corte se dice mirando hacia lo que se quita. */
const loQueQueda = ([a, b, c, d]: Plano): Plano => [-a, -b, -c, -d];

/** El óvalo dentro del que las copias tienen cuerpo; fuera, son una superficie. En copias. */
interface Borde {
  readonly centro: readonly [columna: number, fila: number];
  readonly radio: readonly [columnas: number, filas: number];
  /** Cuánto deja ver la superficie lo que tiene debajo, de 0 a 1. */
  readonly abre: number;
}
const NADA: Ventana = [0, 0, 0, 0];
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
  /** Si es de la parte de una superficie que se desvanece, qué se pinta de ella. */
  readonly mezcla: 'mezclada' | 'fondo' | null;
  /** Las retículas que ya se han repartido en la pasada anterior: a cada una la miran las dos. */
  readonly repartidas: Map<Vivo, Reparto>;
}

/** Cómo se dibuja una retícula: qué trozos con cada malla, de la más fina a la más basta, y dónde manda la superficie. */
interface Reparto {
  readonly ventana: Ventana;
  readonly trozos: readonly (readonly Trozo[])[];
  readonly borde: Borde | null;
  readonly separadas: number;
}

type Modo = 'solido' | 'sombra' | 'identidad' | 'papel';
/** Píxeles de grueso a partir de los que un polígono de tantos lados deja de parecer un círculo. */
const SEIS_LADOS = 9;
const NUEVE_LADOS = 22;
const CATORCE_LADOS = 60;
const altoDe = (solido: Solido): number => ('mide' in solido ? solido.mide[1] : Infinity);
function gruesoDe(solido: Solido): number {
  if (solido.forma === 'hilo') return solido.radio * 6;
  if (solido.forma === 'nube') return solido.diametro;
  return solido.forma === 'hoja' ? 0 : Math.max(solido.mide[0], solido.mide[2]);
}

export class Motor implements Pintor {
  readonly gl: Gl;
  readonly lienzo: HTMLCanvasElement;
  private readonly calma = matchMedia('(prefers-reduced-motion: reduce)');
  /**
   * Para medir: imágenes hechas, milisegundos de la última y triángulos que llevaba; y en cuántos trozos se ha preparado
   * todo, con los milisegundos del más largo.
   */
  readonly cuentas = { imagenes: 0, intervalo: 0, triangulos: 0, trozos: 0, trozoMasLargo: 0 };
  private readonly programas: Programas;
  /** Imágenes encargadas a la tarjeta que no ha acabado, y cuándo se le encargaron. */
  private readonly enCurso: { readonly valla: WebGLSync; readonly desde: number }[] = [];
  /** Milisegundos que tardó la última en salir. Hasta saberlo se la trata como a una lenta. */
  private tarda = Infinity;
  /** Se apaga al cerrar el motor, y con él todo lo que estaba escuchando. */
  private readonly vida = new AbortController();
  /** Mientras se pinta el mapa de lejos, cada retícula grande es una losa maciza. */
  private enBulto = false;
  private utiles: Utiles | null = null;
  private readonly preparandoUtiles: Generator<undefined, Utiles>;
  /** Lo que falta para la primera imagen de la escena. Si se suelta antes, aquí se queda. */
  private preparando: Generator<undefined, void> | null = null;
  /** Por aquí se pide otro rato, que llega cuando la página ha atendido lo que tuviera pendiente. */
  private readonly otroRato = new MessageChannel();
  private readonly unico = new Float32Array(POR_SOLIDO);
  private readonly reajuste: ResizeObserver;
  /** La última escena a la que se le ha tomado la medida, y el estilo con el que ha quedado el lienzo. */
  private tomada: Escena | null = null;
  /** La última que se ha dibujado: su tabla de piezas es la que está en la tarjeta. */
  private ultima: Escena | null = null;
  private estilo = '';
  /** La posición que la ilustración llevaba escrita antes de colgarle el lienzo. */
  private posicionDeAntes = '';
  private readonly cercania: IntersectionObserver;
  private lienzos: Lienzos | null = null;
  /** Los colores de la página donde está la escena. `null` si hay que volver a mirarlos. */
  private ambiente: Ambiente | null = null;
  private escena: Escena | null = null;
  private detenida = false;
  /** Si de esta escena ha salido ya alguna imagen. */
  private pintada = false;
  private muestra = 0;
  private quietoDesde = 0;
  private pendiente = 0;
  private antes = 0;
  private visible = true;
  private calidad: number = NITIDEZ;
  private tiempos: number[] = [];
  /** Fotogramas en los que no se ha podido pintar porque la tarjeta no había acabado. */
  private retrasos = 0;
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
    this.programas = new Programas(gl);
    this.preparandoUtiles = prepararUtiles(gl);
    this.reajuste = new ResizeObserver(this.recolocar);
    this.cercania = new IntersectionObserver((avisos) => {
      // Con el equipo ocupado llegan varios juntos: que el lienzo aún no estaba en la página y que ya se ve. Vale el último.
      this.visible = avisos.at(-1)?.isIntersecting ?? true;
      if (this.visible) this.agendar();
    });
    this.cercania.observe(lienzo);
    const { signal } = this.vida;
    // La ilustración puede medir lo mismo y el lienzo tener que cambiar: llega hasta donde llega la ventana.
    addEventListener('resize', this.recolocar, { signal });
    addEventListener(
      'scroll',
      () => {
        if (this.escena?.margen === 'ventana') this.recolocar();
      },
      { signal, capture: true, passive: true },
    );
    this.otroRato.port1.onmessage = this.entreFotogramas;
    this.vigilarDensidad();
    this.calma.addEventListener('change', () => this.pedir(), { signal });
    document.addEventListener('visibilitychange', () => this.agendar(), { signal });
    alCambiarDeTema(() => {
      this.ambiente = null;
      this.pedir();
    }, signal);
    // La letra del libro puede llegar cuando ya hay algo pintado con la de respaldo.
    document.fonts.addEventListener(
      'loadingdone',
      () => {
        this.utiles?.letras.olvidar();
        this.pedir();
      },
      { signal },
    );
    lienzo.addEventListener('webglcontextlost', () => this.cerrar(undefined), { signal });
    this.agendar();
  }

  /**
   * Levanta un montaje de esta ilustración. Si había otra levantada, se retira y se avisa a su dueño. Si el montaje está
   * mal escrito, la que había se queda como estaba.
   */
  montar(figura: HTMLElement, montaje: Montaje, opciones: OpcionesDeEscena = {}): Escena {
    const escena = new Escena(this, figura, montaje, opciones);
    this.escena?.perder();
    this.escena = escena;
    this.pintada = false;
    this.detenida = false;
    this.antes = 0;
    this.ambiente = null;
    this.preparando = this.prepararEscena(escena);
    this.posicionDeAntes = figura.style.position;
    if (getComputedStyle(figura).position === 'static') figura.style.position = 'relative';
    this.situarLienzo(escena);
    figura.append(this.lienzo);
    this.reajuste.observe(figura);
    this.pedir();
    return escena;
  }

  detener(escena: Escena): void {
    if (this.escena === escena) this.detenida = true;
  }

  soltar(escena: Escena): void {
    if (this.escena !== escena) return;
    this.reajuste.unobserve(escena.figura);
    this.lienzo.remove();
    escena.figura.style.position = this.posicionDeAntes;
    this.escena = null;
    this.preparando = null;
    this.detenida = false;
    this.utiles?.letras.olvidar();
  }

  get mallas(): ReadonlyMap<string, MallaEnGpu> {
    return this.aMano.mallas;
  }

  /**
   * Este motor no puede seguir: quita su lienzo, para que se vuelva a ver la estampa, y avisa a quien lo tenía levantado.
   * `queda` es lo que dará `abrirMotor` a partir de ahora: `undefined`, otro motor; `null`, ninguno.
   */
  private cerrar(queda: null | undefined): void {
    const { escena } = this;
    this.vida.abort();
    this.reajuste.disconnect();
    this.cercania.disconnect();
    cancelAnimationFrame(this.pendiente);
    this.otroRato.port1.close();
    if (motorDeLaPagina === this) motorDeLaPagina = queda;
    escena?.perder();
  }

  pedir(): void {
    this.muestra = 0;
    this.agendar();
  }

  /** Si el lector ha pedido menos movimiento. Lo puede cambiar con el libro abierto. */
  get sinMovimiento(): boolean {
    return this.calma.matches;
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
    // Se pregunta al mover el ratón. Hasta la primera imagen no hay nada que tocar, y hacer que la tarjeta acabe de
    // compilar pararía la página.
    if (!this.pintada || !this.programas.esta('identidad')) return null;
    this.subirCambios(escena);
    const nx = px * 2 - 1 - desvio[0];
    const ny = 1 - py * 2 - desvio[1];
    // Un campo de visión tan estrecho como los pocos píxeles que rodean al que se pisa.
    const [w, h] = [ancho / LADO_DE_HUELLA, alto / LADO_DE_HUELLA];
    const p = perspectiva([semi[0] / w, semi[1] / h], CERCA, LEJOS, [-nx * w, -ny * h]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.aMano.huella);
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

  get sinCorte(): boolean {
    return this.programas.sinCorte;
  }

  pintarAhora(escena: Escena, muestras: number, en: ((fraccion: number) => void) | null): void {
    // Se ha pedido ya: lo que falte se prepara de una vez, al dibujar.
    this.preparando = null;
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
    if (this.pendiente !== 0 || this.vida.signal.aborted) return;
    const nadaQueHacer =
      this.escena === null
        ? this.utiles !== null && this.programas.estan(TODOS)
        : this.detenida || !this.visible;
    if (nadaQueHacer) return;
    this.pendiente = requestAnimationFrame(this.paso);
  }

  private readonly paso = (ahora: number): void => {
    this.pendiente = 0;
    const { escena, gl } = this;
    const seVe = document.visibilityState === 'visible' && (escena === null || this.visible);
    if (this.detenida || !seVe || gl.isContextLost()) {
      this.antes = 0;
      return;
    }
    if (this.falta(escena)) {
      this.agendar();
      return;
    }
    if (escena !== null && this.vaConRetraso(ahora)) {
      this.retrasos += 1;
      this.agendar();
      return;
    }
    if (escena === null) return;
    const intervalo = this.antes === 0 ? 1 / 60 : (ahora - this.antes) / 1000;
    this.antes = ahora;
    const seMueve = escena.avanzar(Math.min(intervalo, 0.05));
    if (seMueve) this.muestra = 0;
    if (this.enReposo) {
      // Ya no hay nada que pintar: es buen momento para compilar lo que hará falta si se corta.
      this.antes = 0;
      if (this.programas.estan(TODOS)) return;
      this.compilar(TODOS);
      this.agendar();
      return;
    }
    if (!seMueve && this.muestra > 0 && !this.programas.estan(TODOS) && escena.sePuedeCortar) {
      // En cuanto el dibujo se para, el lector puede ir a cortarlo. Lo que hará falta va antes que afinar la imagen.
      this.antes = 0;
      this.quietoDesde = ahora;
      this.compilar(TODOS);
      this.agendar();
      return;
    }
    const primera = this.muestra === 0;
    if (primera) this.quietoDesde = ahora;
    this.dibujar(escena, !seMueve);
    const valla = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (valla !== null) this.enCurso.push({ valla, desde: ahora });
    gl.flush();
    // Un equipo lento no se queda un minuto afinando: con unas pocas muestras el dibujo ya está limpio.
    if (this.muestra >= POCAS_MUESTRAS && ahora - this.quietoDesde > LO_QUE_SE_AFINA) this.muestra = MUESTRAS;
    if (seMueve || primera) escena.alPintar?.();
    if (seMueve) this.medir(intervalo * 1000);
    this.agendar();
  };

  /**
   * Adelanta durante un rato lo que falta para pintar, y dice si todavía falta algo. Mientras tanto se ve la estampa, y la
   * página no se para. Sin nada levantado prepara lo que usan todas las escenas, también lo del corte: así, la primera
   * imagen llega antes. Con una lámina ya tocada, un rato sigue a otro sin esperar al siguiente fotograma.
   */
  private falta(escena: Escena | null): boolean {
    const usa = escena === null ? TODOS : this.loQueUsa(escena);
    const compilado = this.programas.estan(usa);
    let ahora = performance.now();
    const hasta = ahora + UN_RATO;
    const contar = (): void => {
      const antes = ahora;
      ahora = performance.now();
      this.cuentas.trozos += 1;
      this.cuentas.trozoMasLargo = Math.max(this.cuentas.trozoMasLargo, ahora - antes);
    };
    if (!compilado && this.compilar(usa)) {
      contar();
      return true;
    }
    // La primera imagen, en otro fotograma: es otro trozo, y de los grandes.
    for (let hecho = !compilado; ; hecho = true) {
      if (!this.unTrozo()) return hecho;
      contar();
      if (ahora < hasta) continue;
      if (escena !== null) this.otroRato.port2.postMessage(null);
      return true;
    }
  }

  /** Otro rato antes del fotograma que ya está pedido. Si no lo hay, es que la escena se ha ido o no se ve. */
  private readonly entreFotogramas = (): void => {
    if (this.pendiente !== 0 && this.escena !== null && !this.detenida && !this.gl.isContextLost())
      this.falta(this.escena);
  };

  /** Los programas de aparte que hacen falta para esta escena. */
  private loQueUsa(escena: Escena): readonly Aparte[] {
    const conCorte = escena.vivos.some((_, k) => CORTES.some((corte) => escena.plano(k, corte) !== null));
    const conFondo = escena.vivos.some((nivel) => nivel.propios.some(tieneSuperficie));
    return TODOS.filter((cual) => (cual === 'corte' ? conCorte : conFondo));
  }

  /** Lo siguiente que haya que preparar, si queda algo. */
  private unTrozo(): boolean {
    if (this.utiles === null) this.unUtil();
    else if (this.preparando?.next().done === false) return true;
    else {
      this.preparando = null;
      return false;
    }
    return true;
  }

  private unUtil(): void {
    const { done, value } = this.preparandoUtiles.next();
    if (done === true) this.utiles = value;
  }

  /** Los útiles. Si alguno no está, la página se para hasta que esté. */
  private get aMano(): Utiles {
    while (this.utiles === null) this.unUtil();
    return this.utiles;
  }

  /** Lo que hay que hacer una vez con cada escena antes de pintarla, a trozos. Empieza cuando ya están los útiles. */
  private *prepararEscena(escena: Escena): Generator<undefined, void> {
    this.ambiente ??= crearAmbiente(escena.figura);
    yield;
    for (const nivel of escena.vivos) {
      while (nivel.armarUna()) yield;
      nivel.subir();
      yield;
    }
    const { letras } = this.aMano;
    while (letras.adelantar(escena.vivos)) yield;
    const medida = this.medidaDelLienzo(escena, true);
    if (medida === null) return;
    // Cada una de las dos medidas le cuesta al navegador un lienzo nuevo.
    const [ancho, alto] = medida;
    if (this.lienzo.width !== ancho) this.lienzo.width = ancho;
    yield;
    if (this.lienzo.height !== alto) this.lienzo.height = alto;
    yield;
    this.lienzosDe(ancho, alto);
  }

  /**
   * Un paso más con los programas. Devuelve si ha empezado uno. Si a esta tarjeta no le vale alguno, aquí no habrá motor.
   */
  private compilar(tambien: readonly Aparte[]): boolean {
    try {
      return this.programas.avanzar(tambien);
    } catch (error) {
      reportError(error);
      this.cerrar(null);
      return true;
    }
  }

  /**
   * Si la tarjeta todavía está con lo anterior. Encargarle más llenaría su cola, y el navegador para la página hasta
   * vaciarla. Una rápida puede llevar dos a la vez, porque que ha acabado se sabe con un poco de retraso.
   */
  private vaConRetraso(ahora: number): boolean {
    const { gl, enCurso } = this;
    for (let [una] = enCurso; una !== undefined; [una] = enCurso) {
      if (gl.getSyncParameter(una.valla, gl.SYNC_STATUS) !== gl.SIGNALED) break;
      this.tarda = ahora - una.desde;
      gl.deleteSync(una.valla);
      enCurso.shift();
    }
    return enCurso.length >= (this.tarda < RAPIDA ? 2 : 1);
  }

  /**
   * Si la tarjeta no llega, baja la nitidez y no el ritmo. Que la página vaya despacio no basta: un teléfono que ahorra
   * batería la deja a 30 imágenes por segundo, y con el dibujo borroso no iría más deprisa. Si después va sobrado un
   * buen rato, la vuelve a subir, y cada vez que tiene que bajarla otra vez espera el doble: un tropiezo suelto no deja
   * el dibujo borroso.
   */
  private medir(milisegundos: number): void {
    this.cuentas.intervalo = milisegundos;
    if (this.fija) return;
    this.tiempos.push(milisegundos);
    if (this.tiempos.length < 20) return;
    const media = this.tiempos.reduce((a, b) => a + b, 0) / this.tiempos.length;
    // De cada cinco imágenes, al menos una ha tenido que esperar a que la tarjeta acabara la anterior.
    const esLaTarjeta = this.retrasos * 5 >= this.tiempos.length;
    this.tiempos = [];
    this.retrasos = 0;
    const actual = Math.min(devicePixelRatio, this.calidad);
    this.seguidas = media < 18 ? this.seguidas + 1 : 0;
    if (media > 20.5 && esLaTarjeta && actual > 0.75) {
      this.calidad = Math.max(0.75, actual * 0.8);
      this.espera *= 2;
    } else if (this.seguidas >= this.espera && this.calidad < NITIDEZ) {
      this.calidad = Math.min(NITIDEZ, this.calidad * 1.25);
      this.seguidas = 0;
    }
  }

  /** Vuelve a medir dónde va el lienzo. */
  private readonly recolocar = (): void => {
    this.tomada = null;
    this.pedir();
  };

  /** La densidad cambia al llevar la ventana a otra pantalla o al ampliar la página. Solo se puede escuchar la de ahora. */
  private vigilarDensidad(): void {
    matchMedia(`(resolution: ${String(devicePixelRatio)}dppx)`).addEventListener(
      'change',
      () => {
        this.recolocar();
        this.vigilarDensidad();
      },
      { once: true, signal: this.vida.signal },
    );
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

  /** Los píxeles que lleva el lienzo. `null` si la ilustración no ocupa nada. */
  private medidaDelLienzo(escena: Escena, enReposo: boolean): readonly [ancho: number, alto: number] | null {
    this.situarLienzo(escena);
    // Quieto se trabaja a la densidad de la pantalla, por fina que sea; en movimiento, a la que aguante el equipo.
    const pantalla = Math.min(devicePixelRatio || 1, 3);
    const deseada = enReposo ? pantalla : Math.min(pantalla, this.calidad);
    const tope = Math.sqrt((enReposo ? TOPE.quieto : TOPE.moviendo) / (this.caja.ancho * this.caja.alto));
    const densidad = Math.min(deseada, tope);
    const ancho = Math.round(this.caja.ancho * densidad);
    const alto = Math.round(this.caja.alto * densidad);
    return ancho < 2 || alto < 2 ? null : [ancho, alto];
  }

  private lienzosDe(ancho: number, alto: number): Lienzos {
    // Aunque sea la misma, volver a ponerla lo borra y lo crea otra vez.
    if (this.lienzo.width !== ancho) this.lienzo.width = ancho;
    if (this.lienzo.height !== alto) this.lienzo.height = alto;
    if (this.lienzos?.ancho === ancho && this.lienzos.alto === alto) return this.lienzos;
    this.lienzos?.soltar();
    this.muestra = 0;
    this.lienzos = crearLienzos(this.gl, ancho, alto);
    return this.lienzos;
  }

  /* ---- Una imagen ---- */

  private dibujar(escena: Escena, enReposo: boolean): void {
    const medida = this.medidaDelLienzo(escena, enReposo);
    if (medida === null) return;
    const { gl } = this;
    const { sol, domo, lejano } = this.aMano;
    const lienzos = this.lienzosDe(...medida);
    const ambiente = (this.ambiente ??= crearAmbiente(escena.figura));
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
    const solVp = vistaDeLuz(solDir, centro, SOL.radio, SOL.fondo);
    const { delante, radio, fondo } = SOL_DE_LEJOS;
    const lejanoVp = vistaDeLuz(solDir, por(centro, delante), radio, fondo);
    const conLejano = escena.vivos.some((nivel, k) => escena.seVe(k) && nivel.propios.some(esInmensa));
    const domoVp = vistaDeLuz(domoDir, centro, 1.4, 6);
    this.cuentas.triangulos = 0;
    this.sombrear(escena, sol, solVp, solDir);
    if (conLejano) {
      this.enBulto = true;
      this.sombrear(escena, lejano, lejanoVp, solDir, LADO_DE_LEJOS);
      this.enBulto = false;
    }
    if (revela) this.sombrear(escena, domo, domoVp, domoDir);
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
    this.poner(2, sol.textura);
    this.poner(3, domo.textura);
    this.poner(10, lejano.textura);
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
      gl.uniform1i(u('u_lejos'), 10);
      gl.uniform1f(u('u_conLejos'), conLejano ? 1 : 0);
      gl.uniformMatrix4fv(u('u_lejosVp'), false, lejanoVp);
      gl.uniformMatrix4fv(u('u_solVp'), false, solVp);
      gl.uniformMatrix4fv(u('u_domoVp'), false, domoVp);
      gl.uniform3fv(u('u_solDir'), solDir);
      gl.uniform3fv(u('u_domoDir'), domoDir);
      gl.uniform3fv(u('u_alto'), claridad);
      gl.uniform1f(u('u_sesgo'), (2 * SOL.radio * 1.5) / LADO_DE_SOMBRA);
      gl.uniform1f(u('u_sesgoLejos'), (2 * radio * 1.5) / LADO_DE_LEJOS);
      gl.uniform1f(u('u_sesgoDomo'), (2.8 * 1.8) / LADO_DE_SOMBRA);
      gl.uniform1f(u('u_revela'), revela ? 1 : 0);
      gl.uniform3fv(u('u_solLuz'), por(ambiente.solLuz, claridadDeFuera));
      gl.uniform3fv(u('u_cielo'), por(ambiente.cielo, claridadDeFuera));
      gl.uniform3fv(u('u_rebote'), por(ambiente.rebote, claridadDeFuera));
      gl.uniformMatrix3fv(u('u_vista'), false, matrizDeVista);
      gl.uniform3fv(u('u_papel'), ambiente.papel);
      gl.uniform3fv(u('u_tinta'), ambiente.tinta);
      gl.uniform3fv(u('u_acento'), ambiente.acento);
      gl.uniform3fv(u('u_sobre'), ambiente.sobre);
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
    this.poner(5, lienzos.suma);
    // La letra va encima de lo ya sumado, sin temblar: así se ve de qué color ha quedado la cara y se elige la tinta.
    const fija = revela ? producto(perspectiva(semi, CERCA, LEJOS, desvio), vista(ejes)) : this.vp;
    const impresas = this.aMano.letras.deTodos(escena.vivos);
    const deLetra = (programa: Programa): void => {
      const { u } = programa;
      comun(programa);
      gl.uniformMatrix4fv(u('u_vp'), false, fija);
      const { ancho, alto } = this.caja;
      gl.uniform4f(u('u_legible'), ancho, alto, escena.letraMinima, escena.enMarcha);
      gl.uniform1i(u('u_suma'), 5);
      gl.uniform1i(u('u_fondo'), 4);
      gl.uniform1i(u('u_marca'), 6);
    };
    if (materia > 0) this.elegirTintas(escena, impresas, deLetra);
    const revelar = this.usar('revelar');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, lienzos.ancho, lienzos.alto);
    gl.uniform1i(revelar.u('u_suma'), 5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.dibujarTextos(escena, 'letra', impresas, deLetra, ({ vao, desde, cuantos }) => {
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, desde, cuantos);
    });
    gl.disable(gl.BLEND);
    this.muestra = enReposo ? n + 1 : 0;
    this.pintada = true;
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

  private sombrear(
    escena: Escena,
    mapa: Mapa,
    vp: Float32Array,
    haciaLaLuz: V3,
    lado: number = LADO_DE_SOMBRA,
  ): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, mapa.fbo);
    gl.viewport(0, 0, lado, lado);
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
    const repartidas = new Map<Vivo, Reparto>();
    // Primero lo que el corte parte, que es lo que queda delante y tapa a lo demás. Y al final, encima de las copias que
    // ya están pintadas, la parte de cada superficie que se desvanece: su color y luego su fondo.
    const pasadas: readonly Pick<Pasada, 'partido' | 'mezcla'>[] = [
      { partido: true, mezcla: null },
      { partido: false, mezcla: null },
      ...(modo === 'solido'
        ? ([true, false] as const).flatMap((partido) => [
            { partido, mezcla: 'mezclada' as const },
            { partido, mezcla: 'fondo' as const },
          ])
        : []),
    ];
    for (const { partido, mezcla } of pasadas) {
      const tandas = escena.vivos.flatMap((nivel, k) => {
        const sitio = escena.situacion.niveles[k];
        if (sitio === undefined || !escena.seVe(k) || (modo === 'papel' && k > 0)) return [];
        return [null, ...CORTES].flatMap((corta) => {
          const plano = corta === null ? null : escena.plano(k, corta);
          if (partido && plano === null) return [];
          if (mezcla !== null) {
            const propios =
              partido === (plano !== null)
                ? nivel.propios
                    .filter((vivo) => (repartidas.get(vivo)?.borde?.radio[0] ?? 0) > 0)
                    .filter(({ solido }) => (solido.corta ?? null) === corta)
                : [];
            return propios.length === 0 ? [] : [{ nivel, k, sitio, plano, grupos: [], propios }];
          }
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
      // Ese fondo no está donde se dibuja la superficie, y solo los programas que cortan dicen a qué profundidad queda.
      const programa = this.usar(mezcla === 'fondo' ? 'fondo' : partido ? `${modo}Corte` : modo);
      const { u: en } = programa;
      gl.uniformMatrix4fv(en('u_vp'), false, vp);
      gl.uniform1f(en('u_pixel'), (2 * semi[1]) / (this.lienzos?.alto ?? alto));
      gl.uniform4f(en('u_rayo'), ...(haciaLaLuz ?? [0, 0, 0]), haciaLaLuz === null ? 0 : 1);
      preparar(programa);
      this.poner(0, this.aMano.texturaDePiezas);
      programa.entero('u_piezas', 0);
      programa.entero('u_luces', 1);
      programa.entero('u_enCopias', 0);
      programa.entero('u_repite', 0);
      programa.entero('u_sinTapa', 0);
      if (partido) gl.disable(gl.CULL_FACE);
      else gl.enable(gl.CULL_FACE);
      for (const { nivel, k, sitio, plano, grupos, propios } of tandas) {
        if (partido && plano !== null) gl.uniform4f(en('u_corte'), ...plano);
        else if (mezcla === 'fondo') gl.uniform4f(en('u_corte'), ...SIN_CORTE);
        gl.uniform4f(en('u_nivel'), ...sitio.d, sitio.s);
        gl.uniform4f(en('u_encaje'), ...sitio.q);
        gl.uniform1f(en('u_bisel'), bisel / sitio.s);
        gl.uniform1f(en('u_redondo'), escena.valor('materia'));
        gl.uniform1f(en('u_mm'), nivel.montaje.metros * 1000);
        gl.uniform2f(en('u_despiece'), escena.despieceDe(k), nivel.turnos);
        for (const grupo of grupos) {
          const detalle = this.detalleDe(grupo, sitio.s, escena, modo);
          if (detalle === null) continue;
          programa.entero('u_forma', FORMAS[grupo.forma]);
          this.lanzarMalla(grupo.armado?.[detalle], grupo.cuantos);
          if (grupo.forma === 'vaso') {
            // Lo que contiene cada vaso suelto se pinta uno a uno: son pocos.
            for (const vivo of grupo.miembros) {
              this.unico.set(nivel.datosDe(vivo));
              this.fijarUnico();
              programa.entero('u_forma', CONTENIDO);
              this.lanzarMalla(this.aMano.contenidos[0], 1);
            }
          }
        }
        if (propios.length === 0) continue;
        const limitesDeAqui = limites.map((uno) => enElNivel(uno, sitio));
        const corte = plano === null ? null : enElNivel(loQueQueda(plano), sitio);
        const pasada: Pasada = {
          escena,
          nivel,
          k,
          modo,
          limites: limitesDeAqui,
          corte,
          partido,
          mezcla,
          repartidas,
        };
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
    let reparto = pasada.repartidas.get(vivo);
    if (reparto === undefined) {
      if (!this.asomaEntera(vivo, pasada)) return;
      const { ventanas, borde, separadas } = this.ventana(escena, k, vivo, modo);
      const asoma = this.loQueAsomaDe(vivo, pasada);
      const trozos = ventanas.map((suya, i) => alrededor(suya, ventanas[i - 1] ?? NADA).flatMap(asoma));
      reparto = { ventana: ventanas.at(-1) ?? NADA, trozos, borde, separadas };
      pasada.repartidas.set(vivo, reparto);
    }
    const { ventana, borde, separadas } = reparto;
    // De delante atrás: lo que queda tapado ya no hay que sombrearlo.
    const ojo = escena.ojoEn(k);
    const delReves = ojo[2] - (vivo.ahora[2] ?? 0) > (cuantas[2] / 2) * paso[2] !== paso[2] < 0;
    const trozos = (pasada.mezcla === null ? reparto.trozos : []).map((suyos) => {
      const quedan = suyos.filter((uno) => uno.partidas === partido).map((uno) => uno.ventana);
      return delReves ? quedan.toReversed() : quedan;
    });
    const conLosa = borde !== null && partido === (corte !== null);
    // Por donde pasa el corte se ven de frente: ahí hay copias aunque el resto sea una superficie.
    const conFrente = conLosa && partido && separadas > 1.5 && !this.enBulto;
    const deFrente = conFrente && pasada.mezcla === null ? this.juntoAlCorte(vivo, pasada) : [];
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
    // A la malla mínima le faltan caras que solo se verían por un corte.
    const lejos = propio.lejos ?? propio;
    const { sombra } = propio;
    const detalles =
      sombra !== null && (modo === 'sombra' || modo === 'papel')
        ? [sombra, sombra, sombra, sombra]
        : [propio, propio.medio ?? lejos, lejos, partido ? lejos : (propio.minimo ?? lejos)];
    const llenan = partido ? this.aMano.contenidos : this.aMano.superficies;
    const dibujar = (trozo: Ventana, detalle: number): void => {
      const dibujadas = trozo[2] * trozo[3] * cuantas[1];
      gl.uniform4i(u('u_ventana'), ...trozo);
      programa.entero('u_forma', FORMAS[solido.forma]);
      this.lanzarMalla(detalles[detalle] ?? propio, dibujadas);
      // Lo que guarda un vaso no se nota en su sombra.
      if (solido.forma !== 'vaso' || modo === 'sombra' || modo === 'papel') return;
      programa.entero('u_forma', CONTENIDO);
      this.lanzarMalla(llenan[Math.min(detalle, llenan.length - 1)], dibujadas);
    };
    trozos.forEach((suyos, detalle) => {
      for (const trozo of suyos) dibujar(trozo, detalle);
    });
    if (deFrente.length > 0) {
      gl.uniform4f(u('u_borde'), 0, 0, 0, 0);
      for (const trozo of deFrente) dibujar(trozo, 2);
      gl.uniform4f(u('u_borde'), ...centro, ...radio);
    }
    programa.entero('u_sinTapa', conFrente ? 1 : 0);
    programa.entero('u_repite', 0);
    if (pasada.mezcla !== null) {
      gl.uniform4i(u('u_ventana'), ...ventana);
      this.mezclarLosa(programa, vivo, solido, pasada.mezcla);
    } else if (conLosa) {
      // La superficie que sigue más allá se desvanece donde están las que ya tienen cuerpo.
      gl.uniform4i(u('u_ventana'), ...ventana);
      const deUnaVez = {
        solido: CAPAS.opaca,
        identidad: CAPAS.entera,
        sombra: this.enBulto ? CAPAS.entera : CAPAS.sombra,
        papel: CAPAS.sombra,
      };
      programa.entero('u_capa', deUnaVez[modo]);
      this.dibujarLosa(programa, vivo, solido);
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

  /** De un trozo de retícula, las copias que no quedan fuera de la imagen ni del corte, y a cuáles parte. */
  private loQueAsomaDe(vivo: Vivo, pasada: Pasada): (trozo: Ventana) => readonly Trozo[] {
    const { limites, corte } = pasada;
    const caja = this.cajaEntera(vivo, pasada);
    const { copias } = vivo.solido;
    // Lo que no se sabe dónde acaba va entero, y si hay corte, todo en la pasada que corta.
    if (caja === null || copias === undefined || limites.length === 0)
      return (ventana) => (ventana[2] * ventana[3] > 0 ? [{ ventana, partidas: corte !== null }] : []);
    const paso = [copias.paso[0], copias.paso[2]] as const;
    return (trozo) => (trozo[2] * trozo[3] > 0 ? loQueAsoma(trozo, caja, paso, limites, corte) : []);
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
   * La parte que se desvanece, encima de las copias. Primero va el color, y después, a su altura, el fondo de las
   * rendijas, que pasa a ser de este sólido: lo que asoma por ellas ya no lleva contorno.
   */
  private mezclarLosa(programa: Programa, vivo: Vivo, solido: Solido, que: 'mezclada' | 'fondo'): void {
    const { gl } = this;
    programa.entero('u_capa', CAPAS[que]);
    if (que === 'fondo') {
      gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1]);
      this.dibujarLosa(programa, vivo, solido);
    } else {
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      this.dibujarLosa(programa, vivo, solido);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    }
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
    this.lanzarMalla(this.aMano.losa, 1);
  }

  /**
   * Qué trozo de una retícula merece dibujarse con volumen, y qué partes de él con más detalle: cada ventana está dentro
   * de la siguiente, y la última es el trozo entero.
   */
  private ventana(
    escena: Escena,
    k: number,
    { solido, ahora }: Vivo,
    modo: Modo,
  ): { ventanas: readonly Ventana[]; borde: Borde | null; separadas: number } {
    const { copias } = solido;
    if (copias === undefined) return { ventanas: [], borde: null, separadas: 0 };
    const [columnas, pisos, filas] = copias.cuantas;
    const { d, s, q } = escena.situacion.niveles[k] ?? SIN_SITIO;
    const [pasoX, , pasoZ] = copias.paso;
    const { semi, alto } = this.encuadre(escena);
    /** Píxeles que mide una unidad del nivel a la distancia a la que se mira. */
    const pixeles = (s * alto) / (2 * semi[1]);
    const [enX, enY, enZ] = [ahora[0] ?? 0, ahora[1] ?? 0, ahora[2] ?? 0];
    const separadas = pixeles * Math.min(columnas > 1 ? pasoX : Infinity, filas > 1 ? pasoZ : Infinity);
    const ojo = girar(por(d, -1 / s), alReves(q));
    /** A qué distancia del pie del ojo, sobre el suelo del nivel, algo de ese tamaño mide esos píxeles. */
    const hasta = (tamano: number, medidos: number): number =>
      Math.sqrt(Math.max(0, ((pixeles * tamano) / medidos / s) ** 2 - (ojo[1] - enY) ** 2));
    const repartir = (ventana: Ventana, borde: Borde | null): ReturnType<Motor['ventana']> => {
      const grueso = gruesoDe(solido);
      const reticula: Reticula = { primera: [enX, enZ], paso: [pasoX, pasoZ] };
      const ventanas = [ventana];
      if (modo === 'solido')
        for (const medidos of [SEIS_LADOS, NUEVE_LADOS, CATORCE_LADOS])
          ventanas.unshift(
            alrededorDe([ojo[0], ojo[2]], hasta(grueso, medidos), reticula, ventanas[0] ?? NADA),
          );
      // En una sombra basta con la malla más sencilla, si no son tan grandes que se le cuenten los lados.
      else if ((pixeles * grueso) / 0.6 > NUEVE_LADOS) ventanas.unshift(NADA, NADA, ventana);
      else ventanas.unshift(NADA, NADA, NADA);
      return { ventanas, borde, separadas };
    };
    const soloSuperficie = { ventanas: [], borde: SIN_BORDE, separadas };
    const entera: Ventana = [0, 0, columnas, filas];
    // Una superficie solo puede hacer las veces de un piso de copias que se vean desde arriba.
    const conLosa = pisos === 1 && ['caja', 'cilindro', 'vaso'].includes(solido.forma);
    if (columnas * filas * pisos <= MUCHAS || !conLosa) return repartir(entera, null);
    if (columnas * filas <= CON_CUERPO) {
      if (separadas < SE_SEPARAN) return soloSuperficie;
      // Al acercarse, la superficie se desvanece por igual sobre todas las copias a la vez.
      const abre = limitar((separadas - SE_SEPARAN) / (SEPARADAS - SE_SEPARAN));
      const deSobra = 4 * (columnas + filas);
      return repartir(
        entera,
        abre === 1 ? null : { centro: [columnas / 2, filas / 2], radio: [deSobra, deSobra], abre },
      );
    }
    if (this.enBulto) return soloSuperficie;
    // Tienen cuerpo las que desde aquí se ven separadas, estén hacia donde estén.
    const radio = hasta(
      Math.min(Math.abs(pasoX), Math.abs(pasoZ)),
      modo === 'sombra' || modo === 'papel' ? LEJANAS.sombra : LEJANAS.cuerpo,
    );
    if (radio === 0) return soloSuperficie;
    const [centroX, centroZ] = [(ojo[0] - enX) / pasoX, (ojo[2] - enZ) / pasoZ];
    const deSobra = FILAS_DE_MARGEN + 2;
    const [radioX, radioZ] = [radio / Math.abs(pasoX) + deSobra, radio / Math.abs(pasoZ) + deSobra];
    const x0 = Math.floor(limitar(centroX - radioX, 0, columnas));
    const x1 = Math.ceil(limitar(centroX + radioX, 0, columnas));
    const z0 = Math.floor(limitar(centroZ - radioZ, 0, filas));
    const z1 = Math.ceil(limitar(centroZ + radioZ, 0, filas));
    if (x1 <= x0 || z1 <= z0) return soloSuperficie;
    return repartir([x0, z0, x1 - x0, z1 - z0], {
      centro: [centroX, centroZ],
      radio: [radioX, radioZ],
      abre: 1,
    });
  }

  /** Antes de pintar los textos, con qué tinta va cada uno. */
  private elegirTintas(
    escena: Escena,
    impresas: readonly (readonly Tramo[])[],
    comun: (programa: Programa) => void,
  ): void {
    const { gl } = this;
    this.aMano.letras.tintas.elegir(() => {
      this.dibujarTextos(escena, 'tintas', impresas, comun, ({ vao, desde, cuantos, textos }) => {
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.POINTS, textos, desde + cuantos - textos);
      });
    });
    gl.bindVertexArray(null);
  }

  private dibujarTextos(
    escena: Escena,
    nombre: 'letra' | 'tintas',
    impresas: readonly (readonly Tramo[])[],
    comun: (programa: Programa) => void,
    dibujar: (tramo: Tramo) => void,
  ): void {
    const { gl } = this;
    const { letras, texturaDePiezas } = this.aMano;
    if (impresas.every((tramos) => tramos.length === 0)) return;
    const programa = this.usar(nombre);
    comun(programa);
    this.poner(SITIO_DEL_ATLAS, letras.textura);
    this.poner(SITIO_DE_LAS_TINTAS, letras.tintas.textura);
    this.poner(0, texturaDePiezas);
    gl.uniform1i(programa.u('u_atlas'), SITIO_DEL_ATLAS);
    gl.uniform1i(programa.u('u_tintas'), SITIO_DE_LAS_TINTAS);
    gl.uniform1i(programa.u('u_piezas'), 0);
    escena.vivos.forEach((nivel, k) => {
      const sitio = escena.situacion.niveles[k];
      const tramos = impresas[k] ?? [];
      if (sitio === undefined || tramos.length === 0 || !escena.seVe(k)) return;
      gl.uniform4f(programa.u('u_nivel'), ...sitio.d, sitio.s);
      gl.uniform4f(programa.u('u_encaje'), ...sitio.q);
      gl.uniform2f(programa.u('u_despiece'), escena.despieceDe(k), nivel.turnos);
      for (const tramo of tramos) {
        const plano = tramo.corta === null ? null : escena.plano(k, tramo.corta);
        gl.uniform1f(programa.u('u_conCorte'), plano === null ? 0 : 1);
        if (plano !== null) gl.uniform4fv(programa.u('u_corte'), plano);
        dibujar(tramo);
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
    gl.vertexAttrib4f(8, v(22), v(23), v(24), v(25));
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
    const programa = this.programas.dar(nombre);
    this.gl.useProgram(programa.programa);
    return programa;
  }

  private subirCambios(escena: Escena): void {
    const { gl } = this;
    const piezas = escena.cambiosDePiezas(this.ultima !== escena);
    this.ultima = escena;
    if (piezas !== null) {
      this.poner(0, this.aMano.texturaDePiezas);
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

/**
 * El motor de la página, siempre el mismo. `null` si no puede haberlo, y entonces se queda la estampa: sin WebGL2, sin
 * tarjeta gráfica (pintar cada imagen con el procesador para la página varios segundos) o con una a la que no le vale
 * algún programa. No hay que guardarlo: si el navegador le quita la tarjeta, la siguiente llamada da otro.
 */
export function abrirMotor(): Motor | null {
  if (motorDeLaPagina !== undefined && motorDeLaPagina?.gl.isContextLost() !== true) return motorDeLaPagina;
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  const gl = lienzo.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    failIfMajorPerformanceCaveat: true,
  });
  // Sin esta extensión no se pueden sumar imágenes, que es como salen las sombras.
  const sirve = gl !== null && gl.getExtension('EXT_color_buffer_float') !== null && !pintaElProcesador(gl);
  motorDeLaPagina = sirve ? new Motor(gl, lienzo) : null;
  return motorDeLaPagina;
}
