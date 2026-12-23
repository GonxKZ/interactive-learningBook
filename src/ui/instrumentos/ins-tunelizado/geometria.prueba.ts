import { describe, expect, it } from 'vitest';
import { mesaDelTunelizado } from '#dominio/instrumentos/ins-tunelizado/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-tunelizado/motor.ts';
import { adondeIba, calleDelCuerpo, callesDe, caminoDe, porDondeSale, rachasDe } from './geometria.ts';

const { motor, escenarios } = mesaDelTunelizado;

const historias = escenarios.flatMap(({ id, configuracion, comparar }) => [
  { id, configuracion },
  ...(comparar === undefined ? [] : [{ id: `${id}, la otra`, configuracion: comparar.configuracion }]),
]);

function estadosDe(configuracion: Configuracion): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (;;) {
    const ultimo = estados.at(-1);
    if (ultimo === undefined || motor.siguiente(ultimo) === null) return estados;
    estados.push(motor.reducir(ultimo, { tipo: 'seguir' }).estado);
  }
}

describe('el camino', () => {
  it.each(historias)('$id: cabe todo lo que pasa', ({ configuracion }) => {
    const { desde, largo } = caminoDe(configuracion);
    for (const { x, miradas } of estadosDe(configuracion))
      for (const sitio of [x, ...miradas]) {
        expect(sitio - configuracion.radio).toBeGreaterThanOrEqual(desde);
        expect(sitio + configuracion.radio).toBeLessThanOrEqual(desde + largo + 1e-9);
      }
  });

  it('dos suelos distintos salen a la misma escala, y del grueso se ve el principio', () => {
    const fino = escenarios.find(({ id }) => id === 'suelo-fino');
    if (fino?.comparar === undefined) throw new Error('falta la escena del suelo');
    const [uno, otro] = [caminoDe(fino.configuracion), caminoDe(fino.comparar.configuracion)];
    expect(uno.largo).toBe(otro.largo);
    expect([uno.rota, otro.rota]).toEqual([false, true]);
  });
});

describe('las calles', () => {
  it.each(historias)('$id: una por mirada, y el cuerpo va en la última', ({ configuracion }) => {
    for (const estado of estadosDe(configuracion)) {
      const calles = callesDe(estado);
      expect(calles).toHaveLength(estado.miradas.length);
      expect(calles[0]?.antes).toBeNull();
      const suya = calleDelCuerpo(estado);
      expect(calles[suya]?.x ?? estado.x).toBe(estado.x);
    }
  });
});

describe('por dónde sale', () => {
  it('se dibuja mientras está metida, con la más corta señalada', () => {
    const suelo = historias.find(({ id }) => id === 'suelo-fino');
    if (suelo === undefined) throw new Error('falta la escena del suelo');
    const porPaso = estadosDe(suelo.configuracion).map((estado) =>
      porDondeSale(estado).map(({ escrito, elegida }) => [escrito, elegida]),
    );
    expect(porPaso).toEqual([
      [],
      [],
      [
        ['21,2', false],
        ['8,8', true],
      ],
      [],
    ]);
  });
});

describe('lo que habría avanzado', () => {
  it('solo se dibuja cuando el hueco la ha frenado', () => {
    const conHueco = historias.find(({ configuracion }) => configuracion.remedio === 'especulativo');
    if (conHueco === undefined) throw new Error('falta la escena del hueco');
    const [salida, primera, ultima] = estadosDe(conHueco.configuracion).map(adondeIba);
    expect([salida, primera]).toEqual([null, null]);
    expect(ultima).toBeGreaterThan(0);
  });
});

describe('las cien salidas', () => {
  it.each(historias)('$id: suman cien, y no se dicen hasta el final', ({ configuracion }) => {
    const estados = estadosDe(configuracion);
    for (const estado of estados.slice(0, -1)) expect(rachasDe(estado)).toEqual([]);
    const ultimo = estados.at(-1);
    if (ultimo === undefined) return;
    const rachas = rachasDe(ultimo);
    expect(rachas.reduce((suma, { cuantas }) => suma + cuantas, 0)).toBe(100);
    for (const [lugar, { atraviesan }] of rachas.entries())
      expect(atraviesan).not.toBe(rachas[lugar - 1]?.atraviesan);
  });
});
