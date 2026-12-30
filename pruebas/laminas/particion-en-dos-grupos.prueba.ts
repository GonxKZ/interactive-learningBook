/** Con el cable partido no pasa nada de una isla a la otra, y cada una contesta con lo que tiene. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-particion-en-dos-grupos/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-particion-en-dos-grupos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-particion-en-dos-grupos/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
const loQueDice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
const pasos = (recorrido: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map((_, i) =>
    estadoDelPaso(recorrido, i),
  );
const TODOS = [REPOSO, ...pasos('contestar'), ...pasos('callarse')];

/** Los sobres que hay en el agua: los que no se han mandado están guardados, y son diminutos. */
const enElAgua = (estado: Estado, lado: 'norte' | 'sur'): readonly Solido[] =>
  montaje(estado).solidos.filter(
    (solido) => solido.id.startsWith(`sobre-${lado}-`) && 'mide' in solido && solido.mide[0] > 1,
  );
/** Hacia dónde apunta la aguja corta, en horas. */
const horaDe = (persona: 'ana' | 'bea'): number => {
  const aguja = buscar(REPOSO, `${persona}-horario`);
  if (aguja.forma !== 'hilo') throw new Error('la aguja es un hilo');
  const [x, y] = [aguja.hasta[0] - aguja.en[0], aguja.hasta[1] - aguja.en[1]];
  // La esfera está tumbada hacia atrás, y desde delante se ve aplastada.
  return ((Math.atan2(x, y / Math.sin(1.05)) / (2 * Math.PI)) * 12 + 12) % 12;
};

it('Ana escribe en el norte, y Bea lee después en el sur lo de antes', () => {
  expect([loQueDice(REPOSO, 'ana-pide'), loQueDice(REPOSO, 'ana-contesta')]).toEqual(['x=1', 'hecho']);
  expect([loQueDice(REPOSO, 'bea-pide'), loQueDice(REPOSO, 'bea-contesta')]).toEqual(['x?', '0']);
  expect([loQueDice(REPOSO, 'norte-valor'), loQueDice(REPOSO, 'sur-valor')]).toEqual(['x 1', 'x 0']);
  expect(horaDe('ana')).toBeLessThan(horaDe('bea'));
});

it('la copia del sur vale lo mismo en todos los pasos', () => {
  for (const estado of TODOS) expect(loQueDice(estado, 'sur-valor')).toBe('x 0');
});

it('cuando se corta el cable, las dos copias valen 0', () => {
  const [corte] = pasos('contestar');
  expect(corte && loQueDice(corte, 'norte-valor')).toBe('x 0');
});

describe('el corte', () => {
  it('ningún sobre pasa de la mitad del agua', () => {
    for (const estado of TODOS) {
      for (const { en } of enElAgua(estado, 'norte')) expect(en[0]).toBeLessThan(0);
      for (const { en } of enElAgua(estado, 'sur')) expect(en[0]).toBeGreaterThan(0);
    }
  });

  it('los dos cabos del cable no se tocan', () => {
    const [norte, sur] = (['norte', 'sur'] as const).map((lado) => {
      const cabo = buscar(REPOSO, `cable-${lado}`);
      return cabo.forma === 'hilo' ? cabo.hasta[0] : Number.NaN;
    });
    expect((sur ?? 0) - (norte ?? 0)).toBeGreaterThan(3);
  });
});

it('si el norte espera, guarda el 1 aunque a Ana no le haya dicho nada', () => {
  for (const estado of pasos('espera-el-norte')) {
    expect([loQueDice(estado, 'norte-valor'), loQueDice(estado, 'sur-valor')]).toEqual(['x 1', 'x 0']);
    expect(loQueDice(estado, 'ana-contesta')).toBe('');
  }
});

it('si lo que se pierde es la contestación, el sur ya lo tiene y Ana no lo sabe', () => {
  const fin = pasos('se-pierde-la-vuelta').at(-1) ?? REPOSO;
  expect([loQueDice(fin, 'norte-valor'), loQueDice(fin, 'sur-valor')]).toEqual(['x 1', 'x 1']);
  expect([loQueDice(fin, 'bea-contesta'), loQueDice(fin, 'ana-contesta')]).toEqual(['1', '']);
  expect([enElAgua(fin, 'norte').length, enElAgua(fin, 'sur').length]).toEqual([0, 1]);
});

it('cuando hacen falta cuatro de las seis, solo contesta el lado que las tiene', () => {
  const numeros = (estado: Estado, lado: 'norte' | 'sur'): readonly string[] =>
    montaje(estado)
      .solidos.filter(({ id, pieza }) => id.includes('-maquina-') && pieza === lado)
      .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto))
      .toSorted();
  const cuentas = pasos('la-mayoria').map((estado) => [
    ...(['norte', 'sur'] as const).map((lado) => numeros(estado, lado).length),
    loQueDice(estado, 'ana-contesta'),
    loQueDice(estado, 'bea-contesta'),
  ]);
  expect(cuentas).toEqual([
    [3, 3, '', ''],
    [4, 2, 'hecho', ''],
    [4, 2, 'hecho', ''],
  ]);
  expect(numeros(pasos('la-mayoria').at(-1) ?? REPOSO, 'norte')).toEqual(['1', '2', '3', '4']);
});

it('si el sur se calla, a Bea no le llega nada, y el sur sigue preguntando', () => {
  const callado = pasos('callarse');
  for (const estado of callado) expect(loQueDice(estado, 'bea-contesta')).toBe('');
  const cuantos = callado.map((estado) => enElAgua(estado, 'sur').length);
  expect(cuantos).toEqual([...cuantos].sort((a, b) => a - b));
  expect(cuantos.at(-1)).toBeGreaterThan(cuantos[0] ?? 0);
});
