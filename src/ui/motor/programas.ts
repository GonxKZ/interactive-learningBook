/**
 * Los programas del motor, que se compilan de uno en uno. Todos a la vez tardan más, y mientras tanto el navegador no
 * presenta ni un fotograma: ni el del texto que se está leyendo.
 */
import { crearPrograma } from './gpu.ts';
import type { Gl, Programa } from './gpu.ts';
import * as sombreadores from './sombreadores.ts';

const { VERTICES, SOLIDO, SOMBRA, IDENTIDAD, SILUETA, PANTALLA } = sombreadores;

type Receta = readonly [vertices: string, fragmentos: string, ...opciones: readonly string[]];

/** En el orden en que se compilan: primero, los que hacen falta para la primera imagen y para saber qué se toca. */
const RECETAS: ReadonlyMap<string, Receta> = new Map([
  ['solido', [VERTICES, SOLIDO]],
  ['sombra', [VERTICES, SOMBRA]],
  ['papel', [VERTICES, SILUETA, 'PAPEL']],
  ['difuminar', [PANTALLA, sombreadores.DIFUMINAR]],
  ['rincones', [PANTALLA, sombreadores.RINCONES]],
  ['reunir', [PANTALLA, sombreadores.REUNIR]],
  ['revelar', [PANTALLA, sombreadores.REVELAR]],
  ['tintas', [sombreadores.LETRA_VERTICES, sombreadores.TINTA_DEL_TEXTO, 'TINTAS']],
  ['letra', [sombreadores.LETRA_VERTICES, sombreadores.LETRA]],
  ['identidad', [VERTICES, IDENTIDAD]],
  // Solo lo usan las retículas de miles de copias, donde su superficie se desvanece.
  ['fondo', [VERTICES, sombreadores.FONDO, 'CORTE']],
  // Calculan la sección píxel a píxel: solo se usan con lo que un corte parte.
  ['solidoCorte', [VERTICES, SOLIDO, 'CORTE']],
  ['sombraCorte', [VERTICES, SOMBRA, 'CORTE']],
  ['papelCorte', [VERTICES, SILUETA, 'PAPEL', 'CORTE']],
  ['identidadCorte', [VERTICES, IDENTIDAD, 'CORTE']],
]);
/** Lo que no hace falta en todas las láminas. */
export type Aparte = 'corte' | 'fondo';
const esDelCorte = (nombre: string): boolean => nombre.endsWith('Corte');
const haceFalta = (nombre: string, tambien: readonly Aparte[]): boolean =>
  esDelCorte(nombre) ? tambien.includes('corte') : nombre !== 'fondo' || tambien.includes('fondo');
export const NOMBRES: readonly string[] = [...RECETAS.keys()];

export class Programas {
  private readonly gl: Gl;
  private readonly hechos = new Map<string, Programa>();
  private quedan = [...NOMBRES];
  /** El que está compilando la tarjeta. */
  private enMarcha: { readonly nombre: string; readonly programa: Programa } | null = null;

  /** La tarjeta no ha podido con alguno del corte: todo lo demás funciona, pero nada se corta. */
  sinCorte = false;

  constructor(gl: Gl) {
    this.gl = gl;
  }

  /** Si ya están los que usan todas las láminas, y los de aparte que se pidan. */
  estan(tambien: readonly Aparte[] = []): boolean {
    const faltan = this.enMarcha === null ? this.quedan : [this.enMarcha.nombre, ...this.quedan];
    return !faltan.some((nombre) => haceFalta(nombre, tambien));
  }

  /** Si ese se puede usar sin esperar a la tarjeta. */
  esta(nombre: string): boolean {
    return this.hechos.has(nombre) && this.enMarcha?.nombre !== nombre;
  }

  /**
   * Si el último ya está, empieza el siguiente; los de aparte, solo si se piden. Se llama en cada fotograma y no espera a
   * nadie. Devuelve si ha empezado uno.
   */
  avanzar(tambien: readonly Aparte[] = []): boolean {
    if (this.enMarcha !== null) {
      const { nombre, programa } = this.enMarcha;
      if (!programa.listo()) return false;
      this.enMarcha = null;
      try {
        // La primera vez que se le pide un nombre se espera a la tarjeta: mejor ahora, que no tiene nada encargado.
        programa.u('u_vp');
      } catch (error) {
        if (!esDelCorte(nombre)) throw error;
        reportError(error);
        this.sinCorte = true;
        this.quedan = this.quedan.filter((uno) => !esDelCorte(uno));
      }
    }
    const nombre = this.quedan.find((uno) => haceFalta(uno, tambien));
    if (nombre === undefined) return false;
    this.enMarcha = { nombre, programa: this.crear(nombre) };
    return true;
  }

  /** El que se pide. Si aún no está, la página se para hasta que esté. */
  dar(nombre: string): Programa {
    return this.hechos.get(nombre) ?? this.crear(nombre);
  }

  private crear(nombre: string): Programa {
    const receta = RECETAS.get(nombre);
    if (receta === undefined) throw new Error(`No hay ningún programa «${nombre}»`);
    const programa = crearPrograma(this.gl, ...receta);
    this.hechos.set(nombre, programa);
    this.quedan.splice(this.quedan.indexOf(nombre), 1);
    return programa;
  }
}
