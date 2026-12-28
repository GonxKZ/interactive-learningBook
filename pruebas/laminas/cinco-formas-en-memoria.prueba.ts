/** Los moldes, medidos contra lo que imprime el programa del capítulo, y el mismo humo al pasar de uno a otro. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-formas-en-memoria/lamina.ts';
import {
  BANDEJAS,
  CLASES,
  DATOS,
  MOLDES,
  MUEVEN,
  REPOSO,
  SISTEMAS,
  dondeEmpieza,
  estadoDelPaso,
  moldeDe,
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

/** Los pasos de un caso: lo que dicen y cómo está todo. */
const caso = (id: string): readonly { readonly texto: string; readonly estado: Estado }[] =>
  (lamina.recorridos.find((uno) => uno.id === id)?.pasos ?? []).map(({ texto }, i) => ({
    texto,
    estado: estadoDelPaso(id, i),
  }));
const ids = (estado: Estado): readonly string[] => montaje(estado).solidos.map(({ id }) => id);

describe('lo que ocurre en los casos', () => {
  it.each(['fila', 'variant'] as const)('%s mide lo mismo con las tres clases', (molde) => {
    const sobran = Object.keys(CLASES).map((clase) => {
      const huecos = moldeDe(molde, clase === 'chispa' || clase === 'metralla' ? clase : 'humo');
      expect(
        huecos.reduce((suma, { palabras }) => suma + 4 * palabras, 0),
        clase,
      ).toBe(60);
      return huecos.reduce((suma, { palabras, sobra }) => suma + (sobra === true ? 4 * palabras : 0), 0);
    });
    expect(sobran).toEqual([12, 8, 0]);
  });

  it('cada fila sobra lo que dice su paso', () => {
    const [chispa, humo, metralla] = caso('una-fila-para-las-tres');
    expect(chispa?.texto).toContain('sobran 12');
    expect(humo?.texto).toContain('Sobran 8');
    expect(ids(metralla?.estado ?? REPOSO).filter((id) => id.startsWith('nombre-fila-'))).toEqual([]);
  });

  it('con un 3 el hilo cae fuera de la mesa, y con un 1 no hay nada fuera', () => {
    const [bien, mal] = caso('un-tres-en-la-tabla');
    const [, borde] = bordes(caja(REPOSO, 'mesa'));
    expect(ids(bien?.estado ?? REPOSO)).not.toContain('mas-alla-fila');
    const [empieza] = bordes(caja(mal?.estado ?? REPOSO, 'mas-alla-fila'));
    expect(empieza).toBeGreaterThan(borde);
  });

  it('sube lo que se lee, con los bytes que se dicen', () => {
    const suben = caso('lo-que-se-lee').map(({ estado }) => {
      const quietos = new Map(
        montaje({ en: estado.en, habla: estado.habla }).solidos.map((uno) => [uno.id, uno]),
      );
      const subidos = montaje(estado).solidos.filter(
        (uno) => uno.forma === 'caja' && uno.en[1] > (quietos.get(uno.id)?.en[1] ?? Infinity) + 1,
      );
      return subidos
        .filter(({ id }) => !/\/(?:nombre|bombilla)$/u.test(id))
        .reduce((suma, uno) => suma + (uno.forma === 'caja' ? (uno.mide[0] + 0.12) / 3.1 : 0) * 4, 0);
    });
    // El número de la clase de la fila es un byte. En el dibujo se lleva la palabra entera, con su relleno.
    const [objeto, fila, arrays, ecs] = suben;
    expect([objeto, (fila ?? 0) - 3, arrays, ecs].map((bytes) => Math.round(bytes ?? 0))).toEqual([
      36, 29, 28, 40,
    ]);
    for (const [i, bytes] of ['36 bytes', '29 de 60', '28', '40'].entries())
      expect(caso('lo-que-se-lee')[i]?.texto).toContain(bytes);
  });

  it('un fotograma del ECS da los números que se escriben, con la cuenta hecha en float', () => {
    const f = Math.fround;
    const dt = f(1 / 128);
    const alCaer = f(1 + f(0.5 * dt));
    const frenada = f(alCaer * f(127 / 128));
    const y = f(2 + f(frenada * dt));
    const { caer, frenar, avanzar, rebotar } = SISTEMAS;
    expect([caer.vy, frenar.vy, avanzar.y, rebotar.brillo].map(f)).toEqual([
      alCaer,
      frenada,
      y,
      f(127 / 128),
    ]);
    const cifra = (n: number): string => n.toFixed(4).replace('.', ',');
    const textos = caso('un-fotograma-del-ecs').map(({ texto }) => texto);
    for (const [i, n] of [alCaer, frenada, y, 127 / 128].entries()) expect(textos[i + 1]).toContain(cifra(n));
  });

  it('un letrero no tapa a otro', () => {
    for (const { estado } of caso('un-fotograma-del-ecs')) {
      const puestos = montaje(estado).solidos.flatMap((uno) =>
        uno.forma === 'caja' && uno.id.startsWith('vale-') && uno.mide[0] > 3 ? [uno] : [],
      );
      for (const [i, uno] of puestos.entries())
        for (const otro of puestos.slice(i + 1).filter(({ id }) => id.split('/')[0] !== uno.id.split('/')[0]))
          expect(Math.abs(uno.en[0] - otro.en[0]), `${uno.id} y ${otro.id}`).toBeGreaterThan(
            (uno.mide[0] + otro.mide[0]) / 2,
          );
    }
  });

  it('al apagarse, el último ocupa el sitio del que se va y queda una fila menos', () => {
    const [antes, hueco, despues] = caso('se-apaga-un-humo').map(({ estado }) => estado);
    if (antes === undefined || hueco === undefined || despues === undefined) throw new Error('Faltan pasos');
    const primero = caja(antes, 'id').en[0];
    expect(ids(hueco)).not.toContain('id');
    expect(caja(despues, 'ultimo-ecs-entidad').en[0]).toBeCloseTo(primero, 9);
    const cuantas = (estado: Estado, id: string): number | undefined =>
      montaje(estado).solidos.find((uno) => uno.id === id)?.copias?.cuantas[0];
    expect([antes, despues].map((estado) => cuantas(estado, 'ecs-velocidad/los-demas'))).toEqual([4, 3]);
    expect([antes, despues].map((estado) => cuantas(estado, 'arrays-y/los-demas'))).toEqual([8, 8]);
  });
});
