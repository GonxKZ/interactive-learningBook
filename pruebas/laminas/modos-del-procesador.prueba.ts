import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/lamina.ts';
import {
  DEL_PROGRAMA,
  estadoDelPaso,
  huecoDe,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-modos-del-procesador-y-puertas-de-entrada/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen } from './solidos.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ recorrido: id, paso, pieza })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
/** Los pasos se cuentan desde 1, como en la lámina. */
const en = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso - 1);
const alto = (solido: Solido): number => ('mide' in solido ? solido.mide[1] : 0);
/** El núcleo está detrás de la pared y encima de ella. El resto, delante. */
const estaEnElNucleo = ([, y, z]: V3): boolean => z < 0 && y > 8;

describe('el montaje de los modos del procesador', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    for (const { recorrido, paso, pieza } of PASOS) {
      const suyos = montaje(estadoDelPaso(recorrido, paso)).solidos.filter((uno) => uno.pieza === pieza);
      expect(
        suyos.some(({ luz }) => (luz ?? 0) >= 0.8),
        `${recorrido} ${String(paso + 1)}`,
      ).toBe(true);
    }
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo más que la luz', () => {
    const sinLuz = (estado: Estado): string =>
      JSON.stringify(montaje(estado).solidos.map(({ luz: _, pieza: __, ...resto }) => resto));
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(sinLuz(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          sinLuz(estadoDelPaso(id, i)),
        );
      });
  });

  it('la letra cabe en su papel', () => {
    for (const estado of TODOS) expect(letrasQueSeSalen(montaje(estado).solidos)).toEqual([]);
  });
});

describe('la pared', () => {
  it('tiene 256 puertas, contando las tres que se abren', () => {
    const { solidos } = montaje(REPOSO);
    const cuantas = solidos
      .filter(({ id }) => id.startsWith('puertas-de-'))
      .map(({ copias }) => {
        const [x, y, z] = copias?.cuantas ?? [1, 1, 1];
        return x * y * z - (copias?.menos === undefined ? 0 : 1);
      });
    const sueltas = solidos.filter(({ id }) => /^puerta-(?:13|14|reloj)$/u.test(id));
    expect(cuantas.reduce((total, una) => total + una, 0) + sueltas.length).toBe(256);
  });

  it('la 13 y la 14 van seguidas en la fila de Intel, y la del reloj está en otra', () => {
    const [trece, catorce, reloj] = (['13', '14', 'reloj'] as const).map(huecoDe);
    expect(trece?.base).toBe(catorce?.base);
    expect(reloj?.base).toBeLessThan(trece?.base ?? 0);
    const primeras = buscar(REPOSO, 'puertas-de-fallos');
    const paso = primeras.copias?.paso[0] ?? 0;
    expect(trece?.x).toBeCloseTo(primeras.en[0] + 13 * paso);
    expect(catorce?.x).toBeCloseTo(primeras.en[0] + 14 * paso);
  });

  it('solo se abre la puerta por la que se entra, y con `syscall` ninguna', () => {
    const abiertas = (estado: Estado): readonly string[] =>
      ['13', '14', 'reloj'].filter((cual) => (buscar(estado, `puerta-${cual}`).giro?.[1] ?? 0) !== 0);
    expect(abiertas(en('tropezar', 3))).toEqual(['13']);
    expect(abiertas(en('colarse', 3))).toEqual(['14']);
    expect(abiertas(en('interrumpir', 2))).toEqual(['reloj']);
    for (const paso of [1, 2, 3, 4, 5]) expect(abiertas(en('pedir', paso))).toEqual([]);
  });
});

describe('quién entra, y con qué permiso', () => {
  it('la bola no está en el núcleo sin el permiso, y mientras lo tiene lo lleva puesto', () => {
    for (const estado of TODOS) {
      const [bola, permiso] = [buscar(estado, 'bola').en, buscar(estado, 'permiso').en];
      expect(bola[0] === permiso[0] && bola[2] === permiso[2]).toBe(estado.nivel === 0);
      if (estaEnElNucleo(bola)) expect(estado.nivel).toBe(0);
    }
  });

  it('el número del nivel que vale es el que está levantado', () => {
    for (const estado of TODOS) {
      const [tres, cero] = [buscar(estado, 'placa-del-3'), buscar(estado, 'placa-del-0')];
      expect(alto(tres) > alto(cero)).toBe(estado.nivel === 3);
    }
  });

  it('un salto al núcleo se queda en la pared, y el nivel no cambia', () => {
    const topa = en('colarse', 2);
    expect(topa.nivel).toBe(3);
    expect(estaEnElNucleo(buscar(topa, 'bola').en)).toBe(false);
    const salto = buscar(topa, 'salto-al-nucleo');
    expect(salto.forma === 'hilo' ? salto.hasta[2] : -1).toBeGreaterThan(0);
  });
});

describe('lo que se guarda del programa', () => {
  const cruzan = (estado: Estado): readonly string[] =>
    [...DEL_PROGRAMA.map((cual) => `valor-de-${cual}`), 'codigo-de-error'].filter((id) =>
      estaEnElNucleo(buscar(estado, id).en),
    );
  it('por la tabla cruzan cinco registros a la pila, y el código de error solo si es un fallo', () => {
    const cinco = DEL_PROGRAMA.map((cual) => `valor-de-${cual}`);
    expect(cruzan(en('tropezar', 4))).toEqual([]);
    expect(cruzan(en('tropezar', 5))).toEqual([...cinco, 'codigo-de-error']);
    expect(cruzan(en('colarse', 4))).toEqual([...cinco, 'codigo-de-error']);
    expect(cruzan(en('interrumpir', 4))).toEqual(cinco);
  });
  it('en la pila queda más arriba lo último que se apila', () => {
    const alturas = DEL_PROGRAMA.map((cual) => buscar(en('tropezar', 5), `valor-de-${cual}`).en[1]);
    expect(alturas).toEqual(alturas.toSorted((a, b) => a - b));
    expect(new Set(alturas).size).toBe(5);
  });
  it('con `syscall` no cruza nada: la dirección de vuelta va a `rcx` y las banderas, a `r11`', () => {
    const dentro = en('pedir', 5);
    expect(cruzan(dentro)).toEqual([]);
    for (const [copia, registro] of [
      ['valor-de-copia-de-rip', 'casilla-de-rcx'],
      ['valor-de-copia-de-rflags', 'casilla-de-r11'],
    ] as const)
      expect(buscar(dentro, copia).en[0]).toBe(buscar(dentro, registro).en[0]);
  });
  it('se apagan las banderas marcadas, y entre ellas la de las interrupciones', () => {
    const bajas = (estado: Estado): readonly number[] =>
      Array.from({ length: 8 }, (_, i) => i).filter(
        (i) => alto(buscar(estado, `bandera-${String(i)}`)) < 0.2,
      );
    expect(bajas(en('pedir', 3))).toEqual([]);
    const apagadas = bajas(en('pedir', 4));
    const laDeInterrupciones = Array.from({ length: 8 }, (_, i) => i).find(
      (i) => buscar(REPOSO, `bandera-${String(i)}`).impresos?.[0]?.texto === 'IF',
    );
    expect(apagadas).toContain(laDeInterrupciones);
    const marcas = [0, 1, 2].map((i) => buscar(REPOSO, `marca-${String(i)}`).en[0]);
    expect(apagadas.map((i) => buscar(REPOSO, `bandera-${String(i)}`).en[0])).toEqual(marcas);
  });
});

it('la dirección de la rutina sale de los tres trozos de su puerta', () => {
  const junta = en('colarse', 4);
  const trozos = ['alto', 'medio', 'bajo'].map((cual) => buscar(junta, `trozo-${cual}`));
  expect(new Set(trozos.map((uno) => uno.en[2])).size).toBe(1);
  // De los bits de más peso a los de menos, y uno al lado de otro.
  expect(trozos.map(({ impresos }) => impresos?.[0]?.texto)).toEqual(['63…32', '31…16', '15…0']);
  const bordes = trozos.map((uno) =>
    'mide' in uno ? [uno.en[0] - uno.mide[0] / 2, uno.en[0] + uno.mide[0] / 2] : [],
  );
  expect((bordes[1]?.[0] ?? 0) - (bordes[0]?.[1] ?? 0)).toBeCloseTo(0.12);
  expect((bordes[2]?.[0] ?? 0) - (bordes[1]?.[1] ?? 0)).toBeCloseTo(0.12);
});

it('la señal cae sobre la instrucción que la ha causado, y el reloj no manda ninguna', () => {
  for (const [recorrido, paso, texto] of [
    ['tropezar', 6, 'señal'],
    ['colarse', 5, 'SIGSEGV'],
  ] as const) {
    const estado = en(recorrido, paso);
    const senal = buscar(estado, 'senal');
    expect(senal.impresos?.[0]?.texto).toBe(texto);
    expect(senal.en[0]).toBe(buscar(estado, `instruccion-${estado.instruccion}`).en[0]);
  }
  expect(buscar(en('interrumpir', 5), 'senal').impresos).toEqual([]);
});
