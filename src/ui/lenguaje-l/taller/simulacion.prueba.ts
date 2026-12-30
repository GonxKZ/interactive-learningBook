import { describe, expect, it } from 'vitest';
import { analizar, type ProgramaComprobado } from '#dominio/lenguaje-l/analisis.ts';
import type { Particula } from '#dominio/lenguaje-l/anfitrion.ts';
import { PROGRAMAS_DEL_TALLER, variar } from '#dominio/lenguaje-l/taller/programas.ts';
import { grabar } from './grabado.ts';
import { LADO, repartirParticulas } from './reparto.ts';
import { DT, simular } from './simulacion.ts';

function comprobar(fuente: string): ProgramaComprobado {
  const { comprobado } = analizar(fuente);
  if (comprobado === null) throw new TypeError(`No está bien escrito:\n${fuente}`);
  return comprobado;
}

describe('las partículas del taller', () => {
  it('empiezan dentro de la caja y siempre en el mismo sitio', () => {
    const particulas = repartirParticulas(2000);
    expect(particulas.every(({ x, y }) => x > 0 && x < LADO && y > 0 && y < LADO)).toBe(true);
    expect(repartirParticulas(100)).toEqual(particulas.slice(0, 100));
  });

  it.each(PROGRAMAS_DEL_TALLER.map(({ id, fuente }) => [id, fuente] as const))(
    'en «%s», lo que se cuenta de una es lo que después le pasa',
    (_, fuente) => {
      const simulacion = simular(comprobar(fuente), repartirParticulas(100));
      for (let paso = 0; paso < 120; paso += 1) {
        const anunciado = simulacion.observar(paso % 100).despues;
        expect(simulacion.avanzar()).toBe(true);
        expect(simulacion.caja.leer(paso % 100)).toEqual(anunciado);
      }
      expect(simulacion.pasos).toBe(120);
    },
  );

  it('las que fallan se cuentan juntas si es por lo mismo', () => {
    const simulacion = simular(
      comprobar('regla r(p: Particula, dt: Num) -> Particula { devuelve p con { edad: 6 / (p.id % 4) }; }'),
      repartirParticulas(100),
    );
    expect(simulacion.observar(1).fallos).toEqual([]);
    simulacion.avanzar();
    expect(simulacion.observar(1).fallos).toMatchObject([
      { cuantas: 25, primero: { id: 0n, regla: 'r', fallo: { clase: 'division-por-cero' } } },
    ]);
  });

  it('`principal` se ejecuta una vez, y lo que ha valido cada trozo se ve junto con lo de la regla', () => {
    const comprobado = comprobar(`fn principal() { escribe("hola"); }
regla sube(p: Particula, dt: Num) -> Particula { escribe("una más"); devuelve p con { y: 1.0 }; }`);
    const simulacion = simular(comprobado, repartirParticulas(3));
    simulacion.avanzar();
    const { principal, seguimiento } = simulacion.observar(0);
    expect(principal.salida).toEqual(['hola']);
    const valores = Array.from(seguimiento.valores.values(), ({ valor }) => valor);
    expect(valores).toEqual(expect.arrayContaining(['hola', 'una más', 1]));
  });

  it('un programa muy pesado se mueve por partes y no detiene la página', () => {
    const pesado =
      'regla r(p: Particula, dt: Num) -> Particula { para i en 0..90000 { } devuelve p con { x: 1.0 }; }';
    const simulacion = simular(comprobar(pesado), repartirParticulas(100));
    let llamadas = 1;
    while (!simulacion.avanzar()) llamadas += 1;
    expect(llamadas).toBe(3);
    expect(simulacion.particulas().every(({ x }) => x === 1)).toBe(true);
  });
});

describe('lo que se ve en la caja con algún cambio', () => {
  /** Las partículas de un programa después de tantos segundos, con una variación o sin ella. */
  const trasSegundos = (segundos: number, id: string, cual?: string): readonly Particula[] => {
    const { fuente = '', variaciones = [] } = PROGRAMAS_DEL_TALLER.find((uno) => uno.id === id) ?? {};
    const suya = variaciones.find((una) => una.id === cual);
    const texto = suya === undefined ? fuente : (variar(fuente, suya) ?? '');
    const simulacion = simular(comprobar(texto), repartirParticulas(2000));
    for (let paso = 0; paso < segundos / DT; paso += 1) simulacion.avanzar();
    return simulacion.particulas();
  };

  it('con el chorro más abierto, unas pocas se salen por los lados', () => {
    const fuera = trasSegundos(20, 'fuente', 'abierta').filter(({ x }) => x < 0 || x > LADO).length;
    expect(fuera).toBeGreaterThan(20);
    expect(fuera).toBeLessThan(200);
  });

  it('con un suelo que no quita fuerza siguen botando, y con el otro acaban rodando por él', () => {
    const ruedan = (particulas: readonly Particula[]): number =>
      particulas.filter(({ y, vx, vy }) => y < 3 && Math.abs(vy) < 1 && Math.abs(vx) > 0).length;
    expect(ruedan(trasSegundos(60, 'rebotan'))).toBe(2000);
    expect(ruedan(trasSegundos(60, 'rebotan', 'sin-perder'))).toBeLessThan(20);
  });
});

describe('el grabado que se imprime antes de ponerlas en marcha', () => {
  it('dibuja un trozo del camino de cada una sin salirse de la caja', () => {
    for (const { fuente } of PROGRAMAS_DEL_TALLER) {
      const estelas = grabar(comprobar(fuente));
      expect(estelas.length).toBeGreaterThan(20);
      for (const { trazo } of estelas) {
        expect(trazo).toMatch(/^M[\d.]+ [\d.]+(?:[ML][\d.]+ [\d.]+)*$/u);
        for (const numero of trazo.match(/[\d.]+/gu) ?? []) expect(Number(numero)).toBeLessThanOrEqual(LADO);
      }
    }
  });
});
