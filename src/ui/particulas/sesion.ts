/**
 * Lo que hace el lector con la caja: la pone en marcha, sigue a una partícula, la coge, la suelta o le
 * cambia un bit. No sabe nada de la pantalla.
 */
import { cambiarBit, f32, type NoEsUnNumero } from '#dominio/particulas/binario32.ts';
import {
  avanzarBufer,
  avanzarContraTodas,
  copiarBufer,
  crearBufer,
  escribirParticula,
  leerParticula,
  particulasDelBufer,
  repartir,
  sitioDe,
  type Bufer,
} from '#dominio/particulas/bufer.ts';
import { comparar, type Contagio } from '#dominio/particulas/contagio.ts';
import {
  lecturaDe,
  PRINCIPIO_HABITUAL,
  trozosDe,
  type Lectura,
  type Memoria,
  type Principio,
  type Trozo,
} from '#dominio/particulas/memoria.ts';
import {
  CONSTANTES_P,
  crearEstadoInicial,
  huellaCanonico,
  integrar,
  type Particula,
} from '#dominio/particulas/modelo.ts';
import { vecindarioDe, type Vecindario } from '#dominio/particulas/vecindario.ts';
import { VERSIONES, type IdVersion } from '#dominio/particulas/versiones.ts';

/** Una vuelta de manivela, que es una unidad de tiempo de la caja. */
export const PASOS_POR_VUELTA = 128;
/**
 * Hasta aquí llega la caja. Los empujones añaden un poco de energía en cada paso, y en unas decenas de miles
 * las partículas van tan deprisa que el dibujo ya no se parece a nada. Ver «Hasta dónde aguanta» en la guía.
 */
export const ULTIMO_PASO = 64 * PASOS_POR_VUELTA;
/** Con más, comparar todas las parejas en cada paso dejaría la página parada. */
export const MAXIMO_SIN_REJILLA = 1024;
/** Lo más deprisa que sale una partícula al soltarla, en lados de celda por unidad de tiempo. */
const VELOCIDAD_AL_SOLTAR = 12;
/** Cuántos pasos se recuerdan de la partícula que se sigue. */
const LARGO_DE_LA_ESTELA = 192;
/** Cada cuántos pasos se guarda la caja entera para poder volver atrás. Con muchas, repetirlos cuesta más. */
const cadaCuantos = (cuantas: number): number => (cuantas > 2000 ? 16 : 64);
/** Cuántas de esas copias se guardan, además de la del paso 0. */
const MAXIMO_DE_COPIAS = 48;

interface Toque {
  readonly id: number;
  readonly paso: number;
}

interface Copia {
  readonly bufer: Bufer;
  readonly sinTocar: Bufer | null;
  readonly toque: Toque | null;
}

export type CampoReal = 'x' | 'y' | 'vx' | 'vy';

export interface OpcionesDeSesion {
  readonly version: IdVersion;
  readonly cuantas: number;
  readonly semilla: number;
  /** Los pasos que ya se han dado cuando el lector llega. */
  readonly pasos: number;
  readonly seguida: number | null;
  /** En qué byte de su línea empiezan los arrays que no piden línea entera. */
  readonly principio?: Principio;
}

export interface Seguida {
  readonly particula: Particula;
  readonly sitio: number;
  readonly vecindario: Vecindario;
  /** Cómo estará después del próximo paso. */
  readonly despues: Particula;
  /** Si en ese paso va a dar contra una pared. */
  readonly choca: boolean;
  readonly trozos: readonly Trozo[];
  readonly lectura: Lectura;
}

export interface Ocupante {
  readonly id: number;
  readonly trozo: Trozo;
}

export class Sesion {
  bufer: Bufer;
  /** La misma caja, si nadie la hubiera tocado. */
  sinTocar: Bufer | null = null;
  /** La primera partícula que se tocó, y en qué paso. */
  toque: Toque | null = null;
  seguida: number | null;
  /** El lector puede moverlo. No cambia ningún bit de las partículas, solo dónde están. */
  principio: Principio;
  /** Por dónde ha pasado la que se sigue, de lo más antiguo a lo más reciente. */
  estela: readonly (readonly [number, number])[] = [];
  #version: IdVersion;
  readonly #cuantas: number;
  readonly #semilla: number;
  #sujeta: Omit<Particula, 'id'> | null = null;
  /** Si se ha tocado la caja en este paso y todavía no hay copia de cómo ha quedado. */
  #sinGuardar = false;
  /** Para volver atrás, de la más antigua a la más reciente. Un paso en que se tocó tiene dos: antes y después. */
  #copias: readonly Copia[] = [];
  /** Entre el principio y este paso ya no quedan copias. */
  #olvidadoHasta = 0;

  constructor({
    version,
    cuantas,
    semilla,
    pasos,
    seguida,
    principio = PRINCIPIO_HABITUAL,
  }: OpcionesDeSesion) {
    this.principio = principio;
    this.#version = version;
    this.#cuantas = version === 'P0' ? Math.min(cuantas, MAXIMO_SIN_REJILLA) : cuantas;
    this.#semilla = semilla;
    this.bufer = crearBufer(crearEstadoInicial(this.#cuantas, semilla));
    this.seguida = seguida === null ? null : Math.min(seguida, this.#cuantas - 1);
    for (let k = 0; k < pasos; k += 1) this.avanzar();
  }

  get version(): IdVersion {
    return this.#version;
  }

  get conRejilla(): boolean {
    return this.#version !== 'P0';
  }

  get cuantas(): number {
    return this.#cuantas;
  }

  get semilla(): number {
    return this.#semilla;
  }

  get memoria(): Memoria {
    const { disposicion } = VERSIONES[this.#version];
    return { disposicion, cuantas: this.#cuantas, principio: this.principio };
  }

  /** Un paso adelante. */
  avanzar(): void {
    const toca = this.bufer.paso % cadaCuantos(this.#cuantas) === 0 && !this.#hayCopiaDeEstePaso();
    if (this.#sujeta === null && (toca || this.#sinGuardar)) this.#guardarCopia();
    this.#paso(this.bufer);
    if (this.sinTocar !== null) this.#paso(this.sinTocar);
    if (this.#sujeta !== null) this.#escribirSeguida(this.#sujeta);
    this.#anotarEstela();
  }

  /**
   * Va a otro paso, hacia delante o hacia atrás. Al volver al paso en que se tocó la caja, está sin tocar. Más
   * atrás de la copia más antigua solo se puede ir al principio.
   */
  irA(paso: number): void {
    let destino = Math.min(ULTIMO_PASO, Math.max(0, Math.trunc(paso)));
    if (destino < this.bufer.paso) {
      if (destino > 0) destino = Math.max(destino, this.#olvidadoHasta);
      this.#recuperarCopia(destino);
    }
    while (this.bufer.paso < destino) this.avanzar();
  }

  #hayCopiaDeEstePaso(): boolean {
    return this.#copias.at(-1)?.bufer.paso === this.bufer.paso;
  }

  #guardarCopia(): void {
    const copia: Copia = {
      bufer: copiarBufer(this.bufer),
      sinTocar: this.sinTocar === null ? null : copiarBufer(this.sinTocar),
      toque: this.toque,
    };
    if (this.#copias.length > MAXIMO_DE_COPIAS) {
      // La del principio no se tira nunca.
      this.#copias = this.#copias.toSpliced(1, 1);
      this.#olvidadoHasta = this.#copias[1]?.bufer.paso ?? 0;
    }
    this.#copias = [...this.#copias, copia];
    this.#sinGuardar = false;
  }

  #recuperarCopia(destino: number): void {
    const deEsePaso = this.#copias.findIndex(({ bufer }) => bufer.paso === destino);
    const elegida =
      deEsePaso === -1 ? this.#copias.findLastIndex(({ bufer }) => bufer.paso < destino) : deEsePaso;
    const copia = this.#copias[elegida];
    if (copia === undefined) return;
    this.#copias = this.#copias.slice(0, elegida + 1);
    if (elegida === 0) this.#olvidadoHasta = 0;
    this.#sinGuardar = false;
    // En ese paso nadie la había cogido: si se quedara sujeta, cambiaría la caja sin que constara.
    this.#sujeta = null;
    this.bufer = copiarBufer(copia.bufer);
    this.sinTocar = copia.sinTocar === null ? null : copiarBufer(copia.sinTocar);
    this.toque = copia.toque;
    this.estela = [];
  }

  #paso(bufer: Bufer): void {
    if (this.conRejilla) {
      avanzarBufer(bufer);
      // El paso siguiente empieza repartiendo. Hacerlo ya deja ver la memoria como la va a encontrar.
      repartir(bufer);
    } else {
      avanzarContraTodas(bufer);
    }
  }

  #anotarEstela(): void {
    if (this.seguida === null) return;
    const { x, y } = leerParticula(this.bufer, sitioDe(this.bufer, this.seguida));
    this.estela = [...this.estela.slice(1 - LARGO_DE_LA_ESTELA), [x, y]];
  }

  seguir(id: number | null): void {
    if (id === this.seguida) return;
    // La que estaba en la mano se queda donde la han dejado, y no se lleva a la nueva con ella.
    this.soltar(0, 0);
    this.seguida = id;
    this.estela = [];
  }

  /** Todo lo que se cuenta de la partícula que se sigue, calculado en este momento. */
  examinar(): Seguida | null {
    if (this.seguida === null) return null;
    const sitio = sitioDe(this.bufer, this.seguida);
    const vecindario = vecindarioDe(this.bufer, sitio, this.conRejilla);
    const particula = leerParticula(this.bufer, sitio);
    const { lado } = this.bufer;
    const despues = integrar({ sobre: particula, ...vecindario.total }, lado);
    // Lo único que cambia una velocidad, aparte de los empujes y la gravedad, es la pared.
    const { fx, fy } = vecindario.total;
    const sinPared = {
      vx: f32(particula.vx + f32(fx * CONSTANTES_P.DT)),
      vy: f32(particula.vy + f32(f32(fy - CONSTANTES_P.GRAVEDAD) * CONSTANTES_P.DT)),
    };
    return {
      particula,
      despues,
      choca: despues.vx !== sinPared.vx || despues.vy !== sinPared.vy,
      sitio,
      vecindario,
      trozos: trozosDe(this.memoria, sitio, this.seguida),
      lectura: lecturaDe(this.memoria, vecindario.vecinas),
    };
  }

  #escribirSeguida(p: Omit<Particula, 'id'>): void {
    if (this.seguida === null) return;
    escribirParticula(this.bufer, sitioDe(this.bufer, this.seguida), p);
    if (this.conRejilla && this.bufer.paso > 0) repartir(this.bufer);
  }

  #tocar(p: Omit<Particula, 'id'>): void {
    if (this.seguida === null) return;
    if (this.#sujeta === null && !this.#hayCopiaDeEstePaso()) this.#guardarCopia();
    this.#sinGuardar = true;
    if (this.sinTocar === null) {
      this.sinTocar = copiarBufer(this.bufer);
      this.toque = { id: this.seguida, paso: this.bufer.paso };
    }
    this.#escribirSeguida(p);
  }

  /** Lleva la partícula que se sigue a un punto de la caja y la deja sujeta ahí hasta `soltar`. */
  coger(x: number, y: number): void {
    const { lado } = this.bufer;
    const dentro = (valor: number): number => f32(Math.min(lado, Math.max(0, valor)));
    const aqui = { x: dentro(x), y: dentro(y), vx: 0, vy: 0 };
    this.#tocar(aqui);
    this.#sujeta = aqui;
  }

  soltar(vx: number, vy: number): void {
    if (this.#sujeta === null) return;
    const freno = Math.min(1, VELOCIDAD_AL_SOLTAR / Math.max(Math.hypot(vx, vy), 1e-9));
    this.#tocar({ ...this.#sujeta, vx: f32(vx * freno), vy: f32(vy * freno) });
    this.#sujeta = null;
    this.estela = [];
  }

  /**
   * Cambia un bit de la partícula que se sigue. Si el número que sale la dejaría fuera de la caja, o tan
   * deprisa que la cruzaría entera en un paso, no cambia nada y devuelve ese número.
   */
  cambiarBit(campo: CampoReal, bit: number): { readonly rechazado: number | NoEsUnNumero } | null {
    if (this.seguida === null) return null;
    const { id: _, ...ahora } = leerParticula(this.bufer, sitioDe(this.bufer, this.seguida));
    const nuevo = cambiarBit(ahora[campo], bit);
    if (typeof nuevo === 'string') return { rechazado: nuevo };
    const { lado } = this.bufer;
    const cabe =
      campo === 'x' || campo === 'y' ? nuevo >= 0 && nuevo <= lado : Math.abs(nuevo) * CONSTANTES_P.DT < lado;
    if (!cabe) return { rechazado: nuevo };
    this.#tocar({ ...ahora, [campo]: nuevo });
    return null;
  }

  /** De qué partícula es el byte de esa dirección y a qué campo pertenece, o `null` si es un hueco. */
  quienOcupa(direccion: number): Ocupante | null {
    const { memoria } = this;
    for (let sitio = 0; sitio < this.#cuantas; sitio += 1) {
      const { id } = leerParticula(this.bufer, sitio);
      const trozo = trozosDe(memoria, sitio, id).find(
        (suyo) => direccion >= suyo.direccion && direccion < suyo.direccion + suyo.bytes,
      );
      if (trozo !== undefined) return { id, trozo };
    }
    return null;
  }

  contagio(): Contagio | null {
    return this.sinTocar === null ? null : comparar(this.bufer, this.sinTocar);
  }

  /** Vuelve a la caja que nadie ha tocado, en el paso en que está. */
  deshacerToques(): void {
    if (this.sinTocar === null) return;
    const desde = this.toque?.paso ?? 0;
    this.bufer = this.sinTocar;
    this.sinTocar = null;
    this.toque = null;
    this.#sujeta = null;
    this.estela = [];
    // Las copias de después del toque llevan la caja tocada.
    this.#copias = this.#copias.filter((copia) => copia.toque === null && copia.bufer.paso <= desde);
    // Sin ellas, lo más reciente que se recuerda puede ser el principio, y desde él se llega a todo.
    if (this.#copias.length < 2) this.#olvidadoHasta = 0;
    this.#sinGuardar = false;
  }

  huella(): string {
    return huellaCanonico(particulasDelBufer(this.bufer));
  }

  /** Otra sesión con alguna opción cambiada, desde el paso 0 y con la misma partícula seguida. */
  empezarDeNuevo(cambios: Partial<Omit<OpcionesDeSesion, 'seguida'>> = {}): Sesion {
    return new Sesion({
      version: this.#version,
      cuantas: this.#cuantas,
      semilla: this.#semilla,
      pasos: 0,
      seguida: this.seguida,
      principio: this.principio,
      ...cambios,
    });
  }

  /**
   * Cambia de versión sin mover nada, si las dos dan los mismos bits. Entrar en P0 o salir de ella empieza la
   * simulación otra vez, porque sus sumas van en otro orden.
   */
  cambiarVersion(version: IdVersion): Sesion {
    if ((version === 'P0') !== (this.#version === 'P0')) return this.empezarDeNuevo({ version });
    this.#version = version;
    return this;
  }
}
