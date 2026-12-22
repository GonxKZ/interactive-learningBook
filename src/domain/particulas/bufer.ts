/**
 * El modelo sobre memoria plana: una columna por campo, como en la versión P3, y sin crear un solo objeto
 * por paso. Hace las mismas cuentas que `modelo.ts` en el mismo orden, da los mismos bits y mueve diez mil
 * partículas en unos milisegundos.
 *
 * Al contrario que el resto del dominio, el búfer cambia al avanzar. Quien quiera guardar un instante,
 * que copie las partículas con `particulasDelBufer`.
 */
import { f32 } from './binario32.ts';
import {
  CONSTANTES_P,
  comprobarPasos,
  crearEstadoInicial,
  huellaCanonico,
  type EstadoCaja,
  type Particula,
} from './modelo.ts';

/**
 * Una columna de valores de cuatro bytes. Leer fuera de un `DataView` es un error; en un `Float32Array`
 * sería un `undefined` que acabaría convertido en `NaN` tres cuentas más tarde.
 */
type Columna = DataView<ArrayBuffer>;

const columna = (cuantos: number): Columna => new DataView(new ArrayBuffer(cuantos * 4));
const real = (de: Columna, i: number): number => de.getFloat32(i * 4, true);
const entero = (de: Columna, i: number): number => de.getUint32(i * 4, true);
const ponerReal = (en: Columna, i: number, valor: number): void => {
  en.setFloat32(i * 4, valor, true);
};
const ponerEntero = (en: Columna, i: number, valor: number): void => {
  en.setUint32(i * 4, valor, true);
};

export interface ColumnasDeParticulas {
  readonly id: Columna;
  readonly x: Columna;
  readonly y: Columna;
  readonly vx: Columna;
  readonly vy: Columna;
}

export interface Bufer {
  readonly cuantas: number;
  readonly lado: number;
  readonly celdasPorLado: number;
  readonly semilla: number;
  paso: number;
  /** Las partículas, en el orden en que quedaron al repartirlas en celdas. */
  campos: ColumnasDeParticulas;
  /** A donde se copian al repartirlas. En cada paso, las dos mitades cambian de papel. */
  otros: ColumnasDeParticulas;
  readonly celda: Columna;
  readonly inicio: Columna;
  readonly fx: Columna;
  readonly fy: Columna;
}

const columnas = (cuantas: number): ColumnasDeParticulas => ({
  id: columna(cuantas),
  x: columna(cuantas),
  y: columna(cuantas),
  vx: columna(cuantas),
  vy: columna(cuantas),
});

export function crearBufer(estado: EstadoCaja): Bufer {
  const { cuantas, lado, celdasPorLado, semilla, paso } = estado;
  const campos = columnas(cuantas);
  for (const [i, p] of estado.particulas.entries()) {
    ponerEntero(campos.id, i, p.id);
    ponerReal(campos.x, i, p.x);
    ponerReal(campos.y, i, p.y);
    ponerReal(campos.vx, i, p.vx);
    ponerReal(campos.vy, i, p.vy);
  }
  return {
    cuantas,
    lado,
    celdasPorLado,
    semilla,
    paso,
    campos,
    otros: columnas(cuantas),
    celda: columna(cuantas),
    inicio: columna(celdasPorLado ** 2 + 1),
    fx: columna(cuantas),
    fy: columna(cuantas),
  };
}

/** Contar, acumular y repartir. Al acabar, las partículas de la celda c van de `inicio[c]` a `inicio[c + 1]`. */
function repartir(bufer: Bufer): void {
  const { cuantas, celdasPorLado, celda, inicio, campos, otros } = bufer;
  const celdas = celdasPorLado ** 2;
  const ultima = celdasPorLado - 1;
  for (let c = 0; c <= celdas; c += 1) ponerEntero(inicio, c, 0);
  for (let i = 0; i < cuantas; i += 1) {
    // Las que se han salido por ir demasiado deprisa cuentan en la celda de la pared, como en C.
    const cx = Math.min(ultima, Math.max(0, Math.trunc(real(campos.x, i))));
    const cy = Math.min(ultima, Math.max(0, Math.trunc(real(campos.y, i))));
    const c = cy * celdasPorLado + cx;
    ponerEntero(celda, i, c);
    ponerEntero(inicio, c, entero(inicio, c) + 1);
  }
  let acumuladas = 0;
  for (let c = 0; c <= celdas; c += 1) {
    acumuladas += entero(inicio, c);
    ponerEntero(inicio, c, acumuladas);
  }
  // `inicio[c]` señala ahora el final de la celda c. Repartir de la última a la primera lo baja hasta su
  // principio y conserva el orden dentro de cada celda.
  for (let i = cuantas - 1; i >= 0; i -= 1) {
    const c = entero(celda, i);
    const destino = entero(inicio, c) - 1;
    ponerEntero(inicio, c, destino);
    ponerEntero(otros.id, destino, entero(campos.id, i));
    ponerReal(otros.x, destino, real(campos.x, i));
    ponerReal(otros.y, destino, real(campos.y, i));
    ponerReal(otros.vx, destino, real(campos.vx, i));
    ponerReal(otros.vy, destino, real(campos.vy, i));
  }
  bufer.campos = otros;
  bufer.otros = campos;
}

/**
 * Suma las fuerzas en el orden del modelo. Las tres celdas de una fila están seguidas en memoria, así que
 * las nueve se recorren en tres tramos.
 */
function sumarFuerzas(bufer: Bufer): void {
  const { celdasPorLado: n, inicio, campos, fx, fy } = bufer;
  for (let cy = 0; cy < n; cy += 1) {
    for (let cx = 0; cx < n; cx += 1) {
      const izquierda = Math.max(0, cx - 1);
      const derecha = Math.min(n - 1, cx + 1);
      const hasta = entero(inicio, cy * n + cx + 1);
      for (let i = entero(inicio, cy * n + cx); i < hasta; i += 1) {
        const x = real(campos.x, i);
        const y = real(campos.y, i);
        let sumaX = 0;
        let sumaY = 0;
        for (let fila = Math.max(0, cy - 1); fila <= Math.min(n - 1, cy + 1); fila += 1) {
          const final = entero(inicio, fila * n + derecha + 1);
          for (let j = entero(inicio, fila * n + izquierda); j < final; j += 1) {
            if (j === i) continue;
            const dx = f32(x - real(campos.x, j));
            const dy = f32(y - real(campos.y, j));
            const r2 = f32(f32(dx * dx) + f32(dy * dy));
            if (r2 >= CONSTANTES_P.RADIO_DE_CORTE) continue;
            const w = f32(1 - r2);
            const f = f32(f32(CONSTANTES_P.RIGIDEZ * w) * w);
            sumaX = f32(sumaX + f32(f * dx));
            sumaY = f32(sumaY + f32(f * dy));
          }
        }
        ponerReal(fx, i, sumaX);
        ponerReal(fy, i, sumaY);
      }
    }
  }
}

function moverEje(posicion: Columna, velocidad: Columna, i: number, aceleracion: number, lado: number): void {
  let v = f32(real(velocidad, i) + f32(aceleracion * CONSTANTES_P.DT));
  let x = f32(real(posicion, i) + f32(v * CONSTANTES_P.DT));
  if (x < 0) {
    x = -x;
    v = -v;
  }
  if (x > lado) {
    x = f32(f32(lado + lado) - x);
    v = -v;
  }
  ponerReal(posicion, i, x);
  ponerReal(velocidad, i, v);
}

/** Da un paso sobre el propio búfer. */
export function avanzarBufer(bufer: Bufer): void {
  repartir(bufer);
  sumarFuerzas(bufer);
  const { cuantas, lado, campos, fx, fy } = bufer;
  for (let i = 0; i < cuantas; i += 1) {
    moverEje(campos.x, campos.vx, i, real(fx, i), lado);
    moverEje(campos.y, campos.vy, i, f32(real(fy, i) - CONSTANTES_P.GRAVEDAD), lado);
  }
  bufer.paso += 1;
}

/** Copia las partículas, en el orden en que están en memoria. */
export function particulasDelBufer({ cuantas, campos }: Bufer): readonly Particula[] {
  return Array.from({ length: cuantas }, (_, i) => ({
    id: entero(campos.id, i),
    x: real(campos.x, i),
    y: real(campos.y, i),
    vx: real(campos.vx, i),
    vy: real(campos.vy, i),
  }));
}

/** La huella de `cuantas` partículas después de `pasos` pasos, sin guardar los estados intermedios. */
export function huellaTras(cuantas: number, pasos: number, semilla: number): string {
  comprobarPasos(pasos);
  const bufer = crearBufer(crearEstadoInicial(cuantas, semilla));
  for (let k = 0; k < pasos; k += 1) avanzarBufer(bufer);
  return huellaCanonico(particulasDelBufer(bufer));
}
