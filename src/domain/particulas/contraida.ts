/**
 * La caja con las FMA que ponen por su cuenta GCC (`-march=znver4 -ffp-contract=fast`) y `nvcc` sin
 * `--fmad=false`. Hace las cuentas de `bufer.ts` en el mismo orden, pero junta cada producto con la suma que
 * lo recoge, y ahí redondea una vez en lugar de dos.
 */
import { f32 } from './binario32.ts';
import { repartir, type Bufer, type ColumnasDeParticulas } from './bufer.ts';
import { CONSTANTES_P } from './modelo.ts';

/**
 * `fmaf` de C: a · b + c redondeado una sola vez, con los tres en `float`.
 *
 * El producto de dos `float` cabe entero en un `double`. La suma puede no caber, y redondearla a `double` y
 * después a `float` falla cuando la primera vez cae justo entre dos `float`. Entonces decide lo que se perdió.
 */
export function fmaf(a: number, b: number, c: number): number {
  const producto = a * b;
  const suma = producto + c;
  const cerca = f32(suma);
  const falta = suma - cerca;
  const otro = suma + falta;
  if (falta === 0 || !Number.isFinite(cerca) || f32(otro) !== otro) return cerca;
  const parte = suma - producto;
  const perdido = producto - (suma - parte) + (c - parte);
  if (perdido === 0) return cerca;
  return perdido > 0 ? Math.max(cerca, otro) : Math.min(cerca, otro);
}

const real = (de: DataView, i: number): number => de.getFloat32(i * 4, true);
const entero = (de: DataView, i: number): number => de.getUint32(i * 4, true);
const poner = (en: DataView, i: number, valor: number): void => {
  en.setFloat32(i * 4, valor, true);
};

/** Suma los empujones de las que van de `desde` a `hasta - 1` a los que ya llevaba la partícula `i`. */
function sumarTramo({ campos, fx, fy }: Bufer, i: number, desde: number, hasta: number): void {
  const x = real(campos.x, i);
  const y = real(campos.y, i);
  let sumaX = real(fx, i);
  let sumaY = real(fy, i);
  for (let j = desde; j < hasta; j += 1) {
    if (j === i) continue;
    const dx = f32(x - real(campos.x, j));
    const dy = f32(y - real(campos.y, j));
    const r2 = fmaf(dx, dx, f32(dy * dy));
    if (!(r2 < CONSTANTES_P.RADIO_DE_CORTE)) continue;
    const w = f32(1 - r2);
    const f = f32(f32(CONSTANTES_P.RIGIDEZ * w) * w);
    sumaX = fmaf(f, dx, sumaX);
    sumaY = fmaf(f, dy, sumaY);
  }
  poner(fx, i, sumaX);
  poner(fy, i, sumaY);
}

function sumarFuerzas(bufer: Bufer): void {
  const { cuantas, celdasPorLado: n, inicio, fx, fy } = bufer;
  for (let i = 0; i < cuantas; i += 1) {
    poner(fx, i, 0);
    poner(fy, i, 0);
  }
  for (let celda = 0; celda < n * n; celda += 1) {
    const cx = celda % n;
    const cy = (celda - cx) / n;
    for (let i = entero(inicio, celda); i < entero(inicio, celda + 1); i += 1) {
      for (let fila = Math.max(0, cy - 1); fila <= Math.min(n - 1, cy + 1); fila += 1) {
        const desde = entero(inicio, fila * n + Math.max(0, cx - 1));
        sumarTramo(bufer, i, desde, entero(inicio, fila * n + Math.min(n - 1, cx + 1) + 1));
      }
    }
  }
}

function moverEje(posicion: DataView, velocidad: DataView, i: number, fuerza: number, lado: number): void {
  let v = fmaf(fuerza, CONSTANTES_P.DT, real(velocidad, i));
  let x = fmaf(v, CONSTANTES_P.DT, real(posicion, i));
  if (x < 0) {
    x = -x;
    v = -v;
  }
  if (x > lado) {
    x = f32(f32(lado + lado) - x);
    v = -v;
  }
  poner(posicion, i, x);
  poner(velocidad, i, v);
}

/** Un paso sobre el propio búfer, como `avanzarBufer`, con las FMA puestas. */
export function avanzarJuntando(bufer: Bufer): void {
  repartir(bufer);
  sumarFuerzas(bufer);
  const { cuantas, lado, campos, fx, fy } = bufer;
  for (let i = 0; i < cuantas; i += 1) {
    moverEje(campos.x, campos.vx, i, real(fx, i), lado);
    moverEje(campos.y, campos.vy, i, f32(real(fy, i) - CONSTANTES_P.GRAVEDAD), lado);
  }
  bufer.paso += 1;
}

/**
 * Pone las partículas al revés en la memoria. Si se hace antes de repartirlas, las de cada celda salen en el
 * orden contrario, que es lo que haría una ordenación que no fuera estable.
 */
export function darLaVuelta({
  cuantas,
  campos,
}: {
  readonly cuantas: number;
  readonly campos: ColumnasDeParticulas;
}): void {
  for (const columna of [campos.id, campos.x, campos.y, campos.vx, campos.vy]) {
    for (let i = 0, j = cuantas - 1; i < j; i += 1, j -= 1) {
      const suyo = entero(columna, i);
      columna.setUint32(i * 4, entero(columna, j), true);
      columna.setUint32(j * 4, suyo, true);
    }
  }
}
