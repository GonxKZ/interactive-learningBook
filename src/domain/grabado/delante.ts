/**
 * Lo que queda delante de quien mira. El suelo de una habitación sigue por debajo y por detrás de quien está en ella, y
 * lo que hay detrás del ojo se proyectaría del revés. De un cuerpo así se graba lo que cae cerca del papel: el corte
 * queda siempre fuera de él.
 */
import { cruz } from '../montaje/algebra.ts';
import type { V3 } from '../montaje/montaje.ts';
import { partir, recortarPor } from './convexos.ts';
import type { Convexo, Semiespacio } from './convexos.ts';
import type { Cara, Cuerpo } from './cuerpos.ts';
import { estaDelante, mas, punto, unidad } from './geometria.ts';
import type { Camara } from './geometria.ts';

/** Lo que se guarda alrededor del papel, en veces su tamaño. */
const ALREDEDOR = 1.2;
/** Y por delante del ojo, en veces lo lejos que está de lo que mira. */
const JUNTO_AL_OJO = 0.01;

/** Los planos que encierran lo que se ve: uno por cada lado del papel y otro junto al ojo. */
export function loQueSeVe({
  delMontaje: { ejes, semi, distancia },
  ojo,
  fuera,
}: Camara): readonly Semiespacio[] {
  const { derecha, arriba, adelante } = ejes;
  const lado = (eje: V3, alLado: V3, abre: number): Semiespacio => {
    const borde = mas(adelante, eje, abre);
    const suya = unidad(cruz(borde, alLado));
    const normal = punto(suya, adelante) > 0 ? mas([0, 0, 0], suya, -1) : suya;
    return { normal, lejos: punto(normal, ojo) };
  };
  return [
    lado(derecha, arriba, semi[0] * ALREDEDOR),
    lado(derecha, arriba, -semi[0] * ALREDEDOR),
    lado(arriba, derecha, semi[1] * ALREDEDOR),
    lado(arriba, derecha, -semi[1] * ALREDEDOR),
    { normal: fuera, lejos: punto(fuera, ojo) - distancia * JUNTO_AL_OJO },
  ];
}

const recortarTodo = (puntos: readonly V3[], planos: readonly Semiespacio[]): readonly V3[] =>
  planos.reduce<readonly V3[]>((quedan, plano) => recortarPor(quedan, plano), puntos);

/** Una cara recortada, rayada igual: sus líneas van hacia donde iban. */
function caraRecortada(cara: Cara, planos: readonly Semiespacio[]): Cara | null {
  const esquinas = recortarTodo(cara.esquinas, planos);
  if (esquinas.length < 3) return null;
  const { origen, u, v } = cara;
  const [us, vs] = [u, v].map((eje) => esquinas.map((p) => punto(mas(p, origen, -1), eje)));
  if (us === undefined || vs === undefined) return null;
  const [deU, deV] = [Math.min(...us), Math.min(...vs)];
  return {
    ...cara,
    esquinas,
    origen: mas(mas(origen, u, deU), v, deV),
    mideU: Math.max(...us) - deU,
    mideV: Math.max(...vs) - deV,
  };
}

/**
 * Un cuerpo tal como se puede grabar: el mismo, si está entero delante, o su parte delantera. `null` si no queda nada. Lo
 * redondo no se recorta, porque se raya con sus anillos enteros.
 */
export function porDelante(c: Camara, cuerpo: Cuerpo): Cuerpo | null {
  if (cuerpo.vertices.every((p) => estaDelante(c, p))) return cuerpo;
  if (!cuerpo.vertices.some((p) => estaDelante(c, p))) return null;
  if (cuerpo.redondo !== undefined)
    throw new RangeError(
      `«${cuerpo.solido.id}» llega hasta detrás de la cámara, y algo redondo no se puede grabar así`,
    );
  const planos = loQueSeVe(c);
  const convexos = cuerpo.convexos.flatMap((convexo) => {
    let queda: Convexo | null = convexo;
    for (const plano of planos) queda = queda === null ? null : partir(queda, plano, 0).dentro;
    return queda ?? [];
  });
  if (convexos.length === 0) return null;
  return {
    ...cuerpo,
    convexos,
    vertices: convexos.flatMap(({ caras }) => caras.flat()),
    caras: cuerpo.caras.flatMap((cara) => caraRecortada(cara, planos) ?? []),
    letras: cuerpo.letras.filter(({ centro }) => estaDelante(c, centro)),
  };
}

/** Una sombra que cae en parte detrás de quien mira. */
export const sombraPorDelante = (c: Camara, sombra: readonly V3[]): readonly V3[] =>
  sombra.every((p) => estaDelante(c, p)) ? sombra : recortarTodo(sombra, loQueSeVe(c));
