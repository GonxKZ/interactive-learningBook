/** Lo que queda pintado: la imagen, primero con números y luego con color, y la pirámide de profundidad. */
import { apoyado, plancha, recorte } from '#dominio/montaje/cuadro.ts';
import type { Cuadro, Punto } from '#dominio/montaje/cuadro.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { VISTA } from './ciudad.ts';
import type { Trozo } from './ciudad.ts';

const PAPEL = 0.12;
const enElPapel = (contorno: readonly Punto[], { ancho, alto }: Cuadro): readonly Punto[] =>
  contorno.map(([x, y]) => [(x - 0.5) * ancho, (0.5 - y) * alto]);

/* — La imagen ————————————————————————————————————————————————————————————————————————— */

type Lado = 'izquierda' | 'derecha';
/** Lo que queda de un contorno a un lado de la mitad de la imagen. */
function aEsteLado(contorno: readonly Punto[], lado: Lado): readonly Punto[] {
  const dentro = ([x]: Punto): number => (lado === 'izquierda' ? 0.5 - x : x - 0.5);
  return contorno.flatMap((uno, i): readonly Punto[] => {
    const otro = contorno[(i + 1) % contorno.length] ?? uno;
    const [a, b] = [dentro(uno), dentro(otro)];
    const corta: readonly Punto[] =
      a < 0 === b < 0 ? [] : [[0.5, uno[1] + ((otro[1] - uno[1]) * a) / (a - b)]];
    return a < 0 ? corta : [uno, ...corta];
  });
}

const estaDentro = ([x, y]: Punto, contorno: readonly Punto[]): boolean =>
  contorno.reduce((dentro, [ax, ay], i) => {
    const [bx, by] = contorno[(i + 1) % contorno.length] ?? [ax, ay];
    return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !dentro : dentro;
  }, false);

/** El número del objeto en medio de su trozo, si cabe con una letra que se lea y no lo tapa nada de lo que hay delante. */
function suNumero(lugar: number, { numero, que }: Trozo, contorno: readonly Punto[]): readonly Impreso[] {
  const texto = String(numero).replace(/(?=\d{3}$)/u, ' ');
  const enX = contorno.map(([x]) => x);
  const cabe = (Math.max(...enX) - Math.min(...enX)) * IMAGEN.ancho;
  const cuerpo = Math.min(1.1, cabe / (anchoDeLetra(texto, 1) + 0.8));
  const medio = (eje: 0 | 1): number =>
    contorno.reduce((suma, punto) => suma + punto[eje], 0) / contorno.length;
  const [x, y] = [medio(0), medio(1)];
  const [ancho, alto] = [anchoDeLetra(texto, cuerpo) / IMAGEN.ancho, cuerpo / IMAGEN.alto];
  const seVe = [-0.5, -0.25, 0, 0.25, 0.5].every((i) =>
    [-0.5, 0, 0.5].every((j) => {
      const punto: Punto = [x + i * ancho, y + j * alto];
      const loTapan = VISTA.slice(lugar + 1).some((otro) => estaDentro(punto, otro.contorno));
      return estaDentro(punto, contorno) && !loTapan;
    }),
  );
  return que === 'tronco' || cuerpo < 0.8 || !seVe
    ? []
    : [letra(texto, cuerpo, [(x - 0.5) * IMAGEN.ancho, (0.5 - y) * IMAGEN.alto])];
}

/** Entre 0 y 1, siempre el mismo para el mismo objeto: así se distinguen los que están juntos. */
const suTono = (numero: number): number => (numero * 0.618034) % 1;
const SIN_COLOR = (numero: number, que: Trozo['que']): readonly [Material, number] => [
  'oxido',
  0.45 - 1.15 * suTono(numero) - (que === 'lado' ? 0.12 : 0),
];
const CON_COLOR = (numero: number, que: Trozo['que']): readonly [Material, number] => {
  if (que === 'tronco') return ['carton', -0.45];
  if (que === 'copa') return ['laca', 0.45 - 0.35 * suTono(numero)];
  // El sol da de frente, y a los lados de cada edificio les llega menos.
  return [numero % 3 === 0 ? 'carton' : 'ceramica', (que === 'frente' ? 0.55 : 0.25) - 0.8 * suTono(numero)];
};

const IMAGEN: Cuadro = apoyado([10.4, 0.02, -8.4], { ancho: 16.4, alto: 9.225, grados: 52 });
/** Media imagen. Cada cosa es un papel, y el que está más cerca abulta más y tapa a los otros. */
const media = (lado: Lado, color: boolean): readonly Solido[] =>
  VISTA.flatMap((trozo, i): readonly Solido[] => {
    const contorno = aEsteLado(trozo.contorno, lado);
    if (contorno.length === 0) return [];
    const { numero, que } = trozo;
    const [material, tono] = (color ? CON_COLOR : SIN_COLOR)(numero, que);
    return [
      recorte(
        `imagen/${color ? 'color' : 'numeros'}/${lado}/${String(i)}`,
        color ? 'material' : 'imagen',
        IMAGEN,
        {
          contorno: enElPapel(contorno, IMAGEN),
          material,
          tono,
          sale: PAPEL,
          grosor: 0.05 + 0.011 * i,
          impresos: color ? [] : suNumero(i, trozo, contorno),
        },
      ),
    ];
  });

export type Pintada = 'vacia' | 'numeros' | 'mitad' | 'color';
export const imagen = (pintada: Pintada): readonly Solido[] => [
  plancha('imagen', 'imagen', IMAGEN, PAPEL, 'papel', { tono: 0.35, canto: 0.01 }),
  ...(pintada === 'vacia'
    ? []
    : [...media('izquierda', pintada === 'color'), ...media('derecha', pintada !== 'numeros')]),
];

/* — La pirámide ———————————————————————————————————————————————————————————————————————— */

export const NIVELES = 10;
/** Cuanto más cerca de la cámara, más oscuro. Los límites, en metros. */
const SEGUN_LO_LEJOS: readonly (readonly [hasta: number, material: Material, tono: number])[] = [
  [16, 'plastico', -0.1],
  [28, 'plastico', 0.45],
  [50, 'aluminio', -0.7],
  [120, 'oxido', -0.45],
  [Infinity, 'oxido', 0.1],
];
/** En los niveles pequeños ya no se distingue lo que hay al fondo de la calle, y del sexto en adelante, nada. */
const SE_DISTINGUE = [0.0004, 0.003, 0.012, 0.03, 0.03] as const;
const areaDe = (contorno: readonly Punto[]): number => {
  const [xs, ys] = [contorno.map(([x]) => x), contorno.map(([, y]) => y)];
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
};

/** Los diez tamaños, en fila y apoyados en `en`, que es la esquina de la derecha. Cada uno mide la mitad que el anterior. */
export function piramide([derecha, y, z]: V3, alza: number, mas: Mas): readonly Solido[] {
  const mayor = 8;
  return Array.from({ length: NIVELES }, (_, nivel) => {
    const ancho = mayor / 2 ** nivel;
    const hueco = 2 * mayor - 2 * ancho + 0.3 * nivel;
    const cuadro = apoyado([derecha - hueco - ancho / 2, y + alza * (1 + nivel * 0.12), z], {
      ancho,
      alto: Math.max(ancho / 2, 0.02),
      grados: 38,
    });
    const relieve = 0.05 + 0.1 / 2 ** nivel;
    const id = `piramide/${String(nivel)}`;
    return [
      plancha(id, 'piramide', cuadro, PAPEL, 'papel', { tono: 0.35, canto: 0.01, minimo: 3, ...mas }),
      ...VISTA.flatMap(({ contorno, lejos }, i) => {
        const [, material, tono] = SEGUN_LO_LEJOS.find(([hasta]) => lejos < hasta) ?? [
          0,
          'papel' as const,
          0,
        ];
        return areaDe(contorno) < (SE_DISTINGUE[nivel] ?? Infinity)
          ? []
          : [
              recorte(`${id}/${String(i)}`, 'piramide', cuadro, {
                contorno: enElPapel(contorno, cuadro),
                material,
                tono,
                sale: PAPEL,
                grosor: relieve * (0.2 + i / VISTA.length),
              }),
            ];
      }),
    ];
  }).flat();
}
