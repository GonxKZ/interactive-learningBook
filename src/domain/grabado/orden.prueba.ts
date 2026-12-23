/** Lo que se tapa, lo que asoma y lo que se atraviesa: en cada punto de la estampa está la pieza que se vería ahí. */
import { expect, it } from 'vitest';
import type { Montaje, Pose, Solido, V3 } from '../montaje/montaje.ts';
import { camaraDeEstampa, estaDentro, proyectar } from './geometria.ts';
import type { Punto } from './geometria.ts';
import { grabar } from './grabar.ts';

const [ANCHO, ALTO] = [600, 450];
const desde = (altura: number, grados = 0): Pose => ({ mira: [0, 2, 0], distancia: 60, grados, altura });
const grabado = (solidos: readonly Solido[], pose: Pose): string => {
  const montaje: Montaje = { metros: 1, solidos, pose };
  return grabar(montaje, { ancho: ANCHO, alto: ALTO, titulo: 'Una prueba' }).svg;
};
const solido = (id: string, forma: 'caja' | 'cilindro' | 'esfera', en: V3, mide: V3): Solido => ({
  id,
  pieza: id,
  forma,
  en,
  mide,
  material: 'estaño',
});

const leer = (d: string): readonly (readonly Punto[])[] =>
  d
    .split('M')
    .slice(1)
    .map((trozo) => {
      const n = [...trozo.matchAll(/-?\d+/gu)].map(([x]) => Number(x) / 10);
      let [x, y] = [0, 0];
      return Array.from({ length: n.length / 2 }, (_, i): Punto => {
        [x, y] = [x + (n[2 * i] ?? 0), y + (n[2 * i + 1] ?? 0)];
        return [x, y];
      });
    });

/** La pieza que se ve en un punto del montaje: la última que lo cubre con su papel. */
function seVeEn(svg: string, pose: Pose, donde: V3): string | null {
  const punto = proyectar(camaraDeEstampa(pose, ANCHO, ALTO), donde);
  let quien: string | null = null;
  for (const [, pieza = '', dentro = ''] of svg.matchAll(/<g data-pieza="([^"]*)">(.*?)<\/g>/gsu))
    for (const [, d = ''] of dentro.matchAll(/<path class="f" d="([^"]*)"/gu))
      if (leer(d).some((zona) => estaDentro(zona, punto))) quien = pieza;
  return quien;
}

it('de dos cilindros de pie, el de delante tapa al de detrás aunque sea más bajo', () => {
  const pose = desde(45);
  const svg = grabado(
    [
      solido('detras', 'cilindro', [0, 0, 0], [9.9, 11.6, 9.9]),
      solido('delante', 'cilindro', [0.2, 0, 7.4], [3.6, 7.2, 3.6]),
    ],
    pose,
  );
  expect(seVeEn(svg, pose, [0.2, 7.2, 7.4])).toBe('delante');
});

it('lo que asoma por arriba de una caja se ve', () => {
  const pose = desde(35);
  const svg = grabado(
    [solido('chip', 'caja', [0, 0, 0], [12, 4, 12]), solido('patilla', 'cilindro', [0, 1, 0], [3, 6, 3])],
    pose,
  );
  expect(seVeEn(svg, pose, [0, 5, 1.5])).toBe('patilla');
});

it('por el entrante de un papel en U se ve lo que hay debajo', () => {
  const pose = desde(80);
  const u: Solido = {
    id: 'u',
    pieza: 'u',
    forma: 'hoja',
    en: [0, 4, 0],
    material: 'papel',
    hoja: {
      contorno: [
        [-6, -5],
        [6, -5],
        [6, 5],
        [3, 5],
        [3, -2],
        [-3, -2],
        [-3, 5],
        [-6, 5],
      ],
    },
  };
  const svg = grabado([solido('barra', 'caja', [0, 0, 2], [10, 1, 2]), u], pose);
  expect(seVeEn(svg, pose, [0, 1, 2])).toBe('barra');
});

it('lo que hay dentro de una urna de vidrio se ve', () => {
  const pose = desde(35, -30);
  const urna: Solido = { ...solido('urna', 'caja', [0, 0, 0], [10, 8, 10]), material: 'vidrio' };
  const svg = grabado([urna, solido('dentro', 'caja', [0, 1, 0], [4, 4, 4])], pose);
  expect(seVeEn(svg, pose, [0, 5, 0])).toBe('dentro');
});

it('un cristal encajado en su marco se ve, asome mucho o poco, y hundido en él, no', () => {
  const pose = desde(10);
  const marco = solido('marco', 'caja', [0, 0, 0], [30, 16, 2]);
  const cristalEn = (z: number): Solido => ({
    ...solido('cristal', 'caja', [0, 2, z], [26, 12, 0.4]),
    material: 'vidrio',
  });
  const veces = [0.9, 1, 1.15].map((z) => grabado([marco, cristalEn(z)], pose));
  expect(veces.map((svg) => seVeEn(svg, pose, [4, 8, 1.2]))).toEqual(['cristal', 'cristal', 'cristal']);
  expect(veces.map((svg) => seVeEn(svg, pose, [14.5, 8, 1]))).toEqual(['marco', 'marco', 'marco']);
  expect(grabado([marco, cristalEn(0.5)], pose)).toBe(grabado([marco], pose));
});

it('una esfera no tapa lo que hay junto a sus esquinas', () => {
  const pose = desde(10);
  const svg = grabado(
    [solido('pared', 'caja', [0, 0, -6], [20, 14, 1]), solido('bola', 'esfera', [0, 0, 0], [6, 6, 6])],
    pose,
  );
  // En el plano del centro de la esfera, a 0,3 de la esquina de su caja: el centro queda a 3,8 y el radio es 3.
  expect(seVeEn(svg, pose, [2.7, 5.7, 0])).toBe('pared');
});

it('cada copia lleva su letra en su sitio', () => {
  const chips: Solido = {
    ...solido('chip', 'caja', [-12, 0, 0], [3, 1, 6]),
    copias: { cuantas: [8, 1, 1], paso: [3.4, 0, 0] },
    impresos: [{ texto: 'ABC', en: [0, 0], cuerpo: 2 }],
  };
  const letras = [...grabado([chips], desde(35)).matchAll(/<text[^>]*transform="([^"]*)"/gu)];
  expect(new Set(letras.map(([, sitio]) => sitio)).size).toBe(8);
});

it('la letra de una cara que no se ve no se imprime', () => {
  const chip: Solido = {
    ...solido('chip', 'caja', [0, 2, 0], [8, 1, 8]),
    giro: [180, 0, 0],
    impresos: [{ texto: 'ABC', en: [0, 0], cuerpo: 2 }],
  };
  expect(grabado([chip], desde(35))).not.toContain('<text');
});

it('un hilo con arco no se graba recto', () => {
  const hilo = {
    id: 'h',
    pieza: 'h',
    forma: 'hilo',
    en: [-6, 0, 0],
    hasta: [6, 0, 0],
    radio: 0.3,
    material: 'oro',
  } as const;
  expect(grabado([{ ...hilo, arco: 4 }], desde(35))).not.toBe(grabado([hilo], desde(35)));
});

it('la sombra de un marco de papel deja pasar la luz por la ventana', () => {
  const pose = desde(60);
  const marco: Solido = {
    id: 'm',
    pieza: 'm',
    forma: 'hoja',
    en: [0, 5, 0],
    material: 'papel',
    hoja: {
      contorno: [
        [-6, -6],
        [6, -6],
        [6, 6],
        [-6, 6],
      ],
      huecos: [
        [
          [-4, -4],
          [4, -4],
          [4, 4],
          [-4, 4],
        ],
      ],
    },
  };
  const svg = grabado([solido('suelo', 'caja', [0, -0.5, 0], [30, 0.5, 30]), marco], pose);
  const penumbra = leer(/<path class="p" d="([^"]*)"/u.exec(svg)?.[1] ?? '');
  expect(penumbra.length).toBeGreaterThan(1);
});

it('de los contactos que hay debajo de un chip no se dibuja ninguno, y no cuesta un minuto saberlo', () => {
  const pose = desde(50, 20);
  // Cada bola atraviesa su contacto, y cada contacto, el chip. Partirlos todos para luego no enseñarlos era lo que
  // tenía parada la construcción de la lámina de la memoria.
  const debajo = Array.from({ length: 200 }, (_, i): readonly Solido[] => {
    const [x, z] = [((i % 20) - 9.5) * 0.5, (Math.floor(i / 20) - 4.5) * 0.5];
    return [
      solido(`bola-${i}`, 'esfera', [x, -0.1, z], [0.5, 1, 0.5]),
      solido(`contacto-${i}`, 'cilindro', [x, 0.3, z], [0.3, 1.1, 0.3]),
    ];
  }).flat();
  const svg = grabado(
    [
      ...debajo,
      solido('placa', 'caja', [0, -1, 0], [40, 1, 30]),
      solido('chip', 'caja', [0, 1.2, 0], [22, 3, 14]),
    ],
    pose,
  );
  expect(seVeEn(svg, pose, [0, 4.2, 0])).toBe('chip');
  expect(new Set([...svg.matchAll(/data-pieza="([^"]*)"/gu)].map(([, pieza]) => pieza))).toEqual(
    new Set(['placa', 'chip']),
  );
}, 30_000);
