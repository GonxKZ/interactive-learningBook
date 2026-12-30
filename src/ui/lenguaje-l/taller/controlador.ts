/** Mantiene en marcha la caja de un taller: mueve las partículas, las pinta y cuenta lo que pasa. */
import type { ProgramaComprobado } from '#dominio/lenguaje-l/analisis.ts';
import { alCambiarDeTema } from '#ui/motor/ambiente.ts';
import { masCercana, pintarCaja, type Camino, type Colores } from './pintar-caja.ts';
import { LADO, repartirParticulas } from './reparto.ts';
import { DT, simular, type Observacion, type Simulacion } from './simulacion.ts';

/** Lo más a menudo que cambian los números de la página: más deprisa no se pueden leer. */
const ENTRE_OBSERVACIONES = 150;
const LARGO_DEL_RASTRO = 90;

export interface Partida {
  readonly comprobado: ProgramaComprobado;
  readonly cuantas: number;
  /** Mientras sea el mismo número, las partículas siguen donde estaban aunque cambie el programa. */
  readonly numero: number;
}
interface Cogida extends Camino {
  readonly cual: number;
  readonly vx: number;
  readonly vy: number;
  readonly cuando: number;
}

export class Controlador {
  private readonly lienzo: HTMLCanvasElement;
  private readonly alObservar: (observacion: Observacion) => void;
  private readonly vigiaDeTamano: ResizeObserver;
  private readonly vigiaDeVista: IntersectionObserver;
  private readonly abierto = new AbortController();
  private simulacion: Simulacion | null = null;
  private partida = -1;
  private siguiendo = 0;
  private rastro: Camino[] = [];
  private cogida: Cogida | null = null;
  private colores: Colores | null = null;
  private enMarcha = false;
  private seVe = true;
  private peticion = 0;
  private observada = 0;

  constructor(lienzo: HTMLCanvasElement, alObservar: (observacion: Observacion) => void) {
    this.lienzo = lienzo;
    this.alObservar = alObservar;
    this.vigiaDeTamano = new ResizeObserver(() => {
      this.medir();
    });
    this.vigiaDeTamano.observe(lienzo);
    this.vigiaDeVista = new IntersectionObserver((entradas) => {
      // Si llegan varios avisos juntos, el que vale es el último.
      this.seVe = entradas.at(-1)?.isIntersecting ?? false;
      this.pedir();
    });
    this.vigiaDeVista.observe(lienzo);
    alCambiarDeTema(() => {
      this.repintar();
    }, this.abierto.signal);
  }

  cerrar(): void {
    this.vigiaDeTamano.disconnect();
    this.vigiaDeVista.disconnect();
    this.abierto.abort();
    this.marchar(false);
  }

  /** Con otro programa, las partículas siguen donde estaban y cambian de rumbo en el acto. */
  programar({ comprobado, cuantas, numero }: Partida): void {
    const siguen = numero === this.partida ? this.simulacion?.particulas() : undefined;
    if (siguen === undefined) this.rastro = [];
    this.partida = numero;
    this.simulacion = simular(comprobado, siguen ?? repartirParticulas(cuantas));
    this.siguiendo = Math.min(this.siguiendo, cuantas - 1);
    this.contar();
    this.pintar();
  }

  seguir(cual: number): void {
    if (cual === this.siguiendo) return;
    this.siguiendo = cual;
    this.rastro = [];
    this.contar();
    this.pintar();
  }

  marchar(enMarcha: boolean): void {
    this.enMarcha = enMarcha;
    if (enMarcha) this.pedir();
    else {
      cancelAnimationFrame(this.peticion);
      this.peticion = 0;
      this.contar();
    }
  }

  darUnPaso(): void {
    if (this.simulacion === null) return;
    while (!this.simulacion.avanzar());
    this.apuntarRastro();
    this.contar();
    this.pintar();
  }

  // Coger una partícula, moverla y soltarla con la velocidad que lleve la mano

  /** Devuelve cuál se ha cogido. */
  coger(donde: Camino, cuando: number): number {
    const cual = this.simulacion === null ? 0 : masCercana(this.simulacion.caja.casillas(), donde);
    this.cogida = { ...donde, cual, vx: 0, vy: 0, cuando };
    this.seguir(cual);
    return cual;
  }
  llevar({ x, y }: Camino, cuando: number): void {
    if (this.cogida === null) return;
    const antes = this.cogida;
    const segundos = Math.max(DT, (cuando - antes.cuando) / 1000);
    // La velocidad se suaviza: el dedo tiembla y el último movimiento por sí solo dice poco.
    const mezclar = (vieja: number, distancia: number): number => 0.6 * vieja + (0.4 * distancia) / segundos;
    const [vx, vy] = [mezclar(antes.vx, x - antes.x), mezclar(antes.vy, y - antes.y)];
    this.cogida = { cual: antes.cual, x, y, vx, vy, cuando };
    this.sujetar();
    this.pintar();
  }
  soltar(): void {
    this.sujetar();
    this.cogida = null;
    this.contar();
  }
  private sujetar(): void {
    const { simulacion, cogida } = this;
    if (simulacion === null || cogida === null) return;
    const { cual, x, y, vx, vy } = cogida;
    simulacion.caja.poner(cual, { ...simulacion.caja.leer(cual), x, y, vx, vy });
  }

  // Cada imagen

  private pedir(): void {
    if (this.enMarcha && this.seVe && this.peticion === 0)
      this.peticion = requestAnimationFrame((ahora) => {
        this.imagen(ahora);
      });
  }
  private imagen(ahora: number): void {
    this.peticion = 0;
    if (this.simulacion?.avanzar() === true && this.cogida === null) this.apuntarRastro();
    this.sujetar();
    this.pintar();
    if (ahora - this.observada >= ENTRE_OBSERVACIONES) {
      this.observada = ahora;
      this.contar();
    }
    this.pedir();
  }
  private apuntarRastro(): void {
    if (this.simulacion === null) return;
    const { x, y } = this.simulacion.caja.leer(this.siguiendo);
    this.rastro.push({ x, y });
    if (this.rastro.length > LARGO_DEL_RASTRO) this.rastro.shift();
  }
  private contar(): void {
    if (this.simulacion !== null) this.alObservar(this.simulacion.observar(this.siguiendo));
  }
  private medir(): void {
    const lado = Math.round(this.lienzo.clientWidth * devicePixelRatio);
    this.colores = null;
    // Se miran las dos medidas: un lienzo recién puesto ya tiene 300 por 150, y 300 puede ser el lado que toca.
    if (lado === 0 || (this.lienzo.width === lado && this.lienzo.height === lado)) return;
    this.lienzo.width = lado;
    this.lienzo.height = lado;
    this.pintar();
  }
  /** Los colores son los de la página y cambian con el tema. Lo que se hubiera pintado con los de antes se quita. */
  private repintar(): void {
    this.colores = null;
    this.lienzo.getContext('2d')?.clearRect(0, 0, this.lienzo.width, this.lienzo.height);
    this.pintar();
  }
  private pintar(): void {
    const contexto = this.lienzo.getContext('2d');
    if (contexto === null || this.simulacion === null) return;
    if (this.colores === null) {
      const { color, borderTopColor } = getComputedStyle(this.lienzo);
      this.colores = { dato: color, tinta: borderTopColor };
    }
    const sigue = { cual: this.siguiendo, camino: this.rastro };
    pintarCaja(contexto, this.simulacion.caja.casillas(), this.colores, sigue);
  }
}

/** Un punto de la pantalla en las medidas de la caja, con la altura hacia arriba. */
export function enCaja(
  { left, top, width, height }: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  { clientX, clientY }: { readonly clientX: number; readonly clientY: number },
): Camino {
  return { x: ((clientX - left) / width) * LADO, y: (1 - (clientY - top) / height) * LADO };
}
