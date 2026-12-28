/** Cada puerta y cada ventana, contra lo que contestó el compilador en el programa del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-send-y-sync/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-send-y-sync/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-send-y-sync/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const salida = readFileSync('ejemplos/hilos-en-rust/tipos/resultados.json', 'utf8').replaceAll('\\n', '\n');
/** Lo que se imprimió de un tipo: si es `Send` y si es `Sync`. */
const contesta = (tipo: string): readonly boolean[] => {
  const linea = salida.split('\n').find((una) => una.startsWith(`${tipo} `));
  if (linea === undefined) throw new RangeError(`El programa no pregunta por ${tipo}`);
  return linea
    .slice(24)
    .trim()
    .split(/\s+/u)
    .map((uno) => uno === 'sí');
};
const el = (id: string, estado: Estado = REPOSO): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay «${id}»`);
  return solido;
};
const dicho = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join('');
/** Abierta la hoja gira sobre su bisagra. */
const abierta = (fila: string, que: 'send' | 'sync', estado: Estado = REPOSO): boolean =>
  Math.abs(el(`${que}/${fila}/hoja`, estado).giro?.[1] ?? 0) > 45;

describe('las cuatro filas', () => {
  it.each([
    ['numero', 'i32', 'i32'],
    ['arc', 'Arc<T>', 'Arc<i32>'],
    ['mutex', 'Mutex<T>', 'Mutex<Cell<i32>>'],
    ['cell', 'Cell<T>', 'Cell<i32>'],
    ['guardian', 'MutexGuard<T>', "MutexGuard<'static, i32>"],
    ['rc', 'Rc<T>', 'Rc<i32>'],
    ['crudo', '*const T', '*const i32'],
  ] as const)('%s pasa por donde dice el compilador', (pieza, dice, tipo) => {
    expect(dicho(el(pieza))).toBe(dice);
    const fila = lamina.piezas.find(({ id }) => id === pieza)?.padre ?? '';
    expect([abierta(fila, 'send'), abierta(fila, 'sync')]).toEqual(contesta(tipo));
    expect(Math.abs(el(pieza).en[2] - el(`send/${fila}/hoja`).en[2])).toBeLessThan(2.6);
  });

  it('son las cuatro combinaciones, sin repetir ninguna', () => {
    const filas = ['las-dos', 'solo-mandar', 'solo-compartir', 'ninguna'];
    const combinaciones = filas.map(
      (fila) => `${String(abierta(fila, 'send'))} ${String(abierta(fila, 'sync'))}`,
    );
    expect(new Set(combinaciones).size).toBe(4);
  });
});

describe('el contador que se va montando', () => {
  it('crece por fuera, y sus puertas se abren y se cierran', () => {
    const pasos = [0, 1, 2, 3].map((i) => {
      const estado = estadoDelPaso('compartir-un-contador', i);
      return [
        dicho(el('montado', estado)),
        abierta('montado', 'send', estado),
        abierta('montado', 'sync', estado),
      ];
    });
    // `rustc` 1.98.1 contesta esto mismo de los cuatro.
    expect(pasos).toEqual([
      ['Cell<T>', true, false],
      ['Mutex<Cell<T>>', true, true],
      ['Rc<Mutex<Cell<T>>>', false, false],
      ['Arc<Mutex<Cell<T>>>', true, true],
    ]);
    expect(dicho(el('montado'))).toBe('Arc<Mutex<Cell<T>>>');
  });
});

describe('la puerta y la ventana cerradas', () => {
  const partes = (que: 'send' | 'sync'): readonly Solido[] =>
    montaje(REPOSO).solidos.filter(({ id }) => id.startsWith(`${que}/ninguna/`));
  /** Dónde empieza y dónde acaba, de abajo arriba, lo que tiene el color de estar cerrada. */
  const negro = (que: 'send' | 'sync'): readonly [number, number] => {
    const suyas = partes(que).filter(({ material }) => material === 'resina');
    const alto = (solido: Solido): number => ('mide' in solido ? solido.mide[1] : 0);
    return [
      Math.min(...suyas.map(({ en }) => en[1])),
      Math.max(...suyas.map((solido) => solido.en[1] + alto(solido))),
    ];
  };

  it('la puerta llega al suelo, y la ventana no', () => {
    const [puerta, ventana] = [negro('send'), negro('sync')];
    expect(ventana[0] - puerta[0]).toBeGreaterThan(0.4);
    expect(ventana[1]).toBeCloseTo(puerta[1]);
  });
  it('la puerta tiene pomo, y la ventana, listones', () => {
    const [enLaPuerta, enLaVentana] = [partes('send'), partes('sync')].map((suyas) =>
      suyas.map(({ id }) => id),
    );
    expect(enLaPuerta?.filter((id) => id.includes('/pomo'))).toHaveLength(1);
    expect(enLaVentana?.filter((id) => id.includes('/liston/')).length).toBeGreaterThan(2);
    expect(enLaVentana?.some((id) => id.includes('/pomo'))).toBe(false);
  });
});
