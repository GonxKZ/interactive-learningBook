/** Lo que el motor tiene siempre a mano, se levante lo que se levante. */
import { crearHuella, crearMapaDeSombra, crearTextura } from './gpu.ts';
import type { Gl, Mapa } from './gpu.ts';
import { Letras } from './letras.ts';
import { MALLAS } from './mallas.ts';
import { armar, subirMalla } from './nivel.ts';
import type { MallaArmada, MallaEnGpu } from './nivel.ts';
import { PIEZAS } from './escena.ts';

export const LADO_DE_SOMBRA = 2048;
/** El mapa que llega hasta donde ya no se distinguen las copias de una retícula. */
export const LADO_DE_LEJOS = 1024;
/** Píxeles de la página que se miran alrededor del que se toca. */
export const LADO_DE_HUELLA = 13;

export interface Utiles {
  readonly mallas: ReadonlyMap<string, MallaEnGpu>;
  readonly sol: Mapa;
  readonly domo: Mapa;
  readonly lejano: Mapa;
  readonly huella: WebGLFramebuffer;
  readonly texturaDePiezas: WebGLTexture;
  /** La superficie que forman las copias de una retícula vista de lejos. */
  readonly losa: MallaArmada;
  /** Lo que llena un vaso: entero, para donde pasa el corte, o solo su superficie, que es lo que se ve de los demás. */
  readonly contenidos: readonly MallaArmada[];
  readonly superficies: readonly MallaArmada[];
  readonly letras: Letras;
}

/** Los prepara a trozos: entre uno y otro, la página puede atender a quien lee. */
export function* prepararUtiles(gl: Gl): Generator<undefined, Utiles> {
  const mallas = new Map<string, MallaEnGpu>();
  for (const [nombre, crear] of MALLAS) {
    mallas.set(nombre, subirMalla(gl, crear()));
    yield;
  }
  const armada = (nombre: string): MallaArmada => {
    const malla = mallas.get(nombre);
    if (malla === undefined) throw new Error(`Falta la malla «${nombre}»`);
    return { vao: armar(gl, malla, null), cuantos: malla.cuantos };
  };
  const losa = armada('caja');
  const contenidos = ['cilindro', 'cilindroMedio', 'cilindroLejos'].map(armada);
  const superficies = ['superficie', 'superficieMedio', 'superficieLejos', 'superficieMinimo'].map(armada);
  yield;
  const sol = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
  const domo = crearMapaDeSombra(gl, LADO_DE_SOMBRA);
  const lejano = crearMapaDeSombra(gl, LADO_DE_LEJOS);
  const huella = crearHuella(gl, LADO_DE_HUELLA);
  const texturaDePiezas = crearTextura(gl);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, PIEZAS, 2);
  yield;
  const letras = new Letras(gl);
  return {
    mallas,
    sol,
    domo,
    lejano,
    huella,
    texturaDePiezas,
    losa,
    contenidos,
    superficies,
    letras,
  };
}
