/**
 * Modelo cerrado de la simulación de partículas «P».
 *
 * Reproduce bit a bit la versión de referencia en C (`ejemplos/particulas/modelo/particulas.c`),
 * las versiones de CPU P1–P9 compiladas con `-ffp-contract=off` y la versión de GPU compilada con
 * `--fmad=false`. Cada operación aritmética redondea explícitamente a binario32 con `Math.fround`,
 * que en IEEE 754 coincide con el redondeo único de `float` para suma, resta, producto y raíz
 * cuadrada porque los 53 bits de binario64 cumplen q >= 2p + 2 frente a los 24 bits de binario32.
 */
import { crearAzar, tirarReal, type Azar, type Tirada } from '#dominio/azar/azar.ts';
import { sha256Ascii } from './sha256.ts';

const f32 = Math.fround;
const DOS_A_LA_24 = 16_777_216;
const UNIDAD_DE_REDONDEO_F32 = 2 ** -24;

export const CONSTANTES_P = {
  /** Partículas por unidad de superficie: al cambiar N, el lado crece y la densidad se mantiene. */
  DENSIDAD: 4,
  /** Intensidad de la repulsión polinómica entre partículas a distancia menor que el radio de corte. */
  RIGIDEZ: 64,
  /** Aceleración constante hacia abajo. */
  GRAVEDAD: 1,
  /** Paso de tiempo fijo: 2⁻⁷, exacto en binario32. */
  DT: 1 / 128,
  /** Distancia máxima de interacción y lado mínimo de cada celda de la rejilla. */
  RADIO_DE_CORTE: 1,
  /** Hasta 2²⁴, convertir el número de partículas a `float` es exacto. */
  MAXIMO: 1 << 24,
} as const;

export type IdVersionP = 'P0' | 'P1' | 'P1p' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8' | 'P9' | 'P10';

export type EquivalenciaP = 'oraculo' | 'tolerancia' | 'exacta';

export interface DescripcionVersionP {
  readonly id: IdVersionP;
  readonly nombre: string;
  readonly queCambia: string;
  readonly equivalencia: EquivalenciaP;
  readonly carpetaEjemplo: string;
}

export const VERSIONES_P: readonly DescripcionVersionP[] = [
  {
    id: 'P0',
    nombre: 'Ingenua (todos los pares)',
    queCambia: 'AoS en vector contiguo y doble bucle O(N²) con prueba de corte',
    equivalencia: 'oraculo',
    carpetaEjemplo: 'particulas/p0-ingenua',
  },
  {
    id: 'P1',
    nombre: 'Rejilla uniforme',
    queCambia: 'Histograma, suma de prefijos exclusiva, reparto estable y 9 celdas vecinas en orden fijo',
    equivalencia: 'tolerancia',
    carpetaEjemplo: 'particulas/p1-rejilla',
  },
  {
    id: 'P1p',
    nombre: 'Punteros dispersos (desvío)',
    queCambia: 'Un puntero por partícula en el montón para medir la persecución de punteros',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p1p-punteros',
  },
  {
    id: 'P2',
    nombre: 'Caliente y frío',
    queCambia: 'Los campos fríos (color, edad y relleno) salen a un array aparte',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p2-caliente-frio',
  },
  {
    id: 'P3',
    nombre: 'Estructura de arrays (SoA)',
    queCambia: 'Un array alineado a 64 B por cada campo caliente',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p3-soa',
  },
  {
    id: 'P4',
    nombre: 'Sin saltos',
    queCambia: 'Corte y paredes con selección del acumulador en lugar de ramas condicionales',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p4-sin-saltos',
  },
  {
    id: 'P5',
    nombre: 'Autovectorizada',
    queCambia: 'Bucle interior sobre i con __restrict y difusión de cada vecina j para -O3 -march=znver4',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p5-autovectorizada',
  },
  {
    id: 'P6',
    nombre: 'SIMD explícito (AVX-512)',
    queCambia: 'Intrínsecos de 16 carriles con máscaras de escritura para cola y propia partícula',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p6-simd',
  },
  {
    id: 'P7',
    nombre: 'AoSoA en bloques de 16',
    queCambia: 'Bloques alineados de 16 partículas: un registro zmm por campo y bloque',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p7-aosoa',
  },
  {
    id: 'P8',
    nombre: 'Paralela en 8 núcleos',
    queCambia: 'Franjas de celdas con histogramas por hilo y reparto estable determinista',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p8-paralela',
  },
  {
    id: 'P9',
    nombre: 'Paralela + SIMD',
    queCambia: 'Rejilla paralela de P8 con el núcleo AVX-512 enmascarado de P6',
    equivalencia: 'exacta',
    carpetaEjemplo: 'particulas/p9-paralela-simd',
  },
  {
    id: 'P10',
    nombre: 'Tercera ley (desvío)',
    queCambia: 'Evalúa cada par una sola vez y suma +f a i y -f a j; cambia el orden de las sumas',
    equivalencia: 'tolerancia',
    carpetaEjemplo: 'particulas/p10-tercera-ley',
  },
];

export interface Particula {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}

export interface Rejilla {
  readonly celdasPorLado: number;
  readonly celdaDeParticula: readonly number[];
  readonly histograma: readonly number[];
  readonly inicio: readonly number[];
  readonly ordenadas: readonly Particula[];
}

export interface EstadoCaja {
  readonly cuantas: number;
  readonly lado: number;
  readonly celdasPorLado: number;
  readonly semilla: number;
  readonly paso: number;
  readonly particulas: readonly Particula[];
  readonly rejilla: Rejilla | null;
}

export interface DesgloseFloat32 {
  readonly signo: 0 | 1;
  readonly exponente: number;
  readonly mantisa: number;
  readonly bits: number;
  readonly hex: string;
}

export interface ResultadoEmpuje {
  readonly fx: number;
  readonly fy: number;
  readonly interactua: boolean;
  readonly r2: number;
}

export interface ResultadoRebote {
  readonly x: number;
  readonly v: number;
  readonly reboto: boolean;
}

export interface ResultadoFuerzas {
  readonly fx: readonly number[];
  readonly fy: readonly number[];
  readonly paresRevisados: number;
  readonly paresActivos: number;
}

export interface Comparacion {
  readonly igualesBitABit: boolean;
  readonly particulasDistintas: number;
  readonly componentesDistintas: number;
  readonly maximaDiferenciaPosicion: number;
  readonly maximaDiferenciaVelocidad: number;
}

export interface EvaluacionVecinaSimd {
  readonly indiceVecina: number;
  readonly idVecina: number;
  readonly mascaraActiva: readonly boolean[];
}

export interface BloqueSimd {
  readonly ancho: number;
  readonly inicio: number;
  readonly carrilesValidos: number;
  readonly idsCarril: readonly (number | null)[];
  readonly vecinas: readonly EvaluacionVecinaSimd[];
}

export interface ResultadoSimulacionRapida {
  readonly estado: EstadoCaja;
  readonly huella: string;
}

const BUFER_FLOAT = new ArrayBuffer(4);
const VISTA_FLOAT = new DataView(BUFER_FLOAT);

/** Patrón exacto de 32 bits IEEE 754 de un `float`, como entero sin signo. */
export function bitsDeFloat(valor: number): number {
  VISTA_FLOAT.setFloat32(0, valor, true);
  return VISTA_FLOAT.getUint32(0, true);
}

/** Los 32 bits del `float` en ocho cifras hexadecimales minúsculas. */
export function hexDeFloat(valor: number): string {
  return bitsDeFloat(valor).toString(16).padStart(8, '0');
}

/** Separa signo, exponente sesgado y mantisa de un binario32. */
export function partirBitsFloat32(valor: number): DesgloseFloat32 {
  const bits = bitsDeFloat(valor);
  return {
    signo: bits >>> 31 === 1 ? 1 : 0,
    exponente: (bits >>> 23) & 0xff,
    mantisa: bits & 0x7fffff,
    bits,
    hex: bits.toString(16).padStart(8, '0'),
  };
}

/** Lado L = sqrtf((float)cuantas / DENSIDAD) en binario32. */
export function ladoDeCaja(cuantas: number): number {
  return f32(Math.sqrt(f32(f32(cuantas) / CONSTANTES_P.DENSIDAD)));
}

/** Número de celdas por lado: al menos 1 y cada celda mide al menos 1 (el radio de corte). */
export function celdasPorLadoDe(lado: number): number {
  const entero = Math.trunc(lado);
  return entero > 0 ? entero : 1;
}

/** Índice de celda para una posición (x, y) en la rejilla de `celdasPorLado × celdasPorLado`. */
export function celdaDe(x: number, y: number, celdasPorLado: number): number {
  const ultima = celdasPorLado - 1;
  let cx = Math.trunc(x);
  let cy = Math.trunc(y);
  if (cx < 0) cx = 0;
  if (cy < 0) cy = 0;
  if (cx > ultima) cx = ultima;
  if (cy > ultima) cy = ultima;
  return cy * celdasPorLado + cx;
}

/**
 * Un `float` uniforme en [0, 1) usando los 24 bits altos de `mulberry32` divididos entre 2²⁴.
 * Coincide bit a bit con `(float)(mulberry32(&estado) >> 8) / 16777216.0f` en C.
 */
export function uniforme(azar: Azar): Tirada<number> {
  const { valor, azar: siguiente } = tirarReal(azar);
  const altos24 = Math.floor(valor * DOS_A_LA_24);
  return { valor: f32(altos24 / DOS_A_LA_24), azar: siguiente };
}

function validarParametros(cuantas: number, semilla: number): void {
  if (!Number.isInteger(cuantas) || cuantas < 1 || cuantas > CONSTANTES_P.MAXIMO) {
    throw new RangeError(
      `El número de partículas debe ser entero entre 1 y ${CONSTANTES_P.MAXIMO} (recibido ${cuantas})`,
    );
  }
  if (!Number.isInteger(semilla) || semilla < 0 || semilla > 0xffff_ffff) {
    throw new RangeError(`La semilla debe ser entero sin signo de 32 bits (recibido ${semilla})`);
  }
}

function validarPasos(pasos: number): void {
  if (!Number.isInteger(pasos) || pasos < 0) {
    throw new RangeError(`El número de pasos debe ser un entero no negativo (recibido ${pasos})`);
  }
}

/** Llena la caja en el orden canónico: cuatro tiradas por partícula (x, y, vx, vy). */
export function crearEstadoInicial(cuantas: number, semilla: number): EstadoCaja {
  validarParametros(cuantas, semilla);
  const lado = ladoDeCaja(cuantas);
  const celdasPorLado = celdasPorLadoDe(lado);
  let azar = crearAzar(semilla);
  const particulas: Particula[] = [];

  for (let id = 0; id < cuantas; id += 1) {
    const tx = uniforme(azar);
    const ty = uniforme(tx.azar);
    const tvx = uniforme(ty.azar);
    const tvy = uniforme(tvx.azar);
    azar = tvy.azar;
    particulas.push({
      id,
      x: f32(tx.valor * lado),
      y: f32(ty.valor * lado),
      vx: f32(tvx.valor - 0.5),
      vy: f32(tvy.valor - 0.5),
    });
  }

  return { cuantas, lado, celdasPorLado, semilla, paso: 0, particulas, rejilla: null };
}

/** Ordenación por recuento estable: histograma, suma de prefijos exclusiva y reparto. */
export function ordenarPorCeldas(particulas: readonly Particula[], celdasPorLado: number): Rejilla {
  const totalCeldas = celdasPorLado * celdasPorLado;
  const n = particulas.length;
  const celdaVista = new DataView(new ArrayBuffer(n * 4));
  const histVista = new DataView(new ArrayBuffer(totalCeldas * 4));
  const inicioVista = new DataView(new ArrayBuffer((totalCeldas + 1) * 4));
  const libreVista = new DataView(new ArrayBuffer(totalCeldas * 4));

  for (const [i, p] of particulas.entries()) {
    const c = celdaDe(p.x, p.y, celdasPorLado);
    celdaVista.setInt32(i * 4, c, true);
    histVista.setInt32(c * 4, histVista.getInt32(c * 4, true) + 1, true);
  }

  let acumulado = 0;
  for (let c = 0; c < totalCeldas; c += 1) {
    inicioVista.setInt32(c * 4, acumulado, true);
    libreVista.setInt32(c * 4, acumulado, true);
    acumulado += histVista.getInt32(c * 4, true);
  }
  inicioVista.setInt32(totalCeldas * 4, acumulado, true);

  const ordenadas: Particula[] = [...particulas];
  for (const [i, p] of particulas.entries()) {
    const c = celdaVista.getInt32(i * 4, true);
    const destino = libreVista.getInt32(c * 4, true);
    ordenadas[destino] = p;
    libreVista.setInt32(c * 4, destino + 1, true);
  }

  const celdaDeParticula: number[] = [];
  for (let i = 0; i < n; i += 1) celdaDeParticula.push(celdaVista.getInt32(i * 4, true));
  const histograma: number[] = [];
  for (let c = 0; c < totalCeldas; c += 1) histograma.push(histVista.getInt32(c * 4, true));
  const inicio: number[] = [];
  for (let c = 0; c <= totalCeldas; c += 1) inicio.push(inicioVista.getInt32(c * 4, true));

  return { celdasPorLado, celdaDeParticula, histograma, inicio, ordenadas };
}

/** Repulsión polinómica que `b` ejerce sobre `a`, redondeando cada operación a binario32. */
export function empujar(a: Particula, b: Particula, fx: number, fy: number): ResultadoEmpuje {
  const dx = f32(a.x - b.x);
  const dy = f32(a.y - b.y);
  const r2 = f32(f32(dx * dx) + f32(dy * dy));
  if (r2 < CONSTANTES_P.RADIO_DE_CORTE) {
    const w = f32(1 - r2);
    const f = f32(f32(CONSTANTES_P.RIGIDEZ * w) * w);
    return {
      fx: f32(fx + f32(f * dx)),
      fy: f32(fy + f32(f * dy)),
      interactua: true,
      r2,
    };
  }
  return { fx, fy, interactua: false, r2 };
}

function vistaDeEnteros(lista: readonly number[]): DataView {
  const vista = new DataView(new ArrayBuffer(lista.length * 4));
  for (const [i, valor] of lista.entries()) vista.setInt32(i * 4, valor, true);
  return vista;
}

/**
 * Calcula las fuerzas sobre las partículas ya ordenadas por celda, recorriendo las 9 celdas vecinas
 * en orden fijo: filas de abajo arriba (`dy = -1, 0, 1`) y columnas de izquierda a derecha (`dx = -1, 0, 1`).
 */
export function calcularFuerzasRejilla(
  ordenadas: readonly Particula[],
  inicio: readonly number[],
  celdasPorLado: number,
): ResultadoFuerzas {
  const n = ordenadas.length;
  const inicioVista = vistaDeEnteros(inicio);
  const fxVista = new DataView(new ArrayBuffer(n * 4));
  const fyVista = new DataView(new ArrayBuffer(n * 4));
  let paresRevisados = 0;
  let paresActivos = 0;

  for (let c = 0; c < celdasPorLado * celdasPorLado; c += 1) {
    const cx = c % celdasPorLado;
    const cy = Math.floor(c / celdasPorLado);
    const desde = inicioVista.getInt32(c * 4, true);
    const hasta = inicioVista.getInt32((c + 1) * 4, true);
    const deCelda = ordenadas.slice(desde, hasta);

    for (const [despI, a] of deCelda.entries()) {
      const i = desde + despI;
      let fx = 0;
      let fy = 0;

      for (let dy = -1; dy <= 1; dy += 1) {
        const vy = cy + dy;
        if (vy < 0 || vy >= celdasPorLado) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const vx = cx + dx;
          if (vx < 0 || vx >= celdasPorLado) continue;
          const v = vy * celdasPorLado + vx;
          const vDesde = inicioVista.getInt32(v * 4, true);
          const vHasta = inicioVista.getInt32((v + 1) * 4, true);
          const vecinas = ordenadas.slice(vDesde, vHasta);
          for (const [despJ, b] of vecinas.entries()) {
            if (vDesde + despJ === i) continue;
            paresRevisados += 1;
            const res = empujar(a, b, fx, fy);
            fx = res.fx;
            fy = res.fy;
            if (res.interactua) paresActivos += 1;
          }
        }
      }

      fxVista.setFloat32(i * 4, fx, true);
      fyVista.setFloat32(i * 4, fy, true);
    }
  }

  const fxLista: number[] = [];
  const fyLista: number[] = [];
  for (let i = 0; i < n; i += 1) {
    fxLista.push(fxVista.getFloat32(i * 4, true));
    fyLista.push(fyVista.getFloat32(i * 4, true));
  }
  return { fx: fxLista, fy: fyLista, paresRevisados, paresActivos };
}

/** Rebote especular en las paredes 0 y `lado`, exacto en binario32. */
export function rebotar(x: number, v: number, lado: number): ResultadoRebote {
  let pos = f32(x);
  let vel = f32(v);
  let reboto = false;
  if (pos < 0) {
    pos = f32(-pos);
    vel = f32(-vel);
    reboto = true;
  }
  if (pos > lado) {
    pos = f32(f32(lado + lado) - pos);
    vel = f32(-vel);
    reboto = true;
  }
  return { x: pos, v: vel, reboto };
}

/** Integración de Euler semiimplícito con paso fijo `DT` y rebote en las cuatro paredes. */
export function integrar(
  ordenadas: readonly Particula[],
  fx: readonly number[],
  fy: readonly number[],
  lado: number,
): readonly Particula[] {
  const fxVista = new DataView(new ArrayBuffer(fx.length * 4));
  const fyVista = new DataView(new ArrayBuffer(fy.length * 4));
  for (const [i, valor] of fx.entries()) fxVista.setFloat32(i * 4, valor, true);
  for (const [i, valor] of fy.entries()) fyVista.setFloat32(i * 4, valor, true);

  const siguientes: Particula[] = [];
  for (const [i, p] of ordenadas.entries()) {
    const fxi = fxVista.getFloat32(i * 4, true);
    const fyi = fyVista.getFloat32(i * 4, true);
    const vxNueva = f32(p.vx + f32(fxi * CONSTANTES_P.DT));
    const vyNueva = f32(p.vy + f32(f32(fyi - CONSTANTES_P.GRAVEDAD) * CONSTANTES_P.DT));
    const xNueva = f32(p.x + f32(vxNueva * CONSTANTES_P.DT));
    const yNueva = f32(p.y + f32(vyNueva * CONSTANTES_P.DT));
    const rx = rebotar(xNueva, vxNueva, lado);
    const ry = rebotar(yNueva, vyNueva, lado);
    siguientes.push({ id: p.id, x: rx.x, y: ry.x, vx: rx.v, vy: ry.v });
  }
  return siguientes;
}

/** Avanza un paso del modelo canónico P1–P9 (rejilla uniforme + reparto estable + Euler semiimplícito). */
export function avanzar(estado: EstadoCaja): EstadoCaja {
  const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
  const { fx, fy } = calcularFuerzasRejilla(rejilla.ordenadas, rejilla.inicio, estado.celdasPorLado);
  const particulas = integrar(rejilla.ordenadas, fx, fy, estado.lado);
  return { ...estado, paso: estado.paso + 1, particulas, rejilla };
}

/** Avanza `pasos` pasos consecutivos del modelo canónico P1–P9. */
export function avanzarPasos(estado: EstadoCaja, pasos: number): EstadoCaja {
  validarPasos(pasos);
  let actual = estado;
  for (let k = 0; k < pasos; k += 1) actual = avanzar(actual);
  return actual;
}

/** Avanza un paso de P0 (todos los pares O(N²), sin rejilla): mismo conjunto de pares, otro orden de suma. */
export function avanzarTodosLosPares(estado: EstadoCaja): EstadoCaja {
  const fx: number[] = [];
  const fy: number[] = [];
  for (const [i, a] of estado.particulas.entries()) {
    let acumX = 0;
    let acumY = 0;
    for (const [j, b] of estado.particulas.entries()) {
      if (j === i) continue;
      const res = empujar(a, b, acumX, acumY);
      acumX = res.fx;
      acumY = res.fy;
    }
    fx.push(acumX);
    fy.push(acumY);
  }
  const particulas = integrar(estado.particulas, fx, fy, estado.lado);
  return { ...estado, paso: estado.paso + 1, particulas, rejilla: null };
}

/**
 * Avanza un paso de P10 (tercera ley de Newton): cada par `(i, j)` con `j > i` se calcula una vez y
 * suma `+f` a `i` y `-f` a `j`. Cambia el orden de las sumas y se compara con tolerancia frente a P1.
 */
export function avanzarTerceraLey(estado: EstadoCaja): EstadoCaja {
  const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
  const { ordenadas, inicio, celdasPorLado } = rejilla;
  const n = ordenadas.length;
  const inicioVista = vistaDeEnteros(inicio);
  const fxVista = new DataView(new ArrayBuffer(n * 4));
  const fyVista = new DataView(new ArrayBuffer(n * 4));

  for (let c = 0; c < celdasPorLado * celdasPorLado; c += 1) {
    const cx = c % celdasPorLado;
    const cy = Math.floor(c / celdasPorLado);
    const desde = inicioVista.getInt32(c * 4, true);
    const hasta = inicioVista.getInt32((c + 1) * 4, true);
    const deCelda = ordenadas.slice(desde, hasta);

    for (const [despI, a] of deCelda.entries()) {
      const i = desde + despI;
      for (let dy = -1; dy <= 1; dy += 1) {
        const vy = cy + dy;
        if (vy < 0 || vy >= celdasPorLado) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const vx = cx + dx;
          if (vx < 0 || vx >= celdasPorLado) continue;
          const v = vy * celdasPorLado + vx;
          const vDesde = inicioVista.getInt32(v * 4, true);
          const vHasta = inicioVista.getInt32((v + 1) * 4, true);
          const vecinas = ordenadas.slice(vDesde, vHasta);
          for (const [despJ, b] of vecinas.entries()) {
            const j = vDesde + despJ;
            if (j <= i) continue;
            const par = empujar(a, b, 0, 0);
            if (!par.interactua) continue;
            fxVista.setFloat32(i * 4, f32(fxVista.getFloat32(i * 4, true) + par.fx), true);
            fyVista.setFloat32(i * 4, f32(fyVista.getFloat32(i * 4, true) + par.fy), true);
            fxVista.setFloat32(j * 4, f32(fxVista.getFloat32(j * 4, true) - par.fx), true);
            fyVista.setFloat32(j * 4, f32(fyVista.getFloat32(j * 4, true) - par.fy), true);
          }
        }
      }
    }
  }

  const fx: number[] = [];
  const fy: number[] = [];
  for (let i = 0; i < n; i += 1) {
    fx.push(fxVista.getFloat32(i * 4, true));
    fy.push(fyVista.getFloat32(i * 4, true));
  }
  const particulas = integrar(ordenadas, fx, fy, estado.lado);
  return { ...estado, paso: estado.paso + 1, particulas, rejilla };
}

/**
 * Volcado canónico: una línea por partícula, en orden creciente de identificador, con el id en decimal
 * y los 32 bits exactos de x, y, vx y vy en hexadecimal.
 */
export function volcarCanonico(particulas: readonly Particula[]): string {
  const porId = [...particulas].sort((a, b) => a.id - b.id);
  let salida = '';
  for (const p of porId) {
    salida += `${p.id} ${hexDeFloat(p.x)} ${hexDeFloat(p.y)} ${hexDeFloat(p.vx)} ${hexDeFloat(p.vy)}\n`;
  }
  return salida;
}

/** Huella SHA-256 del volcado canónico. Idéntica en TS, C, C++ (P1–P9) y CUDA (--fmad=false). */
export function huellaCanonico(particulas: readonly Particula[]): string {
  return sha256Ascii(volcarCanonico(particulas));
}

/**
 * Cota del error de redondeo de una suma de `terminos` sumandos en binario32:
 * `γ_n · sumaAbsoluta`, con `γ_n = n·u / (1 - n·u)` y `u = 2⁻²⁴`.
 */
export function cotaSuma(terminos: number, sumaAbsoluta: number): number {
  if (!Number.isInteger(terminos) || terminos < 0) {
    throw new RangeError(`El número de términos debe ser un entero no negativo (recibido ${terminos})`);
  }
  if (terminos === 0) return 0;
  const nu = terminos * UNIDAD_DE_REDONDEO_F32;
  return (nu / (1 - nu)) * sumaAbsoluta;
}

/** Compara dos conjuntos de partículas emparejándolos por identificador, bit a bit y en magnitud. */
export function compararEstados(a: readonly Particula[], b: readonly Particula[]): Comparacion {
  const mapaB = new Map(b.map((p) => [p.id, p]));
  let particulasDistintas = 0;
  let componentesDistintas = 0;
  let maximaDiferenciaPosicion = 0;
  let maximaDiferenciaVelocidad = 0;

  for (const pa of a) {
    const pb = mapaB.get(pa.id);
    if (pb === undefined) {
      particulasDistintas += 1;
      componentesDistintas += 4;
      continue;
    }
    let distinta = false;
    const comps: readonly [number, number, boolean][] = [
      [pa.x, pb.x, true],
      [pa.y, pb.y, true],
      [pa.vx, pb.vx, false],
      [pa.vy, pb.vy, false],
    ];
    for (const [va, vb, esPosicion] of comps) {
      if (bitsDeFloat(va) !== bitsDeFloat(vb)) {
        componentesDistintas += 1;
        distinta = true;
      }
      const dif = Math.abs(va - vb);
      if (esPosicion) {
        if (dif > maximaDiferenciaPosicion) maximaDiferenciaPosicion = dif;
      } else if (dif > maximaDiferenciaVelocidad) {
        maximaDiferenciaVelocidad = dif;
      }
    }
    if (distinta) particulasDistintas += 1;
  }

  return {
    igualesBitABit: componentesDistintas === 0 && a.length === b.length,
    particulasDistintas,
    componentesDistintas,
    maximaDiferenciaPosicion,
    maximaDiferenciaVelocidad,
  };
}

/**
 * Conjunto ordenado de pares `(idA, idB)` con `r² < 1` calculado por fuerza bruta y por rejilla.
 * Sirve para comprobar que P1 revisa exactamente las mismas interacciones que P0.
 */
export function paresInteractuantes(
  particulas: readonly Particula[],
  rejilla: Rejilla,
): { readonly todos: readonly string[]; readonly porRejilla: readonly string[] } {
  const todos: string[] = [];
  for (const a of particulas) {
    for (const b of particulas) {
      if (a.id === b.id) continue;
      if (empujar(a, b, 0, 0).interactua) todos.push(`${a.id}->${b.id}`);
    }
  }
  todos.sort();

  const porRejilla: string[] = [];
  const { ordenadas, inicio, celdasPorLado } = rejilla;
  const inicioVista = vistaDeEnteros(inicio);
  for (let c = 0; c < celdasPorLado * celdasPorLado; c += 1) {
    const cx = c % celdasPorLado;
    const cy = Math.floor(c / celdasPorLado);
    const desde = inicioVista.getInt32(c * 4, true);
    const hasta = inicioVista.getInt32((c + 1) * 4, true);
    const deCelda = ordenadas.slice(desde, hasta);

    for (const [despI, a] of deCelda.entries()) {
      const i = desde + despI;
      for (let dy = -1; dy <= 1; dy += 1) {
        const vy = cy + dy;
        if (vy < 0 || vy >= celdasPorLado) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const vx = cx + dx;
          if (vx < 0 || vx >= celdasPorLado) continue;
          const v = vy * celdasPorLado + vx;
          const vDesde = inicioVista.getInt32(v * 4, true);
          const vHasta = inicioVista.getInt32((v + 1) * 4, true);
          const vecinas = ordenadas.slice(vDesde, vHasta);
          for (const [despJ, b] of vecinas.entries()) {
            if (vDesde + despJ === i) continue;
            if (empujar(a, b, 0, 0).interactua) porRejilla.push(`${a.id}->${b.id}`);
          }
        }
      }
    }
  }
  porRejilla.sort();

  return { todos, porRejilla };
}

/**
 * Calcula los bloques SIMD (por omisión 16 carriles AVX-512) que procesan una celda en P6/P9:
 * cada bloque carga hasta `ancho` partículas `i`, difunde cada vecina `j` de las 9 celdas vecinas
 * y enciende el carril solo si es válido (cola), `j != i` y `r² < 1`.
 */
export function simularCarrilesSimd(
  ordenadas: readonly Particula[],
  inicio: readonly number[],
  celdasPorLado: number,
  celda: number,
  ancho = 16,
): readonly BloqueSimd[] {
  const inicioVista = vistaDeEnteros(inicio);
  const desde = inicioVista.getInt32(celda * 4, true);
  const hasta = inicioVista.getInt32((celda + 1) * 4, true);
  if (desde >= hasta) return [];

  const cx = celda % celdasPorLado;
  const cy = Math.floor(celda / celdasPorLado);
  const bloques: BloqueSimd[] = [];

  for (let base = desde; base < hasta; base += ancho) {
    const carrilesValidos = Math.min(ancho, hasta - base);
    const tramo = ordenadas.slice(base, base + carrilesValidos);
    const idsCarril: (number | null)[] = Array.from({ length: ancho }, (_, k) => tramo[k]?.id ?? null);
    const vecinas: EvaluacionVecinaSimd[] = [];

    for (let dy = -1; dy <= 1; dy += 1) {
      const vy = cy + dy;
      if (vy < 0 || vy >= celdasPorLado) continue;
      for (let dx = -1; dx <= 1; dx += 1) {
        const vx = cx + dx;
        if (vx < 0 || vx >= celdasPorLado) continue;
        const v = vy * celdasPorLado + vx;
        const vDesde = inicioVista.getInt32(v * 4, true);
        const vHasta = inicioVista.getInt32((v + 1) * 4, true);
        const deVecina = ordenadas.slice(vDesde, vHasta);
        for (const [despJ, b] of deVecina.entries()) {
          const j = vDesde + despJ;
          const mascaraActiva: boolean[] = Array.from({ length: ancho }, (_, k) => {
            const a = tramo[k];
            if (a === undefined || base + k === j) return false;
            return empujar(a, b, 0, 0).interactua;
          });
          vecinas.push({ indiceVecina: j, idVecina: b.id, mascaraActiva });
        }
      }
    }

    bloques.push({ ancho, inicio: base, carrilesValidos, idsCarril, vecinas });
  }

  return bloques;
}

/**
 * Ejecuta `pasos` pasos del modelo P1–P9 sobre buffers binarios planos (sin asignar objetos en el
 * bucle interno), útil para miles de partículas en pruebas e interfaz. Bit a bit idéntico a `avanzarPasos`.
 */
export function simularRapido(cuantas: number, pasos: number, semilla: number): ResultadoSimulacionRapida {
  validarParametros(cuantas, semilla);
  validarPasos(pasos);

  const lado = ladoDeCaja(cuantas);
  const dosLado = f32(lado + lado);
  const celdasPorLado = celdasPorLadoDe(lado);
  const totalCeldas = celdasPorLado * celdasPorLado;
  const ultima = celdasPorLado - 1;

  let id = new DataView(new ArrayBuffer(cuantas * 4));
  let x = new DataView(new ArrayBuffer(cuantas * 4));
  let y = new DataView(new ArrayBuffer(cuantas * 4));
  let vx = new DataView(new ArrayBuffer(cuantas * 4));
  let vy = new DataView(new ArrayBuffer(cuantas * 4));

  let id2 = new DataView(new ArrayBuffer(cuantas * 4));
  let x2 = new DataView(new ArrayBuffer(cuantas * 4));
  let y2 = new DataView(new ArrayBuffer(cuantas * 4));
  let vx2 = new DataView(new ArrayBuffer(cuantas * 4));
  let vy2 = new DataView(new ArrayBuffer(cuantas * 4));

  const celda = new DataView(new ArrayBuffer(cuantas * 4));
  const inicio = new DataView(new ArrayBuffer((totalCeldas + 1) * 4));
  const libre = new DataView(new ArrayBuffer(totalCeldas * 4));
  const fx = new DataView(new ArrayBuffer(cuantas * 4));
  const fy = new DataView(new ArrayBuffer(cuantas * 4));

  let azar = crearAzar(semilla);
  for (let i = 0; i < cuantas; i += 1) {
    const tx = uniforme(azar);
    const ty = uniforme(tx.azar);
    const tvx = uniforme(ty.azar);
    const tvy = uniforme(tvx.azar);
    azar = tvy.azar;
    id.setUint32(i * 4, i, true);
    x.setFloat32(i * 4, f32(tx.valor * lado), true);
    y.setFloat32(i * 4, f32(ty.valor * lado), true);
    vx.setFloat32(i * 4, f32(tvx.valor - 0.5), true);
    vy.setFloat32(i * 4, f32(tvy.valor - 0.5), true);
  }

  for (let k = 0; k < pasos; k += 1) {
    for (let c = 0; c <= totalCeldas; c += 1) inicio.setInt32(c * 4, 0, true);
    for (let i = 0; i < cuantas; i += 1) {
      let cx = Math.trunc(x.getFloat32(i * 4, true));
      let cy = Math.trunc(y.getFloat32(i * 4, true));
      if (cx > ultima) cx = ultima;
      if (cy > ultima) cy = ultima;
      const c = cy * celdasPorLado + cx;
      celda.setInt32(i * 4, c, true);
      inicio.setInt32((c + 1) * 4, inicio.getInt32((c + 1) * 4, true) + 1, true);
    }
    for (let c = 0; c < totalCeldas; c += 1) {
      const acum = inicio.getInt32(c * 4, true);
      libre.setInt32(c * 4, acum, true);
      inicio.setInt32((c + 1) * 4, inicio.getInt32((c + 1) * 4, true) + acum, true);
    }
    for (let i = 0; i < cuantas; i += 1) {
      const c = celda.getInt32(i * 4, true);
      const d = libre.getInt32(c * 4, true);
      libre.setInt32(c * 4, d + 1, true);
      id2.setUint32(d * 4, id.getUint32(i * 4, true), true);
      x2.setFloat32(d * 4, x.getFloat32(i * 4, true), true);
      y2.setFloat32(d * 4, y.getFloat32(i * 4, true), true);
      vx2.setFloat32(d * 4, vx.getFloat32(i * 4, true), true);
      vy2.setFloat32(d * 4, vy.getFloat32(i * 4, true), true);
    }
    [id, id2] = [id2, id];
    [x, x2] = [x2, x];
    [y, y2] = [y2, y];
    [vx, vx2] = [vx2, vx];
    [vy, vy2] = [vy2, vy];

    for (let c = 0; c < totalCeldas; c += 1) {
      const cx = c % celdasPorLado;
      const cy = Math.floor(c / celdasPorLado);
      const desde = inicio.getInt32(c * 4, true);
      const hasta = inicio.getInt32((c + 1) * 4, true);
      for (let i = desde; i < hasta; i += 1) {
        const ax = x.getFloat32(i * 4, true);
        const ay = y.getFloat32(i * 4, true);
        let fxi = 0;
        let fyi = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          const vyC = cy + dy;
          if (vyC < 0 || vyC >= celdasPorLado) continue;
          for (let dx = -1; dx <= 1; dx += 1) {
            const vxC = cx + dx;
            if (vxC < 0 || vxC >= celdasPorLado) continue;
            const v = vyC * celdasPorLado + vxC;
            const vDesde = inicio.getInt32(v * 4, true);
            const vHasta = inicio.getInt32((v + 1) * 4, true);
            for (let j = vDesde; j < vHasta; j += 1) {
              if (j === i) continue;
              const ddx = f32(ax - x.getFloat32(j * 4, true));
              const ddy = f32(ay - y.getFloat32(j * 4, true));
              const r2 = f32(f32(ddx * ddx) + f32(ddy * ddy));
              if (r2 < 1) {
                const w = f32(1 - r2);
                const f = f32(f32(CONSTANTES_P.RIGIDEZ * w) * w);
                fxi = f32(fxi + f32(f * ddx));
                fyi = f32(fyi + f32(f * ddy));
              }
            }
          }
        }
        fx.setFloat32(i * 4, fxi, true);
        fy.setFloat32(i * 4, fyi, true);
      }
    }

    for (let i = 0; i < cuantas; i += 1) {
      let vxi = f32(vx.getFloat32(i * 4, true) + f32(fx.getFloat32(i * 4, true) * CONSTANTES_P.DT));
      let vyi = f32(
        vy.getFloat32(i * 4, true) +
          f32(f32(fy.getFloat32(i * 4, true) - CONSTANTES_P.GRAVEDAD) * CONSTANTES_P.DT),
      );
      let xi = f32(x.getFloat32(i * 4, true) + f32(vxi * CONSTANTES_P.DT));
      let yi = f32(y.getFloat32(i * 4, true) + f32(vyi * CONSTANTES_P.DT));
      if (xi < 0) {
        xi = f32(-xi);
        vxi = f32(-vxi);
      }
      if (xi > lado) {
        xi = f32(dosLado - xi);
        vxi = f32(-vxi);
      }
      if (yi < 0) {
        yi = f32(-yi);
        vyi = f32(-vyi);
      }
      if (yi > lado) {
        yi = f32(dosLado - yi);
        vyi = f32(-vyi);
      }
      x.setFloat32(i * 4, xi, true);
      y.setFloat32(i * 4, yi, true);
      vx.setFloat32(i * 4, vxi, true);
      vy.setFloat32(i * 4, vyi, true);
    }
  }

  const particulas: Particula[] = [];
  for (let i = 0; i < cuantas; i += 1) {
    particulas.push({
      id: id.getUint32(i * 4, true),
      x: x.getFloat32(i * 4, true),
      y: y.getFloat32(i * 4, true),
      vx: vx.getFloat32(i * 4, true),
      vy: vy.getFloat32(i * 4, true),
    });
  }

  return {
    estado: { cuantas, lado, celdasPorLado, semilla, paso: pasos, particulas, rejilla: null },
    huella: huellaCanonico(particulas),
  };
}
