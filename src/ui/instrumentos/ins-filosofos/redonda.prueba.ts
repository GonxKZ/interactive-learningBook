import { describe, expect, it } from 'vitest';
import { mesaDeLosFilosofos } from '#dominio/instrumentos/ins-filosofos/instrumento.ts';
import { puedenSeguir, TODOS, turnoDe } from '#dominio/instrumentos/ins-filosofos/mesa.ts';
import type { NombreDePlan } from '#dominio/instrumentos/ins-filosofos/mesa.ts';
import type { Estado } from '#dominio/instrumentos/ins-filosofos/motor.ts';
import {
  AGARRE,
  brazosDe,
  burbujasDe,
  CABEZA,
  cabezaDe,
  espera,
  esperasDe,
  gradosDe,
  platosDe,
  puestoDe,
  puntoEn,
  rayasDe,
} from './redonda.ts';
import type { Punto } from './redonda.ts';

const { motor } = mesaDeLosFilosofos;

const mover = (plan: NombreDePlan, ...quienes: readonly number[]): Estado =>
  quienes.reduce(
    (estado, quien) => motor.reducir(estado, { tipo: 'mueve', quien }).estado,
    motor.iniciar({ plan, turnos: [] }),
  );
const lejos = (uno: Punto, otro: Punto): number => Math.hypot(uno.x - otro.x, uno.y - otro.y);
const TODOS_COGEN = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];

describe('dónde se sienta cada uno', () => {
  it('el 0 arriba, y los demás al revés que las agujas', () => {
    expect(puntoEn(0, 40)).toEqual({ x: 50, y: 10 });
    expect(puntoEn(90, 40)).toEqual({ x: 90, y: 50 });
    // Al lado es hacia donde van las agujas: arriba, a la derecha, y a la derecha, abajo.
    expect(puntoEn(0, 40, 5)).toEqual({ x: 55, y: 10 });
    expect(puntoEn(90, 40, 5)).toEqual({ x: 90, y: 55 });
    const sentados = mover('izquierdo', 0, 1, 2, 3, 4);
    const [cero, uno, , , cuatro] = TODOS.map((quien) => cabezaDe(sentados, quien));
    expect(cero).toEqual({ x: 50, y: 9 });
    expect(uno?.x).toBeLessThan(50);
    expect(cuatro?.x).toBeGreaterThan(50);
  });

  it('quien piensa se aparta de la mesa, y cabe en la hoja con sus burbujas', () => {
    const nadie = mover('izquierdo');
    for (const quien of TODOS) {
      const { x, y } = cabezaDe(nadie, quien);
      expect(lejos({ x, y }, { x: 50, y: 50 })).toBeCloseTo(43, 1);
      for (const { x: bx, y: by, radio } of burbujasDe(quien)) {
        for (const borde of [bx - radio, by - radio]) expect(borde).toBeGreaterThan(0);
        for (const borde of [bx + radio, by + radio]) expect(borde).toBeLessThan(100);
        expect(lejos({ x: bx, y: by }, { x, y })).toBeGreaterThan(6.5 + radio);
      }
    }
  });
});

describe('los palillos', () => {
  it('en la mesa, cada uno queda entre dos, a la izquierda del que lleva su número', () => {
    const nadie = mover('izquierdo');
    for (const palillo of TODOS) {
      const { grados, como } = puestoDe(nadie, palillo);
      expect(como).toBe('libre');
      expect(grados - gradosDe(palillo)).toBe(36);
    }
  });

  it('el que lo coge se lo pone al lado del plato, mirando hacia donde mira él', () => {
    const parados = mover('izquierdo', ...TODOS_COGEN);
    for (const quien of TODOS) {
      const { como, grados, x, y } = puestoDe(parados, quien);
      expect({ como, grados }).toEqual({ como: 'cogido', grados: gradosDe(quien) });
      expect({ x, y }).toEqual(puntoEn(gradosDe(quien), 26, 8.5));
      expect(brazosDe(parados, quien)).toHaveLength(1);
    }
    // El 0 tiene el suyo a su izquierda, que en el papel es la derecha, y el 1 a la otra mano.
    const con0 = mover('izquierdo', 0, 0, 0);
    expect([puestoDe(con0, 0), puestoDe(con0, 1)]).toMatchObject([
      { x: 58.5, y: 24, grados: 360 },
      { x: 41.5, y: 24, grados: 360 },
    ]);
    expect(brazosDe(con0, 0)).toHaveLength(2);
    // Y el que va del 4 al 0 da la vuelta completa sin pasar por el otro lado.
    expect(puestoDe(mover('izquierdo', 4, 4, 4), 0).grados - 360).toBe(gradosDe(4));
  });

  it('el reservado se acerca un poco, y sigue en la mesa', () => {
    const reservado = mover('por-turno', 1, 1, 1, 2, 2, 1);
    expect(puestoDe(reservado, 2)).toMatchObject({ como: 'reservado', grados: gradosDe(2) + 27 });
    expect(brazosDe(reservado, 2)).toEqual([]);
  });
});

describe('las esperas', () => {
  it('si se paran los cinco, las flechas dan la vuelta a la mesa', () => {
    const vuelta = esperasDe(mover('izquierdo', ...TODOS_COGEN));
    expect(vuelta.map(({ de, a }) => [de, a])).toEqual([
      ...[
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 0],
      ],
    ]);
    for (const { a, punta } of vuelta) {
      // Llega a los hombros de quien va delante, que está a la misma distancia del centro.
      expect(lejos(punta, puntoEn(gradosDe(a), 41))).toBeGreaterThan(10.4);
      expect(lejos(punta, puntoEn(gradosDe(a), 41))).toBeLessThan(13);
    }
  });

  it('la flecha va hacia el lado del que espera, y su punta sigue la curva', () => {
    // Del 0 al 1 se va hacia la izquierda, y del 0 al 4, hacia la derecha.
    expect(espera(0, 1).punta.x).toBeLessThan(50);
    expect(espera(0, 1).traza).toContain(' 0 0 0 ');
    expect(espera(0, 4).punta.x).toBeGreaterThan(50);
    expect(espera(0, 4)).toMatchObject({ grados: 415.5 });
    expect(espera(0, 4).traza).toContain(' 0 0 1 ');
  });

  it('cada vez que mira en vano, una raya más, y nunca llegan a las del vecino', () => {
    const mira = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
    const estado = mover('numerados', 1, 1, 1, 2, ...mira);
    expect(rayasDe(mover('numerados', 1, 1, 1, 2, 2, 2), 2)).toHaveLength(2);
    const rayas = rayasDe(estado, 2);
    expect(rayas).toHaveLength(8);
    const enMedio = puntoEn(gradosDe(2) + 36, 44.5);
    expect(lejos(rayas.at(-1)?.[0] ?? enMedio, enMedio)).toBeGreaterThan(1.5);
    expect(rayasDe(estado, 1)).toEqual([]);
  });
});

describe('los platos', () => {
  it('uno vacío al empezar y, después, uno por comida', () => {
    const come = [1, 1, 1, 1];
    expect(platosDe(mover('izquierdo'), 1)).toHaveLength(1);
    expect(platosDe(mover('izquierdo', ...come), 1)).toHaveLength(1);
    expect(platosDe(mover('izquierdo', ...come, ...come, ...come), 1)).toHaveLength(3);
  });

  it('por muchos que sean, no llegan a los del vecino', () => {
    const veces = Array.from({ length: 48 }, () => 1);
    const platos = platosDe(mover('izquierdo', ...veces), 1);
    expect(platos).toHaveLength(8);
    for (const plato of platos) expect(lejos(plato, { x: 50, y: 50 })).toBeGreaterThan(15.5);
  });
});

describe('nada se pisa', () => {
  interface Caja extends Punto {
    readonly que: string;
    /** La mitad de lo que mide de ancho y de alto. */
    readonly medio: readonly [number, number];
  }
  /** Las cajas de las piezas, y la cifra que lleva el plato de arriba de cada pila. */
  const cajasDe = (estado: Estado): readonly Caja[] =>
    TODOS.flatMap((cual): readonly Caja[] => [
      { que: `filosofo ${cual}`, ...cabezaDe(estado, cual), medio: [CABEZA / 2, CABEZA / 2] },
      { que: `palillo ${cual}`, ...puestoDe(estado, cual), medio: [AGARRE / 2, AGARRE / 2] },
      { que: `comidas ${cual}`, ...(platosDe(estado, cual).at(-1) ?? { x: 0, y: 0 }), medio: [1.6, 2] },
    ]);
  const seTocan = (uno: Caja, otro: Caja): boolean =>
    Math.abs(uno.x - otro.x) < uno.medio[0] + otro.medio[0] &&
    Math.abs(uno.y - otro.y) < uno.medio[1] + otro.medio[1];

  it.each(['lo-suelta', 'por-turno'] as const)('en ninguna situación del plan «%s»', (plan) => {
    const inicio = mover(plan);
    const vistas = new Set([JSON.stringify([inicio.van, inicio.colas])]);
    const porVer = [inicio];
    for (let estado = porVer.pop(); estado !== undefined; estado = porVer.pop()) {
      const cajas = cajasDe(estado);
      const pisadas = cajas.flatMap((una, lugar) =>
        cajas.slice(lugar + 1).flatMap((otra) => (seTocan(una, otra) ? [`${una.que} y ${otra.que}`] : [])),
      );
      if (pisadas.length > 0) expect({ van: estado.van, colas: estado.colas, pisadas }).toBeNull();
      for (const quien of puedenSeguir(estado, plan)) {
        const { queda } = turnoDe(estado, quien, plan);
        const escrita = JSON.stringify([queda.van, queda.colas]);
        if (vistas.has(escrita)) continue;
        vistas.add(escrita);
        porVer.push({ ...estado, ...queda });
      }
    }
    expect(vistas.size).toBe(plan === 'por-turno' ? 5246 : 573);
  });
});
