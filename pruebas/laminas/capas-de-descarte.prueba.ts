/** La lámina calcula qué queda delante y qué se ve. Aquí se compara con la salida del programa y con un trazador de rayos. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { fc, test } from '@fast-check/vitest';
import lamina from '#contenido/laminas/lam-capas-de-descarte/lamina.ts';
import {
  APERTURA,
  BARRIO,
  EN_EL_AIRE,
  EN_LA_ACERA,
  cajaDe,
  delanteDe,
  levanta,
} from '#contenido/laminas/lam-capas-de-descarte/ciudad.ts';
import type { Objeto } from '#contenido/laminas/lam-capas-de-descarte/ciudad.ts';
import {
  CONTADOS,
  EN_LA_IMAGEN,
  MALLAS,
  REPOSO,
  delante,
  estadoDelPaso,
  montaje,
  vistos,
} from '#contenido/laminas/lam-capas-de-descarte/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-capas-de-descarte/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const lineas = readFileSync('ejemplos/dibujar-menos/ciudad/resultados.json', 'utf8').split(String.raw`\n`);
const pasosDe = (cual: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === cual)?.pasos ?? []).map((_, i) => estadoDelPaso(cual, i));
const solido = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (hallado === undefined) throw new Error(`Falta ${id}`);
  return hallado;
};

it('las cuentas son las que imprime el programa', () => {
  const filas = lineas.flatMap((linea) => {
    const hallada = /^ {2}\D+?(?<objetos>\d+) +(?<triangulos>\d+) +(?<llamadas>\d+)$/u.exec(linea)?.groups;
    if (hallada === undefined) return [];
    return [[hallada['objetos'], hallada['triangulos'], hallada['llamadas']].map(Number)];
  });
  const mias = [CONTADOS.acera, CONTADOS.aire].flatMap(({ ciudad, frustum, oclusion, detalle, instancias }) =>
    [ciudad, frustum, oclusion, detalle, instancias].map(({ objetos, triangulos, llamadas }) => [
      objetos,
      triangulos,
      llamadas,
    ]),
  );
  expect(filas.slice(0, mias.length)).toEqual(mias);
  expect(lineas.find((linea) => linea.includes('en la imagen salen'))).toContain(String(EN_LA_IMAGEN));
});

it('la ciudad entera deja delante de cada cámara lo que cuenta el programa', () => {
  const ciudad = levanta([0, 50], [0, 50]).map(cajaDe);
  expect(ciudad).toHaveLength(CONTADOS.acera.ciudad.objetos);
  for (const [camara, { frustum }] of [
    [EN_LA_ACERA, CONTADOS.acera],
    [EN_EL_AIRE, CONTADOS.aire],
  ] as const) {
    const donde = delanteDe(camara);
    expect(ciudad.filter((caja) => donde(caja) !== 'fuera')).toHaveLength(frustum.objetos);
  }
});

const edificios = BARRIO.filter(({ clase }) => clase === 'edificio');
const deDelante = edificios.filter(({ id }) => delante('acera').has(id));
const RODAJAS = 600;
/** A cuánto encuentra esa caja un rayo que sale del ojo de la acera, si la encuentra. */
function choca(uno: Objeto, angulo: number, sube: number): number {
  const { ojo, rumbo } = EN_LA_ACERA;
  const hacia = [Math.cos(rumbo + angulo), sube, Math.sin(rumbo + angulo)];
  const [min, max] = cajaDe(uno);
  const tramos = hacia.map((d, i) => {
    const [a, b] = [((min[i] ?? 0) - (ojo[i] ?? 0)) / d, ((max[i] ?? 0) - (ojo[i] ?? 0)) / d];
    return [Math.min(a, b), Math.max(a, b)] as const;
  });
  const entra = Math.max(0, ...tramos.map(([a]) => a));
  return Math.min(...tramos.map(([, b]) => b)) > entra ? entra : Infinity;
}
const primero = (angulo: number, sube: number): string | undefined =>
  deDelante
    .map((uno) => ({ id: uno.id, lejos: choca(uno, angulo, sube) }))
    .filter(({ lejos }) => lejos < Infinity)
    .toSorted((a, b) => a.lejos - b.lejos)[0]?.id;
const anguloDe = (rodaja: number): number => ((rodaja + 0.5) / RODAJAS) * 2 * APERTURA - APERTURA;
/** Hasta dónde sube la imagen: 25 grados por encima de la vista. */
const LO_ALTO = Math.tan(EN_LA_ACERA.cabeceo + (25 * Math.PI) / 180);

test.prop([fc.nat(RODAJAS - 1), fc.double({ min: 0, max: LO_ALTO, noNaN: true })])(
  'el edificio que un rayo encuentra primero es de los que se ven',
  (rodaja, sube) => {
    const id = primero(anguloDe(rodaja), sube);
    if (id !== undefined) expect(vistos('acera').has(id), id).toBe(true);
  },
);

it('a cada edificio que se ve le llega algún rayo, y a los tapados ninguno', () => {
  const llegan = new Set<string>();
  for (let rodaja = 0; rodaja < RODAJAS; rodaja += 1) {
    const angulo = anguloDe(rodaja);
    for (const uno of deDelante) {
      // Lo primero que asoma de un edificio es lo más alto. Se busca justo por debajo.
      const lejos = choca(uno, angulo, 0);
      if (lejos === Infinity) continue;
      const cima = Math.min(LO_ALTO, (uno.alto - EN_LA_ACERA.ojo[1]) / lejos) * (1 - 1e-9);
      if (primero(angulo, cima) === uno.id) llegan.add(uno.id);
    }
  }
  expect([...llegan].toSorted()).toEqual(
    edificios
      .map(({ id }) => id)
      .filter((id) => vistos('acera').has(id))
      .toSorted(),
  );
});

/** Los edificios que siguen en pie en la maqueta. Los que se quitan quedan a ras de mesa. */
const enPie = (estado: Estado): readonly string[] => {
  const altos = new Map(
    montaje(estado).solidos.map((uno) => [uno.id, uno.forma === 'caja' ? uno.mide[1] : 0]),
  );
  return edificios.map(({ id }) => id).filter((id) => (altos.get(id) ?? 0) > 0.5);
};

it('cada capa hunde edificios y no vuelve a levantar ninguno', () => {
  for (const recorrido of ['desde-la-acera', 'desde-el-aire']) {
    const pasos = pasosDe(recorrido).filter(({ capa }) => capa !== 'ciudad' && capa !== 'arbol');
    pasos.slice(1).forEach((estado, i) => {
      const antes = pasos[i];
      if (antes === undefined) throw new Error('Falta el paso de antes');
      expect(enPie(antes)).toEqual(expect.arrayContaining([...enPie(estado)]));
    });
  }
  const [cuantosDelante, cuantosSeVen] = (['frustum', 'oclusion'] as const).map(
    (capa) => enPie({ desde: 'acera', capa }).length,
  );
  expect(cuantosDelante).toBe(deDelante.length);
  expect(cuantosSeVen).toBeLessThan(deDelante.length / 2);
});

it('llevan ventanas tantos edificios como mallas buenas salen de las cuentas del programa', () => {
  const [bueno, basto, arbolBueno, arbolBasto] = MALLAS.map(({ triangulos }) => triangulos);
  const { oclusion, detalle } = CONTADOS.acera;
  const repartos = Array.from({ length: oclusion.objetos + 1 }, (_, altos) => ({
    altos,
    bajos: oclusion.objetos - altos,
  }))
    .filter(({ altos, bajos }) => altos * (bueno ?? 0) + bajos * (arbolBueno ?? 0) === oclusion.triangulos)
    .flatMap(({ altos, bajos }) =>
      Array.from({ length: (altos + 1) * (bajos + 1) }, (_, i) => ({
        conVentanas: i % (altos + 1),
        redondos: Math.floor(i / (altos + 1)),
      })).filter(
        ({ conVentanas, redondos }) =>
          conVentanas * (bueno ?? 0) +
            (altos - conVentanas) * (basto ?? 0) +
            redondos * (arbolBueno ?? 0) +
            (bajos - redondos) * (arbolBasto ?? 0) ===
          detalle.triangulos,
      ),
    );
  // Solo hay una manera de que salgan esos triángulos.
  expect(repartos).toHaveLength(1);
  const conVentanas = montaje({ desde: 'acera', capa: 'detalle' }).solidos.filter(
    ({ id, pieza }) => id.endsWith('/ventanas') && pieza === 'detalle',
  );
  expect(conVentanas).toHaveLength(repartos[0]?.conVentanas ?? NaN);
});

it('un edificio lleva en la imagen el color que tiene en la maqueta', () => {
  const caras = montaje(REPOSO).solidos.filter(({ id }) => id.startsWith('cara-edificio-'));
  const delBarrio = caras.filter(({ id }) => edificios.some((uno) => id.startsWith(`cara-${uno.id}/`)));
  expect(delBarrio.length).toBeGreaterThan(20);
  for (const { id, material } of delBarrio)
    expect(material, id).toBe(solido(REPOSO, id.slice('cara-'.length).split('/')[0] ?? '').material);
});

it('las tres tiras están a la misma escala', () => {
  const largo = (id: string): number => {
    const tira = solido({ desde: 'acera', capa: 'oclusion' }, id);
    return tira.forma === 'caja' ? tira.mide[0] : NaN;
  };
  const { ciudad, frustum, oclusion } = CONTADOS.acera;
  expect(largo('tira-frustum') / largo('tira-ciudad')).toBeCloseTo(frustum.objetos / ciudad.objetos, 9);
  expect(largo('tira-oclusion') / largo('tira-ciudad')).toBeCloseTo(oclusion.objetos / ciudad.objetos, 9);
});
