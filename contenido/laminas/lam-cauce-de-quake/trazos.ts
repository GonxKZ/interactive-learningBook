/** Las medidas, los colores y las formas que comparten el plano, el taller y las pantallas. Una unidad es un centímetro. */
import { caja, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Estado, Pieza } from './casos.ts';
import type { Punto } from './nivel.ts';

/** Un punto de la mesa visto desde arriba. */
export type Planta = readonly [x: number, z: number];
export type Pintura = readonly [material: Material, tono: number];

/** El grueso de las mesas, que es la altura a la que se apoya todo. */
export const MESA = 0.35;

/* — El plano del nivel ————————————————————————————————————————————————————————————————————————————— */

/** Centímetros por unidad del nivel, y dónde cae su esquina de arriba a la izquierda. */
export const UNO = 0.72;
export const ESQUINA: Planta = [-22.24, -11.83];
export const NIVEL_MIDE = { ancho: 24, fondo: 28 } as const;
export const enPlano = ([x, y]: Punto): Planta => [
  ESQUINA[0] + x * UNO,
  ESQUINA[1] + (NIVEL_MIDE.fondo - y) * UNO,
];

/* — Colores ———————————————————————————————————————————————————————————————————————————————————————— */

/** Cada sala tiene su color, el mismo en el plano y en las pantallas. */
const SALAS: Readonly<Record<string, Pintura>> = {
  salon: ['ceramica', 0],
  pilar: ['oxido', 0.1],
  fondo: ['laca', 0.8],
  capilla: ['laca', 0.1],
  entrada: ['carton', -0.45],
  almacen: ['carton', 0],
  pasillo: ['plastico', 0.45],
  puerta: ['carton', -0.75],
};
const LADOS: Readonly<Record<string, number>> = { oeste: 0.12, este: -0.14, sur: -0.08, norte: 0 };
/** Las paredes se llaman por su sala y por el lado en el que están: «salon-norte-1». */
export function pinturaDe(pared: string): Pintura {
  const [sala = '', lado = ''] = pared.split('-');
  const [material, tono] = SALAS[sala] ?? ['papel', 0];
  return [material, tono + (LADOS[lado] ?? 0)];
}
const entre = (menor: number, x: number, mayor: number): number => Math.min(mayor, Math.max(menor, x));
/** El color de una pared con la luz que le llega, de 0 a 255. */
export const conLuz = ([material, tono]: Pintura, valor: number): Pintura => [
  material,
  entre(-0.95, tono + (valor - 125) / 150, 0.95),
];

/** Grises, para que no se confundan ni con las paredes ni con el cristal, que es negro. */
export const TECHO: Pintura = ['plastico', 0.1];
export const SUELO: Pintura = ['plastico', 0.4];

/** La mesa del árbol, que cae a la derecha del plano. */
export const ARBOL = { x: -4.4, z: 1.6, ancho: 14.6, fondo: 10.4 } as const;

/* — Formas ————————————————————————————————————————————————————————————————————————————————————————— */

export const luzDe = ({ luces }: Estado, ...cuales: readonly string[]): number =>
  cuales.some((uno) => luces.includes(uno)) ? 1 : 0;
/** La luz del marco de una mesa. Lo que hay encima se queda con su color, que es lo que hay que comparar. */
export const MARCO = 0.4;
/**
 * El listón con el nombre de una mesa. Al separar las piezas sube lo mismo que lo que lleva encima, porque si se quedara en
 * la mesa lo taparía lo que sube de la de delante.
 */
export const nombre = (
  estado: Estado,
  pieza: Pieza,
  dice: string,
  { en: [x, z], ancho, alto }: { readonly en: Planta; readonly ancho: number; readonly alto: number },
  sube: Mas,
): Solido =>
  caja(`${pieza}/nombre`, pieza, [x, MESA, z], [ancho, 0.05, 1.1], 'carton', {
    tono: -0.1,
    luz: MARCO * luzDe(estado, pieza),
    // Algo hacia el fondo, para que lo de la mesa de delante no llegue a la letra.
    impresos: [letra(dice, alto, [0, -0.1])],
    ...sube,
  });

/** Lo que en este momento no está se guarda dentro de la mesa. */
export const guardada = (id: string, pieza: Pieza, [x, z]: Planta, material: Material = 'papel'): Solido =>
  caja(id, pieza, [x, 0.08, z], [0.2, 0.1, 0.2], material);
export const hilo = (
  id: string,
  pieza: Pieza,
  en: V3,
  hasta: V3,
  radio: number,
  material: Material = 'cobre',
  mas: Mas = {},
): Solido => ({ id, pieza, forma: 'hilo', en, hasta, radio, material, ...mas });
export const hiloGuardado = (
  id: string,
  pieza: Pieza,
  [x, z]: Planta,
  material: Material = 'cobre',
): Solido => hilo(id, pieza, [x, 0.12, z], [x + 0.05, 0.12, z], 0.02, material);
export const bola = (
  id: string,
  pieza: Pieza,
  en: V3,
  ancho: number,
  material: Material,
  mas: Mas = {},
): Solido => ({ id, pieza, forma: 'esfera', en, mide: [ancho, ancho, ancho], material, ...mas });

/** Recorrido en el sentido de las agujas del reloj, que es como se escribe el contorno de una hoja. */
export function comoElReloj(puntos: readonly Planta[]): readonly Planta[] {
  const suma = puntos.reduce((total, [x, z], i) => {
    const [bx, bz] = puntos[(i + 1) % puntos.length] ?? [x, z];
    return total + x * bz - bx * z;
  }, 0);
  return suma > 0 ? puntos : puntos.toReversed();
}
const NADA: readonly Planta[] = [
  [-0.05, -0.05],
  [0.05, -0.05],
  [0.05, 0.05],
  [-0.05, 0.05],
];

export interface Recorte {
  readonly contorno: readonly Planta[];
  readonly huecos?: readonly (readonly Planta[])[];
  /** A qué altura se apoya, y su grueso. */
  readonly alto: number;
  readonly grosor: number;
}
/** Un recorte tumbado, dado por sus puntos en la mesa. Sin contorno, se guarda dentro de ella. */
export function recorte(
  id: string,
  pieza: Pieza,
  que: Recorte | null,
  [gx, gz]: Planta,
  [material, tono]: Pintura,
  mas: Mas = {},
): Solido {
  if (que === null)
    return {
      id,
      pieza,
      forma: 'hoja',
      en: [gx, 0.1, gz],
      grosor: 0.04,
      material,
      tono,
      hoja: { contorno: NADA },
    };
  const { contorno, huecos = [], alto, grosor } = que;
  const [xs, zs] = [contorno.map(([x]) => x), contorno.map(([, z]) => z)];
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const suyos = (puntos: readonly Planta[]): readonly Planta[] =>
    comoElReloj(puntos.map(([x, z]): Planta => [x - cx, z - cz]));
  return {
    id,
    pieza,
    forma: 'hoja',
    en: [cx, alto, cz],
    grosor,
    material,
    tono,
    hoja: { contorno: suyos(contorno), ...(huecos.length > 0 && { huecos: huecos.map(suyos) }) },
    ...mas,
  };
}

/** El contorno de un polígono sin esquinas hacia dentro, corrido hacia su interior. Si no cabe, no hay. */
export function porDentro(puntos: readonly Planta[], ancho: number): readonly Planta[] | null {
  const reloj = comoElReloj(puntos);
  const lados = reloj.flatMap(([ax, az], i) => {
    const [bx, bz] = reloj[(i + 1) % reloj.length] ?? [ax, az];
    const largo = Math.hypot(bx - ax, bz - az);
    if (largo < 1e-6) return [];
    const [dx, dz] = [(bx - ax) / largo, (bz - az) / largo];
    return [{ x: ax - dz * ancho, z: az + dx * ancho, dx, dz }];
  });
  const dentro = lados.map((este, i): Planta | null => {
    const otro = lados.at(i - 1) ?? este;
    const cruz = otro.dx * este.dz - otro.dz * este.dx;
    if (Math.abs(cruz) < 1e-6) return [este.x, este.z];
    const t = ((este.x - otro.x) * este.dz - (este.z - otro.z) * este.dx) / cruz;
    return [otro.x + otro.dx * t, otro.z + otro.dz * t];
  });
  const quedan = dentro.flatMap((punto) => (punto === null ? [] : [punto]));
  // Cada lado tiene que seguir yendo hacia donde iba: si se da la vuelta, el hueco no cabe.
  const cabe = quedan.every(([ax, az], i) => {
    const [bx, bz] = quedan[(i + 1) % quedan.length] ?? [ax, az];
    const lado = lados[i];
    return lado !== undefined && (bx - ax) * lado.dx + (bz - az) * lado.dz > 0.02;
  });
  return cabe && quedan.length > 2 ? quedan : null;
}
