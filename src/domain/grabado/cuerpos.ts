/** Los sólidos de un montaje, convertidos en cuerpos convexos con caras que se pueden rayar. */
import type { Material, Solido, V3 } from '../montaje/montaje.ts';
import { doblar } from '../papel/doblar.ts';
import type { Pano } from '../papel/doblar.ts';
import { cruz, girar, mas, punto, unidad } from './geometria.ts';

export interface Cara {
  /** Esquinas de la cara, en orden. */
  readonly esquinas: readonly V3[];
  readonly normal: V3;
  /** Origen y ejes para rayarla: las líneas van a lo largo de `u` y se reparten por `v`. */
  readonly origen: V3;
  readonly u: V3;
  readonly v: V3;
  readonly mideU: number;
  readonly mideV: number;
}

export interface Cuerpo {
  readonly solido: Solido;
  readonly pieza: string | undefined;
  readonly material: Material;
  readonly luz: number;
  readonly vertices: readonly V3[];
  readonly caras: readonly Cara[];
  /** Tiene entrantes: su silueta se dibuja cara a cara y no con el contorno que la envuelve. */
  readonly hueca?: true;
  /** Solo en lo redondo: centro de la base, eje, radio y alto. */
  readonly cilindro?: {
    readonly base: V3;
    readonly eje: V3;
    readonly radio: number;
    readonly alto: number;
    readonly lleno: number;
  };
}

function cara(esquinas: readonly V3[], normal: V3, rayarDePie = false): Cara {
  const [a = [0, 0, 0], b = a, , d = a] = esquinas;
  const [origen, hastaU, hastaV]: readonly [V3, V3, V3] = rayarDePie ? [a, d, b] : [a, b, d];
  const u = mas(hastaU, origen, -1);
  const v = mas(hastaV, origen, -1);
  const mideU = Math.hypot(...u);
  const mideV = Math.hypot(...v);
  return { esquinas, normal, origen, u: unidad(u), v: unidad(v), mideU, mideV };
}

function caja(solido: Solido, en: V3, mide: V3): Pick<Cuerpo, 'vertices' | 'caras'> {
  const v = (x: number, y: number, z: number): V3 =>
    mas(en, girar([(x - 0.5) * mide[0], y * mide[1], (z - 0.5) * mide[2]], solido.giro));
  const n = (x: number, y: number, z: number): V3 => girar([x, y, z], solido.giro);
  const vertices = [
    v(0, 0, 0),
    v(1, 0, 0),
    v(1, 0, 1),
    v(0, 0, 1),
    v(0, 1, 0),
    v(1, 1, 0),
    v(1, 1, 1),
    v(0, 1, 1),
  ];
  return {
    vertices,
    caras: [
      cara([v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)], n(0, 1, 0)),
      cara([v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)], n(0, 0, 1)),
      cara([v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)], n(0, 0, -1)),
      cara([v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)], n(1, 0, 0)),
      cara([v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)], n(-1, 0, 0)),
      cara([v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)], n(0, -1, 0)),
    ],
  };
}

const LADOS = 24;

function redondo(
  solido: Solido,
  en: V3,
  mide: V3,
  lleno: number,
): Pick<Cuerpo, 'vertices' | 'caras' | 'cilindro'> {
  const radio = mide[0] / 2;
  const eje = girar([0, 1, 0], solido.giro);
  const borde = (i: number, y: number): V3 => {
    const a = (i / LADOS) * Math.PI * 2;
    return mas(en, girar([Math.cos(a) * radio, y * mide[1], (Math.sin(a) * mide[2]) / 2], solido.giro));
  };
  const vueltas = Array.from({ length: LADOS }, (_, i) => i);
  const arriba = vueltas.map((i) => borde(i, 1));
  return {
    vertices: [...vueltas.map((i) => borde(i, 0)), ...arriba],
    caras: [
      {
        esquinas: arriba,
        normal: eje,
        origen: mas(mas(en, eje, mide[1]), girar([-radio, 0, radio], solido.giro)),
        u: girar([1, 0, 0], solido.giro),
        v: girar([0, 0, -1], solido.giro),
        mideU: mide[0],
        mideV: mide[2],
      },
    ],
    cilindro: { base: en, eje, radio, alto: mide[1], lleno },
  };
}

function tira(de: V3, a: V3, radio: number): Pick<Cuerpo, 'vertices' | 'caras'> {
  // Un hilo se graba como una tira de cuatro caras: de cerca no se distingue y pesa seis veces menos.
  const eje = unidad(mas(a, de, -1));
  const lado = unidad(cruz(eje, Math.abs(eje[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const alza = cruz(lado, eje);
  const q = (p: V3, i: number): V3 =>
    mas(mas(p, lado, i === 0 || i === 3 ? -radio : radio), alza, i < 2 ? -radio : radio);
  const vertices = [0, 1, 2, 3].flatMap((i) => [q(de, i), q(a, i)]);
  const normales: readonly V3[] = [mas([0, 0, 0], alza, -1), lado, alza, mas([0, 0, 0], lado, -1)];
  return {
    vertices,
    caras: normales.map((normal, i) =>
      cara([q(de, i), q(a, i), q(a, (i + 1) % 4), q(de, (i + 1) % 4)], normal),
    ),
  };
}

/** Un sólido puede dar varios cuerpos: sus copias, o las paredes de un recorte de papel. */
export function cuerposDe(solido: Solido): readonly Cuerpo[] {
  // Los puntos sueltos son lo que se mueve: en la estampa, quieta, no están.
  if (solido.forma === 'nube') return [];
  const { copias } = solido;
  const sueltos: { en: V3; luz: number }[] = [];
  if (copias === undefined) sueltos.push({ en: solido.en, luz: solido.luz ?? 0 });
  else {
    const [nx, ny, nz] = copias.cuantas;
    for (let y = 0; y < ny; y += 1) {
      for (let z = 0; z < nz; z += 1) {
        for (let x = 0; x < nx; x += 1) {
          const { menos, luces, paso } = copias;
          if (menos !== undefined && menos[0] === x && menos[1] === y && menos[2] === z) continue;
          const desvio: V3 = [x * paso[0], y * paso[1], z * paso[2]];
          const luz = luces === undefined ? (solido.luz ?? 0) : (luces[(y * nz + z) * nx + x] ?? 0) / 255;
          sueltos.push({ en: mas(solido.en, girar(desvio, solido.giro)), luz });
        }
      }
    }
  }
  return sueltos.map(({ en, luz }): Cuerpo => {
    const comun = { solido, pieza: solido.pieza, material: solido.material, luz };
    switch (solido.forma) {
      case 'caja':
        return { ...comun, ...caja(solido, en, solido.mide) };
      case 'cilindro':
      case 'esfera':
        return { ...comun, ...redondo(solido, en, solido.mide, luz) };
      case 'vaso':
        return {
          ...comun,
          ...redondo(solido, en, solido.mide, copias?.luces === undefined ? (solido.lleno ?? 0) : luz),
        };
      case 'hilo':
        return { ...comun, ...tira(en, solido.hasta, solido.radio) };
      case 'hoja': {
        const { hoja, giro, grosor = 0 } = solido;
        const poner = (p: V3): V3 => mas(en, girar(p, giro));
        const { haz, enves, canto } = doblar(hoja, grosor);
        // Sin pliegues ni ventanas, cada cara es el recorte entero. Con ellos, sus paños.
        const lisa = (hoja.pliegues ?? []).length === 0 && (hoja.huecos ?? []).length === 0;
        const tapa = (panos: readonly Pano[], alto: number, sentido: 1 | -1): readonly Cara[] =>
          lisa
            ? [
                poligono(
                  hoja.contorno.map(([x, z]) => poner([x, alto, z])),
                  girar([0, sentido, 0], giro),
                ),
              ]
            : panos.map((pano) => poligono(pano.esquinas.map(poner), girar(pano.normal, giro)));
        const caras = [
          ...tapa(haz, grosor, 1),
          ...tapa(enves, 0, -1),
          ...canto.map((pano) => poligono(pano.esquinas.map(poner), girar(pano.normal, giro))),
        ];
        return { ...comun, hueca: true, vertices: caras.flatMap(({ esquinas }) => esquinas), caras };
      }
    }
  });
}

/** Cara de un polígono cualquiera, rayada a lo largo de su primer lado. */
export function poligono(esquinas: readonly V3[], normal: V3): Cara {
  const [a = [0, 0, 0], b = a] = esquinas;
  const u = unidad(mas(b, a, -1));
  const v = cruz(normal, u);
  const us = esquinas.map((p) => punto(mas(p, a, -1), u));
  const vs = esquinas.map((p) => punto(mas(p, a, -1), v));
  const origen = mas(mas(a, u, Math.min(...us)), v, Math.min(...vs));
  return {
    esquinas,
    normal,
    origen,
    u,
    v,
    mideU: Math.max(...us) - Math.min(...us),
    mideV: Math.max(...vs) - Math.min(...vs),
  };
}
