/** Los moldes, medidos contra lo que imprime el programa del capítulo, y el mismo humo al pasar de uno a otro. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-formas-en-memoria/lamina.ts';
import {
  BANDEJAS,
  DATOS,
  MOLDES,
  MUEVEN,
  REPOSO,
  dondeEmpieza,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-cinco-formas-en-memoria/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cinco-formas-en-memoria/montaje.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';

const programa = readFileSync('ejemplos/cinco-arquitecturas/formas/resultados.json', 'utf8');
const SEGUIDOS = ['objeto', 'fila', 'variant'] as const;
type Seguido = (typeof SEGUIDOS)[number];

const RECORRIDO = 'de-la-suelta-a-la-repartida';
const pasos: readonly Estado[] = (lamina.recorridos.find(({ id }) => id === RECORRIDO)?.pasos ?? []).map(
  (_, i) => estadoDelPaso(RECORRIDO, i),
);

const caja = (estado: Estado, id: string): { readonly en: V3; readonly mide: V3 } => {
  const hallada = montaje(estado).solidos.find((uno) => uno.id === id);
  if (hallada?.forma !== 'caja') throw new Error(`Falta la caja ${id}`);
  return hallada;
};
const bordes = ({ en, mide }: ReturnType<typeof caja>): readonly [number, number] => [
  en[0] - mide[0] / 2,
  en[0] + mide[0] / 2,
];
/** Si la primera está puesta sobre la segunda, mirándolas desde arriba. */
const dentro = (una: ReturnType<typeof caja>, otra: ReturnType<typeof caja>): boolean =>
  [0, 2].every((eje) => {
    const [a, b] = [una.en[eje === 0 ? 0 : 2], otra.en[eje === 0 ? 0 : 2]];
    const [mia, suya] = [una.mide[eje === 0 ? 0 : 2], otra.mide[eje === 0 ? 0 : 2]];
    return Math.abs(a - b) <= (suya - mia) / 2 + 1e-9;
  });

describe('los tres moldes en los que todo va seguido', () => {
  /** En qué byte empieza lo que lleva ese nombre. */
  const byte = (molde: Seguido, texto: string): number =>
    4 *
    dondeEmpieza(
      molde,
      MOLDES[molde].findIndex((uno) => uno.texto === texto),
    );
  const mide = (molde: Seguido): number => 4 * dondeEmpieza(molde, MOLDES[molde].length);

  it('tienen cada cosa en el byte que dice el programa', () => {
    const donde = [
      `objeto ${String(mide('objeto'))} id ${String(byte('objeto', 'id'))} mover ${String(byte('objeto', 'x'))} dibujo ${String(byte('objeto', 'color'))} volumen ${String(byte('objeto', 'bulto'))}`,
      `fila ${String(mide('fila'))} clase ${String(byte('fila', '1'))} union ${String(byte('fila', 'bulto'))}`,
      `variant ${String(mide('variant'))} humo ${String(byte('variant', 'id'))} mide ${String(byte('variant', 'sobra'))} la mayor ${String(byte('variant', '1'))}`,
    ];
    expect(programa).toContain(donde.join(String.raw`\n`));
  });

  it.each(SEGUIDOS)('%s: cada pieza ocupa los bytes que cuenta su texto', (molde) => {
    const suyas = Map.groupBy(
      MOLDES[molde].map((uno, i) => ({ ...uno, desde: 4 * dondeEmpieza(molde, i) })),
      ({ pieza }) => pieza,
    );
    for (const [id, huecos] of suyas) {
      const [primero, ultimo] = [huecos[0], huecos.at(-1)];
      const { desde, hasta } = lamina.piezas.find((una) => una.id === id)?.ocupa ?? {};
      expect([desde, hasta], id).toEqual([
        primero?.desde,
        (ultimo?.desde ?? 0) + 4 * (ultimo?.palabras ?? 0) - 1,
      ]);
    }
  });

  it.each(SEGUIDOS)('%s: los huecos van uno detrás de otro y miden según sus bytes', (molde) => {
    const huecos = MOLDES[molde].map((uno, i) => ({
      ...uno,
      bordes: bordes(caja(REPOSO, `hueco-${molde}-${String(i)}`)),
    }));
    for (const [i, uno] of huecos.entries()) {
      const [de, a] = uno.bordes;
      expect((a - de + 0.2) / uno.palabras, uno.texto).toBeCloseTo(3.1, 9);
      expect(de, uno.texto).toBeGreaterThan(huecos[i - 1]?.bordes[1] ?? -Infinity);
    }
  });
});

describe('el humo', () => {
  it('en cada paso está en un solo molde, con sus siete números del movimiento', () => {
    expect(pasos).toHaveLength(8);
    for (const estado of pasos)
      for (const dato of MUEVEN)
        expect(
          montaje(estado).solidos.filter(({ id }) => id.split('/').at(-1) === dato),
          `${estado.en}, ${dato}`,
        ).toHaveLength(1);
  });

  it('en el papel hay uno en cada molde', () => {
    const { solidos } = montaje(REPOSO);
    for (const dato of MUEVEN)
      expect(
        solidos.filter(({ id }) => id.split('/').at(-1) === dato),
        dato,
      ).toHaveLength(5);
  });

  it.each(SEGUIDOS)('en %s los siete van seguidos', (en) => {
    const puestos = MUEVEN.map((dato) => caja({ en, habla: null }, dato));
    expect(puestos.every((uno) => dentro(uno, caja({ en, habla: null }, `bandeja-${en}`)))).toBe(true);
    for (const [i, uno] of puestos.entries())
      if (i > 0) expect(uno.en[0] - (puestos[i - 1]?.en[0] ?? 0)).toBeCloseTo(3.1, 9);
  });

  it.each(['arrays', 'ecs'] as const)('en %s cada número está en la bandeja que lleva su nombre', (en) => {
    const bandejas = BANDEJAS[en].flat().filter(({ deChispas }) => deChispas !== true);
    const estado: Estado = { en, habla: null };
    for (const { nombre, datos } of bandejas)
      for (const dato of datos)
        expect(dentro(caja(estado, dato), caja(estado, `bandeja-${en}-${nombre}`)), dato).toBe(true);
    // En los arrays hay que leer de siete sitios, y en el ECS, de cuatro.
    const suyas = bandejas.filter(({ datos }) => datos.some((dato) => MUEVEN.some((uno) => uno === dato)));
    expect(suyas).toHaveLength(en === 'arrays' ? 7 : 4);
  });

  it('en el array de la x caben los de una línea de caché, y este es el del byte 20', () => {
    const [[primera] = []] = BANDEJAS.arrays;
    expect(primera?.humos).toBe(16);
    const estado: Estado = { en: 'arrays', habla: null };
    const [izquierda] = bordes(caja(estado, 'bandeja-arrays-x'));
    const lugar = Math.floor((caja(estado, 'x').en[0] - izquierda) / 3.1);
    expect(lamina.piezas.find(({ id }) => id === 'arrays/x/este')?.ocupa?.desde).toBe(4 * lugar);
  });
});

it('los nombres de los datos son los de los moldes', () => {
  for (const molde of SEGUIDOS)
    expect(MOLDES[molde].flatMap(({ dato }) => (dato === undefined ? [] : [dato])).toSorted(), molde).toEqual(
      Object.keys(DATOS).toSorted(),
    );
});
