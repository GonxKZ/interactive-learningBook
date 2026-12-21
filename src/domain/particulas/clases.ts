/**
 * Partículas con clase: chispas, humo, metralla y brasas sobre el mismo modelo.
 *
 * Todas suman las fuerzas igual y se diferencian en cuatro números al moverse. La chispa es la partícula
 * del modelo: una caja con solo chispas tiene la misma huella que `modelo.ts` en cualquier paso. Las
 * mismas reglas están en C++ en `ejemplos/particulas/con-clase/particulas.cpp`.
 */
import { f32 } from './binario32.ts';
import {
  calcularFuerzas,
  CONSTANTES_P,
  crearEstadoInicial,
  huellaCanonico,
  ordenarPorCeldas,
  rebotar,
  repetir,
  type EstadoCaja,
  type Fuerza,
  type Particula,
  type Rejilla,
} from './modelo.ts';

/**
 * Lo que distingue a una clase. Los cuatro números son fracciones con denominador potencia de dos, que un
 * `float` guarda sin redondear.
 */
export interface ReglaDeClase {
  readonly nombre: string;
  readonly descripcion: string;
  /** Aceleración hacia abajo. Con un valor negativo, sube. */
  readonly gravedad: number;
  /** Por cuánto se multiplica la velocidad en cada paso. Con 1, el aire no frena. */
  readonly arrastre: number;
  /** Qué parte de la velocidad conserva al dar en una pared. */
  readonly restitucion: number;
  /** Por cuánto se multiplica lo que la empujan sus vecinas. Con 1/4 es como si pesara el cuádruple. */
  readonly escalaFuerza: number;
}

export const REGLAS_DE_CLASE = {
  chispa: {
    nombre: 'Chispa',
    descripcion: 'La partícula del modelo: cae con la gravedad de siempre y rebota sin perder velocidad.',
    gravedad: CONSTANTES_P.GRAVEDAD,
    arrastre: 1,
    restitucion: 1,
    escalaFuerza: 1,
  },
  humo: {
    nombre: 'Humo',
    descripcion: 'Sube despacio, el aire lo frena y, al dar en una pared, pierde la mitad de la velocidad.',
    gravedad: -1 / 2,
    arrastre: 127 / 128,
    restitucion: 1 / 2,
    escalaFuerza: 1,
  },
  metralla: {
    nombre: 'Metralla',
    descripcion: 'Cae cuatro veces más deprisa que una chispa y sus vecinas la desvían la cuarta parte.',
    gravedad: 4,
    arrastre: 1,
    restitucion: 3 / 4,
    escalaFuerza: 1 / 4,
  },
  brasa: {
    nombre: 'Brasa',
    descripcion: 'Cae despacio, con un poco de freno, y casi no pierde velocidad al rebotar.',
    gravedad: 1 / 4,
    arrastre: 255 / 256,
    restitucion: 7 / 8,
    escalaFuerza: 1 / 2,
  },
} as const satisfies Readonly<Record<string, ReglaDeClase>>;

export type ClaseDeParticula = keyof typeof REGLAS_DE_CLASE;

/** Las tres del laboratorio 10, en el orden en que se reparten. La brasa es la cuarta, la que se añade. */
export const TRES_CLASES = ['chispa', 'humo', 'metralla'] as const satisfies readonly ClaseDeParticula[];
export const CUATRO_CLASES = [...TRES_CLASES, 'brasa'] as const satisfies readonly ClaseDeParticula[];

export interface ParticulaConClase extends Particula {
  readonly clase: ClaseDeParticula;
}

export interface CajaConClases extends Omit<EstadoCaja, 'particulas' | 'rejilla'> {
  readonly clases: readonly ClaseDeParticula[];
  /** Si es falso, las partículas se atraviesan y no hace falta rejilla. */
  readonly conFuerzas: boolean;
  readonly particulas: readonly ParticulaConClase[];
  readonly rejilla: Rejilla<ParticulaConClase> | null;
}

export interface ConfiguracionConClases {
  readonly cuantas: number;
  readonly semilla: number;
  /** Se reparten por turnos: la partícula `id` es de la clase `id % clases.length`. */
  readonly clases: readonly [ClaseDeParticula, ...ClaseDeParticula[]];
  readonly conFuerzas: boolean;
}

/** Las mismas posiciones y velocidades que `crearEstadoInicial`, con una clase para cada partícula. */
export function crearCajaConClases({
  cuantas,
  semilla,
  clases,
  conFuerzas,
}: ConfiguracionConClases): CajaConClases {
  const base = crearEstadoInicial(cuantas, semilla);
  const particulas = base.particulas.map((p) => ({ ...p, clase: clases[p.id % clases.length] ?? clases[0] }));
  return { ...base, clases, conFuerzas, particulas, rejilla: null };
}

function moverEje(
  x: number,
  velocidad: number,
  aceleracion: number,
  regla: ReglaDeClase,
  lado: number,
): { readonly x: number; readonly v: number } {
  const v = f32(f32(velocidad + f32(aceleracion * CONSTANTES_P.DT)) * regla.arrastre);
  const eje = rebotar(f32(x + f32(v * CONSTANTES_P.DT)), v, lado);
  return eje.reboto ? { x: eje.x, v: f32(eje.v * regla.restitucion) } : eje;
}

/** Como `integrar`, con los cuatro números de su clase. Con los de la chispa hace las mismas cuentas. */
export function integrarConClase(
  { sobre: p, fx, fy }: Fuerza<ParticulaConClase>,
  lado: number,
): ParticulaConClase {
  const regla = REGLAS_DE_CLASE[p.clase];
  const enX = moverEje(p.x, p.vx, f32(fx * regla.escalaFuerza), regla, lado);
  const enY = moverEje(p.y, p.vy, f32(f32(fy * regla.escalaFuerza) - regla.gravedad), regla, lado);
  return { ...p, x: enX.x, y: enY.x, vx: enX.v, vy: enY.v };
}

function fuerzasDeLaCaja(caja: CajaConClases): {
  readonly rejilla: Rejilla<ParticulaConClase> | null;
  readonly fuerzas: readonly Fuerza<ParticulaConClase>[];
} {
  if (!caja.conFuerzas) {
    return { rejilla: null, fuerzas: caja.particulas.map((sobre) => ({ sobre, fx: 0, fy: 0 })) };
  }
  const rejilla = ordenarPorCeldas(caja.particulas, caja.celdasPorLado);
  return { rejilla, fuerzas: calcularFuerzas(rejilla) };
}

/** Un paso que mira la clase de cada partícula al llegar a ella, como los objetos con método virtual. */
export function avanzarConClases(caja: CajaConClases): CajaConClases {
  const { rejilla, fuerzas } = fuerzasDeLaCaja(caja);
  const particulas = fuerzas.map((fuerza) => integrarConClase(fuerza, caja.lado));
  return { ...caja, paso: caja.paso + 1, particulas, rejilla };
}

/**
 * Un paso que mueve primero todas las de una clase y después todas las de la siguiente, como los arrays por
 * clase y los ECS.
 *
 * Al acabar, cada partícula vuelve al sitio que tenía. Si se quedasen agrupadas por clase, el reparto en
 * celdas del paso siguiente las encontraría en otro orden, sumaría las mismas fuerzas en otro orden y la
 * huella ya no sería la misma.
 */
export function avanzarPorClases(caja: CajaConClases): CajaConClases {
  const { rejilla, fuerzas } = fuerzasDeLaCaja(caja);
  const enSuSitio = fuerzas.map((fuerza, sitio) => ({ fuerza, sitio }));
  const particulas = [...new Set(caja.clases)]
    .flatMap((clase) => enSuSitio.filter(({ fuerza }) => fuerza.sobre.clase === clase))
    .map(({ fuerza, sitio }) => ({ movida: integrarConClase(fuerza, caja.lado), sitio }))
    .toSorted((a, b) => a.sitio - b.sitio)
    .map(({ movida }) => movida);
  return { ...caja, paso: caja.paso + 1, particulas, rejilla };
}

export function huellaConClases(caja: CajaConClases, pasos: number): string {
  return huellaCanonico(repetir(caja, pasos, avanzarConClases).particulas);
}
