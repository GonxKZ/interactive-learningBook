import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { caminoA, esHoja, paginaDe, pisos, RAIZ } from './arbol.ts';
import type { Arbol } from './arbol.ts';
import { ARRIBA_HAY_SITIO, ARRIBA_LLENO, DOS_PISOS } from './arboles.ts';
import { alternativas, iniciar, PROTOCOLOS, quienesTienen, reducir } from './hilos.ts';
import type { Configuracion, Estado, Protocolo } from './hilos.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/motor-de-almacenamiento/pestillos/resultados.json', 'utf8')),
);
const impreso = pasos.find(({ id }) => id === 'ordenes')?.salida ?? '';

const con = (protocolo: Protocolo, resto: Partial<Configuracion> = {}): Estado =>
  iniciar({ protocolo, arbol: DOS_PISOS, buscan: [40], mete: 35, guion: [], ...resto });

interface Historia {
  readonly orden: readonly string[];
  readonly estado: Estado;
}
/** Todas las maneras de mezclarse, cada una con su orden. */
function* todas(estado: Estado, orden: readonly string[] = []): Generator<Historia> {
  const pueden = alternativas(estado);
  if (pueden.length === 0) yield { orden, estado };
  for (const accion of pueden) yield* todas(reducir(estado, accion).estado, [...orden, accion.hilo]);
}

/** Cómo puede acabar todo, sin volver a mirar lo que hay detrás de una situación que ya ha salido. */
function finales(inicial: Estado): readonly Estado[] {
  const vistas = new Set<string>();
  const acaban: Estado[] = [];
  const faltan = [inicial];
  for (let estado = faltan.pop(); estado !== undefined; estado = faltan.pop()) {
    // Lo que cada uno lleve esperado no cambia nada de lo que puede pasar.
    const clave = JSON.stringify([estado.arbol, estado.hilos.map((hilo) => ({ ...hilo, esperado: 0 }))]);
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    const pueden = alternativas(estado);
    if (pueden.length === 0) acaban.push(estado);
    for (const accion of pueden) faltan.push(reducir(estado, accion).estado);
  }
  return acaban;
}

const hojas = (arbol: Arbol): readonly number[] =>
  (pisos(arbol).at(-1) ?? []).flatMap((id) => paginaDe(arbol, id).claves);
const clavesDe = (arbol: Arbol): readonly number[] =>
  arbol.paginas.filter(esHoja).flatMap(({ claves }) => claves);

describe('sin nada, como en el programa', () => {
  const historias = [...todas(con('nada'))];
  const fallan = historias.filter(({ estado }) => estado.hilos[0]?.encontrada === false);

  it('hay diez maneras, y en seis no se encuentra la 40', () => {
    expect(impreso).toMatch(new RegExp(`con nada +${historias.length} +${fallan.length}\n`));
  });
  it('el primero que falla es el mismo', () => {
    const primero = fallan.map(({ orden }) => orden.map((id) => id.replace('-1', '')).join(', '));
    expect(primero).toContain('busca, mete, mete, busca, mete');
    expect(impreso).toContain('El primero que falla: busca, mete, mete, busca, mete');
  });
});

describe.each(PROTOCOLOS.filter((uno) => uno !== 'nada'))('con pestillos, %s', (protocolo) => {
  it.each([
    ['dos pisos', DOS_PISOS, [40]],
    ['tres pisos y arriba hay sitio', ARRIBA_HAY_SITIO, [70]],
    ['tres pisos y arriba está lleno', ARRIBA_LLENO, [40]],
  ] as const)('%s: siempre se encuentra, y al final está todo', (_, arbol, buscan) => {
    const acaban = finales(con(protocolo, { arbol, buscan }));
    expect(acaban.length).toBeGreaterThan(0);
    for (const estado of acaban) {
      expect(estado.hilos.map(({ fase, tiene }) => [fase, tiene.length])).toEqual(
        estado.hilos.map(() => ['acabado', 0]),
      );
      expect(estado.hilos[0]?.encontrada).toBe(true);
      expect(hojas(estado.arbol)).toEqual([...clavesDe(arbol), 35].toSorted((a, b) => a - b));
      expect(pisos(estado.arbol)).toEqual(estado.sitios);
    }
  });
});

it('nadie coge para escribir una página que tiene otro', () => {
  let estado = con('cangrejo', { buscan: [40, 60] });
  for (const accion of [
    'busca-1',
    'busca-2',
    'mete',
    'busca-1',
    'mete',
    'busca-1',
    'busca-2',
    'busca-2',
    'mete',
  ]) {
    estado = reducir(estado, { tipo: 'avanza', hilo: accion }).estado;
    for (const { id } of estado.arbol.paginas) {
      const modos = quienesTienen(estado, id).map(({ modo }) => modo);
      expect(modos.length <= 1 || modos.every((modo) => modo === 'leer')).toBe(true);
    }
  }
});

it('si a la de debajo de la raíz le queda sitio, la raíz se suelta antes de partir la hoja', () => {
  const alCrear = (arbol: Arbol): readonly string[] => {
    let estado = con('cangrejo', { arbol, buscan: [] });
    while (estado.hilos[0]?.fase !== 'crea')
      estado = reducir(estado, { tipo: 'avanza', hilo: 'mete' }).estado;
    return estado.hilos[0].tiene;
  };
  expect(alCrear(ARRIBA_HAY_SITIO)).not.toContain(RAIZ);
  expect(alCrear(ARRIBA_LLENO)).toContain(RAIZ);
});

it('con optimismo, si la hoja está llena se empieza otra vez', () => {
  let estado = con('optimista', { buscan: [] });
  const tipos: string[] = [];
  for (let [accion] = alternativas(estado); accion !== undefined; [accion] = alternativas(estado)) {
    const paso = reducir(estado, accion);
    estado = paso.estado;
    tipos.push(...paso.sucesos.map(({ tipo }) => tipo));
  }
  expect(tipos.filter((tipo) => tipo === 'otra-vez')).toHaveLength(1);
  expect(caminoA(estado.arbol, 35)).toEqual([RAIZ, 'C']);
});
