/**
 * Estado ligero y operaciones puras para la isla `CajaDeParticulas`.
 *
 * Para cajas pequeñas (hasta 512 partículas) conserva la rejilla completa de `modelo.ts` con
 * histograma, prefijos y carriles SIMD. Para cajas grandes (hasta 10.000 partículas) trabaja sobre
 * búferes binarios `DataView` con exactamente el mismo redondeo binario32 y la misma huella SHA-256.
 */
import { crearAzar } from '#dominio/azar/azar.ts';
import {
  avanzar,
  avanzarTerceraLey,
  avanzarTodosLosPares,
  celdaDe,
  celdasPorLadoDe,
  CONSTANTES_P,
  crearEstadoInicial,
  hexDeFloat,
  huellaCanonico,
  ladoDeCaja,
  partirBitsFloat32,
  simularCarrilesSimd,
  uniforme,
  type BloqueSimd,
  type DesgloseFloat32,
  type EstadoCaja,
  type IdVersionP,
  type Particula,
} from '#dominio/particulas/modelo.ts';
import { sha256Ascii } from '#dominio/particulas/sha256.ts';

const f32 = Math.fround;
const LIMITE_DETALLE = 512;

export interface BuferesPlanos {
  readonly id: DataView;
  readonly x: DataView;
  readonly y: DataView;
  readonly vx: DataView;
  readonly vy: DataView;
  readonly inicio: DataView | null;
}

export interface SesionCaja {
  readonly cuantas: number;
  readonly lado: number;
  readonly celdasPorLado: number;
  readonly semilla: number;
  readonly paso: number;
  readonly version: IdVersionP;
  readonly huella: string;
  readonly detallada: EstadoCaja | null;
  readonly planos: BuferesPlanos | null;
}

export interface InspeccionParticula {
  readonly id: number;
  readonly celda: number;
  readonly cx: number;
  readonly cy: number;
  readonly valorX: number;
  readonly valorY: number;
  readonly valorVx: number;
  readonly valorVy: number;
  readonly x: DesgloseFloat32;
  readonly y: DesgloseFloat32;
  readonly vx: DesgloseFloat32;
  readonly vy: DesgloseFloat32;
  readonly lineaCanonica: string;
  readonly bloquesSimd: readonly BloqueSimd[];
}

export interface PuntoSvg {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}

function huellaDesdePlanos(cuantas: number, p: BuferesPlanos): string {
  const porId = new DataView(new ArrayBuffer(cuantas * 4));
  for (let i = 0; i < cuantas; i += 1) {
    porId.setInt32(p.id.getUint32(i * 4, true) * 4, i, true);
  }
  const lineas: string[] = [];
  for (let k = 0; k < cuantas; k += 1) {
    const i = porId.getInt32(k * 4, true);
    const id = p.id.getUint32(i * 4, true);
    const x = p.x.getFloat32(i * 4, true);
    const y = p.y.getFloat32(i * 4, true);
    const vx = p.vx.getFloat32(i * 4, true);
    const vy = p.vy.getFloat32(i * 4, true);
    lineas.push(`${id} ${hexDeFloat(x)} ${hexDeFloat(y)} ${hexDeFloat(vx)} ${hexDeFloat(vy)}\n`);
  }
  return sha256Ascii(lineas.join(''));
}

function crearPlanosIniciales(cuantas: number, semilla: number, lado: number): BuferesPlanos {
  const id = new DataView(new ArrayBuffer(cuantas * 4));
  const x = new DataView(new ArrayBuffer(cuantas * 4));
  const y = new DataView(new ArrayBuffer(cuantas * 4));
  const vx = new DataView(new ArrayBuffer(cuantas * 4));
  const vy = new DataView(new ArrayBuffer(cuantas * 4));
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
  return { id, x, y, vx, vy, inicio: null };
}

function avanzarPlanos(
  cuantas: number,
  lado: number,
  celdasPorLado: number,
  antes: BuferesPlanos,
): BuferesPlanos {
  const totalCeldas = celdasPorLado * celdasPorLado;
  const ultima = celdasPorLado - 1;
  const dosLado = f32(lado + lado);

  const celda = new DataView(new ArrayBuffer(cuantas * 4));
  const inicio = new DataView(new ArrayBuffer((totalCeldas + 1) * 4));
  const libre = new DataView(new ArrayBuffer(totalCeldas * 4));
  const id2 = new DataView(new ArrayBuffer(cuantas * 4));
  const x2 = new DataView(new ArrayBuffer(cuantas * 4));
  const y2 = new DataView(new ArrayBuffer(cuantas * 4));
  const vx2 = new DataView(new ArrayBuffer(cuantas * 4));
  const vy2 = new DataView(new ArrayBuffer(cuantas * 4));

  for (let i = 0; i < cuantas; i += 1) {
    let cx = Math.trunc(antes.x.getFloat32(i * 4, true));
    let cy = Math.trunc(antes.y.getFloat32(i * 4, true));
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
    id2.setUint32(d * 4, antes.id.getUint32(i * 4, true), true);
    x2.setFloat32(d * 4, antes.x.getFloat32(i * 4, true), true);
    y2.setFloat32(d * 4, antes.y.getFloat32(i * 4, true), true);
    vx2.setFloat32(d * 4, antes.vx.getFloat32(i * 4, true), true);
    vy2.setFloat32(d * 4, antes.vy.getFloat32(i * 4, true), true);
  }

  const fx = new DataView(new ArrayBuffer(cuantas * 4));
  const fy = new DataView(new ArrayBuffer(cuantas * 4));
  for (let c = 0; c < totalCeldas; c += 1) {
    const cx = c % celdasPorLado;
    const cy = Math.floor(c / celdasPorLado);
    const desde = inicio.getInt32(c * 4, true);
    const hasta = inicio.getInt32((c + 1) * 4, true);
    for (let i = desde; i < hasta; i += 1) {
      const ax = x2.getFloat32(i * 4, true);
      const ay = y2.getFloat32(i * 4, true);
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
            const ddx = f32(ax - x2.getFloat32(j * 4, true));
            const ddy = f32(ay - y2.getFloat32(j * 4, true));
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
    let vxi = f32(vx2.getFloat32(i * 4, true) + f32(fx.getFloat32(i * 4, true) * CONSTANTES_P.DT));
    let vyi = f32(
      vy2.getFloat32(i * 4, true) +
        f32(f32(fy.getFloat32(i * 4, true) - CONSTANTES_P.GRAVEDAD) * CONSTANTES_P.DT),
    );
    let xi = f32(x2.getFloat32(i * 4, true) + f32(vxi * CONSTANTES_P.DT));
    let yi = f32(y2.getFloat32(i * 4, true) + f32(vyi * CONSTANTES_P.DT));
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
    x2.setFloat32(i * 4, xi, true);
    y2.setFloat32(i * 4, yi, true);
    vx2.setFloat32(i * 4, vxi, true);
    vy2.setFloat32(i * 4, vyi, true);
  }

  return { id: id2, x: x2, y: y2, vx: vx2, vy: vy2, inicio };
}

/** Inicia una sesión interactiva para `cuantas` partículas (1 a 10.000). */
export function crearSesionCaja(cuantas: number, semilla: number, version: IdVersionP): SesionCaja {
  const n = Math.max(1, Math.min(10_000, Math.trunc(cuantas)));
  if (n <= LIMITE_DETALLE) {
    const detallada = crearEstadoInicial(n, semilla);
    return {
      cuantas: n,
      lado: detallada.lado,
      celdasPorLado: detallada.celdasPorLado,
      semilla,
      paso: 0,
      version,
      huella: huellaCanonico(detallada.particulas),
      detallada,
      planos: null,
    };
  }
  const lado = ladoDeCaja(n);
  const celdasPorLado = celdasPorLadoDe(lado);
  const planos = crearPlanosIniciales(n, semilla, lado);
  return {
    cuantas: n,
    lado,
    celdasPorLado,
    semilla,
    paso: 0,
    version,
    huella: huellaDesdePlanos(n, planos),
    detallada: null,
    planos,
  };
}

/** Avanza un paso manteniendo exactitud bit a bit. */
export function avanzarSesion(sesion: SesionCaja): SesionCaja {
  if (sesion.detallada !== null) {
    const siguiente =
      sesion.version === 'P0'
        ? avanzarTodosLosPares(sesion.detallada)
        : sesion.version === 'P10'
          ? avanzarTerceraLey(sesion.detallada)
          : avanzar(sesion.detallada);
    return {
      ...sesion,
      paso: siguiente.paso,
      huella: huellaCanonico(siguiente.particulas),
      detallada: siguiente,
    };
  }
  if (sesion.planos === null) return sesion;
  const planos = avanzarPlanos(sesion.cuantas, sesion.lado, sesion.celdasPorLado, sesion.planos);
  return {
    ...sesion,
    paso: sesion.paso + 1,
    huella: huellaDesdePlanos(sesion.cuantas, planos),
    planos,
  };
}

function encontrarParticula(sesion: SesionCaja, idBuscado: number): Particula | null {
  if (sesion.detallada !== null) {
    return sesion.detallada.particulas.find((p) => p.id === idBuscado) ?? null;
  }
  if (sesion.planos === null) return null;
  const p = sesion.planos;
  for (let i = 0; i < sesion.cuantas; i += 1) {
    if (p.id.getUint32(i * 4, true) === idBuscado) {
      return {
        id: idBuscado,
        x: p.x.getFloat32(i * 4, true),
        y: p.y.getFloat32(i * 4, true),
        vx: p.vx.getFloat32(i * 4, true),
        vy: p.vy.getFloat32(i * 4, true),
      };
    }
  }
  return null;
}

/** Extrae celda, bytes IEEE 754, línea canónica y bloques SIMD de la partícula `idBuscado`. */
export function inspeccionarParticula(sesion: SesionCaja, idBuscado: number): InspeccionParticula | null {
  const p = encontrarParticula(sesion, idBuscado);
  if (p === null) return null;
  const c = celdaDe(p.x, p.y, sesion.celdasPorLado);
  const cx = c % sesion.celdasPorLado;
  const cy = Math.floor(c / sesion.celdasPorLado);
  const bx = partirBitsFloat32(p.x);
  const by = partirBitsFloat32(p.y);
  const bvx = partirBitsFloat32(p.vx);
  const bvy = partirBitsFloat32(p.vy);
  const rejilla = sesion.detallada?.rejilla ?? null;
  const bloquesSimd =
    rejilla === null ? [] : simularCarrilesSimd(rejilla.ordenadas, rejilla.inicio, sesion.celdasPorLado, c);

  return {
    id: p.id,
    celda: c,
    cx,
    cy,
    valorX: p.x,
    valorY: p.y,
    valorVx: p.vx,
    valorVy: p.vy,
    x: bx,
    y: by,
    vx: bvx,
    vy: bvy,
    lineaCanonica: `${p.id} ${bx.hex} ${by.hex} ${bvx.hex} ${bvy.hex}`,
    bloquesSimd,
  };
}

/** Busca el identificador de la partícula más cercana al punto `(x, y)` dentro de `radioMaximo`. */
export function buscarParticulaMasCercana(
  sesion: SesionCaja,
  x: number,
  y: number,
  radioMaximo: number,
): number | null {
  let mejorId: number | null = null;
  let mejorD2 = radioMaximo * radioMaximo;

  if (sesion.detallada !== null) {
    for (const p of sesion.detallada.particulas) {
      const dx = p.x - x;
      const dy = p.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= mejorD2) {
        mejorD2 = d2;
        mejorId = p.id;
      }
    }
    return mejorId;
  }

  if (sesion.planos === null) return null;
  const p = sesion.planos;
  for (let i = 0; i < sesion.cuantas; i += 1) {
    const dx = p.x.getFloat32(i * 4, true) - x;
    const dy = p.y.getFloat32(i * 4, true) - y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= mejorD2) {
      mejorD2 = d2;
      mejorId = p.id.getUint32(i * 4, true);
    }
  }
  return mejorId;
}

/** Devuelve hasta `maximo` puntos deterministas para el fotograma estático en SVG e impresión. */
export function muestrasParaSvg(sesion: SesionCaja, maximo = 256): readonly PuntoSvg[] {
  if (sesion.detallada !== null) {
    const salto = Math.max(1, Math.ceil(sesion.detallada.particulas.length / maximo));
    const lista: PuntoSvg[] = [];
    for (let i = 0; i < sesion.detallada.particulas.length; i += salto) {
      const p = sesion.detallada.particulas[i];
      if (p !== undefined) lista.push({ id: p.id, x: p.x, y: p.y, vx: p.vx, vy: p.vy });
    }
    return lista;
  }
  if (sesion.planos === null) return [];
  const p = sesion.planos;
  const salto = Math.max(1, Math.ceil(sesion.cuantas / maximo));
  const lista: PuntoSvg[] = [];
  for (let i = 0; i < sesion.cuantas; i += salto) {
    lista.push({
      id: p.id.getUint32(i * 4, true),
      x: p.x.getFloat32(i * 4, true),
      y: p.y.getFloat32(i * 4, true),
      vx: p.vx.getFloat32(i * 4, true),
      vy: p.vy.getFloat32(i * 4, true),
    });
  }
  return lista;
}
